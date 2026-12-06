  // ============================================================================
  // SECURITY PLAN (its own dock button and HUD, built by pointPlan() in 33-elec.js like the network plan): a proposal-level
  // layout of CCTV cameras, intrusion sensors, smoke / CO detectors and the alarm panel. The plan data gives the openings:
  // every exterior door and window gets a magnetic contact, large glazing a glass-break detector. Cameras, motion
  // detectors, smoke detectors and the panel are placed by hand on real walls. A camera's view is cast as rays against the
  // walls and the closed doors and windows with segHitsBox() (29b-doors.js), clipped at the lot line (inLot, 06) and drawn
  // on the ground. Every equipment figure is an ASSUMPTION until the equipment is chosen; no money anywhere.
  // ============================================================================
  // `var`, not const: 33g-recs.js comes earlier in the bundle and builds its list once while the page loads; it reads
  // segPlan as undefined then and skips this layer, and the list is refreshed at the end of this file.
  var segPlan = (() => {
    const btn = $('btnSegPlan'), hud = $('segHud');
    const n1 = v => v.toFixed(1).replace('.', ','), n0 = v => String(Math.round(v));
    const join = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a[0] || '');
    Object.assign(PLAN_CAT, {
      cam:      { color: '#be123c', hex: 0xbe123c, shape: 'diamond', label: 'Cámara' },
      contacto: { color: '#2563eb', hex: 0x2563eb, shape: 'circle',  label: 'Contacto magnético' },
      pir:      { color: '#7c3aed', hex: 0x7c3aed, shape: 'hex',     label: 'Detector de movimiento' },
      vidrio:   { color: '#0891b2', hex: 0x0891b2, shape: 'oct',     label: 'Detector de rotura de vidrio' },
      fuego:    { color: '#ea580c', hex: 0xea580c, shape: 'burst',   label: 'Detector de humo / CO' },
      central:  { color: '#334155', hex: 0x334155, shape: 'square',  label: 'Central de alarma' },
    });

    // ---- Equipment: ASSUMPTIONS until bought (the panel says "supuesto") ----
    // Camera: 4 MP sensor, 2560 px across; 2,8 mm lens ≈ 100° × 54°; tilted so the top of the picture sits 5° under the
    // horizon; infrared reach 30 m; at +2,40 m (walls are 2,60 m) on a 0,12 m bracket; 4 Mb/s each, 30 days of recording.
    const CAM = { px: 2560, hfov: 100, vfov: 54, top: 5, ir: 30, y: 2.40, arm: 0.12, mbps: 4, days: 30 };
    // Pixel density on the target, EN 62676-4:2015 (= IEC 62676-4:2014; values checked in a camera maker's public summary of
    // the standard, not in its text): detection 25 px/m, identification 250 px/m (IEC 62676-4:2025 keeps 250 px/m to identify).
    // The scene is 2·d·tan(hfov/2) wide at distance d, so a level of L px/m reaches d = px / (2·L·tan(hfov/2)), measured to
    // a face 1,6 m above the ground.
    const tanH = Math.tan(CAM.hfov / 2 * RAD), D_ID = CAM.px / (2 * 250 * tanH), D_DET = CAM.px / (2 * 25 * tanH);
    const RANGE = Math.min(D_DET, CAM.ir), FACE = 1.6, LOW = Math.tan((CAM.top + CAM.vfov) * RAD);
    const PIR = { y: 2.30, fov: 90, r: 12 }, GB_R = 6;                 // m: wide-angle PIR and glass-break reach (ASSUMED)
    const BIG_GLASS = 2;                                               // m²: glazing this large gets a glass-break detector (criterion of this proposal)
    // Standby current on battery, mA, and the panel's 12 V battery (ASSUMED typical figures, until the data sheets)
    const MA = { central: 80, teclado: 30, pir: 15, vidrio: 20, humo: 0.1, sirenaExt: 15, comunicador: 60 }, BAT = { ah: 7, use: 0.8 };

    // ---- What a camera cannot see through: the walls as built in 3D (04-building-walls.js, the pieces standing from the
    // floor past 1,8 m: lintels and low sills are out) and every door and window, closed (glass reflects the infrared) ----
    const BLOCK = [], bb = new THREE.Box3(), wp = world.position;
    world.updateMatrixWorld(true);
    for (const { mesh } of wallRecords) {
      bb.setFromObject(mesh);
      if (bb.min.y < 1 && bb.max.y > 1.8) BLOCK.push([bb.min.x - wp.x, bb.min.z - wp.z, bb.max.x - wp.x, bb.max.z - wp.z]);
    }
    for (const [x, z, w, d, , , , type] of D.openings) if (type) BLOCK.push([x, z, x + w, z + d]);
    const blocked = (ax, az, bx, bz) => BLOCK.some(b => segHitsBox(ax, az, bx, bz, b));
    // How far a ray gets before a wall or, with lot, the lot line: bisection to 1 cm on the walls it crosses
    function reach(x, z, dx, dz, R, lot) {
      const near = BLOCK.filter(b => segHitsBox(x, z, x + dx * R, z + dz * R, b));
      const stop = t => near.some(b => segHitsBox(x, z, x + dx * t, z + dz * t, b)) || (lot && !inLot(x + dx * t, z + dz * t));
      if (!stop(R)) return R;
      let lo = 0, hi = R;
      while (hi - lo > 0.01) { const m = (lo + hi) / 2; if (stop(m)) hi = m; else lo = m; }
      return lo;
    }
    // Ground level: the floor (0) on the slab and the deck, the terrain elsewhere (the back yard is ~3 m under the floor)
    const slab = D.roof.map(([x, z, w, d]) => [x, z, x + w, z + d]);
    if (D.fittings && D.fittings.deck) { const [x, z, w, d] = D.fittings.deck; slab.push([x, z, x + w, z + d]); }
    const onSlab = (x, z) => slab.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
    const floorY = (x, z) => (onSlab(x, z) ? 0 : groundAt(x, z));
    const DIR8 = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'];
    const dirName = yaw => DIR8[Math.round((((yaw % 360) + 360) % 360) / 45) % 8];
    const FACE_N = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
    const FACE_TXT = { north: 'Norte', south: 'Sur', east: 'Este', west: 'Oeste' };
    const roomName = k => PLAN_ROOM_NAMES[k] || k;
    const rackRoom = roomName('oficina2');

    // ---- Exterior openings, from the plan: one side in a heated room, the other outdoors (galleries and deck count as
    // outdoors). `out`: a point 0,7 m in front of it on the outside, where a camera should see someone. ----
    const EXT = [];
    D.openings.forEach(([x, z, w, d, sill, head, glazed, type], idx) => {
      if (!type) return;
      const ax = w > d, cx = x + w / 2, cz = z + d / 2;
      const sides = [-1, 1].map(sg => [cx + (ax ? 0 : sg * (w / 2 + 0.7)), cz + (ax ? sg * (d / 2 + 0.7) : 0)]);
      const rooms = sides.map(([px, pz]) => roomAtPlan(px, pz)), inside = rooms.map(r => !!r && r.sec === 'Interior');
      if (inside[0] === inside[1]) return;
      const i = inside[0] ? 0 : 1, t = D.types[type], outRoom = rooms[1 - i];
      EXT.push({ idx, type, t, door: type[0] === 'P', glazed: !!glazed, area: t.w * t.h, x, z, w, d, sill, head, ax, i,
        room: rooms[i].key, out: sides[1 - i], label: `${type} ${roomName(rooms[i].key)}${outRoom ? ` → ${roomName(outRoom.key)}` : ''}` });
    });
    // Two of a kind in the same wall (the plan names both alike): tell them apart by where they sit
    const twins = EXT.map(o => EXT.filter(q => q.label === o.label));
    EXT.forEach((o, k) => {
      if (twins[k].length !== 2) return;
      const p = twins[k].find(q => q !== o);
      o.label += o.ax ? (o.x < p.x ? ' (Oeste)' : ' (Este)') : (o.z < p.z ? ' (Norte)' : ' (Sur)');
    });

    // ---- Cameras (by hand, on real walls: x/z on the wall face, `face` the side it looks out of, yaw 0 = North of the plan).
    // Mounts and headings were chosen by comparing candidates on the walls with the perimeter-strip figure below: every
    // exterior door seen and the most strip for seven cameras. Each corner's own blind spot is watched from another one.
    // Then every exterior opening seen with one more: no mount that sees V6 (in the recess between the offices and the
    // quincho) shortens a blind stretch, but C6 sees it ~1 m along its own wall with nothing lost, so the eighth, C8, takes
    // the mount that adds the most strip (it closes the blind stretch West of the cochera). ----
    const CAMS = [
      { id: 'cam_frente', code: 'C1', room: 'exterior', x: 13.48, z: 31.876, face: 'north', yaw: 330, on: 'de la columna',
        title: 'Cámara C1 · Frente y puerta principal',
        why: 'En la columna Suroeste de la cochera, mirando al Noroeste: ve el camino a la puerta principal P1, la fachada del Estar que da al frente y las ventanas del Estar hacia la cochera. La cara de quien toca timbre la ve el videoportero del plano de Red.' },
      { id: 'cam_cochera', code: 'C2', room: 'cochera', x: 18.72, z: 26.252, face: 'south', yaw: 180,
        title: 'Cámara C2 · Cochera y entrada de autos',
        why: 'En el muro del fondo de la cochera, arriba de la boca Cat6A que el plano de Red reserva para una cámara: ve la cochera, los autos y la entrada hasta la calle.' },
      { id: 'cam_so', code: 'C3', room: 'exterior', x: 8.314, z: 28.70, face: 'west', yaw: 310,
        title: 'Cámara C3 · Lateral Oeste',
        why: 'En la esquina Suroeste del Estar, mirando al Noroeste: ve la fachada Oeste con la puerta ventana del comedor y el costado Oeste del lote.' },
      { id: 'cam_lav', code: 'C4', room: 'exterior', x: 12.0, z: 17.667, face: 'north', yaw: 325,
        title: 'Cámara C4 · Deck y ala de dormitorios',
        why: 'En el muro Norte del lavadero, en la esquina del deck, mirando al Noroeste: ve el deck con la puerta ventana PV2 del pasillo, la ventana del lavadero y la fachada Oeste del ala de dormitorios.' },
      { id: 'cam_no', code: 'C5', room: 'exterior', x: 12.45, z: 5.937, face: 'north', yaw: 35,
        title: 'Cámara C5 · Fondo (fachada Norte)',
        why: 'En la esquina Noroeste del vestidor, mirando al Norte-Noreste: ve la fachada Norte, el lado de la casa más alejado de la calle, y el fondo del lote.' },
      { id: 'cam_ne', code: 'C6', room: 'exterior', x: 17.856, z: 6.71, face: 'east', yaw: 135,
        title: 'Cámara C6 · Lateral Este',
        why: 'En el muro Este del baño principal, a ~1 m de su esquina Noreste, mirando al Sureste: ve las fachadas Este del dormitorio y las oficinas, la ventana V6 del baño de servicio (queda en un entrante entre las oficinas y el quincho; desde la esquina la tapaba el propio muro) y el costado Este del lote.' },
      { id: 'cam_quincho', code: 'C7', room: 'exterior', x: 19.40, z: 26.087, face: 'north', yaw: 330,
        title: 'Cámara C7 · Quincho y lateral Este',
        why: 'En la cara Norte del muro de la cochera, al Este del quincho, mirando al Noroeste: ve el lado abierto del quincho, que es la otra entrada a la casa, y el lateral Este hasta las oficinas.' },
      { id: 'cam_porche', code: 'C8', room: 'exterior', x: 12.24, z: 29.30, face: 'east', yaw: 135,
        title: 'Cámara C8 · Porche de entrada',
        why: 'En el muro lateral Oeste del porche de la puerta principal, mirando al Sureste: identifica la cara de quien se acerca por el frente y ve el costado Oeste de la cochera, donde quedaba un tramo ciego. Con el lote y la cochera abiertos, el frente es por donde cualquiera llega hasta la puerta.' },
    ];
    const K = 49, NS = 24;                           // rays across a camera's field, samples along each ray
    for (const c of CAMS) {
      const [nx, nz] = FACE_N[c.face];
      c.ox = c.x + nx * CAM.arm; c.oz = c.z + nz * CAM.arm;
      c.drop = -floorY(c.ox + nx * 0.5, c.oz + nz * 0.5);
      c.rays = [];
      let beyond = Infinity;
      for (let k = 0; k < K; k++) {
        const a = (c.yaw - CAM.hfov / 2 + CAM.hfov * k / (K - 1)) * RAD, dx = Math.sin(a), dz = -Math.cos(a);
        const wall = reach(c.ox, c.oz, dx, dz, RANGE, false), far = reach(c.ox, c.oz, dx, dz, wall, true);
        if (far < wall - 0.05) {                     // past the lot line before any wall: privacy (street or neighbour?)
          beyond = Math.min(beyond, far);
          if (onStreet(c.ox + dx * (far + 1), c.oz + dz * (far + 1), 1)) c.street = true; else c.neighbour = true;
        }
        let near = 1.5;                              // the strip under the camera the tilt leaves out (ground there)
        for (let i = 0; i < 3; i++) near = (CAM.y - floorY(c.ox + dx * near, c.oz + dz * near)) / LOW;
        c.rays.push({ dx, dz, near, far });
      }
      c.beyond = beyond;
      const nears = c.rays.map(r => r.near);
      c.nearTxt = `${n1(Math.min(...nears))}${Math.max(...nears) - Math.min(...nears) > 0.2 ? `–${n1(Math.max(...nears))}` : ''}`;
    }
    // Is the ground at (x, z) in camera c's picture? Inside the horizontal field, past the strip under the camera, within
    // range and with nothing in between. 0: no, 1: detection, 2: identification (a face 1,6 m above that ground).
    function sees(c, x, z) {
      const dx = x - c.ox, dz = z - c.oz, r = Math.hypot(dx, dz), off = ((Math.atan2(dx, -dz) / RAD - c.yaw) % 360 + 540) % 360 - 180;
      if (Math.abs(off) > CAM.hfov / 2 || r > RANGE) return 0;
      const g = floorY(x, z);
      if (r < (CAM.y - g) / LOW || blocked(c.ox, c.oz, x, z)) return 0;
      return Math.hypot(r, CAM.y - g - FACE) <= D_ID ? 2 : 1;
    }

    // ---- Perimeter strip: 1 m outside the footprint (roofs + deck), sampled every ~0,25 m inside the lot ----
    const OFF = 1, STEP = 0.25;
    const grown = slab.map(([a, b, c, d]) => [a - OFF, b - OFF, c + OFF, d + OFF]);
    const inGrown = (x, z) => grown.some(r => x > r[0] + 1e-6 && x < r[2] - 1e-6 && z > r[1] + 1e-6 && z < r[3] - 1e-6);
    // Samples are linked along each rectangle's edge (a corner sample is shared by its two edges); where an edge runs
    // into the next rectangle the loose ends are joined, so LINKS is the strip as a chain of short segments.
    const RING = [], ringAt = new Map(), LINKS = [];
    const sample = (x, z, side) => {
      const key = `${Math.round(x * 20)},${Math.round(z * 20)}`;
      if (ringAt.has(key)) return ringAt.get(key);
      if (inGrown(x, z) || !inLot(x, z)) return -1;
      const hits = CAMS.map(cm => sees(cm, x, z));
      ringAt.set(key, RING.length);
      return RING.push({ x, z, side, hits, det: hits.filter(Boolean).length, id: hits.includes(2) }) - 1;
    };
    const dist = (i, j) => Math.hypot(RING[i].x - RING[j].x, RING[i].z - RING[j].z);
    for (const [a, b, c, d] of grown) {
      for (const [x0, z0, x1, z1, side] of [[a, b, c, b, 'Norte'], [c, b, c, d, 'Este'], [a, d, c, d, 'Sur'], [a, b, a, d, 'Oeste']]) {
        const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / STEP));
        let prev = -1;
        for (let i = 0; i <= n; i++) {
          const k = sample(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, side);
          if (k >= 0 && prev >= 0 && k !== prev) LINKS.push([prev, k, dist(prev, k)]);
          prev = k;
        }
      }
    }
    const degree = RING.map(() => 0);
    for (const [i, j] of LINKS) { degree[i]++; degree[j]++; }
    const ends = RING.map((_, i) => i).filter(i => degree[i] === 1);
    for (const i of ends) {
      if (degree[i] !== 1) continue;
      const j = ends.filter(k => k !== i && degree[k] === 1).sort((p, q) => dist(i, p) - dist(i, q))[0];
      if (j !== undefined && dist(i, j) <= STEP * 2) { LINKS.push([i, j, dist(i, j)]); degree[i]++; degree[j]++; }
    }
    const sumLen = test => LINKS.reduce((s, [i, j, len]) => s + (test(RING[i], RING[j]) ? len : 0), 0);
    const ringM = sumLen(() => true), pct = m => (ringM ? 100 * m / ringM : 0);
    const cover = { det: pct(sumLen((p, q) => p.det && q.det)), id: pct(sumLen((p, q) => p.id && q.id)), two: pct(sumLen((p, q) => p.det > 1 && q.det > 1)) };
    for (const c of CAMS) { const k = CAMS.indexOf(c); c.ringM = sumLen((p, q) => p.hits[k] && q.hits[k]); }
    // Blind stretches: runs of samples no camera sees, longer than 0,5 m, named after the nearest room
    const nearestRoom = (x, z) => ROOM_BOUNDS.reduce((best, r) => {
      const dd = Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
      return dd < best[0] ? [dd, r] : best;
    }, [Infinity, null])[1];
    const BLIND = [], done = new Set();
    RING.forEach((p, i) => {
      if (p.det || done.has(i)) return;
      const run = [i], stack = [i];
      done.add(i);
      while (stack.length) {
        const a = stack.pop();
        for (const [u, v] of LINKS) {
          const b = u === a ? v : v === a ? u : -1;
          if (b < 0 || done.has(b) || RING[b].det) continue;
          done.add(b); run.push(b); stack.push(b);
        }
      }
      const inRun = new Set(run), len = LINKS.reduce((s, [u, v, l]) => s + (inRun.has(u) && inRun.has(v) ? l : 0), 0);
      if (len < 0.5) return;
      const cx = run.reduce((s, k) => s + RING[k].x, 0) / run.length, cz = run.reduce((s, k) => s + RING[k].z, 0) / run.length;
      const sides = run.map(k => RING[k].side), side = sides.sort((a, b) => sides.filter(s => s === b).length - sides.filter(s => s === a).length)[0];
      const r = nearestRoom(cx, cz);
      BLIND.push({ len, side, near: r ? roomName(r.key) : 'la casa', x: cx, z: cz });
    });
    BLIND.sort((a, b) => b.len - a.len);
    for (const o of EXT) o.cams = CAMS.filter(c => sees(c, ...o.out)).map(c => c.code);

    // ---- The rest of the devices ----
    const SEG_ZONES = {};                            // key -> { n, name, kind }, numbered in order of first use
    const zone = (key, name, kind) => (SEG_ZONES[key] = SEG_ZONES[key] || { n: Object.keys(SEG_ZONES).length + 1, name, kind, devs: [] });
    const WIN_ZONE = {                               // windows share a zone by wing (criterion of this proposal)
      dormitorio: 'Ventanas · dormitorio, vestidor y baño principal', vestidor: 'Ventanas · dormitorio, vestidor y baño principal',
      bano_ppal: 'Ventanas · dormitorio, vestidor y baño principal', oficina1: 'Ventanas · oficinas', oficina2: 'Ventanas · oficinas',
      lavadero: 'Ventanas · lavadero y baño de servicio', bano_serv: 'Ventanas · lavadero y baño de servicio',
    };
    const POINTS = [];
    const put = (pt, z) => { pt.zone = z; if (z) z.devs.push(pt); POINTS.push(pt); return pt; };
    for (const c of CAMS) {
      const [nx, nz] = FACE_N[c.face];
      put({ ...c, cat: 'cam', circ: 'PoE', y: CAM.y, dx: nx * 0.45, dz: nz * 0.45, size: 0.46, box: [0.12, 0.12, 0.26], kind: 'cam', cam: c }, null);
    }
    // Magnetic contacts: every exterior opening, on the frame, inside, near the top of the jamb at the opening's end
    zone('P1', 'Puerta principal P1', 'Retardada: da tiempo a desarmar en el teclado');
    for (const o of EXT) {
      const len = Math.max(o.w, o.d), lo = o.i === 0;  // the heated room is on the low side (x or z)
      const x = o.ax ? o.x + len - 0.08 : (lo ? o.x : o.x + o.w), z = o.ax ? (lo ? o.z : o.z + o.d) : o.z + len - 0.08;
      const face = o.ax ? (lo ? 'north' : 'south') : (lo ? 'west' : 'east');
      const z0 = o.type === 'P1' ? SEG_ZONES.P1 : o.door ? zone(`d${o.idx}`, `Puerta ventana ${o.label}`, 'Instantánea')
        : zone(WIN_ZONE[o.room] || `w${o.room}`, WIN_ZONE[o.room] || `Ventanas · ${roomName(o.room)}`, 'Instantánea');
      const [fx, fz] = FACE_N[face];
      put({ id: `mg_${o.idx}`, code: 'MG', room: o.room, cat: 'contacto', circ: 'Alarma', x, z, y: o.head - 0.12, face,
        dx: fx * 0.32, dz: fz * 0.32, size: 0.30, box: [0.08, 0.03, 0.02], kind: 'contacto', o,
        title: `Contacto magnético · ${o.type} ${o.t.name} (${roomName(o.room)})` }, z0);
    }
    // Glass-break: one per room with large glazing, on the ceiling 0,6 m off the room's centre, away from that glazing
    const gbRooms = [...new Set(EXT.filter(o => o.glazed && o.area >= BIG_GLASS).map(o => o.room))];
    for (const key of gbRooms) {
      const r = ROOM_BOUNDS.find(b => b.key === key), glass = EXT.filter(o => o.room === key && o.glazed && o.area >= BIG_GLASS);
      const gx = glass.reduce((s, o) => s + o.x + o.w / 2, 0) / glass.length, gz = glass.reduce((s, o) => s + o.z + o.d / 2, 0) / glass.length;
      const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, l = Math.hypot(cx - gx, cz - gz) || 1;
      const x = cx + (cx - gx) / l * 0.6, z = cz + (cz - gz) / l * 0.6;
      const far = Math.max(...glass.flatMap(o => [[o.x, o.z], [o.x + o.w, o.z + o.d]].map(([px, pz]) => Math.hypot(px - x, pz - z, H - (o.sill + o.head) / 2))));
      const priv = ['dormitorio', 'oficina1', 'oficina2', 'vestidor', 'bano_ppal'].includes(key);
      put({ id: `gb_${key}`, code: 'RV', room: key, cat: 'vidrio', circ: 'Alarma', x, z, y: H - 0.03, face: 'ceil', size: 0.34,
        box: [0.09, 0.03, 0.09], kind: 'vidrio', glass, far, title: `Detector de rotura de vidrio · ${r.name}` },
        zone(priv ? 'gbPriv' : 'gbSoc', priv ? 'Rotura de vidrio · dormitorio y oficinas' : 'Rotura de vidrio · zona social y pasillo', 'Instantánea'));
    }
    // Motion detectors: the two circulation areas an intruder has to cross
    const PIRS = [
      { id: 'pir_pas', room: 'pasillo', x: 13.26, z: 12.573, face: 'south', yaw: 190, title: 'Detector de movimiento · Pasillo',
        mode: 'Interior: se anula al armar «En casa» o «Noche»',
        why: 'En el extremo Norte del pasillo, al lado de la puerta del dormitorio, mirando a lo largo: todo el que va de la zona social a los dormitorios u oficinas lo cruza, también quien entre por la puerta ventana PV2 del deck.' },
      { id: 'pir_soc', room: 'cocina', x: 8.56, z: 20.454, face: 'south', yaw: 135, title: 'Detector de movimiento · Cocina, comedor y estar',
        mode: 'Interior: se anula al armar «En casa»; con «Noche» queda activo',
        why: 'En la esquina Noroeste de la cocina, mirando en diagonal: un solo sector de 90° abarca la cocina, el comedor y el estar, con las dos puertas ventana PV1 y la puerta principal.' },
    ];
    for (const p of PIRS) {
      p.rays = [];
      for (let k = 0; k < 25; k++) {
        const a = (p.yaw - PIR.fov / 2 + PIR.fov * k / 24) * RAD, dx = Math.sin(a), dz = -Math.cos(a);
        p.rays.push({ dx, dz, far: reach(p.x + FACE_N[p.face][0] * 0.05, p.z + FACE_N[p.face][1] * 0.05, dx, dz, PIR.r, false) });
      }
      const [fx, fz] = FACE_N[p.face];
      put({ ...p, code: 'PIR', cat: 'pir', circ: 'Alarma', y: PIR.y, dx: fx * 0.35, dz: fz * 0.35, size: 0.36, box: [0.07, 0.11, 0.05], kind: 'pir', pir: p },
        zone(p.id, p.title.replace('Detector de m', 'M'), `${p.mode}; sigue el retardo de la puerta principal`));
    }
    // Smoke (one with CO): NFPA 72 (2022) 29.8.1.1, every sleeping room, outside the sleeping area within 6,4 m of its door
    // and every level; kept ≥ 3 m from the hob and ≥ 0,9 m from a bathroom door with a shower (checked in a municipal
    // summary of the code, not in the official text). The laundry one is this proposal's own criterion.
    const fire = zone('fuego', 'Humo y CO', '24 h: avisa aunque la alarma esté desarmada');
    const SMOKE = [
      { id: 'hum_dor', room: 'dormitorio', x: 14.20, z: 10.46, title: 'Detector de humo · Dormitorio',
        why: 'NFPA 72 pide un detector en cada dormitorio (art. 29.8.1.1).' },
      { id: 'hum_pas', room: 'pasillo', x: 12.91, z: 14.30, title: 'Detector de humo · Pasillo de los dormitorios',
        why: 'NFPA 72 pide uno fuera del área de dormitorios, a menos de 6,4 m de la puerta de cada dormitorio, y uno por nivel (art. 29.8.1.1). Este queda a ~2 m de la puerta del dormitorio y lejos de las puertas de los baños.' },
      { id: 'hum_soc', room: 'comedor', x: 10.93, z: 26.0, co: true, title: 'Detector combinado de humo y monóxido de carbono (CO) · Comedor y estar',
        why: 'Cubre la zona social a más de 3 m del anafe (cerca de la cocina el humo de cocinar da falsas alarmas: por eso la cocina no lleva detector de humo; si se quiere, uno térmico). CO: la casa no tiene artefactos a gas (calefacción, agua caliente y cocina son eléctricas); la única combustión es el asador a leña o carbón del quincho, que es semiabierto. El CO se mide en el comedor, el ambiente cerrado que da al quincho por la puerta ventana (criterio de esta propuesta, no de una norma).' },
      { id: 'hum_lav', room: 'lavadero', x: 10.0, z: 19.4, title: 'Detector de humo · Lavadero',
        why: 'Criterio de esta propuesta, no de una norma: ahí están el tablero principal, la caldera y el termotanque eléctricos.' },
    ];
    for (const s of SMOKE) put({ ...s, code: s.co ? 'H+CO' : 'H', cat: 'fuego', circ: 'Alarma', y: H - 0.03, face: 'ceil', size: 0.36, box: [0.11, 0.05, 0.11], kind: 'fuego' }, fire);
    // Panel, keypads and sirens
    const CENTRAL = [
      { id: 'seg_central', code: 'CEN', room: 'oficina2', x: 13.561, z: 16.20, y: 1.15, face: 'east', size: 0.46, box: [0.30, 0.36, 0.09],
        title: 'Central de alarma con batería y comunicador',
        why: `Adentro y fuera de la vista desde la calle, debajo del rack de red de ${rackRoom} (el comunicador va por cable al switch) y al lado de la toma con UPS del plano eléctrico.` },
      { id: 'seg_tec1', code: 'TEC', room: 'estar', x: 11.70, z: 28.858, y: 1.45, face: 'north', size: 0.38, box: [0.15, 0.11, 0.03],
        title: 'Teclado 1 · Entrada principal', why: 'Al lado de la puerta principal P1, del lado de adentro: es la puerta con retardo, por donde se entra a desarmar.' },
      { id: 'seg_tec2', code: 'TEC', room: 'pasillo', x: 12.416, z: 13.10, y: 1.45, face: 'east', size: 0.38, box: [0.15, 0.11, 0.03],
        title: 'Teclado 2 · Pasillo de los dormitorios', why: 'Junto a la puerta del dormitorio: para armar «Noche» (perímetro y zona social) sin ir hasta la entrada.' },
      { id: 'seg_sir_int', code: 'SI', room: 'pasillo', x: 13.402, z: 16.90, y: 2.35, face: 'west', size: 0.36, box: [0.12, 0.12, 0.05],
        title: 'Sirena interior', why: 'En el centro de la casa (pasillo), para que se oiga en todos los ambientes.' },
      { id: 'seg_sir_ext', code: 'SE', room: 'exterior', x: 9.40, z: 29.004, y: 2.40, face: 'south', size: 0.40, box: [0.22, 0.28, 0.09],
        title: 'Sirena exterior con luz destellante', why: 'En la fachada del Estar que da al frente: se ve y se oye desde la calle y queda alta, fuera del alcance de la mano.' },
    ];
    for (const p of CENTRAL) {
      const [fx, fz] = FACE_N[p.face];
      put({ ...p, cat: 'central', circ: 'Alarma', dx: fx * 0.32, dz: fz * 0.32, kind: 'central' }, null);
    }

    // Room filter: the rooms that have a device, interior first in plan order, the outside last
    const ORDER = [...ROOM_BOUNDS.map(r => r.key), 'exterior'];
    for (const key of [...new Set(POINTS.map(p => p.room))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))) {
      $('segRoomFilter').append(new Option(roomName(key), key));
    }
    const plan = pointPlan({ btn, hud, id: 'seg', cnt: 'sc', flag: 'isSeg', plan: 'Seguridad', unit: 'equipos', points: POINTS,
      cats: ['cam', 'contacto', 'pir', 'vidrio', 'fuego', 'central'], extra: ['pirz'], onOpen() {
        if (matchMedia('(max-width: 720px)').matches && !$('panel').classList.contains('collapsed')) $('btnPanelCollapse').click();   // the sheet's header stays in view
      } });
    const { LAYERS } = plan;

    // ---- Drawn on the ground: camera fields (darker where they identify) and the perimeter strip (gold seen, red blind:
    // both stand out on the white drawing and on the grass). Two copies: flat on the drawing in Plano (planView) and on
    // the terrain in Realista (realView, lifted clear of it); apply() shows one. ----
    const COL_ID = [0.11, 0.31, 0.85, 0.55], COL_DET = [0.22, 0.65, 0.97, 0.3], COL_OK = [0.92, 0.70, 0.03, 0.95], COL_BLIND = [0.86, 0.15, 0.15, 0.95];
    const vtxMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const geom = (pos, col, idx) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      g.setIndex(idx);
      return g;
    };
    function groundLayer(yAt, lift) {
      const pos = [], col = [], idx = [];
      for (const c of CAMS) {
        const base = pos.length / 3;
        for (const r of c.rays) for (let j = 0; j < NS; j++) {
          const t = j / (NS - 1), d = r.near + Math.max(0, r.far - r.near) * t * t;   // finer near the camera, where identification ends
          const x = c.ox + r.dx * d, z = c.oz + r.dz * d, g = floorY(x, z);
          pos.push(x, yAt(x, z) + lift, z);
          col.push(...(Math.hypot(d, CAM.y - g - FACE) <= D_ID ? COL_ID : COL_DET));
        }
        for (let k = 0; k < K - 1; k++) {
          if (c.rays[k].far <= c.rays[k].near || c.rays[k + 1].far <= c.rays[k + 1].near) continue;
          for (let j = 0; j < NS - 1; j++) { const a = base + k * NS + j, b = a + NS; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        }
      }
      const cones = new THREE.Mesh(geom(pos, col, idx), vtxMat());
      const rp = [], rc = [], ri = [];                // the strip: one 0,24 m ribbon quad per link
      for (const [i, j] of LINKS) {
        const p = RING[i], q = RING[j], l = Math.hypot(q.x - p.x, q.z - p.z), nx = -(q.z - p.z) / l * 0.12, nz = (q.x - p.x) / l * 0.12;
        const c = p.det && q.det ? COL_OK : COL_BLIND, b = rp.length / 3;
        for (const [x, z] of [[p.x + nx, p.z + nz], [p.x - nx, p.z - nz], [q.x + nx, q.z + nz], [q.x - nx, q.z - nz]]) { rp.push(x, yAt(x, z) + lift + 0.03, z); rc.push(...c); }
        ri.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      }
      const strip = new THREE.Mesh(geom(rp, rc, ri), vtxMat());
      cones.renderOrder = 3; strip.renderOrder = 4;
      const g = new THREE.Group();
      g.add(cones, strip);
      g.visible = false;
      return { g, cones, strip };
    }
    // The raised planters of the realistic model (22-exterior-lights.js, tagged 'Paisajismo · Contención') stand above the
    // surveyed ground next to the house: in Realista the drawing rides on their soil instead of being buried in them
    // (the coverage itself is computed on the surveyed ground)
    const PLANTERS = [];
    realView.updateMatrixWorld(true);
    realView.traverse(o => {
      const inf = o.userData.info;
      if (!inf || inf.cat !== 'Paisajismo · Contención') return;
      bb.setFromObject(o);
      PLANTERS.push([bb.min.x - wp.x, bb.min.z - wp.z, bb.max.x - wp.x, bb.max.z - wp.z, inf.y1]);
    });
    const drawY = (x, z) => PLANTERS.reduce((y, [a, b, c, d, top]) => (x >= a && x <= c && z >= b && z <= d ? Math.max(y, top) : y), floorY(x, z));
    const flat = groundLayer(() => 0, 0.07), terrain = groundLayer(drawY, 0.12);
    planView.add(noPick(flat.g));
    realView.add(noPick(terrain.g));
    const syncGround = () => {
      flat.g.visible = terrain.g.visible = !hud.hidden;
      flat.cones.visible = terrain.cones.visible = $('segLayerCob').checked;
      flat.strip.visible = terrain.strip.visible = $('segLayerPer').checked;
      render();
    };
    new MutationObserver(syncGround).observe(hud, { attributes: true, attributeFilter: ['hidden'] });
    for (const id of ['segLayerCob', 'segLayerPer']) $(id).addEventListener('change', syncGround);
    // Motion detector sectors on the floor (the floor is level in both modes)
    {
      const pos = [], col = [], idx = [], C = [0.49, 0.23, 0.93, 0.2];
      for (const p of PIRS) {
        const base = pos.length / 3, ox = p.x + FACE_N[p.face][0] * 0.05, oz = p.z + FACE_N[p.face][1] * 0.05;
        pos.push(ox, 0.05, oz); col.push(...C);
        for (const r of p.rays) { pos.push(ox + r.dx * r.far, 0.05, oz + r.dz * r.far); col.push(...C); }
        for (let k = 1; k < p.rays.length; k++) idx.push(base, base + k, base + k + 1);
      }
      const m = new THREE.Mesh(geom(pos, col, idx), vtxMat());
      m.renderOrder = 3;
      LAYERS.pirz.add(noPick(m));
    }

    // ---- Wiring, recording and backup ----
    const net = (typeof redPlan === 'object' && redPlan && redPlan.points) || [];   // the network plan is being revised: read it defensively
    const camC2 = CAMS.find(c => c.id === 'cam_cochera');
    // Its other PoE devices take switch ports too (the cochera outlet it reserves for a camera is C2 itself)
    const netPoe = net.filter(p => p.code !== 'HUB' && /PoE/.test(`${p.title} ${p.spec}`) && Math.hypot(p.x - camC2.x, p.z - camC2.z) > 0.6);
    const netName = p => ({ AP2: 'el punto de acceso Wi-Fi del techo', CAM: 'el videoportero de la puerta principal' }[p.code] || 'otro equipo PoE');
    const hub = net.find(p => p.code === 'HUB'), swPorts = (hub && +((`${hub.spec}`.match(/PoE\+?\s*(\d+)\s*p/i) || [])[1])) || null;
    const poe = { cams: CAMS.length, other: netPoe.map(netName), need: CAMS.length + netPoe.length, switchPorts: swPorts };
    const storageTB = CAMS.length * CAM.mbps * 86400 * CAM.days / 8 / 1e6;
    const cnt = k => POINTS.filter(p => p.kind === k).length, centralCnt = id => POINTS.filter(p => p.id.startsWith(id)).length;
    const mA = MA.central + MA.comunicador + MA.sirenaExt + MA.teclado * centralCnt('seg_tec') + MA.pir * cnt('pir') + MA.vidrio * cnt('vidrio') + MA.humo * cnt('fuego');
    const batteryH = BAT.ah * BAT.use / (mA / 1000);
    const elecIds = new Set(((typeof elecPlan === 'object' && elecPlan && elecPlan.points) || []).map(p => p.id));
    const backup = { hours: batteryH, mA, tcc: elecIds.has('tcc'), ups: elecIds.has('of2_ups') };

    // ---- Cards: what it is, why there, height, what it covers; the plan's own wording replaces pointPlan's notes ----
    const PROP = 'Propuesta orientativa: no reemplaza a un instalador de seguridad habilitado ni lo que pida la aseguradora, y ninguna ubicación garantiza detectar todo.';
    const whereTo = c => (c.street && c.neighbour ? 'la calle y un lote vecino' : c.street ? 'la calle' : 'un lote vecino');
    const zoneTxt = p => (p.zone ? `Zona ${p.zone.n} de la central · ${p.zone.name} (${p.zone.kind}).` : '');
    const wire = `Cable de alarma desde la central (${rackRoom}), por cañería.`;
    const notesFor = p => {
      const h = `Altura de montaje: +${num(p.y)} m sobre el piso`;
      if (p.kind === 'cam') {
        const c = p.cam, seen = EXT.filter(o => o.cams.includes(c.code)).map(o => o.label);
        return [
          'Qué es: cámara IP fija con infrarrojo, alimentada y conectada por un cable de red (PoE).',
          `Por qué acá: ${c.why}`,
          `${h}, en la cara ${FACE_TXT[c.face]} ${c.on || 'del muro'}, con un soporte de ${n0(CAM.arm * 100)} cm; mira al ${dirName(c.yaw)} del plano.${c.drop > 0.5 ? ` El terreno al pie está ~${n1(c.drop)} m bajo el piso: queda a ~${n1(CAM.y + c.drop)} m del suelo, lo que agranda la franja que no ve y la aleja de las caras.` : ''}`,
          `Qué cubre: campo horizontal de ${CAM.hfov}° (supuesto). Identifica una cara hasta ~${n1(D_ID)} m y detecta a una persona hasta ~${n0(RANGE)} m (EN 62676-4: 250 y 25 píxeles por metro; la detección la corta el infrarrojo supuesto de ${CAM.ir} m). No ve una franja de ~${c.nearTxt} m al pie de su muro. En el plano: más oscuro donde identifica, claro donde detecta.`,
          `Ve desde afuera: ${seen.length ? join(seen) : 'ninguna puerta ni ventana exterior'}. Cubre ${n1(c.ringM)} m de la franja perimetral a 1 m de la fachada.`,
          `Conexión: Cat6A con PoE hasta el rack de ${rackRoom}; graba en el grabador (NVR) del rack.`,
          ...(c.beyond < RANGE ? [`Privacidad: su imagen sigue más allá del límite del lote, hacia ${whereTo(c)}, desde ~${n0(c.beyond)} m. Configurá máscaras de privacidad o bajá el ángulo para no grabar la propiedad vecina ni la vía pública más de lo que permitan las normas locales. En el plano la cobertura se corta en ese límite.`] : []),
          `Supuestos: cámara de ${CAM.px} píxeles de ancho (4 MP), lente de 2,8 mm (~${CAM.hfov}° × ${CAM.vfov}°), el borde de arriba de la imagen ${CAM.top}° bajo el horizonte y alcance infrarrojo de ${CAM.ir} m. Todo cambia con el equipo que se compre.`,
          PROP,
        ];
      }
      if (p.kind === 'contacto') {
        const o = p.o;
        return [
          `Qué es: contacto magnético (imán en la hoja, sensor en el marco): avisa a la central cuando la ${o.door ? 'puerta' : 'ventana'} se abre.`,
          `Por qué acá: es una abertura exterior (${o.type}, ${o.t.name.toLowerCase()} de ${num(o.t.w)} × ${num(o.t.h)} m, planilla de aberturas); en esta propuesta todas llevan contacto.`,
          `${h}, en el marco del lado de adentro, arriba. ${/corrediza/i.test(o.t.name) ? 'Va en la hoja que corre (cuál corre es un supuesto: si corren las dos, lleva dos contactos).' : 'Del lado que abre (a confirmar con el proveedor de aberturas).'}`,
          o.cams.length ? `Afuera la ve${o.cams.length > 1 ? 'n las cámaras' : ' la cámara'} ${join(o.cams)}.` : 'Afuera no la ve ninguna cámara de esta propuesta.',
          zoneTxt(p), wire, PROP,
        ];
      }
      if (p.kind === 'vidrio') return [
        'Qué es: detector acústico de rotura de vidrio: avisa si rompen el vidrio sin abrir la hoja, cosa que el contacto magnético no ve.',
        `Por qué acá: ${join(p.glass.map(o => `${o.type} (${num(o.area)} m² de vidrio)`))} en ${roomName(p.room)}; esta propuesta pone uno por ambiente con vidrios de ${BIG_GLASS} m² o más.`,
        `${h}, en el cielorraso, corrido del centro hacia el lado opuesto al vidrio. El punto más lejano del vidrio queda a ~${n1(p.far)} m (alcance supuesto ${GB_R} m${p.far > GB_R ? ': NO alcanza, hace falta otro detector' : ''}).`,
        'Si las mascotas son perros: según el modelo y su sensibilidad, un ladrido fuerte cerca puede dar una falsa alarma; se corrige bajando la sensibilidad o alejándolo de donde suele estar el perro.',
        zoneTxt(p), wire, PROP,
      ];
      if (p.kind === 'pir') return [
        'Qué es: detector de movimiento infrarrojo pasivo (PIR) de ángulo amplio, inmune a mascotas (en la casa hay mascotas).',
        `Por qué acá: ${p.pir.why}`,
        `${h} (supuesto: la altura y la posición las fija la ficha del modelo, y de eso depende la inmunidad), en la esquina, mirando al ${dirName(p.pir.yaw)} del plano.`,
        `Qué cubre: un sector de ${PIR.fov}° y ${PIR.r} m (supuesto), dibujado en el piso y recortado por los muros. Detecta mejor a quien cruza el sector que a quien camina directo hacia el detector.`,
        'Mascotas: ignora animales hasta el peso que declare el fabricante, según el modelo elegido. Igual puede dispararse si el animal se sube a un mueble, un estante o una escalera dentro del sector, o llega cerca del frente del detector: con mascotas sueltas adentro conviene armar «En casa» y confiar en los contactos y la rotura de vidrio.',
        zoneTxt(p), wire, PROP,
      ];
      if (p.kind === 'fuego') return [
        `Qué es: detector ${p.co ? 'combinado de humo (fotoeléctrico) y monóxido de carbono' : 'de humo fotoeléctrico'} conectado a la central.`,
        `Por qué acá: ${p.why}`,
        `${h}, en el cielorraso (lejos de luminarias y de la salida de los aires).`,
        'Fuente: NFPA 72 (edición 2022, art. 29.8.1.1), verificada en un resumen municipal de la norma, no en su texto oficial. Es una norma de Estados Unidos que esta propuesta usa como guía; lo que pidan las normas locales o la aseguradora lo define un profesional.',
        zoneTxt(p), wire, PROP,
      ];
      if (p.id === 'seg_central') return [
        'Qué es: central de alarma (placa, fuente y batería en un gabinete) con comunicador por red y, si se quiere, por celular como respaldo.',
        `Por qué acá: ${p.why}`,
        `${h} (centro del gabinete), en el muro Oeste, debajo del rack.`,
        `Zonas: ${Object.keys(SEG_ZONES).length} (tabla «Zonas de la central» del panel): una por puerta, las ventanas agrupadas por ala, rotura de vidrio, movimiento y fuego.`,
        `Respaldo: con una batería de ${BAT.ah} Ah a 12 V (supuesto), usando el ${n0(BAT.use * 100)} %, y ${n0(mA)} mA de consumo en reposo (suma de valores típicos supuestos), dura ~${n0(batteryH)} h sin luz. Con los equipos elegidos se recalcula con sus fichas.`,
        backup.tcc ? 'El plano eléctrico propone un Tablero de Cargas Críticas (sin definir) en la salida de respaldo del inversor solar: si se arma, la central, el rack y la UPS pueden ir ahí, además de la batería propia de la central.' : '',
        PROP,
      ].filter(Boolean);
      return [
        `Qué es: ${{ TEC: 'teclado de la alarma (armar, desarmar y modos «Total», «En casa» y «Noche»)', SI: 'sirena interior', SE: 'sirena exterior autoalimentada (con batería propia) y luz destellante' }[p.code]}.`,
        `Por qué acá: ${p.why}`,
        `${h}${p.code === 'SE' ? ', en la fachada Sur del plano' : ''}.`,
        zoneTxt(p), wire, PROP,
      ].filter(Boolean);
    };
    for (const e of plan.entries) {
      const info = e.group.userData.info;
      info.cat = `Seguridad · ${PLAN_CAT[e.pt.cat].label}`;
      info.notes = [`Ambiente: ${roomName(e.pt.room)}`, ...notesFor(e.pt)];
    }

    // ---- HUD texts ----
    const camLen = n1(D_ID);
    $('sc_cob').textContent = `${n0(RANGE)} m`;
    $('sc_per').textContent = `${n0(cover.det)} %`;
    $('sc_pirz').textContent = `${PIR.fov}°`;
    $('segLegend').innerHTML = `<span class="eh-swatch" style="background:#1d4fd9"></span> identifica una cara (≥ 250 px/m, ~${camLen} m) · `
      + `<span class="eh-swatch" style="background:#38a6f7"></span> detecta a una persona (≥ 25 px/m, hasta ${n0(RANGE)} m) · `
      + '<span class="eh-swatch" style="background:#eab308"></span> franja a 1 m vista · <span class="eh-swatch" style="background:#dc2626"></span> punto ciego. '
      + 'Coberturas sobre el terreno, cortadas por muros y aberturas cerradas y en el límite del lote; no cuentan árboles, autos ni muebles.';
    const uncovered = EXT.filter(o => !o.cams.length);
    const garage = EXT.filter(o => o.label.includes(`→ ${roomName('cochera')}`)), garageCams = [...new Set(garage.flatMap(o => o.cams))];
    const rows = [
      ['Cámaras', `${CAMS.length}, cableadas con PoE`],
      ['Contactos magnéticos', `${cnt('contacto')}: todas las puertas y ventanas exteriores`],
      ['Movimiento · rotura de vidrio', `${cnt('pir')} · ${cnt('vidrio')}`],
      ['Humo y CO', `${cnt('fuego')} detectores (${SMOKE.filter(s => s.co).length} con CO)`],
      ['Central · teclados · sirenas', `1 · ${centralCnt('seg_tec')} · ${centralCnt('seg_sir')}`],
      ['Franja perimetral a 1 m', `${n0(ringM)} m: detección ${n1(cover.det)} % · identificación ${n1(cover.id)} % · vista por 2 o más cámaras ${n1(cover.two)} %`],
      ['Puntos ciegos (más de 0,5 m)', BLIND.length ? BLIND.map(b => `${n1(b.len)} m junto a ${b.near} (lado ${b.side})`).join(' · ') : 'ninguno'],
      ['Aberturas exteriores vistas por una cámara', `${EXT.length - uncovered.length} de ${EXT.length}${uncovered.length ? `; sin cámara: ${join(uncovered.map(o => o.label))}` : ''}`],
      ['Puertos PoE', `${poe.cams} cámaras${poe.other.length ? ` + ${poe.other.length} del plano de Red (${join(poe.other)})` : ''} = ${poe.need}; `
        + (poe.switchPorts ? `el switch del rack tiene ${poe.switchPorts} (dato del plano de Red)${poe.need > poe.switchPorts ? ': no alcanza, hace falta un grabador con PoE propio o un switch más grande' : ''}` : 'sin dato del switch en el plano de Red')],
      ['Grabación', `≈ ${n1(storageTB)} TB = ${CAMS.length} cámaras × ${CAM.mbps} Mb/s × 86.400 s × ${CAM.days} días ÷ 8 (supuestos: grabación continua, H.265 a 4 MP). Grabador de 8 canales o más en el rack de ${rackRoom}, o al lado si no entra.`],
      ['Respaldo', `central ~${n0(batteryH)} h con su batería (supuesto); cámaras y grabador dependen de la UPS del rack${backup.ups ? '' : ' (no figura en el plano eléctrico)'}, de capacidad sin definir`],
      ['Inalámbricos', 'ninguno: todo va por cable (la casa está por hacerse y la cañería se deja prevista).'],
      ['Lote y cochera abiertos', 'Sin cercos ni portones, nada frena a nadie antes de llegar a la casa: la primera línea es la casa misma. Por eso todas las aberturas exteriores llevan contacto, las cámaras cuidan la franja a 1 m de la fachada y conviene luz exterior en las fachadas que miran (encendida de noche o con sensor de movimiento; criterio de esta propuesta). '
        + `Lo que da a la cochera cuenta como exterior: ${join(garage.map(o => o.label))}, con contacto y ${garageCams.length ? `vistas por ${join(garageCams)}` : 'sin cámara'}${garage.some(o => o.door) ? '' : '; no hay puerta de la cochera a la casa'}.`],
      ['Mascotas', 'Detectores de movimiento inmunes a mascotas, hasta el peso que declare el fabricante del modelo elegido. La inmunidad baja las falsas alarmas pero no las elimina: con mascotas sueltas adentro conviene apoyarse en los contactos y la rotura de vidrio y armar «En casa», que deja afuera el movimiento.'],
    ];
    $('segSumBody').innerHTML = rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('');
    $('segSumBadge').textContent = `${n0(cover.det)} % perímetro`;
    const zones = Object.values(SEG_ZONES);
    $('segZonesBadge').textContent = `${zones.length} zonas`;
    $('segZonesBody').innerHTML = zones.map(z => `<tr><td><strong>${z.n}</strong> ${z.name}</td><td>${z.kind}</td><td>${z.devs.length}</td></tr>`).join('');
    const beyondCams = CAMS.filter(c => c.beyond < RANGE), many = beyondCams.length > 1;
    $('segPrivacy').textContent = 'Privacidad: las cámaras no deben apuntar a la propiedad de los vecinos ni grabar la vía pública más de lo que permitan las normas locales. '
      + (beyondCams.length ? `En el plano las coberturas se cortan en el límite del lote, pero la imagen real sigue: ${join(beyondCams.map(c => `${c.code} (hacia ${whereTo(c)})`))} ${many ? 'ven' : 've'} más allá y ${many ? 'necesitan' : 'necesita'} máscaras de privacidad, que se configuran en la cámara o en el grabador.` : '');
    const NOTES = [
      `Cámaras (supuesto): 4 MP, ${CAM.px} píxeles de ancho, lente de 2,8 mm con ~${CAM.hfov}° × ${CAM.vfov}°, a +${num(CAM.y)} m, el borde de arriba de la imagen ${CAM.top}° bajo el horizonte, infrarrojo de ${CAM.ir} m.`,
      `Identificación y detección: EN 62676-4:2015 (IEC 62676-4:2014) pide 250 píxeles por metro para identificar y 25 para detectar. Con esa cámara: identifica hasta ~${n1(D_ID)} m y detectaría hasta ~${n0(D_DET)} m, cortado acá por el infrarrojo. Distancias medidas hasta una cara a 1,6 m del suelo; valores verificados en el resumen de la norma de un fabricante, no en su texto oficial.`,
      'Franja perimetral: una línea a 1 m de la fachada, alrededor de techos y deck, dentro del lote. Cuenta como vista si alguna cámara ve el suelo en ese punto. El perímetro del lote entero no se cubre con cámaras en esta propuesta.',
      `Movimiento (supuesto): detectores inmunes a mascotas, sector de ${PIR.fov}° y ${PIR.r} m a +${num(PIR.y)} m. El peso que ignoran y la altura de montaje dependen del modelo elegido; que un animal que trepa o se acerca al detector igual puede dispararlo lo advierten guías de instalación de detectores inmunes a mascotas.`,
      `Rotura de vidrio (supuesto): alcance de ${GB_R} m; uno por ambiente con vidrios de ${BIG_GLASS} m² o más (criterio de esta propuesta). Que un ladrido fuerte cerca puede dispararlo, según el modelo y su sensibilidad, lo advierten guías de soporte de empresas de alarmas.`,
      'Humo: NFPA 72 (2022) art. 29.8.1.1 (cada dormitorio, fuera del área de dormitorios a menos de 6,4 m de su puerta y uno por nivel), a 3 m o más del anafe y a 0,9 m o más de la puerta de un baño con ducha; verificado en un resumen municipal de la norma. CO: criterio de esta propuesta (no hay gas en la casa; ver la ficha).',
      `Batería de la central (supuesto): ${BAT.ah} Ah a 12 V, usando el ${n0(BAT.use * 100)} %. Consumo en reposo supuesto, mA: central ${MA.central}, comunicador ${MA.comunicador}, sirena exterior ${MA.sirenaExt}, cada teclado ${MA.teclado}, cada detector de movimiento ${MA.pir}, de vidrio ${MA.vidrio}, de humo ${String(MA.humo).replace('.', ',')}. Horas = Ah × ${n0(BAT.use * 100)} % ÷ consumo.`,
      `Grabación (supuesto): ${CAM.mbps} Mb/s por cámara, continua, ${CAM.days} días. TB = cámaras × Mb/s × 86.400 × días ÷ 8 ÷ 1.000.000.`,
      'No cuentan: árboles, autos, muebles del quincho ni la luz de noche (sin infrarrojo o con luz de frente la imagen empeora).',
    ];
    const ul = $('segNotes');
    for (const t of NOTES) ul.appendChild(Object.assign(document.createElement('li'), { textContent: t }));

    // ---- For the other modules ----
    const r1 = v => Math.round(v * 10) / 10;
    plan.open = id => {
      plan.setActive(true);
      const e = id && plan.entries.find(x => x.pt.id === id);
      if (e) showInspector(e.group, e.group.userData.info, true);
      else hud.querySelector('details.eh-summary').open = true;
    };
    // Window.__casaSummary (33e-fan.js): the design is fixed, so are these numbers
    plan.summary = () => ({ segCamaras: CAMS.length, segSensores: cnt('contacto') + cnt('pir') + cnt('vidrio'), segHumoCO: cnt('fuego'),
      segZonas: zones.length, segCoberturaPerimetro: r1(cover.det), segIdentificacionPerimetro: r1(cover.id), segPerimetroM: r1(ringM),
      segPuntosCiegos: BLIND.length, segPuntosCiegosM: r1(BLIND.reduce((s, b) => s + b.len, 0)), segAberturasSinCamara: uncovered.length,
      segPuertosPoe: poe.need, segGrabacionTB: r1(storageTB), segAutonomiaH: r1(batteryH) });
    // The "Recomendaciones" panel (33g-recs.js)
    plan.facts = () => ({
      openings: EXT.map(o => ({ label: o.label, door: o.door, cams: o.cams, id: `mg_${o.idx}` })),
      cover, ringM, blind: BLIND.map(({ len, side, near }) => ({ len, side, near })), poe, storageTB, backup,
      privacy: CAMS.filter(c => c.beyond < RANGE).map(c => ({ code: c.code, id: c.id, from: c.beyond })),
    });
    return plan;
  })();
  try { recsPanel.refresh(); }                      // the dock count, now with this layer's rules (33g-recs.js counted without them)
  catch (e) { console.warn('Recomendaciones: no se pudo calcular la lista', e); }
