  // ---- Measure tool (📏 Medir): a tape measure between two picked points, straight from the model's world coordinates ----
  // The model is built in metres from the plans (tools/model.py -> exp_data.json), so a measurement is |B - A| of the two
  // picked points, shown to the centimetre, with its horizontal run (ΔH) and height difference (ΔV). Nothing is rounded or
  // adjusted before that last toFixed(2).
  // Picks ray-test the meshes that are drawn: hidden groups (the other view mode, roof off, closed overlays) are skipped, and so
  // are materials that leave no solid surface (depth-less decals and light pools, glass, X-ray walls, invisible pick boxes,
  // alpha-tested foliage cards). Terrain, slab and plan sheet count. A pick snaps to the nearest visible feature vertex, else
  // feature edge (EdgesGeometry, 30°) within a few pixels, taken from the objects under the cursor and a ring of rays around
  // it, so wall to wall, window widths and ceiling heights land on the geometry itself. Shift locks B to a pure horizontal or
  // vertical from A. Lines, markers and labels are a screen-space SVG + HTML overlay: crisp at any zoom, always on top, no
  // draw calls, moved by render()'s frameHooks; the labels reserve their boxes in the scene-label declutter (05) at the top
  // priority. It is not one of the plan overlays (closeOverlays leaves it on): measuring over a plan works. Off, the tool
  // costs nothing; on, hover snapping runs at most once per frame.
  const measureTool = (() => {
    const TOL = { mouse: { vert: 12, edge: 9 }, touch: { vert: 24, edge: 18 } };   // snap radii in CSS px
    const css = document.createElement('style');
    css.textContent = `
      #actionDock #btnMeasure.on { background: linear-gradient(135deg, #e8b400, #b98900); border-color: #ffe27a; color: #1d1600; box-shadow: 0 0 14px rgb(232 180 0 / .45); }
      #measureLayer { position: fixed; inset: 0; z-index: 19; pointer-events: none; overflow: hidden; }
      #measureLayer[hidden], #measureHud[hidden], #measureHud .mh-status:empty { display: none; }
      #measureLayer svg { position: absolute; inset: 0; width: 100%; height: 100%; }
      #measureLayer .halo { fill: none; stroke: rgb(8 12 16 / .85); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
      #measureLayer .core { fill: none; stroke: #ffd60a; stroke-width: 2; stroke-linecap: round; }
      #measureLayer .live { stroke-dasharray: 7 5; }
      #measureLayer .end { fill: #ffd60a; stroke: #0b0f13; stroke-width: 1.5; }
      #measureLayer .snap { fill: rgb(0 229 255 / .18); stroke: #00e5ff; stroke-width: 2; }
      .ms-label { position: absolute; left: 0; top: 0; padding: 2px 7px 3px; border-radius: 6px; white-space: nowrap; text-align: center;
        background: rgb(12 18 24 / .92); color: #fff; border: 1.5px solid #ffd60a; box-shadow: 0 2px 8px rgb(0 0 0 / .35);
        font: 700 13px/1.2 system-ui, "Segoe UI", sans-serif; font-variant-numeric: tabular-nums; }
      .ms-label small { display: block; font-size: 10.5px; font-weight: 600; color: #ffe680; }
      .ms-label.live { border-style: dashed; }
      .ms-label[hidden] { display: none; }
      #measureHud { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 26; box-sizing: border-box;
        width: max-content; max-width: min(460px, calc(100vw - 180px)); padding: 7px 10px; border-radius: 12px;
        background: rgb(16 25 33 / .92); color: #eef5fa; border: 1px solid rgb(255 215 10 / .45); box-shadow: 0 8px 24px rgb(0 0 0 / .3);
        font-size: 12px; line-height: 1.35; backdrop-filter: blur(10px); }
      #measureHud .mh-top { display: flex; align-items: center; gap: 10px; font-weight: 650; }
      #measureHud .mh-top span { flex: 1; }
      #measureHud button { flex: none; margin: 0; width: auto; padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 650;
        background: rgb(255 255 255 / .1); color: #fff; border: 1px solid rgb(255 255 255 / .25); cursor: pointer; }
      #measureHud button:hover:not(:disabled) { background: rgb(255 255 255 / .2); }
      #measureHud button:disabled { opacity: .45; cursor: default; }
      #measureHud .mh-status { margin-top: 4px; color: #ffe680; font-weight: 650; font-variant-numeric: tabular-nums; }
      #measureHud .mh-note { margin-top: 3px; font-size: 10.5px; color: #b9c7d1; }
      @media (hover: none) { #measureHud .mh-fine { display: none; } }
      @media (max-width: 720px) { #measureHud { top: 88px; max-width: calc(100vw - 24px); } }   /* plan HUDs are bottom sheets here */
    `;
    document.head.append(css);
    const btn = document.createElement('button');
    btn.id = 'btnMeasure';
    btn.type = 'button';
    btn.setAttribute('aria-pressed', 'false');
    btn.title = 'Medir la distancia entre dos puntos del modelo (Esc para salir)';
    btn.textContent = '📏 Medir';
    $('actionDock').append(btn);
    const hud = document.createElement('div');
    hud.id = 'measureHud';
    hud.hidden = true;
    hud.setAttribute('role', 'group');
    hud.setAttribute('aria-label', 'Herramienta de medición');
    hud.innerHTML = '<div class="mh-top"><span>📏 ' + (matchMedia('(pointer: coarse)').matches ? 'Tocá' : 'Hacé clic en') + ' dos puntos<span class="mh-fine"> · Esc para salir</span></span><button type="button" disabled>Borrar medidas</button></div>'
      + '<div class="mh-status" role="status"></div>'
      + '<div class="mh-note">Medidas del modelo 3D (según planos); verificá en obra<span class="mh-fine"> · Shift: solo horizontal o vertical</span></div>'
      + '<div class="mh-note">' + AVISO.short + '</div>';
    const clearBtn = hud.querySelector('button'), statusEl = hud.querySelector('.mh-status');
    const layer = document.createElement('div');
    layer.id = 'measureLayer';
    layer.hidden = true;
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
    const svg = layer.firstChild;
    const liveLabel = label('live');
    document.body.append(layer, hud);

    let active = false, pending = null, hover = null;     // pending: point A waiting for B; hover: { p, kind } under the cursor
    const marks = [];                                      // { a, b, el, w, h, it: this frame's placement, item: declutter box }

    function label(cls) {
      const el = document.createElement('div');
      el.className = 'ms-label ' + cls;
      layer.append(el);
      return el;
    }
    const parts = (a, b) => {
      const dh = Math.hypot(b.x - a.x, b.z - a.z), dv = Math.abs(b.y - a.y);
      return { d: a.distanceTo(b), dh, dv };
    };
    const labelHtml = ({ d, dh, dv }) => `${num(d)} m<small>ΔH ${num(dh)} · ΔV ${num(dv)} m</small>`;

    // ---- picking --------------------------------------------------------------------------------------------------------
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
    const M = new THREE.Matrix4(), IM = new THREE.Matrix4(), edgeCache = new WeakMap();
    ray.layers.enableAll();                                // the static-batch originals parked on layer 1 are the pickable ones
    const solid = m => m.visible && m.depthWrite !== false && m.colorWrite !== false && !(m.alphaTest > 0);
    // The terrain (62k triangles, ~5 ms a ray) is ray-tested by the centre ray only and is no snap source: its edges are
    // survey-grid lines, not features. ponytail: size test, a userData flag if another big mesh ever needs edge snapping.
    const big = o => (o.geometry.index || o.geometry.attributes.position).count > 60000;
    function targets() {                                   // drawn, solid meshes; rebuilt per pick, so it follows every toggle
      const list = [];
      (function walk(o) {
        if (!o.visible) return;
        if (o.isMesh && !(o.isInstancedMesh && o.userData.noPick) && [].concat(o.material).some(solid)) list.push(o);
        for (const c of o.children) walk(c);
      })(world);
      return list;
    }
    function aim(x, y, rect) {
      ndc.set((x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1);
      ray.setFromCamera(ndc, camera);
    }
    function toScreen(p, rect, out) {                       // CSS px, or null behind the camera
      V2.copy(p).applyMatrix4(camera.matrixWorldInverse);
      if (V2.z > -camera.near) return null;
      V2.applyMatrix4(camera.projectionMatrix);
      out[0] = rect.left + (V2.x + 1) / 2 * rect.width;
      out[1] = rect.top + (1 - V2.y) / 2 * rect.height;
      return out;
    }
    const edgesOf = geo => {                                // local-space feature edges, once per geometry
      let e = edgeCache.get(geo);
      if (!e) edgeCache.set(geo, e = new THREE.EdgesGeometry(geo, 30).attributes.position.array);
      return e;
    };
    function snapAt(x, y, pointerType = 'mouse') {
      const tol = TOL[pointerType === 'touch' ? 'touch' : 'mouse'], rect = canvas.getBoundingClientRect(), list = targets();
      const small = list.filter(o => !big(o)), occluders = [];
      camera.updateMatrixWorld();
      const near = new Map(), O = camera.getWorldPosition(new THREE.Vector3());
      let surface = null, surfaceDist = 0;
      const r = tol.vert, h = r / 2, q = r * 0.7;           // the cursor, a ring at half the radius and one at the radius:
      for (const [dx, dy] of [[0, 0], [h, 0], [-h, 0], [0, h], [0, -h], [q, q], [-q, q], [q, -q], [-q, -q]]) {   // thin walls show up
        aim(x + dx, y + dy, rect);
        const hit = ray.intersectObjects(dx || dy ? small : list, false)[0];
        if (!hit) continue;
        if (!dx && !dy) { surface = hit.point; surfaceDist = hit.distance; }
        if (!occluders.includes(hit.object)) occluders.push(hit.object);
        if (!big(hit.object)) near.set(hit.object.uuid + '|' + hit.instanceId, hit);
      }
      aim(x, y, rect);
      // Candidates within their radius, scored in px from the cursor: a vertex gets VERTEX_BONUS px, a point behind the surface
      // under the cursor loses BEHIND_PX px per 10 % of extra depth (in plan view a wall top, a sill ledge and the floor edge
      // project within a few px of each other: the one the cursor is on wins), near-ties go to the point nearer the camera.
      const VERTEX_BONUS = 4, BEHIND_PX = 6, cands = [], s = [0, 0], cand = (p, kind, max) => {
        if (!toScreen(p, rect, s)) return;
        const d = Math.hypot(s[0] - x, s[1] - y);
        if (d > max) return;
        const behind = surfaceDist ? Math.max(0, O.distanceTo(p) / surfaceDist - 1) : 0;
        cands.push({ p: p.clone(), kind, score: d - (kind === 'vertex' ? VERTEX_BONUS : 0) + behind * 10 * BEHIND_PX, depth: V2.z });   // NDC z: grows with distance
      };
      for (const hit of near.values()) {
        const o = hit.object, e = edgesOf(o.geometry);
        M.copy(o.matrixWorld);
        if (o.isInstancedMesh) { o.getMatrixAt(hit.instanceId, IM); M.multiply(IM); }
        for (let i = 0; i < e.length; i += 6) {
          const P = new THREE.Vector3(e[i], e[i + 1], e[i + 2]).applyMatrix4(M), Q = new THREE.Vector3(e[i + 3], e[i + 4], e[i + 5]).applyMatrix4(M);
          cand(P, 'vertex', tol.vert);
          cand(Q, 'vertex', tol.vert);
          ray.ray.distanceSqToSegment(P, Q, null, V1);
          cand(V1, 'edge', tol.edge);
        }
      }
      // best first, and only a point the camera can see: nothing among the objects around the cursor in front of it
      const seen = p => {
        const dist = O.distanceTo(p);
        ray.set(O, V1.copy(p).sub(O).normalize());
        const h = ray.intersectObjects(occluders, false)[0];
        return !h || h.distance > dist - Math.max(0.004, dist * 1e-3);
      };
      cands.sort((a, b) => Math.round(a.score / 1.5) - Math.round(b.score / 1.5) || a.depth - b.depth);
      for (const c of cands.slice(0, 8)) if (seen(c.p)) return { p: c.p, kind: c.kind };
      return surface && { p: surface.clone(), kind: 'surface' };
    }
    const lockTo = (a, p) => {                              // Shift: pure horizontal or pure vertical from A
      const b = p.clone();
      if (Math.abs(b.y - a.y) > Math.hypot(b.x - a.x, b.z - a.z)) b.set(a.x, b.y, a.z);
      else b.y = a.y;
      return b;
    };

    // ---- overlay: lines, end markers, snap indicator, labels (decluttered) ---------------------------------------------
    function segment(a, b, rect) {                          // screen segment of a-b clipped to the near plane, or null
      const va = a.clone().applyMatrix4(camera.matrixWorldInverse), vb = b.clone().applyMatrix4(camera.matrixWorldInverse);
      const zn = -camera.near * 1.001, inA = va.z <= zn, inB = vb.z <= zn;
      if (!inA && !inB) return null;
      if (!inA) va.lerp(vb, (zn - va.z) / (vb.z - va.z));
      if (!inB) vb.lerp(va, (zn - vb.z) / (va.z - vb.z));
      const px = v => { v.applyMatrix4(camera.projectionMatrix); return [rect.left + (v.x + 1) / 2 * rect.width, rect.top + (1 - v.y) / 2 * rect.height]; };
      return { p: px(va), q: px(vb), endA: inA, endB: inB };
    }
    const f1 = v => v.toFixed(1);
    function drawSeg(sg, live) {
      const d = `M${f1(sg.p[0])} ${f1(sg.p[1])}L${f1(sg.q[0])} ${f1(sg.q[1])}`;
      let out = `<path class="halo" d="${d}"/><path class="core${live ? ' live' : ''}" d="${d}"/>`;
      if (sg.endA) out += `<circle class="end" cx="${f1(sg.p[0])}" cy="${f1(sg.p[1])}" r="4.5"/>`;
      if (sg.endB && !live) out += `<circle class="end" cx="${f1(sg.q[0])}" cy="${f1(sg.q[1])}" r="4.5"/>`;
      return out;
    }
    function sync() {
      layer.hidden = !active;
      if (!active) return;
      camera.updateMatrixWorld();
      const rect = canvas.getBoundingClientRect(), s = [0, 0], items = [];
      let out = '';
      if (pending) {
        const b = hover && hover.b, sg = b && segment(pending, b, rect);
        if (sg) {
          out += drawSeg(sg, true);
          liveLabel.innerHTML = labelHtml(parts(pending, b));
          liveLabel.hidden = false;
          items.push({ el: liveLabel, sg, w: liveLabel.offsetWidth, h: liveLabel.offsetHeight });
        } else liveLabel.hidden = true;
        if (toScreen(pending, rect, s)) out += `<circle class="end" cx="${f1(s[0])}" cy="${f1(s[1])}" r="5"/>`;
      } else liveLabel.hidden = true;
      for (let i = marks.length - 1; i >= 0; i--) {           // newest label placed first
        const m = marks[i], sg = segment(m.a, m.b, rect);
        m.el.hidden = !sg;
        if (!sg) continue;
        out += drawSeg(sg, false);
        items.push(m.it = { el: m.el, sg, w: m.w, h: m.h });
      }
      if (hover && toScreen(hover.p, rect, s)) {
        const [x, y] = s.map(f1), r = 6;
        out += hover.kind === 'vertex' ? `<rect class="snap" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>`
          : hover.kind === 'edge' ? `<path class="snap" d="M${x} ${y - r - 1}L${+x + r + 1} ${y}L${x} ${+y + r + 1}L${x - r - 1} ${y}Z"/>`
          : `<circle class="snap" cx="${x}" cy="${y}" r="4"/>`;
      }
      svg.innerHTML = out;
      // labels: at the middle of their line, else stepped off it sideways (perpendicular) until they touch no other label
      const placed = [], W = innerWidth, H = innerHeight;
      for (const it of items) {
        const { p, q } = it.sg, len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len;
        const step = Math.abs(nx) * it.w + Math.abs(ny) * it.h + 4, cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2;
        let x = 0, y = 0;
        for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
          x = Math.max(2, Math.min(W - it.w - 2, cx + nx * step * k - it.w / 2));
          y = Math.max(2, Math.min(H - it.h - 2, cy + ny * step * k - it.h / 2));
          if (!placed.some(r => x < r.x + r.w + 3 && r.x < x + it.w + 3 && y < r.y + r.h + 3 && r.y < y + it.h + 3)) break;
        }
        placed.push(it.box = { x, y, w: it.w, h: it.h });
        it.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    }
    frameHooks.push(() => { if (active) sync(); });         // runs before the frame is drawn: boxes below are current
    // Committed labels reserve their screen boxes in the scene-label declutter (05-rooms-tags.js) above every other label, so
    // room / opening tags and plan badges under them are hidden; they are never hidden themselves (show is a no-op). The live
    // preview label is left out: it follows the cursor without drawing new frames.
    const keepOut = new THREE.Object3D();
    scene.add(keepOut);
    const boxItem = m => ({ obj: keepOut, prio: 2e9, show() {}, corners: q => {
      const { x, y, w, h } = m.it.box, W = canvas.clientWidth, H = canvas.clientHeight;
      for (let i = 0; i < 4; i++) q[i].set((x + (i & 1 ? w : 0)) / W * 2 - 1, 1 - (y + (i & 2 ? 0 : h)) / H * 2, 0.5).unproject(camera);
    } });
    labelSources.push(() => active ? marks.filter(m => !m.el.hidden && m.it && m.it.box).map(m => m.item || (m.item = boxItem(m))) : []);

    // ---- state ----------------------------------------------------------------------------------------------------------
    function add(a, b) {                                     // a, b: world points (THREE.Vector3), metres
      const m = { a: a.clone(), b: b.clone(), el: label('') }, r = parts(m.a, m.b);
      m.el.innerHTML = labelHtml(r);
      marks.push(m);
      if (active) { m.w = m.el.offsetWidth; m.h = m.el.offsetHeight; }
      clearBtn.disabled = false;
      statusEl.textContent = `Medida ${marks.length}: ${num(r.d)} m · ΔH ${num(r.dh)} m · ΔV ${num(r.dv)} m`;
      return r;
    }
    function place(hit, shift) {
      if (!hit) return;
      if (!pending) {
        pending = hit.p.clone();
        statusEl.textContent = 'Punto A marcado: elegí el punto B';
      } else {
        const b = shift ? lockTo(pending, hit.p) : hit.p;
        add(pending, b);
        pending = null;
      }
      hover = null;
      render();                                            // one frame: the overlay and the label declutter follow
    }
    function clear() {
      for (const m of marks) m.el.remove();
      marks.length = 0;
      pending = hover = null;
      clearBtn.disabled = true;
      statusEl.textContent = 'Medidas borradas';
      render();
    }
    function setActive(on) {
      on = !!on;
      if (on === active) return;
      active = on;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on);
      hud.hidden = !on;
      pending = hover = null;
      statusEl.textContent = '';
      canvasCursor = on ? 'crosshair' : '';
      syncCursor();
      layer.hidden = !on;
      if (on) clearSelection();                            // the inspector card would sit where the measuring happens
      if (on) for (const m of marks) { m.w = m.el.offsetWidth; m.h = m.el.offsetHeight; }   // sizes need a shown layer
      render();
    }

    // ---- input: a click / tap (no drag) places a point; dragging still orbits, pans and looks around ---------------------
    let down = null, hoverXY = null, hoverRaf = 0;
    canvas.addEventListener('pointerdown', e => {
      if (!active) return;
      downPt = null;                                       // 29-inspector: this click measures, it does not select
      down = e.isPrimary && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;   // a 2nd finger cancels the tap
    });
    canvas.addEventListener('pointercancel', () => { down = null; });
    canvas.addEventListener('pointerup', e => {
      if (!active || !down || e.pointerId !== down.id) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > (e.pointerType === 'touch' ? 10 : 5)) return;   // it was an orbit / pan / look drag
      place(snapAt(e.clientX, e.clientY, e.pointerType), e.shiftKey);
    });
    function queueHover() {
      if (hoverRaf) return;
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0;
        if (!active || !hoverXY) return;
        const h = snapAt(hoverXY.x, hoverXY.y);
        hover = h && { ...h, b: pending ? (hoverXY.shift ? lockTo(pending, h.p) : h.p) : null };
        sync();
      });
    }
    canvas.addEventListener('pointermove', e => {
      if (!active || e.pointerType === 'touch') return;
      if (e.buttons) { if (hover) { hover = null; sync(); } return; }   // dragging the camera: no snapping
      hoverXY = { x: e.clientX, y: e.clientY, shift: e.shiftKey };
      queueHover();
    });
    canvas.addEventListener('pointerleave', () => { hoverXY = null; if (active && hover) { hover = null; sync(); } });
    // a double click while measuring is two points, not the inspector's fly-to
    window.addEventListener('dblclick', e => { if (active && e.target === canvas) e.stopPropagation(); }, true);
    const onKey = e => {
      if (!active) return;
      if (e.key === 'Escape' && e.type === 'keydown') setActive(false);
      else if (e.key === 'Shift' && hoverXY && pending) { hoverXY.shift = e.type === 'keydown'; queueHover(); }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    btn.addEventListener('click', () => setActive(!active));
    clearBtn.addEventListener('click', clear);

    return { setActive, isActive: () => active, clear, add, snapAt };
  })();
