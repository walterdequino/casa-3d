  // ---- Rooftop solar PV: 8-10 panels on the north wing, hybrid inverter + LiFePO4 battery in a slatted technical cabinet
  // on the Lavadero's blind west wall, yield HUD ----
  // Plan metres as everywhere (x east, z south on the sheet; y up from the floor). "Plan north" (-z) is true NE (42°).
  // The monthly numbers come from an offline hourly model: PVGIS (EU JRC) hourly PV 2016-2023 at city-level coordinates
  // (-31.42, -64.50) for 15° facing the house's plan north, row shading of this layout, a load model calibrated on
  // 32-hvac.js (radiant floor + dual electric boiler, ACS tank and PV diverter), a 5,12 kWh LiFePO4 battery, zero export by
  // default (no bidirectional meter). STALE INPUT: that offline model assumed a 10 kW dual boiler with a 150 L indirect tank
  // and a 2 kW diverter element. The installer's quote (heatEquip() in 32-hvac.js) is a 20 kW heating-only boiler plus a
  // separate 1.500 W / 65 L electric water heater, and the model is not in this repo: the tables below are shown as
  // "calculadas con el supuesto anterior, pendientes de recalcular" (STALE) and only the live readout uses the new heater. The HUD only adds them up, in kWh; every assumption
  // is listed in its "Supuestos y fuentes" block. Everything 3D is InstancedMesh: few draw calls, and the static batcher
  // (34-startup.js) leaves instanced meshes alone, so the "Paneles solares" switch really hides all of it.
  const solarPlan = (() => {
    const btn = $('btnSolar'), hud = $('solarHud'), show = $('pvShow');
    const ox = world.position.x, oz = world.position.z;
    const fmt = (v, d = 0) => v.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
    const EQ = heatEquip(), DIV_KW = EQ.dhw.watts / 1000;   // the surplus now goes to the quoted water heater's element
    // Heat the heater can still take from surplus in a day: its useful volume from the 45 °C of use up to its maximum (kWh)
    const DIV_ROOM_KWH = EQ.dhw.usefulL * (EQ.dhw.maxC - 45) * 1.163 / 1000;
    const STALE = 'calculadas con el supuesto anterior (caldera 10 kW + tanque 150 L), pendientes de recalcular';
    const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

    // ---- Offline model results (kWh per month, Jan..Dec): heat = b caldera eléctrica dual (losa radiante + ACS), t splits +
    // termotanque eléctrico, n splits and no electric ACS. Load model calibrated on 32-hvac.js (see Supuestos). ----
    const LOAD = {                                        // whole house, no PV (AC for cooling included)
      b: [816, 741, 895, 1331, 2238, 2905, 3061, 2347, 1799, 1395, 913, 862],
      t: [793, 674, 654, 571, 628, 660, 686, 649, 628, 647, 703, 789],
      n: [672, 560, 522, 432, 471, 506, 527, 490, 481, 504, 576, 665],
    };
    const NIGHT = {                                       // 19-7 h share of LOAD
      b: [198, 219, 345, 607, 1089, 1444, 1517, 1170, 874, 629, 333, 242],
      t: [140, 128, 149, 174, 227, 258, 267, 240, 206, 183, 148, 144],
      n: [140, 128, 149, 174, 227, 258, 267, 240, 206, 183, 148, 144],
    };
    const PV1 = [89.1, 77.7, 74.5, 56.3, 50.5, 51.8, 54.8, 73.6, 76.6, 85.9, 91.0, 92.9];   // one 585 W panel, AC side
    // kWh per month for n panels, to the kWh as the offline model's other columns: the year is the sum of the months shown
    const genMonths = n => PV1.map(v => Math.round(v * n)), genYear = n => genMonths(n).reduce((s, v) => s + v, 0);
    const PVGIS_KWH_KWP = 1527;                           // PVGIS yield before row shading (offline model input, not recomputed here)
    // `${panels}${heat}${diverter}` -> 12 load (with diverted energy) + 12 surplus (exported, or lost with zero export) +
    // 12 imported + 12 battery-discharged + 12 sent to the ACS tank by the diverter.
    const SIM = {
      '8b0': [816, 741, 895, 1331, 2238, 2905, 3061, 2347, 1799, 1395, 913, 862, 55, 63, 73, 37, 5, 0, 0, 14, 58, 101, 115, 73, 170, 194, 384, 926, 1843, 2492, 2625, 1778, 1253, 820, 314, 203, 111, 101, 113, 72, 36, 12, 16, 59, 81, 96, 124, 113, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      '9b0': [816, 741, 895, 1331, 2238, 2905, 3061, 2347, 1799, 1395, 913, 862, 115, 119, 125, 69, 15, 1, 3, 37, 103, 162, 185, 138, 142, 172, 361, 902, 1803, 2442, 2573, 1729, 1222, 795, 294, 176, 118, 108, 121, 78, 45, 19, 23, 69, 86, 99, 127, 119, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      '10b0': [816, 741, 895, 1331, 2238, 2905, 3061, 2347, 1799, 1395, 913, 862, 189, 188, 187, 106, 31, 5, 8, 67, 154, 227, 265, 218, 127, 163, 349, 883, 1769, 2395, 2525, 1686, 1197, 775, 282, 163, 119, 108, 121, 82, 52, 28, 31, 78, 90, 101, 123, 120, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      '8b1': [820, 745, 899, 1333, 2238, 2905, 3061, 2348, 1803, 1402, 920, 866, 18, 25, 29, 12, 0, 0, 0, 1, 22, 48, 53, 30, 137, 159, 343, 902, 1838, 2492, 2625, 1767, 1220, 774, 258, 165, 111, 101, 107, 72, 36, 12, 16, 59, 81, 96, 113, 115, 45, 47, 54, 31, 5, 0, 0, 14, 46, 69, 71, 58],
      '9b1': [824, 748, 901, 1335, 2238, 2905, 3061, 2350, 1804, 1403, 922, 871, 52, 57, 63, 31, 3, 0, 0, 9, 53, 99, 112, 75, 85, 117, 304, 867, 1791, 2441, 2571, 1704, 1177, 741, 228, 121, 118, 106, 111, 79, 45, 19, 23, 69, 86, 98, 113, 118, 82, 77, 74, 50, 15, 1, 3, 32, 64, 81, 89, 96],
      '10b1': [826, 750, 903, 1336, 2239, 2905, 3062, 2351, 1805, 1403, 924, 873, 113, 110, 113, 60, 9, 0, 1, 28, 97, 159, 188, 146, 61, 94, 282, 840, 1749, 2390, 2518, 1651, 1146, 715, 216, 103, 119, 107, 113, 83, 52, 28, 31, 78, 89, 101, 113, 119, 106, 94, 85, 61, 26, 5, 8, 46, 73, 87, 96, 111],
      '8t0': [793, 674, 654, 571, 628, 660, 686, 649, 628, 647, 703, 789, 28, 41, 60, 64, 37, 23, 38, 112, 141, 163, 106, 51, 118, 103, 129, 194, 270, 278, 296, 185, 168, 136, 93, 108, 96, 89, 97, 83, 80, 92, 90, 114, 106, 112, 117, 110, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      '9t0': [793, 674, 654, 571, 628, 660, 686, 649, 628, 647, 703, 789, 62, 75, 98, 99, 71, 61, 77, 174, 201, 228, 166, 100, 65, 61, 94, 173, 253, 265, 281, 173, 152, 116, 63, 65, 117, 105, 111, 89, 85, 97, 96, 117, 110, 116, 123, 123, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      '10t0': [793, 674, 654, 571, 628, 660, 686, 649, 628, 647, 703, 789, 125, 130, 151, 139, 108, 103, 122, 239, 267, 302, 242, 171, 39, 40, 72, 158, 240, 256, 271, 165, 142, 104, 49, 43, 124, 111, 117, 94, 89, 101, 99, 120, 112, 116, 123, 126, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      '8n0': [672, 560, 522, 432, 471, 506, 527, 490, 481, 504, 576, 665, 75, 94, 128, 138, 126, 135, 148, 247, 253, 264, 189, 114, 46, 44, 66, 130, 203, 238, 249, 161, 134, 95, 50, 48, 117, 106, 116, 98, 99, 107, 106, 121, 113, 116, 120, 122, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      '9n0': [672, 560, 522, 432, 471, 506, 527, 490, 481, 504, 576, 665, 147, 159, 192, 186, 168, 183, 197, 317, 325, 345, 274, 194, 30, 31, 56, 122, 195, 234, 243, 158, 130, 90, 44, 36, 121, 110, 119, 101, 102, 108, 108, 121, 113, 116, 118, 123, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      '10n0': [672, 560, 522, 432, 471, 506, 527, 490, 481, 504, 576, 665, 229, 232, 262, 237, 213, 231, 247, 389, 398, 428, 361, 281, 24, 26, 51, 117, 190, 230, 238, 156, 127, 86, 40, 29, 121, 110, 119, 103, 104, 109, 110, 121, 114, 116, 118, 123, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    };
    // Mean hourly house load (kWh/h) on Dec / Mar / Jun days for the live readout, per heat option (no PV, no diverter)
    const DAY = {
      b: {
        summer: [0.22, 0.23, 0.24, 0.24, 0.26, 1.18, 0.28, 1.39, 0.57, 1.06, 1.78, 1.72, 2.51, 2.11, 2.92, 2.6, 1.44, 1.34, 0.53, 0.37, 2.81, 0.69, 0.83, 0.46],
        equinox: [0.52, 0.54, 0.56, 1.47, 0.61, 0.63, 0.64, 1.96, 0.91, 0.9, 1.43, 1.3, 2.03, 1.65, 3.41, 1.37, 1.19, 1.14, 0.45, 0.4, 3.07, 0.88, 1.06, 0.74],
        winter: [3.64, 3.72, 3.8, 3.86, 3.95, 4.0, 4.26, 5.85, 5.6, 5.51, 5.15, 4.02, 4.1, 4.35, 4.0, 2.88, 2.15, 2.5, 2.6, 2.99, 5.9, 3.64, 3.95, 4.43],
      },
      t: {
        summer: [0.1, 0.11, 0.11, 0.12, 0.13, 0.14, 0.14, 0.16, 0.4, 0.92, 1.65, 2.4, 3.22, 2.82, 3.65, 2.45, 1.38, 1.28, 0.46, 0.3, 1.81, 0.6, 0.73, 0.35],
        equinox: [0.14, 0.14, 0.15, 0.16, 0.17, 0.18, 0.18, 0.25, 0.36, 0.45, 1.06, 1.85, 2.62, 2.28, 3.16, 2.04, 1.02, 0.96, 0.26, 0.17, 1.76, 0.6, 0.76, 0.38],
        winter: [0.39, 0.4, 0.4, 0.41, 0.42, 0.43, 0.65, 0.5, 0.66, 0.78, 0.83, 1.42, 1.96, 1.51, 2.42, 1.43, 0.44, 0.78, 0.65, 0.74, 2.15, 1.03, 1.22, 0.38],
      },
      n: {
        summer: [0.1, 0.11, 0.11, 0.12, 0.13, 0.14, 0.14, 0.16, 0.4, 0.92, 1.65, 1.61, 2.42, 2.03, 2.85, 1.65, 1.38, 1.28, 0.46, 0.3, 1.81, 0.6, 0.73, 0.35],
        equinox: [0.14, 0.14, 0.15, 0.16, 0.17, 0.18, 0.18, 0.25, 0.36, 0.45, 1.06, 0.99, 1.77, 1.43, 2.31, 1.19, 1.02, 0.96, 0.26, 0.17, 1.76, 0.6, 0.76, 0.38],
        winter: [0.39, 0.4, 0.4, 0.41, 0.42, 0.43, 0.65, 0.5, 0.66, 0.78, 0.83, 0.39, 0.94, 0.48, 1.39, 0.41, 0.44, 0.78, 0.65, 0.74, 2.15, 1.03, 1.22, 0.38],
      },
    };

    // ---- Geometry: 2278 × 1134 × 30 mm panels in portrait, 15° tilt, rows 3,40 m apart (1,20 m clear) ----
    // North wing: two rows north of the rooftop condenser enclosure (19-pasillo.js: x 12,95-14,55, z 13,70-14,85, 0,72 m
    // high), one row 1,20 m south of it (its shadow is as long as a row's); 1,00 m off the north parapet, 0,50 m off the
    // west one, ≥ 0,4 m off the east gutters and the bathroom vent. A 10th panel only fits on the social wing (over the
    // Lavadero), 1 m clear of the main stack vent. Rows fill in this order: 8 = 3+3+2, 9 = 3+3+3, 10 = 3+3+3+1.
    const PW = 1.134, PL = 2.278, PT = 0.030, WP = 585, GAP = 0.02;
    const TILT = 15 * Math.PI / 180, PITCH = 3.40, LEG = 0.15;
    const ROWS = [{ x: 12.75, z: 6.95, k: 3 }, { x: 12.75, z: 10.35, k: 3 }, { x: 12.75, z: 16.05, k: 3 }, { x: 9.60, z: 18.67, k: 1 }];
    const DEP = PL * Math.cos(TILT), RISE = PL * Math.sin(TILT);
    const TOP = Math.max(...D.roof.map(r => r[5]));       // the viewer draws the roof as a block up to the parapet top
    const rowsOf = n => ROWS.map(r => { const k = Math.max(0, Math.min(r.k, n)); n -= k; return Object.assign({}, r, { k }); }).filter(r => r.k);
    const footprints = n => rowsOf(n).flatMap(r => Array.from({ length: r.k }, (_, c) => [r.x + c * (PW + GAP), r.z]));   // [x0, z0] per panel
    const strings = n => (n === 8 ? '4 + 4' : n === 9 ? '5 + 4' : '5 + 5');

    const arrayG = new THREE.Group(), equipG = new THREE.Group();
    roofView.add(arrayG);                                 // follows "Techo visible" (and the HVAC view, which opens the roof)
    realView.add(equipG);                                 // equipment only in the realistic view, like the furniture

    const pos = new THREE.Vector3(), scl = new THREE.Vector3(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), m4 = new THREE.Matrix4();
    const put = (mesh, i, x, y, z, sx, sy, sz, rx = 0) => {
      mesh.setMatrixAt(i, m4.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(rx, 0, 0)), scl.set(sx, sy, sz)));
    };
    const instanced = (geo, mat, max, cast = true) => {
      const m = new THREE.InstancedMesh(geo, mat, max);
      m.castShadow = cast; m.receiveShadow = true;
      m.frustumCulled = false;                            // instances spread far from the mesh origin
      return m;
    };

    // Panel: glass with 144 half-cut cells (6 × 24, split in two halves), black frame. The box's side faces sample the
    // frame border of the same texture, so a panel is one material and one draw call.
    const cellTex = (() => {
      const [c, g] = sheet(256, 512), f = 7, cw = (256 - 2 * f) / 6, ch = (512 - 2 * f - 6) / 24;
      g.fillStyle = '#141619'; g.fillRect(0, 0, 256, 512);
      g.fillStyle = '#2a3341'; g.fillRect(f, f, 256 - 2 * f, 512 - 2 * f);
      for (let r = 0; r < 24; r++) for (let k = 0; k < 6; k++) {
        g.fillStyle = (r + k) % 2 ? '#0c1422' : '#0e1727';
        g.fillRect(f + k * cw + 1, f + r * ch + (r >= 12 ? 6 : 0) + 1, cw - 2, ch - 2);
      }
      g.strokeStyle = 'rgba(150, 165, 185, 0.16)'; g.lineWidth = 1;
      for (let k = 0; k < 6; k++) for (let b = 1; b < 4; b++) {
        const x = Math.round(f + k * cw + b * cw / 4) + 0.5;
        g.beginPath(); g.moveTo(x, f); g.lineTo(x, 512 - f); g.stroke();
      }
      return texture(c);
    })();
    const panelGeo = new THREE.BoxGeometry(PW, PT, PL);
    for (let i = 0; i < 24; i++) if (Math.floor(i / 4) !== 2) panelGeo.attributes.uv.setXY(i, 0.008, 0.5);   // only +y shows cells
    const panelMat = new THREE.MeshStandardMaterial({ map: cellTex, roughness: 0.2, metalness: 0.15, envMapIntensity: 1.3 });
    const alumMat = new THREE.MeshStandardMaterial({ color: 0xb8bdc2, roughness: 0.38, metalness: 0.7 });
    const panels = instanced(panelGeo, panelMat, 10);
    const frames = instanced(unitBox, alumMat, 70);
    const panelG = new THREE.Group(), frameG = new THREE.Group(), trayG = new THREE.Group();
    panelG.add(panels); frameG.add(frames);
    arrayG.add(panelG, frameG, trayG);

    // DC cable tray: along the north wing's west parapet, across the Lavadero roof to its west parapet, where the cables go
    // down inside the steel-frame wall (metal conduit) into the technical cabinet: nothing on the facade. Well clear of the
    // quincho flue and of the main stack vent (11,70, 21,00). Last piece: jumper to the 10th panel's front edge.
    const TRAY_X = 12.50, TRAY_Z = 18.04, DROP_X = 8.50, DROP_Z = 18.96;
    const tray = boxes(trayG, alumMat, [
      [TRAY_X, 7.10, 0.12, TRAY_Z + 0.12 - 7.10, TOP + 0.03, TOP + 0.09, 0x9aa1a8],
      [DROP_X, TRAY_Z, TRAY_X - DROP_X, 0.12, TOP + 0.03, TOP + 0.09, 0x9aa1a8],
      [DROP_X, TRAY_Z + 0.12, 0.12, DROP_Z - TRAY_Z - 0.12, TOP + 0.03, TOP + 0.09, 0x9aa1a8],
      [ROWS[3].x + PW / 2 - 0.06, TRAY_Z + 0.12, 0.12, ROWS[3].z - TRAY_Z - 0.12, TOP + 0.03, TOP + 0.09, 0x9aa1a8],
    ]);

    function layout(n) {
      let p = 0, f = 0;
      for (const { x: x0, z: zf, k: cols } of rowsOf(n)) {
        const x1 = x0 + cols * (PW + GAP) - GAP;
        for (let c = 0; c < cols; c++) put(panels, p++, x0 + c * (PW + GAP) + PW / 2, TOP + LEG + RISE / 2 + 0.016, zf + DEP / 2, 1, 1, 1, -TILT);   // panelGeo is already full size
        for (const s of [0.2, 0.8]) put(frames, f++, (x0 + x1) / 2, TOP + LEG + RISE * s - 0.02, zf + DEP * s, x1 - x0, 0.035, 0.04);
        const nT = cols + 1;                              // triangles every ~1,1 m: slope member, rear leg, front leg, base
        for (let k = 0; k < nT; k++) {
          const x = x0 + 0.12 + (x1 - x0 - 0.24) * k / (nT - 1);
          put(frames, f++, x, TOP + LEG + RISE / 2 - 0.06, zf + DEP / 2, 0.04, 0.04, PL * 0.98, -TILT);
          put(frames, f++, x, TOP + (LEG + RISE * 0.98 - 0.06) / 2, zf + DEP * 0.98, 0.04, LEG + RISE * 0.98 - 0.06, 0.04);
          put(frames, f++, x, TOP + (LEG - 0.06) / 2, zf + DEP * 0.02, 0.04, LEG - 0.06, 0.04);
          put(frames, f++, x, TOP + 0.015, zf + DEP / 2, 0.05, 0.03, DEP);
        }
      }
      panels.count = p; frames.count = f; tray.count = n > 9 ? 4 : 3;
      panels.instanceMatrix.needsUpdate = frames.instanceMatrix.needsUpdate = true;
      const kwp = n * WP / 1000;
      tagInfo(panelG, {
        name: `Generador fotovoltaico · ${n} × ${WP} W (${fmt(kwp, 2)} kWp)`, cat: 'Energía Solar · Techo', h: LEG + RISE, y0: TOP, y1: TOP + LEG + RISE,
        notes: [
          `Paneles N-type TOPCon de 144 medias celdas, ${WP} W · 2278 × 1134 × 30 mm · ~31 kg (ej. Jinko JKM585N-72HL4)`,
          `Mirando hacia el fondo del lote (NE geográfico, 42°) a 15°: ${fmt(kwp * PVGIS_KWH_KWP)} kWh/año sin sombras según PVGIS (JRC, ${fmt(PVGIS_KWH_KWP)} kWh/kWp) y ${fmt(genYear(n))} con las sombras de filas y cargas del modelo (−${fmt((1 - genYear(n) / (kwp * PVGIS_KWH_KWP)) * 100, 1)} %)`,
          'Por qué acá: el ala Norte es el paño más grande y sin sombras (al Norte no hay nada más alto); la chimenea del quincho queda al Sur del arreglo',
          `Filas cada ${fmt(PITCH, 2)} m (1,20 m libres) · 1,00 m libre de la carga Norte y 0,50 m de la Oeste · ≥ 0,4 m de la ventilación del baño y de la canaleta Este`,
          'Dos filas al Norte del cerramiento de condensadoras y una 1,20 m al Sur (su sombra es como la de una fila), dejando paso de mantenimiento alrededor',
          ...(n > 9 ? ['El 10º panel no entra en el ala Norte: va en el ala social, sobre el Lavadero, a 1 m de la ventilación principal'] : []),
          `Strings ${strings(n)} en los 2 MPPT del inversor (Voc ≈ ${Math.round(Math.ceil(n / 2) * 52.7 * 1.09)} V a −10 °C con 52,7 V por panel de la hoja de datos del panel de ejemplo: supuesto a verificar con el panel comprado; máx. 500 V)`,
          ...(n < 10 ? [`Un string de 4 paneles baja a unos ${Math.round(4 * 42.52 * (1 - 0.0029 * 45))} V con el panel a 70 °C, justo por debajo de los 150 V mínimos del inversor: en las horas de calor puede rendir menos. Con 10 paneles (5 + 5) no pasa. A confirmar con el instalador`] : []),
          'En el visor el techo es un bloque hasta el borde de las cargas (+3,30 m); en obra los soportes apoyan sobre la chapa, 0,3–0,6 m más abajo, y asoman poco sobre las cargas',
        ],
      });
      // Share of each interior room's ceiling under the panels (plan footprint): read by the HVAC sim via rm.pvShade
      for (const rm of ROOM_BOUNDS) {
        let a = 0;
        for (const [x0, z0] of footprints(n)) a += Math.max(0, Math.min(x0 + PW, rm.x1) - Math.max(x0, rm.x0)) * Math.max(0, Math.min(z0 + DEP, rm.z1) - Math.max(z0, rm.z0));
        cover[rm.key] = a / ((rm.x1 - rm.x0) * (rm.z1 - rm.z0));
      }
    }
    // Under a panel the sheet is in shade and does not see the night sky: its sol-air excess over the air drops ~70 %
    // (assumption, in line with Dominguez, Kleissl & Luvall 2011, Solar Energy 85: 2244-2255). A getter keeps the HVAC sim
    // in step with the switch and the panel count however they change (restore, reset, clicks).
    const PV_ROOF_CUT = 0.7, cover = {};
    for (const rm of ROOM_BOUNDS) Object.defineProperty(rm, 'pvShade', { get: () => (show.checked ? PV_ROOF_CUT * (cover[rm.key] || 0) : 0) });
    tagInfo(frameG, {
      name: 'Estructura triangular de aluminio a 15°', cat: 'Energía Solar · Techo', y0: TOP, y1: TOP + LEG + RISE,
      notes: [
        'Aluminio anodizado (tipo CHIKO): triángulos cada ~1,1 m + 2 rieles horizontales por fila con grampas',
        '15° y no 30°: a 30° se gana menos de 2 % al año pero sube la carga de viento, la sombra entre filas y la altura sobre las cargas; con ≥ 10° la lluvia limpia el vidrio',
        'Fijación a los cordones superiores de las cerchas (cada 0,60 m) con bulón + arandela EPDM y sellador, sobre la cresta de la chapa: verificar viento con CIRSOC 102',
        'Con la chapa a 3° hacia el Este, los triángulos se nivelan con la pata trasera',
      ],
    });
    tagInfo(trayG, {
      name: 'Bandeja portacables FV (corriente continua)', cat: 'Energía Solar · Techo', y0: TOP, y1: TOP + 0.09,
      notes: [
        'Bandeja galvanizada perforada con tapa (UV) · 2 strings en cable solar 6 mm² H1Z2Z2-K con conectores MC4 + tierra de 6 mm²',
        'Corre junto a la carga Oeste del ala Norte, cruza el techo del Lavadero y entra por la carga Oeste con prensacables: baja embutida en caño metálico por el muro de steel frame hasta la casilla técnica · ~21 m por string (estimado)',
        'Lejos del tiraje del quincho y de la ventilación cloacal (cable de CC junto a un conducto caliente, nunca)',
      ],
    });

    // ---- Equipment: a closed technical cabinet ("casilla técnica") on the Lavadero's blind west wall (stone face x 8,275,
    // z 17,63-20,46), the house's service side. Out of sight from the street, the entrance, the Cochera, the deck (behind the
    // Lavadero's NW corner), the quincho and the social rooms; the TP hangs just behind the same wall (~8 m of AC cable).
    // ≥ 0,9 m from the Lavadero's V2 window (IRC R328.4 / NFPA 855), clear of the water main (z 20,40), the west steps and the
    // planter terraces. Inside, as the Deye manual asks: inverter on the wall with 0,5 m free around and over/under it,
    // battery cabinet below it, TS beside the battery under the DC drop. The doors show open while the solar HUD is open.
    const CX0 = 7.66, CX1 = 8.27, CZ0 = 18.66, CZ1 = 20.21, CZM = (CZ0 + CZ1) / 2;
    const gs = [[CX0, CZ0], [CX1, CZ0], [CX0, CZ1], [CX1, CZ1]].map(([x, z]) => groundAt(x, z));
    const YB = Math.max(...gs) + 0.10, YT = YB + 2.45, YI = YB + 1.25;  // cabinet floor (concrete base 10 cm over the lawn), top, inverter bottom
    const IZ = CZM - 0.183, BZ = CZM - 0.25, TZ = 18.76;               // north edges (z) of the inverter, battery and TS
    const equipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.25 });
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x67d3ff });
    const casG = new THREE.Group(), invG = new THREE.Group(), batG = new THREE.Group(), tsG = new THREE.Group();
    equipG.add(casG, invG, batG, tsG);
    boxes(casG, equipMat, [
      [CX0 - 0.04, CZ0 - 0.04, CX1 - CX0 + 0.04, CZ1 - CZ0 + 0.08, Math.min(...gs) - 0.05, YB, 0x8c8880],   // concrete base
      [CX0, CZ0, CX1 - CX0, CZ1 - CZ0, YB, YB + 0.04, 0x1b1d21],                                         // floor pan
      [CX0, CZ0, CX1 - CX0, 0.03, YB, YT, 0x1b1d21],                                                      // matte black sides
      [CX0, CZ1 - 0.03, CX1 - CX0, 0.03, YB, YT, 0x1b1d21],
      [CX0 - 0.08, CZ0 - 0.04, CX1 - CX0 + 0.08, CZ1 - CZ0 + 0.08, YT, YT + 0.05, 0x1b1d21],             // cap with drip edge
    ]);
    // Two door leaves of lapacho slats (as the Cochera's ceiling and slat panel) on two rails, ~40 % open for air. A box
    // [x, s, w, ds, y0, y1] is in leaf terms (s from the hinge); open = swung 90° outwards about the hinge.
    const leafL = (CZ1 - CZ0 - 0.06) / 2 - 0.004, shut = [], open = [];
    for (const [zh, sg] of [[CZ0 + 0.03, 1], [CZ1 - 0.03, -1]]) {
      const parts = [[CX0, 0, 0.02, leafL, YB + 0.10, YB + 0.17], [CX0, 0, 0.02, leafL, YT - 0.13, YT - 0.06]];
      for (let k = 0; k < 10; k++) parts.push([CX0 - 0.035, 0.012 + k * (leafL - 0.07) / 9, 0.035, 0.046, YB + 0.06, YT - 0.02]);
      for (const [x, s, w, ds, y0, y1] of parts) {
        shut.push([x, sg > 0 ? zh + s : zh - s - ds, w, ds, y0, y1]);
        open.push([CX0 - s - ds, sg > 0 ? zh - CX0 + x : zh + CX0 - x - w, ds, w, y0, y1]);
      }
    }
    const doorsShut = boxes(casG, pergMat, shut), doorsOpen = boxes(casG, pergMat, open);
    doorsOpen.visible = false;
    for (const m of [
      boxes(invG, equipMat, [
        [CX1 - 0.237, IZ, 0.237, 0.366, YI, YI + 0.59, 0xe8ebee],                // body 366 × 590 × 237 mm
        [CX1 - 0.243, IZ + 0.03, 0.006, 0.306, YI + 0.30, YI + 0.52, 0x2a2f35],  // front band
        [CX1 - 0.21, IZ + 0.04, 0.16, 0.29, YI - 0.03, YI, 0x3a3f45],            // connector strip
        [CX1 - 0.02, IZ + 0.06, 0.02, 0.25, YI + 0.59, YI + 0.62, 0x7b8086],     // wall bracket
      ]),
      boxes(invG, screenMat, [[CX1 - 0.247, IZ + 0.13, 0.004, 0.11, YI + 0.40, YI + 0.47]]),
      boxes(batG, equipMat, [
        [CX1 - 0.48, BZ + 0.02, 0.46, 0.46, YB + 0.04, YB + 0.12, 0x2a2d31],    // plinth
        [CX1 - 0.50, BZ, 0.50, 0.50, YB + 0.12, YB + 0.66, 0xc7ccd1],           // ventilated steel cabinet (the module is IP20)
        ...[0.24, 0.31, 0.38, 0.45, 0.52].map(y => [CX1 - 0.504, BZ + 0.05, 0.004, 0.40, YB + y, YB + y + 0.014, 0x5f666d]),   // weather louvres
        [CX1 - 0.504, BZ + 0.18, 0.004, 0.14, YB + 0.57, YB + 0.61, 0x1d6f3a],  // status label
      ]),
      boxes(tsG, equipMat, [
        [CX1 - 0.12, TZ, 0.12, 0.28, YB + 0.80, YB + 1.18, 0xdfe3e6],           // TS enclosure
        [CX1 - 0.124, TZ + 0.03, 0.004, 0.22, YB + 0.95, YB + 1.10, 0x39424c],  // window over the breakers
        [CX1 - 0.07, TZ + 0.08, 0.032, 0.032, YB + 1.18, YT, 0x8d939a],         // DC from the roof (down inside the wall)
        [CX1 - 0.07, TZ + 0.20, 0.032, 0.032, YB + 1.18, YT, 0x8d939a],         // AC to the TP (through the wall, Lavadero ceiling)
        [CX1 - 0.07, TZ + 0.28, 0.032, IZ + 0.10 - TZ - 0.28, YB + 1.05, YB + 1.082, 0x8d939a],   // TS -> inverter
        [CX1 - 0.07, IZ + 0.10, 0.032, 0.032, YB + 1.05, YI - 0.03, 0x8d939a],
        [CX1 - 0.07, CZM + 0.08, 0.032, 0.032, YB + 0.66, YI - 0.03, 0x8d939a], // inverter -> battery
      ]),
    ]) m.castShadow = false;
    tagInfo(casG, {
      name: 'Casilla técnica solar · puertas de listones de lapacho', cat: 'Energía Solar · Casilla técnica', w: CZ1 - CZ0, h: YT + 0.05 - YB, d: CX1 - CX0, y0: YB, y1: YT + 0.05,
      notes: [
        'Por qué acá: muro ciego del Lavadero sobre el lateral Oeste, el lado de servicio · no se ve desde la calle ni el ingreso, la cochera, el deck (queda detrás de la esquina del Lavadero), el quincho ni el comedor',
        '1,55 × 0,61 × 2,45 m · chapa galvanizada negra mate sobre base de hormigón (+10 cm del césped), visera con goterón y dos puertas de listones de lapacho, como el cielorraso y el panel varillado de la cochera, con malla mosquitero detrás',
        'Ventila sola: ~40 % del frente abierto entre listones, el aire entra abajo y sale arriba bajo la visera; los listones dan sombra (mira al NO, sol de tarde)',
        'Cables cortos y ocultos: CC por la bandeja del techo y embutida en el muro (~21 m por string, estimado) · CA al TP, del otro lado del mismo muro (~8 m, estimado)',
        'Con el panel «Energía Solar» abierto las puertas se muestran abiertas para ver los equipos',
      ],
    });
    tagInfo(invG, {
      name: 'Inversor híbrido 5 kW · Deye SUN-5K-SG05LP1-EU-SM2', cat: 'Energía Solar · Casilla técnica', w: 0.366, h: 0.59, d: 0.237, y0: YI, y1: YI + 0.59,
      notes: [
        'Monofásico 5 kW (5,5 kVA) · FV máx. 8 kW · 2 MPPT 150–425 V · eficiencia 97,6 % · IP65 · 26,8 kg',
        'Inyección cero (sin trámite EPEC ni medidor bidireccional): modo «Zero Export To CT» con la pinza CT en la fase de la acometida, en el TP, flecha hacia el inversor · «Solar Sell» apagado · «Zero-export Power» 20–100 W (manual Deye SUN-3.6~10K-SG05LP1-EU, §3.7 y §5.7)',
        'Por qué: sin medidor bidireccional, muchos medidores electrónicos suman como consumo la energía que sale a la red (se cobraría) · con la pinza la casa no exporta y el sobrante con batería llena se pierde (o va al termotanque eléctrico)',
        'La protección anti-isla (IEC 62116) sigue activa en cualquier modo: si se corta la red, se separa de ella y solo alimenta su salida de respaldo (LOAD) · en este plano esa salida no tiene nada conectado: todos los circuitos cuelgan del TP, así que en un corte la casa queda sin energía aunque haya sol y batería · para tener respaldo (heladera, router, luces, bomba de agua) hace falta un tablero de cargas críticas en esa salida: el plano eléctrico lo dibuja como propuesta (TCC, junto al TP), todavía sin circuitos asignados',
        `Puerto GEN como «Smart Load» (manual §5.10): con la batería llena y sobrante de sol puede habilitar el termotanque eléctrico (${fmt(DIV_KW, 1)} kW, on/off) · a confirmar con el instalador: el termotanque tiene control electrónico propio y no toda forma de cortarle la alimentación le sirve; un derivador proporcional no es compatible sin consultar al fabricante`,
        'Suministro trifásico (por la caldera): este Deye es monofásico y compensa solo su fase; para cero inyección en las 3 fases, medidor trifásico CHNT/Eastron por RS485 o un híbrido trifásico (Deye SG04LP3)',
        'Certificado IEC 62109-1/2, IEC 61727, IEC 62116 y VDE-AR-N 4105: si más adelante se tramita Usuario-Generador (Ley 27.424 / Ley 10.604) solo hay que habilitar la venta',
        'En la casilla técnica del muro Oeste del Lavadero (ciego, en piedra, lado de servicio), a la sombra y sin lluvia · 0,5 m libres a los costados, arriba y abajo y 1 m al frente con las puertas abiertas (manual Deye SG05LP1, instalación) · su ventilador suena hacia el Lavadero, no hacia los dormitorios',
      ],
    });
    tagInfo(batG, {
      name: 'Batería LiFePO4 5,12 kWh · Deye SE-G5.1 Pro', cat: 'Energía Solar · Casilla técnica', w: 0.50, h: 0.62, d: 0.50, y0: YB + 0.04, y1: YB + 0.66,
      notes: [
        '51,2 V · 100 Ah · 4,61 kWh útiles (90 %) · 6000 ciclos · garantía 10 años / 16 MWh · módulo 445 × 133 × 430 mm, 45 kg',
        'El módulo es IP20 y el manual Deye pide interior, sin sol directo, lejos del calor y ventilado: va en un gabinete metálico con rejillas antilluvia, sobre zócalo, dentro de la casilla · carga 0–55 °C, descarga −20–55 °C',
        'Temperatura: la casilla mira al NO (sol de tarde), pero los listones le dan sombra y el aire circula de abajo hacia arriba: en los picos de verano queda unos grados sobre la sombra (~40 °C, estimado) · en invierno el BMS no carga bajo 0 °C',
        'Seguridad del litio (IRC R328.4 / NFPA 855; AS/NZS 5139): fuera de dormitorios y ambientes habitables, contra un muro incombustible y a ≥ 0,9 m de puertas y ventanas (la V2 del Lavadero queda a ~1,4 m) · nunca en el entretecho, que la chapa negra recalienta',
        'Uso: carga con el excedente del mediodía y lo devuelve a la noche; reserva 10 % (en un corte solo sirve si se concreta el tablero de cargas críticas, TCC del plano eléctrico)',
        'Se puede sumar un 2º módulo más adelante (apilable)',
      ],
    });
    tagInfo(tsG, {
      name: 'Tablero Solar (TS) · protecciones CC y CA', cat: 'Energía Solar · Casilla técnica', w: 0.28, h: 0.38, d: 0.12, y0: YB + 0.80, y1: YB + 1.18,
      notes: [
        'CC: seccionador 2 × string 1000 V + DPS CC tipo 2 · un string por MPPT: sin fusibles (con strings en paralelo, gPV de 25 A según la hoja de datos del panel de ejemplo; lo define el instalador) · batería: interruptor CC 125 A',
        'CA: térmica 2 × 32 A + diferencial 30 mA clase A + DPS CA tipo 2 hacia el TP del Lavadero (~8 m estimados de 6 mm²: atraviesa el muro y va por el cielorraso; caída < 1 %) · puesta a tierra propia',
        'Sin medidor bidireccional: el inversor trabaja con inyección cero (pinza CT en el TP) · si algún día se tramita Usuario-Generador, EPEC coloca el bidireccional en el pilar de la L.M.',
        'En la casilla, al costado de la batería y debajo de la bajada de CC, que llega embutida en caño metálico por el muro desde la bandeja del techo',
        'Instalador matriculado (registro Ley 10.281) con certificado de instalación apta por CiDi',
      ],
    });

    // ---- State, persistence ----
    const KEY = storeKey('solar');
    // heat: b caldera eléctrica dual (default) / t splits + termotanque / n splits sin ACS eléctrica · div: surplus to the ACS
    // tank (only with the boiler) · inj: surplus injected to the grid (off: zero export). Fields saved by older versions are ignored.
    let n = 10, heat = 'b', div = true, inj = false, active = false;
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && [8, 9, 10].includes(s.n)) n = s.n;
      if (s && ['b', 't', 'n'].includes(s.heat)) heat = s.heat;
      if (s && typeof s.div === 'boolean') div = s.div;
      if (s && typeof s.inj === 'boolean') inj = s.inj;
    } catch (e) { /* storage blocked */ }
    const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ n, heat, div, inj })); } catch (e) { /* storage blocked */ } };
    const divOn = () => div && heat === 'b';

    // ---- Annual numbers for the current choice ----
    function year(o = { n, heat, div: divOn(), inj }) {
      const sim = SIM[`${o.n}${o.heat}${+o.div}`], part = (a, i) => a.slice(12 * i, 12 * i + 12);
      const gen = genMonths(o.n), load = part(sim, 0);                 // the model's load: with the diverter, its energy included
      const exp = part(sim, 1), imp = part(sim, 2), batt = part(sim, 3), dv = part(sim, 4);
      const sum = a => a.reduce((s, v) => s + v, 0), G = sum(gen), L = sum(load), E = sum(exp), I = sum(imp);
      return { gen, load, exp, imp, G, L, E, I, D: sum(dv), B: sum(batt), self: (G - E) / G, autarky: 1 - I / L, night: sum(batt) / sum(NIGHT[o.heat]) };
    }

    // ---- Instant PV from the viewer's sun (clear sky) and a typical clear day for the battery ----
    const BAT = 5.12, PCS = 5.0;                          // kWh nominal (51,2 V × 100 Ah); it cycles between 10 % and 100 %: 4,61 kWh usable
    function pvNow(h, kwp) {
      const sp = solarPos(h, season);
      if (sp.el <= 0.02) return 0;
      const s = Math.sin(sp.el), am = 1 / (s + 0.50572 * Math.pow(sp.el * 180 / Math.PI + 6.07995, -1.6364));
      const dni = 1361 * 1.04 * Math.pow(0.7, Math.pow(am, 0.678));                  // Meinel clear sky, +4 % at ~650 m
      const poa = dni * Math.max(0, sp.vec.y * Math.cos(TILT) - sp.vec.z * Math.sin(TILT)) + 0.1 * dni * (1 + Math.cos(TILT)) / 2;
      const ta = { summer: 30, equinox: 20, winter: 9 }[season] + { summer: 6, equinox: 6, winter: 5 }[season] * Math.sin((h - 9.5) * Math.PI / 12);
      return Math.min(PCS, kwp * poa / 1000 * 0.86 * (1 - 0.0029 * (ta + 0.03 * poa - 25)));   // 14 % losses, −0,29 %/°C
    }
    function live() {
      const kwp = n * WP / 1000;
      const loadAt = h => DAY[heat][season][h];
      let soc = 0.5 * BAT, socAt = 0;
      const hNow = Math.min(23, Math.floor(sunHour));
      for (let pass = 0; pass < 2; pass++) for (let h = 0; h < 24; h++) {     // 2nd pass starts where the 1st day ended
        if (pass && h === hNow) socAt = soc;
        const net = pvNow(h + 0.5, kwp) - loadAt(h);
        soc = net > 0 ? Math.min(BAT, soc + Math.min(net, 2.5) * 0.95) : Math.max(0.1 * BAT, soc - Math.min(-net, 2.5) / 0.95);
      }
      const pv = pvNow(sunHour, kwp), load = loadAt(hNow);
      let net = pv - load, bat = 0;
      if (net > 0 && socAt < BAT * 0.999) bat = Math.min(net, 2.5);
      else if (net < 0 && socAt > BAT * 0.101) bat = -Math.min(-net, 2.5);
      net -= bat;
      const dv = net > 0 && divOn() ? Math.min(net, DIV_KW) : 0;   // diverter: up to the water heater's element (assumes it has room)
      return { pv, load, bat, dv, grid: net - dv, soc: socAt / BAT };
    }

    // ---- HUD ----
    const kw = v => `${fmt(Math.abs(v), 1)} kW`;
    const SEASON_TXT = { summer: 'verano (21 dic)', equinox: 'equinoccio (21 mar)', winter: 'invierno (21 jun)' };
    function renderLive() {
      if (!active) return;
      const L = live();
      $('solarNowWhen').textContent = `${fmtHour(sunHour)} · ${SEASON_TXT[season]}`;
      const cells = [
        ['Paneles', kw(L.pv), L.pv > 0.05 ? 'gen' : ''],
        ['Casa', kw(L.load), ''],
        ['Batería', L.bat > 0.05 ? `▲ carga ${kw(L.bat)}` : L.bat < -0.05 ? `▼ entrega ${kw(L.bat)}` : (L.soc > 0.99 ? 'llena' : 'en espera'), L.bat < -0.05 ? 'out' : L.bat > 0.05 ? 'gen' : ''],
        ['Red', L.grid < -0.05 ? `▼ toma ${kw(L.grid)}` : [L.dv > 0.05 ? `→ ACS ${kw(L.dv)}` : '', L.grid > 0.05 ? (inj ? `▲ inyecta ${kw(L.grid)}` : `✕ se pierde ${kw(L.grid)}`) : ''].filter(Boolean).join(' · ') || '—', L.grid < -0.05 ? 'out' : ''],
      ];
      $('solarNow').innerHTML = cells.map(([k, v, c]) => `<div class="sl-cell ${c}"><small>${k}</small><strong>${v}</strong></div>`).join('')
        + `<div class="sl-soc" role="meter" aria-label="Carga de la batería" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(L.soc * 100)}"><i style="width:${Math.round(L.soc * 100)}%"></i><span>Batería ${Math.round(L.soc * 100)} % · día despejado típico</span></div>`;
    }
    function chartSvg(Y) {
      const W = 258, H = 116, L = 28, B = 14, T = 6, cw = (W - L) / 12, bw = 7;
      const max = Math.ceil(Math.max(...Y.gen, ...Y.load) / 250) * 250, y = v => T + (H - T - B) * (1 - v / max);
      let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="slChT slChD"><title id="slChT">Generación solar y consumo por mes, en kWh</title>`
        + `<desc id="slChD">Genera ${fmt(Y.G)} kWh al año y la casa consume ${fmt(Y.L)} kWh. La tabla «Mes a mes» tiene los valores.</desc>`;
      for (const v of [max / 2, max]) s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="sl-grid"/><text x="${L - 3}" y="${y(v) + 3}" text-anchor="end">${fmt(v)}</text>`;
      s += `<line x1="${L}" x2="${W}" y1="${y(0)}" y2="${y(0)}" class="sl-axis"/>`;
      for (let m = 0; m < 12; m++) {
        const x = L + m * cw + (cw - 2 * bw - 2) / 2;
        s += `<rect x="${x}" y="${y(Y.gen[m])}" width="${bw}" height="${y(0) - y(Y.gen[m])}" rx="2" class="sl-gen"><title>${MES[m]}: genera ${fmt(Y.gen[m])} kWh</title></rect>`
          + `<rect x="${x + bw + 2}" y="${y(Y.load[m])}" width="${bw}" height="${y(0) - y(Y.load[m])}" rx="2" class="sl-load"><title>${MES[m]}: consume ${fmt(Y.load[m])} kWh</title></rect>`
          + `<text x="${x + bw + 1}" y="${H - 3}" text-anchor="middle">${MES[m][0]}</text>`;
      }
      return s + '</svg>';
    }
    function renderHud() {
      const Y = year(), kwp = n * WP / 1000;
      for (const b of hud.querySelectorAll('[data-pvn]')) b.setAttribute('aria-pressed', +b.dataset.pvn === n);
      $('solarHeat').value = heat; $('solarDiv').checked = div; $('solarDiv').disabled = heat !== 'b'; $('solarInj').checked = inj;
      hud.querySelector('.eh-sub').textContent = inj ? 'Propuesta · híbrido con inyección a la red de EPEC' : 'Propuesta · híbrido con inyección cero (sin medidor bidireccional)';
      hud.querySelectorAll('thead th')[1].textContent = inj ? 'Genera' : 'Puede generar';
      hud.querySelectorAll('thead th')[3].textContent = inj ? 'Inyecta' : 'Se pierde';
      $('solarKwp').textContent = `${fmt(kwp, 2)} kWp`;
      $('solarSys').innerHTML = [
        `🔆 ${n} × ${WP} W N-type · ${fmt(kwp, 2)} kWp · 15° hacia el fondo (NE)`,
        `🔌 Inversor híbrido Deye 5 kW · ${inj ? 'inyecta a la red (trámite y medidor EPEC)' : 'inyección cero, sin trámite'}`,
        `🔥 ${HEAT_TXT[heat]}${divOn() ? ' · sobrante al termotanque' : ''}`,
        '🔋 Batería LiFePO4 5,12 kWh (4,6 útiles)',
      ].map(t => `<div>${t}</div>`).join('');
      const k = [
        [inj ? 'Genera' : 'Puede generar', `${fmt(Y.G)} kWh/año`], ['Consume', `${fmt(Y.L)} kWh/año`],
        ['Autoconsumo', `${fmt(Y.self * 100)} %`], [inj ? 'Inyecta' : 'Se pierde', `${fmt(Y.E)} kWh/año`],
      ];
      $('solarKpis').innerHTML = k.map(([a, b]) => `<div class="sl-kpi"><small>${a}</small><strong>${b}</strong></div>`).join('');
      $('solarCover').textContent = `Cubre el ${fmt(Y.autarky * 100)} % del consumo · la batería cubre el ${fmt(Y.night * 100)} % de la noche`
        + (divOn() ? ` · ${fmt(Y.D)} kWh/año del sobrante calientan el agua` : '') + (inj ? '' : ` · de los ${fmt(Y.G)} kWh/año que podría generar aprovecha ${fmt(Y.G - Y.E)} y se pierden ${fmt(Y.E)} (${fmt(Y.E / Y.G * 100)} %)`)
        + (heat === 'b' ? '' : ' · ojo al comparar: esta opción calefacciona solo los ambientes en uso, la caldera mantiene toda la casa a 22 °C (no es el mismo confort)');
      $('solarCaveat').textContent = (heat === 'b' ? `Ojo: las tablas por mes y por año de esta opción están ${STALE}. Hoy el presupuesto es una caldera de ${EQ.boiler.kw} kW solo para la losa y un termotanque eléctrico aparte de ${EQ.dhw.usefulL} L útiles y ${fmt(DIV_KW, 1)} kW${divOn() ? `: el sobrante que puede guardar por día baja a unos ${fmt(DIV_ROOM_KWH, 1)} kWh (de 45 a ${EQ.dhw.maxC} °C), así que los ${fmt(Y.D)} kWh/año «al agua» son un techo` : ''}. ` : '')
        + 'Los valores por mes salen de un modelo horario precalculado: acá solo se suman. El inversor es monofásico y con inyección cero compensa solo su fase (L1); '
        + 'no consta que el modelo separe fases y dos tercios de la caldera trifásica quedan en las otras dos: el autoconsumo es un techo, salvo medidor trifásico por RS485 o un híbrido trifásico.';
      $('solarChart').innerHTML = chartSvg(Y);
      $('solarRows').innerHTML = MES.map((mm, m) => `<tr><td>${mm}</td><td>${fmt(Y.gen[m])}</td><td>${fmt(Y.load[m])}</td><td>${fmt(Y.exp[m])}</td><td>${fmt(Y.imp[m])}</td></tr>`).join('')
        + `<tr><td>Año</td><td>${fmt(Y.G)}</td><td>${fmt(Y.L)}</td><td>${fmt(Y.E)}</td><td>${fmt(Y.I)}</td></tr>`;
      hud.querySelector('.sl-notes').innerHTML = NOTES.map(t => `<li>${t}</li>`).join('');
      renderLive();
    }
    const HEAT_OPT = { b: 'Caldera (losa) + termotanque', t: 'Splits + termotanque', n: 'Splits, ACS no eléctrica' };
    const HEAT_TXT = { b: `Caldera eléctrica ${EQ.boiler.kw} kW (losa radiante) + termotanque eléctrico ${EQ.dhw.nominalL} L`, t: 'Splits + termotanque eléctrico', n: 'Splits, ACS no eléctrica' };
    const NOTES = [
      `Caldera + termotanque: las tablas por mes y por año de esta opción están ${STALE}. El presupuesto del instalador es una caldera de ${EQ.boiler.kw} kW solo calefacción y un termotanque eléctrico de ${EQ.dhw.usefulL} L útiles y ${fmt(DIV_KW, 1)} kW. La energía anual de calefacción casi no depende de la potencia de la caldera (es resistiva: entrega lo que la casa pierde), pero sí cambian el agua caliente, lo que el sobrante solar puede guardar (≈ ${fmt(DIV_ROOM_KWH, 1)} kWh por día contra ≈ ${fmt(150 * 20 * 1.163 / 1000, 1)} del tanque de 150 L) y los picos de potencia. El «Ahora» sí usa el termotanque nuevo.`,
      'Los números por mes y por año salen de un modelo horario precalculado fuera del visor (PVGIS + consumo + batería): acá solo se suman, no se recalculan si cambian la casa o los hábitos.',
      'Fases: el suministro es trifásico (por la caldera) y el inversor monofásico con inyección cero solo compensa el consumo de su fase. No consta que el modelo precalculado separe fases: con la caldera repartida en las tres, el autoconsumo real puede ser menor.',
      'Generación: PVGIS (Centro Común de Investigación de la UE), datos horarios 2016–2023, coordenadas de la ciudad, 15° mirando hacia el fondo del lote (NE), 14 % de pérdidas del sistema, −' + fmt((1 - genYear(10) / (10 * WP / 1000 * PVGIS_KWH_KWP)) * 100, 1) + ' % por sombras entre filas y cargas.',
      'Consumo: 2 personas con teletrabajo, cocina de inducción (como el plano eléctrico), splits inverter para refrescar calibrados con la simulación de Aires, heladera inverter, red, bomba ½ HP, luces LED.',
      'Supuesto anterior (el de las tablas): caldera dual con losa radiante en toda la casa a 22 °C todo el día (con el contrapiso no conviene cortar de noche), modelo horario con las pérdidas de la simulación de Aires (≈ 300 W/K), ganancias de sol e internas (ISO 13790), EPS 50 mm bajo los caños con su pérdida a tierra, rendimiento 99 % + bomba 45 W; quincho abierto sábados y domingos de 8 a 16 h de abril a octubre; ACS 50 L por persona a 45 °C en un interacumulador de 150 L (1,3 kWh/día de pérdidas).',
      'Splits + termotanque: calefacción con los splits a 22 °C solo en ambientes en uso; termotanque eléctrico con timer de 11 a 16 h. La comparación con la caldera no es pareja: la losa mantiene toda la casa a 22 °C todo el día, así que la diferencia de consumo mezcla el equipo con el hábito.',
      'Inyección cero (por defecto): el inversor limita la generación con la pinza CT del tablero; lo que sobra con la batería llena se pierde y no se acredita. Derivador (en las tablas, supuesto anterior): resistencia de 2 kW en el tanque de ACS hasta 65 °C con el sobrante, control proporcional.',
      'Con inyección (trámite Usuario-Generador y medidor bidireccional) el sobrante va a la red en lugar de perderse. El visor no muestra valores en dinero.',
      'El «Ahora» usa un día despejado típico de cada estación (invierno 9 ± 5 °C); el panel de Clima usa un día frío de diseño (5,2 ± 3,8 °C): no son el mismo día.',
      'A confirmar con el instalador: la generación se escala por panel sin recorte del inversor (5,85 kWp sobre 5 kW) y la corriente de los paneles por MPPT no está verificada contra las hojas de datos.',
    ];
    // Controls built here (shell.html keeps the .sl-opts container): heat option, diverter, injection
    hud.querySelector('.sl-opts').insertAdjacentHTML('afterbegin', `<label>Calefacción y ACS <select id="solarHeat">${Object.entries(HEAT_OPT).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>`
      + '<label><input id="solarDiv" type="checkbox"> Sobrante solar al termotanque eléctrico</label>'
      + '<label><input id="solarInj" type="checkbox"> Inyección a red (requiere trámite y medidor EPEC)</label>');
    function setCount(v) {
      n = v; store();
      layout(n);
      renderer.shadowMap.needsUpdate = true;
      if (hvacSim.isActive()) hvacSim.recompute();
      renderHud();
      render();
    }
    function setActive(on) {
      on = !!on;
      if (active === on) return;
      if (on) closeOverlays(solarPlan);
      active = on;
      doorsShut.visible = !on; doorsOpen.visible = on;   // the cabinet opens only while its HUD is open
      renderer.shadowMap.needsUpdate = true;
      render();
      hud.hidden = !on;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on);
      if (on) {
        if (!show.checked) { show.checked = true; apply(); }
        renderHud();
      }
    }
    const fly = (p, t) => flyTo(new THREE.Vector3(p[0] + ox, p[1], p[2] + oz), new THREE.Vector3(t[0] + ox, t[1], t[2] + oz), 'orbit', 700);

    layout(n);
    // The switch can change without an event (saved view restored, Reset): sync visibility right before every frame
    const prevBeforeRender = scene.onBeforeRender;
    scene.onBeforeRender = (...a) => { arrayG.visible = equipG.visible = show.checked; prevBeforeRender(...a); };
    show.addEventListener('change', () => {
      renderer.shadowMap.needsUpdate = true;
      if (hvacSim.isActive()) hvacSim.recompute();
      apply();
    });
    btn.addEventListener('click', () => setActive(!active));
    for (const id of ['btnElecPlan', 'btnRedPlan', 'btnHvacSim', 'btnAguaPlan', 'reset']) { const b = $(id); if (b) b.addEventListener('click', () => setActive(false), true); }
    $('solarClose').addEventListener('click', () => setActive(false));
    for (const b of hud.querySelectorAll('[data-pvn]')) b.addEventListener('click', () => setCount(+b.dataset.pvn));
    $('solarHeat').addEventListener('change', e => { heat = e.target.value; store(); renderHud(); });
    $('solarDiv').addEventListener('change', e => { div = e.target.checked; store(); renderHud(); });
    $('solarInj').addEventListener('change', e => { inj = e.target.checked; store(); renderHud(); });
    $('solarRoofView').addEventListener('click', () => {
      if (!$('roof').checked) { $('roof').checked = true; apply(); }
      fly([21.0, 13.5, 1.5], [14.5, 3.4, 12.5]);
    });
    $('solarEquipView').addEventListener('click', () => {
      if (!$('real').checked) transitionVisualMode(true, false);
      fly([4.9, groundAt(4.9, 21.4) + 1.6, 21.4], [CX0, YB + 1.2, CZM]);
    });
    document.addEventListener('casa:sun', () => { if (active) renderLive(); });      // the hour or the season changed (27)

    // Deterministic numbers for window.__casaSummary (33e-fan.js): option B as proposed (10 panels, boiler, diverter, zero export)
    const summary = () => {
      const Y = year({ n: 10, heat: 'b', div: true, inj: false });
      return { solarKwp: 10 * WP / 1000, solarGenKwh: Y.G, solarUsedKwh: Y.G - Y.E, solarLostKwh: Y.E, solarLoadKwh: Y.L, solarImportKwh: Y.I,
        solarSelfPct: 100 * Y.self, solarCoverPct: 100 * Y.autarky };
    };
    // Values for the "Recomendaciones" panel (33g-recs.js): the year for the choice made in this HUD
    const facts = () => { const Y = year(); return { panels: n, kwp: n * WP / 1000, inj, heat, G: Y.G, L: Y.L, lost: inj ? 0 : Y.E, I: Y.I, cover: Y.autarky, stale: heat === 'b', staleTxt: STALE }; };
    return { setActive, isActive: () => active, setCount, summary, facts };
  })();
