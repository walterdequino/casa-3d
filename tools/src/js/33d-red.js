  // ============================================================================
  // NETWORK PLAN (its own dock button and HUD, independent of the electrical plan): fibre drop from the box on the
  // pilar (L.M.) to the rack in Oficina Walter (ONT + main router + PoE switch), Cat6A runs in the ceiling plenum, PoE AP
  // and door phone, the security cameras' runs (setCams(), from 33h-seguridad.js) and an estimated 5 GHz Wi-Fi coverage
  // map. Points are built by pointPlan() (33-elec.js). jacks: Cat6A runs a point takes in the rack's patch panel; poeW: the
  // PoE class budget per port, IEEE 802.3af 15,4 W / 802.3at 30 W at the switch (ASSUMED until the equipment is chosen).
  // ============================================================================
  const redPlan = (() => {
    const btn = $('btnRedPlan'), hud = $('redHud');

    // Rack on the west wall of Oficina Walter at +1,85 m: between the desk (north wall) and the shelf (z 16,58), clear of
    // door P3 (z 17,89-18,79) and window V4 (east wall); the UPS outlet is beside it (electrical plan, of2_ups)
    const RACK = { x: 13.70, z: 16.20, y: 1.85, top: 2.02 };
    const RACK_EQ = { sw: 24, patch: 24 };         // what the rack spec below plans: 24-port PoE+ switch, 24-port patch panel
    const NET_POINTS = [
      {
        id: 'of2_hub', room: 'oficina2', cat: 'net', code: 'HUB', circ: 'NET',
        x: RACK.x, z: RACK.z, y: RACK.y, face: 'east', dx: 0.34, dz: 0.05, size: 0.58,
        box: [0.50, 0.34, 0.32],
        title: 'Rack de Red 6U · ONT Fibra + Router Wi-Fi 6/7 Principal',
        spec: `ONT de fibra óptica + router Wi-Fi principal + switch PoE+ ${RACK_EQ.sw}p 2,5G + patch panel ${RACK_EQ.patch}p Cat6A · UPS en la toma de al lado · supuesto: router fuera de gabinete metálico cerrado (dentro de uno pierde señal)`,
        use: 'Núcleo de Internet y Wi-Fi de la casa, en el muro Oeste de la Oficina Walter a +1,85 m (entre el escritorio y la estantería, libre de la puerta P3 y la ventana V4) · la fibra llega desde la caja del pilar.'
      },
      {
        id: 'of1_rj45', room: 'oficina1', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 2,
        x: 15.08, z: 12.60, y: 0.45, face: 'south', dx: 0.04, dz: 0.28,
        title: 'Doble Boca Red Cat6A Escritorio Daniela',
        spec: '2× RJ45 Cat6A F/UTP · 2,5/10 Gbps directo al rack de la Oficina Walter',
        use: 'Conexión cableada estable para puesto de trabajo y dock/impresora de red.'
      },
      {
        id: 'of2_rj45_desk', room: 'oficina2', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 2,
        x: 15.22, z: 15.75, y: 0.65, face: 'south', dx: 0.14, dz: 0.46,
        title: 'Doble Boca Cat6A Escritorio Walter (2× PC)',
        spec: '2× RJ45 Cat6A F/UTP · 10 Gbps al rack de la misma oficina',
        use: 'Baja latencia cableada para ambas torres PC (tramo de ~2 m hasta el rack).'
      },
      {
        id: 'of2_rj45_tv', room: 'oficina2', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 1,
        x: 15.72, z: 18.77, y: 1.15, face: 'north', dx: 0.12, dz: -0.26,
        title: 'Boca Cat6A TV 65" OLED / PlayStation 5',
        spec: 'RJ45 Cat6A F/UTP · cableado directo al rack de la oficina',
        use: 'Gaming online sin lag y streaming 4K HDR directo por cable.'
      },
      {
        id: 'dor_rj45', room: 'dormitorio', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 1,
        x: 15.38, z: 12.42, y: 1.15, face: 'north', dx: 0.14, dz: -0.26,
        title: 'Boca Cat6A Detrás TV OLED 55" (Dormitorio)',
        spec: 'RJ45 Cat6A F/UTP · cableado directo al rack de la Oficina Walter',
        use: 'Streaming 4K estable en Smart TV.'
      },
      {
        id: 'com_ap2', room: 'comedor', cat: 'net', code: 'AP2', circ: 'NET',
        x: 12.90, z: 24.00, y: H - 0.03, face: 'ceil', dx: 0, dz: 0, size: 0.56,
        box: [0.22, 0.045, 0.22], isAp2: true, jacks: 1, poeW: 30,
        title: 'Punto de Acceso Wi-Fi 6/7 PoE Secundario (AP2 Mesh)',
        spec: 'Cat6A PoE+ desde el rack de la Oficina Walter · Montaje cielorraso +2,60 m (cero enchufe 220V)',
        use: 'Cobertura 5 GHz para Living, Comedor, Cocina, Quincho y Cochera (roaming automático Mesh).'
      },
      {
        id: 'est_rj45', room: 'estar', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 2,
        x: 10.62, z: 28.83, y: 1.15, face: 'north', dx: 0.02, dz: -0.58,
        title: 'Doble Boca Cat6A Estar (TV 65" OLED + Rack)',
        spec: '2× RJ45 Cat6A F/UTP · cableado directo desde el rack de la Oficina Walter',
        use: 'Smart TV 4K + consola / Apple TV / deco en rack flotante.'
      },
      {
        id: 'est_cam', room: 'estar', cat: 'net', code: 'CAM', circ: 'NET', jacks: 1, poeW: 15.4,
        x: 12.223, z: 29.35, y: 1.45, face: 'east', dx: 0.28, dz: 0.10,
        title: 'Portero Visor IP / Cámara Ingreso Puerta P1',
        spec: 'Cat6A PoE exterior IP65 · directo al switch PoE del rack (Oficina Walter)',
        use: 'Videoportero inteligente con apertura remota y monitoreo de acceso principal · en la cara Este del muro ala del ingreso, 35 cm al Sur del marco de P1 (frente al visitante).'
      },
      {
        id: 'fo_lm', room: 'exterior', cat: 'net', code: 'FO', circ: 'NET',
        x: 4.74, z: 33.52, y: groundAt(4.74, 33.52) + 0.62, face: 'south', dx: 0, dz: 0.40,
        box: [0.22, 0.28, 0.10],
        title: 'Caja de Acometida de Fibra Óptica (pilar sobre la L.M.)',
        spec: 'Caja estanca IP65 para la bajada del proveedor, debajo del medidor de luz · caño PEAD 32 mm enterrado a −0,50 m hasta la casa',
        use: 'Punto de entrega del proveedor: desde acá la fibra va enterrada hasta la esquina SO del Estar, sube por el muro al cielorraso y sigue hasta el ONT del rack de la Oficina Walter. '
          + 'Nota: si el servicio es internet satelital, la antena va en el techo con vista libre del cielo y su cable baja hasta el equipo central del rack.'
      },
    ];

    // ---- Cat6A runs from the rack (ceiling plenum, y 2.655 m): [x, z] plan polylines + drop height at the end ----
    const CAT6_ROUTES = [
      { id: 'c_of1',   pts: [[13.70, 16.20], [13.48, 16.20], [13.48, 12.64], [15.08, 12.64]], dropY: 0.45 },
      { id: 'c_dorm',  pts: [[13.48, 16.20], [13.48, 12.44], [15.38, 12.44]], dropY: 1.15 },
      { id: 'c_of2d',  pts: [[13.70, 16.20], [13.70, 15.78], [15.22, 15.78]], dropY: 0.65 },
      { id: 'c_of2t',  pts: [[13.70, 16.20], [13.70, 18.75], [15.72, 18.75]], dropY: 1.15 },
      { id: 'c_ap2',   pts: [[13.48, 16.20], [13.48, 24.00], [12.90, 24.00]], dropY: H - 0.02, isAp2: true },
      { id: 'c_estar', pts: [[13.48, 24.00], [13.48, 28.80], [10.62, 28.80]], dropY: 1.15 },
      { id: 'c_cam',   pts: [[13.48, 28.80], [12.13, 28.80], [12.13, 29.35]], dropY: 1.45 },   // drops inside the entry wing wall, clear of P1
    ];
    // ---- Fibre drop [x, y, z]: down the pilar, buried 0,50 m along the West lot line and the front, up inside the Estar's
    // SW wall corner to the plenum (just above the Cat6A), then along the spine to the rack ----
    const FY = 2.715, bur = (x, z) => [x, groundAt(x, z) - 0.50, z];
    const FIBRE = [
      [4.74, groundAt(4.74, 33.52) + 0.48, 33.47], bur(4.74, 33.40), bur(4.74, 29.10), bur(8.40, 29.10), bur(8.40, 28.93),
      [8.40, FY, 28.93], [8.40, FY, 28.70], [13.48, FY, 28.70], [13.48, FY, 16.26], [RACK.x, FY, 16.26], [RACK.x, RACK.top, 16.26],
    ];

    const plan = pointPlan({
      btn, hud, id: 'red', cnt: 'rc', flag: 'isRed', plan: 'Red y Wi-Fi', unit: 'puntos', points: NET_POINTS,
      cats: ['net'], extra: ['wifi', 'cables', 'camaras', 'fibra'], onOpen: updateWifiHeatmap
    });
    const { LAYERS } = plan;

    // ---- Conduits: thin 3D pipes ----
    const pipeGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 8);
    const dropGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 8);
    const jointGeo = new THREE.SphereGeometry(0.032, 10, 8);
    const pipe = (parent, a, b, geo, mat) => {
      const dir = b.clone().sub(a), len = dir.length();
      if (len < 0.01) return;
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(1, len, 1);
      m.position.copy(a).addScaledVector(dir, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      m.renderOrder = 9;
      parent.add(m);
    };
    const cableY = 2.655;
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.92, toneMapped: false });
    const ap2Mat = new THREE.MeshBasicMaterial({ color: 0x0d9488, transparent: true, opacity: 0.92, toneMapped: false });
    const camMat = new THREE.MeshBasicMaterial({ color: 0xbe123c, transparent: true, opacity: 0.92, toneMapped: false });   // Seguridad's camera red
    function run(layer, pts, dropY, mat) {         // one Cat6A run: plenum polyline, a joint at each corner, the drop at its end
      const rg = new THREE.Group();
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        pipe(rg, new THREE.Vector3(x0, cableY, z0), new THREE.Vector3(x1, cableY, z1), pipeGeo, mat);
        const j = new THREE.Mesh(jointGeo, mat);
        j.position.set(x1, cableY, z1);
        j.renderOrder = 9;
        rg.add(j);
      }
      const [ex, ez] = pts[pts.length - 1];
      if (dropY < cableY - 0.06) pipe(rg, new THREE.Vector3(ex, cableY, ez), new THREE.Vector3(ex, dropY, ez), dropGeo, mat);
      layer.add(noPick(rg));
      return rg;
    }
    let ap2Cable = null;
    for (const r of CAT6_ROUTES) {
      const rg = run(LAYERS.cables, r.pts, r.dropY, r.isAp2 ? ap2Mat : cableMat);
      if (r.isAp2) ap2Cable = rg;
    }
    {                                              // rack riser to the plenum
      const rg = new THREE.Group();
      pipe(rg, new THREE.Vector3(RACK.x, RACK.top, RACK.z), new THREE.Vector3(RACK.x, cableY, RACK.z), pipeGeo, cableMat);
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), cableMat);
      node.position.set(RACK.x, cableY, RACK.z);
      rg.add(node);
      LAYERS.cables.add(noPick(rg));
    }
    {                                              // fibre: amber; the buried part shows through the ground, fainter
      const rg = new THREE.Group();
      const air = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.95, toneMapped: false });
      const ground = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.55, depthTest: false, toneMapped: false });
      let len = 0;
      for (let i = 0; i < FIBRE.length - 1; i++) {
        const a = new THREE.Vector3(...FIBRE[i]), b = new THREE.Vector3(...FIBRE[i + 1]);
        len += a.distanceTo(b);
        pipe(rg, a, b, dropGeo, i < 4 ? ground : air);
      }
      LAYERS.fibra.add(noPick(rg));
      $('rc_fibra').textContent = `≈ ${Math.round(len)} m`;
    }
    $('rc_cables').textContent = `${CAT6_ROUTES.length} tr.`;

    // ---- Wi-Fi 5 GHz coverage (y 0.055 m), an ESTIMATE from the COST 231 multi-wall (Motley-Keenan) indoor model:
    // free-space loss at 5.5 GHz from 1 m (20·log10(5500) − 27.55 = 47.3 dB) + 20·log10(d) + a fixed loss per wall crossed.
    // The distance term stays free-space because the walls are counted one by one (a site-general exponent, ITU-R P.1238,
    // already includes typical walls and would count them twice). Wall losses are ASSUMED (no site survey):
    //  - envelope wall (heated room on ONE side only): steel frame with foil-faced glass wool, 25 dB. ITU-R P.2109-1 gives a
    //    median building entry loss at 5.5 GHz of 16.5 dB for "traditional" buildings and 31.8 dB for "thermally-efficient"
    //    ones (foil-backed panels); this house has foil in the walls but clear, uncoated glazing: 25 dB sits between them.
    //  - any other wall, 8 dB: partitions (metal studs + plasterboard) and the walls with no heated side at all (the
    //    Cochera / Quincho divider, the asador side wall, the entry wing), which have no reason to carry foil insulation.
    //  - the same steel frame where it carries the thin stone veneer (08: east end of the Cochera / Quincho divider and
    //    the asador's east wall; no masonry anywhere, the whole house is steel frame), 13 dB: 8 + 5 for the 4 cm veneer
    //    taken as concrete, ITU-R P.2040-3 Table 3 (εr 5.24, σ = 0.0462·f^0.7822 = 0.175 S/m at 5.5 GHz → ≈ 125 dB/m).
    //    Conservative: stone alone loses less (marble in the same table, ≈ 16 dB/m); the adhesive bed is closer to concrete.
    //  - clear double glazing (no low-e), 4 dB. Open doorways are free.
    // Router and AP: 20 dBm EIRP each (ASSUMED until the equipment is known), the router outside any closed metal cabinet.
    // Downlink only: a phone transmits with less power, so its uplink is weaker than the map. Furniture and people are not
    // modelled.
    const EIRP = 20, L1M = 20 * Math.log10(5500) - 27.55, WALL_DB = { ext: 25, part: 8, stone: 13, glass: 4 };
    const STONE = [[17.65, 26.0, 19.6, 26.3], [17.5, 20.3, 17.8, 21.35]];   // stone-clad wall stretches [x0, z0, x1, z1] (08)
    const stoneAt = (x, z) => STONE.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
    const APS = [{ x: RACK.x + 0.05, z: RACK.z, from: 'del router', label: 'Router', right: true },   // main router, in the rack
      { x: 12.90, z: 24.00, from: 'del AP 2', label: 'AP 2', right: false }];                     // PoE mesh AP, Comedor ceiling
    // Wall centrelines from the plan + the Quincho / Cochera steel frame divider (z 26.15, closed full width in the 3D model, 04)
    const wifiWalls = [];
    for (const [wx, wz, ww, wd] of D.walls) {
      if (Math.max(ww, wd) < 0.25) continue;      // ignore tiny corner stubs
      if (ww >= wd) wifiWalls.push([wx, wz + wd / 2, wx + ww, wz + wd / 2]);
      else          wifiWalls.push([wx + ww / 2, wz, wx + ww / 2, wz + wd]);
    }
    wifiWalls.push([13.55, 26.16, 19.55, 26.16]);
    for (const [ox, oz, ow, od, , , glazed] of D.openings) {   // glazing: its centreline, flagged (5th value)
      if (glazed) wifiWalls.push(ow >= od ? [ox, oz + od / 2, ox + ow, oz + od / 2, 1] : [ox + ow / 2, oz, ox + ow / 2, oz + od, 1]);
    }
    // Heated rooms decide the wall type: one heated side = envelope, two or none = no foil
    const heated = ROOM_BOUNDS.filter(r => r.sec === 'Interior');
    const indoors = (x, z) => heated.some(r => x > r.x0 - 0.2 && x < r.x1 + 0.2 && z > r.z0 - 0.2 && z < r.z1 + 0.2);
    // Footprint (roof outlines + Deck Oeste) clips the map to the house
    const maskRects = D.roof.map(([x, z, w, d]) => [x - 0.08, z - 0.08, x + w + 0.08, z + d + 0.08]);
    maskRects.push([10.18, 13.52, 12.32, 17.75]);
    const inFootprint = (x, z) => maskRects.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
    function segsIntersect(ax, az, bx, bz, cx, cz, dx, dz) {   // 0, or where along a→b the segments cross
      const r1x = bx - ax, r1z = bz - az, r2x = dx - cx, r2z = dz - cz;
      const denom = r1x * r2z - r1z * r2x;
      if (Math.abs(denom) < 1e-7) return 0;
      const qpx = cx - ax, qpz = cz - az;
      const t = (qpx * r2z - qpz * r2x) / denom;
      if (t <= 0.02 || t >= 0.98) return 0;
      const u = (qpx * r1z - qpz * r1x) / denom;
      return u >= 0 && u < 1 ? t : 0;             // half-open: a ray through the joint of two wall pieces counts once
    }
    // dBm from one AP at (x, z); `tally` (optional) counts the walls crossed by type
    function rssiFromAp(ap, x, z, tally) {
      let loss = 0;
      for (const w of wifiWalls) {
        const t = segsIntersect(ap.x, ap.z, x, z, w[0], w[1], w[2], w[3]);
        if (!t) continue;
        let k = 'glass';
        if (!w[4]) {
          const px = ap.x + t * (x - ap.x), pz = ap.z + t * (z - ap.z), ox = w[1] === w[3] ? 0 : 0.35, oz = 0.35 - ox;
          k = indoors(px + ox, pz + oz) + indoors(px - ox, pz - oz) === 1 ? 'ext' : stoneAt(px, pz) ? 'stone' : 'part';
        }
        loss += WALL_DB[k];
        if (tally) tally[k]++;
      }
      return EIRP - L1M - 20 * Math.log10(Math.max(1, Math.hypot(x - ap.x, z - ap.z))) - loss;
    }

    // ---- Per-AP maps, computed once on first use. Straight rays give knife-sharp shadows and window "beams"; a real edge
    // blurs over about one Fresnel zone (√(λ·d) ≈ 0.5 m at 5 m), so each map is box-averaged in power over ±0.24 m.
    // ponytail: the blur stands in for diffraction; a ray-tracing / UTD model would replace it. ----
    const hmX0 = 8.15, hmX1 = 19.75, hmZ0 = 5.45, hmZ1 = 32.15, hmW = 148, hmH = 340, NPX = hmW * hmH, BLUR = 3;
    const pxX = px => hmX0 + (px + 0.5) / hmW * (hmX1 - hmX0), pxZ = py => hmZ0 + (py + 0.5) / hmH * (hmZ1 - hmZ0);
    const inside = new Uint8Array(NPX), apDbm = APS.map(() => new Float32Array(NPX));
    function boxSum(src, horiz) {                  // ±BLUR px running sum along rows or columns
      const out = new Float32Array(NPX), [len, lines, step, jump] = horiz ? [hmW, hmH, 1, hmW] : [hmH, hmW, hmW, 1];
      for (let l = 0; l < lines; l++) for (let i = 0; i < len; i++) {
        let s = 0;
        for (let j = Math.max(0, i - BLUR); j <= Math.min(len - 1, i + BLUR); j++) s += src[l * jump + j * step];
        out[l * jump + i * step] = s;
      }
      return out;
    }
    let mapsReady = false;
    function computeMaps() {
      if (mapsReady) return;
      mapsReady = true;
      for (let py = 0, i = 0; py < hmH; py++) for (let px = 0; px < hmW; px++, i++) inside[i] = inFootprint(pxX(px), pxZ(py)) ? 1 : 0;
      const den = boxSum(boxSum(inside, true), false);
      APS.forEach((ap, k) => {
        const mw = new Float32Array(NPX);          // mW, footprint pixels only: the average never leaks in from outside
        for (let py = 0, i = 0; py < hmH; py++) for (let px = 0; px < hmW; px++, i++) if (inside[i]) mw[i] = 10 ** (rssiFromAp(ap, pxX(px), pxZ(py)) / 10);
        const num = boxSum(boxSum(mw, true), false);
        for (let i = 0; i < NPX; i++) apDbm[k][i] = inside[i] ? 10 * Math.log10(num[i] / den[i]) : -200;
      });
    }
    const dbmAt = (i, useAp2) => useAp2 ? Math.max(apDbm[0][i], apDbm[1][i]) : apDbm[0][i];

    // ---- What each level allows: usual rules of thumb (−67 dBm for video calls, −70 for browsing, −80 for a bare
    // connection that drops), not a standard; the grade names are what the Recomendaciones panel reads ----
    const BANDS = [[-67, 'Óptimo', 'videollamadas y streaming'], [-70, 'Bueno', 'navegar y mensajes'],
      [-80, 'Regular', 'lento, puede cortarse'], [-Infinity, 'Débil', 'sin servicio confiable']];
    const bandOf = v => BANDS.findIndex(b => v >= b[0]);
    const grade = v => BANDS[bandOf(v)][1];
    const RAMP = [[-50, 16, 185, 129], [-66, 34, 197, 94], [-69, 190, 200, 20], [-75, 245, 158, 11], [-80, 239, 96, 46], [-88, 220, 38, 38]];
    function rampRgb(dbm) {
      if (dbm >= RAMP[0][0]) return RAMP[0].slice(1);
      for (let i = 0; i < RAMP.length - 1; i++) {
        const a = RAMP[i], b = RAMP[i + 1];
        if (dbm >= b[0]) { const t = (a[0] - dbm) / (a[0] - b[0]); return [1, 2, 3].map(k => Math.round(a[k] + (b[k] - a[k]) * t)); }
      }
      return RAMP[RAMP.length - 1].slice(1);
    }
    const dbmTxt = v => String(Math.round(v)).replace('-', '−');
    $('redWifiLegend').innerHTML = BANDS.map(([lo, , words], i) => {
      const hi = i ? BANDS[i - 1][0] : 0, mid = i ? (lo === -Infinity ? hi - 6 : (hi + lo) / 2) : lo + 8;
      const range = !i ? `${dbmTxt(lo)} dBm o más` : lo === -Infinity ? `menos de ${dbmTxt(hi)}` : `${dbmTxt(hi)} a ${dbmTxt(lo)}`;
      return `<li><i style="background:rgb(${rampRgb(mid)})"></i><b>${range}</b> ${words}</li>`;
    }).join('');

    // ---- Each room is graded by the signal that 90 % of its floor gets (the 10th percentile of its map pixels), not by
    // its worst corner: one shadowed strip should not paint a whole room red ----
    function roomStats(useAp2) {
      computeMaps();
      return ROOM_BOUNDS.map(r => {
        const px0 = Math.ceil((r.x0 - hmX0) / (hmX1 - hmX0) * hmW - 0.5), px1 = Math.floor((r.x1 - hmX0) / (hmX1 - hmX0) * hmW - 0.5);
        const py0 = Math.ceil((r.z0 - hmZ0) / (hmZ1 - hmZ0) * hmH - 0.5), py1 = Math.floor((r.z1 - hmZ0) / (hmZ1 - hmZ0) * hmH - 0.5);
        const pts = [];
        for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) {
          const i = py * hmW + px;
          if (inside[i]) pts.push([dbmAt(i, useAp2), px, py]);
        }
        pts.sort((a, b) => a[0] - b[0]);
        const [v, px, py] = pts[Math.floor(0.1 * (pts.length - 1))], p10 = Math.round(v);
        const nWeak = pts.findIndex(p => p[0] >= BANDS[1][0]), [, wx, wy] = pts[Math.floor(Math.max(0, nWeak) / 2)];   // below −70: share and middle spot
        return { key: r.key, name: r.name, r, p10, grade: grade(p10), x: pxX(px), z: pxZ(py), weak: nWeak < 0 ? 1 : nWeak / pts.length, wx: pxX(wx), wz: pxZ(wy) };
      });
    }
    // Why a room (or a strip of it) is weak: the walls between the AP that serves that spot best and the spot itself
    const showWhy = s => s.p10 < BANDS[1][0] || s.weak >= 0.05;
    const WALL_WORDS = { ext: ['muro exterior con foil', 'muros exteriores con foil'], part: ['tabique o muro sin foil', 'tabiques o muros sin foil'],
      stone: ['muro con revestimiento de piedra', 'muros con revestimiento de piedra'], glass: ['vidrio', 'vidrios'] };
    function whyWeak(s, useAp2) {
      const all = s.p10 < BANDS[1][0], x = all ? s.x : s.wx, z = all ? s.z : s.wz;
      const ap = APS[useAp2 && rssiFromAp(APS[1], x, z) > rssiFromAp(APS[0], x, z) ? 1 : 0];
      const tally = { ext: 0, part: 0, stone: 0, glass: 0 }, d = Math.hypot(x - ap.x, z - ap.z);
      rssiFromAp(ap, x, z, tally);
      const walls = Object.keys(tally).filter(t => tally[t]).map(t => `${tally[t]} ${WALL_WORDS[t][tally[t] > 1 ? 1 : 0]} (−${tally[t] * WALL_DB[t]} dB)`);
      return `<b>${s.name}</b>: ${all ? 'su parte más floja' : `el ${Math.round(100 * s.weak)} % del piso baja de ${dbmTxt(BANDS[1][0])} dBm; esa zona`} queda a `
        + `${d.toFixed(1).replace('.', ',')} m ${ap.from}, ${walls.length ? `con ${walls.join(' + ')} en el medio` : 'sin muros en el medio: pesa la distancia'}.`;
    }
    // Rooms where a basic link is enough (the car, a phone passing by): the Recomendaciones panel flags them only
    // when even that fails
    const BASIC = new Set(['vestidor', 'bano_ppal', 'bano_serv', 'pasillo', 'lavadero', 'cochera', 'deck']);

    // ---- Map texture: the per-pixel colours, scaled ×4 with smoothing, plus the AP markers and each room's value ----
    const [loCanvas, loCtx] = sheet(hmW, hmH), SC = 4, [hmCanvas, hmCtx] = sheet(hmW * SC, hmH * SC);
    const PPM = hmW * SC / (hmX1 - hmX0), cx = x => (x - hmX0) * PPM, cz = z => (z - hmZ0) / (hmZ1 - hmZ0) * hmH * SC;   // ≈ 51 px per metre
    const hmTex = new THREE.CanvasTexture(hmCanvas);
    hmTex.colorSpace = THREE.SRGBColorSpace;
    hmTex.minFilter = hmTex.magFilter = THREE.LinearFilter;
    const hmGeo = new THREE.PlaneGeometry(hmX1 - hmX0, hmZ1 - hmZ0);
    const hmMesh = new THREE.Mesh(hmGeo, new THREE.MeshBasicMaterial({ map: hmTex, transparent: true, depthWrite: false, toneMapped: false }));
    hmMesh.rotation.x = -Math.PI / 2;
    hmMesh.position.set((hmX0 + hmX1) / 2, 0.055, (hmZ0 + hmZ1) / 2);
    hmMesh.renderOrder = 2;
    LAYERS.wifi.add(noPick(hmMesh));
    function pill(text, x, z, align, dot) {        // rounded white tag on the floor, text 0.28 m tall
      const g = hmCtx, h = 0.40 * PPM;
      g.font = `750 ${Math.round(0.28 * PPM)}px system-ui, "Segoe UI", Arial, sans-serif`;
      const w = g.measureText(text).width + (dot ? 0.42 : 0.2) * PPM, x0 = align === 'left' ? cx(x) : align === 'right' ? cx(x) - w : cx(x) - w / 2;
      g.fillStyle = 'rgba(255,255,255,0.88)';
      g.strokeStyle = 'rgba(20,43,59,0.45)';
      g.lineWidth = 2;
      g.beginPath();
      if (g.roundRect) g.roundRect(x0, cz(z) - h / 2, w, h, h / 2); else g.rect(x0, cz(z) - h / 2, w, h);
      g.fill();
      g.stroke();
      if (dot) { g.fillStyle = dot; g.beginPath(); g.arc(x0 + 0.2 * PPM, cz(z), 0.1 * PPM, 0, 7); g.fill(); }
      g.fillStyle = '#142b3b';
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.fillText(text, x0 + (dot ? 0.34 : 0.1) * PPM, cz(z) + 1);
    }

    // ---- Signal waves: rings run out from each AP across the map and dim as they cross walls, because each ring is weighted
    // by that AP's own estimated signal at every point. One shader plane (one draw call) over the heat map, redrawn at
    // ≤ 30 fps while the layer is open and the page was touched in the last 20 s; with reduced motion and in automated
    // captures it is a fixed frame, so the screenshot checks stay stable ----
    const sigData = new Uint8Array(NPX * 4), sigTex = new THREE.DataTexture(sigData, hmW, hmH);
    sigTex.minFilter = sigTex.magFilter = THREE.LinearFilter;
    const STILL = AUTOMATED || REDUCED_MOTION;
    const waveMat = new THREE.ShaderMaterial({
      uniforms: { uSig: { value: sigTex }, uTime: { value: STILL ? 2.2 : 0 }, uOn2: { value: 1 },
        uAp: { value: APS.map(a => new THREE.Vector2(a.x, a.z)) } },
      vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uSig; uniform float uTime, uOn2; uniform vec2 uAp[2]; varying vec2 vUv;
        float ring(vec2 p, vec2 ap, float s) {             // crests 1.8 m apart moving out at 1.4 m/s
          float d = distance(p, ap);
          return pow(0.5 + 0.5 * cos(6.2832 * (d - 1.4 * uTime) / 1.8), 10.0) * s * smoothstep(0.15, 0.6, d);
        }
        void main() {
          vec4 sig = texture2D(uSig, vUv);
          vec2 p = vec2(${hmX0.toFixed(2)} + vUv.x * ${(hmX1 - hmX0).toFixed(2)}, ${hmZ1.toFixed(2)} - vUv.y * ${(hmZ1 - hmZ0).toFixed(2)});
          float a = max(ring(p, uAp[0], sig.r), uOn2 * ring(p, uAp[1], sig.g)) * sig.b;
          if (a < 0.01) discard;
          gl_FragColor = vec4(1.0, 1.0, 1.0, 0.62 * a);
        }`,
      transparent: true, depthWrite: false,
    });
    // ---- Data pulses on the Cat6A runs, out from the rack to every outlet, AP and camera, on the rings' clock: the cable
    // materials brighten a crest every 2 m moving at 1.2 m/s (no extra meshes, no extra draw calls). Distance from the
    // rack = up the riser, then plan (Manhattan) distance + the drop; the runs are square and head away from the rack, so
    // it follows each cable except for a 22 cm jog back where a run leaves the x 13,48 trunk ----
    cableMat.onBeforeCompile = ap2Mat.onBeforeCompile = camMat.onBeforeCompile = sh => {
      sh.uniforms.uTime = waveMat.uniforms.uTime;
      sh.vertexShader = 'varying vec3 vNetW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvNetW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vNetW;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float netM = abs(vNetW.x - ${RACK.x.toFixed(2)}) + abs(vNetW.z - ${RACK.z.toFixed(2)});
        float netS = netM < 0.04 ? vNetW.y - ${RACK.top.toFixed(3)} : ${(cableY - RACK.top).toFixed(3)} + netM + abs(vNetW.y - ${cableY.toFixed(3)});
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.85 * pow(0.5 + 0.5 * cos(6.2832 * (netS - 1.2 * uTime) / 2.0), 8.0));`);
    };
    const waveMesh = new THREE.Mesh(hmGeo, waveMat);
    waveMesh.rotation.x = -Math.PI / 2;
    waveMesh.position.set((hmX0 + hmX1) / 2, 0.06, (hmZ0 + hmZ1) / 2);
    waveMesh.renderOrder = 3;
    LAYERS.wifi.add(noPick(waveMesh));
    let waveRaf = 0, waveT0 = 0, waveLast = 0, lastInput = 0;
    function waveStep(now) {
      waveRaf = 0;
      if (!plan.isActive() || !(LAYERS.wifi.visible || LAYERS.cables.visible) || document.hidden || now - lastInput > 20000) return;   // closed, both layers off or idle: stop
      if (now - waveLast > 33) { waveLast = now; waveMat.uniforms.uTime.value = (now - waveT0) / 1000; render(); }
      waveRaf = requestAnimationFrame(waveStep);
    }
    const kickWaves = () => {
      lastInput = performance.now();
      if (!STILL && !waveRaf && plan.isActive()) waveRaf = requestAnimationFrame(waveStep);
    };
    for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart', 'change']) addEventListener(ev, kickWaves, { passive: true });   // change: a layer switched back on

    $('redWifiNote').textContent = 'Cómo se calcula: modelo de interiores de varios muros (COST 231) a 5 GHz, solo de bajada (del router al equipo: '
      + 'el celular transmite con menos potencia, así que su subida es más débil que lo pintado). Supuestos, sin medición en obra: '
      + `router y AP de ${EIRP} dBm (falta el modelo del equipo); equipo fuera de gabinete metálico cerrado: dentro de uno pierde señal. `
      + `Toda la casa es steel frame: muro exterior con lana y foil ${WALL_DB.ext} dB; tabique o muro sin foil ${WALL_DB.part} dB, también el de la cochera `
      + `y el quincho, que no separa ambientes calefaccionados; donde ese muro y el lateral del asador llevan revestimiento fino de piedra (4 cm), `
      + `${WALL_DB.stone} dB: a la piedra con su pegamento se le da la atenuación del hormigón (ITU-R P.2040), y la piedra sola resta menos; vidrio DVH claro ${WALL_DB.glass} dB. `
      + 'Cada ambiente se califica por la señal que recibe el 90 % de su piso, no por su peor rincón. Los cortes de color son referencias habituales, '
      + 'no una norma: cada equipo responde distinto. El modelo va en línea recta y no suma rebotes: la sombra de un tramo de muro angosto '
      + '(una franja) sale más marcada que en la realidad. Muebles y personas restan unos dB más.';

    function updateWifiHeatmap() {
      computeMaps();
      const useAp2 = $('redAp2').checked;
      const img = loCtx.createImageData(hmW, hmH), data = img.data;
      for (let py = 0, i = 0; py < hmH; py++) for (let px = 0; px < hmW; px++, i++) {
        const o = i * 4, s = (hmH - 1 - py) * hmW * 4 + px * 4;   // the data texture runs bottom-up
        if (!inside[i]) { data[o + 3] = 0; sigData[s + 2] = 0; continue; }
        const [r, g, b] = rampRgb(dbmAt(i, useAp2));
        data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = 150;
        for (let k = 0; k < 2; k++) sigData[s + k] = Math.max(0, Math.min(255, (apDbm[k][i] + 85) / 40 * 255));   // −85 → 0, −45 → 1
        sigData[s + 2] = 255;
      }
      loCtx.putImageData(img, 0, 0);
      hmCtx.clearRect(0, 0, hmCanvas.width, hmCanvas.height);
      hmCtx.imageSmoothingEnabled = true;
      hmCtx.imageSmoothingQuality = 'high';
      hmCtx.drawImage(loCanvas, 0, 0, hmCanvas.width, hmCanvas.height);
      const stats = roomStats(useAp2);
      // each room's value under its name tag (05/33: names at the room centre, ~0.25 m each side); skipped where it won't fit
      for (const s of stats) if (s.r.x1 - s.r.x0 >= 1.4 && s.r.z1 - s.r.z0 >= 1.64) pill(`${dbmTxt(s.p10)} dBm`, (s.r.x0 + s.r.x1) / 2, (s.r.z0 + s.r.z1) / 2 + 0.62, 'center', `rgb(${rampRgb(s.p10)})`);
      APS.forEach((ap, k) => {
        if (k && !useAp2) return;
        hmCtx.fillStyle = '#ffffff'; hmCtx.strokeStyle = '#0f3d3a'; hmCtx.lineWidth = 0.05 * PPM;
        hmCtx.beginPath(); hmCtx.arc(cx(ap.x), cz(ap.z), 0.13 * PPM, 0, 7); hmCtx.fill(); hmCtx.stroke();
        pill(ap.label, ap.x + (ap.right ? 0.24 : -0.24), ap.z, ap.right ? 'left' : 'right');
      });
      hmTex.needsUpdate = sigTex.needsUpdate = true;
      waveMat.uniforms.uOn2.value = useAp2 ? 1 : 0;
      ap2Cable.visible = useAp2;
      for (const e of plan.entries) if (e.pt.isAp2) {
        e.badgeMat.opacity = useAp2 ? 1.0 : 0.30;
        e.stemMat.opacity = useAp2 ? 0.78 : 0.22;
      }
      const weak = stats.filter(showWhy), coch = stats.find(s => s.key === 'cochera');
      $('redWifiStats').innerHTML = '<p class="eh-wifi-h">Por ambiente: señal que recibe el 90 % del piso</p><div class="eh-wifi-rooms">'
        + stats.map(s => `<span><i style="background:rgb(${rampRgb(s.p10)})"></i>${s.name}</span><b>${dbmTxt(s.p10)}</b>`).join('') + '</div>'
        + weak.map(s => `<p class="eh-wifi-why">${whyWeak(s, useAp2)}</p>`).join('')
        + (coch && showWhy(coch) ? '<p class="eh-wifi-why">En la cochera, para el auto o un celular suele alcanzar: piden poco y muchos '
          + 'usan 2,4 GHz, que llega más lejos que los 5 GHz de este mapa. La cámara de la cochera va por cable.</p>' : '');
      waveT0 = performance.now();                  // the waves start from the APs
      kickWaves();
      render();
    }
    $('redAp2').addEventListener('change', updateWifiHeatmap);

    // ---- Security cameras (33h-seguridad.js, built after this file, calls setCams() once built and on each change of its
    // camera choice): each active one gets its own run from the rack, up the riser, along a camera trunk in the plenum 6 cm
    // East of the main one (x 13,48) to its row, across to its wall and down to it; a port in the patch panel and a PoE
    // port. The rack count follows: one patch panel port per run, one switch port per patch port plus the router, the
    // recorder and the alarm panel's communicator, SPARE free ports of each (ASSUMED) and the usual commercial sizes ----
    const SPARE = 2, SIZES = { patch: [12, 24, 48], sw: [8, 16, 24, 48] }, CAM_TRUNK = 13.54;
    const camRuns = new Map(), num0 = v => Math.round(v).toLocaleString('es-AR'), w1 = v => String(v).replace('.', ',');
    let camsOn = [];
    function rackCount() {
      const poe = NET_POINTS.filter(p => p.poeW), size = (k, n) => SIZES[k].find(s => s >= n) || n;
      const jacks = NET_POINTS.reduce((s, p) => s + (p.jacks || 0), 0) + camsOn.length, ports = jacks + 3;
      const poePorts = poe.length + camsOn.length, poeW = poe.reduce((s, p) => s + p.poeW, 0) + camsOn.reduce((s, c) => s + c.w, 0);
      return { cams: camsOn.length, jacks, ports, poePorts, poeW, have: RACK_EQ, spare: SPARE, patch: size('patch', jacks + SPARE), sw: size('sw', ports + SPARE),
        poeNeed: poePorts + SPARE, ok: jacks + SPARE <= RACK_EQ.patch && ports + SPARE <= RACK_EQ.sw && poePorts + SPARE <= RACK_EQ.sw };
    }
    plan.rack = rackCount();
    const hub = plan.entries.find(e => e.pt.code === 'HUB').group.userData.info, hubNotes = hub.notes.slice();
    plan.setCams = cams => {                        // [{ id, x, z, y, w (PoE W), on }]
      for (const c of cams) {
        if (!camRuns.has(c.id)) camRuns.set(c.id, run(LAYERS.camaras, [[RACK.x, RACK.z], [CAM_TRUNK, RACK.z], [CAM_TRUNK, c.z], [c.x, c.z]], c.y, camMat));
        camRuns.get(c.id).visible = c.on;
      }
      camsOn = cams.filter(c => c.on);
      const r = plan.rack = rackCount(), camW = camsOn.length ? camsOn[0].w : 0;
      const txt = `Rack, con las cámaras elegidas en Seguridad: llegan ${r.jacks} cables Cat6A al patch panel (${r.jacks - r.cams} de bocas de pared, `
        + `AP y videoportero, y ${r.cams} de cámaras) y hay ${r.poePorts} equipos PoE, que piden hasta ${num0(r.poeW)} W. Con ${SPARE} libres de reserva `
        + `(supuesto) hacen falta un patch panel de ${r.patch} bocas y un switch de ${r.sw} puertos (uno por boca más el router, el grabador y la `
        + `central de alarma: ${r.ports}) con ${r.poeNeed} PoE o más y ${num0(r.poeW)} W de PoE. Lo previsto, switch de ${RACK_EQ.sw} puertos PoE+ y `
        + `patch panel de ${RACK_EQ.patch}, ${r.ok ? 'alcanza' : 'no alcanza'}. Potencia por puerto según su clase PoE (supuesto hasta elegir los equipos): `
        + `${camW ? `cámaras ${w1(camW)} W y ` : ''}videoportero 15,4 W (IEEE 802.3af), AP 30 W (IEEE 802.3at).`;
      $('redRack').textContent = txt;
      hub.notes = [...hubNotes, txt];
      $('rc_camaras').textContent = `${r.cams} tr.`;
      render();
    };

    // Deterministic numbers for window.__casaSummary (33e-fan.js): each room's 90 % value with both access points on
    plan.summary = () => ({ redPoints: NET_POINTS.length, redCat6Runs: CAT6_ROUTES.length + camsOn.length, redPatchBocas: plan.rack.jacks,
      redWifiP10Dbm: Object.fromEntries(roomStats(true).map(s => [s.key, s.p10])) });
    // Values for the "Recomendaciones" panel (33g-recs.js), with the access points switched on in the HUD: every room where
    // video calls are expected, and the basic-use rooms only when even a basic link fails
    plan.facts = () => {
      const ap2 = $('redAp2').checked;
      return { ap2, rack: plan.rack, zones: roomStats(ap2).filter(s => !BASIC.has(s.key) || s.grade === 'Débil').map(({ name, p10, grade }) => ({ name, p10, grade })) };
    };
    return plan;
  })();
