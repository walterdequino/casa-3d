    // 4H. PASILLO (7,6 m² · ~180 lx · 15 W LED)
    {
      const Z = ZONES.pasillo;
      for (const pz of [13.45, 15.55, 17.65, 19.55]) downlight(12.91, pz, H - 0.01, 'pasillo', false, 3, 1.4, 'Spot Trimless Pasillo');
      for (const pz of [13.90, 16.50, 19.00]) {
        Z.watts += 1;
        const stG = new THREE.Group();
        tagInfo(stG, { name: 'Baliza Embutida de Zócalo (Pasillo)', cat: 'Iluminación · Pasillo', w: 0.02, h: 0.07, d: 0.11, y0: 0.245, y1: 0.315, notes: ['Luz rasante de cortesía 1 W LED a +28 cm de piso'] });
        const sb = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.068, 0.105), fixMat); sb.position.set(13.39, 0.28, pz); stG.add(sb);
        const sl = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.085), Z.lensMat); sl.position.set(13.388, 0.265, pz); stG.add(sl);
        realView.add(stG);
        const sp = new THREE.Mesh(poolGeo, Z.poolMat); sp.position.set(13.05, 0.015, pz); sp.scale.setScalar(0.85);
        Z.group.add(noPick(sp));
      }
      addZoneLight('pasillo', 12.91, 2.25, 16.50, 0.85, 6.8);

      // Cerramiento Técnico de Azotea (+3,30 m) para Condensadoras Exteriores (4 Splits Inverter) — retirado de bordes, 100 % invisible desde calle y deck
      const hvacBlackMat = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.32, metalness: 0.78, envMapIntensity: 1.4 });
      const hvacVoidMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.85 });
      const hvacLedMat = new THREE.MeshBasicMaterial({ color: 0xcceeff });
      const roofHvacG = new THREE.Group();
      tagInfo(roofHvacG, {
        name: 'Cerramiento Técnico de Azotea — Condensadoras Inverter (×4)', cat: 'Climatización · Cubierta (+3,30 m)',
        w: 1.60, h: 0.72, d: 1.15, y0: 3.30, y1: 4.02,
        notes: [
          'Aloja en azotea las unidades exteriores Inverter (Splits de Living 5500–6000 fg, Dormitorio 3500 fg, Oficina Walter 3500 fg y Oficina Daniela 3500 fg)',
          'Cerramiento acústico de lamas horizontales en aluminio negro mate (1,60 × 1,15 × 0,72 m) retirado de todas las fachadas',
          'Cañerías embutidas por pleno de cubierta (+2,60..+3,30 m): 0 condensadoras visibles en fachadas Oeste ni Este'
        ]
      });
      const rx0 = 12.95, rz0 = 13.70, rw = 1.60, rd = 1.15, ry0 = 3.30, ry1 = 4.02;
      // Anti-vibration base rails + internal dark acoustic condenser silhouettes
      block(roofHvacG, hvacBlackMat, [rx0 + 0.06, rz0 + 0.14, rw - 0.12, 0.08, ry0, ry0 + 0.06], 0.4);
      block(roofHvacG, hvacBlackMat, [rx0 + 0.06, rz0 + rd - 0.22, rw - 0.12, 0.08, ry0, ry0 + 0.06], 0.4);
      block(roofHvacG, hvacVoidMat, [rx0 + 0.14, rz0 + 0.20, 0.58, 0.75, ry0 + 0.06, ry0 + 0.64], 0.5);
      block(roofHvacG, hvacVoidMat, [rx0 + 0.86, rz0 + 0.20, 0.60, 0.75, ry0 + 0.06, ry0 + 0.66], 0.5);
      // 4 matte-black corner posts + top coping frame
      for (const [px, pz] of [[rx0, rz0], [rx0 + rw - 0.05, rz0], [rx0, rz0 + rd - 0.05], [rx0 + rw - 0.05, rz0 + rd - 0.05]]) {
        block(roofHvacG, hvacBlackMat, [px, pz, 0.05, 0.05, ry0, ry1], 0.3);
      }
      block(roofHvacG, hvacBlackMat, [rx0, rz0, rw, 0.05, ry1 - 0.04, ry1], 0.4);
      block(roofHvacG, hvacBlackMat, [rx0, rz0 + rd - 0.05, rw, 0.05, ry1 - 0.04, ry1], 0.4);
      block(roofHvacG, hvacBlackMat, [rx0, rz0, 0.05, rd, ry1 - 0.04, ry1], 0.4);
      block(roofHvacG, hvacBlackMat, [rx0 + rw - 0.05, rz0, 0.05, rd, ry1 - 0.04, ry1], 0.4);
      // Horizontal architectural louver slats around all 4 sides
      for (let ly = ry0 + 0.09; ly < ry1 - 0.06; ly += 0.095) {
        block(roofHvacG, hvacBlackMat, [rx0 + 0.03, rz0, rw - 0.06, 0.025, ly, ly + 0.045], 0.4);
        block(roofHvacG, hvacBlackMat, [rx0 + 0.03, rz0 + rd - 0.025, rw - 0.06, 0.025, ly, ly + 0.045], 0.4);
        block(roofHvacG, hvacBlackMat, [rx0, rz0 + 0.03, 0.025, rd - 0.06, ly, ly + 0.045], 0.4);
        block(roofHvacG, hvacBlackMat, [rx0 + rw - 0.025, rz0 + 0.03, 0.025, rd - 0.06, ly, ly + 0.045], 0.4);
      }
      roofFixtures.add(roofHvacG);

      // Split Inverter Grafito 3500 fg en Oficina Daniela (Oficina 1) — igual que en Oficina Walter, montado sobre puerta P3 en pared Oeste
      const o1AcBodyMat = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.32, metalness: 0.42, envMapIntensity: 1.25 });
      const o1AcVentMat = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.58, metalness: 0.35 });
      buildSplitAC({
        id: 'oficina1', name: 'Aire Acondicionado Split Inverter Grafito 3500 fg (Oficina Daniela)', cat: 'Climatización · Oficina Daniela',
        cx: 13.559, cz: 15.14, y0: 2.20, w: 0.88, h: 0.29, d: 0.21,
        wallFace: 'east', bodyMat: o1AcBodyMat, ventMat: o1AcVentMat, ledMat: hvacLedMat, tempText: '23°',
        notes: [
          'Unidad interior Split Inverter Frío/Calor 3500 fg acabado grafito mate (88 × 29 × 21 cm) igual al de Oficina Walter',
          'Montado sobre puerta P3 en pared Oeste (z = 14,70..15,58 m · y = +2,20..2,49 m · 10 cm sobre marco P3 y 11 cm bajo cielorraso)',
          'Impulsión Oeste→Este con condensadora oculta en cerramiento técnico de azotea (fachadas limpias)'
        ]
      });
    }

