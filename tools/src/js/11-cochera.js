    // 3C. COCHERA DOBLE — UPGRADE ARQUITECTÓNICO INTEGRAL (6,00 × 5,68 m · h = 2,56 m)
    // Cielorraso listonado lapacho + 2 líneas LED empotradas + cenefa LED frontal + mueble taller/guardado Oeste + Wallbox EV + topes + rejilla drenaje + placa dirección LED + maceteros escultóricos
    {
      const Z = ZONES.cochera;
      const cgLapachoMat = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.52, 0.52), color: 0x5d3e27, roughness: 0.48, envMapIntensity: 0.85 });
      const cgBlackMat   = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.32, metalness: 0.80, envMapIntensity: 1.45 });
      const cgAnthraMat  = new THREE.MeshStandardMaterial({ color: 0x26292f, roughness: 0.46, metalness: 0.52, envMapIntensity: 1.15 });
      const cgGraniteMat = new THREE.MeshStandardMaterial({ color: 0x1f2124, roughness: 0.24, metalness: 0.14, envMapIntensity: 1.35 });
      const cgSteelMat   = new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.30, metalness: 0.86, envMapIntensity: 1.65 });
      const cgRubberMat  = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.88, metalness: 0.05 });
      const cgReflectMat = new THREE.MeshStandardMaterial({ color: 0xdca03a, emissive: 0x6a4208, emissiveIntensity: 0.35, roughness: 0.32, metalness: 0.3 });
      const cgEvLedMat   = new THREE.MeshBasicMaterial({ color: 0x4de6b0 });
      const cgPotMat     = new THREE.MeshStandardMaterial({ color: 0x4b4d52, roughness: 0.82, envMapIntensity: 0.42 });
      const cgSoilMat    = new THREE.MeshStandardMaterial({ color: 0x352b22, roughness: 0.96 });
      const cgLeaf1Mat   = new THREE.MeshStandardMaterial({ color: 0x4c6244, roughness: 0.72, envMapIntensity: 0.42 });
      const cgLeaf2Mat   = new THREE.MeshStandardMaterial({ color: 0x687c5a, roughness: 0.70, envMapIntensity: 0.42 });
      const cgAdd = (mesh, parent) => { mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };

      // 1) Cielorraso Arquitectónico con Dos Fajas de Listones de Madera Lapacho + 2 Líneas LED Continuas 48V (roofFixtures)
      Z.watts += 28;
      const soffitG = new THREE.Group();
      tagInfo(soffitG, {
        name: 'Cielorraso Listonado de Madera Lapacho + Líneas LED (Cochera)', cat: 'Diseño · Cochera',
        w: 5.10, h: 0.055, d: 5.20, y0: LOW - 0.052, y1: LOW,
        notes: [
          'Dos fajas arquitectónicas de listones de lapacho (1,44 × 5,20 m c/u) alineadas sobre ambas bahías vehiculares',
          'Flanqueadas por 2 perfiles LED lineales empotrados 3000K (2 × 14 W = 28 W) + cenefa frontal LED',
          'Jerarquiza la cochera desde la calle y genera continuidad cálida con el panel varillado y el Quincho'
        ]
      });
      for (const [bx0, bx1] of [[14.32, 15.76], [17.34, 18.78]]) {
        block(soffitG, cgBlackMat, [bx0, 26.52, bx1 - bx0, 5.20, LOW - 0.014, LOW - 0.002], 0.5);
        for (let sx = bx0 + 0.03; sx <= bx1 - 0.06; sx += 0.095) {
          block(soffitG, cgLapachoMat, [sx, 26.54, 0.052, 5.16, LOW - 0.052, LOW - 0.014], 0.8);
        }
      }
      // Two recessed matte-black architectural linear LED channels between & beside wood bands
      for (const lx of [15.86, 17.24]) {
        block(soffitG, cgBlackMat, [lx - 0.022, 26.56, 0.044, 5.10, LOW - 0.026, LOW - 0.002], 0.4);
        const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 5.04), Z.lensMat);
        ledStrip.position.set(lx, LOW - 0.028, 29.11);
        soffitG.add(ledStrip);
        const pFloor = new THREE.Mesh(poolGeo, Z.poolMat); pFloor.position.set(lx, 0.018, 29.11); pFloor.scale.set(1.85, 1, 5.2);
        Z.roofGroup.add(noPick(pFloor));
      }
      roofFixtures.add(soffitG);
      // Warm architectural front-fascia soffit grazing LED along the 6,00 m entrance beam
      cutLed(13.66, 31.92, 19.44, 31.92, LOW - 0.02, 0, -1, 0.55, 'cochera', 2.2);

      // 2) Estación de Carga Inteligente Wallbox EV / Híbrido (Muro Norte bahía Este · x = 18.18..18.54, y = 1.05..1.48)
      const wbG = new THREE.Group();
      tagInfo(wbG, {
        name: 'Cargador Inteligente Wallbox EV / Híbrido 7,4 kW (Cochera)', cat: 'Equipamiento · Cochera',
        w: 0.34, h: 0.44, d: 0.14, y0: 1.04, y1: 1.48,
        notes: [
          'Estación de carga mural monofásica/trifásica (7,4–11 kW) con cuerpo negro mate y aro LED de estado',
          'Ubicada en bahía Este detrás de la Peugeot 3008 (67 cm de despeje al paragolpes trasero)',
          'Incluye soporte portacable lateral y manguera Tipo 2 enrollada prolijamente'
        ]
      });
      block(wbG, cgBlackMat, [18.18, 26.254, 0.24, 0.095, 1.06, 1.44], 0.5);
      block(wbG, cgAnthraMat, [18.205, 26.348, 0.19, 0.016, 1.09, 1.41], 0.4);
      const wbRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.006, 10, 28), cgEvLedMat);
      wbRing.position.set(18.30, 1.29, 26.368); wbG.add(wbRing);
      // Side cable holster + neatly coiled charging cable
      block(wbG, cgBlackMat, [18.45, 26.254, 0.09, 0.10, 1.15, 1.32], 0.4);
      for (let c = 0; c < 3; c++) {
        const coil = cgAdd(new THREE.Mesh(new THREE.TorusGeometry(0.115 + c * 0.008, 0.009, 8, 24), cgRubberMat), wbG);
        coil.position.set(18.495, 1.12, 26.31 + c * 0.015);
      }
      realView.add(wbG);

      // 3) Mueble Modular de Guardado y Banco Taller Exterior (Muro Norte bahía Oeste · x 13.66..15.10, z 26.25..26.70, y 0..0.92)
      // Queda 100 % debajo del aplique Oeste (y 1.76) y deja 5,22 m libres de largo en la 2ª bahía vehicular
      const cabG = new THREE.Group();
      tagInfo(cabG, {
        name: 'Mueble de Guardado Modular y Taller Exterior (Cochera)', cat: 'Mobiliario · Cochera',
        w: 1.44, h: 0.92, d: 0.45, y0: 0, y1: 0.92,
        notes: [
          'Gabinete exterior de 1,44 × 0,45 × 0,92 m en acero antracita mate + mesada granito negro flameado',
          '3 puertas con ventilación oculta para herramientas, jardinería, hidrolavadora y detailing automotor',
          'Incluye organizador mural perforado (pegboard negro mate) debajo del aplique + LED zócalo flotante (3 W)'
        ]
      });
      block(cabG, cgBlackMat, [13.68, 26.255, 1.40, 0.39, 0, 0.09], 0.5);                    // recessed plinth
      block(cabG, cgAnthraMat, [13.66, 26.255, 1.44, 0.44, 0.09, 0.88], 0.7);                 // main cabinet body
      block(cabG, cgGraniteMat, [13.65, 26.255, 1.46, 0.455, 0.88, 0.92], 0.8);               // black granite worktop
      // 3 vertical door reveals + sleek matte-black vertical bar handles
      for (const dx of [14.14, 14.62]) block(cabG, cgBlackMat, [dx - 0.004, 26.696, 0.008, 0.008, 0.10, 0.87], 0.3);
      for (const hx of [14.08, 14.20, 14.68]) block(cabG, cgSteelMat, [hx, 26.700, 0.012, 0.022, 0.64, 0.82], 0.3);
      // Compact matte-black steel tool pegboard + floating utility shelf (y 1.06..1.46, well below sconce at 1.76!)
      block(cabG, cgBlackMat, [13.78, 26.256, 1.20, 0.018, 1.06, 1.46], 0.5);
      block(cabG, cgLapachoMat, [13.78, 26.265, 1.20, 0.16, 1.44, 1.468], 0.6);
      // Neatly arranged detailing box & matte-black tool case on countertop
      block(cabG, cgBlackMat, [13.76, 26.36, 0.38, 0.24, 0.92, 1.02], 0.4);
      block(cabG, brassMat, [13.91, 26.59, 0.08, 0.016, 0.96, 0.98], 0.3);
      for (const [bx, col] of [[14.72, 0x22384c], [14.82, 0x2c2f34], [14.92, 0x7b4c28]]) {
        const btl = cgAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.19, 14), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })), cabG);
        btl.position.set(bx, 1.015, 26.46);
      }
      cutLed(13.70, 26.64, 15.06, 26.64, 0.088, 0, 1, 0.18, 'cochera', 2.0);
      realView.add(cabG);

      // 4) Topes Vehiculares Arquitectónicos (Wheel Stops) + Rejilla Lineal de Drenaje en Umbral de Cochera (6,00 m)
      const stopsG = new THREE.Group();
      tagInfo(stopsG, {
        name: 'Topes Vehiculares con Reflectivos y Rejilla de Drenaje Lineal (Cochera)', cat: 'Equipamiento · Cochera',
        w: 5.90, h: 0.10, d: 4.90, y0: 0, y1: 0.10,
        notes: [
          'Dos topes de goma técnica de alta densidad con bandas reflectivas ámbar (1,45 m c/u) protegiendo el muro Norte',
          'Rejilla de drenaje lineal en acero galvanizado/negro de 5,90 m en el encuentro con la rampa de adoquines'
        ]
      });
      for (const cxStop of [15.04, 18.10]) {
        block(stopsG, cgRubberMat, [cxStop - 0.72, 27.06, 1.44, 0.14, 0, 0.095], 0.5);
        for (const rx of [-0.52, 0, 0.52]) {
          block(stopsG, cgReflectMat, [cxStop + rx - 0.10, 27.196, 0.20, 0.012, 0.025, 0.072], 0.3);
        }
      }
      // Linear entrance drainage grate across full 6 m threshold (z = 31.86..31.98)
      block(stopsG, cgBlackMat, [13.62, 31.86, 5.86, 0.12, 0.001, 0.012], 0.4);
      for (let gx = 13.66; gx < 19.44; gx += 0.08) {
        block(stopsG, cgSteelMat, [gx, 31.872, 0.042, 0.096, 0.008, 0.015], 0.3);
      }
      realView.add(stopsG);

      // 5) Placa de Dirección Arquitectónica Retroiluminada LED en Columna Piedra SO (x = 13.48, z = 32.10, y = 1.24)
      ZONES.fachada.watts += 4;
      const addrG = new THREE.Group();
      tagInfo(addrG, {
        name: 'Placa de Numeración Arquitectónica Retroiluminada LED', cat: 'Exterior · Fachada / Cochera',
        w: 0.20, h: 0.34, d: 0.032, y0: 1.07, y1: 1.41,
        notes: [
          'Chapa acero cortado a láser negro mate (20 × 34 cm) con retroiluminación LED cálida 3000K perimetral (4 W)',
          'Montada en la cara frontal de la columna de piedra serrana SO, visible desde la calle y la rampa'
        ]
      });
      const [ac, ag] = sheet(160, 272);
      ag.fillStyle = '#181a1e'; ag.fillRect(0, 0, 160, 272);
      ag.strokeStyle = '#c8a363'; ag.lineWidth = 4; ag.strokeRect(10, 10, 140, 252);
      ag.fillStyle = '#f2eadc'; ag.font = '700 66px "Segoe UI", Arial, sans-serif'; ag.textAlign = 'center'; ag.textBaseline = 'middle';
      ag.fillText('283', 80, 112);
      ag.fillStyle = '#c8a363'; ag.font = '600 20px "Segoe UI", Arial, sans-serif';
      ag.fillText('PARC. 003', 80, 178);
      const addrFaceMat = new THREE.MeshStandardMaterial({ map: texture(ac, false, true), roughness: 0.38, metalness: 0.55 });
      block(addrG, ZONES.fachada.lensMat, [13.385, 32.092, 0.19, 0.010, 1.08, 1.40], 0.3);
      const addrPlate = cgAdd(new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.34, 0.016), addrFaceMat), addrG);
      addrPlate.position.set(13.48, 1.24, 32.110);
      const addrHalo = new THREE.Sprite(ZONES.fachada.haloMat); addrHalo.position.set(13.48, 1.24, 32.125); addrHalo.scale.set(0.45, 0.55, 1);
      ZONES.fachada.group.add(noPick(addrHalo));
      realView.add(addrG);

      // 6) Maceteros Escultóricos Gemelos Flanqueando el Ingreso de la Cochera (fuera del vano vehicular libre de 6,00 m)
      for (const [mx, mz, sideLbl] of [[13.06, 31.96, 'Oeste'], [20.04, 31.96, 'Este']]) {
        const gy = groundAt(mx, mz);
        const pG = new THREE.Group();
        tagInfo(pG, {
          name: `Macetero Escultórico de Ingreso Cochera (${sideLbl})`, cat: 'Paisajismo · Cochera',
          w: 0.54, h: 1.28, d: 0.54, y0: gy, y1: gy + 1.28,
          notes: [
            'Macetero cúbico-cónico en microcemento grafito (54 × 54 × 58 cm) flanqueando la entrada sin invadir el vano de 6,00 m',
            'Plantación serrana escultórica (olivo enano / gramíneas ornamentales) que enmarca la llegada vehicular'
          ]
        });
        const pBody = cgAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.22, 0.58, 4).rotateY(Math.PI / 4), cgPotMat), pG);
        pBody.position.set(mx, gy + 0.29, mz);
        const pSoil = cgAdd(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.34), cgSoilMat), pG);
        pSoil.position.set(mx, gy + 0.56, mz);
        // Sculptural multi-stem ornamental olive / sierra shrub
        const stem = cgAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.42, 8), cgLapachoMat), pG);
        stem.position.set(mx, gy + 0.74, mz);
        for (const [ox, oy, oz, rad, mat] of [
          [0, 1.04, 0, 0.21, cgLeaf1Mat], [-0.12, 0.94, 0.08, 0.16, cgLeaf2Mat],
          [0.13, 0.96, -0.07, 0.17, cgLeaf2Mat], [0.04, 1.16, 0.05, 0.14, cgLeaf1Mat],
          [-0.08, 1.08, -0.10, 0.14, cgLeaf1Mat]
        ]) {
          const fol = cgAdd(new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), mat), pG);
          fol.position.set(mx + ox, gy + oy, mz + oz);
        }
        realView.add(pG);
      }

      // Warm balanced dynamic lights inside Cochera so timber slats, Wallbox & Peugeot 3008 shine at night
      addZoneLight('cochera', 15.10, 2.28, 28.40, 1.15, 7.2);
      addZoneLight('cochera', 18.10, 2.28, 28.90, 1.20, 7.4);
    }

