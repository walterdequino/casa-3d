    // 4G. BAÑO SERVICIO (3,7 m² · diseño continuo con Baño Principal · ~360 lx · 23 W LED)
    // Interior exacto según plano aprobado (Exp. 721): x 13.555..16.152 (2,60 m), z 18.926..20.344 (1,42 m), y 0..2.63 m
    // Puerta P2 Oeste (z 19.634..20.334, abre adentro x 13.55..14.25) · Ventana V6 Este en ducha (z 19.273..20.123, y 1.60..2.25)
    // Pared húmeda única Norte (z 18.926): Vanitory 0,74 m + Bidet + Inodoro + Ducha walk-in Este (x 15.42..16.15)
    {
      const Z = ZONES.bano_serv;
      Z.watts += 15; // espejo circular LED 8 W + tira LED bajo vanitory 3 W + nicho ducha IP67 2 W + LED bajo mueble superior 2 W

      // Procedural large-format 60×120 cm porcelain wall tiles (continuity with Baño Principal: dark slate in shower, warm light stone on dry walls)
      const makeWallTileTex = (baseHex, mottleCols, groutHex) => {
        const s = 512, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
        gc.fillStyle = baseHex; gc.fillRect(0, 0, s, s);
        gh.fillStyle = '#dcdcdc'; gh.fillRect(0, 0, s, s);
        mottle(gc, 1400, mottleCols, [8, 36], [0.14, 0.28], true);
        // Horizontal 120×60 cm joints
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
      const [bsDarkTex, bsDarkNorm] = makeWallTileTex('#62666c', ['#6d7278', '#565a60', '#676b72', '#4d5157'], '#3d4046');
      const [bsLightTex, bsLightNorm] = makeWallTileTex('#c4c7cb', ['#cfd2d6', '#b7bbc0', '#c9ccd0', '#adb2b8'], '#8e9399');
      const bsDarkTileMat = new THREE.MeshStandardMaterial({ map: bsDarkTex, normalMap: bsDarkNorm, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.56, envMapIntensity: 0.95 });
      const bsLightTileMat = new THREE.MeshStandardMaterial({ map: bsLightTex, normalMap: bsLightNorm, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.48, envMapIntensity: 1.05 });
      const bsFloorDarkMat = new THREE.MeshStandardMaterial({ map: bsDarkTex, normalMap: bsDarkNorm, normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.76, envMapIntensity: 0.7 });
      const bsCeramicMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.08, metalness: 0.02, envMapIntensity: 1.85 });
      const bsBlackMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.55 });
      const bsSteelMat = new THREE.MeshStandardMaterial({ color: 0xb8bec4, roughness: 0.24, metalness: 0.92, envMapIntensity: 1.7 });
      const bsMarbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf4f5f6, roughness: 0.16, metalness: 0.04, envMapIntensity: 1.65 });
      const bsWalnutMat = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.5, 0.5), color: 0x6b4b32, roughness: 0.52, envMapIntensity: 0.85 });
      const bsGlassMat = new THREE.MeshStandardMaterial({ color: 0xcbe8e8, roughness: 0.04, metalness: 0.05, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.35 });
      const bsTowelLightMat = new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.96, envMapIntensity: 0.35 });
      const bsTowelGreyMat = new THREE.MeshStandardMaterial({ color: 0x767b82, roughness: 0.96, envMapIntensity: 0.35 });
      const bsAmberMat = new THREE.MeshStandardMaterial({ color: 0x6b3a16, roughness: 0.18, metalness: 0.05, envMapIntensity: 1.4 });
      const bsNicheBackMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.6 });

      const bsAdd = (mesh, parent) => { mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };

      // 1) Revestimientos de porcelanato 60×120 en paredes interiores (respetando 100 % puerta P2 y ventana V6 + antepecho; noPick para selección limpia)
      const cladG = new THREE.Group();
      // North wall (z = 18.926..18.940): light stone grey in dry zone (x 13.569..15.420), dark slate in shower (x 15.420..16.138)
      trackWall(block(cladG, bsLightTileMat, [13.569, 18.926, 1.851, 0.014, 0, H], 1.2));
      trackWall(block(cladG, bsDarkTileMat,  [15.420, 18.926, 0.718, 0.014, 0, H], 1.2));
      // South wall (z = 20.330..20.344): light stone grey in dry zone, dark slate in shower
      trackWall(block(cladG, bsLightTileMat, [13.569, 20.330, 1.851, 0.014, 0, H], 1.2));
      trackWall(block(cladG, bsDarkTileMat,  [15.420, 20.330, 0.718, 0.014, 0, H], 1.2));
      // West wall (x = 13.555..13.569): light stone grey cutting cleanly around door P2 (z 19.634..20.334, y 0..2.10)
      trackWall(block(cladG, bsLightTileMat, [13.555, 18.926, 0.014, 0.706, 0, H], 1.2));
      trackWall(block(cladG, bsLightTileMat, [13.555, 19.632, 0.014, 0.712, 2.102, H], 1.2));
      // East wall inside shower (x = 16.138..16.152): dark slate cutting cleanly around window V6 (z 19.273..20.123, y 1.60..2.25) & sill ledge (y 1.56..1.60, z 19.243..20.153)
      trackWall(block(cladG, bsDarkTileMat,  [16.138, 18.926, 0.014, 1.418, 0, 1.560], 1.2));
      trackWall(block(cladG, bsDarkTileMat,  [16.138, 18.926, 0.014, 0.317, 1.560, 2.255], 1.2));
      trackWall(block(cladG, bsDarkTileMat,  [16.138, 19.243, 0.014, 0.029, 1.600, 2.255], 1.2));
      trackWall(block(cladG, bsDarkTileMat,  [16.138, 20.124, 0.014, 0.029, 1.600, 2.255], 1.2));
      trackWall(block(cladG, bsDarkTileMat,  [16.138, 20.153, 0.014, 0.191, 1.560, 2.255], 1.2));
      trackWall(block(cladG, bsDarkTileMat,  [16.138, 18.926, 0.014, 1.418, 2.255, H], 1.2));
      // Anti-slip dark slate shower floor (x 15.420..16.138, z 18.940..20.330) + East stainless linear drain + matte-black water-stop curb
      block(cladG, bsFloorDarkMat, [15.420, 18.940, 0.718, 1.390, 0, 0.014], 1.2);
      block(cladG, bsSteelMat,     [16.035, 19.273, 0.062, 0.850, 0.013, 0.017], 0.5);
      block(cladG, bsBlackMat,     [15.409, 18.940, 0.022, 1.390, 0, 0.024], 0.5);
      realView.add(noPick(cladG));

      // 2) Nicho empotrado en pared Este de ducha con tira LED IP67 + frascos (centrado exactamente bajo ventana V6 en z = 19.70)
      const nicheG = new THREE.Group();
      tagInfo(nicheG, {
        name: 'Nicho Empotrado de Ducha con LED', cat: 'Diseño · Baño Servicio',
        w: 0.60, h: 0.32, d: 0.12, y0: 1.08, y1: 1.40,
        notes: [
          'Nicho iluminado 60 × 32 cm centrado en pared Este bajo ventana V6 (despeje 16 cm bajo antepecho)',
          'Tira LED IP67 oculta en perfil superior negro mate (2 W · sincronizada con iluminación del baño)',
          'Revestido en porcelanato grafito con estante inferior para frascos y jabones'
        ]
      });
      const nz0 = 19.398, nw = 0.60, ny0 = 1.08, nh = 0.32;
      block(nicheG, bsBlackMat, [16.086, nz0, 0.052, nw, ny0, ny0 + 0.018], 0.4);                      // bottom shelf lip (supports bottles)
      block(nicheG, bsBlackMat, [16.114, nz0, 0.024, nw, ny0 + nh - 0.018, ny0 + nh], 0.4);            // top frame
      block(nicheG, bsBlackMat, [16.114, nz0, 0.024, 0.018, ny0, ny0 + nh], 0.4);                      // North jamb
      block(nicheG, bsBlackMat, [16.114, nz0 + nw - 0.018, 0.024, 0.018, ny0, ny0 + nh], 0.4);         // South jamb
      block(nicheG, bsNicheBackMat, [16.130, nz0 + 0.018, 0.008, nw - 0.036, ny0 + 0.018, ny0 + nh - 0.018], 0.5);
      const nLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, nw - 0.06), Z.lensMat);
      nLed.position.set(16.120, ny0 + nh - 0.024, nz0 + nw / 2); nicheG.add(nLed);
      const nWash = new THREE.Mesh(new THREE.PlaneGeometry(nw - 0.04, nh - 0.04), Z.poolMat);
      nWash.position.set(16.124, ny0 + nh / 2, nz0 + nw / 2); nWash.rotation.y = -Math.PI / 2;
      Z.group.add(noPick(nWash));
      for (const [bzN, rB, hB, matB] of [[nz0 + 0.16, 0.026, 0.155, bsAmberMat], [nz0 + 0.25, 0.024, 0.135, bsBlackMat], [nz0 + 0.34, 0.022, 0.115, bsCeramicMat]]) {
        const bBody = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(rB, rB * 1.05, hB, 16), matB), nicheG);
        bBody.position.set(16.106, ny0 + 0.018 + hB / 2, bzN);
        const bPump = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.010, 0.026, 10), bsBlackMat), nicheG);
        bPump.position.set(16.106, ny0 + 0.018 + hB + 0.013, bzN);
      }
      realView.add(nicheG);

      // 3) Columna de Ducha Empotrada Negra Mate en pared Norte de ducha (x = 15.78 · 100 % cañerías concentradas en una sola pared Norte!)
      const shFixG = new THREE.Group();
      tagInfo(shFixG, {
        name: 'Columna de Ducha Empotrada Negra Mate', cat: 'Grifería · Baño Servicio',
        w: 0.36, h: 1.28, d: 0.46, y0: 1.04, y1: 2.27,
        notes: [
          'Instalada en pared húmeda Norte (x = 15,78 m) para concentrar el 100 % de las cañerías en una sola línea',
          'Flor de ducha lluvia cuadrada extraplana 25 × 25 cm a +2,22 m con brazo mural',
          'Monocomando empotrado con desviador a +1,12 m y duchador de mano cilíndrico negro mate'
        ]
      });
      // Wall escutcheon plate + mixer + diverter on North wall (z = 18.940)
      block(shFixG, bsBlackMat, [15.71, 18.940, 0.14, 0.016, 1.04, 1.24], 0.3);
      const mixKnob = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.045, 16).rotateX(Math.PI / 2), bsBlackMat), shFixG);
      mixKnob.position.set(15.78, 1.11, 18.972);
      const mixLever = bsAdd(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.085, 0.016), bsBlackMat), shFixG);
      mixLever.position.set(15.78, 1.14, 18.992);
      const divKnob = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.032, 14).rotateX(Math.PI / 2), bsBlackMat), shFixG);
      divKnob.position.set(15.78, 1.20, 18.968);
      // Overhead shower arm projecting South (+z) + 25×25 cm rain head
      block(shFixG, bsBlackMat, [15.768, 18.940, 0.024, 0.38, 2.24, 2.264], 0.3);
      block(shFixG, bsBlackMat, [15.655, 19.195, 0.25, 0.25, 2.21, 2.228], 0.3);
      // Cylindrical handheld shower wand & wall bracket beside mixer
      const wandHolder = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.042, 12).rotateX(Math.PI / 2), bsBlackMat), shFixG);
      wandHolder.position.set(15.96, 1.16, 18.962);
      const wand = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.20, 14), bsBlackMat), shFixG);
      wand.position.set(15.96, 1.16, 18.982);
      realView.add(shFixG);

      // 4) Mampara de Vidrio Templado 10 mm de pared Norte a Sur (x = 15.420 · 1,39 m · paño fijo Norte + puerta Sur)
      const scrG = new THREE.Group();
      tagInfo(scrG, {
        name: 'Mampara de Ducha Vidrio Templado 10 mm (1,39 m)', cat: 'Carpintería · Baño Servicio',
        w: 0.04, h: 2.09, d: 1.39, y0: 0.014, y1: 2.104,
        notes: [
          'Vidrio templado de seguridad 10 mm transparente de pared Norte a pared Sur en x = 15,42 m',
          'Paño fijo Norte (0,74 m) protegiendo el inodoro + puerta de acceso Sur (0,65 m) con barrido libre hacia pasillo',
          'Perfilería U, parante divisor, riel superior estructural y tirador vertical doble en acero negro mate'
        ]
      });
      const sgX = 15.420, sgY0 = 0.014, sgH = 2.09;
      const gFix  = new THREE.Mesh(new THREE.BoxGeometry(0.012, sgH, 0.72), bsGlassMat);
      gFix.position.set(sgX, sgY0 + sgH / 2, 19.31); gFix.renderOrder = 3; scrG.add(gFix);
      const gDoor = new THREE.Mesh(new THREE.BoxGeometry(0.012, sgH - 0.015, 0.62), bsGlassMat);
      gDoor.position.set(sgX, sgY0 + sgH / 2, 20.00); gDoor.renderOrder = 3; scrG.add(gDoor);
      // Matte-black wall U-channels, central jamb post & wall-to-wall top header rail
      block(scrG, bsBlackMat, [sgX - 0.014, 18.940, 0.028, 0.022, sgY0, sgY0 + sgH], 0.4);                 // North wall U-channel
      block(scrG, bsBlackMat, [sgX - 0.014, 19.670, 0.028, 0.020, sgY0, sgY0 + sgH], 0.4);                 // Central door jamb post
      block(scrG, bsBlackMat, [sgX - 0.014, 20.308, 0.028, 0.022, sgY0, sgY0 + sgH], 0.4);                 // South wall U-channel
      block(scrG, bsBlackMat, [sgX - 0.013, 18.940, 0.026, 1.390, sgY0 + sgH - 0.022, sgY0 + sgH], 0.4);   // Wall-to-wall top rail
      for (const hx of [sgX - 0.042, sgX + 0.042]) {
        const pull = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.34, 12), bsBlackMat), scrG);
        pull.position.set(hx, 1.06, 19.77);
      }
      realView.add(scrG);

      // 5) Vanitory Flotante Nogal Varillado + Mesada Calacatta (esquina NO x 13.575..14.315, z 18.940..19.390 · despeje 24 cm antes de P2!)
      const vanG = new THREE.Group();
      tagInfo(vanG, {
        name: 'Vanitory Flotante Nogal + Mesada Calacatta (0,74 m)', cat: 'Mobiliario · Baño Servicio',
        w: 0.74, h: 0.42, d: 0.45, y0: 0.44, y1: 0.86,
        notes: [
          'Mueble suspendido compacto 74 × 45 cm en nogal oscuro varillado (despeje inferior 44 cm)',
          'Profundidad eficiente 45 cm: deja 24 cm libres antes del marco de puerta P2 y 94 cm de paso al frente',
          '2 cajones de extracción total con cierre suave + tira LED cálida inferior indirecta (3 W)',
          'Mesada en mármol/cuarzo blanco Calacatta (espesor 4 cm) con accesorios minimalistas'
        ]
      });
      // Main cabinet body
      block(vanG, bsWalnutMat, [13.580, 18.942, 0.730, 0.420, 0.44, 0.82], 0.8);
      // 3D vertical fluted walnut slats along South front facade (z = 19.362..19.378)
      for (let sx = 13.592; sx <= 14.290; sx += 0.036) {
        block(vanG, bsWalnutMat, [sx, 19.362, 0.020, 0.016, 0.445, 0.812], 0.5);
      }
      // Matte-black horizontal finger-pull shadow reveal & drawer divider (2 deep soft-close drawers)
      block(vanG, bsBlackMat, [13.580, 19.360, 0.730, 0.020, 0.805, 0.82], 0.4);
      block(vanG, bsBlackMat, [13.580, 19.361, 0.730, 0.019, 0.625, 0.635], 0.4);
      // Calacatta marble countertop
      block(vanG, bsMarbleMat, [13.575, 18.940, 0.740, 0.450, 0.82, 0.86], 0.9);
      // Under-vanitory warm LED strip + soft floor wash
      const vLed = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.012, 0.018), Z.lensMat);
      vLed.position.set(13.945, 0.434, 19.24); vanG.add(vLed);
      const vFloorGlow = new THREE.Mesh(poolGeo, Z.poolMat);
      vFloorGlow.position.set(13.945, 0.014, 19.22); vFloorGlow.scale.set(0.84, 1, 0.58);
      Z.group.add(noPick(vFloorGlow));
      // Compact marble tray + matte-black soap dispenser + ceramic tumbler (West side) + folded linen hand towel (East side)
      block(vanG, bsMarbleMat, [13.60, 19.04, 0.135, 0.24, 0.86, 0.874], 0.4);
      const soapB = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.030, 0.125, 18), bsBlackMat), vanG); soapB.position.set(13.668, 0.936, 19.105);
      const soapP = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.011, 0.030, 12), bsBlackMat), vanG); soapP.position.set(13.668, 1.012, 19.105);
      const cup = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.090, 18), bsCeramicMat), vanG); cup.position.set(13.668, 0.919, 19.215);
      block(vanG, bsTowelLightMat, [14.16, 19.15, 0.13, 0.19, 0.86, 0.908], 0.4);
      realView.add(vanG);

      // 6) Bacha de Apoyo Esculpida (LatheGeometry Ø 38 cm) + Grifería Pico Alto Negra Mate (x = 13.945)
      const sinkG = new THREE.Group();
      tagInfo(sinkG, {
        name: 'Bacha de Apoyo Cerámica + Grifería Pico Alto', cat: 'Sanitarios · Baño Servicio',
        w: 0.38, h: 0.31, d: 0.42, y0: 0.86, y1: 1.17,
        notes: [
          'Bacha de apoyo circular compacta Ø 38 × 13,5 cm en porcelana sanitaria blanca brillo',
          'Centrada en eje x = 13,95 m sobre mesada Calacatta',
          'Grifería monocomando pico alto y válvula click-clack en acero negro mate'
        ]
      });
      const sinkProfile = [
        new THREE.Vector2(0.001, 0.000), new THREE.Vector2(0.120, 0.000),
        new THREE.Vector2(0.158, 0.026), new THREE.Vector2(0.184, 0.080),
        new THREE.Vector2(0.190, 0.135), new THREE.Vector2(0.177, 0.135),
        new THREE.Vector2(0.168, 0.080), new THREE.Vector2(0.134, 0.030),
        new THREE.Vector2(0.030, 0.017), new THREE.Vector2(0.001, 0.017)
      ];
      const sinkMesh = bsAdd(new THREE.Mesh(new THREE.LatheGeometry(sinkProfile, 36), bsCeramicMat), sinkG);
      sinkMesh.position.set(13.945, 0.86, 19.185);
      const drainCap = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 18), bsBlackMat), sinkG);
      drainCap.position.set(13.945, 0.880, 19.185);
      // High-arc matte-black faucet behind basin (pointing South +z)
      const fBase = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.022, 0.28, 18), bsBlackMat), sinkG);
      fBase.position.set(13.945, 1.00, 18.985);
      const fSpout = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.010, 0.15, 14).rotateX(Math.PI / 2), bsBlackMat), sinkG);
      fSpout.position.set(13.945, 1.11, 19.060);
      const fTip = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.008, 0.024, 12), bsBlackMat), sinkG);
      fTip.position.set(13.945, 1.098, 19.130);
      const fHandle = bsAdd(new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.012, 0.020), bsBlackMat), sinkG);
      fHandle.position.set(13.970, 1.148, 18.985);
      realView.add(sinkG);

      // 7) Espejo Circular Retroiluminado LED IP44 Ø 70 cm con marco fino negro mate (x = 13.945, y = 1.48)
      const smG = new THREE.Group();
      tagInfo(smG, {
        name: 'Espejo Circular Retroiluminado LED Ø 70 cm', cat: 'Iluminación · Baño Servicio',
        w: 0.70, h: 0.70, d: 0.04, y0: 1.13, y1: 1.83,
        notes: [
          'Espejo circular Ø 70 cm centrado sobre bacha con marco perimetral fino negro mate',
          'Halo LED perimetral indirecto cálido (8 W · ~760 lm · IP44) + desempañador táctil'
        ]
      });
      const smGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.340, 0.340, 0.016, 40).rotateX(Math.PI / 2), mirrorGlassMat);
      smGlass.position.set(13.945, 1.48, 18.972); smG.add(smGlass);
      const smFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.352, 0.020, 40).rotateX(Math.PI / 2), bsBlackMat);
      smFrame.position.set(13.945, 1.48, 18.964); smG.add(smFrame);
      const smRim = new THREE.Mesh(new THREE.TorusGeometry(0.356, 0.010, 10, 40), Z.lensMat);
      smRim.position.set(13.945, 1.48, 18.952); smG.add(smRim);
      realView.add(smG);
      const smHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), Z.poolMat);
      smHalo.position.set(13.945, 1.48, 18.943);
      Z.group.add(noPick(smHalo));

      // 8) Mueble Superior Flotante Nogal + Estante Abierto con LED (pared Norte sobre bidet e inodoro, x 14.52..15.32, y 1.46..2.08)
      const cabG = new THREE.Group();
      tagInfo(cabG, {
        name: 'Botiquín / Mueble Superior Flotante Nogal + Estante', cat: 'Mobiliario · Baño Servicio',
        w: 0.80, h: 0.62, d: 0.20, y0: 1.46, y1: 2.08,
        notes: [
          'Almacenamiento vertical inteligente 80 × 62 × 20 cm sobre bidet e inodoro (sin interferir con uso)',
          'Módulo superior cerrado en nogal (2 puertas push-to-open para papel y artículos de limpieza)',
          'Estante inferior abierto con marco negro mate para toallas enrolladas y difusor + LED cálido inferior (2 W)'
        ]
      });
      // Upper closed walnut cabinet (y = 1.69..2.08, d = 0.20)
      block(cabG, bsWalnutMat, [14.52, 18.940, 0.80, 0.20, 1.69, 2.08], 0.7);
      // Matte-black slim perimeter accent & center door reveal
      block(cabG, bsBlackMat, [14.52, 19.134, 0.80, 0.008, 2.070, 2.082], 0.4);
      block(cabG, bsBlackMat, [14.52, 19.134, 0.80, 0.008, 1.688, 1.700], 0.4);
      block(cabG, bsBlackMat, [14.916, 19.136, 0.008, 0.008, 1.69, 2.08], 0.4);
      // Lower open display shelf (y = 1.46..1.69, d = 0.18) with thin matte-black side supports
      block(cabG, bsWalnutMat, [14.52, 18.940, 0.80, 0.18, 1.46, 1.484], 0.6);
      block(cabG, bsBlackMat,  [14.52, 18.940, 0.014, 0.18, 1.46, 1.69], 0.4);
      block(cabG, bsBlackMat,  [15.306, 18.940, 0.014, 0.18, 1.46, 1.69], 0.4);
      // Subtle underside warm LED strip
      const cLed = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.010, 0.014), Z.lensMat);
      cLed.position.set(14.92, 1.454, 19.01); cabG.add(cLed);
      // Rolled spa towels & minimalist reed diffuser on open shelf
      for (const tx of [14.66, 14.79]) {
        const rTow = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.145, 18).rotateX(Math.PI / 2), bsTowelLightMat), cabG);
        rTow.position.set(tx, 1.536, 19.035);
      }
      const rTowTop = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.145, 18).rotateX(Math.PI / 2), bsTowelGreyMat), cabG);
      rTowTop.position.set(14.725, 1.622, 19.035);
      const diffB = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.095, 16), bsAmberMat), cabG);
      diffB.position.set(15.14, 1.532, 19.035);
      for (const [rx, rz] of [[-0.012, -0.008], [0.002, 0.010], [0.014, -0.006]]) {
        const reed = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.13, 6), bsBlackMat), cabG);
        reed.position.set(15.14 + rx, 1.615, 19.035 + rz);
        reed.rotation.z = rx * -10;
      }
      realView.add(cabG);

      // 9) Bidet Minimalista Cerámico + Grifería Negra Mate (pared Norte, x = 14.62, z = 18.94..19.46 según plano)
      const bidG = new THREE.Group();
      tagInfo(bidG, {
        name: 'Bidet Línea Minimalista + Grifería Negra Mate', cat: 'Sanitarios · Baño Servicio',
        w: 0.35, h: 0.40, d: 0.52, y0: 0, y1: 0.40,
        notes: [
          'Bidet corto carenado blanco brillante a juego con inodoro',
          'Grifería mezcladora con transferencia y lluvia en acero negro mate',
          'Ubicado sobre pared húmeda Norte en eje x = 14,62 m (13 cm libre desde vanitory)'
        ]
      });
      const bidX = 14.62, bidZ = 19.22;
      const bidBody = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.170, 0.152, 0.385, 28), bsCeramicMat), bidG);
      bidBody.scale.set(1.0, 1.0, 1.32); bidBody.position.set(bidX, 0.192, bidZ);
      block(bidG, bsCeramicMat, [bidX - 0.170, 18.940, 0.340, 0.25, 0, 0.385], 0.5);
      const bidRim = bsAdd(new THREE.Mesh(new THREE.TorusGeometry(0.130, 0.023, 12, 28).rotateX(Math.PI / 2), bsCeramicMat), bidG);
      bidRim.scale.set(1.0, 1.0, 1.24); bidRim.position.set(bidX, 0.388, bidZ + 0.03);
      const bidBowl = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.068, 0.015, 20), new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.14 })), bidG);
      bidBowl.scale.set(1.0, 1.0, 1.2); bidBowl.position.set(bidX, 0.378, bidZ + 0.03);
      for (const bxOff of [-0.072, 0, 0.072]) {
        const tap = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, bxOff === 0 ? 0.072 : 0.050, 12), bsBlackMat), bidG);
        tap.position.set(bidX + bxOff, 0.385 + (bxOff === 0 ? 0.036 : 0.025), 19.015);
      }
      realView.add(bidG);

      // 10) Inodoro Corto Carenado + Depósito Apoyado Dual-Flush Negro Mate + Portarrollo (pared Norte, x = 15.13, z = 18.94..19.49)
      const wcG = new THREE.Group();
      tagInfo(wcG, {
        name: 'Inodoro Corto Minimalista + Depósito Apoyado', cat: 'Sanitarios · Baño Servicio',
        w: 0.36, h: 0.82, d: 0.55, y0: 0, y1: 0.82,
        notes: [
          'Inodoro corto carenado blanco brillante con tapa soft-close (paso libre frontal 84 cm)',
          'Depósito delgado apoyado con descarga dual negra mate (3 / 6 L)',
          'Portarrollo mural entre bidet e inodoro y escobillero cilíndrico en acero negro mate'
        ]
      });
      const wcX = 15.13, wcZ = 19.23;
      const wcBase = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.156, 0.39, 28), bsCeramicMat), wcG);
      wcBase.scale.set(1.0, 1.0, 1.38); wcBase.position.set(wcX, 0.195, wcZ);
      block(wcG, bsCeramicMat, [wcX - 0.172, 18.940, 0.344, 0.26, 0, 0.39], 0.5);
      const wcSeat = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.028, 28), bsCeramicMat), wcG);
      wcSeat.scale.set(1.0, 1.0, 1.36); wcSeat.position.set(wcX, 0.405, wcZ + 0.01);
      // Slim cistern tank against North wall + matte-black dual flush button
      block(wcG, bsCeramicMat, [wcX - 0.175, 18.942, 0.350, 0.145, 0.39, 0.81], 0.5);
      const flushBtn = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 18), bsBlackMat), wcG);
      flushBtn.position.set(wcX, 0.816, 19.015);
      // Matte-black toilet roll holder mounted cleanly between bidet & WC (x = 14.87, y = 0.66)
      block(wcG, bsBlackMat, [14.81, 18.940, 0.125, 0.068, 0.655, 0.672], 0.3);
      const tpRoll = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.102, 16).rotateZ(Math.PI / 2), bsTowelLightMat), wcG);
      tpRoll.position.set(14.872, 0.663, 18.995);
      // Minimalist matte-black toilet brush tucked neatly beside WC (clear of shower glass x = 15.42)
      const brCup = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.15, 16), bsBlackMat), wcG);
      brCup.position.set(15.35, 0.075, 19.03);
      const brStem = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 10), bsBlackMat), wcG);
      brStem.position.set(15.35, 0.26, 19.03);
      realView.add(wcG);

      // 11) Toallero Radiador Eléctrico Negro Mate (pared Sur x 14.62..15.06 · 100 % libre del barrido de puerta P2 x <= 14.25!)
      const radG = new THREE.Group();
      tagInfo(radG, {
        name: 'Toallero Radiador Eléctrico Negro Mate', cat: 'Climatización · Baño Servicio',
        w: 0.44, h: 0.82, d: 0.07, y0: 0.96, y1: 1.78,
        notes: [
          'Secatoallas eléctrico slim 44 × 82 cm en acero pintado negro mate (75 W)',
          '8 barras horizontales calefaccionadas en pared Sur (36 cm libres al Este del barrido máximo de P2)'
        ]
      });
      for (const rx of [14.64, 15.04]) {
        const post = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.82, 12), bsBlackMat), radG);
        post.position.set(rx, 1.37, 20.285);
      }
      for (let ri = 0; ri < 8; ri++) {
        const bar = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.40, 12).rotateZ(Math.PI / 2), bsBlackMat), radG);
        bar.position.set(14.84, 1.01 + ri * 0.102, 20.285);
      }
      // Draped charcoal-grey spa towel on radiator
      block(radG, bsTowelGreyMat, [14.69, 20.262, 0.30, 0.042, 1.19, 1.44], 0.4);
      realView.add(radG);

      // 12) Percheros Dobles Negro Mate en pared Sur a la salida de ducha (x = 15.20 & 15.31, y = 1.54)
      const hookG = new THREE.Group();
      tagInfo(hookG, {
        name: 'Percheros Murales Negro Mate (Salida de Ducha)', cat: 'Accesorios · Baño Servicio',
        w: 0.16, h: 0.05, d: 0.05, y0: 1.515, y1: 1.565,
        notes: [
          '2 percheros cilíndricos en acero negro mate en pared Sur a 15 cm de la puerta de ducha',
          'Acceso inmediato a bata o toallón al salir de la ducha sin mojar la zona seca'
        ]
      });
      for (const hx of [15.20, 15.31]) {
        const hBase = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 14).rotateX(Math.PI / 2), bsBlackMat), hookG);
        hBase.position.set(hx, 1.54, 20.325);
        const hPeg = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.042, 12).rotateX(Math.PI / 2), bsBlackMat), hookG);
        hPeg.position.set(hx, 1.54, 20.304);
        const hCap = bsAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 14).rotateX(Math.PI / 2), bsBlackMat), hookG);
        hCap.position.set(hx, 1.54, 20.282);
      }
      realView.add(hookG);

      // 13) Iluminación de techo: 2 spots IP65 alineados (zona seca x 14,48 + ducha x 15,78 en eje central z 19,63) + luz general
      downlight(14.48, 19.63, H - 0.01, 'bano_serv', false, 4, 0.95, 'Spot IP65 Zona Seca (Baño Servicio)');
      downlight(15.78, 19.63, H - 0.01, 'bano_serv', false, 4, 0.72, 'Spot IP65 Ducha (Baño Servicio)');
      addZoneLight('bano_serv', 14.85, 2.25, 19.63, 0.95, 4.8);
    }

