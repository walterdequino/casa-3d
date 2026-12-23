  // ---- Doors that open: swing or slide on click, sweep arcs on the floor and a clash check against what stands near ----
  // Hinge side and swing direction come from the plan itself: the vector strokes hold each door's quarter-circle arc
  // (planSwing). A door without an arc gets a labelled guess (hinge at the opening's start, opening into the room and
  // never into the hallway), and every door can be flipped from its card to try the other way. Sliding door-windows
  // have no arc: which leaf runs is always a guess.
  // Open / closed of the hinged doors IS the thermal simulation's state (32-hvac.js, its «Puertas» checkboxes): a door
  // opened here is open there and back (linkHvacDoors). Until that panel is first shown the house keeps its closed-door
  // look, as before. Sliding door-windows take no part in the simulation and keep their own state.
  const DOOR_GAP = 0.025, LEAF_T = 0.045, OPEN_OK = 87;   // jamb gap and leaf thickness (04); a door that reaches 87° opens fully
  const RAD = Math.PI / 180;
  const roomAtPlan = (x, z) => ROOM_BOUNDS.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
  // The plan's swing arc of an opening: a stroke of 7+ points on one circle centred in the opening, at least 60° long.
  // The largest one wins (a pivot door also draws the short arc of its tail). null when the plan does not draw one.
  function planSwing(o) {
    const [x, z, w, d] = o, ax = w > d, len = Math.max(w, d), a0 = ax ? x : z, c = ax ? z + d / 2 : x + w / 2;
    let best = null;
    for (const [, p] of D.strokes) {
      const n = p.length / 2;
      if (n < 7) continue;
      const m = (n >> 1) * 2, x1 = p[0], z1 = p[1], x2 = p[m], z2 = p[m + 1], x3 = p[2 * n - 2], z3 = p[2 * n - 1];
      const det = 2 * (x1 * (z2 - z3) + x2 * (z3 - z1) + x3 * (z1 - z2));
      if (Math.abs(det) < 1e-6) continue;
      const q1 = x1 * x1 + z1 * z1, q2 = x2 * x2 + z2 * z2, q3 = x3 * x3 + z3 * z3;
      const ox = (q1 * (z2 - z3) + q2 * (z3 - z1) + q3 * (z1 - z2)) / det, oz = (q1 * (x3 - x2) + q2 * (x1 - x3) + q3 * (x2 - x1)) / det;
      const r = Math.hypot(x1 - ox, z1 - oz), s = (ax ? ox : oz) - a0;
      if (s < -0.1 || s > len + 0.1 || Math.abs((ax ? oz : ox) - c) > 0.2 || r < 0.5 * len || r > 1.1 * len || Math.hypot(x1 - x3, z1 - z3) < r) continue;
      let side = 0, toward = 0, round = true;
      for (let i = 0; i < n && round; i++) {
        const px = p[2 * i], pz = p[2 * i + 1];
        round = Math.abs(Math.hypot(px - ox, pz - oz) - r) < 0.03;
        side += (ax ? pz : px) - c;
        toward += (ax ? px : pz) - a0 - s;
      }
      if (round && (!best || r > best.r)) best = { r, s, side: Math.sign(side) || 1, toEnd: toward > 0 };
    }
    if (!best) return null;
    const hinged = best.s < 0.1 || best.s > len - 0.1;
    return { hingeEnd: !best.toEnd, side: best.side, pivotAt: hinged ? 0 : best.toEnd ? best.s : len - best.s };
  }

  // cfg of a hinged door: hingeEnd (hinge on the jamb at the opening's end), side (+1 opens towards +z for a door along
  // x, towards +x for one along z), pivotAt (0, or the distance from that jamb to the axis of a pivot door).
  const houseDoors = [];
  for (const leaf of DOOR_LEAVES) {
    const o = D.openings[leaf.idx], [x, z, w, d, , head, , type] = o, cx = x + w / 2, cz = z + d / 2;
    const sides = [-1, 1].map(sg => roomAtPlan(cx + (leaf.alongX ? 0 : sg * 0.45), cz + (leaf.alongX ? sg * 0.45 : 0)));
    const score = r => (r ? 1 : 0) + (r && r.key !== 'pasillo' ? 1 : 0);
    const plan = planSwing(o);
    houseDoors.push({
      kind: 'hinged', idx: leaf.idx, o, type, leaf, alongX: leaf.alongX, len: Math.max(w, d), thick: Math.min(w, d), head, sides,
      fromPlan: !!plan, base: plan || { hingeEnd: false, side: score(sides[1]) >= score(sides[0]) ? 1 : -1, pivotAt: 0 },
      open: false, t: 0, maxAngle: 90, clashes: null, cb: null,
    });
  }
  const slideGlass = [];                          // the sliding leaves' panes [x, z, w, d, y0, y1]: one instanced mesh, two per door
  for (const idx of SLIDING_DOORS) {
    const o = D.openings[idx], [x, z, w, d, sill, head, , type] = o, ax = w > d, len = Math.max(w, d), cx = x + w / 2, cz = z + d / 2;
    const halves = [0, 1].map(h => {
      const pane = [...along(o, h * len / 2, (h + 1) * len / 2, 0.02), sill, head];
      // The leaf's own stiles sit inside the fixed frame (jamb and mullion) and only show once it runs
      const jamb = h ? [len - FR + 0.006, len - 0.006] : [0.006, FR - 0.006], st = new THREE.Group();
      boxes(st, frameMat, [[...along(o, ...jamb, FD - 0.03), sill, head], [...along(o, len / 2 - FR / 2 + 0.006, len / 2 + FR / 2 - 0.006, FD - 0.03), sill, head]]);
      st.visible = false;
      realView.add(noPick(st));
      return { pane, st, at: slideGlass.push(pane) - 1 };
    });
    houseDoors.push({
      kind: 'slide', idx, o, type, alongX: ax, len, halves, mover: 0, open: false, t: 0,
      sides: [-1, 1].map(sg => roomAtPlan(cx + (ax ? 0 : sg * 0.45), cz + (ax ? sg * 0.45 : 0))),
    });
  }
  const slideMesh = trackOpening(noPick(boxes(world, glassMat, slideGlass, false)));
  const doorPickMat = new THREE.MeshBasicMaterial({ visible: false });   // ray-tested, never drawn
  for (const dr of houseDoors) {
    const nm = r => (r ? r.name : 'Exterior');
    dr.label = `${dr.type} · ${nm(dr.sides[0])} ↔ ${nm(dr.sides[1])}`;
    dr.pick = OPENING_PICK[dr.idx];
    dr.pick.userData.info.door = dr;
    if (dr.kind === 'slide') continue;
    dr.cfg = { ...dr.base };
    // An open leaf is clicked where it stands: a pick box that turns with it and shows the same card
    const box = new THREE.Mesh(new THREE.BoxGeometry(dr.alongX ? dr.len : 0.14, dr.head, dr.alongX ? 0.14 : dr.len), doorPickMat);
    box.position.y = dr.head / 2;
    box.userData.info = dr.pick.userData.info;
    dr.leaf.body.add(box);
    poseDoor(dr);
  }

  // Plan-coordinate geometry of a hinged door: pivot, the closed leaf's direction u, the side it opens to n, its arms
  // [direction sign, length] (a pivot door has a tail that sweeps the other side) and three.js' sign of opening.
  // A hinged leaf turns about the wall face it opens to, closed flush with that face; a pivot door about the wall's axis.
  function doorGeom(dr) {
    const [x, z, w, d] = dr.o, { hingeEnd, side, pivotAt } = dr.cfg, ax = dr.alongX, inset = pivotAt || DOOR_GAP;
    const s = hingeEnd ? dr.len - inset : inset, across = pivotAt ? 0 : side * dr.thick / 2, dir = hingeEnd ? -1 : 1;
    const g = {
      px: ax ? x + s : x + w / 2 + across, pz: ax ? z + d / 2 + across : z + s,
      ux: ax ? dir : 0, uz: ax ? 0 : dir, nx: ax ? 0 : side, nz: ax ? side : 0,
      arms: [[1, dr.len - DOOR_GAP - inset]].concat(pivotAt ? [[-1, pivotAt - DOOR_GAP]] : []),
    };
    g.sgn = g.nx * g.uz - g.nz * g.ux > 0 ? 1 : -1;       // +90° about y takes u to (uz, -ux)
    return g;
  }
  function poseDoor(dr) {
    const e = dr.t * dr.t * (3 - 2 * dr.t);                 // eased
    if (dr.kind === 'slide') {
      const run = (dr.mover ? -1 : 1) * (dr.len / 2 - FR) * e, off = 0.028 * Math.min(1, e * 8);   // onto its own track, then along
      dr.halves.forEach((h, i) => {
        const dx = i === dr.mover ? (dr.alongX ? run : off) : 0, dz = i === dr.mover ? (dr.alongX ? off : run) : 0;
        const [px, pz, pw, pd, y0, y1] = h.pane;
        slideMesh.setMatrixAt(h.at, M.makeScale(pw, y1 - y0, pd).setPosition(px + pw / 2 + dx, (y0 + y1) / 2, pz + pd / 2 + dz));
        h.st.position.set(dx, 0, dz);
        h.st.visible = i === dr.mover && e > 0 && wallMode !== 'hidden';
      });
      slideMesh.instanceMatrix.needsUpdate = true;
      return;
    }
    const g = doorGeom(dr), L = dr.leaf, shift = dr.cfg.pivotAt ? 0 : dr.cfg.side * (dr.thick - LEAF_T) / 2;
    L.hinge.position.set(g.px, 0, g.pz);
    L.hinge.rotation.y = g.sgn * e * dr.maxAngle * RAD;
    L.body.position.set(L.cx + (dr.alongX ? 0 : shift) - g.px, 0, L.cz + (dr.alongX ? shift : 0) - g.pz);
    L.body.rotation.y = dr.cfg.hingeEnd ? Math.PI : 0;      // handle on the free edge
  }

  // ---- Clash check ----
  // What a leaf can hit: every tagged element built so far (walls, furniture, fixtures; the plan overlays come later
  // and are symbols), as the plan-view boxes of its meshes between 5 cm and 2 m high (rugs and ceiling lamps are out).
  // ponytail: the leaf is a line (no thickness, no handle) tested degree by degree against boxes shrunk 12 mm; go to
  // swept-volume tests if a clash within ~2 cm ever matters.
  const obstacleRoots = [];
  (function walk(o) {
    const info = o.userData.info;
    if (info) { if (!info.isRoom && !/^(Abertura|Techos|Terminaciones)/.test(info.cat || '')) obstacleRoots.push(o); return; }
    for (const c of o.children) walk(c);
  })(world);
  let obstacleBoxes = null;
  function obstacles() {                         // [x0, z0, x1, z1, root] in plan coordinates, once
    if (obstacleBoxes) return obstacleBoxes;
    obstacleBoxes = [];
    const ox = world.position.x, oz = world.position.z, b = new THREE.Box3(), im = new THREE.Matrix4();
    world.updateWorldMatrix(true, true);
    for (const root of obstacleRoots) {
      const put = m => {
        b.copy(m.geometry.boundingBox).applyMatrix4(im);
        if (b.max.y > 0.05 && b.min.y < 2) obstacleBoxes.push([b.min.x - ox, b.min.z - oz, b.max.x - ox, b.max.z - oz, root]);
      };
      root.traverse(m => {
        if (!m.isMesh || !m.geometry || m.material === pickMat && m !== root) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, im); im.premultiply(m.matrixWorld); put(m); }
        else { im.copy(m.matrixWorld); put(m); }
      });
    }
    return obstacleBoxes;
  }
  function segHitsBox(px, pz, qx, qz, b) {
    let t0 = 0, t1 = 1;
    for (const [p, dd, a, c] of [[px, qx - px, b[0], b[2]], [pz, qz - pz, b[1], b[3]]]) {
      const lo = Math.min(a + 0.012, (a + c) / 2), hi = Math.max(c - 0.012, (a + c) / 2);
      if (Math.abs(dd) < 1e-9) { if (p < lo || p > hi) return false; continue; }
      const u = (lo - p) / dd, v = (hi - p) / dd;
      t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      if (t0 > t1) return false;
    }
    return true;
  }
  const leafEnds = (g, a) => {                   // the leaf at a degrees: [pivot x, pivot z, tip x, tip z] per arm
    const cs = Math.cos(a * RAD), sn = Math.sin(a * RAD), dx = g.ux * cs + g.nx * sn, dz = g.uz * cs + g.nz * sn;
    return g.arms.map(([sg, r]) => [g.px, g.pz, g.px + sg * dx * r, g.pz + sg * dz * r]);
  };
  const cross = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  const segsCross = (a, b) => cross(a[0], a[1], a[2], a[3], b[0], b[1]) * cross(a[0], a[1], a[2], a[3], b[2], b[3]) < 0
    && cross(b[0], b[1], b[2], b[3], a[0], a[1]) * cross(b[0], b[1], b[2], b[3], a[2], a[3]) < 0;
  // Do two doors' leaves ever meet? Leaf of `dr` at a degrees against every position of the other's leaf (3° steps).
  function meetsDoor(seg, other) {
    for (let a = 0; a <= 90; a += 3) if (leafEnds(other, a).some(s => segsCross(seg, s))) return true;
    return false;
  }
  // [{ name, angle, door? }] sorted by angle: what the leaf meets before OPEN_OK degrees. Sets dr.maxAngle (solid things only).
  function doorClashes(dr) {
    if (dr.kind === 'slide') return [];
    if (dr.clashes) return dr.clashes;
    const g = doorGeom(dr), R = g.arms[0][1], hit = new Map();
    const near = obstacles().filter(b => b[0] < g.px + R && b[2] > g.px - R && b[1] < g.pz + R && b[3] > g.pz - R);
    const others = houseDoors.filter(d => d !== dr && d.kind !== 'slide').map(d => [d, doorGeom(d)])
      .filter(([, og]) => Math.hypot(og.px - g.px, og.pz - g.pz) < R + og.arms[0][1]);
    for (let a = 1; a < OPEN_OK; a++) {
      const segs = leafEnds(g, a);
      for (const b of near) if (!hit.has(b[4]) && segs.some(s => segHitsBox(...s, b))) hit.set(b[4], a);
      for (const [d, og] of others) if (!hit.has(d) && segs.some(s => meetsDoor(s, og))) hit.set(d, a);
    }
    dr.clashes = [...hit].map(([k, angle]) => (k.kind ? { name: k.label, angle, door: k } : { name: k.userData.info.name || 'un elemento', angle }))
      .sort((p, q) => p.angle - q.angle);
    dr.maxAngle = Math.min(90, ...dr.clashes.filter(c => !c.door).map(c => c.angle));
    return dr.clashes;
  }
  const clashText = (dr, c) => (c.door
    ? `El barrido de la puerta ${dr.label} se cruza con el de la puerta ${c.name} desde los ${c.angle}°: no se pueden abrir las dos a la vez.`
    : `La puerta ${dr.label} choca con «${c.name}» a los ${c.angle}°: abre hasta ${c.angle}°.`);
  // For the recommendations panel and the automated check: every clash of every door, as plain data
  const doorFacts = () => ({
    hinged: houseDoors.filter(dr => dr.kind !== 'slide').length,
    assumed: houseDoors.filter(dr => dr.kind !== 'slide' && !dr.fromPlan).length,
    clashes: houseDoors.flatMap(dr => doorClashes(dr).map(c => ({
      door: dr.type, idx: dr.idx, label: dr.label, with: c.name, withIdx: c.door ? c.door.idx : -1, kind: c.door ? 'puerta' : 'objeto', angle: c.angle,
      maxAngle: dr.maxAngle, assumed: !dr.fromPlan, text: clashText(dr, c),
    }))),
  });
  window.__casaDoorClashes = () => doorFacts().clashes;

  // ---- Sweep arcs on the floor, as on an architectural plan: blue where the leaf runs free, red from the first clash on ----
  const sweepG = new THREE.Group();
  sweepG.visible = false;
  world.add(noPick(sweepG));
  function buildSweeps() {
    for (const m of sweepG.children) m.geometry.dispose();
    sweepG.clear();
    const pos = [], col = [], lpos = [], lcol = [], Y = 0.03, FREE = [0.1, 0.5, 1], CLASH = [0.95, 0.15, 0.1];
    for (const dr of houseDoors) {
      if (dr.kind === 'slide') continue;
      const g = doorGeom(dr), first = Math.min(90, ...doorClashes(dr).map(c => c.angle));
      for (let a = 0; a < 90; a++) {
        const c = a >= first ? CLASH : FREE, p0 = leafEnds(g, a), p1 = leafEnds(g, a + 1);
        p0.forEach((s, i) => {
          pos.push(s[0], Y, s[1], s[2], Y, s[3], p1[i][2], Y, p1[i][3]);
          lpos.push(s[2], Y, s[3], p1[i][2], Y, p1[i][3]);
          col.push(...c, ...c, ...c); lcol.push(...c, ...c);
          if (a === 89) { lpos.push(s[0], Y, s[1], p1[i][2], Y, p1[i][3]); lcol.push(...c, ...c); }   // the leaf, fully open
        });
      }
    }
    const geo = (p, c) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const fill = new THREE.Mesh(geo(pos, col), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    const line = new THREE.LineSegments(geo(lpos, lcol), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthTest: false }));
    fill.renderOrder = 14; line.renderOrder = 15;
    fill.frustumCulled = line.frustumCulled = false;
    sweepG.add(fill, line);
    noPick(sweepG);
  }

  // ---- Open / close ----
  let doorRaf = 0, doorLast = 0, cardDoor = null;
  function stepDoors(now) {
    const dt = Math.min(0.25, (now - doorLast) / 1000);   // real time: a slow device takes fewer frames, not longer
    doorLast = now;
    let busy = false;
    for (const dr of houseDoors) {
      const goal = dr.open ? 1 : 0;
      if (dr.t === goal) continue;
      dr.t = goal > dr.t ? Math.min(1, dr.t + dt / 0.45) : Math.max(0, dr.t - dt / 0.45);
      poseDoor(dr);
      busy = busy || dr.t !== goal;
    }
    if (!busy) renderer.shadowMap.needsUpdate = true;      // one shadow pass, with the leaves at rest
    render();
    doorRaf = busy ? requestAnimationFrame(stepDoors) : 0;
  }
  function moveDoors(jump) {
    if (jump || REDUCED_MOTION) {
      for (const dr of houseDoors) { dr.t = dr.open ? 1 : 0; poseDoor(dr); }
      renderer.shadowMap.needsUpdate = true;
      render();
    } else if (!doorRaf) { doorLast = performance.now(); doorRaf = requestAnimationFrame(stepDoors); }
    $('btnDoorsAll').textContent = houseDoors.every(d => d.open) ? '🚪 Cerrar todas las puertas' : '🚪 Abrir todas las puertas';
    if (cardDoor && !$('inspector').hidden) doorCard(cardDoor.pick.userData.info);
  }
  // push: also tell the thermal simulation (its checkbox is the state both read)
  function setDoorOpen(dr, open, { jump = false, push = true } = {}) {
    if (open) doorClashes(dr);                    // how far it can open
    dr.open = open;
    if (push && dr.cb && dr.cb.checked !== open) { dr.cb.checked = open; dr.cb.dispatchEvent(new Event('change', { bubbles: true })); }
    moveDoors(jump);
  }
  // «Guardar» (34b): each door as it is, in the order of houseDoors, and back (checked: a save can bring anything)
  const doorState = () => houseDoors.map(d => (d.kind === 'slide' ? [d.open, d.mover] : [d.open, d.cfg.hingeEnd, d.cfg.side]));
  function useDoors(list) {
    if (!Array.isArray(list) || list.length !== houseDoors.length) return;
    houseDoors.forEach((d, i) => {
      const [open, a, side] = Array.isArray(list[i]) ? list[i] : [];
      if (typeof open !== 'boolean') return;
      d.open = open;
      if (d.kind === 'slide') { if (a === 0 || a === 1) d.mover = a; } else if (typeof a === 'boolean' && Math.abs(side) === 1) Object.assign(d.cfg, { hingeEnd: a, side });
    });
    for (const d of houseDoors) d.clashes = null;
    for (const d of houseDoors) if (d.kind !== 'slide') { d.maxAngle = 90; if (d.open) doorClashes(d); }
    moveDoors(true);
  }
  function toggleDoor(dr) {
    setDoorOpen(dr, !dr.open);
    if (dr.open && !$('real').checked) notice('Las hojas de las puertas se ven en modo 3D.', 'Pasar a 3D', () => transitionVisualMode(true, false));
  }
  function reconfigDoor(dr, change) {             // another hinge side, direction or running leaf: same door, new sweep
    change();
    for (const d of houseDoors) d.clashes = null;   // the others' crossings change with it
    for (const d of houseDoors) { d.maxAngle = 90; if (d.open) doorClashes(d); }
    if (sweepG.visible) buildSweeps();
    moveDoors(true);
    recsPanel.refresh();                          // its door clashes (33g-recs.js, declared later: this only runs from a click)
  }

  // ---- The door's part of the inspector card (29-inspector.js calls it for every card) ----
  function doorCard(info) {
    const host = $('insDoor'), dr = cardDoor = (info && info.door) || null;
    host.hidden = !dr;
    host.textContent = '';
    if (!dr) return;
    const line = (text, cls = '') => host.appendChild(Object.assign(document.createElement('p'), { textContent: text, className: cls }));
    const btn = (text, fn, cls = '') => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text, className: cls }); b.addEventListener('click', fn); return b; };
    const row = (...bs) => { const d = document.createElement('div'); d.className = 'ins-door-row'; d.append(...bs); host.appendChild(d); };
    const aviso = () => { if (!document.querySelector('#insMeta .ins-aviso')) line(AVISO.short, 'ins-door-foot'); };   // unless the card already has it (29)
    const t = D.types[dr.type];
    line(dr.label, 'ins-door-name');
    row(btn(dr.open ? 'Cerrar' : 'Abrir', () => toggleDoor(dr), 'primary'));
    if (dr.kind === 'slide') {
      line(`Abertura de ${num(t.w)} m (planilla) · paso libre con una hoja corrida: ≈ ${num(dr.len / 2 - 1.5 * FR)} m.`);
      line('⚠️ Hoja que corre supuesta: el plano no lo indica, confirmar con el proveedor de aberturas.', 'ins-door-warn');
      row(btn('Correr la otra hoja', () => reconfigDoor(dr, () => { dr.mover = 1 - dr.mover; })));
      aviso();
      return;
    }
    const clashes = doorClashes(dr), R = doorGeom(dr).arms[0][1], changed = ['hingeEnd', 'side'].some(k => dr.cfg[k] !== dr.base[k]);
    const clear = Math.min(R - 0.032 - (dr.cfg.pivotAt ? LEAF_T / 2 : LEAF_T - DOOR_GAP), R * Math.sin(dr.maxAngle * RAD) - 0.032);
    line(`Abertura de ${num(t.w)} m (planilla) · paso libre con la hoja abierta: ≈ ${num(Math.max(0, clear))} m${dr.cfg.pivotAt ? ' del lado mayor (puerta pivotante)' : ''}.`);
    if (changed) line(dr.fromPlan ? 'Probando otra apertura: no es la que dibuja el plano.' : 'Probando otra apertura (la original también era supuesta).', 'ins-door-warn');
    else if (dr.fromPlan) line('Bisagra y sentido de apertura según el arco dibujado en el plano.');
    else line('⚠️ Sentido de apertura supuesto, confirmar en el plano.', 'ins-door-warn');
    row(btn('Bisagra del otro lado', () => reconfigDoor(dr, () => { dr.cfg.hingeEnd = !dr.cfg.hingeEnd; })),
        btn('Abrir para el otro lado', () => reconfigDoor(dr, () => { dr.cfg.side = -dr.cfg.side; })),
        ...(changed ? [btn('Volver a la original', () => reconfigDoor(dr, () => { dr.cfg = { ...dr.base }; }))] : []));
    if (!clashes.length) line('✓ Sin choques: abre los 90° completos.', 'ins-door-ok');
    for (const c of clashes) {
      line(c.door ? `Su barrido se cruza con el de la puerta ${c.name} desde los ${c.angle}°: no se pueden abrir las dos a la vez.`
        : `Choca con «${c.name}» a los ${c.angle}°: abre hasta ${c.angle}°.`, 'ins-door-clash');
    }
    line('Chequeo orientativo con el volumen de cada mueble: no cuenta picaportes ni zócalos.', 'ins-door-foot');
    aviso();
  }

  // ---- Menu: every door at once, sweep arcs ----
  $('btnDoorsAll').addEventListener('click', () => {
    const open = !houseDoors.every(d => d.open), all = $(open ? 'hvacDoorsOpen' : 'hvacDoorsClose');
    for (const dr of houseDoors) { if (open) doorClashes(dr); dr.open = open; }
    if (houseDoors.some(d => d.cb)) all.click();  // the simulation takes them in one go (linkHvacDoors hears that click)
    moveDoors(false);
    if (open && !$('real').checked) notice('Las hojas de las puertas se ven en modo 3D.', 'Pasar a 3D', () => transitionVisualMode(true, false));
  });
  $('doorSweeps').addEventListener('change', () => {
    const on = $('doorSweeps').checked;
    if (on) buildSweeps();
    sweepG.visible = on;
    if (on && $('roof').checked && navMode === 'orbit') { $('roof').checked = false; apply(); }   // the arcs are on the floor
    render();
  });

  // ---- One state with the thermal simulation: its checkboxes, in the order of the hinged doors ----
  function linkHvacDoors() {
    const cbs = [...document.querySelectorAll('#hvacDoors input[type=checkbox]')];
    let i = 0;
    for (const dr of houseDoors) {
      const cb = cbs[i];
      if (dr.kind !== 'slide' && cb && cb.parentElement.textContent.trim().startsWith(dr.type + ' ·')) { dr.cb = cb; i++; }
    }
    const adopt = jump => {
      for (const dr of houseDoors) if (dr.cb) { if (dr.cb.checked) doorClashes(dr); dr.open = dr.cb.checked; }
      moveDoors(jump);
    };
    $('hvacDoors').addEventListener('change', e => {
      const dr = houseDoors.find(d => d.cb === e.target);
      if (dr) setDoorOpen(dr, e.target.checked, { push: false });
    });
    for (const id of ['hvacDoorsOpen', 'hvacDoorsClose']) $(id).addEventListener('click', () => adopt(false));
    const hud = $('hvacHud');
    new MutationObserver(() => { if (!hud.hidden) adopt(true); }).observe(hud, { attributes: true, attributeFilter: ['hidden'] });
    if (!hud.hidden) adopt(true);
  }
  queueMicrotask(linkHvacDoors);                  // after 32-hvac.js has built its panel

