  // ---- plan view: the approved drawing as the floor ---------------------------
  // ponytail: one texture for the whole sheet (4096 px ~110 px/m on high, CASA_QUALITY.texSize). Tile it if close-ups look soft.
  {
    const ppm = Math.min(CASA_QUALITY.texSize, maxTex) / SH;
    const [c, g] = sheet(SW * ppm, SH * ppm);
    g.fillStyle = '#f6f4ee';
    g.fillRect(0, 0, c.width, c.height);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#3a3f45';
    for (const [w, p] of D.strokes) {
      g.lineWidth = Math.max(w * ppm, 1.2);
      g.beginPath();
      g.moveTo(p[0] * ppm, p[1] * ppm);
      for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] * ppm, p[i + 1] * ppm);
      g.stroke();
    }
    g.fillStyle = '#1b1b1b';
    for (const [s, x, y, a, h] of D.texts) {
      g.save();
      g.translate(x * ppm, y * ppm);
      g.rotate(a);
      g.font = `${h * ppm}px Arial, Helvetica, sans-serif`;
      g.fillText(s, 0, 0);
      g.restore();
    }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: texture(c), roughness: 1 }));
    floor.position.set(SW / 2, 0, SH / 2);
    floor.receiveShadow = true;
    planView.add(noPick(floor));
  }

  // ---- building ----------------------------------------------------------------
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const M = new THREE.Matrix4();
  // block: one textured box [x, z, w, d, y0, y1]; UVs in metres / tile so textures keep their real size
  function block(parent, material, [x, z, w, d, y0, y1], tileSize = 1.2, info = null) {
    const h = y1 - y0, geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
    const face = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];           // +x -x +y -y +z -z
    for (let f = 0; f < 6; f++) for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * face[f][0] / tileSize, uv.getY(i) * face[f][1] / tileSize);
    if (Array.isArray(material)) {           // one draw per material, not per face: faces sharing one go in one group
      const idx = geo.index.array, order = [], groups = [];
      for (const [k, mat] of material.entries()) {
        if (material.indexOf(mat) !== k) continue;
        const start = order.length;
        for (const g of geo.groups) if (material[g.materialIndex] === mat) order.push(...idx.subarray(g.start, g.start + g.count));
        groups.push([start, order.length - start, k]);
      }
      geo.setIndex(order);
      geo.clearGroups();
      for (const [s, c, k] of groups) geo.addGroup(s, c, k);
    }
    const m = new THREE.Mesh(geo, material);
    m.position.set(x + w / 2, (y0 + y1) / 2, z + d / 2);
    m.castShadow = m.receiveShadow = true;
    if (info) m.userData.info = info;
    parent.add(m);
    return m;
  }
  // boxes: many plain boxes [x, z, w, d, y0, y1, colour?] in one draw call
  function boxes(parent, material, list, shadows = true) {
    const m = new THREE.InstancedMesh(unitBox, material, list.length);
    list.forEach(([x, z, w, d, y0, y1, colour], i) => {
      M.makeScale(w, y1 - y0, d).setPosition(x + w / 2, (y0 + y1) / 2, z + d / 2);
      m.setMatrixAt(i, M);
      if (colour !== undefined) m.setColorAt(i, new THREE.Color(colour));
    });
    m.castShadow = m.receiveShadow = shadows;
    m.frustumCulled = false;            // instances are spread far from the mesh origin
    parent.add(m);
    return m;
  }
  // Upholstery: a box with rounded edges (r) whose faces belly out by `puff`; soft() takes the same arguments as block()
  function softGeo(w, h, d, r = 0.03, puff = 0.012, N = 10) {        // N: steps per side, 6 for small pieces, more for one to rumple()
    const flat = Math.max(2, N / 2 - 4);
    const size = [w, h, d], geo = new THREE.BoxGeometry(w, h, d, N, N, N), P = geo.attributes.position, Q = geo.attributes.normal;
    r = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)].map((v, k) => {               // `flat` steps from the middle, the rest go to the rounded edges
        const s = Math.sign(v) || 1, t = Math.min(1, Math.abs(v) / size[k] * 2) * N / 2, half = size[k] / 2;
        return s * (t > flat ? half - r + r * (t - flat) / (N / 2 - flat) : t / flat * (half - r));
      });
      const q = p.map((v, k) => Math.max(r - size[k] / 2, Math.min(size[k] / 2 - r, v))), u = p.map((v, k) => 2 * v / size[k]);
      const n = new THREE.Vector3(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize(), axis = [0, 1, 2].reduce((m, k) => Math.abs(u[k]) > Math.abs(u[m]) ? k : m);
      const belly = [0, 1, 2].reduce((v, k) => k === axis ? v : v * (1 - u[k] * u[k]), puff);
      P.setXYZ(i, ...q.map((v, k) => v + n.getComponent(k) * r + (k === axis ? Math.sign(u[k]) * belly : 0)));
      for (let k = 0; k < 3; k++) if (k !== axis && belly) n.setComponent(k, n.getComponent(k) + 4 * u[k] * puff / size[k] * Math.max(0, 1 - Math.abs(n.getComponent(k))));
      Q.setXYZ(i, ...n.normalize().toArray());
    }
    return geo;
  }
  function soft(parent, material, box, tileSize = 0.9, r = 0.035, puff = 0.012) {
    const m = block(parent, material, box, tileSize), [, , w, d, y0, y1] = box, h = y1 - y0, geo = softGeo(w, h, d, r, puff), uv = geo.attributes.uv, per = uv.count / 6;
    [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([a, b], f) => { for (let i = f * per; i < (f + 1) * per; i++) uv.setXY(i, uv.getX(i) * a / tileSize, uv.getY(i) * b / tileSize); });
    m.geometry.dispose();
    m.geometry = geo;
    return m;
  }
  // card: a unit quad wound both ways with one fixed normal, so foliage is lit the same from either side
  function card(normal, y0) {
    const g = new THREE.BufferGeometry(), attr = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', attr([-0.5, y0, 0, 0.5, y0, 0, -0.5, y0 + 1, 0, 0.5, y0 + 1, 0], 3));
    g.setAttribute('normal', attr([...normal, ...normal, ...normal, ...normal], 3));
    g.setAttribute('uv', attr([0, 0, 1, 0, 0, 1, 1, 1], 2));
    g.setIndex([0, 1, 2, 2, 1, 3, 0, 2, 1, 2, 3, 1]);
    return g;
  }
  // footprint [x, z, w, d] of a piece spanning s0..s1 along an opening's wall, `depth` thick, centred in the wall
  function along([x, z, w, d], s0, s1, depth) {
    return w > d ? [x + s0, z + (d - depth) / 2, s1 - s0, depth] : [x + (w - depth) / 2, z + s0, depth, s1 - s0];
  }

  const panes = [], frames = [], doors = [], ledges = [];
  const wallRecords = [], wallBatch = [], openingMeshes = [];      // wallBatch: the solid walls as drawn (34-startup.js)
  const PARKED = 4;                                // layer of the batched originals (34): nothing draws it. Not 1 or 2, which three gives to the eyes in VR
  // Doors that move (29b-doors.js). DOOR_LEAVES: hinged leaves {idx into D.openings, pivot, hinge, body, alongX, cx, cz};
  // SLIDING_DOORS: idx of the sliding door-windows, whose two leaves 29b builds; OPENING_PICK: idx -> the opening's pick box.
  const DOOR_LEAVES = [], SLIDING_DOORS = [], OPENING_PICK = {};
  const wallXrayMat = new THREE.MeshStandardMaterial({ color: 0xbac4cc, transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.65, side: THREE.DoubleSide });
  const trackWall = m => { m.userData.isWall = true; wallRecords.push({ mesh: m, mat: m.material }); return m; };
  const trackOpening = m => { m.userData.isWall = true; openingMeshes.push(m); return m; };
  const FR = 0.05, FD = 0.09;           // window frame section / depth
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });   // never drawn; pickHits (29) ray-tests it directly
  const num = v => v.toFixed(2).replace('.', ',');

  // ---- Complete Structural Walls (merges CAD hatch fragments, text-island patches, lintels & sills into full walls) ----
  {
    const wallPieces = [], openSpanLintels = [];
    for (const [x, z, w, d] of D.walls) {
      if (x > 16.2 && x < 16.9 && z > 31.6 && z < 32.4 && w < 0.45 && d < 0.45) continue;  // central front carport column removed (steel-frame clear span)
      if (x > 16.2 && x < 16.9 && z > 25.9 && z < 26.4 && w < 0.45 && d < 0.45) continue;  // central dividing column absorbed into full-width carport/quincho wall
      const isCarportCol = z > 25.9 && w < 0.45 && d < 0.45;
      if (isCarportCol) {
        const len = Math.max(w, d), thk = Math.min(w, d);
        trackWall(block(world, capped, [x, z, w, d, 0, 2.56], 1.2, {
          name: 'Columna de Cochera', cat: 'Estructura · Cochera', w: len, h: 2.56, d: thk, y0: 0, y1: 2.56,
          notes: ['Columna perimetral revestida en piedra serrana (bajo losa +2,56 m)']
        }));
        continue;
      }
      wallPieces.push({ x, z, w, d, y0: 0, y1: H, mat: capped, kind: 'wall' });
    }
    // Complete full-width dividing wall between Cochera (south) and Quincho (north), flush under low roof (+2.56 m)
    wallPieces.push({ x: 13.554, z: 26.087, w: 6.152, d: 0.165, y0: 0, y1: 2.56, mat: capped, kind: 'wall', special: 'cochera_quincho' });

    // Collect real opening lintels & sills into the same complete-wall grouping (opening glass/door stays pickable separately)
    for (const o of D.openings) {
      const [x, z, w, d, sill, head, glazed, type] = o, len = Math.max(w, d), thick = Math.min(w, d);
      if (type) {
        wallPieces.push({ x, z, w, d, y0: 0, y1: H, kind: 'span', opType: type, opW: D.types[type].w });
        if (H - head > 0.01) wallPieces.push({ x, z, w, d, y0: head, y1: H, mat: capped, kind: 'lintel', opType: type });
        if (glazed && sill > 0.01) wallPieces.push({ x, z, w, d, y0: 0, y1: sill, mat: wallMat, kind: 'sill', opType: type });
      } else if (H - head > 0.01) {
        openSpanLintels.push([x, z, w, d, head, H]);
      }
      if (glazed) {
        if (sill < 0.01 && /corrediza/i.test(D.types[type].name)) SLIDING_DOORS.push(D.openings.indexOf(o));   // two leaves of its own
        else panes.push([...along(o, 0, len, 0.02), sill, head]);
        frames.push([...along(o, 0, FR, FD), sill, head], [...along(o, len - FR, len, FD), sill, head],
                    [...along(o, 0, len, FD), head - FR, head], [...along(o, 0, len, FD), sill, sill + FR]);
        if (/corrediza/i.test(D.types[type].name)) frames.push([...along(o, len / 2 - FR / 2, len / 2 + FR / 2, FD), sill, head]);
        if (sill > 0.01) ledges.push([...along(o, -0.03, len + 0.03, thick + 0.08), sill - 0.04, sill, 0xd9d4c8]);
      } else if (type) {
        const metal = /met/i.test(D.types[type].name);
        // Leaf + handles, built closed and centred on the opening (`body`). 29b-doors.js hangs the body from `hinge` on
        // the jamb and wall face the plan's swing arc gives, and turns the hinge. `pivot` is the handle 32-hvac.js and
        // 35-tour.js hold: its matrix is frozen, so the rotation.y hvac still writes no longer shows (the open/closed
        // state does come from its panel, through 29b) and the tour's pivot.visible keeps working.
        const pivot = new THREE.Group(), hinge = new THREE.Group(), body = new THREE.Group();
        pivot.matrixAutoUpdate = false;
        realView.add(pivot.add(hinge.add(body)));
        const leaf = along(o, 0.025, len - 0.025, 0.045);
        trackOpening(noPick(block(body, metal ? doorMetalMat : doorWoodMat, [...leaf, 0, head - 0.02], 1.1)));
        // Architectural matte-black lever handles + rosettes on both sides
        const hSpan = along(o, len - 0.14, len - 0.09, 0.065);
        trackOpening(noPick(block(body, handleMat, [...hSpan, 0.99, 1.04], 0.2)));
        const lever = along(o, len - 0.21, len - 0.09, 0.135);
        trackOpening(noPick(block(body, handleMat, [...lever, 1.006, 1.024], 0.2)));
        const cx = x + w / 2, cz = z + d / 2;
        for (const c of body.children) { c.position.x -= cx; c.position.z -= cz; }
        hinge.position.set(cx, 0, cz);              // closed and in place until 29b hangs it
        DOOR_LEAVES.push({ idx: D.openings.indexOf(o), pivot, hinge, body, alongX: w > d, cx, cz });
        frames.push([...along(o, 0, 0.032, thick + 0.026), 0, head], [...along(o, len - 0.032, len, thick + 0.026), 0, head],
                    [...along(o, 0, len, thick + 0.026), head - 0.032, head]);
      }
      if (type) {
        const t = D.types[type], hOp = head - sill;
        const pm = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.14), hOp, Math.max(d, 0.14)), pickMat);
        pm.position.set(x + w / 2, (sill + head) / 2, z + d / 2);
        tagInfo(pm, {
          name: `${type} · ${t.name}`,
          cat: glazed ? 'Abertura · Carpintería Aluminio' : 'Abertura · Puerta',
          w: t.w, h: t.h, d: thick, y0: sill, y1: head,
          notes: [
            `Planilla oficial: ${num(t.w)} × ${num(t.h)} m (sup. ${num(t.w * t.h)} m²)`,
            sill > 0.01 ? `Antepecho: +${num(sill)} m · Dintel: +${num(head)} m` : `Nivel piso 0,00 m · Dintel: +${num(head)} m`,
            `Cantidad en proyecto: ${t.qty} u.`
          ]
        });
        world.add(pm);
        OPENING_PICK[D.openings.indexOf(o)] = pm;
      }
    }
    for (const [x, z, w, d, head, top] of openSpanLintels) {
      trackWall(block(world, capped, [x, z, w, d, head, top], 1.2, {
        name: 'Viga / Dintel de Paso Libre', cat: 'Estructura · Planta Baja',
        w: Math.max(w, d), h: top - head, d: Math.min(w, d), y0: head, y1: top,
        notes: [`Paso libre sin puerta · Dintel desde +${num(head)} m hasta +${num(top)} m`]
      }));
    }

    // 1) Seed H/V wall axes from main wall & opening segments (len >= 0.30, thick <= 0.35)
    const axes = [];
    for (const ori of ['H', 'V']) {
      const seeds = wallPieces
        .filter(p => (p.kind === 'wall' || p.kind === 'span') && (ori === 'H' ? (p.d <= 0.35 && p.w >= 0.30) : (p.w <= 0.35 && p.d >= 0.30)))
        .map(p => ({ p, tc: ori === 'H' ? p.z + p.d / 2 : p.x + p.w / 2, t0: ori === 'H' ? p.z : p.x, t1: ori === 'H' ? p.z + p.d : p.x + p.w }))
        .sort((a, b) => a.tc - b.tc);
      const clusters = [];
      for (const s of seeds) {
        const last = clusters[clusters.length - 1];
        if (last && s.tc - last.tcRef <= 0.08) {
          last.items.push(s);
          last.t0 = Math.min(last.t0, s.t0);
          last.t1 = Math.max(last.t1, s.t1);
          last.tc = (last.t0 + last.t1) / 2;
        } else {
          clusters.push({ ori, tcRef: s.tc, tc: s.tc, t0: s.t0, t1: s.t1, items: [s], pieces: [] });
        }
      }
      axes.push(...clusters);
    }

    // 2) Assign every wall piece, lintel, sill and opening span to its best matching axis
    const unassigned = [];
    for (const p of wallPieces) {
      const cands = [];
      for (const ax of axes) {
        const pt0 = ax.ori === 'H' ? p.z : p.x;
        const pt1 = ax.ori === 'H' ? p.z + p.d : p.x + p.w;
        const pThk = pt1 - pt0, pLen = ax.ori === 'H' ? p.w : p.d;
        if (pThk <= 0.35 && pt0 >= ax.t0 - 0.035 && pt1 <= ax.t1 + 0.035) {
          const axThk = ax.t1 - ax.t0;
          const thkDiff = Math.abs(pThk - axThk);
          const ctrDiff = Math.abs((pt0 + pt1) / 2 - ax.tc);
          const orientBonus = pLen >= pThk ? 0 : 0.25;
          cands.push({ ax, score: orientBonus + thkDiff * 2.0 + ctrDiff });
        }
      }
      if (cands.length) {
        cands.sort((a, b) => a.score - b.score);
        cands[0].ax.pieces.push(p);
      } else {
        unassigned.push(p);
      }
    }

    // Descriptive architectural metadata per complete wall (matched by orientation & center)
    const WALL_META = [
      { ori: 'H', cx: 16.50, cz:  5.63, name: 'Muro Norte Baño Principal',               extra: ['Cara interior Baño Principal: 2,37 m libre'] },
      { ori: 'H', cx: 13.78, cz:  6.02, name: 'Muro Norte Vestidor',                     extra: ['Cara interior Vestidor: 2,74 m libre (Placard Norte 2,74 m)'] },
      { ori: 'H', cx: 15.05, cz:  8.39, name: 'Muro Divisorio Dormitorio / Vestidor-Baño', extra: ['Tramo Dormitorio Principal: 4,63 m libre', 'Cara Norte: Vestidor (2,74 m) + Baño Principal (2,37 m)'] },
      { ori: 'H', cx: 14.74, cz: 12.51, name: 'Muro Divisorio Dormitorio / Oficina 1',   extra: ['Cara Norte (Dormitorio Principal): 4,63 m libre', 'Cara Sur (Oficina 1): 3,04 m libre'] },
      { ori: 'H', cx: 15.08, cz: 15.66, name: 'Muro Divisorio Oficina 1 / Oficina Walter', extra: ['Cara interior libre: 3,04 m (ambas oficinas)'] },
      { ori: 'H', cx: 10.37, cz: 17.75, name: 'Muro Norte Lavadero (Frente Deck)',       extra: ['Cara interior Lavadero: 3,80 m libre'] },
      { ori: 'H', cx: 15.08, cz: 18.86, name: 'Muro Divisorio Oficina Walter / Baño Servicio', extra: ['Cara Norte (Oficina Walter): 3,04 m libre · Cara Sur (Baño Servicio): 2,60 m libre'] },
      { ori: 'H', cx: 10.37, cz: 20.38, name: 'Muro Divisorio Lavadero / Cocina',        extra: ['Cara interior libre: 3,80 m (mesada cocina / lavadero)'] },
      { ori: 'H', cx: 15.47, cz: 20.43, name: 'Muro Norte Quincho / Baño Servicio',      extra: ['Cara Sur (Quincho mesada + asador): 4,00 m libre · Cara Norte (Baño Servicio): 2,60 m'] },
      { ori: 'H', cx:  8.79, cz: 22.25, name: 'Mocheta Divisoria Cocina / Comedor',      extra: ['Saliente interior: 0,79 m (enmarca sector cocina)'] },
      { ori: 'H', cx: 16.63, cz: 26.17, name: 'Pared Divisoria Cochera / Quincho (Completa)', cat: 'Estructura · Cochera / Quincho',
        extra: ['Muro completo de lado a lado entre vivienda y columna Este de cochera', 'Cara Sur (cochera): panel varillado de madera + 3 apliques bidireccionales + LED superior', 'Cara Norte (quincho): 2 apliques bidireccionales + bañador LED superior + piedra en extremo Este'] },
      { ori: 'H', cx: 10.85, cz: 28.93, name: 'Fachada Sur Estar y Acceso Principal',    extra: ['Cara interior Estar: 4,91 m libre'] },
      { ori: 'V', cx:  8.40, cz: 19.07, name: 'Fachada Oeste Lavadero',                  extra: ['Cara interior Lavadero: 2,48 m libre · Exterior revestido en piedra'] },
      { ori: 'V', cx:  8.40, cz: 21.32, name: 'Fachada Oeste Cocina',                    extra: ['Cara interior Cocina: 1,73 m libre'] },
      { ori: 'V', cx:  8.40, cz: 25.59, name: 'Fachada Oeste Comedor / Estar',           extra: ['Cara interior Comedor (4,00 m) + Estar (2,54 m) = 6,54 m libre'] },
      { ori: 'V', cx: 12.13, cz: 29.51, name: 'Muro Ala Acceso Principal (Piedra)',      extra: ['Muro exterior de acceso revestido en piedra serrana (1,00 m)'] },
      { ori: 'V', cx: 12.34, cz:  7.22, name: 'Fachada Oeste Vestidor',                  extra: ['Cara interior Vestidor: 2,20 m libre (incluye ventana V5)'] },
      { ori: 'V', cx: 12.34, cz: 13.05, name: 'Fachada Oeste Dormitorio / Pasillo',      extra: ['Tramo Dormitorio Principal: 3,97 m libre · Tramo Pasillo: 5,10 m (incluye salida PV2 al deck)'] },
      { ori: 'V', cx: 12.35, cz: 19.07, name: 'Muro Divisorio Lavadero / Pasillo',       extra: ['Cara interior Lavadero / Pasillo: 2,48 m libre'] },
      { ori: 'V', cx: 12.35, cz: 20.86, name: 'Mocheta Cocina / Pasillo',                extra: ['Tramo divisor entre cocina y arranque del pasillo (0,82 m)'] },
      { ori: 'V', cx: 13.48, cz: 14.08, name: 'Muro Pasillo / Oficina 1',                extra: ['Cara interior Oficina 1: 3,02 m libre (incluye puerta P3)'] },
      { ori: 'V', cx: 13.48, cz: 17.26, name: 'Muro Pasillo / Oficina Walter',           extra: ['Cara interior Oficina Walter: 3,07 m libre (incluye puerta P3)'] },
      { ori: 'V', cx: 13.48, cz: 19.64, name: 'Muro Pasillo / Baño Servicio',            extra: ['Cara interior Baño Servicio: 1,42 m libre (incluye puerta P2)'] },
      { ori: 'V', cx: 13.47, cz: 24.78, name: 'Muro Comedor-Estar / Quincho-Cochera',    extra: ['Tramo Quincho: 5,58 m · Tramo Cochera: 2,80 m'] },
      { ori: 'V', cx: 15.23, cz:  7.01, name: 'Muro Divisorio Vestidor / Baño Principal', extra: ['Cara Oeste (Vestidor): 2,20 m · Cara Este (Baño Principal): 2,60 m'] },
      { ori: 'V', cx: 15.33, cz: 20.88, name: 'Tabique Lateral Asador (Quincho)',        extra: ['Separa mesada de bacha (1,75 m) del sector asador'] },
      { ori: 'V', cx: 16.23, cz: 19.64, name: 'Fachada Este Baño Servicio',              extra: ['Cara interior Baño Servicio: 1,42 m libre'] },
      { ori: 'V', cx: 16.67, cz: 14.09, name: 'Fachada Este Oficina 1',                  extra: ['Cara interior Oficina 1: 3,02 m libre (incluye ventana V4)'] },
      { ori: 'V', cx: 16.67, cz: 17.26, name: 'Fachada Este Oficina Walter',             extra: ['Cara interior Oficina Walter: 3,07 m libre (incluye ventana V4)'] },
      { ori: 'V', cx: 17.12, cz: 10.52, name: 'Fachada Este Dormitorio Principal',       extra: ['Cara interior Dormitorio Principal: 3,97 m libre (incluye ventana V4)'] },
      { ori: 'V', cx: 17.63, cz: 20.82, name: 'Muro Lateral Este Asador (Quincho)',      extra: ['Muro exterior Este del asador revestido en piedra'] },
      { ori: 'V', cx: 17.77, cz:  6.92, name: 'Fachada Este Baño Principal',             extra: ['Cara interior Baño Principal: 2,60 m libre'] },
    ];
    const matchWallMeta = (ori, cx, cz) => {
      let best = null, bestD = 0.85;
      for (const m of WALL_META) {
        if (m.ori !== ori) continue;
        const dd = Math.hypot(cx - m.cx, cz - m.cz);
        if (dd < bestD) { bestD = dd; best = m; }
      }
      return best;
    };

    // 3) Merge collinear runs along each axis (bridge <= 0.06 m; special Vestidor/Baño North step bridge <= 0.20 m)
    for (const ax of axes) {
      if (!ax.pieces.length) continue;
      const items = ax.pieces
        .map(p => ({ p, s0: ax.ori === 'H' ? p.x : p.z, s1: ax.ori === 'H' ? p.x + p.w : p.z + p.d }))
        .sort((a, b) => a.s0 - b.s0);
      const isVestBanoStep = ax.ori === 'V' && Math.abs(ax.tc - 15.235) < 0.12;
      const bridge = isVestBanoStep ? 0.20 : 0.06;
      const runs = [];
      for (const it of items) {
        const last = runs[runs.length - 1];
        if (last && it.s0 <= last.s1 + bridge) {
          last.s1 = Math.max(last.s1, it.s1);
          last.items.push(it.p);
        } else {
          runs.push({ s0: it.s0, s1: it.s1, items: [it.p] });
        }
      }
      for (const run of runs) {
        const drawables = run.items.filter(p => p.kind !== 'span');
        if (!drawables.length) continue;
        const wg = new THREE.Group();
        let wh = 0, wSum = 0, thkSum = 0;
        const ops = [];
        for (const p of run.items) {
          if (p.kind === 'span') {
            ops.push(`${p.opType} (${num(p.opW)} m)`);
            continue;
          }
          const pLen = ax.ori === 'H' ? p.w : p.d;
          const pThk = ax.ori === 'H' ? p.d : p.w;
          if (p.kind === 'wall' && pLen >= 0.15) { wSum += pLen; thkSum += pThk * pLen; }
          wh = Math.max(wh, p.y1);
          trackWall(block(wg, p.mat, [p.x, p.z, p.w, p.d, p.y0, p.y1], 1.2));
        }
        const thk = wSum > 0 ? thkSum / wSum : (ax.t1 - ax.t0);
        const len = run.s1 - run.s0;
        const cx = ax.ori === 'H' ? (run.s0 + run.s1) / 2 : ax.tc;
        const cz = ax.ori === 'H' ? ax.tc : (run.s0 + run.s1) / 2;
        const meta = matchWallMeta(ax.ori, cx, cz);
        const notes = [];
        if (meta && meta.extra) notes.push(...meta.extra);
        notes.push(`Muro completo: ${num(len)} m · Espesor: ${(thk * 100).toFixed(0)} cm · Altura libre: ${num(wh)} m`);
        if (ops.length) notes.push(`Aberturas integradas: ${ops.join(' · ')}`);
        else if (!meta || !meta.extra) notes.push('Terminación exterior revoque color hueso');
        tagInfo(wg, {
          name: (meta && meta.name) || (len < 0.45 ? 'Pilar / Mocheta' : 'Muro Steel Frame'),
          cat: (meta && meta.cat) || 'Estructura · Pared Completa',
          w: len, h: wh, d: thk, y0: 0, y1: wh,
          notes
        });
        world.add(wg);
      }
    }
    for (const p of unassigned) {
      if (p.kind === 'span') continue;
      const len = Math.max(p.w, p.d), thk = Math.min(p.w, p.d);
      trackWall(block(world, p.mat, [p.x, p.z, p.w, p.d, p.y0, p.y1], 1.2, {
        name: len < 0.45 ? 'Pilar / Mocheta' : 'Muro Steel Frame',
        cat: 'Estructura · Planta Baja', w: len, h: p.y1 - p.y0, d: thk, y0: p.y0, y1: p.y1,
        notes: [`Espesor de muro: ${(thk * 100).toFixed(0)} cm · Altura: ${num(p.y1 - p.y0)} m`]
      }));
    }
  }
  trackOpening(noPick(boxes(world, glassMat, panes, false)));
  trackOpening(noPick(boxes(realView, frameMat, frames)));
  trackOpening(noPick(boxes(realView, plainMat, doors.concat(ledges))));
  const coping = [];
  // Invisible shadow-only roof occluder: keeps real sun shadows & interior light behavior IDENTICAL even when "Techo" is unchecked!
  const shadowRoofMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, z, w, d, y0, y1] of D.roof) {
    const main = y1 > 3;                 // enclosed house: parapet in the wall finish; quincho/carport: concrete slab edge
    const side = main ? wallMat : concMat;
    block(roofView, [side, side, roofMat, ceilMat, side, side], [x, z, w, d, y0, y1], 1, {
      name: main ? 'Cubierta Principal (Chapa Negra)' : 'Cubierta Quincho / Cochera',
      cat: 'Techos', w, h: y1 - y0, d, y0, y1,
      notes: [`Cielorraso a +${num(y0)} m · Borde superior +${num(y1)} m`, `Área de paño: ${num(w * d)} m²`,
        'Composición (dato del propietario): vigas reticuladas según ingeniería · barrera de vapor y viento · OSB · lana de vidrio con aluminio · perfil omega · chapa negra · placas de yeso',
        'A confirmar con el constructor: dónde van la lana y el perfil omega, y hacia qué lado mira el aluminio']
    });
    const sr = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, d), shadowRoofMat);
    sr.position.set(x + w / 2, (y0 + y1) / 2, z + d / 2);
    sr.castShadow = true;
    sr.receiveShadow = false;
    sr.renderOrder = -1;
    shadowRoof.add(noPick(sr));
    coping.push([x - 0.03, z - 0.03, w + 0.06, d + 0.06, y1 - 0.08, y1 - 0.02, 0x101112]);
    // Structural floor slab is visual only (noPick); per-room interior floor footprints below handle room selection & exact dimensions
    // The roof outline leaves hairline gaps between pieces (z 26.09 / 26.10, x 13.471 / 13.472) that show as a light line
    // on the floor: the slab grows up to the next piece starting < 2 cm away (ponytail: matches on one axis only; fine
    // for this plan, check the other axis too if pieces ever stop lining up)
    const gap = (end, starts) => Math.max(0, ...starts.map(s => s - end).filter(g => g > 0 && g < 0.02));
    const gx = gap(x + w, D.roof.map(r => r[0])), gz = gap(z + d, D.roof.map(r => r[1]));
    const slab = noPick(block(realView, [concMat, concMat, floorMat, concMat, concMat, concMat], [x, z, w + gx, d + gz, -0.18, 0], 0.6));
    // Top face in plan-anchored UVs (0.6 m per unit): one straight-stack tile grid runs unbroken across every slab
    const pos = slab.geometry.attributes.position, uv = slab.geometry.attributes.uv;
    for (let i = 8; i < 12; i++) uv.setXY(i, (slab.position.x + pos.getX(i) - X0) / 0.6, (Z0 - slab.position.z - pos.getZ(i)) / 0.6);
  }
  shadowRoof.visible = false;
  noPick(boxes(roofView, plainMat, coping));     // metal flashing: sits inside the roof block, only its 3 cm rim shows

