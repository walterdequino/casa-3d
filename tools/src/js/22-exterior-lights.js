    rng('luces-exteriores');
    // ---- 5. Driveway 360° Louvered Bollards along access ramp (zone: rampa) ----
    for (const bx of [DRIVE.x0 - 0.28, DRIVE.x1 + 0.28]) {
      const zEnd = DRIVE.kerb(Math.min(Math.max(bx, DRIVE.x0), DRIVE.x1)) - 0.9;
      for (let i = 0; i < 4; i++) {
        const bz = DRIVE.z0 + 1.5 + (zEnd - DRIVE.z0 - 1.5) * i / 3;
        addBollard(bx, bz, 'rampa', 'Bolardo LED 360° Rampa Vehicular', { watts: 5, poolRadius: 2.35 });
      }
    }

    // Subtle LED cut-line along the stucco-to-stone basamento joint (y = -0.185) around visible sloped facades (zone: fachada)
    cutLed(12.25, 5.93, 15.15, 5.93, -0.185, 0, -1, 0.48, 'fachada', 1.5);
    cutLed(15.15, 5.54, 17.86, 5.54, -0.185, 0, -1, 0.48, 'fachada', 1.5);
    cutLed(12.25, 5.93, 12.25, 13.60, -0.185, -1, 0, 0.48, 'fachada', 1.5);
    cutLed(8.31, 20.46, 8.31, 26.80, -0.185, -1, 0, 0.42, 'fachada', 1.5);
    cutLed(17.86, 5.54, 17.86, 8.47, -0.185, 1, 0, 0.48, 'fachada', 1.5);
    cutLed(17.21, 8.47, 17.21, 12.57, -0.185, 1, 0, 0.48, 'fachada', 1.5);
    cutLed(16.76, 12.57, 16.76, 18.92, -0.185, 1, 0, 0.48, 'fachada', 1.5);
    cutLed(16.31, 18.92, 16.31, 20.34, -0.185, 1, 0, 0.46, 'fachada', 1.5);
    cutLed(17.71, 20.34, 17.71, 26.10, -0.185, 1, 0, 0.44, 'fachada', 1.5);

    // Deck upgrades: low-profile tempered glass railings with matte-black metallic separator posts, cantilevered dark timber pergola & LED rim
    const railMetalMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.36, metalness: 0.76, envMapIntensity: 1.25 });
    const railGlassMat = clearGlass(new THREE.MeshStandardMaterial({ color: 0x5f7f78, roughness: 0.03, transparent: true, opacity: 0.10, depthWrite: false, envMapIntensity: 1.4 }));
    const railGlassEdgeMat = new THREE.MeshStandardMaterial({ color: 0x6ea3ab, roughness: 0.06, metalness: 0.18, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 2.0 });
    function addGlassRailing(segments, lbl = 'Baranda de Vidrio Templado') {
      const RH = 0.78, GY0 = 0.055, GY1 = 0.78, GT = 0.014, PW = 0.036, BP = 0.076, BH = 0.014, GAP = 0.016, CL = 0.044, CT = 0.028, CH = 0.044;
      const metal = [], glass = [], edge = [];
      const pushSeg = (arr, axis, fixed, a, b, thick, y0, y1) => {
        arr.push(axis === 'z'
          ? [fixed - thick / 2, a, thick, b - a, y0, y1]
          : [a, fixed - thick / 2, b - a, thick, y0, y1]);
      };
      for (const seg of segments) {
        const { axis, fixed, s0, s1, bays, skipStartPost } = seg;
        const len = Math.abs(s1 - s0);
        const pm = new THREE.Mesh(new THREE.BoxGeometry(axis === 'z' ? 0.08 : len, RH, axis === 'z' ? len : 0.08), pickMat);
        pm.position.set(axis === 'z' ? fixed : (s0 + s1) / 2, RH / 2, axis === 'z' ? (s0 + s1) / 2 : fixed);
        tagInfo(pm, { name: lbl, cat: 'Carpintería · Seguridad', w: len, h: RH, d: 0.036, y0: 0, y1: RH, notes: ['Vidrio templado laminado 10 mm + parantes y pinzas metálicas negro mate', `${bays} paños · Altura libre ${Math.round(RH * 100)} cm`] });
        realView.add(pm);
        for (let i = 0; i <= bays; i++) {
          if (i === 0 && skipStartPost) continue;
          const s = s0 + (s1 - s0) * i / bays;
          const px = axis === 'z' ? fixed : s, pz = axis === 'z' ? s : fixed;
          metal.push([px - PW / 2, pz - PW / 2, PW, PW, 0, RH + 0.004]);
          metal.push([px - BP / 2, pz - BP / 2, BP, BP, 0, BH]);
        }
        for (let i = 0; i < bays; i++) {
          const a = s0 + (s1 - s0) * i / bays, b = s0 + (s1 - s0) * (i + 1) / bays;
          const g0 = a + PW / 2 + GAP, g1 = b - PW / 2 - GAP;
          if (g1 <= g0 + 0.05) continue;
          pushSeg(glass, axis, fixed, g0, g1, GT, GY0, GY1);
          pushSeg(edge, axis, fixed, g0, g1, GT + 0.002, GY1 - 0.008, GY1 + 0.002);
          for (const cy of [0.17, 0.64]) {
            pushSeg(metal, axis, fixed, a + PW / 2, a + PW / 2 + CL, CT, cy - CH / 2, cy + CH / 2);
            pushSeg(metal, axis, fixed, b - PW / 2 - CL, b - PW / 2, CT, cy - CH / 2, cy + CH / 2);
          }
        }
      }
      noPick(boxes(realView, railMetalMat, metal, true));
      const gMesh = noPick(boxes(realView, railGlassMat, glass, false)); gMesh.renderOrder = 2;
      const eMesh = noPick(boxes(realView, railGlassEdgeMat, edge, false)); eMesh.renderOrder = 3;
    }

    if (D.fittings && D.fittings.deck) {
      const [dx, dz, dw, dd] = D.fittings.deck;
      cutLed(dx, dz, dx, dz + dd, -0.145, -1, 0, 0.45, 'deck', 2);
      cutLed(dx, dz, dx + dw, dz, -0.145, 0, -1, 0.45, 'deck', 2);
      addGlassRailing([
        { axis: 'z', fixed: dx + 0.04, s0: dz + 0.04, s1: 17.59, bays: 3 },
        { axis: 'x', fixed: dz + 0.04, s0: dx + 0.04, s1: dx + dw - 0.045, bays: 2, skipStartPost: true },
      ], 'Baranda de Vidrio (Deck Oeste)');
      // Cantilevered dark-timber pergola strictly over the wooden deck (y = 2.52..2.66 m)
      const pergG = new THREE.Group();
      tagInfo(pergG, { name: 'Pérgola Voladiza de Madera (Deck)', cat: 'Exterior · Deck Oeste', w: dw, h: 0.14, d: dd, y0: 2.52, y1: 2.66, notes: ['Estructura de vigas y 11 tirantes de madera oscura tratada', `Cubre exactamente los ${dw.toFixed(2).replace('.', ',')} × ${dd.toFixed(2).replace('.', ',')} m del deck`] });
      const pzStart = dz, pzEnd = dz + dd;
      block(pergG, pergMat, [dx, pzStart, 0.08, pzEnd - pzStart, 2.52, 2.66], 1.2);
      block(pergG, pergMat, [dx + dw - 0.08, pzStart, 0.08, pzEnd - pzStart, 2.52, 2.66], 1.2);
      const nRaft = 10;
      for (let i = 0; i <= nRaft; i++) {
        const rz = pzStart + (pzEnd - pzStart - 0.06) * i / nRaft;
        block(pergG, pergMat, [dx + 0.06, rz, dw - 0.12, 0.06, 2.53, 2.65], 1.2);
      }
      realView.add(pergG);
      // Stepped rustic Córdoba stone garden terraces ("canteros escalonados")
      const terraces = [
        { x0: 7.80,  z0: 14.50, w: 2.45, d: 3.15, top: -0.82, ledW: true, ledN: true, nm: 'Cantero Escalonado Oeste 1' },
        { x0: 7.50,  z0: 11.50, w: 2.75, d: 3.00, top: -1.28, ledW: true, ledN: true, nm: 'Cantero Escalonado Oeste 2' },
        { x0: 10.18, z0: 11.50, w: 2.07, d: 2.08, top: -1.28, ledW: false, ledN: true, nm: 'Cantero Escalonado Oeste 2 (Norte Deck)' },
        { x0: 7.80,  z0: 8.60,  w: 4.45, d: 2.90, top: -1.74, ledW: true, ledN: true, nm: 'Cantero Escalonado Oeste 3' },
        { x0: 17.65, z0: 20.35, w: 1.95, d: 5.75, top: -0.40, ledE: true, ledN: true, nm: 'Cantero Escalonado Este 1 (Quincho)' },
        { x0: 16.30, z0: 14.50, w: 2.95, d: 5.85, top: -1.18, ledE: true, ledN: true, nm: 'Cantero Escalonado Este 2 (Oficinas)' },
        { x0: 16.75, z0: 9.00,  w: 2.80, d: 5.50, top: -1.96, ledE: true, ledN: true, nm: 'Cantero Escalonado Este 3 (Dormitorio)' },
        { x0: 17.20, z0: 4.30,  w: 2.65, d: 4.70, top: -2.68, ledE: true, ledN: true, nm: 'Cantero Escalonado Este 4 (Baño NE)' },
        { x0: 12.25, z0: 4.30,  w: 5.05, d: 1.65, top: -2.68, ledW: true, ledN: true, nm: 'Cantero Contrafrente Norte' },
      ];
      const tLav = [], tOrn = [], tPhor = [], tCort = [], tSalv = [];
      for (const tr of terraces) {
        const yBot = Math.min(groundAt(tr.x0, tr.z0), groundAt(tr.x0 + tr.w, tr.z0), groundAt(tr.x0, tr.z0 + tr.d), groundAt(tr.x0 + tr.w, tr.z0 + tr.d)) - 0.55;
        const wt = 0.18, trG = new THREE.Group();
        tagInfo(trG, { name: tr.nm, cat: 'Paisajismo · Contención', w: tr.w, h: tr.top - yBot, d: tr.d, y0: yBot, y1: tr.top + 0.045, notes: [`Cota coronamiento: ${tr.top.toFixed(2).replace('.', ',')} m respecto a NPT`, 'Muros de piedra serrana + borde hormigón visto + flora autóctona'] });
        if (tr.ledW) block(trG, stoneMat, [tr.x0, tr.z0, wt, tr.d, yBot, tr.top], 1.45);
        if (tr.ledE) block(trG, stoneMat, [tr.x0 + tr.w - wt, tr.z0, wt, tr.d, yBot, tr.top], 1.45);
        if (tr.ledN) block(trG, stoneMat, [tr.x0, tr.z0, tr.w, wt, yBot, tr.top], 1.45);
        block(trG, stoneMat, [tr.x0, tr.z0 + tr.d - wt, tr.w, wt, yBot, tr.top], 1.45);
        const ix0 = tr.x0 + (tr.ledW ? wt : 0), iw = tr.w - (tr.ledW ? wt : 0) - (tr.ledE ? wt : 0);
        block(trG, soilMat, [ix0, tr.z0 + (tr.ledN ? wt : 0), iw, tr.d - (tr.ledN ? wt : 0) - wt, yBot, tr.top - 0.06], 0.8);
        if (tr.ledW) block(trG, concMat, [tr.x0 - 0.03, tr.z0 - 0.03, wt + 0.06, tr.d + 0.06, tr.top, tr.top + 0.045], 1.4);
        if (tr.ledE) block(trG, concMat, [tr.x0 + tr.w - wt - 0.03, tr.z0 - 0.03, wt + 0.06, tr.d + 0.06, tr.top, tr.top + 0.045], 1.4);
        if (tr.ledN) block(trG, concMat, [tr.x0 - 0.03, tr.z0 - 0.03, tr.w + 0.06, wt + 0.06, tr.top, tr.top + 0.045], 1.4);
        realView.add(trG);
        const xMin = ix0 + 0.25, xSpan = Math.max(0.4, iw - 0.50);
        const zMin = tr.z0 + (tr.ledN ? wt : 0) + 0.25, zSpan = Math.max(0.4, tr.d - wt * 2 - 0.50);
        const nFocal = Math.max(1, Math.round((tr.w + tr.d) * 0.28));
        for (let f = 0; f < nFocal; f++) {
          const fx = xMin + xSpan * (0.18 + 0.64 * ((f + 0.3) / nFocal)), fz = zMin + zSpan * (f % 2 ? 0.72 : 0.28);
          const isCort = f % 2 === 1, w = 0.68 + rnd() * 0.24, h = isCort ? 0.88 + rnd() * 0.28 : 0.76 + rnd() * 0.22;
          for (let c = 0; c < 3; c++) (isCort ? tCort : tPhor).push([fx, tr.top - 0.08, fz, w, h, c * Math.PI / 3 + rnd() * 0.35]);
        }
        const clusters = Math.round(tr.w * tr.d * 2.9);
        for (let k = 0; k < clusters; k++) {
          const sx = xMin + rnd() * xSpan, sz = zMin + rnd() * zSpan;
          const r = rnd(), w = 0.50 + rnd() * 0.30, h = 0.44 + rnd() * 0.30;
          const bucket = r < 0.38 ? tLav : r < 0.62 ? tOrn : r < 0.82 ? tSalv : tCort;
          for (let c = 0; c < 3; c++) bucket.push([sx, tr.top - 0.08, sz, w, bucket === tCort ? h * 1.25 : h, c * Math.PI / 3 + rnd() * 0.45]);
        }
        for (let k = 0; k < Math.round(tr.w * 2.0); k++) {
          const sx = xMin + rnd() * xSpan, sz = zMin + rnd() * zSpan, tint = pick([[0.62, 0.95, 0.66], [0.75, 1.02, 0.70], [0.86, 1.0, 0.86]]);
          for (let j = 0; j < 6; j++) {
            const a = rnd() * 6.283, r = 0.16 + rnd() * 0.18;
            const l = 0.7 + rnd() * 0.3, n = [Math.cos(a), 0.55, Math.sin(a)];
            leafCards.push({ p: [sx + n[0] * r, tr.top + 0.14 + rnd() * 0.14, sz + n[2] * r], n, tilt: 0.8, size: 0.42 + rnd() * 0.22, tile: j % 3 ? 3 : 1, roll: rnd() * 6.283, c: tint.map(v => v * l) });
          }
        }
      }
      noPick(instanced(realView, card([0, 1, 0], 0), lavMat, tLav, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
      noPick(instanced(realView, card([0, 1, 0], 0), ornGrassMat, tOrn, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
      noPick(instanced(realView, card([0, 1, 0], 0), phormiumMat, tPhor, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
      noPick(instanced(realView, card([0, 1, 0], 0), cortaderaMat, tCort, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
      noPick(instanced(realView, card([0, 1, 0], 0), salviaMat, tSalv, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));

      addGlassRailing([
        { axis: 'z', fixed: 17.65, s0: 21.34, s1: 26.04, bays: 4 },
      ], 'Baranda de Vidrio (Galería Quincho)');

      // West stone garden steps + 360° louvered cylindrical bollards (zone: jardin)
      const westSteps = [];
      for (let i = 0; i < 8; i++) {
        const sz = 16.95 - i * 1.05, gHere = groundAt(7.05, sz);
        const sy = Math.max(-1.28 - i * 0.16, gHere + 0.16);
        westSteps.push({ x0: 6.52, x1: 7.58, z0: sz - 0.48, z1: sz + 0.54, sy, sz });
        noPick(block(realView, stoneMat, [6.55, sz - 0.45, 1.0, 0.96, gHere - 0.45, sy - 0.04], 1.45));
        block(realView, concMat,  [6.52, sz - 0.48, 1.06, 1.02, sy - 0.04, sy], 1.2, { name: 'Escalón Jardín Oeste', cat: 'Paisajismo · Circulación', w: 1.06, h: 0.16, d: 1.02, y0: sy - 0.16, y1: sy, notes: ['Escalón de piedra y huella de hormigón visto'] });
      }
      for (let i = 0; i < westSteps.length; i++) {
        if (i % 3 === 1) {
          const s = westSteps[i], bx = 6.22;
          addBollard(bx, s.sz, 'jardin', 'Bolardo LED 360° Sendero Oeste', { watts: 5, poolRadius: 2.35, minTopY: s.sy + 0.50 });
        }
      }
      // East garden architectural stepping-stone walkway + 360° louvered cylindrical bollards (zone: jardin)
      const eastPavers = [];
      for (let i = 0; i < 13; i++) {
        const sz = 25.0 - i * 1.48, sx = 20.45, gHere = groundAt(sx, sz);
        eastPavers.push({ x0: sx - 0.45, x1: sx + 0.45, z0: sz - 0.36, z1: sz + 0.36, sy: gHere + 0.08, sx, sz });
        block(realView, concMat, [sx - 0.45, sz - 0.36, 0.90, 0.72, gHere - 0.25, gHere + 0.08], 1.2, { name: 'Placa Sendero Jardín Este', cat: 'Paisajismo · Circulación', w: 0.90, h: 0.08, d: 0.72, y0: gHere, y1: gHere + 0.08, notes: ['Losa premoldeada de hormigón 90 × 72 cm'] });
      }
      for (let i = 0; i < eastPavers.length; i++) {
        if (i % 3 === 1) {
          const p = eastPavers[i], bx = p.sx + 0.65;
          addBollard(bx, p.sz, 'jardin', 'Bolardo LED 360° Sendero Este', { watts: 5, poolRadius: 2.35 });
        }
      }
    }

    // Real dynamic 3D PointLights assigned per individual exterior space
    addZoneLight('fachada', 10.8, 2.0, 29.55, 1.45, 8.8);                   // front stone wall sconces + entrance P1
    addZoneLight('quincho', 15.6, 2.25, 22.8, 1.70, 9.2);                   // quincho grill, island pendants & downlights
    addZoneLight('cochera', 15.6, 2.25, 27.6, 1.05, 8.5);                   // double carport north half + dividing wall
    addZoneLight('cochera', 17.4, 2.25, 30.4, 1.05, 8.5);                   // double carport south half around vehicle
    addZoneLight('deck', 11.3, 1.85, 15.6, 1.20, 7.4);                      // wooden deck sconces & PV2
    addZoneLight('fachada', 7.9, 1.8, 24.3, 1.10, 7.5);                     // west living/dining PV1 sconces
    addZoneLight('fachada', 17.4, 1.8, 13.8, 1.00, 7.2);                    // east bedrooms/offices sconces
    const drvMidX = (DRIVE.x0 + DRIVE.x1) / 2, drvZEnd = DRIVE.kerb(drvMidX) - 1.2;
    const drvZ1 = DRIVE.z0 + (drvZEnd - DRIVE.z0) * 0.30, drvZ2 = DRIVE.z0 + (drvZEnd - DRIVE.z0) * 0.78;
    addZoneLight('rampa', drvMidX, groundAt(drvMidX, drvZ1) + 0.72, drvZ1, 0.85, 8.5);
    addZoneLight('rampa', drvMidX, groundAt(drvMidX, drvZ2) + 0.72, drvZ2, 0.85, 8.5);
    addZoneLight('jardin', 6.45, groundAt(6.45, 15.4) + 0.65, 15.4, 0.58, 5.8);
    addZoneLight('jardin', 6.45, groundAt(6.45, 11.2) + 0.65, 11.2, 0.58, 5.8);
    addZoneLight('jardin', 20.85, groundAt(20.85, 21.8) + 0.65, 21.8, 0.58, 6.2);
    addZoneLight('jardin', 20.85, groundAt(20.85, 12.8) + 0.65, 12.8, 0.58, 6.2);

    // Neighborhood streetlamp fixtures & night pools (zone: barrio)
    const lampHeadGeo = new THREE.CapsuleGeometry(0.11, 0.36, 4, 12).rotateX(Math.PI / 2).scale(1, 0.36, 1);      // flat LED head, long side along the arm
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x707378, roughness: 0.65, metalness: 0.45 });
    function streetLampLight(lx, ly, lz, gx, gz, withPoint = false, turn = 0) {
      const head = new THREE.Mesh(lampHeadGeo, fixMat); head.position.set(lx, ly + 0.03, lz); head.rotation.y = turn; head.castShadow = true; realView.add(noPick(head));
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.32), ZONES.barrio.lensMat); bulb.position.set(lx, ly - 0.008, lz); bulb.rotation.y = turn; realView.add(noPick(bulb));
      const halo = new THREE.Sprite(ZONES.barrio.haloMat); halo.position.set(lx, ly - 0.08, lz); halo.scale.set(2.4, 2.4, 1); ZONES.barrio.group.add(noPick(halo));
      const gy = groundAt(gx, gz);
      const pl = new THREE.Mesh(poolGeo, ZONES.barrio.poolMat); pl.position.set(gx, gy + 0.10, gz); pl.scale.setScalar(11.0); ZONES.barrio.group.add(noPick(pl));
      if (withPoint) addZoneLight('barrio', lx, ly - 1.2, lz, 1.15, 16.5, false);
    }
    for (const [px, pz] of S.poles) {
      const py = groundAt(px, pz), lx = px + (px < (X0 + X1) / 2 ? 1.2 : -1.2), lz = pz + 0.9;
      streetLampLight(lx, py + 7.55, lz, lx, lz, false, Math.atan2(lx - px, lz - pz));
    }
    if (S.streets && S.streets.length > 1) {
      const [ax, az, bx, bz, snx, snz] = S.streets[1];
      const postGeo = new THREE.CylinderGeometry(0.065, 0.105, 7.4, 14).translate(0, 3.5, 0), baseGeo = new THREE.CylinderGeometry(0.17, 0.21, 0.5, 14);
      for (const t of [-0.42, 0.24, 0.86, 1.45]) {         // on the verge, 40 cm behind the kerb, the arm over the gutter
        const mx = ax + (bx - ax) * t + snx * 6, mz = az + (bz - az) * t + snz * 6, st = roadNear(mx, mz, 20), q = st && st.road.at[st.i];
        const k = q && q.nx * snx + q.nz * snz > 0 ? -1 : 1, ex = q ? -q.nx * k : snx, ez = q ? -q.nz * k : snz, off = q ? st.road.half + 0.55 : 4.45;      // e: from the post towards the street
        const px = (q ? q.x : mx) - ex * off, pz = (q ? q.z : mz) - ez * off, py = groundAt(px, pz);
        const pole = new THREE.Mesh(postGeo, poleMat); pole.position.set(px, py, pz); pole.castShadow = pole.receiveShadow = true; realView.add(noPick(pole));
        const base = new THREE.Mesh(baseGeo, concMat); base.position.set(px, py + 0.02, pz); base.castShadow = base.receiveShadow = true; realView.add(noPick(base));
        const lx = px + ex * 1.35, lz = pz + ez * 1.35;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.42, 10).rotateX(Math.PI / 2), poleMat);
        arm.position.set((px + lx) / 2, py + 7.10, (pz + lz) / 2); arm.rotation.set(-0.06, Math.atan2(ex, ez), 0, 'YXZ'); arm.castShadow = true; realView.add(noPick(arm));
        streetLampLight(lx, py + 7.15, lz, lx + ex, lz + ez, t === 0.24 || t === 0.86, Math.atan2(ex, ez));
      }
    }
  }

