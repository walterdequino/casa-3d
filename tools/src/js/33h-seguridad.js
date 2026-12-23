  // ============================================================================
  // SECURITY PLAN (its own dock button and HUD, built by pointPlan() in 33-elec.js like the network plan): a proposal-level
  // layout of CCTV cameras, intrusion sensors, smoke / CO detectors and the alarm panel. The plan data gives the openings:
  // every exterior door and window gets a magnetic contact, large glazing a glass-break detector. Cameras, motion
  // detectors, smoke detectors and the panel are placed by hand on real walls. A camera's view is cast as rays against the
  // walls and the closed doors and windows with segHitsBox() (29b-doors.js), clipped at the lot line (inLot, 06) and drawn
  // on the ground. Every equipment figure is an ASSUMPTION until the equipment is chosen; no money anywhere.
  // Cameras outside only (default), inside only or both (#segCamMode), and every device can be moved, turned, added or taken
  // away by hand («Editar ubicaciones», placeTool in 29c-place.js). What differs from the proposal is saved with
  // layout.set('seg', { mode, dev: { id: { x, z, face, y, yaw, lens } | null } }) (01b-layout.js; null: taken away). model()
  // works everything out from that, and rebuild() draws it again on every 'casa:layout'. Each change tells the network plan
  // (redPlan.setCams: runs and rack) and fires 'casa:seg-change' for the others (Recomendaciones, the electrical plan),
  // which read facts().
  // ============================================================================
  // `var`, not const: 33-elec.js and 33g-recs.js come earlier in the bundle and name it. The 'casa:seg-change' fired at
  // the end of this file builds the first Recomendaciones list, with this layer in it.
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

    // ---- Equipment: ASSUMPTIONS until chosen (the panel says "supuesto") ----
    // Camera: 4 MP sensor, 2560 px across; 2,8 mm lens ≈ 100° × 54°; tilted so the top of the picture sits 5° under the
    // horizon; infrared reach 30 m; at +2,40 m (walls are 2,60 m) on a 0,12 m bracket; 4 Mb/s each, 30 days of recording.
    // The other two lenses (they see less wide and identify from farther): field of view of one maker's 4 MP data sheet.
    // PoE: IEEE 802.3af class 3, up to 15,4 W per switch port (12,95 W reach the camera), the most a PoE (not PoE+) camera
    // may ask for: its budget until its data sheet gives the real figure. Recorders come in 4, 8, 16 and 32 channels.
    const CAM = { px: 2560, top: 5, ir: 30, y: 2.40, arm: 0.12, mbps: 4, days: 30, poeW: 15.4 }, NVR_CH = [4, 8, 16, 32], MAX_CAMS = 30;
    const LENSES = [{ mm: 2.8, hfov: 100, vfov: 54 }, { mm: 4, hfov: 84, vfov: 45 }, { mm: 6, hfov: 52, vfov: 28 }];
    const POE_SRC = `${String(CAM.poeW).replace('.', ',')} W por cámara, el máximo de la clase 3 de IEEE 802.3af en el puerto del switch: supuesto hasta elegir la cámara, cuya ficha da el consumo real`;
    const MODES = { ext: 'Solo exteriores', int: 'Solo interiores', both: 'Ambas' };   // the owner does not expect to want cameras indoors: ext
    let M = null;                                    // the arrangement on screen, worked out by model()
    const useExt = () => M.mode !== 'int', useIn = () => M.mode !== 'ext', camOn = c => (c.inside ? useIn() : useExt());
    // Pixel density on the target, EN 62676-4:2015 (= IEC 62676-4:2014; values checked in a camera maker's public summary of
    // the standard, not in its text): detection 25 px/m, identification 250 px/m (IEC 62676-4:2025 keeps 250 px/m to identify).
    // The scene is 2·d·tan(hfov/2) wide at distance d, so a level of L px/m reaches d = px / (2·L·tan(hfov/2)), measured to
    // a face 1,6 m above the ground.
    const FACE = 1.6;
    for (const l of LENSES) {                      // idM / detM: how far each level reaches; range: cut by the infrared; low: slope of the picture's bottom edge
      const tanH = Math.tan(l.hfov / 2 * RAD);
      Object.assign(l, { idM: CAM.px / (2 * 250 * tanH), detM: CAM.px / (2 * 25 * tanH), low: Math.tan((CAM.top + l.vfov) * RAD), txt: String(l.mm).replace('.', ',') });
      l.range = Math.min(l.detM, CAM.ir);
    }
    const LENS = LENSES[0];
    const PIR = { y: 2.30, fov: 90, r: 12 }, GB_R = 6;                 // m: wide-angle PIR and glass-break reach (ASSUMED)
    const BIG_GLASS = 2;                                               // m²: a glazed opening this large (the whole opening) gets a glass-break detector (criterion of this proposal)
    // Standby current on battery, mA (ASSUMED typical figures, until the data sheets). sirena: what each siren adds while it sounds.
    const MA = { central: 80, teclado: 30, pir: 15, vidrio: 20, humo: 0.1, sirenaExt: 15, comunicador: 60, sirena: 500 };
    // The panel's 12 V battery is the first commercial size that covers NFPA 72's secondary supply: 24 h in standby and then
    // 5 min of alarm (10.6.7.2.1; a household system, 4 min), with the 25 % the 2022 edition adds for ageing (÷ 0,8: a battery
    // is replaced when 80 % of its capacity is left). Checked in public summaries of the code, not in its official text.
    const BAT = { h: 24, alarmMin: 5, age: 0.8, sizes: [7, 9, 12, 18, 26, 40], big: 26 };

    // ---- What a camera cannot see through: the walls as built in 3D (04-building-walls.js, the pieces standing from the
    // floor past 1,8 m: lintels and low sills are out) and every door and window, closed (glass reflects the infrared) ----
    const BLOCK = [], bb = new THREE.Box3(), wp = world.position;
    world.updateMatrixWorld(true);
    for (const { mesh } of wallRecords) {
      bb.setFromObject(mesh);
      if (bb.min.y < 1 && bb.max.y > 1.8) BLOCK.push([bb.min.x - wp.x, bb.min.z - wp.z, bb.max.x - wp.x, bb.max.z - wp.z]);
    }
    // (each opening 3 cm longer at both jambs: segHitsBox trims every box by 1,2 cm, which left a seam a ray could slip
    // through where an opening meets its wall)
    for (const [x, z, w, d, , , , type] of D.openings) if (type) BLOCK.push(w > d ? [x - 0.03, z, x + w + 0.03, z + d] : [x, z - 0.03, x + w, z + d + 0.03]);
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
    const rackRoom = () => roomName((redPlan.points.find(p => p.code === 'HUB') || { room: 'oficina2' }).room);

    // ---- Exterior openings, from the plan: one side in a heated room, the other outdoors (galleries and deck count as
    // outdoors). `out` / `inn`: a point 0,7 m in front of it outside / inside, where a camera should see someone. ----
    const sidesOf = (x, z, w, d) => [-1, 1].map(sg => [x + w / 2 + (w > d ? 0 : sg * (w / 2 + 0.7)), z + d / 2 + (w > d ? sg * (d / 2 + 0.7) : 0)]);
    const EXT = [];
    D.openings.forEach(([x, z, w, d, sill, head, glazed, type], idx) => {
      if (!type) return;
      const ax = w > d, sides = sidesOf(x, z, w, d), rooms = sides.map(([px, pz]) => roomAtPlan(px, pz)), inside = rooms.map(r => !!r && r.sec === 'Interior');
      if (inside[0] === inside[1]) return;
      const i = inside[0] ? 0 : 1, t = D.types[type], outRoom = rooms[1 - i];
      EXT.push({ idx, type, t, door: type[0] === 'P', glazed: !!glazed, area: t.w * t.h, x, z, w, d, sill, head, ax, i,
        room: rooms[i].key, out: sides[1 - i], inn: sides[i], label: `${type} ${roomName(rooms[i].key)}${outRoom ? ` → ${roomName(outRoom.key)}` : ''}` });
    });
    // Two of a kind in the same wall (the plan names both alike): tell them apart by where they sit
    const twins = EXT.map(o => EXT.filter(q => q.label === o.label));
    EXT.forEach((o, k) => {
      if (twins[k].length !== 2) return;
      const p = twins[k].find(q => q !== o);
      o.label += o.ax ? (o.x < p.x ? ' (Oeste)' : ' (Este)') : (o.z < p.z ? ' (Norte)' : ' (Sur)');
    });
    EXT.forEach((o, k) => { o.k = k; });

    // How far a camera sees along each ray of its picture, what its image goes on to past the lot, and the strip it misses at its foot
    const K = 49, NS = 24;                           // rays across a camera's field, samples along each ray
    const lensOf = c => LENSES.find(l => l.mm === c.lens) || LENS;
    function aim(c) {
      const [nx, nz] = FACE_N[c.face], L = lensOf(c), out = { L, ox: c.x + nx * CAM.arm, oz: c.z + nz * CAM.arm, rays: [], beyond: Infinity, street: false, neighbour: false };
      const { ox, oz } = out;
      out.drop = -floorY(ox + nx * 0.5, oz + nz * 0.5);
      for (let k = 0; k < K; k++) {
        const a = (c.yaw - L.hfov / 2 + L.hfov * k / (K - 1)) * RAD, dx = Math.sin(a), dz = -Math.cos(a);
        const wall = reach(ox, oz, dx, dz, L.range, false), far = reach(ox, oz, dx, dz, wall, true);
        if (far < wall - 0.05) {                     // past the lot line before any wall: privacy (street or neighbour?)
          out.beyond = Math.min(out.beyond, far);
          if (onStreet(ox + dx * (far + 1), oz + dz * (far + 1), 1)) out.street = true; else out.neighbour = true;
        }
        let near = 1.5;                              // the strip under the camera the tilt leaves out (ground there)
        for (let i = 0; i < 3; i++) near = (c.y - floorY(ox + dx * near, oz + dz * near)) / L.low;
        out.rays.push({ dx, dz, near, far });
      }
      const nears = out.rays.map(r => r.near);
      out.nearTxt = `${n1(Math.min(...nears))}${Math.max(...nears) - Math.min(...nears) > 0.2 ? `–${n1(Math.max(...nears))}` : ''}`;
      return out;
    }
    // Is the ground at (x, z) in camera c's picture? Inside the horizontal field, past the strip under the camera, within
    // range and with nothing in between. 0: no, 1: detection, 2: identification (a face 1,6 m above that ground).
    function sees(c, x, z) {
      const dx = x - c.ox, dz = z - c.oz, r = Math.hypot(dx, dz), off = ((Math.atan2(dx, -dz) / RAD - c.yaw) % 360 + 540) % 360 - 180;
      if (Math.abs(off) > c.L.hfov / 2 || r > c.L.range) return 0;
      const g = floorY(x, z);
      if (r < (c.y - g) / c.L.low || blocked(c.ox, c.oz, x, z)) return 0;
      return Math.hypot(r, c.y - g - FACE) <= c.L.idM ? 2 : 1;
    }

    // ---- Perimeter strip: 1 m outside the footprint (roofs + deck), sampled every ~0,25 m inside the lot ----
    const OFF = 1, STEP = 0.25;
    const grown = slab.map(([a, b, c, d]) => [a - OFF, b - OFF, c + OFF, d + OFF]);
    const inGrown = (x, z) => grown.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
    // The strip is the outline of all those rectangles together: each edge is cut where another one starts or ends, and a
    // piece counts, once, if just outside it there is no rectangle. RING: its samples; LINKS: the short segments between them.
    const RING = [], ringAt = new Map(), LINKS = [], cutX = grown.flatMap(r => [r[0], r[2]]), cutZ = grown.flatMap(r => [r[1], r[3]]), taken = new Set();
    const spotKey = (x, z) => `${Math.round(x * 1e4)},${Math.round(z * 1e4)}`;
    const sample = (x, z, side) => {
      const key = spotKey(x, z);
      if (ringAt.has(key)) return ringAt.get(key);
      if (!inLot(x, z)) return -1;
      ringAt.set(key, RING.length);
      return RING.push({ x, z, side }) - 1;
    };
    for (const [a, b, c, d] of grown) {
      for (const [x0, z0, x1, z1, side, ox, oz] of [[a, b, c, b, 'Norte', 0, -1], [c, b, c, d, 'Este', 1, 0], [a, d, c, d, 'Sur', 0, 1], [a, b, a, d, 'Oeste', -1, 0]]) {
        const from = ox ? z0 : x0, to = ox ? z1 : x1, cuts = [...new Set([from, to, ...(ox ? cutZ : cutX).filter(v => v > from + 1e-6 && v < to - 1e-6)])].sort((p, q) => p - q);
        for (let k = 1; k < cuts.length; k++) {
          const p = ox ? [x0, cuts[k - 1]] : [cuts[k - 1], z0], q = ox ? [x0, cuts[k]] : [cuts[k], z0], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, len = cuts[k] - cuts[k - 1];
          if (taken.has(spotKey(mx, mz)) || inGrown(mx + ox * 1e-4, mz + oz * 1e-4)) continue;
          taken.add(spotKey(mx, mz));
          const n = Math.max(1, Math.round(len / STEP));
          let prev = -1;
          for (let i = 0; i <= n; i++) {
            const s = sample(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, side);
            if (s >= 0 && prev >= 0 && s !== prev) LINKS.push([prev, s, len / n]);
            prev = s;
          }
        }
      }
    }
    const NEXT = RING.map(() => []);                 // the neighbours of each sample along the strip
    for (const [i, j] of LINKS) { NEXT[i].push(j); NEXT[j].push(i); }
    const sumLen = test => LINKS.reduce((s, [i, j, len]) => s + len * (!!test(i) + !!test(j)) / 2, 0);   // half a link for each end that passes
    const ringM = sumLen(() => true), pct = m => (ringM ? 100 * m / ringM : 0);
    // Blind stretches: runs of samples no camera sees (det: how many see each one), longer than 0,5 m, named after the nearest room
    const nearestRoom = (x, z) => ROOM_BOUNDS.reduce((best, r) => {
      const dd = Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
      return dd < best[0] ? [dd, r] : best;
    }, [Infinity, null])[1];
    function blindRuns(det) {
      const out = [], done = new Set();
      RING.forEach((p, i) => {
        if (det[i] || done.has(i)) return;
        const run = [i], stack = [i];
        done.add(i);
        while (stack.length) for (const b of NEXT[stack.pop()]) {
          if (done.has(b) || det[b]) continue;
          done.add(b); run.push(b); stack.push(b);
        }
        const inRun = new Set(run), len = sumLen(k => inRun.has(k));
        if (len < 0.5) return;
        const cx = run.reduce((s, k) => s + RING[k].x, 0) / run.length, cz = run.reduce((s, k) => s + RING[k].z, 0) / run.length;
        const sides = run.map(k => RING[k].side), side = sides.sort((a, b) => sides.filter(s => s === b).length - sides.filter(s => s === a).length)[0];
        const r = nearestRoom(cx, cz);
        out.push({ len, side, near: r ? roomName(r.key) : 'la casa', x: cx, z: cz });
      });
      return out.sort((a, b) => b.len - a.len);
    }
    // The floor of each heated room as a 0,25 m grid: what an indoor camera sees of it (doors closed)
    const CELLS = ROOM_BOUNDS.filter(r => r.sec === 'Interior').map(r => {
      const pts = [];
      for (let x = r.x0 + 0.125; x < r.x1; x += 0.25) for (let z = r.z0 + 0.125; z < r.z1; z += 0.25) pts.push([x, z]);
      return { key: r.key, name: roomName(r.key), pts };
    });
    const floorSeen = cams => CELLS.map((q, i) => ({ key: q.key, name: q.name, pct: 100 * q.pts.filter((_, k) => cams.some(c => c.cells[i][k])).length / q.pts.length })).filter(r => r.pct >= 5);
    const roomsTxt = rs => join(rs.map(r => `${r.name} (${n0(r.pct)} %)`));
    // Everything one camera sees. Kept by where it is and how it looks, so an edit only works out the camera it touched
    const looks = new Map();
    function look(c) {
      const key = [c.inside, c.x, c.z, c.y, c.face, c.yaw, c.lens].join();
      if (!looks.has(key)) {
        const r = aim(c), at = { ...c, ...r };
        r.openings = EXT.map(o => sees(at, ...(c.inside ? o.inn : o.out)) > 0);
        if (c.inside) r.cells = CELLS.map(q => q.pts.map(([x, z]) => sees(at, x, z) > 0));
        else { r.hits = RING.map(p => sees(at, p.x, p.z)); r.ringM = sumLen(i => r.hits[i]); }
        if (looks.size > 300) looks.clear();
        looks.set(key, r);
      }
      return looks.get(key);
    }

    // ---- Cameras (by hand, on real walls: x/z on the wall face, `face` the side it looks out of, yaw 0 = North of the plan).
    // Mounts and headings were chosen by comparing candidates on the walls with the perimeter-strip figure below: every
    // exterior door seen and the most strip for seven cameras. Each corner's own blind spot is watched from another one.
    // Then every exterior opening seen with one more: no mount that sees V6 (in the recess between the offices and the
    // quincho) shortens a blind stretch, but C6 sees it ~1 m along its own wall with nothing lost, so the eighth, C8, takes
    // the mount that adds the most strip (it closes the blind stretch West of the cochera). ----
    const CAMS = [                                   // ids and codes stay: saved arrangements and links name them
      { id: 'cam_frente', code: 'C1', room: 'exterior', x: 13.48, z: 31.876, face: 'north', yaw: 330, on: 'de la columna',
        title: 'Cámara C1 · Frente y puerta principal',
        why: 'En la columna Suroeste de la cochera, mirando al Noroeste: ve el camino a la puerta principal P1, la fachada del Estar que da al frente y las ventanas del Estar hacia la cochera. La cara de quien toca timbre la ve el videoportero del plano de Red.' },
      { id: 'cam_cochera', code: 'C2', room: 'cochera', x: 18.72, z: 26.252, face: 'south', yaw: 180,
        title: 'Cámara C2 · Cochera y entrada de autos',
        why: 'En el muro del fondo de la cochera: ve la cochera, los autos y la entrada hasta la calle.' },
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
      // Indoors (a PROPOSAL, only with «Solo interiores» or «Ambas»): the ways in and the circulation an intruder has to
      // cross, the entrance, the social area and the corridor; never a bedroom, a bathroom, the dressing room or the offices
      { id: 'cam_in_ingreso', code: 'CI1', room: 'estar', x: 13.389, z: 26.45, face: 'west', yaw: 225,
        title: 'Cámara interior CI1 · Ingreso y estar',
        why: 'En el muro Este del estar, entre el ventanal al quincho y las ventanas a la cochera, mirando al Suroeste: identifica la cara de quien entra por la puerta principal P1 y ve el estar.' },
      { id: 'cam_in_social', code: 'CI2', room: 'cocina', x: 9.70, z: 20.836, face: 'south', yaw: 160,
        title: 'Cámara interior CI2 · Comedor y cocina',
        why: 'En el frente de las alacenas del muro Norte de la cocina, mirando al Sur, un poco hacia el Este: ve el comedor con sus dos puertas ventana PV1 (al exterior y al quincho) y, al fondo, el estar hasta la puerta principal; de la cocina ve solo una parte.' },
      { id: 'cam_in_pasillo', code: 'CI3', room: 'pasillo', x: 13.402, z: 12.80, face: 'west', yaw: 190,
        title: 'Cámara interior CI3 · Pasillo',
        why: 'En el extremo Norte del pasillo, de espaldas a la puerta del dormitorio, mirando a lo largo hacia el Sur: ve la puerta ventana PV2 del deck y a quien va de la zona social a los dormitorios u oficinas. Las puertas de los ambientes las ve de costado, sin mirar hacia adentro.' },
    ], EXT_N = CAMS.findIndex(c => c.code.startsWith('CI'));
    // Motion detectors: the two circulation areas an intruder has to cross
    // (the kitchen's North wall is covered floor to ceiling by the wall cabinets, 13-cocina.js: what goes on it, this
    // detector and camera CI2, sits on their front, z 20.836; the detector East of the fridge tower, which ends at x ~9.2)
    const PIRS = [
      { id: 'pir_pas', room: 'pasillo', x: 13.26, z: 12.573, face: 'south', yaw: 190, title: 'Detector de movimiento · Pasillo',
        mode: 'Interior: se anula al armar «En casa» o «Noche»',
        why: 'En el extremo Norte del pasillo, al lado de la puerta del dormitorio, mirando a lo largo: todo el que va de la zona social a los dormitorios u oficinas lo cruza, también quien entre por la puerta ventana PV2 del deck.' },
      { id: 'pir_soc', room: 'cocina', x: 9.40, z: 20.836, face: 'south', yaw: 135, title: 'Detector de movimiento · Cocina, comedor y estar',
        mode: 'Interior: se anula al armar «En casa»; con «Noche» queda activo',
        why: 'En el frente de las alacenas del muro Norte de la cocina, pasando la torre de la heladera, mirando en diagonal: un solo sector de 90° abarca la cocina, el comedor y el estar, con las dos puertas ventana PV1 y la puerta principal. Los manuales piden que no mire a vidrios con sol: acá es inevitable en parte, así que conviene un modelo de doble tecnología o cortinas (a definir con el instalador).' },
    ];
    // Smoke (one with CO): NFPA 72 (2022) 29.8.1.1, every sleeping room, outside the sleeping area within 6,4 m of its door
    // and every level; kept ≥ 3 m from the hob and ≥ 0,9 m from a bathroom door with a shower (checked in a municipal
    // summary of the code, not in the official text). The laundry one is this proposal's own criterion.
    const SMOKE = [
      { id: 'hum_dor', room: 'dormitorio', x: 14.20, z: 11.70, title: 'Detector de humo · Dormitorio',
        why: 'NFPA 72 pide un detector en cada dormitorio (art. 29.8.1.1). Va a más de 1 m del de rotura de vidrio y lejos del chorro del aire acondicionado.' },
      { id: 'hum_pas', room: 'pasillo', x: 12.91, z: 14.30, title: 'Detector de humo · Pasillo de los dormitorios',
        why: 'NFPA 72 pide uno fuera del área de dormitorios, a menos de 6,4 m de la puerta de cada dormitorio, y uno por nivel (art. 29.8.1.1). Este queda a ~2 m de la puerta del dormitorio y lejos de las puertas de los baños.' },
      { id: 'hum_soc', room: 'comedor', x: 10.93, z: 26.0, type: 'co', title: 'Detector combinado de humo y monóxido de carbono (CO) · Comedor y estar',
        why: 'Cubre la zona social a más de 3 m del anafe (cerca de la cocina el humo de cocinar da falsas alarmas: por eso la cocina no lleva detector de humo; si se quiere, uno térmico). CO: la casa no tiene artefactos a gas (calefacción, agua caliente y cocina son eléctricas); la única combustión es el asador a leña o carbón del quincho, que es semiabierto. El CO se mide en el comedor, el ambiente cerrado que da al quincho por la puerta ventana (criterio de esta propuesta, no de una norma).' },
      { id: 'hum_lav', room: 'lavadero', x: 10.0, z: 19.4, title: 'Detector de humo · Lavadero',
        why: 'Criterio de esta propuesta, no de una norma: ahí están el tablero principal, la caldera y el termotanque eléctricos.' },
    ];
    // Panel, keypads and sirens
    const CENTRAL = [
      { id: 'seg_central', type: 'central', room: 'lavadero', x: 12.263, z: 18.57, face: 'west',
        title: 'Central de alarma con batería y comunicador',
        why: 'En el lavadero, adentro y fuera de la vista desde la calle y de la zona social, en el muro Este al lado del tablero principal (arriba del lugar previsto para el tablero de cargas críticas). El comunicador va por cable de red hasta el switch del rack de {rack}.' },
      { id: 'seg_tec1', type: 'teclado', room: 'estar', x: 12.03, z: 28.858, face: 'north',
        title: 'Teclado 1 · Entrada principal', why: 'Al lado de la puerta principal P1, del lado de adentro: es la puerta con retardo, por donde se entra a desarmar.' },
      { id: 'seg_tec2', type: 'teclado', room: 'pasillo', x: 12.416, z: 13.10, face: 'east',
        title: 'Teclado 2 · Pasillo de los dormitorios', why: 'Junto a la puerta del dormitorio: para armar «Noche» (perímetro y zona social) sin ir hasta la entrada.' },
      { id: 'seg_sir_int', type: 'sirena', room: 'pasillo', x: 13.402, z: 16.90, face: 'west',
        title: 'Sirena interior', why: 'En el centro de la casa (pasillo), para que se oiga en todos los ambientes.' },
      { id: 'seg_sir_ext', type: 'sirenaext', room: 'exterior', x: 9.40, z: 29.004, face: 'south',
        title: 'Sirena exterior con luz destellante', why: 'En la fachada del Estar que da al frente: se ve y se oye desde la calle y queda alta, fuera del alcance de la mano.' },
    ];
    // Magnetic contacts: every exterior opening, on the frame, inside, near the top of the jamb at the opening's end
    const CONTACTS = EXT.map(o => {
      const len = Math.max(o.w, o.d), lo = o.i === 0;  // the heated room is on the low side (x or z)
      return { id: `mg_${o.idx}`, type: 'contacto', room: o.room, x: o.ax ? o.x + len - 0.08 : (lo ? o.x : o.x + o.w), z: o.ax ? (lo ? o.z : o.z + o.d) : o.z + len - 0.08,
        y: o.head - 0.12, face: o.ax ? (lo ? 'north' : 'south') : (lo ? 'west' : 'east'), o, title: `Contacto magnético · ${o.type} ${o.t.name} (${roomName(o.room)})` };
    });
    // Glass-break: one per room with large glazing, on the ceiling 0,6 m off the room's centre, away from that glazing
    const bigGlass = key => EXT.filter(o => o.room === key && o.glazed && o.area >= BIG_GLASS);
    const GLASS = [...new Set(EXT.filter(o => o.glazed && o.area >= BIG_GLASS).map(o => o.room))].map(key => {
      const r = ROOM_BOUNDS.find(b => b.key === key), glass = bigGlass(key);
      const gx = glass.reduce((s, o) => s + o.x + o.w / 2, 0) / glass.length, gz = glass.reduce((s, o) => s + o.z + o.d / 2, 0) / glass.length;
      const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, l = Math.hypot(cx - gx, cz - gz) || 1;
      return { id: `gb_${key}`, type: 'vidrio', room: key, x: cx + (cx - gx) / l * 0.6, z: cz + (cz - gz) / l * 0.6, title: `Detector de rotura de vidrio · ${r.name}` };
    });
    const glassFar = (o, x, z) => Math.max(...[[o.x, o.z], [o.x + o.w, o.z + o.d]].map(([px, pz]) => Math.hypot(px - x, pz - z, H - (o.sill + o.head) / 2)));

    // ---- What there is to place. code / name on the plan; out: outdoors only (else indoors only); turn: how far from the
    // wall's normal it can look, degrees; body: [w, h, d] it needs free on the wall; y: height, lo-hi: the heights it takes;
    // from: first number of the ones added by hand (their id is <type>_<number>); max: how many of them make sense.
    // off, size, box: the symbol and the box of its card, as in pointPlan (33-elec.js) ----
    const CEIL = { ceil: true, y: H - 0.03, body: [0.12, 0.05, 0.12] };
    const KINDS = {
      cam:       { kind: 'cam', cat: 'cam', code: 'C', name: 'Cámara exterior', out: true, turn: 90, body: [0.10, 0.10, 0.30], y: CAM.y, lo: 2.1, hi: 2.5, from: EXT_N + 1, off: 0.45, size: 0.46, box: [0.12, 0.12, 0.26] },
      camin:     { kind: 'cam', cat: 'cam', code: 'CI', name: 'Cámara interior', turn: 90, body: [0.10, 0.10, 0.30], y: CAM.y, lo: 2.1, hi: 2.5, from: CAMS.length - EXT_N + 1, off: 0.45, size: 0.46, box: [0.12, 0.12, 0.26] },
      contacto:  { kind: 'contacto', cat: 'contacto', code: 'MG', name: 'Contacto magnético', fixed: 'El contacto va en el marco de su abertura: se quita acá y se vuelve a poner desde «+ Agregar»', off: 0.32, size: 0.30, box: [0.08, 0.03, 0.02] },
      vidrio:    { ...CEIL, kind: 'vidrio', cat: 'vidrio', code: 'RV', name: 'Detector de rotura de vidrio', from: 1, size: 0.34, box: [0.09, 0.03, 0.09] },
      pir:       { kind: 'pir', cat: 'pir', code: 'PIR', name: 'Detector de movimiento', turn: 45, body: [0.08, 0.12, 0.10], y: PIR.y, lo: 2.1, hi: 2.4, from: PIRS.length + 1, off: 0.35, size: 0.36, box: [0.07, 0.11, 0.05] },
      humo:      { ...CEIL, kind: 'fuego', cat: 'fuego', code: 'H', name: 'Detector de humo', from: 1, size: 0.36, box: [0.11, 0.05, 0.11] },
      co:        { ...CEIL, kind: 'fuego', cat: 'fuego', code: 'H+CO', name: 'Detector de humo y CO', from: 1, size: 0.36, box: [0.11, 0.05, 0.11] },
      central:   { kind: 'central', cat: 'central', code: 'CEN', name: 'Central de alarma', body: [0.30, 0.36, 0.14], y: 2.05, lo: 1.4, hi: 2.1, from: 2, max: 1, off: 0.32, size: 0.46, box: [0.30, 0.36, 0.12] },   // 12 cm deep: a 12 Ah battery is ~10 cm thick
      teclado:   { kind: 'central', cat: 'central', code: 'TEC', name: 'Teclado', body: [0.15, 0.11, 0.10], y: 1.45, lo: 1.2, hi: 1.6, from: 3, off: 0.32, size: 0.38, box: [0.15, 0.11, 0.03] },
      sirena:    { kind: 'central', cat: 'central', code: 'SI', name: 'Sirena interior', body: [0.12, 0.12, 0.10], y: 2.35, lo: 2, hi: 2.5, from: 2, off: 0.32, size: 0.36, box: [0.12, 0.12, 0.05] },
      sirenaext: { kind: 'central', cat: 'central', code: 'SE', name: 'Sirena exterior', out: true, body: [0.22, 0.28, 0.12], y: 2.40, lo: 2.2, hi: 2.44, from: 2, off: 0.32, size: 0.40, box: [0.22, 0.28, 0.09] },
    };
    CAMS.forEach((c, i) => { c.type = i < EXT_N ? 'cam' : 'camin'; });
    for (const p of PIRS) p.type = 'pir';
    for (const p of SMOKE) p.type = p.type || 'humo';
    const BASE = [...CAMS, ...CONTACTS, ...GLASS, ...PIRS, ...SMOKE, ...CENTRAL], BY_ID = new Map(BASE.map(b => [b.id, b]));
    for (const b of BASE) if (KINDS[b.type].ceil) b.face = 'ceil';
    const RANK = ['cam', 'contacto', 'vidrio', 'pir', 'fuego', 'central'];                     // order of the plan's points
    const PRIVATE = ['dormitorio', 'oficina1', 'oficina2', 'vestidor', 'bano_ppal', 'bano_serv'];

    // ---- What was saved, checked (it may come from a link or a file): { mode, dev } with only what this layer can place.
    // dev[id]: null for one taken away; else what differs from the proposal, or the whole place of one added by hand. ----
    const YAW = { north: 0, east: 90, south: 180, west: 270 };
    const turnOf = (yaw, face) => ((yaw - YAW[face]) % 360 + 540) % 360 - 180;                  // degrees off the wall's normal, −180 to 180
    const inBox = (x, z) => x >= X0 - 1 && x <= X1 + 1 && z >= Z0 - 1 && z <= Z1 + 1;
    const frontOf = (x, z, face) => { const [nx, nz] = FACE_N[face] || [0, 0]; return roomAtPlan(x + nx * 0.25, z + nz * 0.25); };   // the room it looks into, if any
    function check(saved) {
      const dev = {}, src = saved && saved.dev && typeof saved.dev === 'object' ? Object.entries(saved.dev).slice(0, 300) : [];
      for (const [id, v] of src) {
        const base = BY_ID.get(id), m = /^([a-z]+)_([1-9]\d?)$/.exec(id);
        if (base && v === null) { dev[id] = null; continue; }
        const T = base ? KINDS[base.type] : m && Object.hasOwn(KINDS, m[1]) && +m[2] >= KINDS[m[1]].from ? KINDS[m[1]] : null, d = {};
        if (!T || T.fixed || !v || typeof v !== 'object') continue;
        if (v.x !== undefined || !base) {            // a new place: on a wall face (or the ceiling) on the side this type goes
          if (!Number.isFinite(v.x) || !Number.isFinite(v.z) || !inBox(v.x, v.z) || !(T.ceil ? v.face === 'ceil' : Object.hasOwn(FACE_N, v.face))) continue;
          const r = frontOf(v.x, v.z, v.face);
          if ((!!r && r.sec === 'Interior') === !!T.out) continue;
          Object.assign(d, { x: v.x, z: v.z, face: v.face, room: r ? r.key : 'exterior' });
        }
        if (!T.ceil && Number.isFinite(v.y)) d.y = Math.min(T.hi, Math.max(T.lo, v.y));
        if (T.turn) {                                // it keeps looking the same way on another wall if it can, else straight out
          const face = d.face || base.face, q = turnOf(Number.isFinite(v.yaw) ? v.yaw : base ? base.yaw : YAW[face], face);
          d.yaw = (YAW[face] + (Math.abs(q) <= T.turn ? q : 0) + 360) % 360;
        }
        if (T.kind === 'cam' && LENSES.some(l => l.mm === v.lens)) d.lens = v.lens;
        dev[id] = d;
      }
      return { mode: saved && Object.hasOwn(MODES, saved.mode) ? saved.mode : 'ext', dev };
    }
    // The same as JSON to save, short: null when nothing differs from the proposal
    function pack({ mode, dev }) {
      const r3 = v => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v), out = {};
      for (const [id, d] of Object.entries(dev)) out[id] = d && Object.fromEntries(['x', 'z', 'face', 'y', 'yaw', 'lens'].filter(k => d[k] !== undefined).map(k => [k, r3(d[k])]));
      const s = { ...(mode !== 'ext' && { mode }), ...(Object.keys(out).length && { dev: out }) };
      return Object.keys(s).length ? s : null;
    }
    // Every device of an arrangement as a point of the plan. own: touched by hand; moved: not where the proposal has it
    const placeName = d => (d.room === 'exterior' ? `junto a ${roomName(nearestRoom(d.x, d.z).key)}, lado ${FACE_TXT[d.face]}` : roomName(d.room));
    function devices(dev) {
      const list = BASE.filter(b => dev[b.id] !== null).map(b => ({ ...b, ...dev[b.id], own: !!dev[b.id], moved: !!dev[b.id] && dev[b.id].x !== undefined })), have = {};
      for (const [id, d] of Object.entries(dev)) if (d && !BY_ID.has(id)) { const [type, n] = id.split('_'); list.push({ id, type, n, ...d, own: true, moved: true }); }
      const kept = list.sort((a, b) => RANK.indexOf(KINDS[a.type].kind) - RANK.indexOf(KINDS[b.type].kind)).filter(d => {
        const T = KINDS[d.type], k = T.kind === 'cam' ? 'cam' : d.type;
        have[k] = (have[k] || 0) + 1;
        return have[k] <= (T.kind === 'cam' ? MAX_CAMS : T.max || 40);
      });
      for (const d of kept) {
        const T = KINDS[d.type], [nx, nz] = FACE_N[d.face] || [0, 0], cam = T.kind === 'cam';
        Object.assign(d, { kind: T.kind, cat: T.cat, code: d.code || (cam ? T.code + d.n : T.code), circ: cam ? 'PoE' : 'Alarma', y: d.y === undefined ? T.y : d.y,
          size: T.size, box: T.box, bare: true });     // bare: the body is the real model below
        if (T.off) { d.dx = nx * T.off; d.dz = nz * T.off; }
        if (cam) d.inside = !T.out;
        if (d.moved) {
          d.title = `${cam ? `${d.inside ? 'Cámara interior' : 'Cámara'} ${d.code}` : `${T.name}${d.n ? ` ${d.n}` : ''}`} · ${placeName(d)}`;
          d.on = '';
          if (T.kind === 'pir') d.mode = PIRS[d.room === 'pasillo' || PRIVATE.includes(d.room) ? 0 : 1].mode;   // «Noche»: people sleep and walk there
        }
        if (d.own) d.why = d.moved ? `el lugar lo elegiste vos (${placeName(d)}).` : 'está donde la propone el proyecto, con tus cambios de orientación, altura o lente.';
      }
      return kept;
    }

    // ---- The whole arrangement worked out: cameras and what they see, zones of the panel, consumption and battery ----
    const WIN_ZONE = {                               // windows share a zone by wing (criterion of this proposal)
      dormitorio: 'Ventanas · dormitorio, vestidor y baño principal', vestidor: 'Ventanas · dormitorio, vestidor y baño principal',
      bano_ppal: 'Ventanas · dormitorio, vestidor y baño principal', oficina1: 'Ventanas · oficinas', oficina2: 'Ventanas · oficinas',
      lavadero: 'Ventanas · lavadero y baño de servicio', bano_serv: 'Ventanas · lavadero y baño de servicio',
    };
    // [key, name, kind] of the panel zone a device reports to
    function zoneOf(d) {
      if (d.kind === 'contacto') {
        const o = d.o, w = WIN_ZONE[o.room];
        return o.type === 'P1' ? ['P1', 'Puerta principal P1', 'Retardada: da tiempo a desarmar en el teclado'] : o.door ? [`d${o.idx}`, `Puerta ventana ${o.label}`, 'Instantánea']
          : [w || `w${o.room}`, w || `Ventanas · ${roomName(o.room)}`, 'Instantánea'];
      }
      if (d.kind === 'vidrio') return PRIVATE.includes(d.room) ? ['gbPriv', 'Rotura de vidrio · dormitorio y oficinas', 'Instantánea'] : ['gbSoc', 'Rotura de vidrio · zona social y pasillo', 'Instantánea'];
      if (d.kind === 'pir') return [d.id, d.title.replace('Detector de m', 'M'), `${d.mode}; sigue el retardo de la puerta principal`];
      return d.kind === 'fuego' ? ['fuego', 'Humo y CO', '24 h: avisa aunque la alarma esté desarmada'] : null;
    }
    const sectorOf = p => {                          // a motion detector's sector on the floor, cut by the walls
      const [nx, nz] = FACE_N[p.face], ox = p.x + nx * 0.05, oz = p.z + nz * 0.05, rays = [];
      for (let k = 0; k < 25; k++) {
        const a = (p.yaw - PIR.fov / 2 + PIR.fov * k / 24) * RAD, dx = Math.sin(a), dz = -Math.cos(a);
        rays.push({ dx, dz, far: reach(ox, oz, dx, dz, PIR.r, false) });
      }
      return { ox, oz, rays };
    };
    function model(saved) {
      const { mode, dev } = check(saved), devs = devices(dev), of = k => devs.filter(d => d.kind === k), type = t => devs.filter(d => d.type === t);
      const cams = of('cam'), zones = [], byKey = {}, here = new Set(devs.map(d => d.id));
      for (const id of Object.keys(dev)) if (dev[id] && !here.has(id)) delete dev[id];              // over the limit
      for (const c of cams) Object.assign(c, look(c));
      const ext = cams.filter(c => !c.inside), inn = cams.filter(c => c.inside);
      for (const c of inn) c.rooms = floorSeen([c]);
      for (const p of of('pir')) Object.assign(p, sectorOf(p));
      for (const g of of('vidrio')) {                // the room's large glazing, or whatever glazing it has
        g.glass = bigGlass(g.room);
        if (!g.glass.length) g.glass = EXT.filter(o => o.room === g.room && o.glazed);
        g.far = Math.max(0, ...g.glass.map(o => glassFar(o, g.x, g.z)));
      }
      for (const d of devs) {                        // zones, numbered in order of first use
        const z = zoneOf(d);
        if (!z) continue;
        if (!byKey[z[0]]) zones.push(byKey[z[0]] = { n: zones.length + 1, name: z[1], kind: z[2], devs: 0 });
        (d.zone = byKey[z[0]]).devs++;
      }
      const det = RING.map((_, i) => ext.reduce((s, c) => s + (c.hits[i] ? 1 : 0), 0)), id = RING.map((_, i) => ext.some(c => c.hits[i] === 2));
      const codes = (list, k) => list.filter(c => c.openings[k]).map(c => c.code), extCams = EXT.map((_, k) => codes(ext, k)), inCams = EXT.map((_, k) => codes(inn, k));
      const sirens = type('sirena').length + type('sirenaext').length, panel = type('central')[0] || null;
      const mA = panel ? MA.central + MA.comunicador + MA.sirenaExt * type('sirenaext').length + MA.teclado * type('teclado').length + MA.pir * of('pir').length + MA.vidrio * of('vidrio').length + MA.humo * of('fuego').length : 0;
      const alarmAh = (mA + MA.sirena * sirens) / 1000 * BAT.alarmMin / 60, needAh = (mA / 1000 * BAT.h + alarmAh) / BAT.age, ah = panel ? BAT.sizes.find(a => a >= needAh) || Math.ceil(needAh) : 0;
      return { mode, dev, devs, of, cams, ext, inn, zones, panel, det, sirens, keypads: type('teclado').length, co: type('co').length, edits: Object.keys(dev).length,
        cover: { det: pct(sumLen(i => det[i])), id: pct(sumLen(i => id[i])), two: pct(sumLen(i => det[i] > 1)) }, blind: blindRuns(det), inRooms: floorSeen(inn),
        extCams, inCams, seenBy: k => [...(mode !== 'int' ? extCams[k] : []), ...(mode !== 'ext' ? inCams[k] : [])],
        mA, needAh, ah, hours: panel ? (ah * BAT.age - alarmAh) / (mA / 1000) : 0 };
    }
    M = model(layout.get('seg'));

    // Room filter: the rooms that have a device, interior first in plan order, the outside last
    const ORDER = [...ROOM_BOUNDS.map(r => r.key), 'exterior'], filter = $('segRoomFilter');
    function listRooms() {
      const rooms = [...new Set(M.devs.map(p => p.room))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)), was = filter.value;
      while (filter.options.length > 1) filter.remove(1);
      for (const key of rooms) filter.append(new Option(roomName(key), key));
      filter.value = rooms.includes(was) ? was : '';
    }
    listRooms();
    // pointPlan shows every point of the room filter: the cameras left out by the choice are hidden again and the counts
    // redone (its first refresh runs before `entries` is filled; sync() refreshes once it is)
    let entries = [];
    const plan = pointPlan({ btn, hud, id: 'seg', cnt: 'sc', flag: 'isSeg', plan: 'Seguridad', unit: 'equipos', points: [...M.devs],
      cats: ['cam', 'contacto', 'pir', 'vidrio', 'fuego', 'central'], extra: ['pirz'], onOpen() {
        if (matchMedia('(max-width: 720px)').matches && !$('panel').classList.contains('collapsed')) $('btnPanelCollapse').click();   // the sheet's header stays in view
      }, onRefresh() {
        let n = 0, cams = 0;
        for (const e of entries) {
          if (e.pt.kind === 'cam' && !camOn(e.pt)) e.group.visible = false;
          if (e.group.visible) { n++; cams += e.pt.kind === 'cam'; }
        }
        $('sc_cam').textContent = cams;
        $('segTotalBadge').textContent = `${n} equipos`;
      } });
    const { LAYERS } = plan;
    entries = plan.entries;

    // ---- The devices as real objects in the model (3D, with or without this layer open): white plastic bodies at
    // their mounting spot, clickable like the plan symbols. Shapes are generic (no model chosen yet). Three groups of their
    // own (the cameras follow the camera choice), each baked by itself (34-startup.js) and built again after an edit; `live`
    // holds the one being dragged or turned, not baked. ----
    const fixed = new THREE.Group(), segExtCams = new THREE.Group(), segInCams = new THREE.Group(), live = new THREE.Group();
    plan.bodies = [fixed, segExtCams, segInCams];
    realView.add(...plan.bodies, live);
    const white = new THREE.MeshStandardMaterial({ color: 0xf1f3f4, roughness: 0.55 }), dark = new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 0.25, metalness: 0.4 });
    const lens = new THREE.MeshStandardMaterial({ color: 0xcfd6dc, roughness: 0.3 }), strobe = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.25, roughness: 0.4 });
    let holders = [], lifted = null;                 // holders: [device, body]; lifted: the device under the pointer, not saved yet
    function clear(group) {
      group.traverse(m => { if (m.isMesh) m.geometry.dispose(); });
      group.clear();
    }
    function bodyOf(pt, parent) {
      const g = new THREE.Group(), b = pt.box, [nx, nz] = FACE_N[pt.face] || [0, 0];
      // A box on the wall of pt: w along the wall, h tall, d deep, `out` off the wall face, `along` / `up` off the point
      const wallBox = (mat, w, h, d, out = 0, along = 0, up = 0) => {
        const m = new THREE.Mesh(nx ? new THREE.BoxGeometry(d, h, w) : new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(pt.x + nx * (out + d / 2) - nz * along, pt.y + up, pt.z + nz * (out + d / 2) + nx * along);
        g.add(m);
      };
      const disc = (mat, r, h, below = 0) => {      // on the ceiling, `below` it
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat);
        m.position.set(pt.x, H - below - h / 2, pt.z);
        g.add(m);
      };
      if (pt.kind === 'cam') {                           // bullet camera: wall base, arm and a body aimed like its field
        wallBox(white, 0.09, 0.09, 0.018);
        wallBox(white, 0.028, 0.028, CAM.arm, 0.018);
        const head = new THREE.Group();
        head.position.set(pt.ox, pt.y, pt.oz);
        head.rotation.set(-(CAM.top + pt.L.vfov / 2) * RAD, -pt.yaw * RAD, 0, 'YXZ');
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.17, 18).rotateX(Math.PI / 2), white), front = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.012, 18).rotateX(Math.PI / 2), dark);
        body.position.z = -0.03; front.position.z = -0.119;
        g.add(head.add(body, front));
      } else if (pt.kind === 'contacto') {               // sensor on the frame, magnet beside it
        wallBox(white, 0.055, 0.022, 0.016, 0, -0.012);
        wallBox(white, 0.03, 0.018, 0.012, 0, 0.036);
      } else if (pt.kind === 'pir') {
        wallBox(white, b[0], b[1], b[2]);
        wallBox(lens, 0.05, 0.045, 0.006, b[2], 0, -0.018);
      } else if (pt.kind === 'vidrio') {
        disc(white, 0.045, 0.028);
        disc(dark, 0.012, 0.004, 0.028);
      } else if (pt.kind === 'fuego') {
        disc(white, 0.06, 0.022);
        disc(white, 0.04, 0.02, 0.022);
      } else if (pt.code === 'TEC') {
        wallBox(white, b[0], b[1], b[2]);
        wallBox(dark, 0.10, 0.04, 0.004, b[2], 0, 0.022);
      } else if (pt.code === 'SE') {
        wallBox(white, b[0], b[1], b[2]);
        wallBox(strobe, 0.16, 0.07, 0.02, b[2], 0, -0.07);
      } else {                                           // panel cabinet, indoor siren
        wallBox(white, b[0], b[1], b[2]);
        wallBox(dark, pt.code === 'SI' ? 0.07 : 0.02, pt.code === 'SI' ? 0.07 : 0.02, 0.004, b[2], 0, pt.code === 'SI' ? 0 : -0.10);
      }
      parent.add(g);
      return g;
    }
    function drawBodies() {
      for (const g of [...plan.bodies, live]) clear(g);
      holders = [];
      const info = new Map(entries.map(e => [e.pt.id, e.group.userData.info]));
      for (const pt of M.devs) if (!lifted || lifted.id !== pt.id) holders.push([pt, tagInfo(bodyOf(pt, pt.kind === 'cam' ? (pt.inside ? segInCams : segExtCams) : fixed), info.get(pt.id))]);
      if (plan.bake) plan.bodies.forEach(plan.bake);   // the first ones are baked by 34, with the house
    }
    // Devices a tagged object of the model (furniture, fittings; not walls or openings) runs into ("choca", more than
    // 5 mm) or stands within 0,4 m in front of ("tapado"). Boxes, so a slanted piece may be a false alarm. The house's own
    // boxes are measured once and again when another layer moves something. window.__casaSegClashes: for the checks.
    let solids = null;
    function clashes(list = holders) {
      if (!solids) {
        world.updateMatrixWorld(true);
        solids = [];
        const own = new Set([...plan.bodies, live]), not = new Set([...wallRecords.map(w => w.mesh), ...openingMeshes]);
        (function walk(o, name) {
          for (const ch of o.children) {
            if (own.has(ch) || not.has(ch) || !ch.visible) continue;
            const n = ch.userData.info ? ch.userData.info.name : name;
            if (ch.isMesh && n && !ch.userData.noPick) solids.push([new THREE.Box3().setFromObject(ch), n]);
            walk(ch, n);
          }
        })(realView, '');
      }
      const deep = (a, b) => Math.min(...['x', 'y', 'z'].map(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k])));
      const out = [];
      for (const [pt, g] of list) {
        const box = new THREE.Box3().setFromObject(g), front = box.clone(), [nx, nz] = FACE_N[pt.face] || [0, 0];
        if (pt.face === 'ceil') front.min.y -= 0.4;
        else { front.min.x += Math.min(nx, 0) * 0.4; front.max.x += Math.max(nx, 0) * 0.4; front.min.z += Math.min(nz, 0) * 0.4; front.max.z += Math.max(nz, 0) * 0.4; }
        const hit = solids.find(([b]) => deep(box, b) > 0.005), ahead = hit || pt.kind === 'contacto' || pt.kind === 'vidrio' ? null : solids.find(([b]) => deep(front, b) > 0.01);   // a contact sits behind its curtain, a glass-break one listens
        if (hit || ahead) out.push({ id: pt.id, title: pt.title, kind: hit ? 'choca' : 'tapado', con: (hit || ahead)[1] });
      }
      return out;
    }
    window.__casaSegClashes = () => { solids = null; return clashes(); };

    // ---- Drawn on the ground: camera fields (darker where they identify) and the perimeter strip (gold seen, red blind:
    // both stand out on the white drawing and on the grass). Two copies: flat on the drawing in Plano (planView) and on
    // the terrain in 3D (realView, lifted clear of it); apply() shows one. ----
    const COL_ID = [0.11, 0.31, 0.85, 0.55], COL_DET = [0.22, 0.65, 0.97, 0.3], COL_OK = [0.92, 0.70, 0.03, 0.95], COL_BLIND = [0.86, 0.15, 0.15, 0.95], COL_PIR = [0.49, 0.23, 0.93, 0.2];
    const vtxMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const drawing = order => { const m = noPick(new THREE.Mesh(new THREE.BufferGeometry(), vtxMat())); m.renderOrder = order; return m; };
    function geom(m, pos, col, idx) {
      m.geometry.dispose();
      const g = m.geometry = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      g.setIndex(idx);
    }
    function conesOf(m, cams, { yAt, lift }) {
      const pos = [], col = [], idx = [];
      for (const c of cams) {
        const base = pos.length / 3;
        for (const r of c.rays) for (let j = 0; j < NS; j++) {
          const t = j / (NS - 1), d = r.near + Math.max(0, r.far - r.near) * t * t;   // finer near the camera, where identification ends
          const x = c.ox + r.dx * d, z = c.oz + r.dz * d, g = floorY(x, z);
          pos.push(x, yAt(x, z) + lift, z);
          col.push(...(Math.hypot(d, c.y - g - FACE) <= c.L.idM ? COL_ID : COL_DET));
        }
        for (let k = 0; k < K - 1; k++) {
          if (c.rays[k].far <= c.rays[k].near || c.rays[k + 1].far <= c.rays[k + 1].near) continue;
          for (let j = 0; j < NS - 1; j++) { const a = base + k * NS + j, b = a + NS; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        }
      }
      geom(m, pos, col, idx);
    }
    function stripOf(m, det, { yAt, lift }) {       // one 0,24 m ribbon quad per link
      const pos = [], col = [], idx = [];
      for (const [i, j] of LINKS) {
        const p = RING[i], q = RING[j], l = Math.hypot(q.x - p.x, q.z - p.z), nx = -(q.z - p.z) / l * 0.12, nz = (q.x - p.x) / l * 0.12;
        const c = det[i] && det[j] ? COL_OK : COL_BLIND, b = pos.length / 3;
        for (const [x, z] of [[p.x + nx, p.z + nz], [p.x - nx, p.z - nz], [q.x + nx, q.z + nz], [q.x - nx, q.z - nz]]) { pos.push(x, yAt(x, z) + lift + 0.03, z); col.push(...c); }
        idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      }
      geom(m, pos, col, idx);
    }
    function sectorsOf(m, pirs) {                   // motion detector sectors on the floor (level in both modes)
      const pos = [], col = [], idx = [];
      for (const p of pirs) {
        const base = pos.length / 3;
        pos.push(p.ox, 0.05, p.oz); col.push(...COL_PIR);
        for (const r of p.rays) { pos.push(p.ox + r.dx * r.far, 0.05, p.oz + r.dz * r.far); col.push(...COL_PIR); }
        for (let k = 1; k < p.rays.length; k++) idx.push(base, base + k, base + k + 1);
      }
      geom(m, pos, col, idx);
    }
    // The raised planters of the realistic model (22-exterior-lights.js, tagged 'Paisajismo · Contención') stand above the
    // surveyed ground next to the house: in 3D the drawing rides on their soil instead of being buried in them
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
    // Outdoor and indoor fields apart: the camera choice shows one, the other or both. `one`: the field of the lifted camera
    const grounds = [[planView, () => 0, 0.07], [realView, drawY, 0.12]].map(([view, yAt, lift]) => {
      const q = { yAt, lift, g: new THREE.Group(), cones: drawing(3), inCones: drawing(3), one: drawing(3), strip: drawing(4) };
      q.g.add(q.cones, q.inCones, q.one, q.strip);
      view.add(q.g);
      return q;
    });
    const sectors = drawing(3), oneSector = drawing(3);
    LAYERS.pirz.add(sectors, oneSector);
    function drawFields() {
      const rest = list => list.filter(c => !lifted || c.id !== lifted.id);
      for (const q of grounds) {
        conesOf(q.cones, rest(M.ext), q);
        conesOf(q.inCones, rest(M.inn), q);
        if (!lifted) stripOf(q.strip, M.det, q);
      }
      sectorsOf(sectors, rest(M.of('pir')));
    }
    const syncGround = () => {                       // the strip is the outdoor cameras' measure: with none, it is not drawn
      const cone = $('segLayerCob').checked;
      for (const q of grounds) {
        q.g.visible = !hud.hidden;
        q.cones.visible = cone && useExt();
        q.inCones.visible = cone && useIn();
        q.one.visible = !!lifted && lifted.kind === 'cam';
        q.strip.visible = $('segLayerPer').checked && useExt() && M.ext.length > 0;
      }
      oneSector.visible = !!lifted && lifted.kind === 'pir';
      render();
    };
    new MutationObserver(() => {
      if (hud.hidden && placeTool.isOpen('seg')) placeTool.close();   // closing the panel ends the editing
      syncGround();
    }).observe(hud, { attributes: true, attributeFilter: ['hidden'] });
    for (const id of ['segLayerCob', 'segLayerPer']) $(id).addEventListener('change', syncGround);

    // ---- Wiring, recording and backup. The network plan's other PoE devices (AP, door phone) share the rack's switch:
    // redPlan.setCams() counts the rack (33d), tally() the cameras on ----
    const netPoe = () => redPlan.points.filter(p => p.poeW);   // the owner moves, adds and removes access points
    const netName = p => (p.code === 'CAM' ? 'el videoportero de la puerta principal' : p.ap ? `el punto de acceso Wi-Fi AP ${p.ap.n}` : 'otro equipo PoE');
    const cnt = k => M.of(k).length;
    const alarmSrc = () => (M.panel ? `Consumo en reposo a 12 V de la central, el comunicador, los teclados, la sirena exterior y los detectores, con los valores típicos supuestos de la tabla de la central (${n0(M.mA)} mA); no incluye la carga de la batería ni las sirenas sonando (supuesto hasta tener las fichas).` : 'Sin central de alarma no hay consumo que sumar.');
    const elecIds = new Set(((typeof elecPlan === 'object' && elecPlan && elecPlan.points) || []).map(p => p.id));
    const tcc = elecIds.has('tcc'), ups = elecIds.has('of2_ups');
    const recorder = n => NVR_CH.find(c => c >= n) || n;
    function tally() {
      const n = M.cams.filter(camOn).length, rack = redPlan.rack;
      return { n, rack, poeW: n * CAM.poeW, tb: n * CAM.mbps * 86400 * CAM.days / 8 / 1e6, ch: recorder(n),
        poe: { cams: n, other: netPoe().map(netName), need: rack.poePorts, switchPorts: rack.have.sw } };
    }

    // ---- Cards: what it is, why there, height, what it covers; the plan's own wording replaces pointPlan's notes ----
    const PROP = 'Propuesta orientativa: no reemplaza a un instalador de seguridad habilitado ni lo que pida la aseguradora, y ninguna ubicación garantiza detectar todo.';
    const whereTo = c => (c.street && c.neighbour ? 'la calle y un lote vecino' : c.street ? 'la calle' : 'un lote vecino');
    const zoneTxt = p => (p.zone ? `Zona ${p.zone.n} de la central · ${p.zone.name} (${p.zone.kind}).` : '');
    const WALL_OF = { north: 'Sur', south: 'Norte', east: 'Oeste', west: 'Este' };   // the wall a device is on, by the side it looks at
    const wire = () => (M.panel ? `Cable de alarma desde la central (${roomName(M.panel.room)}), por cañería.` : 'Sin central de alarma: así no le avisa a nadie.');
    const inPriv = () => M.inn.filter(c => PRIVATE.includes(c.room));
    const privTxt = () => `las cámaras interiores graban la vida diaria de la casa. Conviene que lo sepan quienes viven, trabajan o la visitan y, si el equipo lo permite, que graben solo con la alarma armada. ${inPriv().length
      ? `OJO: ${join(inPriv().map(c => `${c.code} está en ${roomName(c.room)}`))}, un ambiente privado` : 'Esta propuesta no pone cámaras en dormitorios, baños, vestidor ni oficinas'}; con una puerta abierta, revisar que no se vea hacia adentro y, si hace falta, usar una máscara de privacidad.`;
    const camLine = o => {                           // who sees an exterior opening, with the cameras of the current choice
      const say = (list, where) => (list.length ? `${where} la ve${list.length > 1 ? 'n las cámaras' : ' la cámara'} ${join(list)}` : `${where} no la ve ninguna cámara`);
      const t = [...(useExt() ? [say(M.extCams[o.k], 'afuera')] : []), ...(useIn() ? [say(M.inCams[o.k], 'adentro')] : [])].join('; ');
      return `${t[0].toUpperCase()}${t.slice(1)}.`;
    };
    const batTxt = () => `${M.ah} Ah a 12 V`;
    const notesFor = p => {
      const h = `Altura de montaje: +${num(p.y)} m sobre el piso`, why = `Por qué acá: ${p.why && p.why.replace('{rack}', rackRoom())}`;
      if (p.kind === 'cam') {
        const c = p, L = c.L, seen = EXT.filter((o, k) => c.openings[k]).map(o => o.label);
        return [
          `Qué es: cámara IP fija con infrarrojo${c.inside ? ', interior (propuesta: solo con «Solo interiores» o «Ambas»)' : ''}, alimentada y conectada por un cable de red (PoE).`,
          why,
          `${h}, en la cara ${FACE_TXT[c.face]} ${c.on || 'del muro'}, con un soporte de ${n0(CAM.arm * 100)} cm; mira al ${dirName(c.yaw)} del plano.${c.drop > 0.5 ? ` El terreno al pie está ~${n1(c.drop)} m bajo el piso: queda a ~${n1(c.y + c.drop)} m del suelo, lo que agranda la franja que no ve y la aleja de las caras.` : ''}`,
          `Qué cubre: campo horizontal de ${L.hfov}° (supuesto). Identifica una cara hasta ~${n1(L.idM)} m y detecta a una persona hasta ~${n0(L.range)} m (EN 62676-4: 250 y 25 píxeles por metro; la detección la corta el infrarrojo supuesto de ${CAM.ir} m). No ve una franja de ~${c.nearTxt} m al pie de su muro. En el plano: más oscuro donde identifica, claro donde detecta.`,
          c.inside ? `Ve desde adentro: ${seen.length ? join(seen) : 'ninguna puerta ni ventana exterior'}. Del piso ve ${roomsTxt(c.rooms) || 'menos del 5 % de cada ambiente'}, con las puertas cerradas.`
            : `Ve desde afuera: ${seen.length ? join(seen) : 'ninguna puerta ni ventana exterior'}. Cubre ${n1(c.ringM)} m de la franja perimetral a 1 m de la fachada.`,
          `Conexión: Cat6A con PoE hasta el rack de ${rackRoom()} (${POE_SRC}); graba en el grabador (NVR) del rack.`,
          ...(c.inside ? [`Privacidad: ${privTxt()}`] : c.beyond < L.range ? [`Privacidad: su imagen sigue más allá del límite del lote, hacia ${whereTo(c)}, desde ~${n0(c.beyond)} m. Configurá máscaras de privacidad o bajá el ángulo para no grabar la propiedad vecina ni la vía pública más de lo que permitan las normas locales. En el plano la cobertura se corta en ese límite.`] : []),
          `Supuestos: cámara de ${CAM.px} píxeles de ancho (4 MP), lente de ${L.txt} mm (~${L.hfov}° × ${L.vfov}°), el borde de arriba de la imagen ${CAM.top}° bajo el horizonte y alcance infrarrojo de ${CAM.ir} m. Todo cambia con el equipo que se elija.`,
          PROP,
        ];
      }
      if (p.kind === 'contacto') {
        const o = p.o;
        return [
          `Qué es: contacto magnético (imán en la hoja, sensor en el marco): avisa a la central cuando la ${o.door ? 'puerta' : 'ventana'} se abre.`,
          `Por qué acá: es una abertura exterior (${o.type}, ${o.t.name.toLowerCase()} de ${num(o.t.w)} × ${num(o.t.h)} m, planilla de aberturas); en esta propuesta todas llevan contacto.`,
          `${h}, en el marco del lado de adentro, arriba. ${/corrediza/i.test(o.t.name) ? 'Va en la hoja que corre (cuál corre es un supuesto: si corren las dos, lleva dos contactos).' : 'Del lado que abre (a confirmar con el proveedor de aberturas).'}`,
          camLine(o),
          zoneTxt(p), wire(), PROP,
        ];
      }
      if (p.kind === 'vidrio') return [
        'Qué es: detector acústico de rotura de vidrio: avisa si rompen el vidrio sin abrir la hoja, cosa que el contacto magnético no ve.',
        p.own ? why : `Por qué acá: ${join(p.glass.map(o => `${o.label}, vano de ${num(o.area)} m²`))}; esta propuesta pone uno por ambiente con vanos vidriados de ${BIG_GLASS} m² o más.`,
        p.glass.length ? `${h}, en el cielorraso${p.own ? '' : ', corrido del centro hacia el lado opuesto al vidrio'}. El punto más lejano del vidrio queda a ~${n1(p.far)} m (alcance supuesto ${GB_R} m${p.far > GB_R ? ': NO alcanza, hace falta otro detector' : ''}).` : `${h}, en el cielorraso. En este ambiente no hay vidrios al exterior: acá no protege nada.`,
        'Si las mascotas son perros: según el modelo y su sensibilidad, un ladrido fuerte cerca puede dar una falsa alarma; se corrige bajando la sensibilidad o alejándolo de donde suele estar el perro.',
        zoneTxt(p), wire(), PROP,
      ];
      if (p.kind === 'pir') return [
        'Qué es: detector de movimiento infrarrojo pasivo (PIR) de ángulo amplio, inmune a mascotas (en la casa hay mascotas).',
        why,
        `${h} (supuesto: la altura y la posición las fija la ficha del modelo, y de eso depende la inmunidad), ${p.moved ? '' : 'en la esquina, '}mirando al ${dirName(p.yaw)} del plano.`,
        `Qué cubre: un sector de ${PIR.fov}° y ${PIR.r} m (supuesto), dibujado en el piso y recortado por los muros. Detecta mejor a quien cruza el sector que a quien camina directo hacia el detector.`,
        'Mascotas: ignora animales hasta el peso que declare el fabricante, según el modelo elegido. Igual puede dispararse si el animal se sube a un mueble, un estante o una escalera dentro del sector, o llega cerca del frente del detector: con mascotas sueltas adentro conviene armar «En casa» y confiar en los contactos y la rotura de vidrio.',
        zoneTxt(p), wire(), PROP,
      ];
      if (p.kind === 'fuego') return [
        `Qué es: detector ${p.type === 'co' ? 'combinado de humo (fotoeléctrico) y monóxido de carbono' : 'de humo fotoeléctrico'} conectado a la central.`,
        why,
        `${h}, en el cielorraso (lejos de luminarias y de la salida de los aires).`,
        'Fuente: NFPA 72 (edición 2022, art. 29.8.1.1), verificada en un resumen municipal de la norma, no en su texto oficial. Es una norma de Estados Unidos que esta propuesta usa como guía; lo que pidan las normas locales o la aseguradora lo define un profesional.',
        zoneTxt(p), wire(), PROP,
      ];
      if (p.type === 'central') return [
        'Qué es: central de alarma (placa, fuente y batería en un gabinete) con comunicador por red y, si se quiere, por celular como respaldo.',
        why,
        `${h} (centro del gabinete), en el muro ${WALL_OF[p.face]}${p.moved ? ` de: ${roomName(p.room)}` : ' del lavadero'}. Se alimenta del circuito de tomas del lavadero (C10 del plano eléctrico); el instalador puede preferir un circuito propio.`,
        `Zonas: ${M.zones.length} (tabla «Zonas de la central» del panel): una por puerta, las ventanas agrupadas por ala, rotura de vidrio, movimiento y fuego.`,
        `Respaldo: con una batería de ${batTxt()} (supuesto) y ${n0(M.mA)} mA de consumo en reposo (suma de valores típicos supuestos), sigue ~${n0(M.hours)} h sin luz, y después todavía puede sonar ${BAT.alarmMin} min; la referencia, NFPA 72, pide ${BAT.h} h. La cuenta usa el ${n0(BAT.age * 100)} % de la batería, lo que le queda cuando toca cambiarla por vieja. La central elegida tiene que poder cargar una de ese tamaño, y el gabinete, alojarla. Con los equipos elegidos se recalcula con sus fichas.`,
        tcc ? 'El plano eléctrico propone un Tablero de Cargas Críticas (sin definir) en la salida de respaldo del inversor solar: si se arma, la central, el rack y la UPS pueden ir ahí, además de la batería propia de la central.' : '',
        PROP,
      ].filter(Boolean);
      return [
        `Qué es: ${{ TEC: 'teclado de la alarma (armar, desarmar y modos «Total», «En casa» y «Noche»)', SI: 'sirena interior', SE: 'sirena exterior autoalimentada (con batería propia) y luz destellante' }[p.code]}.`,
        why,
        `${h}${p.code === 'SE' ? `, en la fachada ${FACE_TXT[p.face]} del plano` : ''}.`,
        zoneTxt(p), wire(), PROP,
      ].filter(Boolean);
    };
    const cards = () => {
      for (const e of entries) {
        const info = e.group.userData.info;
        info.cat = `Seguridad · ${PLAN_CAT[e.pt.cat].label}`;
        info.notes = [`Ambiente: ${roomName(e.pt.room)}`, ...notesFor(e.pt)];
      }
    };

    // ---- HUD texts, worked out again on each change (paint) ----
    $('sc_cob').textContent = `${n0(LENS.range)} m`;
    $('sc_pirz').textContent = `${PIR.fov}°`;
    const garage = EXT.filter(o => o.label.includes(`→ ${roomName('cochera')}`));
    const camsTxt = n => `${n} ${n === 1 ? 'cámara' : 'cámaras'}`, extWord = n => `${n} ${n === 1 ? 'exterior' : 'exteriores'}`, inWord = n => `${n} ${n === 1 ? 'interior' : 'interiores'}`;
    const without = kind => { const has = new Set(M.of(kind).map(p => p.o)); return EXT.filter(o => !has.has(o)); };
    // The outdoor cameras whose picture goes past the lot line, grouped by where to: "hacia la calle, C1 y C2; ..."
    const beyondCams = () => M.ext.filter(c => c.beyond < c.L.range);
    function beyondTxt() {
      const cams = beyondCams(), by = {};
      for (const c of cams) (by[whereTo(c)] = by[whereTo(c)] || []).push(c.code);
      return `${cams.length === M.ext.length ? `las ${cams.length}` : `${cams.length} de las ${M.ext.length}`} cámaras exteriores ${cams.length > 1 ? 'ven' : 've'} más allá del límite del lote: `
        + Object.entries(by).map(([w, cs]) => `hacia ${w}, ${join(cs)}`).join('; ');
    }
    function paint(t) {
      const ext = useExt() && M.ext.length > 0, inn = useIn() && M.inn.length > 0, uncovered = EXT.filter((o, k) => !M.seenBy(k).length), gc = new Set(garage.flatMap(o => M.seenBy(o.k)));
      const garageCams = M.cams.map(c => c.code).filter(c => gc.has(c)), bare = without('contacto'), bareGarage = garage.filter(o => bare.includes(o)), bc = beyondCams();
      const used = [...new Set(M.cams.map(c => c.L))].sort((a, b) => a.idM - b.idM), lensUsed = used.length ? used : [LENS], idTxt = [...new Set([lensUsed[0], lensUsed[lensUsed.length - 1]].map(l => n1(l.idM)))].join('–');
      $('segLegend').innerHTML = `<span class="eh-swatch" style="background:#1d4fd9"></span> identifica una cara (≥ 250 px/m, ~${idTxt} m) · `
        + `<span class="eh-swatch" style="background:#38a6f7"></span> detecta a una persona (≥ 25 px/m, hasta ${n0(LENS.range)} m) · `
        + '<span class="eh-swatch" style="background:#eab308"></span> franja a 1 m vista · <span class="eh-swatch" style="background:#dc2626"></span> punto ciego. '
        + 'Coberturas sobre el terreno, cortadas por muros y aberturas cerradas y en el límite del lote; no cuentan árboles, autos ni muebles.';
      $('segZonesBadge').textContent = `${M.zones.length} zonas`;
      $('segZonesBody').innerHTML = M.zones.map(z => `<tr><td><strong>${z.n}</strong> ${z.name}</td><td>${z.kind}</td><td>${z.devs}</td></tr>`).join('');
      const rows = [
        ['Cámaras', t.n ? `${M.mode === 'both' ? `${t.n}: ${extWord(M.ext.length)} y ${inWord(M.inn.length)} (propuesta)` : ext ? extWord(t.n) : `${inWord(t.n)} (propuesta)`}, cableadas con PoE` : 'ninguna'],
        ['Contactos magnéticos', bare.length ? `${cnt('contacto')} de ${EXT.length} aberturas exteriores; sin contacto: ${join(bare.map(o => o.label))}` : `${cnt('contacto')}: todas las puertas y ventanas exteriores`],
        ['Movimiento · rotura de vidrio', `${cnt('pir')} · ${cnt('vidrio')}`],
        ['Humo y CO', `${cnt('fuego')} detectores (${M.co} con CO)`],
        ['Central · teclados · sirenas', `${M.panel ? 1 : 0} · ${M.keypads} · ${M.sirens}`],
        ['Franja perimetral a 1 m', ext ? `${n0(ringM)} m: detección ${n1(M.cover.det)} % · identificación ${n1(M.cover.id)} % · vista por 2 o más cámaras ${n1(M.cover.two)} %`
          : `${n0(ringM)} m: sin cámaras exteriores, no la ve ninguna${M.mode === 'int' ? ' (las suman «Solo exteriores» o «Ambas»)' : ''}`],
        ...(ext ? [['Puntos ciegos (más de 0,5 m)', M.blind.length ? M.blind.map(b => `${n1(b.len)} m junto a ${b.near} (lado ${b.side})`).join(' · ') : 'ninguno']] : []),
        ...(inn ? [['Qué ven las interiores', `del piso, ${roomsTxt(M.inRooms) || 'menos del 5 % de cada ambiente'}, con las puertas cerradas; desde adentro, ${join(EXT.filter(o => M.inCams[o.k].length).map(o => o.label)) || 'ninguna abertura exterior'}`]] : []),
        ['Aberturas exteriores vistas por una cámara', `${EXT.length - uncovered.length} de ${EXT.length}${uncovered.length ? `; sin cámara: ${join(uncovered.map(o => o.label))}` : ''}`],
        ['Puertos PoE', `${camsTxt(t.n)}${t.poe.other.length ? ` + ${t.poe.other.length} del plano de Red (${join(t.poe.other)})` : ''} = ${t.rack.poePorts}, `
          + `hasta ${n0(t.rack.poeW)} W de PoE; las cámaras, ${n1(t.poeW)} W (${POE_SRC}). Lo previsto en el rack ${t.rack.ok ? 'alcanza' : 'no alcanza'}: la cuenta está en Red y Wi-Fi.`],
        ['Grabación', t.n ? `≈ ${n1(t.tb)} TB = ${camsTxt(t.n)} × ${CAM.mbps} Mb/s × 86.400 s × ${CAM.days} días ÷ 8 (supuestos: grabación continua, H.265 a 4 MP). Grabador de ${t.ch} canales o más en el rack de ${rackRoom()}, o al lado si no entra.` : 'sin cámaras no hay qué grabar'],
        ['Respaldo', `${M.panel ? `central ~${n0(M.hours)} h con una batería de ${batTxt()} (supuesto; la referencia, NFPA 72, pide ${BAT.h} h y ${BAT.alarmMin} min de alarma)` : 'sin central de alarma'}; cámaras y grabador dependen de la UPS del rack${ups ? '' : ' (no figura en el plano eléctrico)'}, de capacidad sin definir`],
        ['Inalámbricos', 'ninguno: todo va por cable (la casa está por hacerse y la cañería se deja prevista).'],
        ['Lote y cochera abiertos', `Sin cercos ni portones, nada frena a nadie antes de llegar a la casa: la primera línea es la casa misma. Por eso ${bare.length ? 'conviene que todas las aberturas exteriores lleven contacto' : 'todas las aberturas exteriores llevan contacto'}, ${ext ? 'las cámaras cuidan la franja a 1 m de la fachada' : 'aunque sin cámaras exteriores nadie graba la franja a 1 m de la fachada,'} y conviene luz exterior en las fachadas que miran (encendida de noche o con sensor de movimiento; criterio de esta propuesta). `
          + `Lo que da a la cochera cuenta como exterior: ${join(garage.map(o => o.label))}, ${bareGarage.length ? `${garage.length - bareGarage.length} de ${garage.length} con contacto` : 'con contacto'} y ${garageCams.length ? `vistas por ${join(garageCams)}` : 'sin cámara'}${garage.some(o => o.door) ? '' : '; no hay puerta de la cochera a la casa'}.`],
        ['Mascotas', 'Detectores de movimiento inmunes a mascotas, hasta el peso que declare el fabricante del modelo elegido. La inmunidad baja las falsas alarmas pero no las elimina: con mascotas sueltas adentro conviene apoyarse en los contactos y la rotura de vidrio y armar «En casa», que deja afuera el movimiento.'],
      ];
      $('segSumBody').innerHTML = rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('');
      $('segSumBadge').textContent = ext ? `${n0(M.cover.det)} % perímetro` : t.n ? inWord(t.n) : 'sin cámaras';
      $('sc_per').textContent = ext ? `${n0(M.cover.det)} %` : '—';
      const cap = s => s[0].toUpperCase() + s.slice(1);
      $('segPrivacy').textContent = !ext && !inn ? 'Privacidad: sin cámaras, no se graba a nadie.' : `Privacidad: ${[...(ext ? ['las cámaras no deben apuntar a la propiedad de los vecinos ni grabar la vía pública más de lo que permitan las normas locales.'] : []),
        ...(ext && bc.length ? [`${cap(beyondTxt())}. En el plano su cobertura se corta en ese límite, pero la imagen real sigue: necesitan máscaras de privacidad, que se configuran en la cámara o en el grabador.`] : []),
        ...(inn ? [ext ? cap(privTxt()) : privTxt()] : [])].join(' ')}`;
      $('segNotes').replaceChildren(...notes().map(t => Object.assign(document.createElement('li'), { textContent: t })));
    }
    const LENS_TXT = LENSES.slice(1).map(l => `${l.txt} mm, ~${l.hfov}° × ${l.vfov}°, identifica hasta ~${n1(l.idM)} m`).join('; ');
    const notes = () => [
      `Cámaras (supuesto): 4 MP, ${CAM.px} píxeles de ancho, lente de ${LENS.txt} mm con ~${LENS.hfov}° × ${LENS.vfov}°, a +${num(CAM.y)} m, el borde de arriba de la imagen ${CAM.top}° bajo el horizonte, infrarrojo de ${CAM.ir} m.`,
      ...(M.cams.some(c => c.L !== LENS) ? [`Otros lentes (campo de visión de la ficha de una cámara de 4 MP de un fabricante): ${LENS_TXT}. Con más milímetros ve menos ancho y reconoce una cara desde más lejos.`] : []),
      M.inn.some(c => c.own) || M.inn.length !== CAMS.length - EXT_N ? `Cámaras interiores (solo con «Solo interiores» o «Ambas»): ${M.inn.length ? join(M.inn.map(c => `${c.code} en ${roomName(c.room)}`)) : 'ninguna'}. La misma cámara supuesta que afuera; su campo se corta en muros, aberturas y puertas cerradas.`
        : `Cámaras interiores (propuesta, solo con «Solo interiores» o «Ambas»): ${M.inn.length}, en el ingreso, la zona social y el pasillo, que es por donde se entra y se circula; nunca en dormitorios, baños, vestidor ni oficinas. La misma cámara supuesta que afuera; su campo se corta en muros, aberturas y puertas cerradas.`,
      `Identificación y detección: EN 62676-4:2015 (IEC 62676-4:2014) pide 250 píxeles por metro para identificar y 25 para detectar. Con esa cámara: identifica hasta ~${n1(LENS.idM)} m y detectaría hasta ~${n0(LENS.detM)} m, cortado acá por el infrarrojo. Distancias medidas hasta una cara a 1,6 m del suelo; valores verificados en el resumen de la norma de un fabricante, no en su texto oficial.`,
      'Franja perimetral: una línea a 1 m de la fachada, alrededor de techos y deck, dentro del lote. Cuenta como vista si alguna cámara exterior ve el suelo en ese punto. El perímetro del lote entero no se cubre con cámaras en esta propuesta.',
      `Alimentación PoE (supuesto): ${POE_SRC}. Los AP y el videoportero del plano de Red suman sus propios puertos; la cuenta del switch y del patch panel está en Red y Wi-Fi.`,
      `Movimiento (supuesto): detectores inmunes a mascotas, sector de ${PIR.fov}° y ${PIR.r} m a +${num(PIR.y)} m. El peso que ignoran y la altura de montaje dependen del modelo elegido; que un animal que trepa o se acerca al detector igual puede dispararlo lo advierten guías de instalación de detectores inmunes a mascotas.`,
      `Rotura de vidrio (supuesto): alcance de ${GB_R} m; uno por ambiente con vanos vidriados de ${BIG_GLASS} m² o más, medidos con el marco (criterio de esta propuesta). Que un ladrido fuerte cerca puede dispararlo, según el modelo y su sensibilidad, lo advierten guías de soporte de empresas de alarmas.`,
      'Humo: NFPA 72 (2022) art. 29.8.1.1 (cada dormitorio, fuera del área de dormitorios a menos de 6,4 m de su puerta y uno por nivel), a 3 m o más del anafe y a 0,9 m o más de la puerta de un baño con ducha; verificado en un resumen municipal de la norma. CO: criterio de esta propuesta (no hay gas en la casa; ver la ficha).',
      M.panel ? `Batería de la central (supuesto): ${batTxt()}. Hacen falta ${n1(M.needAh)} Ah = (consumo en reposo × ${BAT.h} h + consumo con las sirenas sonando × ${BAT.alarmMin} min) ÷ ${String(BAT.age).replace('.', ',')}, y se toma la medida comercial que sigue (${BAT.sizes.join(', ')} Ah). Las ${BAT.h} h y los ${BAT.alarmMin} min son la referencia de NFPA 72 (art. 10.6.7.2.1; en sistemas de vivienda, ${BAT.h} h y 4 min) y dividir por ${String(BAT.age).replace('.', ',')} es el 25 % que suma la edición 2022 por envejecimiento; verificado en resúmenes públicos de la norma, no en su texto oficial. `
        + `Consumo en reposo supuesto, mA: central ${MA.central}, comunicador ${MA.comunicador}, sirena exterior ${MA.sirenaExt}, cada teclado ${MA.teclado}, cada detector de movimiento ${MA.pir}, de vidrio ${MA.vidrio}, de humo ${String(MA.humo).replace('.', ',')}; cada sirena suma ${MA.sirena} mientras suena. Horas = (Ah × ${n0(BAT.age * 100)} % − lo que gastan las sirenas) ÷ consumo en reposo.` : 'Sin central de alarma no hay batería que calcular.',
      `Grabación (supuesto): ${CAM.mbps} Mb/s por cámara, continua, ${CAM.days} días. TB = cámaras × Mb/s × 86.400 × días ÷ 8 ÷ 1.000.000. Grabadores en sus tamaños habituales: ${join(NVR_CH.map(String))} canales.`,
      'No cuentan: árboles, autos, muebles del quincho ni la luz de noche (sin infrarrojo o con luz de frente la imagen empeora).',
    ];

    // ---- What an edit leaves wrong: short, each with its rule. Only what the proposal did not already have (same camera
    // choice), except on the devices touched by hand, which answer for themselves. [{ id, txt }] ----
    // The hob, on the kitchen's North counter (13-cocina.js, x 10,84-11,44)
    const HOB = [11.14, 20.75];
    const doorsOf = test => D.openings.filter(o => o[7] && o[7][0] === 'P').map(([x, z, w, d]) => ({ x, z, w, d, rooms: sidesOf(x, z, w, d).map(([px, pz]) => (roomAtPlan(px, pz) || { key: '' }).key) })).filter(o => test(o.rooms));
    const BED_DOORS = doorsOf(r => r.includes('dormitorio') && r.some(k => !PRIVATE.includes(k))), BATH_DOORS = doorsOf(r => r.some(k => k.startsWith('bano')));
    const toBox = (p, o) => Math.hypot(Math.max(o.x - p.x, 0, p.x - o.x - o.w), Math.max(o.z - p.z, 0, p.z - o.z - o.d));
    const OPEN = ['pasillo', 'cocina', 'comedor', 'estar'];                 // one open space, no doors between: outside the bedrooms
    function wrongs(m) {
      const out = [], say = (id, txt, own = false, name = '') => out.push({ id, txt, own, name }), fire = m.of('fuego');
      const acs = ((elecPlan && elecPlan.points) || []).filter(p => p.cat === 'ac'), has = new Set(m.of('contacto').map(p => p.o));
      const bare = EXT.filter(o => !has.has(o)), dark = EXT.filter((o, k) => !m.seenBy(k).length);
      for (const o of bare) say(`con ${o.k}`, `${o.label}: sin contacto magnético, la central no se entera si la abren${m.seenBy(o.k).length ? '' : ', y tampoco la ve una cámara'}.`, false, o.label);
      for (const o of dark) if (!bare.includes(o)) say(`cam ${o.k}`, `${o.label}: no la ve ninguna cámara.`, false, o.label);
      for (const o of EXT) if (o.glazed && o.area >= BIG_GLASS && has.has(o) && !m.of('vidrio').some(g => g.room === o.room && glassFar(o, g.x, g.z) <= GB_R)) say(`gb ${o.k}`, `${o.label}: sin detector de rotura de vidrio a menos de ${GB_R} m en su ambiente.`);
      if (!fire.some(p => p.room === 'dormitorio')) say('bed', 'El dormitorio quedó sin detector de humo: NFPA 72 (2022, art. 29.8.1.1) pide uno en cada dormitorio.');
      if (!fire.some(p => OPEN.includes(p.room) && BED_DOORS.some(o => toBox(p, o) <= 6.4))) say('hall', 'Falta un detector de humo fuera del dormitorio, a menos de 6,4 m de su puerta (NFPA 72, art. 29.8.1.1).');
      if (!m.co) say('co', 'Quedó sin detector de CO: el asador del quincho es la única combustión de la casa (criterio de esta propuesta).');
      for (const p of fire) {
        const name = p.title.split(' · ')[0], hob = Math.hypot(p.x - HOB[0], p.z - HOB[1]);
        if (hob < 3 && !blocked(p.x, p.z, HOB[0], HOB[1] + 0.3)) say(`hob ${p.id}`, `${name}, en ${roomName(p.room)}: a ${n1(hob)} m del anafe; a menos de 3 m, cocinar da falsas alarmas (NFPA 72, art. 29.11.3.4).`, p.own);
        if (p.room.startsWith('bano') || BATH_DOORS.some(o => toBox(p, o) < 0.9 && o.rooms.includes(p.room))) say(`bath ${p.id}`, `${name}, en ${roomName(p.room)}: muy cerca de un baño con ducha; el vapor da falsas alarmas a menos de 0,9 m de la puerta (NFPA 72, art. 29.11.3.4).`, p.own);
        if (acs.some(a => a.room === p.room && Math.hypot(a.x - p.x, a.z - p.z) < 0.9)) say(`ac ${p.id}`, `${name}, en ${roomName(p.room)}: a menos de 0,9 m de la salida de un aire, que le aparta el humo (NFPA 72, art. 29.11.3.4).`, p.own);
      }
      for (const p of m.of('pir')) {
        const at = [-12, 0, 12].map(q => { const a = (p.yaw + q) * RAD, dx = Math.sin(a), dz = -Math.cos(a), r = reach(p.ox, p.oz, dx, dz, PIR.r, false) + 0.06; return { x: p.ox + dx * r, z: p.oz + dz * r }; });
        const glass = EXT.find(o => o.glazed && at.some(q => toBox(q, o) < 0.05)), ac = acs.find(a => {
          const r = Math.hypot(a.x - p.ox, a.z - p.oz), off = turnOf(Math.atan2(a.x - p.ox, p.oz - a.z) / RAD, p.face) - turnOf(p.yaw, p.face);
          return r < 3 && Math.abs(off) <= PIR.fov / 2 && a.room === p.room;
        });
        const name = `El detector de movimiento de ${roomName(p.room)}`;
        if (glass) say(`win ${p.id}`, `${name} mira de frente a ${glass.label}: el sol y el calor del vidrio dan falsas alarmas (los manuales piden no apuntarlo a ventanas).`, p.own);
        if (ac) say(`acp ${p.id}`, `${name} mira a la salida de un aire a menos de 3 m: el aire caliente o frío da falsas alarmas (los manuales piden alejarlo).`, p.own);
      }
      if (m.mode !== 'int') for (const c of m.ext) {
        const was = BY_ID.has(c.id) ? look({ ...BY_ID.get(c.id), y: CAM.y, inside: false }) : null;
        if (c.own && c.neighbour && c.beyond < c.L.range && !(was && was.neighbour && c.beyond > was.beyond - 1)) say(`nb ${c.id}`, `${c.code} mira a un lote vecino desde ~${n0(c.beyond)} m: girala o ponele máscara de privacidad (lo que se puede grabar lo fijan las normas locales).`, true, c.code);
      }
      if (m.mode !== 'ext') for (const c of m.inn) if (PRIVATE.includes(c.room)) say(`priv ${c.id}`, `${c.code} graba en ${roomName(c.room)}, un ambiente privado: que lo sepan quienes lo usan.`, true);
      if (!m.panel) say('panel', 'Sin central de alarma, los sensores y las sirenas no le avisan a nadie.');
      if (!m.keypads) say('keypad', 'Sin teclado no hay desde dónde armar y desarmar en la casa.');
      if (!m.sirens) say('siren', 'Sin sirenas, la alarma avisa pero no suena.');
      if (m.ah > BAT.big) say('bat', `La central pediría una batería de ${m.ah} Ah: es más de lo que suelen cargar; dividir en dos o sumar una fuente auxiliar con batería.`);
      return out;
    }
    // More than two of a kind go in one line
    const MANY = { con: l => `${l.length} aberturas sin contacto magnético, la central no se entera si las abren: ${join(l)}.`, cam: l => `${l.length} aberturas que no ve ninguna cámara: ${join(l)}.`,
      nb: l => `${l.length} cámaras miran a un lote vecino: ${join(l)}. Giralas o poneles máscara de privacidad (lo que se puede grabar lo fijan las normas locales).` };
    function alerts(t) {
      if (!M.edits) return [];
      const was = model({ mode: M.mode }), old = new Set(wrongs(was).map(w => w.id));
      let out = wrongs(M).filter(w => w.own || !old.has(w.id));
      for (const [k, txt] of Object.entries(MANY)) {
        const all = out.filter(w => w.id.startsWith(`${k} `));
        if (all.length > 2) { all[0].txt = txt(all.map(w => w.name)); out = out.filter(w => w === all[0] || !all.includes(w)); }
      }
      const blindM = m => (m.mode === 'int' ? 0 : m.blind.reduce((s, b) => s + b.len, 0)), b0 = blindM(was), b1 = blindM(M);
      if (b1 > b0 + 0.5) out.push({ id: 'blind', txt: `Quedan ${n1(b1)} m de la franja a 1 m sin cámara (en el original, ${n1(b0)} m); el tramo mayor, junto a ${M.blind[0].near} (lado ${M.blind[0].side}).` });
      const n0cams = was.cams.filter(camOn).length;
      if (t.ch > recorder(n0cams)) out.push({ id: 'nvr', txt: `Con ${t.n} cámaras no alcanza un grabador de ${recorder(n0cams)} canales: va uno de ${t.ch}.` });
      if (!t.rack.ok && t.n > n0cams) out.push({ id: 'rack', txt: `Con ${t.n} cámaras no alcanza el rack previsto: switch de ${t.rack.sw} puertos y patch panel de ${t.rack.patch} (cuenta en Red y Wi-Fi).` });
      const own = holders.filter(([p]) => p.own);
      for (const c of clashes(own)) out.push({ id: `hit ${c.id}`, txt: `${c.title}: ${c.kind === 'choca' ? 'puede chocar con' : 'puede quedar tapado por'} «${c.con}».` });
      for (const [p] of own) {                       // two in one place: only from a file or a link, or the ceiling's round ones
        const q = M.devs.find(q => q !== p && q.face === p.face && Math.abs(q.y - p.y) < 0.1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.1);
        if (q && !(q.own && q.id < p.id)) out.push({ id: `same ${p.id}`, txt: `${p.title} y ${q.title} están en el mismo lugar.` });
      }
      return out;
    }

    // ---- Everything that follows from an arrangement: network runs and rack (33d), texts, cards, symbols, fields, warnings ----
    let shown = '', warn = [];                       // what is drawn; the warnings on screen
    const cardOf = () => { const x = selTarget && ([...holders, ...entries.map(e => [e.pt, e.group])].find(([, g]) => g === selTarget)); return x ? x[0].id : ''; };
    function sync() {
      $('segCamMode').value = M.mode;
      redPlan.setCams(M.cams.map(c => ({ id: c.id, x: c.x, z: c.z, y: c.y, w: CAM.poeW, on: camOn(c) })));
      const t = tally();
      paint(t);
      cards();
      plan.refresh();
      syncGround();
      segExtCams.visible = useExt(); segInCams.visible = useIn();
      warn = alerts(t);
      paintEdit(t);
    }
    function rebuild() {
      const next = model(layout.get('seg')), key = JSON.stringify(next.dev), changed = key !== shown || !!lifted, card = cardOf();
      M = next;
      if (changed) {
        shown = key; lifted = null;
        if (card) clearSelection();
        listRooms();
        plan.setPoints(M.devs);
        drawBodies();
        drawFields();
      }
      sync();
      const e = card && entries.find(q => q.pt.id === card);   // an open card follows the change, or closes with its device
      if (e && e.group.visible) showInspector(e.group, e.group.userData.info, true); else if (card) clearSelection();
      dispatchEvent(new CustomEvent('casa:seg-change'));
    }
    document.addEventListener('casa:layout', e => {
      const key = e.detail && e.detail.key;
      if (key !== 'seg') solids = null;              // an air conditioner or the rack moved too: what a device can run into
      if (key && key !== 'seg') sync(); else rebuild();
    });
    addEventListener('casa:net-change', () => paint(tally()));    // access points in Red y Wi-Fi (33d): PoE ports and rack

    // ---- Editing by hand (placeTool, 29c-place.js): every device has a handle; cameras and motion detectors also an ↻ one
    // in front, which is dragged around to turn them. The panel holds the menu to add and the selected device's controls.
    // While something is dragged only that device is drawn again (lift); letting go saves it, and rebuild() does the rest. ----
    let picked = null;                               // id of the selected device
    const kindSel = $('segKind'), addSel = $('segAdd'), yawIn = $('segYaw'), yIn = $('segY'), lensIn = $('segLens');
    const canSave = !AUTOMATED && (() => { try { localStorage.setItem(storeKey('try'), '1'); localStorage.removeItem(storeKey('try')); return true; } catch (e) { return false; } })();
    for (const l of LENSES) lensIn.add(new Option(`${l.txt} mm · ${l.hfov}° · cara a ${n1(l.idM)} m`, l.mm));
    const device = id => M.devs.find(d => d.id === id);
    // One edit: fn changes a copy of { mode, dev }, which is saved; the 'casa:layout' it fires redraws the layer
    function change(fn) {
      const next = JSON.parse(JSON.stringify({ mode: M.mode, dev: M.dev }));
      fn(next);
      layout.set('seg', pack(next));
      if (lifted) rebuild();                         // let go where it was: nothing to save, back to the drawn state
    }
    const put = (id, patch) => change(s => { s.dev[id] = { ...s.dev[id], ...patch }; if (filter.value && patch.room && patch.room !== filter.value) filter.value = ''; });
    // A camera of the side the choice hides: show both sides, and leave out the proposal's own that were hidden
    function showSide(s, inside, id) {
      if (s.mode === 'both' || s.mode === (inside ? 'int' : 'ext')) return;
      s.mode = 'both';
      for (const c of CAMS) if (c.id !== id && (c.type === 'camin') === inside) s.dev[c.id] = null;
    }
    function lift(id, patch) {
      const at = check({ mode: M.mode, dev: { [id]: { ...M.dev[id], ...patch } } }).dev[id], d = at && devices({ [id]: at }).find(q => q.id === id);
      if (!d) return;
      const first = !lifted || lifted.id !== id, was = device(id), e = entries.find(q => q.pt.id === id);
      Object.assign(d, d.kind === 'cam' ? aim(d) : d.kind === 'pir' ? sectorOf(d) : null);
      lifted = d;
      if (first) { drawBodies(); drawFields(); }
      clear(live);
      bodyOf(d, live);
      if (d.kind === 'cam') for (const q of grounds) conesOf(q.one, [d], q);
      if (d.kind === 'pir') sectorsOf(oneSector, [d]);
      if (e && was) e.group.position.set(d.x - was.x, 0, d.z - was.z);
      controlsFor(d);
      syncGround();
    }
    const canTake = (T, id) => s => {                // the right side of the house, and nothing else of ours in the same spot
      const r = ROOM_BOUNDS.find(q => q.key === s.room);
      return (!!r && r.sec === 'Interior') !== !!T.out && !M.devs.some(d => d.id !== id && !KINDS[d.type].fixed && d.face === s.face
        && Math.abs(s.x - d.x) < (T.body[0] + KINDS[d.type].body[0]) / 2 && Math.abs(s.z - d.z) < (T.body[0] + KINDS[d.type].body[0]) / 2 && Math.abs(s.y - d.y) < (T.body[1] + KINDS[d.type].body[1]) / 2);
    };
    const mountOf = (T, y = T.y) => ({ mount: T.ceil ? 'ceil' : 'wall', y, size: T.body });
    const items = () => entries.filter(e => e.group.visible && (!kindSel.value || kindSel.value === e.pt.kind)).map(({ pt: d }) => {
      const T = KINDS[d.type], own = { id: d.id, label: d.title, icon: d.code, color: PLAN_CAT[d.cat].color, x: d.x, z: d.z, face: d.face, removable: true };
      return T.fixed ? { ...own, y: d.y, fixed: T.fixed } : { ...own, ...mountOf(T, d.y), allow: canTake(T, d.id) };
    });
    function openEditor() {
      if (phoneMenu.matches && !kindSel.value) kindSel.value = 'cam';   // a phone has no room for every handle at once
      placeTool.open({ key: 'seg', keepPanel: true, title: '✋ Seguridad', hint: 'Arrastrá un equipo para moverlo · tocalo para ajustarlo o quitarlo', items,
        onMove: (id, s, final) => { const at = { x: s.x, z: s.z, face: s.face }; if (final) put(id, { ...at, room: s.room }); else lift(id, at); },
        onRemove: id => change(s => { if (BY_ID.has(id)) s.dev[id] = null; else delete s.dev[id]; }),
        onSelect: id => { picked = id; controlsFor(device(id)); render(); },
        onClose: () => { picked = null; if (lifted) rebuild(); paintEdit(); } });
      $('placeLayer').append(turner);
      paintEdit();
    }
    $('segPlace').addEventListener('click', () => { if (placeTool.isOpen('seg')) placeTool.close(); else openEditor(); });
    kindSel.addEventListener('change', () => placeTool.refresh());

    // The selected device's controls: turn (from the wall's normal), height and lens. Dragging one previews, letting go saves
    function controlsFor(d) {
      const T = d && KINDS[d.type], box = $('segSel');
      box.hidden = !d;
      if (!d) return;
      $('segSelName').textContent = d.title;
      $('segYawRow').hidden = !T.turn; $('segYRow').hidden = !!(T.ceil || T.fixed); $('segLensRow').hidden = d.kind !== 'cam';
      $('segSelFixed').hidden = !T.fixed; $('segSelFixed').textContent = T.fixed || '';
      if (T.turn) {
        yawIn.min = -T.turn; yawIn.max = T.turn; yawIn.value = turnOf(d.yaw, d.face);
        $('segYawTxt').textContent = `al ${dirName(d.yaw)} (${n0(d.yaw)}°)`;
        yawIn.setAttribute('aria-valuetext', `al ${dirName(d.yaw)}, ${n0(d.yaw)} grados`);
      }
      if (!T.ceil && !T.fixed) { yIn.min = T.lo; yIn.max = T.hi; yIn.value = d.y; $('segYTxt').textContent = `${num(d.y)} m`; yIn.setAttribute('aria-valuetext', `${num(d.y)} metros`); }
      if (d.kind === 'cam') lensIn.value = d.L.mm;
    }
    const yawTo = (d, off) => ({ yaw: (YAW[d.face] + Math.max(-KINDS[d.type].turn, Math.min(KINDS[d.type].turn, off)) + 360) % 360 });
    yawIn.addEventListener('input', () => { if (picked) lift(picked, yawTo(device(picked), +yawIn.value)); });
    yawIn.addEventListener('change', () => { if (picked) put(picked, yawTo(device(picked), +yawIn.value)); });
    yIn.addEventListener('input', () => { if (picked) lift(picked, { y: +yIn.value }); });
    yIn.addEventListener('change', () => { if (picked) put(picked, { y: +yIn.value }); });
    lensIn.addEventListener('change', () => { if (picked) put(picked, { lens: +lensIn.value }); });
    // The ↻ handle, 1,5 m in front of the selected device
    const turner = Object.assign(document.createElement('button'), { type: 'button', className: 'place-h seg-turn', textContent: '↻', title: 'Arrastrá para girar', hidden: true });
    const turnable = () => { const d = lifted && lifted.id === picked ? lifted : picked && device(picked); return d && KINDS[d.type].turn ? d : null; };
    frameHooks.push(() => {
      const d = turnable();
      if (d) placeTool.project(turner, d.x + Math.sin(d.yaw * RAD) * 1.5, d.y, d.z - Math.cos(d.yaw * RAD) * 1.5); else turner.hidden = true;
    });
    function turnBy(e, step) {
      const d = turnable();
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      put(d.id, yawTo(d, turnOf(d.yaw, d.face) + step));
    }
    turner.setAttribute('aria-label', 'Girar el equipo elegido: flechas izquierda y derecha');
    turner.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') turnBy(e, (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 15 : 5));
    });
    $('placeLayer').addEventListener('keydown', e => {   // on a device's own handle, whose arrows move it
      if (/^[qe]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) turnBy(e, (e.key.toLowerCase() === 'q' ? -1 : 1) * (e.shiftKey ? 15 : 5));
    });
    turner.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !turnable()) return;
      e.preventDefault(); e.stopPropagation();
      turner.focus({ preventScroll: true });
      const id = picked, finger = e.pointerId, from = [e.clientX, e.clientY];
      let to = null;
      const move = q => {
        if (q.pointerId !== finger) return;
        q.stopPropagation();
        if (!to && Math.hypot(q.clientX - from[0], q.clientY - from[1]) < 4) return;
        const d = turnable(), p = d && placeTool.planPoint(q, d.y);
        if (!p || Math.hypot(p[0] - d.x, p[1] - d.z) < 0.15) return;
        to = yawTo(d, Math.round(turnOf(Math.atan2(p[0] - d.x, d.z - p[1]) / RAD, d.face)));
        lift(id, to);
      };
      const end = q => {
        if (q.pointerId !== finger) return;
        for (const [n, f] of LISTEN) removeEventListener(n, f, true);
        q.stopPropagation();
        if (to && q.type === 'pointerup' && picked === id) put(id, to); else if (lifted) rebuild();
      };
      const LISTEN = [['pointermove', move], ['pointerup', end], ['pointercancel', end]];   // on the window, like the tool's own handles
      for (const [n, f] of LISTEN) addEventListener(n, f, true);
    });

    // "+ Agregar": a new device goes where the next click on the house says; what the proposal had and was taken away goes
    // back to its own place (the magnetic contacts, one per opening, only like this)
    function listAdds() {
      const gone = BASE.filter(b => M.dev[b.id] === null), group = (label, opts) => { const g = document.createElement('optgroup'); g.label = label; g.append(...opts); return g; };
      const fresh = Object.entries(KINDS).filter(([, T]) => !T.fixed).map(([type, T]) => {
        const full = T.kind === 'cam' ? M.cams.length >= MAX_CAMS : T.max && M.devs.some(d => d.type === type), o = new Option(`${T.name}${full ? T.kind === 'cam' ? ` (máximo ${MAX_CAMS})` : ' (ya hay una)' : ''}`, `new ${type}`);
        o.disabled = !!full;
        return o;
      });
      addSel.replaceChildren(new Option('➕ Agregar…', ''), group('Nuevo: después, clic en el lugar', fresh), ...(gone.length ? [group('Volver a poner lo que quitaste', gone.map(b => new Option(b.o ? `Contacto · ${b.o.label}` : b.title, `back ${b.id}`)))] : []));
    }
    addSel.addEventListener('change', () => {
      const [what, key] = addSel.value.split(' ');
      addSel.value = '';
      const pick = id => { if (kindSel.value && kindSel.value !== device(id).kind) kindSel.value = ''; placeTool.refresh(); placeTool.select(id); };
      if (what === 'back') {
        change(s => { delete s.dev[key]; const T = KINDS[BY_ID.get(key).type]; if (T.kind === 'cam') showSide(s, !T.out, key); });
        pick(key);
      } else if (what === 'new') {
        const T = KINDS[key];
        placeTool.add({ label: T.name, ...mountOf(T), allow: canTake(T) }, s => {
          if (!s) return;
          let n = T.from;
          while (M.dev[`${key}_${n}`]) n++;
          const id = `${key}_${n}`;
          if (n > 99) return;
          change(q => { q.dev[id] = { x: s.x, z: s.z, face: s.face }; if (T.kind === 'cam') showSide(q, !T.out, id); });
          filter.value = '';
          plan.refresh();
          pick(id);
        });
      }
    });

    // The editing part of the panel: the button, where it is saved, the live line and the warnings
    let menu = '';
    function paintEdit(t = tally()) {
      const on = placeTool.isOpen('seg'), b1 = M.blind.reduce((s, b) => s + b.len, 0), ext = useExt() && M.ext.length > 0;
      hud.classList.toggle('editing', on);
      $('segPlace').setAttribute('aria-pressed', on);
      $('segPlace').textContent = on ? '✔ Terminar de editar' : '✋ Editar ubicaciones';
      $('segEdit').hidden = !on;
      const key = JSON.stringify([M.dev, M.cams.length]);
      if (key !== menu) { menu = key; listAdds(); }
      $('segSaved').textContent = !M.edits && M.mode === 'ext' ? 'Es la propuesta original. Lo que cambies se guarda solo, en este navegador.'
        : `${canSave ? '💾 Guardado en este navegador' : '⚠️ Este navegador no deja guardar'}: ${[M.edits && `${M.edits} ${M.edits > 1 ? 'equipos cambiados' : 'equipo cambiado'}`, M.mode !== 'ext' && `cámaras «${MODES[M.mode].toLowerCase()}»`].filter(Boolean).join(' y ')}. ${canSave ? 'También viaja' : 'Solo viaja'} en «Compartir vista» y en «Exportar».`;
      $('segNow').textContent = [`${camsTxt(t.n)}`, ext ? `franja ${n0(M.cover.det)} %` : 'franja sin cámaras', ext && M.blind.length ? `${M.blind.length} ${M.blind.length > 1 ? 'tramos ciegos' : 'tramo ciego'} (${n1(b1)} m)` : '',
        `${EXT.filter((o, k) => M.seenBy(k).length).length} de ${EXT.length} aberturas a la vista`, t.n ? `grabador de ${t.ch} canales` : '', M.panel ? `batería ${M.ah} Ah, ~${n0(M.hours)} h` : 'sin central'].filter(Boolean).join(' · ');
      $('segWarn').hidden = !warn.length;
      $('segWarnTitle').textContent = `⚠️ Para revisar por tus cambios (${warn.length})`;
      $('segWarnList').replaceChildren(...warn.map(w => Object.assign(document.createElement('li'), { textContent: w.txt })));
      if (on) controlsFor(picked && device(picked));
    }

    $('segCamMode').addEventListener('change', e => change(s => { s.mode = e.target.value; }));
    if (AUTOMATED) for (const e of [$('segPlace').parentElement, $('segSaved')]) e.style.display = 'none';   // captures and the tour: nothing is edited or saved there
    shown = JSON.stringify(M.dev);
    drawBodies();
    drawFields();
    sync();

    // ---- For the other modules ----
    const r1 = v => Math.round(v * 10) / 10;
    plan.open = id => {
      plan.setActive(true);
      const e = id && plan.entries.find(x => x.pt.id === id && x.group.visible);
      if (e) showInspector(e.group, e.group.userData.info, true);
      else hud.querySelector('details.eh-summary').open = true;
    };
    // Window.__casaSummary (33e-fan.js): the numbers of the current camera choice (the checks run the default one)
    plan.summary = () => {
      const t = tally(), ext = useExt();
      return { segCamaras: t.n, segSensores: cnt('contacto') + cnt('pir') + cnt('vidrio'), segHumoCO: cnt('fuego'),
        segZonas: M.zones.length, segCoberturaPerimetro: ext ? r1(M.cover.det) : 0, segIdentificacionPerimetro: ext ? r1(M.cover.id) : 0, segPerimetroM: r1(ringM),
        segPuntosCiegos: ext ? M.blind.length : null, segPuntosCiegosM: r1(ext ? M.blind.reduce((s, b) => s + b.len, 0) : ringM),
        segAberturasSinCamara: EXT.filter((o, k) => !M.seenBy(k).length).length, segPuertosPoe: t.rack.poePorts, segPoeW: r1(t.poeW),
        segGrabacionTB: r1(t.tb), segAutonomiaH: r1(M.hours), segChoques: window.__casaSegClashes().length };
    };
    // The "Recomendaciones" panel (33g-recs.js) and the electrical plan (33-elec.js): cams, poeW and alarmW for the
    // current choice, with their assumptions in poeSrc / alarmSrc; warn: what the edits by hand left to review
    plan.facts = () => {
      const t = tally(), ext = useExt() && M.ext.length > 0, inn = useIn() && M.inn.length > 0;
      return {
        mode: M.mode, ext, int: inn, cams: t.n, extCams: ext ? M.ext.length : 0, inCams: inn ? M.inn.length : 0,
        poeW: r1(t.poeW), poeCamW: CAM.poeW, poeSrc: POE_SRC, alarmW: r1(12 * M.mA / 1000), alarmSrc: alarmSrc(), alarmRoom: M.panel ? roomName(M.panel.room) : '',
        openings: EXT.map((o, k) => ({ label: o.label, door: o.door, cams: M.seenBy(k), id: `mg_${o.idx}` })),
        cover: M.cover, ringM, blind: M.blind.map(({ len, side, near }) => ({ len, side, near })), poe: t.poe, rack: t.rack, storageTB: t.tb, channels: t.ch, backup: { hours: M.hours, mA: M.mA, ah: M.ah, tcc, ups },
        privacy: ext ? beyondCams().map(c => ({ code: c.code, id: c.id, from: c.beyond, where: whereTo(c) })) : [], privacyTxt: ext && beyondCams().length ? beyondTxt() : '',
        inRooms: inn ? M.inRooms.map(({ name, pct }) => ({ name, pct })) : [], inIds: M.inn.map(c => c.id), inPriv: inPriv().map(c => c.code), warn: warn.map(w => w.txt),
      };
    };
    return plan;
  })();
  dispatchEvent(new CustomEvent('casa:seg-change'));   // Recomendaciones (33g) and the plans built before this one, with the saved choice
