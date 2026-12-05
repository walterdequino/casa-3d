  // ============================================================================
  // NETWORK PLAN (its own dock button and HUD, independent of the electrical plan): fibre drop from the box on the
  // pilar (L.M.) to the rack in Oficina Walter (ONT + main router + PoE switch), Cat6A runs in the ceiling plenum, PoE AP
  // and cameras, and an estimated 5 GHz Wi-Fi coverage map. Points are built by pointPlan() (33-elec.js).
  // ============================================================================
  const redPlan = (() => {
    const btn = $('btnRedPlan'), hud = $('redHud');

    // Rack on the west wall of Oficina Walter at +1,85 m: between the desk (north wall) and the shelf (z 16,58), clear of
    // door P3 (z 17,89-18,79) and window V4 (east wall); the UPS outlet is beside it (electrical plan, of2_ups)
    const RACK = { x: 13.70, z: 16.20, y: 1.85, top: 2.02 };
    const NET_POINTS = [
      {
        id: 'of2_hub', room: 'oficina2', cat: 'net', code: 'HUB', circ: 'NET',
        x: RACK.x, z: RACK.z, y: RACK.y, face: 'east', dx: 0.34, dz: 0.05, size: 0.58,
        box: [0.50, 0.34, 0.32],
        title: 'Rack de Red 6U · ONT Fibra + Router Wi-Fi 6/7 Principal',
        spec: 'ONT de fibra óptica + router Wi-Fi principal + switch PoE+ 8p 2,5G + patch panel 12p Cat6A · UPS en la toma de al lado',
        use: 'Núcleo de Internet y Wi-Fi de la casa, en el muro Oeste de la Oficina Walter a +1,85 m (entre el escritorio y la estantería, libre de la puerta P3 y la ventana V4) · la fibra llega desde la caja del pilar.'
      },
      {
        id: 'of1_rj45', room: 'oficina1', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 15.08, z: 12.60, y: 0.45, face: 'south', dx: 0.04, dz: 0.28,
        title: 'Doble Boca Red Cat6A Escritorio Daniela',
        spec: '2× RJ45 Cat6A F/UTP · 2,5/10 Gbps directo al rack de la Oficina Walter',
        use: 'Conexión cableada estable para puesto de trabajo y dock/impresora de red.'
      },
      {
        id: 'of2_rj45_desk', room: 'oficina2', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 15.22, z: 15.75, y: 0.65, face: 'south', dx: 0.14, dz: 0.46,
        title: 'Doble Boca Cat6A Escritorio Walter (2× PC)',
        spec: '2× RJ45 Cat6A F/UTP · 10 Gbps al rack de la misma oficina',
        use: 'Baja latencia cableada para ambas torres PC (tramo de ~2 m hasta el rack).'
      },
      {
        id: 'of2_rj45_tv', room: 'oficina2', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 15.72, z: 18.77, y: 1.15, face: 'north', dx: 0.12, dz: -0.26,
        title: 'Boca Cat6A TV 65" OLED / PlayStation 5',
        spec: 'RJ45 Cat6A F/UTP · cableado directo al rack de la oficina',
        use: 'Gaming online sin lag y streaming 4K HDR directo por cable.'
      },
      {
        id: 'dor_rj45', room: 'dormitorio', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 15.38, z: 12.42, y: 1.15, face: 'north', dx: 0.14, dz: -0.26,
        title: 'Boca Cat6A Detrás TV OLED 55" (Dormitorio)',
        spec: 'RJ45 Cat6A F/UTP · cableado directo al rack de la Oficina Walter',
        use: 'Streaming 4K estable en Smart TV.'
      },
      {
        id: 'com_ap2', room: 'comedor', cat: 'net', code: 'AP2', circ: 'NET',
        x: 12.90, z: 24.00, y: H - 0.03, face: 'ceil', dx: 0, dz: 0, size: 0.56,
        box: [0.22, 0.045, 0.22], isAp2: true,
        title: 'Punto de Acceso Wi-Fi 6/7 PoE Secundario (AP2 Mesh)',
        spec: 'Cat6A PoE+ desde el rack de la Oficina Walter · Montaje cielorraso +2,60 m (cero enchufe 220V)',
        use: 'Cobertura 5 GHz para Living, Comedor, Cocina, Quincho y Cochera (roaming automático Mesh).'
      },
      {
        id: 'est_rj45', room: 'estar', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 10.62, z: 28.83, y: 1.15, face: 'north', dx: 0.02, dz: -0.58,
        title: 'Doble Boca Cat6A Estar (TV 65" OLED + Rack)',
        spec: '2× RJ45 Cat6A F/UTP · cableado directo desde el rack de la Oficina Walter',
        use: 'Smart TV 4K + consola / Apple TV / deco en rack flotante.'
      },
      {
        id: 'est_cam', room: 'estar', cat: 'net', code: 'CAM', circ: 'NET',
        x: 12.223, z: 29.35, y: 1.45, face: 'east', dx: 0.28, dz: 0.10,
        title: 'Portero Visor IP / Cámara Ingreso Puerta P1',
        spec: 'Cat6A PoE exterior IP65 · directo al switch PoE del rack (Oficina Walter)',
        use: 'Videoportero inteligente con apertura remota y monitoreo de acceso principal · en la cara Este del muro ala del ingreso, 35 cm al Sur del marco de P1 (frente al visitante).'
      },
      {
        id: 'coc_ev_net', room: 'cochera', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 18.72, z: 26.28, y: 1.25, face: 'south', dx: 0.22, dz: 0.34,
        title: 'Boca Cat6A Cámara IP Cochera (PoE)',
        spec: 'RJ45 Cat6A exterior · cableado directo desde el rack de la Oficina Walter',
        use: 'Cámara IP de seguridad de la cochera, alimentada por PoE desde el switch del rack.'
      },
      {
        id: 'fo_lm', room: 'exterior', cat: 'net', code: 'FO', circ: 'NET',
        x: 4.74, z: 33.52, y: groundAt(4.74, 33.52) + 0.62, face: 'south', dx: 0, dz: 0.40,
        box: [0.22, 0.28, 0.10],
        title: 'Caja de Acometida de Fibra Óptica (pilar sobre la L.M.)',
        spec: 'Caja estanca IP65 para la bajada del proveedor, debajo del medidor de luz · caño PEAD 32 mm enterrado a −0,50 m hasta la casa',
        use: 'Punto de entrega del proveedor: desde acá la fibra va enterrada hasta la esquina SO del Estar, sube por el muro al cielorraso y sigue hasta el ONT del rack de la Oficina Walter.'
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
      { id: 'c_coc',   pts: [[13.48, 24.00], [13.48, 26.28], [18.72, 26.28]], dropY: 1.25 },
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
      cats: ['net'], extra: ['wifi', 'cables', 'fibra'], onOpen: updateWifiHeatmap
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
    let ap2Cable = null;
    for (const r of CAT6_ROUTES) {
      const rg = new THREE.Group(), mat = r.isAp2 ? ap2Mat : cableMat;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1];
        pipe(rg, new THREE.Vector3(x0, cableY, z0), new THREE.Vector3(x1, cableY, z1), pipeGeo, mat);
        const j = new THREE.Mesh(jointGeo, mat);
        j.position.set(x1, cableY, z1);
        j.renderOrder = 9;
        rg.add(j);
      }
      const [ex, ez] = r.pts[r.pts.length - 1];
      if (r.dropY < cableY - 0.06) pipe(rg, new THREE.Vector3(ex, cableY, ez), new THREE.Vector3(ex, r.dropY, ez), dropGeo, mat);
      LAYERS.cables.add(noPick(rg));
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

    // ---- Wi-Fi 5 GHz coverage (y 0.055 m), an ESTIMATE from a multi-wall indoor model (ITU-R P.1238 site-specific /
    // COST 231): free-space loss at 5.5 GHz from 1 m (20·log10(5500) − 27.55 = 47.3 dB) + 20·log10(d) + a fixed loss per
    // wall crossed, by wall type (ASSUMED, no site survey): outer steel-frame wall with foil-faced wool 25 dB (the foil is
    // close to a metal sheet; order of ITU-R P.2109's "thermally-efficient" buildings), inner partition (metal studs +
    // plasterboard) 8 dB, clear double glazing 4 dB. Open doorways are free. Router / AP: 20 dBm EIRP. Downlink only: a
    // phone transmits with less power, so its uplink is weaker than the map. Furniture and people are not modelled.
    const EIRP = 20, L1M = 20 * Math.log10(5500) - 27.55, WALL_DB = { ext: 25, part: 8, glass: 4 };
    const AP1 = { x: RACK.x + 0.05, z: RACK.z };    // main router, in the rack
    const AP2 = { x: 12.90, z: 24.00 };             // PoE mesh AP, Comedor ceiling
    // Wall centrelines from the plan + the Quincho / Cochera solid wall (z 26.15)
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
    // A wall is a partition where both of its sides are inside the heated house; otherwise it is envelope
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
      return u >= 0 && u <= 1 ? t : 0;
    }
    function rssiFromAp(ap, x, z) {
      let loss = 0;
      for (const w of wifiWalls) {
        const t = segsIntersect(ap.x, ap.z, x, z, w[0], w[1], w[2], w[3]);
        if (!t) continue;
        if (w[4]) { loss += WALL_DB.glass; continue; }
        const px = ap.x + t * (x - ap.x), pz = ap.z + t * (z - ap.z), ox = w[1] === w[3] ? 0 : 0.35, oz = 0.35 - ox;
        loss += indoors(px + ox, pz + oz) && indoors(px - ox, pz - oz) ? WALL_DB.part : WALL_DB.ext;
      }
      return EIRP - L1M - 20 * Math.log10(Math.max(1, Math.hypot(x - ap.x, z - ap.z))) - loss;
    }
    const rssiAt = (x, z, useAp2) => useAp2 ? Math.max(rssiFromAp(AP1, x, z), rssiFromAp(AP2, x, z)) : rssiFromAp(AP1, x, z);
    function rssiToRgba(dbm) {                     // emerald (−42) → lime (−58) → amber (−67) → orange (−75) → crimson (−84)
      const stops = [[-42, 16, 185, 129, 148], [-58, 132, 204, 22, 138], [-67, 245, 158, 11, 142], [-75, 249, 115, 22, 150], [-84, 239, 68, 68, 156]];
      if (dbm >= stops[0][0]) return stops[0].slice(1);
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i], b = stops[i + 1];
        if (dbm >= b[0]) { const t = (a[0] - dbm) / (a[0] - b[0]); return a.slice(1).map((v, k) => Math.round(v + (b[k + 1] - v) * t)); }
      }
      return stops[stops.length - 1].slice(1);
    }
    const hmX0 = 8.15, hmX1 = 19.75, hmZ0 = 5.45, hmZ1 = 32.15, hmW = 148, hmH = 340;
    const [hmCanvas, hmCtx] = sheet(hmW, hmH);
    const hmTex = new THREE.CanvasTexture(hmCanvas);
    hmTex.colorSpace = THREE.SRGBColorSpace;
    hmTex.minFilter = hmTex.magFilter = THREE.LinearFilter;
    const hmMesh = new THREE.Mesh(new THREE.PlaneGeometry(hmX1 - hmX0, hmZ1 - hmZ0),
      new THREE.MeshBasicMaterial({ map: hmTex, transparent: true, depthWrite: false, toneMapped: false }));
    hmMesh.rotation.x = -Math.PI / 2;
    hmMesh.position.set((hmX0 + hmX1) / 2, 0.055, (hmZ0 + hmZ1) / 2);
    hmMesh.renderOrder = 2;
    LAYERS.wifi.add(noPick(hmMesh));
    function apRings(cx, cz, hex) {                // flat emission rings (y 0.064 m)
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
      for (const [r0, r1] of [[0.45, 0.52], [1.15, 1.21], [2.05, 2.10]]) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 36), mat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(cx, 0.064, cz);
        ring.renderOrder = 3;
        g.add(ring);
      }
      return noPick(g);
    }
    const ap2Rings = apRings(AP2.x, AP2.z, 0x0d9488);
    LAYERS.wifi.add(apRings(AP1.x, AP1.z, 0x9333ea), ap2Rings);
    $('redWifiNote').textContent = 'Estimación, no medición, y solo de bajada (router → equipo): el celular transmite con menos potencia, '
      + 'así que la subida es más débil que lo pintado. Modelo multipared de interiores (ITU-R P.1238 / COST 231) a 5,5 GHz, router y AP de 20 dBm (potencia supuesta). '
      + `Pérdida supuesta por cruce, sin ensayo en obra: muro exterior de steel frame con lana y foil de aluminio ${WALL_DB.ext} dB, `
      + `tabique interior ${WALL_DB.part} dB, vidrio DVH claro ${WALL_DB.glass} dB. Muebles y personas restan unos dB más.`;

    const ZONES = [['Privada (Of.1/2 · Dorm.)', [[15.0, 13.8], [15.0, 17.2], [15.0, 10.4]]],
      ['Social (Coc. · Com. · Estar)', [[10.5, 21.4], [10.8, 24.2], [10.5, 27.6]]], ['Quincho &amp; Cochera', [[15.5, 23.2], [16.5, 28.5]]]];
    // A zone is as good as its worst point (dBm are logarithmic: they are never averaged)
    const zoneMin = (pts, useAp2) => Math.round(Math.min(...pts.map(([x, z]) => rssiAt(x, z, useAp2))));
    const grade = v => v >= -58 ? 'Óptimo' : v >= -67 ? 'Bueno' : v >= -74 ? 'Regular' : 'Débil';
    function updateWifiHeatmap() {
      const useAp2 = $('redAp2').checked;
      const img = hmCtx.createImageData(hmW, hmH), data = img.data;
      for (let py = 0; py < hmH; py++) {
        const z = hmZ0 + (py + 0.5) / hmH * (hmZ1 - hmZ0);
        for (let px = 0; px < hmW; px++) {
          const x = hmX0 + (px + 0.5) / hmW * (hmX1 - hmX0), off = (py * hmW + px) * 4;
          if (!inFootprint(x, z)) { data[off + 3] = 0; continue; }
          const [r, g, b, a] = rssiToRgba(rssiAt(x, z, useAp2));
          data[off] = r; data[off + 1] = g; data[off + 2] = b; data[off + 3] = a;
        }
      }
      hmCtx.putImageData(img, 0, 0);
      hmTex.needsUpdate = true;
      ap2Rings.visible = ap2Cable.visible = useAp2;
      for (const e of plan.entries) if (e.pt.isAp2) {
        e.badgeMat.opacity = useAp2 ? 1.0 : 0.30;
        e.stemMat.opacity = useAp2 ? 0.78 : 0.22;
      }
      // Weakest point of each of the 3 zones
      $('redWifiStats').innerHTML = ZONES.map(([name, pts]) => { const v = zoneMin(pts, useAp2); return `<div><strong>${name}:</strong> punto más débil ${String(v).replace('-', '−')} dBm (${grade(v)})</div>`; }).join('');
      render();
    }
    $('redAp2').addEventListener('change', updateWifiHeatmap);

    // Deterministic numbers for window.__casaSummary (33e-fan.js): both access points on
    plan.summary = () => ({ redPoints: NET_POINTS.length, redCat6Runs: CAT6_ROUTES.length, redWifiPrivadaDbm: zoneMin(ZONES[0][1], true),
      redWifiSocialDbm: zoneMin(ZONES[1][1], true), redWifiQuinchoCocheraDbm: zoneMin(ZONES[2][1], true) });
    // Values for the "Recomendaciones" panel (33g-recs.js): each zone's weakest point with the access points switched on in the HUD
    plan.facts = () => { const ap2 = $('redAp2').checked; return { ap2, zones: ZONES.map(([name, pts]) => { const dbm = zoneMin(pts, ap2); return { name, dbm, grade: grade(dbm) }; }) }; };
    return plan;
  })();
