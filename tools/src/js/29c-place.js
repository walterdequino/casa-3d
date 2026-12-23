  // ---- Moving things around the house by hand (air conditioners, Wi-Fi, security): handles over the picture ----
  // placeTool.open(spec) puts one round button on every item of a layer and the "Editar ubicaciones" bar on top. A handle
  // is dragged with the mouse or a finger; with the keyboard the arrows slide it and Supr removes it. The item always
  // lands on a real spot: along a wall face with solid wall behind its whole size, or on a ceiling. The layer owns the
  // data: it moves its own objects in onMove and saves with layout.set() (01b-layout.js) when the move is final.
  //   spec = { key, title, hint,
  //     items: () => [{ id, label, icon, color, x, y, z, mount: 'wall' | 'ceil', size: [w, h, d], allow, removable }],
  //     onMove(id, spot, final), onRemove(id), onSelect(id | null), onClose() }
  //   spot = { x, y, z, face, room }: x/z in plan metres, on the wall face (or the ceiling), y the item's own y; face the
  //   side it looks at ('north', 'south', 'east', 'west', 'ceil'); room a ROOM_BOUNDS key or 'exterior'.
  //   allow(spot): false for a spot that this item cannot take. keepPanel: the layer's panel has buttons to use while
  //   editing, so phones leave it open.
  //   fixed: a text, for one that cannot be moved, only removed.
  // placeTool.add(item, done): the next click on the house places a new item there; done(spot), or done(null) on Escape.
  const placeTool = (() => {
    const STEP = 0.05, bar = $('placeBar'), layer = $('placeLayer');
    // The walls as built, without what hangs on them (all of that lives under realView): [x0, y0, z0, x1, y1, z1] in plan metres
    let solids = null;
    function walls() {
      if (solids) return solids;
      world.updateMatrixWorld(true);
      const b = new THREE.Box3(), o = world.position, dressed = m => { for (let p = m; p; p = p.parent) if (p === realView) return true; return false; };
      solids = wallRecords.filter(r => !dressed(r.mesh)).map(({ mesh }) => {
        b.setFromObject(mesh);
        return [b.min.x - o.x, b.min.y - o.y, b.min.z - o.z, b.max.x - o.x, b.max.y - o.y, b.max.z - o.z];
      });
      return solids;
    }
    const solid = (x, y, z) => walls().some(s => x > s[0] && x < s[3] && y > s[1] && y < s[4] && z > s[2] && z < s[5]);
    const roomKey = (x, z) => (roomAtPlan(x, z) || { key: 'exterior' }).key;
    // Every place on a wall for something w wide and h high centred at height y, that sticks out d. [{ x, y, z, face, room }]
    const spotCache = new Map();
    function wallSpots(y, [w, h, d]) {
      const id = [y, w, h, d].join();
      if (spotCache.has(id)) return spotCache.get(id);
      const out = [], half = w / 2 + 0.02, up = Math.max(0, h / 2 - 0.02), seen = new Set();
      const ACROSS = [-1, -0.5, 0, 0.5, 1].map(k => k * half), UP = [-up, up];
      for (const [x0, y0, z0, x1, y1, z1] of walls()) {
        if (y0 > y || y1 < y) continue;
        for (const [face, nx, nz] of [['north', 0, -1], ['south', 0, 1], ['west', -1, 0], ['east', 1, 0]]) {
          const alongX = !nx, fx = nx < 0 ? x0 : x1, fz = nz < 0 ? z0 : z1, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1;
          for (let a = Math.ceil(a0 / STEP) * STEP; a <= a1; a += STEP) {
            const x = alongX ? a : fx, z = alongX ? fz : a, tag = `${face}${x.toFixed(2)},${z.toFixed(2)}`;
            if (seen.has(tag)) continue;
            const at = (s, n) => [x + (alongX ? s : 0) + nx * n, z + (alongX ? 0 : s) + nz * n];
            const fits = ACROSS.every(s => UP.every(v => {
              const [bx, bz] = at(s, -0.03), [px, pz] = at(s, 0.03), [ex, ez] = at(s, Math.max(0.05, d - 0.02));
              return solid(bx, y + v, bz) && !solid(px, y + v, pz) && !solid(ex, y + v, ez);
            }));
            if (!fits) continue;
            seen.add(tag);
            out.push({ x, y, z, face, room: roomKey(...at(0, 0.25)) });
          }
        }
      }
      spotCache.set(id, out);
      return out;
    }
    // The place nearest to plan point (x, z) that the item can take, no farther than `max` metres; null when there is none
    function nearest(it, x, z, max = 2.5) {
      if (it.mount === 'ceil') {
        const spot = { x: Math.round(x / STEP) * STEP, y: it.y, z: Math.round(z / STEP) * STEP, face: 'ceil', room: roomKey(x, z) };
        return spot.room !== 'exterior' && !solid(spot.x, 1.9, spot.z) && (!it.allow || it.allow(spot)) ? spot : null;
      }
      let best = null, bd = max * max;
      for (const s of wallSpots(it.y, it.size)) {
        const q = (s.x - x) ** 2 + (s.z - z) ** 2;
        if (q < bd && (!it.allow || it.allow(s))) { bd = q; best = s; }
      }
      return best;
    }
    // Plan point under the pointer: at the item's own height seen from above, on the first wall hit seen from inside
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), box = new THREE.Box3();
    function planPoint(e, y) {
      const r = canvas.getBoundingClientRect(), o = world.position;
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
      ray.setFromCamera(ndc, camera);
      const { origin, direction } = ray.ray;
      if (origin.y - o.y > y + 0.3) {
        const t = (y + o.y - origin.y) / direction.y;
        return direction.y < -0.02 && t < 400 ? [origin.x + direction.x * t - o.x, origin.z + direction.z * t - o.z] : null;
      }
      let best = Infinity, at = null;
      for (const s of walls()) {
        box.min.set(s[0], s[1], s[2]).add(o); box.max.set(s[3], s[4], s[5]).add(o);
        const p = ray.ray.intersectBox(box, hit), q = p ? p.distanceToSquared(origin) : Infinity;
        if (q < best) { best = q; at = [p.x - o.x, p.z - o.z]; }
      }
      return at;
    }

    // ---- Handles ----
    let spec = null, items = [], handles = new Map(), selected = null, adding = null, drag = null;
    const V = new THREE.Vector3();
    function put(el, x, y, z) {
      V.set(x, y, z).add(world.position).project(camera);
      el.hidden = V.z > 1 || Math.abs(V.x) > 1.05 || Math.abs(V.y) > 1.05;
      if (!el.hidden) el.style.transform = `translate(${((V.x + 1) / 2 * canvas.clientWidth).toFixed(1)}px, ${((1 - V.y) / 2 * canvas.clientHeight).toFixed(1)}px)`;
    }
    function follow() {
      if (!spec) return;
      for (const it of items) if (!drag || drag.it !== it) put(handles.get(it.id), it.x, it.y, it.z);
    }
    frameHooks.push(follow);
    const phone = matchMedia('(max-width: 720px)');
    let folded = [];                               // phones: the layer's panel is folded while its handles are up, to leave the house in view
    const FACE = { north: 'muro Sur', south: 'muro Norte', east: 'muro Oeste', west: 'muro Este', ceil: 'cielorraso' };
    const OUT = { north: 'cara Norte', south: 'cara Sur', east: 'cara Este', west: 'cara Oeste' };   // outdoors, the side of the house it is on
    const place = (s, it) => (s ? `${PLAN_ROOM_NAMES[s.room] || s.room} · ${(s.room === 'exterior' && OUT[s.face]) || FACE[s.face]}` : it && it.mount === 'ceil' ? 'Ahí no entra: va en el cielorraso de un ambiente' : 'Ahí no entra: probá al lado');
    const say = t => { $('placeMsg').textContent = $('placeMsg').title = t; };
    function select(id) {
      selected = id;
      for (const [k, el] of handles) el.classList.toggle('on', k === id);
      const it = items.find(i => i.id === id);
      $('placeRemove').hidden = !it || !it.removable || !spec.onRemove;
      say(it ? it.label : spec ? spec.hint : '');
      if (spec && spec.onSelect) spec.onSelect(id);
    }
    function moved(it, spot, final) {
      if (spot) spec.onMove(it.id, spot, final);
      if (final) refresh(); else { if (spot) Object.assign(it, { x: spot.x, z: spot.z }); say(`${it.label} · ${place(spot, it)}`); render(); }
    }
    function handle(it) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'place-h';
      el.addEventListener('focus', () => select(it.id));
      const cur = () => items.find(i => i.id === el.dataset.id);
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0 || drag) return;        // a second finger does not start another drag
        e.preventDefault(); e.stopPropagation();
        el.focus({ preventScroll: true });
        drag = { it: cur(), pointer: e.pointerId, x: e.clientX, y: e.clientY, spot: null, far: false, stop };
        for (const [n, f] of LISTEN) addEventListener(n, f, true);
      });
      const move = e => {
        if (!drag || e.pointerId !== drag.pointer) return;
        e.stopPropagation();
        if (!drag.far && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
        if (drag.it.fixed) { say(drag.it.fixed); return; }
        drag.far = true;
        const p = planPoint(e, drag.it.y), spot = p && nearest(drag.it, p[0], p[1]);
        el.classList.toggle('bad', !spot);
        if (spot) { drag.spot = spot; put(el, spot.x, spot.y, spot.z); }
        moved(drag.it, spot, false);
      };
      const end = e => {
        if (!drag || e.pointerId !== drag.pointer) return;
        e.stopPropagation();
        stop(e.type === 'pointerup');
      };
      const stop = ok => {                         // ok false: cancelled, also by Escape or by closing the bar
        for (const [n, f] of LISTEN) removeEventListener(n, f, true);
        const { it: was, spot, far } = drag;
        drag = null;
        el.classList.remove('bad');
        if (far) { if (ok && spot) moved(was, spot, true); else document.dispatchEvent(new CustomEvent('casa:layout', { detail: { key: spec.key } })); }   // cancelled: the layer goes back to what is saved
      };
      const LISTEN = [['pointermove', move], ['pointerup', end], ['pointercancel', end]];   // on the window: the pointer leaves the handle while it drags
      el.addEventListener('keydown', e => {
        const now = cur(), dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (dir) {                                 // plan directions: up is the North of the plan
          e.preventDefault(); e.stopPropagation();
          const s = nudge(now, dir, e.shiftKey ? 0.5 : STEP);
          if (s) moved(now, s, true);
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && now.removable && spec.onRemove) {
          e.preventDefault(); e.stopPropagation();
          remove(now.id);
        }
      });
      layer.appendChild(el);
      return el;
    }
    // One arrow press: the nearest place towards that side, on this wall or round the corner
    function nudge(it, [dx, dz], step) {
      if (it.fixed) { say(it.fixed); return null; }
      if (it.mount === 'ceil') return nearest(it, it.x + dx * step, it.z + dz * step);
      let best = null, bd = 1.5;
      for (const s of wallSpots(it.y, it.size)) {
        const ahead = (s.x - it.x) * dx + (s.z - it.z) * dz, q = Math.hypot(s.x - it.x, s.z - it.z) + Math.abs(ahead - step);
        if (ahead > step * 0.4 && q < bd && (!it.allow || it.allow(s))) { bd = q; best = s; }
      }
      return best;
    }
    function remove(id) {
      spec.onRemove(id);
      refresh();
      select(null);
    }
    function refresh() {
      if (!spec) return;
      items = spec.items();
      const ids = new Set(items.map(i => i.id));
      for (const [id, el] of handles) if (!ids.has(id)) { el.remove(); handles.delete(id); }
      for (const it of items) {
        if (!handles.has(it.id)) handles.set(it.id, handle(it));
        const el = handles.get(it.id);
        el.dataset.id = it.id;
        el.textContent = it.icon || '•';
        el.style.fontSize = el.textContent.length > 3 ? '10px' : '';
        el.style.setProperty('--c', it.color || '#1e4d68');
        const near = !it.fixed && nearest(it, it.x, it.z), how = [it.fixed ? '' : 'Flechas para mover', it.removable ? 'Suprimir para quitar' : ''].filter(Boolean);
        el.title = it.fixed ? it.label : `${it.label}: arrastrá para mover`;
        el.setAttribute('aria-label', `${it.label}, ${place(near || { room: roomKey(it.x, it.z), face: it.face || 'ceil' })}. ${how.join(', ')}`);
      }
      $('placeUndo').disabled = !layout.canUndo(spec.key);
      $('placeRedo').disabled = !layout.canRedo(spec.key);
      $('placeReset').disabled = layout.get(spec.key) === null;
      const names = layout.saves(), now = JSON.stringify(layout.all()), shown = names.find(n => JSON.stringify(layout.saved(n)) === now) || '';
      $('placeSaves').replaceChildren(...['Versiones guardadas…', ...names].map((n, i) => new Option(n, i ? n : '')));
      $('placeSaves').disabled = !names.length;
      $('placeSaves').value = shown;               // the version on screen, if it is one: only that one can be deleted
      $('placeDrop').hidden = !shown;
      if (selected && !ids.has(selected)) select(null);
      render();
    }
    document.addEventListener('casa:layout', () => queueMicrotask(refresh));   // after the layers' own listeners

    // ---- Placing a new item with the next click ----
    const ghost = $('placeGhost');
    let press = null;
    function stopAdding(spot) {
      const a = adding;
      adding = null; press = null;
      ghost.hidden = true;
      canvas.style.cursor = '';
      say(spec ? spec.hint : '');
      if (a) a.done(spot);
    }
    canvas.addEventListener('pointermove', e => {
      if (!adding) return;
      const p = planPoint(e, adding.it.y), s = p && nearest(adding.it, p[0], p[1]);
      if (s) put(ghost, s.x, s.y, s.z); else ghost.hidden = true;
      say(`${adding.it.label} · ${place(s, adding.it)}`);
    });
    canvas.addEventListener('pointerdown', e => { if (adding && e.button === 0) press = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', e => {
      if (!adding || !press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 6) return;
      const p = planPoint(e, adding.it.y), s = p && nearest(adding.it, p[0], p[1]);
      if (s) setTimeout(() => stopAdding(s)); else say(place(null, adding.it));      // after the inspector's own pointerup, which skips it (busy)
    });
    addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !spec) return;
      e.stopImmediatePropagation();
      if (drag) drag.stop(false); else if (adding) stopAdding(null); else close();
    }, true);

    // ---- The bar: undo, versions, file ----
    slideByMouse(bar.querySelector('.pb-row'));
    // Between the menu and the layer's panel, over neither (phones: the whole width, in styles.css)
    const bars = [[bar, 760]];                                 // and the measuring one (33f), which asks through keepClear()
    function fitBars() {
      const menu = $('panel'), hud = document.querySelector('aside[id$="Hud"]:not([hidden])'), h = hud && hud.getBoundingClientRect();
      const l = menu.classList.contains('collapsed') ? $('panelToggle').getBoundingClientRect().right : menu.getBoundingClientRect().right, r = h && h.left > innerWidth / 2 ? h.left : innerWidth - 110;
      const fits = !phone.matches && r - l > 300;
      for (const [el, max] of bars) if (!el.hidden) {
        el.style.left = fits ? `${Math.max(0, l) + 12}px` : '';
        el.style.right = fits ? `${innerWidth - r + 12}px` : '';
        el.style.maxWidth = fits ? `${Math.min(max, r - l - 24)}px` : '';
      }
    }
    function keepClear(el, max) {
      bars.push([el, max]);
      new MutationObserver(fitBars).observe(el, { attributes: true, attributeFilter: ['hidden'] });
    }
    keepClear($('navBadge'), 700);                             // the keys of 1ª Persona, over the dock
    addEventListener('resize', fitBars);
    new MutationObserver(fitBars).observe($('panel'), { attributes: true, attributeFilter: ['class'] });
    function open(s) {
      if (spec) close();
      spec = s;
      bar.hidden = layer.hidden = false;
      folded = phone.matches && !s.keepPanel ? [...document.querySelectorAll('aside[id$="Hud"]:not([hidden]):not(.min)')] : [];
      for (const el of folded) el.querySelector('.pn-min').click();
      if (phone.matches && !s.keepPanel && navMode === 'orbit') view('top');   // from the side the handles pile up on a small screen
      $('placeTitle').textContent = s.title;
      select(null);
      refresh();
      fitBars();
    }
    function close() {
      if (!spec) return;
      if (drag) drag.stop(false);
      if (adding) stopAdding(null);
      const s = spec;
      select(null);
      spec = null; items = []; handles = new Map();
      layer.replaceChildren();
      bar.hidden = layer.hidden = true;
      for (const el of folded) if (!el.hidden && el.classList.contains('min')) el.querySelector('.pn-min').click();
      folded = [];
      if (s.onClose) s.onClose();
      render();
    }
    $('placeDone').addEventListener('click', close);
    $('placeUndo').addEventListener('click', () => layout.undo(spec.key));
    $('placeRedo').addEventListener('click', () => layout.redo(spec.key));
    $('placeRemove').addEventListener('click', () => { if (selected) remove(selected); });
    $('placeReset').addEventListener('click', () => layout.set(spec.key, null));      // one undo step: nothing to confirm
    $('placeSave').addEventListener('click', () => {
      const name = `Versión ${layout.stamp()}`;
      say(layout.saveAs(name) ? `Guardada como «${name}»` : 'Este navegador no deja guardar: usá «Exportar»');
      refresh();
    });
    $('placeSaves').addEventListener('change', e => { if (e.target.value) layout.open(e.target.value); });
    $('placeDrop').addEventListener('click', () => {
      const name = $('placeSaves').value;
      layout.drop(name);
      refresh();
      say(`Se borró «${name}»; lo que ves sigue igual`);
    });
    $('placeExport').addEventListener('click', () => {
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify({ casa3d: 1, layout: layout.all() }, null, 1)], { type: 'application/json' }));
      a.href = url; a.download = 'casa-3d-ubicaciones.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    $('placeImport').addEventListener('click', () => $('placeFile').click());
    $('placeFile').addEventListener('change', async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      let ok = false;
      try { const j = JSON.parse(await f.text()); ok = j.casa3d === 1 && layout.load(j.layout); } catch (err) { /* not a file of ours */ }
      say(ok ? 'Ubicaciones cargadas' : 'Ese archivo no es de este visor');
    });
    return {
      open, close, refresh, wallSpots, nearest, select, walls, fitBars, keepClear, planPoint, project: put,   // planPoint(event, y), project(element, x, y, z): for a layer's own handles
      isOpen: key => !!spec && (!key || spec.key === key),
      busy: () => !!adding || !!drag,
      add(it, done) { if (adding) stopAdding(null); adding = { it, done }; canvas.style.cursor = 'crosshair'; say(`${it.label}: hacé clic en el lugar · Esc cancela`); },
    };
  })();
