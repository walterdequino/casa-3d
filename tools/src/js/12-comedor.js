    // ---- 4. REALISTIC PER-ROOM INTERIOR LIGHTING (sized by m² × standard residential lux ÷ ~95 lm/W) ----
    // 4A. COMEDOR PRINCIPAL — MESA 8 PERSONAS, 8 SILLAS, ALFOMBRA, CORTINADOS PV1 E ILUMINACIÓN ARQUITECTÓNICA (19,6 m² · h = 2,63 m)
    // Interior exacto: x 8.479..13.389 (4,91 m), z 22.253..26.320 (4,00 m) · Doble PV1 (4,00 × 2,25 m) Oeste y Este hacia Quincho
    {
      const Z = ZONES.comedor;
      const cmWalnutMat    = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), color: 0x67462d, roughness: 0.44, envMapIntensity: 0.92 });
      const cmWalnutDkMat  = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.50, 0.50), color: 0x4b321f, roughness: 0.52, envMapIntensity: 0.78 });
      const cmBlackMat     = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.55 });
      const cmCalacattaMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf7f6f2, roughness: 0.14, metalness: 0.04, envMapIntensity: 1.65 });
      const cmChairMat     = new THREE.MeshStandardMaterial({ color: 0xb2aba0, roughness: 0.94, envMapIntensity: 0.28 });
      const cmRugMat       = new THREE.MeshStandardMaterial({ color: 0xccc3b5, roughness: 0.96, envMapIntensity: 0.26 });
      const cmCurtainMat   = new THREE.MeshStandardMaterial({ color: 0x8d877f, roughness: 0.94, envMapIntensity: 0.28 });
      const cmSheerMat     = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.92, transparent: true, opacity: 0.40, depthWrite: false, side: THREE.DoubleSide });
      const cmCeramicMat   = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.28, envMapIntensity: 1.15 });
      const cmCeramicDkMat = new THREE.MeshStandardMaterial({ color: 0x5c5852, roughness: 0.36, envMapIntensity: 1.05 });
      const cmAmberMat     = new THREE.MeshStandardMaterial({ color: 0xa66124, roughness: 0.10, metalness: 0.08, transparent: true, opacity: 0.74, envMapIntensity: 1.65 });
      const cmLeafMat      = new THREE.MeshStandardMaterial({ color: 0x4f6647, roughness: 0.76, envMapIntensity: 0.40 });
      const cmAdd = (mesh, parent) => { mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };

      const tx = 10.90, tz = 23.95; // Center of Comedor between Cocina (z <= 22.25) and Living Sofa (z >= 26.02)

      // 1) ALFOMBRA TEJIDA DE BAJO PERFIL BAJO MESA DE COMEDOR (3,20 × 2,00 m · x 9.30..12.50, z 22.95..24.95)
      const cmRugG = new THREE.Group();
      tagInfo(cmRugG, {
        name: 'Alfombra Tejida Bajo Mesa de Comedor (3,20 × 2,00 m)', cat: 'Textiles · Comedor',
        w: 3.20, h: 0.010, d: 2.00, y0: 0, y1: 0.010,
        notes: ['Alfombra tejida plana de bajo perfil greige/piedra (3,20 × 2,00 m) apta para arrastre de sillas', 'Delimita la zona de comedor entre Cocina y Living dejando circulaciones libres hacia ambos PV1']
      });
      block(cmRugG, cmRugMat, [tx - 1.60, tz - 1.00, 3.20, 2.00, 0.002, 0.010], 1.4);
      realView.add(cmRugG);

      // 2) MESA DE COMEDOR PRINCIPAL PARA 8 PERSONAS (2,40 × 1,06 × 0,76 m · Tapa Nogal Oscuro + Doble Pedestal Escultórico Acero/Bronce)
      const tableG = new THREE.Group();
      tagInfo(tableG, {
        name: 'Mesa de Comedor Principal Nogal para 8 Personas (2,40 × 1,06 m)', cat: 'Mobiliario · Comedor',
        w: 2.40, h: 0.76, d: 1.06, y0: 0, y1: 0.76,
        notes: [
          'Medidas: 2,40 m largo (E–O) × 1,06 m ancho (N–S) × 0,76 m alto · Capacidad cómoda para 8 comensales',
          'Tapa maciza en nogal oscuro (4,2 cm) con bisel inferior sutil + doble base pedestal escultórica negro mate y filete bronce',
          'Holguras verificadas: 1,12 m libres al respaldo del sofá, 1,65 m hacia Cocina y 0,80–0,87 m a ambos ventanales PV1',
          'Incluye centro de mesa con bandeja Calacatta, dúo de floreros cerámicos con eucalipto y velas ámbar'
        ]
      });
      // Main walnut tabletop (y 0.718..0.760) + recessed dark shadow sub-apron
      block(tableG, cmWalnutMat, [tx - 1.20, tz - 0.53, 2.40, 1.06, 0.718, 0.760], 1.1);
      block(tableG, cmBlackMat, [tx - 1.08, tz - 0.42, 2.16, 0.84, 0.694, 0.718], 0.7);
      // Sculptural double architectural pedestal bases (at tx ± 0.64) leaving generous legroom for all 8 diners
      for (const sx of [-0.64, 0.64]) {
        const px = tx + sx;
        // Floor steel plinth + brushed brass trim collar
        block(tableG, cmBlackMat, [px - 0.14, tz - 0.34, 0.28, 0.68, 0.010, 0.036], 0.5);
        block(tableG, brassMat, [px - 0.142, tz - 0.342, 0.284, 0.684, 0.036, 0.044], 0.4);
        // Sculptural fluted walnut/black twin vertical columns
        block(tableG, cmBlackMat, [px - 0.11, tz - 0.28, 0.22, 0.56, 0.044, 0.694], 0.6);
        for (let rz = tz - 0.25; rz <= tz + 0.24; rz += 0.055) {
          block(tableG, cmWalnutDkMat, [px - 0.122, rz, 0.016, 0.028, 0.052, 0.686], 0.5);
          block(tableG, cmWalnutDkMat, [px + 0.106, rz, 0.016, 0.028, 0.052, 0.686], 0.5);
        }
      }
      // Subtle central matte-black tie beam between pedestals
      block(tableG, cmBlackMat, [tx - 0.54, tz - 0.03, 1.08, 0.06, 0.16, 0.21], 0.4);

      // Centerpiece styling on dining table: elongated Calacatta marble tray + ceramic vases + eucalyptus + amber candles
      block(tableG, cmCalacattaMat, [tx - 0.38, tz - 0.13, 0.76, 0.26, 0.760, 0.778], 0.8);
      const vTall = cmAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.064, 0.23, 20), cmCeramicMat), tableG);
      vTall.position.set(tx - 0.16, 0.893, tz - 0.01);
      const vLow = cmAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.115, 20), cmCeramicDkMat), tableG);
      vLow.position.set(tx + 0.04, 0.835, tz + 0.03);
      // Organic botanical stems emerging from tall ceramic vase
      for (const [dx, dy, dz, rad] of [[-0.03, 0.17, 0.02, 0.065], [0.04, 0.21, -0.02, 0.058], [-0.01, 0.25, 0.01, 0.050], [0.05, 0.15, 0.04, 0.048]]) {
        const sprig = cmAdd(new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), cmLeafMat), tableG);
        sprig.position.set(tx - 0.16 + dx, 0.96 + dy, tz - 0.01 + dz);
      }
      for (const [cxOff, czOff, ch] of [[0.20, -0.04, 0.092], [0.28, 0.04, 0.068]]) {
        const cdl = cmAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.032, ch, 16), cmAmberMat), tableG);
        cdl.position.set(tx + cxOff, 0.778 + ch / 2, tz + czOff);
      }
      realView.add(tableG);

      // 3) 8 SILLAS DE COMEDOR DE DISEÑO (3 Norte + 3 Sur + 2 Cabeceras · Nogal + Tapizado Bouclé Gris Piedra)
      const chairsG = new THREE.Group();
      tagInfo(chairsG, {
        name: 'Juego de 8 Sillas de Comedor Tapizadas en Bouclé y Nogal', cat: 'Mobiliario · Comedor',
        w: 3.16, h: 0.82, d: 1.86, y0: 0, y1: 0.82,
        notes: [
          '8 sillas ergonómicas de diseño (50 × 52 × 82 cm c/u): 3 lado Norte, 3 lado Sur y 2 en cabeceras E/O',
          'Estructura estilizada en madera nogal oscuro y acero negro + asiento/respaldo curvo tapizado en bouclé gris piedra'
        ]
      });
      const addDiningChair = (cx, cz, ry) => {
        const cg = new THREE.Group();
        cg.position.set(cx, 0.010, cz);
        cg.rotation.y = ry;
        // 4 tapered walnut legs (y 0..0.44)
        for (const [lx, lz, tiltX, tiltZ] of [
          [-0.20, -0.19, -0.05, 0.04], [0.20, -0.19, -0.05, -0.04],
          [-0.20,  0.19,  0.05, 0.04], [0.20,  0.19,  0.05, -0.04]
        ]) {
          const leg = cmAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.44, 10), cmWalnutDkMat), cg);
          leg.position.set(lx, 0.22, lz); leg.rotation.set(tiltX, 0, tiltZ);
        }
        // Subtle under-seat matte-black cross frame + padded bouclé seat cushion (h = 0.46 m)
        const sub = cmAdd(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.022, 0.36), cmBlackMat), cg); sub.position.set(0, 0.425, 0);
        const seat = cmAdd(new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.068, 0.45), cmChairMat), cg); seat.position.set(0, 0.468, 0.01);
        // Rear curved timber upright posts + wraparound upholstered backrest (y 0.56..0.81)
        for (const bx of [-0.21, 0.21]) {
          const post = cmAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.34, 10), cmWalnutDkMat), cg);
          post.position.set(bx, 0.60, -0.205); post.rotation.x = -0.10;
        }
        const back = cmAdd(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.25, 0.065), cmChairMat), cg);
        back.position.set(0, 0.69, -0.205); back.rotation.x = -0.11;
        // Subtle curved side wings embracing the back
        for (const sgn of [-1, 1]) {
          const wing = cmAdd(new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.17, 0.14), cmChairMat), cg);
          wing.position.set(sgn * 0.215, 0.665, -0.145); wing.rotation.y = sgn * 0.22;
        }
        chairsG.add(cg);
      };
      // 3 North chairs (facing South, ry = 0) & 3 South chairs (facing North, ry = Math.PI)
      for (const [dx, jitter] of [[-0.76, 0.04], [0, -0.02], [0.76, -0.05]]) {
        addDiningChair(tx + dx, tz - 0.72, jitter);
        addDiningChair(tx + dx, tz + 0.72, Math.PI - jitter * 0.8);
      }
      // 2 Head chairs (West facing East ry = +PI/2, East facing West ry = -PI/2)
      addDiningChair(tx - 1.38, tz, Math.PI / 2 + 0.03);
      addDiningChair(tx + 1.38, tz, -Math.PI / 2 - 0.03);
      realView.add(chairsG);

      // 4) CORTINADOS DOBLE PISO-TECHO EN VENTANALES PV1 OESTE (z 22.32..26.32) Y PV1 ESTE (z 21.29..25.29)
      for (const [sideLbl, xTrack, xFold, xSheer, rotY, z0, z1] of [
        ['Oeste', 8.505, 8.545, 8.512, Math.PI / 2, 22.28, 26.34],
        ['Este (Quincho)', 13.285, 13.325, 13.358, -Math.PI / 2, 21.26, 25.32]
      ]) {
        const pvCurtG = new THREE.Group();
        tagInfo(pvCurtG, {
          name: `Cortinado Doble Piso-Techo PV1 ${sideLbl} (Comedor)`, cat: 'Textiles · Comedor',
          w: 0.10, h: 2.60, d: z1 - z0, y0: 0.03, y1: H,
          notes: [
            `Riel doble embutido negro mate de ${(z1 - z0).toFixed(2).replace('.', ',')} m sobre puerta-ventana corrediza PV1 ${sideLbl}`,
            'Paños laterales recogidos en lino gris piedra (0 % obstrucción de vista y paso) + gasa blanca traslúcida lateral'
          ]
        });
        block(pvCurtG, cmBlackMat, [xTrack, z0, 0.085, z1 - z0, H - 0.035, H - 0.005], 0.4);
        // Gathered blackout linen drapes parked cleanly on North and South edges of each 4 m opening
        for (const [cz0, cz1] of [[z0 + 0.04, z0 + 0.36], [z1 - 0.36, z1 - 0.04]]) {
          for (let cz = cz0; cz <= cz1; cz += 0.068) {
            const fold = cmAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, H - 0.06, 10), cmCurtainMat), pvCurtG);
            fold.position.set(xFold, (H - 0.03) / 2, cz);
          }
          // Subtle sheer veil slightly extending from gathered edge so center glass remains crystal clear
          const shZ = cz0 < (z0 + z1) / 2 ? cz1 + 0.24 : cz0 - 0.24;
          const sheer = new THREE.Mesh(new THREE.PlaneGeometry(0.52, H - 0.07), cmSheerMat);
          sheer.position.set(xSheer, (H - 0.03) / 2, shZ);
          sheer.rotation.y = rotY;
          sheer.renderOrder = 3;
          pvCurtG.add(sheer);
        }
        realView.add(pvCurtG);
      }

      // 5) COLGANTE LINEAL ESCULTURAL LED ORIENTADO E–O SOBRE MESA 2,40 m (1,60 m · 22 W LED) + 4 SPOTS TRIMLESS
      Z.watts += 22;
      const linG = new THREE.Group();
      const lx = tx, lz = tz, ly = 1.96, lLen = 1.60;
      tagInfo(linG, {
        name: 'Colgante Lineal Escultural LED (Comedor)', cat: 'Iluminación · Comedor', w: lLen, h: 0.065, d: 0.055, y0: ly - 0.032, y1: ly + 0.032,
        notes: [
          'Perfil aluminio extruido negro mate con detalle bronce cepillado · Difusor microprismático UGR < 19',
          '22 W LED SMD directo + indirecto (~2150 lm · CRI ≥ 90 · 3000K)',
          'Orientado longitudinalmente (1,60 m E–O) alineado sobre la mesa de 2,40 m a +1,96 m (+1,20 m sobre tapa)'
        ]
      });
      const lBody = new THREE.Mesh(new THREE.BoxGeometry(lLen, 0.055, 0.055), fixMat); lBody.position.set(lx, ly, lz); lBody.castShadow = true; linG.add(lBody);
      const lDiff = new THREE.Mesh(new THREE.BoxGeometry(lLen - 0.04, 0.014, 0.044), Z.lensMat); lDiff.position.set(lx, ly - 0.030, lz); linG.add(lDiff);
      const lTop = new THREE.Mesh(new THREE.BoxGeometry(lLen - 0.12, 0.008, 0.036), Z.lensMat); lTop.position.set(lx, ly + 0.030, lz); linG.add(lTop);
      const lCan = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.025, 0.08), fixMat); lCan.position.set(lx, H - 0.012, lz); linG.add(lCan);
      for (const dx of [-0.50, 0.50]) {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, H - ly - 0.03, 6), wireMat);
        wMesh.position.set(lx + dx, (H + ly + 0.03) / 2, lz); linG.add(wMesh);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 12), brassMat);
        cap.position.set(lx + dx, ly + 0.032, lz); linG.add(cap);
      }
      realView.add(linG);
      const lPool = new THREE.Mesh(poolGeo, Z.poolMat); lPool.position.set(lx, 0.77, lz); lPool.scale.set(2.5, 1, 1.45);
      const lHalo = new THREE.Sprite(Z.haloMat); lHalo.position.set(lx, ly - 0.04, lz); lHalo.scale.set(1.65, 0.55, 1);
      Z.group.add(noPick(lPool), noPick(lHalo));
      for (const [sx, sz] of [[9.30, 22.85], [12.35, 22.85], [9.30, 25.05], [12.35, 25.05]]) downlight(sx, sz, H - 0.01, 'comedor', false, 5, 1.8, 'Spot Trimless Comedor');
      addZoneLight('comedor', tx, 2.05, tz, 1.50, 7.6);
    }

