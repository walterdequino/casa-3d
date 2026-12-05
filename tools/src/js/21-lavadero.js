    rng('lavadero');
    // 4J. LAVADERO — DISEÑO INTEGRAL DE GUARDADO, PARED HÚMEDA Y ZONA TENDER DOBLE (3,80 × 2,48 m · 9,4 m² · h = 2,60 m)
    // Puerta P2 Este (z 19.608..20.308, abre adentro contra muro Sur hasta x 11.58) · Ventana V2 Norte (x 8.733..9.983, y 1.25..2.05)
    // Pared Sur (compartida con Cocina) = pared húmeda continua 2,96 m (pileta + cajonera + lavarropas Inverter 10 kg + canastos + alacenas + barral)
    // Pared Norte (tramo Este libre de V2) = placard piso-techo 2,14 × 0,55 × 2,60 m (módulo técnico de la caldera y el termotanque 1,52 m + escobero/blancos varillado)
    // Sector Noroeste bajo V2 = zona dedicada de tender doble (techo retráctil con poleas + pie plegable de diseño) + radiador secarropa pared Oeste
    {
      const Z = ZONES.lavadero;
      const makeLavTileTex = (baseHex, mottleCols, groutHex) => {
        const s = 512, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
        gc.fillStyle = baseHex; gc.fillRect(0, 0, s, s);
        gh.fillStyle = '#dcdcdc'; gh.fillRect(0, 0, s, s);
        mottle(gc, 1400, mottleCols, [8, 36], [0.14, 0.28], true);
        gc.strokeStyle = groutHex; gc.lineWidth = 2.5;
        gh.strokeStyle = '#383838'; gh.lineWidth = 3;
        for (const yj of [0, s / 2]) {
          gc.beginPath(); gc.moveTo(0, yj + 1); gc.lineTo(s, yj + 1); gc.stroke();
          gh.beginPath(); gh.moveTo(0, yj + 1); gh.lineTo(s, yj + 1); gh.stroke();
        }
        gc.beginPath(); gc.moveTo(1, 0); gc.lineTo(1, s); gc.stroke();
        gh.beginPath(); gh.moveTo(1, 0); gh.lineTo(1, s); gh.stroke();
        return [texture(cc, true, true), toNormal(ch, 1.4)];
      };
      const [lvLightTex, lvLightNorm] = makeLavTileTex('#c7cacd', ['#d2d5d8', '#babec3', '#ccd0d3', '#b0b5ba'], '#90959b');
      const [lvDarkTex, lvDarkNorm]   = makeLavTileTex('#5b5f66', ['#676c73', '#4f535a', '#61666d', '#464a50'], '#393c42');
      const lvLightTileMat = new THREE.MeshStandardMaterial({ map: lvLightTex, normalMap: lvLightNorm, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.48, envMapIntensity: 1.05 });
      const lvFloorMat     = new THREE.MeshStandardMaterial({ map: lvDarkTex, normalMap: lvDarkNorm, normalScale: new THREE.Vector2(0.92, 0.92), roughness: 0.76, envMapIntensity: 0.72 });
      const lvMarbleMat    = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf6f7f8, roughness: 0.16, metalness: 0.04, envMapIntensity: 1.65 });
      const lvWalnutMat    = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.5, 0.5), color: 0x6b4b32, roughness: 0.50, envMapIntensity: 0.85 });
      const lvWalnutDkMat  = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.5, 0.5), color: 0x4f3522, roughness: 0.56, envMapIntensity: 0.75 });
      const lvBlackMat     = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.55 });
      const lvSteelMat     = new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.22, metalness: 0.92, envMapIntensity: 1.75 });
      const lvWasherMat    = new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.30, metalness: 0.78, envMapIntensity: 1.55 });
      const lvDrumGlassMat = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.78, envMapIntensity: 2.0 });
      const lvDrumInMat    = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.28, metalness: 0.92, envMapIntensity: 1.4 });
      const lvBasketMat    = new THREE.MeshStandardMaterial({ color: 0xb79972, roughness: 0.90, envMapIntensity: 0.35 });
      const lvClothWhite   = new THREE.MeshStandardMaterial({ color: 0xeeece6, roughness: 0.94, envMapIntensity: 0.32 });
      const lvClothSand    = new THREE.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.94, envMapIntensity: 0.32 });
      const lvClothGrey    = new THREE.MeshStandardMaterial({ color: 0x717780, roughness: 0.95, envMapIntensity: 0.32 });
      const lvAmberMat     = new THREE.MeshStandardMaterial({ color: 0x733f18, roughness: 0.16, metalness: 0.06, envMapIntensity: 1.45 });
      const lvGlassJarMat  = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.14, metalness: 0.05, transparent: true, opacity: 0.65, envMapIntensity: 1.5 });
      const lvScreenMat    = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.88, transparent: true, opacity: 0.76, side: THREE.DoubleSide });
      const lvDisplayMat   = (() => {
        const [c, g] = sheet(128, 48);
        g.fillStyle = '#0c0f14'; g.fillRect(0, 0, 128, 48);
        g.fillStyle = '#6ec8ff'; g.font = 'bold 20px monospace'; g.fillText('0:45', 14, 30);
        g.fillStyle = '#9be8c2'; g.fillRect(78, 16, 10, 4); g.fillRect(94, 16, 10, 4); g.fillRect(78, 26, 26, 4);
        const tex = texture(c, false, true);
        return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.65, roughness: 0.12, metalness: 0.2 });
      })();

      // 1) Revestimientos de porcelanato 60×120 en paredes interiores + piso antideslizante grafito (respetando 100 % ventana V2 + antepecho y puerta P2; noPick)
      const cladG = new THREE.Group();
      // North wall (z 17.832..17.846) cut around V2 (x 8.733..9.983, y 1.25..2.05) + sill ledge (x 8.703..10.013, y 1.21..1.25)
      trackWall(block(cladG, lvLightTileMat, [8.493, 17.832, 3.770, 0.014, 0, 1.210], 1.2));
      trackWall(block(cladG, lvLightTileMat, [8.493, 17.832, 0.210, 0.014, 1.210, 2.055], 1.2));
      trackWall(block(cladG, lvLightTileMat, [10.013, 17.832, 2.250, 0.014, 1.210, 2.055], 1.2));
      trackWall(block(cladG, lvLightTileMat, [8.493, 17.832, 3.770, 0.014, 2.055, H], 1.2));
      // South wall (z 20.294..20.308): full continuous wet-wall porcelain
      trackWall(block(cladG, lvLightTileMat, [8.493, 20.294, 3.770, 0.014, 0, H], 1.2));
      // West wall (x 8.479..8.493): full porcelain
      trackWall(block(cladG, lvLightTileMat, [8.479, 17.832, 0.014, 2.476, 0, H], 1.2));
      // East wall (x 12.263..12.277): cut cleanly around entry door P2 (z 19.608..20.308, y 0..2.10)
      trackWall(block(cladG, lvLightTileMat, [12.263, 17.832, 0.014, 1.774, 0, H], 1.2));
      trackWall(block(cladG, lvLightTileMat, [12.263, 19.606, 0.014, 0.702, 2.102, H], 1.2));
      // Dark stone-graphite anti-slip porcelain floor (x 8.493..12.263, z 17.846..20.294)
      block(cladG, lvFloorMat, [8.493, 17.846, 3.770, 2.448, 0, 0.012], 1.2);
      realView.add(noPick(cladG));

      // 2) MESADA CONTINUA CALACATTA + PILETA DE LAVAR PROFUNDA + GRIFERÍA PICO ALTO EXTENSIBLE (Pared Sur x 8.495..11.455 · 2,96 m · 82 cm libres para puerta P2)
      const counterG = new THREE.Group();
      tagInfo(counterG, {
        name: 'Mesada Cuarzo Calacatta + Pileta de Lavar Profunda (2,96 m)', cat: 'Equipamiento · Lavadero',
        w: 2.96, h: 0.42, d: 0.65, y0: 0.88, y1: 1.30,
        notes: [
          'Mesada continua de cuarzo blanco Calacatta (2,96 × 0,65 m · espesor 4 cm a +0,92 m) con zócalo protector 7 cm',
          'Comparte muro sanitario con la Cocina (máxima economía de instalaciones de agua fría/caliente y desagüe)',
          'Pileta de lavar profunda bajo mesada en acero inoxidable satinado (55 × 42 × 26 cm) con grifería monocomando pico alto extensible negro mate',
          'Superficie libre de doblado y apoyo de 2,24 m continuos sobre cajonera, lavarropas y canastos · Deja 82 cm libres al Este para barrido total de puerta P2'
        ]
      });
      // Calacatta countertop slabs cleanly framing sink opening (x 8.66..9.21, z 19.77..20.19)
      block(counterG, lvMarbleMat, [8.495, 19.644, 0.165, 0.650, 0.880, 0.920], 0.9);
      block(counterG, lvMarbleMat, [9.210, 19.644, 2.245, 0.650, 0.880, 0.920], 0.9);
      block(counterG, lvMarbleMat, [8.660, 19.644, 0.550, 0.126, 0.880, 0.920], 0.9);
      block(counterG, lvMarbleMat, [8.660, 20.190, 0.550, 0.104, 0.880, 0.920], 0.9);
      block(counterG, lvMarbleMat, [8.495, 20.274, 2.960, 0.020, 0.920, 0.990], 0.9); // backsplash riser
      // Deep stainless steel undermount sink basin (55 × 42 × 26 cm)
      block(counterG, lvSteelMat, [8.655, 19.765, 0.560, 0.430, 0.638, 0.654], 0.5);   // bottom
      block(counterG, lvSteelMat, [8.655, 19.765, 0.014, 0.430, 0.654, 0.880], 0.5);   // left wall
      block(counterG, lvSteelMat, [9.201, 19.765, 0.014, 0.430, 0.654, 0.880], 0.5);   // right wall
      block(counterG, lvSteelMat, [8.669, 19.765, 0.532, 0.014, 0.654, 0.880], 0.5);   // front wall
      block(counterG, lvSteelMat, [8.669, 20.181, 0.532, 0.014, 0.654, 0.880], 0.5);   // back wall
      const drain = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.006, 18), lvBlackMat), counterG);
      drain.position.set(8.935, 0.656, 19.980);
      // Matte-black tall gooseneck pull-down faucet (behind sink at x 8.935, z 20.236)
      const fBase = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.026, 16), lvBlackMat), counterG);
      fBase.position.set(8.935, 0.933, 20.236);
      const fStem = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.28, 14), lvBlackMat), counterG);
      fStem.position.set(8.935, 1.080, 20.236);
      const fArc = addCast(new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 10, 20, Math.PI), lvBlackMat), counterG);
      fArc.rotation.y = Math.PI / 2; fArc.position.set(8.935, 1.215, 20.148);
      const fNoz = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.072, 14), lvBlackMat), counterG);
      fNoz.position.set(8.935, 1.180, 20.060);
      const fLev = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.075, 10).rotateZ(Math.PI / 2), lvBlackMat), counterG);
      fLev.position.set(8.980, 0.985, 20.236);
      // Minimalist amber soap dispensers + neatly folded linen stack on folding area
      for (const [bx, bz, bh] of [[8.575, 20.14, 0.16], [8.575, 20.03, 0.13]]) {
        const bt = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.030, bh, 14), lvAmberMat), counterG);
        bt.position.set(bx, 0.920 + bh / 2, bz);
        const pm = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.032, 10), lvBlackMat), counterG);
        pm.position.set(bx, 0.920 + bh + 0.016, bz);
      }
      // Folded crisp towels neatly stacked on folding counter (x 9.52..9.88)
      block(counterG, lvClothSand,  [9.52, 19.86, 0.34, 0.25, 0.920, 0.962], 0.5);
      block(counterG, lvClothWhite, [9.54, 19.88, 0.30, 0.22, 0.962, 1.000], 0.5);
      realView.add(counterG);

      // 3) BAJOMESADA MODULAR EN NOGAL CON PERFIL GOLA NEGRO MATE (Pared Sur x 8.495..11.455 · 3 módulos de guardado + vano técnico lavarropas)
      const baseCabG = new THREE.Group();
      tagInfo(baseCabG, {
        name: 'Bajomesada Modular Nogal (Bajo Pileta + Cajonera + Canastos Ropa Sucia)', cat: 'Mobiliario · Lavadero',
        w: 2.96, h: 0.87, d: 0.62, y0: 0.01, y1: 0.88,
        notes: [
          'Módulo 1 (86 cm): Bajo pileta 2 puertas para bidones, detergentes y sifón accesible',
          'Módulo 2 (79 cm): Cajonera doble profunda (broches, plancha, insumos de lavado y canasto de doblado)',
          'Vano técnico central (66 cm): Aloja lavarropas carga frontal Inverter 60 cm con ventilación perimetral',
          'Módulo 3 (65 cm): Doble canasto extraíble clasificador de ropa sucia (ropa blanca / color) · Perfil Gola aluminio negro mate'
        ]
      });
      // Matte-black recessed toe-kick under left modules (x 8.495..10.145) and right hamper module (x 10.805..11.455)
      block(baseCabG, lvBlackMat,  [8.495, 19.724, 1.650, 0.570, 0.012, 0.090], 0.5);
      block(baseCabG, lvBlackMat,  [10.805, 19.724, 0.650, 0.570, 0.012, 0.090], 0.5);
      // Carcass & doors: Module 1 under-sink (x 8.495..9.355)
      block(baseCabG, lvWalnutDkMat, [8.495, 19.694, 0.860, 0.600, 0.090, 0.880], 0.8);
      block(baseCabG, lvWalnutMat,   [8.498, 19.672, 0.426, 0.022, 0.092, 0.854], 0.8);
      block(baseCabG, lvWalnutMat,   [8.928, 19.672, 0.424, 0.022, 0.092, 0.854], 0.8);
      // Module 2 double deep drawers (x 9.355..10.145)
      block(baseCabG, lvWalnutDkMat, [9.355, 19.694, 0.790, 0.600, 0.090, 0.880], 0.8);
      block(baseCabG, lvWalnutMat,   [9.358, 19.672, 0.784, 0.022, 0.092, 0.464], 0.8);
      block(baseCabG, lvWalnutMat,   [9.358, 19.672, 0.784, 0.022, 0.490, 0.854], 0.8);
      block(baseCabG, lvBlackMat,    [9.356, 19.680, 0.788, 0.018, 0.464, 0.490], 0.4); // mid Gola channel
      // Module 3 dual pull-out laundry hampers (x 10.805..11.455)
      block(baseCabG, lvWalnutDkMat, [10.805, 19.694, 0.650, 0.600, 0.090, 0.880], 0.8);
      block(baseCabG, lvWalnutMat,   [10.808, 19.672, 0.320, 0.022, 0.092, 0.854], 0.8);
      block(baseCabG, lvWalnutMat,   [11.132, 19.672, 0.320, 0.022, 0.092, 0.854], 0.8);
      // Top continuous matte-black Gola finger-pull channels
      block(baseCabG, lvBlackMat, [8.495, 19.680, 1.650, 0.018, 0.854, 0.880], 0.4);
      block(baseCabG, lvBlackMat, [10.805, 19.680, 0.650, 0.018, 0.854, 0.880], 0.4);
      realView.add(baseCabG);

      // 4) LAVARROPAS CARGA FRONTAL INVERTER 10 KG (encastrado bajo mesada en x 10.175..10.775, z 19.685..20.285)
      const washerG = new THREE.Group();
      tagInfo(washerG, {
        name: 'Lavarropas Carga Frontal Inverter 10 kg (Grafito)', cat: 'Electrodomésticos · Lavadero',
        w: 0.60, h: 0.85, d: 0.60, y0: 0.01, y1: 0.86,
        notes: [
          'Lavarropas automático carga frontal Inverter 10 kg · 1400 RPM · Silencioso bajo mesada',
          'Acabado acero titanio/grafito oscuro con puerta ojo de buey en vidrio ahumado negro Ø 48 cm y display LED',
          'Encastrado bajo mesada continua Calacatta (despeje superior 1,8 cm y lateral 3 cm por lado para vibración y ventilación)',
          'Tomas de agua fría/caliente, desagüe directo y tomacorriente 20 A ocultos en muro Sur'
        ]
      });
      // Main chassis + rubber anti-vibration feet
      block(washerG, lvWasherMat, [10.175, 19.690, 0.600, 0.595, 0.028, 0.862], 0.6);
      for (const [fx, fz] of [[10.22, 19.74], [10.73, 19.74], [10.22, 20.23], [10.73, 20.23]]) {
        const ft = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.018, 12), lvBlackMat), washerG);
        ft.position.set(fx, 0.021, fz);
      }
      // Control fascia: soap dispenser drawer (left), dark glass display (right), metallic rotary dial (center)
      block(washerG, lvBlackMat,   [10.180, 19.684, 0.590, 0.008, 0.725, 0.854], 0.4);
      block(washerG, lvWasherMat,  [10.188, 19.680, 0.168, 0.008, 0.734, 0.846], 0.4); // soap drawer face
      block(washerG, lvDisplayMat, [10.555, 19.680, 0.200, 0.007, 0.752, 0.828], 0.4); // digital LED touch display
      const dial = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.024, 22).rotateX(Math.PI / 2), lvSteelMat), washerG);
      dial.position.set(10.458, 0.790, 19.676);
      const dialCore = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.026, 20).rotateX(Math.PI / 2), lvBlackMat), washerG);
      dialCore.position.set(10.458, 0.790, 19.675);
      // Circular porthole door (Ø 48 cm) with recessed stainless drum & smoked glass
      const wCx = 10.475, wCy = 0.415, wCz = 19.682;
      const drumBack = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.014, 28).rotateX(Math.PI / 2), lvDrumInMat), washerG);
      drumBack.position.set(wCx, wCy, wCz + 0.026);
      const doorGlass = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.012, 28).rotateX(Math.PI / 2), lvDrumGlassMat), washerG);
      doorGlass.position.set(wCx, wCy, wCz - 0.004);
      const doorBezel = addCast(new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.026, 14, 34), lvBlackMat), washerG);
      doorBezel.position.set(wCx, wCy, wCz - 0.004);
      const doorRing = addCast(new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.006, 10, 32), lvSteelMat), washerG);
      doorRing.position.set(wCx, wCy, wCz - 0.014);
      realView.add(washerG);

      // 5) ALACENAS ALTAS PISO-A-CIELORRASO + ESTANTE ABIERTO + BARRAL DE PERCHAS + LED BAJO ALACENA (Pared Sur x 8.495..11.455)
      const upperCabG = new THREE.Group();
      tagInfo(upperCabG, {
        name: 'Alacenas Altas hasta Cielorraso + Estante + Barral de Perchas (2,96 m)', cat: 'Mobiliario · Lavadero',
        w: 2.96, h: H - 1.45, d: 0.38, y0: 1.45, y1: H,
        notes: [
          'Muebles superiores hasta cielorraso (+1,66 a +2,60 m · 5 puertas en nogal liso · 1,06 m³ de guardado cerrado)',
          'Estante abierto inferior (1,65 m) para frascos de jabón líquido, cápsulas y toallas dobladas de uso diario',
          'Barral de colgado en acero negro mate (1,24 m a +1,45 m) sobre lavarropas para colgar camisas y prendas directo en percha sin arrugarlas',
          'Tira LED cálida 3000K continua bajo alacena (2,90 m · 9 W) iluminando toda la mesada Calacatta y la pileta'
        ]
      });
      // Main tall upper cabinet box (y 1.66..2.60, z 19.914..20.294) + 5 clean walnut doors
      block(upperCabG, lvWalnutDkMat, [8.495, 19.936, 2.960, 0.358, 1.660, H - 0.004], 0.8);
      const nUpDoors = 5, upDw = (2.960 - 0.020) / nUpDoors;
      for (let i = 0; i < nUpDoors; i++) {
        block(upperCabG, lvWalnutMat, [8.498 + i * (upDw + 0.004), 19.914, upDw, 0.022, 1.664, H - 0.006], 0.8);
      }
      // Open warm walnut shelf cubby on West/middle half (x 8.495..10.145, y 1.48..1.66)
      block(upperCabG, lvWalnutMat,   [8.495, 19.924, 1.650, 0.370, 1.480, 1.502], 0.8); // bottom shelf
      block(upperCabG, lvWalnutDkMat, [8.495, 19.924, 0.022, 0.370, 1.502, 1.660], 0.8); // left divider
      block(upperCabG, lvWalnutDkMat, [9.330, 19.924, 0.020, 0.370, 1.502, 1.660], 0.8); // center divider
      block(upperCabG, lvWalnutDkMat, [10.123, 19.924, 0.022, 0.370, 1.502, 1.660], 0.8); // right divider
      // Styled detergent jars & folded towels inside open upper shelf
      for (const [jx, jh, jm] of [[8.64, 0.125, lvGlassJarMat], [8.76, 0.110, lvAmberMat], [8.87, 0.125, lvGlassJarMat]]) {
        const jar = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, jh, 14), jm), upperCabG);
        jar.position.set(jx, 1.502 + jh / 2, 20.06);
        const cap = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 14), lvBlackMat), upperCabG);
        cap.position.set(jx, 1.502 + jh + 0.008, 20.06);
      }
      block(upperCabG, lvClothWhite, [9.44, 19.98, 0.28, 0.24, 1.502, 1.552], 0.5);
      block(upperCabG, lvClothGrey,  [9.45, 19.99, 0.26, 0.22, 1.552, 1.598], 0.5);
      block(upperCabG, lvBasketMat,  [9.78, 19.97, 0.30, 0.26, 1.502, 1.622], 0.6);
      // Integrated matte-black clothes hanging rod (x 10.18..11.42, y 1.45, z 20.06) + 4 neatly spaced pressed shirts on hangers
      const hRod = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.24, 14).rotateZ(Math.PI / 2), lvBlackMat), upperCabG);
      hRod.position.set(10.80, 1.450, 20.060);
      for (const bx of [10.22, 11.38]) {
        const br = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.21, 10), lvBlackMat), upperCabG);
        br.position.set(bx, 1.555, 20.060);
      }
      for (const [sx, sMat] of [[10.38, lvClothWhite], [10.60, lvClothSand], [10.82, lvClothWhite], [11.04, lvClothGrey]]) {
        // Hanger hook + wooden bar + clean draped shirt body (hangs y 1.00..1.40, clear of 0.92 counter!)
        const hk = addCast(new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 6, 12), lvBlackMat), upperCabG);
        hk.rotation.y = Math.PI / 2; hk.position.set(sx, 1.445, 20.060);
        block(upperCabG, lvWalnutMat, [sx - 0.010, 19.90, 0.020, 0.32, 1.395, 1.412], 0.5);
        block(upperCabG, sMat,        [sx - 0.022, 19.91, 0.044, 0.30, 1.010, 1.395], 0.6);
      }
      realView.add(upperCabG);
      // Continuous warm LED strip under upper cabinet (2,90 m · 9 W)
      cutLed(8.53, 20.26, 11.42, 20.26, 1.472, 0, -1, 0.56, 'lavadero', 3);

      // 6) PLACARD INTEGRAL DE GUARDADO PISO-TECHO EN PARED NORTE (x 10.10..12.24 · 2,14 × 0,55 × 2,60 m · 12 cm libre de V2 y 1,21 m libre antes de P2)
      const northWardG = new THREE.Group();
      tagInfo(northWardG, {
        name: 'Placard Piso-Techo Norte (2,14 m): Escobero y Blancos (0,62 m) + Módulo Técnico (1,52 m)', cat: 'Mobiliario · Lavadero',
        w: 2.14, h: H, d: 0.55, y0: 0.01, y1: H,
        notes: [
          'Módulo Derecho (62 cm): puerta piso-techo en nogal varillado (continuidad con Dormitorio/Oficina): escobero, tender plegado, blancos y stock',
          'Los módulos Izquierdo y Central (1,52 m) pasan a ser el módulo técnico de la caldera eléctrica y el termotanque (ver su ficha)',
          'Profundidad 55 cm: deja 1,25 m de pasillo libre frente a la mesada Sur y 1,21 m libres de ingreso desde puerta P2'
        ]
      });
      // Matte-black recessed plinth
      block(northWardG, lvBlackMat, [10.10, 17.846, 2.14, 0.51, 0.012, 0.080], 0.5);
      // Left + center bays (x 10.10..11.62) = TECHNICAL MODULE of the quoted electric boiler (radiant floor) and electric water
      // heater behind louvered walnut doors. No combustion: the louvers only vent the standby heat of the heater, boiler and
      // controls. The equipment itself is drawn in the water plan (Losa radiante / Agua caliente layers) with the makers'
      // sizes from heatEquip() (32-hvac.js): water heater hung in the left bay, boiler at the top of the center bay over
      // the three radiant manifolds.
      const techG = new THREE.Group(), eq = heatEquip();
      const m2 = v => v.toFixed(2).replace('.', ',');
      tagInfo(techG, {
        name: `Módulo Técnico: Caldera Eléctrica ${eq.boiler.kw} kW + Termotanque ${eq.dhw.nominalL} L + Colectores (1,52 m)`, cat: 'Climatización · Lavadero',
        w: 1.52, h: H, d: 0.55, y0: 0.08, y1: H,
        notes: [
          'Reemplaza el escobero y el nicho LED del placard: es el único tramo de pared del Lavadero sin aberturas ni muebles fijos (Oeste: tender + secarropa · Sur: mesada + lavarropas · Este: TP + puerta P2)',
          'Equipos del presupuesto del instalador (nada comprado todavía, a confirmar): se ven con sus medidas en el plano sanitario, capas «Agua caliente» y «Losa radiante»',
          `Módulo Izquierdo (62 cm): termotanque eléctrico ${eq.dhw.name} colgado en vertical (${m2(eq.dhw.w)} × ${m2(eq.dhw.d)} × ${m2(eq.dhw.h)} m, ${eq.dhw.nominalL} L nominales): entra con ${Math.round((0.62 - 0.036 - eq.dhw.w) / 2 * 100)} cm de cada lado, justo · arriba queda lugar para un vaso de expansión adicional si el instalador lo pide`,
          `Módulo Central (90 cm): caldera eléctrica ${eq.boiler.name} colgada arriba (${m2(eq.boiler.w)} × ${m2(eq.boiler.d)} × ${m2(eq.boiler.h)} m, de +1,40 a +${m2(1.40 + eq.boiler.h)} m) y los 3 colectores de la losa radiante abajo (M1 +1,20 · M2 +0,80 · M3 quincho +0,40 m) con sus cabezales termoeléctricos`,
          `Puertas de celosía en nogal: ventilan y se abren enteras (frente libre 1,25 m hasta la mesada) para el service · ${Math.round((0.90 - 0.018 - eq.boiler.w) / 2 * 100)} cm a cada lado de la caldera dentro del módulo, verificar con el manual`
        ]
      });
      block(techG, lvWalnutDkMat, [10.10, 17.846, 1.52, 0.500, 0.080, H - 0.004], 0.8);   // carcass
      for (const [dx, dw] of [[10.103, 0.614], [10.723, 0.445], [11.172, 0.445]]) {          // 3 louvered doors: stiles, rails, slats
        block(techG, lvWalnutMat, [dx, 18.346, 0.040, 0.050, 0.082, H - 0.006], 0.8);
        block(techG, lvWalnutMat, [dx + dw - 0.040, 18.346, 0.040, 0.050, 0.082, H - 0.006], 0.8);
        block(techG, lvWalnutMat, [dx + 0.040, 18.346, dw - 0.080, 0.050, 0.082, 0.170], 0.8);
        block(techG, lvWalnutMat, [dx + 0.040, 18.346, dw - 0.080, 0.050, H - 0.090, H - 0.006], 0.8);
        for (let y = 0.20; y < H - 0.12; y += 0.045) block(techG, lvWalnutMat, [dx + 0.040, 18.352, dw - 0.080, 0.036, y, y + 0.022], 0.6);
      }
      for (const px of [10.692, 11.135, 11.195]) block(techG, lvBlackMat, [px, 18.396, 0.014, 0.016, 0.96, 1.56], 0.4);
      realView.add(techG);
      // Right bay: Fluted walnut accent door for linens & stock (x 11.62..12.24)
      block(northWardG, lvWalnutDkMat, [11.62, 17.846, 0.62, 0.530, 0.080, H - 0.004], 0.8);
      for (let lx = 11.628; lx <= 12.218; lx += 0.038) {
        block(northWardG, lvWalnutMat, [lx, 18.376, 0.022, 0.020, 0.082, H - 0.006], 0.6);
      }
      block(northWardG, lvBlackMat, [11.635, 18.396, 0.014, 0.016, 0.96, 1.56], 0.4);
      realView.add(northWardG);

      // 7) TENDER DE TECHO RETRÁCTIL CON POLEAS NEGRO MATE (Zona Noroeste frente a Ventana Norte V2 · x 8.68..9.96, z 18.17..18.81:
      // 0.34 m off the glass so frame, cords and rods stay clear of the V2 head at +2.05)
      const ceilTenderG = new THREE.Group();
      tagInfo(ceilTenderG, {
        name: 'Tender de Techo Retráctil con Poleas (6 Varillas · 1,28 × 0,64 m)', cat: 'Zona Tender · Lavadero',
        w: 1.28, h: H - 2.02, d: 0.64, y0: 2.02, y1: H,
        notes: [
          'Sistema elevable con poleas y manivela/freno en pared Oeste: baja a +1,65 m para colgar y sube hasta +2,48 m dejando 100 % del espacio libre',
          'Ubicado directamente frente a ventana Norte V2 (sol directo todo el día en Córdoba + ventilación cruzada natural)',
          'Marco perimetral aluminio negro mate + 6 varillas inoxidables (~7,5 metros lineales de colgado aéreo en la capa de aire más cálido)'
        ]
      });
      const ctY = 2.04;
      // Ceiling pulley tracks
      for (const rz of [18.19, 18.79]) {
        block(ceilTenderG, lvBlackMat, [8.68, rz - 0.014, 1.28, 0.028, H - 0.022, H - 0.004], 0.4);
      }
      // 4 vertical pulley cords + ceiling routing cords toward West wall crank
      for (const [cx, cz] of [[8.72, 18.19], [9.92, 18.19], [8.72, 18.79], [9.92, 18.79]]) {
        const cord = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, H - ctY - 0.02, 6), wireMat), ceilTenderG);
        cord.position.set(cx, (H + ctY) / 2 - 0.01, cz);
      }
      // Wall pulley cleat/crank box on West wall (x 8.505, z 18.49, y 1.32)
      block(ceilTenderG, lvBlackMat, [8.494, 18.44, 0.028, 0.10, 1.24, 1.40], 0.4);
      const crank = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.09, 8).rotateZ(Math.PI / 2), lvSteelMat), ceilTenderG);
      crank.position.set(8.545, 1.32, 18.49);
      // Hanging matte-black perimeter frame + 6 brushed aluminum drying rods
      block(ceilTenderG, lvBlackMat, [8.68, 18.17, 1.28, 0.024, ctY - 0.012, ctY + 0.012], 0.4);
      block(ceilTenderG, lvBlackMat, [8.68, 18.786, 1.28, 0.024, ctY - 0.012, ctY + 0.012], 0.4);
      block(ceilTenderG, lvBlackMat, [8.68, 18.17, 0.024, 0.64, ctY - 0.012, ctY + 0.012], 0.4);
      block(ceilTenderG, lvBlackMat, [9.936, 18.17, 0.024, 0.64, ctY - 0.012, ctY + 0.012], 0.4);
      for (let i = 0; i < 6; i++) {
        const rz = 18.23 + i * 0.104;
        const rod = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.24, 10).rotateZ(Math.PI / 2), lvSteelMat), ceilTenderG);
        rod.position.set(9.32, ctY, rz);
      }
      // 2 neatly draped crisp neutral linen garments showing real drying scale (y 1.66..2.04, clear of floor tender)
      block(ceilTenderG, lvClothWhite, [8.86, 18.315, 0.42, 0.036, 1.66, ctY + 0.006], 0.5);
      block(ceilTenderG, lvClothSand,  [9.38, 18.525, 0.40, 0.036, 1.70, ctY + 0.006], 0.5);
      realView.add(ceilTenderG);

      // 8) TENDER DE PIE PLEGABLE DE DISEÑO (Bahía dedicada bajo Ventana V2 · x 8.70..9.86, z 18.08..18.62 · 1,02 m paso libre frente a mesada!)
      const floorTenderG = new THREE.Group();
      tagInfo(floorTenderG, {
        name: 'Tender de Pie Plegable de Diseño Negro Mate (1,16 × 0,54 m)', cat: 'Zona Tender · Lavadero',
        w: 1.16, h: 0.96, d: 0.54, y0: 0.01, y1: 0.96,
        notes: [
          'Bahía dedicada directamente bajo ventana Norte V2 (29 cm debajo del antepecho, no bloquea apertura ni luz natural)',
          'Incluso 100 % desplegado con alas laterales deja 1,02 m de pasillo libre frente a la pileta y mesada Sur',
          'Estructura acero tubular negro mate + 8 varillas aluminio (~10 metros lineales extra · total ~17,5 m sumando el tender de techo)',
          'Se pliega a 6 cm de espesor y cabe guardado dentro del módulo varillado (escobero) del placard Norte'
        ]
      });
      // Matte-black folding X-legs (front z 18.58 & back z 18.12)
      for (const lz of [18.12, 18.58]) {
        const legA = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1.06, 10), lvBlackMat), floorTenderG);
        legA.position.set(9.28, 0.445, lz); legA.rotation.z = 0.54;
        const legB = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1.06, 10), lvBlackMat), floorTenderG);
        legB.position.set(9.28, 0.445, lz); legB.rotation.z = -0.54;
      }
      // Bottom cross tie bars
      for (const bx of [9.01, 9.55]) {
        const tie = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.48, 10).rotateX(Math.PI / 2), lvBlackMat), floorTenderG);
        tie.position.set(bx, 0.028, 18.35);
      }
      // Main horizontal top frame (x 8.94..9.62, z 18.08..18.62, y 0.88)
      block(floorTenderG, lvBlackMat, [8.94, 18.08, 0.68, 0.020, 0.870, 0.890], 0.4);
      block(floorTenderG, lvBlackMat, [8.94, 18.60, 0.68, 0.020, 0.870, 0.890], 0.4);
      block(floorTenderG, lvBlackMat, [8.94, 18.08, 0.020, 0.54, 0.870, 0.890], 0.4);
      block(floorTenderG, lvBlackMat, [9.60, 18.08, 0.020, 0.54, 0.870, 0.890], 0.4);
      // Angled folding side wings (left x 8.70..8.94, right x 9.62..9.86, gently angled up to y 0.96)
      for (const [wx, dir] of [[8.82, -1], [9.74, 1]]) {
        for (const wz of [18.10, 18.60]) {
          const arm = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8).rotateZ(Math.PI / 2 + dir * 0.28), lvBlackMat), floorTenderG);
          arm.position.set(wx, 0.915, wz);
        }
        const tip = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 8).rotateX(Math.PI / 2), lvBlackMat), floorTenderG);
        tip.position.set(wx + dir * 0.12, 0.950, 18.35);
        for (const dx of [-0.04, 0.04]) {
          const wRod = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.50, 8).rotateX(Math.PI / 2), lvSteelMat), floorTenderG);
          wRod.position.set(wx + dx, 0.915 + (dir * dx) * 0.28, 18.35);
        }
      }
      // 6 central drying rods
      for (let i = 0; i < 6; i++) {
        const rz = 18.14 + i * 0.084;
        const rod = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.65, 8).rotateZ(Math.PI / 2), lvSteelMat), floorTenderG);
        rod.position.set(9.28, 0.880, rz);
      }
      // 2 neatly draped neutral towels on floor tender
      block(floorTenderG, lvClothGrey,  [9.02, 18.21, 0.28, 0.032, 0.56, 0.888], 0.5);
      block(floorTenderG, lvClothWhite, [9.34, 18.38, 0.24, 0.032, 0.60, 0.888], 0.5);
      realView.add(floorTenderG);

      // 9) CORTINA ROLLER SCREEN GRIS PERLA EN VENTANA NORTE V2 (x 8.74..9.97, y 1.84..2.10)
      const rollerG = new THREE.Group();
      tagInfo(rollerG, {
        name: 'Cortina Roller Screen Gris Perla (Ventana V2)', cat: 'Textiles · Lavadero',
        w: 1.24, h: 0.28, d: 0.06, y0: 1.84, y1: 2.12,
        notes: [
          'Tela screen microperforada 5 % filtro UV: tamiza sol Norte directo sin perder luz ni ventilación',
          'Cabezal cassette minimalista en aluminio negro mate a +2,08 m'
        ]
      });
      block(rollerG, lvBlackMat,  [8.735, 17.852, 1.245, 0.056, 2.060, 2.118], 0.4);
      block(rollerG, lvScreenMat, [8.745, 17.868, 1.225, 0.004, 1.855, 2.060], 0.6);
      block(rollerG, lvBlackMat,  [8.745, 17.864, 1.225, 0.012, 1.842, 1.858], 0.4);
      realView.add(rollerG);

      // 10) RADIADOR / SECARROPA ELÉCTRICO VERTICAL NEGRO MATE + PERCHEROS + CESTO FIBRA NATURAL (Pared Oeste x 8.493, z 18.74..19.44)
      const radG = new THREE.Group();
      tagInfo(radG, {
        name: 'Radiador Secarropa Eléctrico Slim Vertical Negro Mate (120 W)', cat: 'Climatización · Lavadero',
        w: 0.08, h: 1.12, d: 0.48, y0: 0.72, y1: 1.84,
        notes: [
          'Secarropa / toallero eléctrico vertical 48 × 112 cm en acero negro mate (120 W · termostato temporizador)',
          'Ubicado en pared Oeste junto a la zona de tender para acelerar el secado interior en días húmedos o invierno y evitar humedad',
          '10 barras horizontales calefaccionadas + 2 percheros murales negro mate contiguos'
        ]
      });
      for (const rz of [18.94, 19.38]) {
        const post = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.12, 12), lvBlackMat), radG);
        post.position.set(8.538, 1.28, rz);
      }
      for (let ri = 0; ri < 10; ri++) {
        const bar = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.44, 12).rotateX(Math.PI / 2), lvBlackMat), radG);
        bar.position.set(8.538, 0.78 + ri * 0.110, 19.16);
      }
      // Draped charcoal towel on heated drying radiator
      block(radG, lvClothGrey, [8.524, 19.01, 0.042, 0.30, 1.12, 1.46], 0.4);
      // 2 matte-black cylindrical hooks just North of radiator (z 18.74 & 18.84, y 1.56)
      for (const hz of [18.74, 18.84]) {
        const hb = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 14).rotateZ(Math.PI / 2), lvBlackMat), radG);
        hb.position.set(8.498, 1.56, hz);
        const hp = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.044, 12).rotateZ(Math.PI / 2), lvBlackMat), radG);
        hp.position.set(8.520, 1.56, hz);
      }
      realView.add(radG);

      // Natural woven seagrass round laundry basket tucked neatly below West wall radiator (x 8.74, z 19.22)
      const basketG = new THREE.Group();
      tagInfo(basketG, {
        name: 'Cesto de Ropa en Fibra Natural Trenzada (Ø 38 cm)', cat: 'Accesorios · Lavadero',
        w: 0.38, h: 0.46, d: 0.38, y0: 0.01, y1: 0.47,
        notes: ['Cesto redondo Ø 38 × 46 cm de seagrass trenzado con forro interior de lino lavable']
      });
      const bBody = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.190, 0.165, 0.44, 22), lvBasketMat), basketG);
      bBody.position.set(8.73, 0.232, 19.22);
      const bLiner = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.180, 0.175, 0.04, 20), lvClothWhite), basketG);
      bLiner.position.set(8.73, 0.445, 19.22);
      realView.add(basketG);

      // 11) ILUMINACIÓN ARQUITECTÓNICA LAVADERO (Perfil lineal negro mate 1,80 m 18 W + 2 spots IP44 8 W + LED alacena 9 W = ~35 W · ~380 lx)
      Z.watts += 18;
      const lvG = new THREE.Group();
      tagInfo(lvG, {
        name: 'Perfil Lineal LED Arquitectónico Negro Mate IP44 (Lavadero · 1,80 m)', cat: 'Iluminación · Lavadero',
        w: 1.80, h: 0.045, d: 0.065, y0: H - 0.048, y1: H - 0.004,
        notes: [
          'Perfil lineal arquitectónico embutido/aplicado negro mate IP44 · 18 W LED (~1750 lm · CRI ≥ 90)',
          'Alineado al eje del pasillo central entre mesada Sur y placard Norte · Complementado por 2 spots IP44 en zona tender + LED bajo alacena'
        ]
      });
      const lvB = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.032, 0.065), fixMat); lvB.position.set(10.50, H - 0.020, 19.02); lvG.add(lvB);
      const lvL = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.014, 0.048), Z.lensMat); lvL.position.set(10.50, H - 0.038, 19.02); lvG.add(lvL);
      realView.add(lvG);
      const lvPool = new THREE.Mesh(poolGeo, Z.poolMat); lvPool.position.set(10.50, 0.02, 19.02); lvPool.scale.set(2.8, 1, 1.8);
      Z.group.add(noPick(lvPool));
      downlight(9.28, 18.35, H - 0.01, 'lavadero', false, 4, 1.15, 'Spot IP44 Zona Tender Norte (Lavadero)');
      downlight(9.28, 19.22, H - 0.01, 'lavadero', false, 4, 1.15, 'Spot IP44 Zona Pileta / Doblado (Lavadero)');
      addZoneLight('lavadero', 10.35, 2.25, 19.02, 1.25, 6.2);
    }

