    // 3C. COCHERA DOBLE — UPGRADE ARQUITECTÓNICO INTEGRAL (6,00 × 5,68 m · h = 2,56 m)
    // Cielorraso listonado lapacho + 2 líneas LED empotradas + cenefa LED frontal + topes + rejilla drenaje + placa dirección LED + maceteros escultóricos
    {
      const Z = ZONES.cochera;
      const cgLapachoMat = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.52, 0.52), color: 0x5d3e27, roughness: 0.48, envMapIntensity: 0.85 });
      const cgBlackMat   = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.32, metalness: 0.80, envMapIntensity: 1.45 });
      const cgSteelMat   = new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.30, metalness: 0.86, envMapIntensity: 1.65 });
      const cgRubberMat  = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.88, metalness: 0.05 });
      const cgReflectMat = new THREE.MeshStandardMaterial({ color: 0xdca03a, emissive: 0x6a4208, emissiveIntensity: 0.35, roughness: 0.32, metalness: 0.3 });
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

      // Warm balanced dynamic lights inside Cochera so timber slats & Peugeot 3008 shine at night
      addZoneLight('cochera', 15.10, 2.28, 28.40, 1.15, 7.2);
      addZoneLight('cochera', 18.10, 2.28, 28.90, 1.20, 7.4);
    }

