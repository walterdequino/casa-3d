    // 4F. BAÑO PRINCIPAL (6,2 m² · Diseño integral arquitectónico + 30 W LED)
    // Interior exacto según plano aprobado: x 15.317..17.691 (2,37 m), z 5.708..8.307 (2,60 m), y 0..2.63 m
    // Puerta P2 Oeste (z 6.89..7.59) · Ventana V1 Norte (x 15.50..17.50, y 2.00..2.40) · Ducha Norte · Vanitory Este · Inodoro/Bidet Sur
    {
      const Z = ZONES.bano_ppal;
      Z.watts += 18; // espejo LED 12W + tira LED bajo vanitory 4W + nicho ducha LED 2W
      // Procedural large-format 60x120 porcelain wall tiles (dark slate grey for shower, light stone grey for wet walls)
      const makeWallTileTex = (baseHex, mottleCols, groutHex) => {
        const s = 512, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
        gc.fillStyle = baseHex; gc.fillRect(0, 0, s, s);
        gh.fillStyle = '#dcdcdc'; gh.fillRect(0, 0, s, s);
        mottle(gc, 1400, mottleCols, [8, 36], [0.14, 0.28], true);
        // Horizontal 120x60 cm joints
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
      const [bDarkTex, bDarkNorm] = makeWallTileTex('#62666c', ['#6d7278', '#565a60', '#676b72', '#4d5157'], '#3d4046');
      const [bLightTex, bLightNorm] = makeWallTileTex('#c4c7cb', ['#cfd2d6', '#b7bbc0', '#c9ccd0', '#adb2b8'], '#8e9399');
      const bathDarkTileMat = new THREE.MeshStandardMaterial({ map: bDarkTex, normalMap: bDarkNorm, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.56, envMapIntensity: 0.95 });
      const bathLightTileMat = new THREE.MeshStandardMaterial({ map: bLightTex, normalMap: bLightNorm, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.48, envMapIntensity: 1.05 });
      const bathFloorDarkMat = new THREE.MeshStandardMaterial({ map: bDarkTex, normalMap: bDarkNorm, normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.76, envMapIntensity: 0.7 });
      const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.08, metalness: 0.02, envMapIntensity: 1.85 });
      const blackMetalMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.55 });
      const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0xb8bec4, roughness: 0.24, metalness: 0.92, envMapIntensity: 1.7 });
      const bathMarbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf4f5f6, roughness: 0.16, metalness: 0.04, envMapIntensity: 1.65 });
      const bathWalnutMat = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.5, 0.5), color: 0x6b4b32, roughness: 0.52, envMapIntensity: 0.85 });
      const showerGlassMat = new THREE.MeshStandardMaterial({ color: 0xcbe8e8, roughness: 0.04, metalness: 0.05, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.35 });
      const towelLightMat = new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.96, envMapIntensity: 0.35 });
      const towelGreyMat = new THREE.MeshStandardMaterial({ color: 0x767b82, roughness: 0.96, envMapIntensity: 0.35 });
      const amberBottleMat = new THREE.MeshStandardMaterial({ color: 0x6b3a16, roughness: 0.18, metalness: 0.05, envMapIntensity: 1.4 });

      const bpAdd = (mesh, parent) => { mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };

      // 1) Revestimientos de porcelanato en paredes interiores (respetando 100% la ventana V1 y puerta P2; noPick para que muros y piso se seleccionen limpio)
      const cladG = new THREE.Group();
      // North wall below V1 (y 0..1.99), left/right piers beside V1 (x 15.317..15.504 & 17.504..17.685), and lintel above V1 (y 2.405..H)
      trackWall(block(cladG, bathDarkTileMat, [15.317, 5.708, 2.368, 0.014, 0, 1.99], 1.2));
      trackWall(block(cladG, bathDarkTileMat, [15.317, 5.708, 0.186, 0.014, 1.99, H], 1.2));
      trackWall(block(cladG, bathDarkTileMat, [17.504, 5.708, 0.181, 0.014, 1.99, H], 1.2));
      trackWall(block(cladG, bathDarkTileMat, [15.317, 5.708, 2.368, 0.014, 2.405, H], 1.2));
      // West wall inside shower (dark slate) & around door P2 (light grey)
      trackWall(block(cladG, bathDarkTileMat, [15.317, 5.708, 0.014, 0.79, 0, H], 1.2));
      trackWall(block(cladG, bathLightTileMat, [15.317, 6.498, 0.014, 0.392, 0, H], 1.2));
      trackWall(block(cladG, bathLightTileMat, [15.317, 7.594, 0.014, 0.700, 0, H], 1.2));
      trackWall(block(cladG, bathLightTileMat, [15.317, 6.890, 0.014, 0.704, 2.105, H], 1.2));
      // East wall shower zone (dark slate) & vanity zone (light grey)
      trackWall(block(cladG, bathDarkTileMat, [17.677, 5.708, 0.014, 0.79, 0, H], 1.2));
      trackWall(block(cladG, bathLightTileMat, [17.677, 6.498, 0.014, 1.805, 0, H], 1.2));
      // South wall (light grey porcelain)
      trackWall(block(cladG, bathLightTileMat, [15.317, 8.293, 2.365, 0.014, 0, H], 1.2));
      // Anti-slip dark grey shower floor spanning full shower width + centered brushed stainless linear drain + water stop curb
      block(cladG, bathFloorDarkMat, [15.331, 5.722, 2.346, 0.77, 0, 0.014], 1.2);
      block(cladG, brushedSteelMat, [15.88, 5.79, 1.24, 0.065, 0.013, 0.017], 0.5);
      block(cladG, blackMetalMat, [15.331, 6.482, 2.346, 0.022, 0, 0.024], 0.5);
      realView.add(noPick(cladG));

      // 2) Nicho empotrado en pared Norte de ducha con tira LED cálida + frascos (centrado en eje exacto x = 16.50, bajo V1)
      const nicheG = new THREE.Group();
      tagInfo(nicheG, {
        name: 'Nicho Empotrado de Ducha con LED', cat: 'Diseño · Baño Principal',
        w: 0.80, h: 0.34, d: 0.12, y0: 1.12, y1: 1.46,
        notes: ['Nicho iluminado 80 × 34 cm centrado en pared Norte bajo ventana V1', 'Tira LED IP67 oculta en perfil superior negro mate (2 W · sincronizada con llave del baño)', 'Revestido en porcelanato grafito con estante inferior con pendiente de escurrimiento']
      });
      const nx0 = 16.10, nw = 0.80, ny0 = 1.12, nh = 0.34;
      block(nicheG, blackMetalMat, [nx0, 5.718, nw, 0.022, ny0, ny0 + 0.018], 0.4);          // bottom shelf frame
      block(nicheG, blackMetalMat, [nx0, 5.718, nw, 0.022, ny0 + nh - 0.018, ny0 + nh], 0.4); // top frame
      block(nicheG, blackMetalMat, [nx0, 5.718, 0.018, 0.022, ny0, ny0 + nh], 0.4);          // left frame
      block(nicheG, blackMetalMat, [nx0 + nw - 0.018, 5.718, 0.018, 0.022, ny0, ny0 + nh], 0.4); // right frame
      block(nicheG, new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.6 }), [nx0 + 0.018, 5.720, nw - 0.036, 0.008, ny0 + 0.018, ny0 + nh - 0.018], 0.5);
      const nLed = new THREE.Mesh(new THREE.BoxGeometry(nw - 0.06, 0.012, 0.016), Z.lensMat);
      nLed.position.set(nx0 + nw / 2, ny0 + nh - 0.024, 5.736); nicheG.add(nLed);
      const nWash = new THREE.Mesh(new THREE.PlaneGeometry(nw - 0.04, nh - 0.04), Z.poolMat);
      nWash.position.set(nx0 + nw / 2, ny0 + nh / 2, 5.732); Z.group.add(noPick(nWash));
      for (const [bxN, rB, hB, matB] of [[nx0 + 0.18, 0.028, 0.16, amberBottleMat], [nx0 + 0.28, 0.026, 0.14, blackMetalMat], [nx0 + 0.38, 0.024, 0.12, ceramicMat]]) {
        const bBody = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(rB, rB * 1.05, hB, 16), matB), nicheG);
        bBody.position.set(bxN, ny0 + 0.018 + hB / 2, 5.752);
        const bPump = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.011, 0.028, 10), blackMetalMat), nicheG);
        bPump.position.set(bxN, ny0 + 0.018 + hB + 0.014, 5.752);
      }
      realView.add(nicheG);

      // 3) Grifería de ducha empotrada negra mate (duchador lluvia 30×30 + monocomando + duchador de mano)
      const shFixG = new THREE.Group();
      tagInfo(shFixG, {
        name: 'Columna de Ducha Empotrada Negra Mate', cat: 'Grifería · Baño Principal',
        w: 0.42, h: 1.35, d: 0.36, y0: 1.02, y1: 2.32,
        notes: ['Flor de ducha lluvia cuadrada extraplana 30 × 30 cm a +2,22 m', 'Monocomando empotrado con desviador a +1,12 m', 'Duchador de mano cilíndrico con soporte mural en acero negro mate']
      });
      block(shFixG, blackMetalMat, [17.662, 6.06, 0.015, 0.14, 1.04, 1.24], 0.3);
      const mixKnob = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.045, 16).rotateZ(Math.PI / 2), blackMetalMat), shFixG);
      mixKnob.position.set(17.64, 1.11, 6.13);
      const mixLever = bpAdd(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.085, 0.018), blackMetalMat), shFixG);
      mixLever.position.set(17.62, 1.14, 6.13);
      const divKnob = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.032, 14).rotateZ(Math.PI / 2), blackMetalMat), shFixG);
      divKnob.position.set(17.645, 1.20, 6.13);
      block(shFixG, blackMetalMat, [17.30, 6.118, 0.38, 0.024, 2.24, 2.264], 0.3);
      block(shFixG, blackMetalMat, [17.16, 5.98, 0.30, 0.30, 2.21, 2.228], 0.3);
      const wand = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.011, 0.21, 14), blackMetalMat), shFixG);
      wand.position.set(17.62, 1.16, 5.95);
      realView.add(shFixG);

      // 4) Mampara de vidrio templado 10 mm de pared a pared (2,34 m · 2 paños limpios: puerta batiente izq. + gran paño fijo der.)
      const scrG = new THREE.Group();
      tagInfo(scrG, {
        name: 'Mampara de Ducha Vidrio Templado 10 mm (2,34 m)', cat: 'Carpintería · Baño Principal',
        w: 2.34, h: 2.10, d: 0.04, y0: 0.02, y1: 2.12,
        notes: ['Vidrio templado de seguridad 10 mm transparente de pared Oeste a pared Este', 'Puerta batiente izquierda amplia (0,85 m) + gran paño fijo derecho (1,45 m) sobre ducha y vanitory', 'Riel estructural superior pared-a-pared en negro mate (deja 100 % libre la ventana V1)']
      });
      const sgY0 = 0.014, sgH = 2.09, sgZ = 6.494;
      const gDoor = new THREE.Mesh(new THREE.BoxGeometry(0.84, sgH - 0.015, 0.012), showerGlassMat); gDoor.position.set(15.775, sgY0 + sgH / 2, sgZ); gDoor.renderOrder = 3; scrG.add(gDoor);
      const gFix  = new THREE.Mesh(new THREE.BoxGeometry(1.44, sgH, 0.012), showerGlassMat); gFix.position.set(16.935, sgY0 + sgH / 2, sgZ); gFix.renderOrder = 3; scrG.add(gFix);
      // Matte black perimeter & vertical framing + wall-to-wall top header rail (never touches window V1!)
      block(scrG, blackMetalMat, [15.331, sgZ - 0.014, 0.022, 0.028, sgY0, sgY0 + sgH], 0.4);   // West wall hinge U-channel
      block(scrG, blackMetalMat, [16.200, sgZ - 0.014, 0.020, 0.028, sgY0, sgY0 + sgH], 0.4);   // Central door jamb post
      block(scrG, blackMetalMat, [17.655, sgZ - 0.014, 0.022, 0.028, sgY0, sgY0 + sgH], 0.4);   // East wall U-channel
      block(scrG, blackMetalMat, [15.331, sgZ - 0.013, 2.346, 0.026, sgY0 + sgH - 0.022, sgY0 + sgH], 0.4); // wall-to-wall top rail
      for (const hz of [sgZ - 0.042, sgZ + 0.042]) {
        const pull = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.36, 12), blackMetalMat), scrG);
        pull.position.set(16.10, 1.06, hz);
      }
      realView.add(scrG);

      // 5) Vanitory Flotante Acanalado en Nogal + Mesada Calacatta + Bacha Esculpida + Grifería (pared Este x 17.15..17.68, z 6.52..8.29)
      const vanG = new THREE.Group();
      tagInfo(vanG, {
        name: 'Vanitory Flotante Nogal + Mesada Calacatta (1,77 m)', cat: 'Mobiliario · Baño Principal',
        w: 1.77, h: 0.42, d: 0.53, y0: 0.44, y1: 0.86,
        notes: ['Mueble suspendido de 1,77 m en nogal oscuro con frente varillado (despeje inferior 44 cm)', '3 cajones de extracción total con cierre suave + tira LED cálida inferior indirecta', 'Mesada en cuarzo/mármol blanco Calacatta (espesor 4 cm) con sector tocador libre al Sur']
      });
      // Main cabinet body
      block(vanG, bathWalnutMat, [17.19, 6.53, 0.487, 1.75, 0.44, 0.82], 0.8);
      // 3D ribbed vertical walnut slats along West facade (breaks flat boxy look!)
      for (let sz = 6.555; sz <= 8.255; sz += 0.042) {
        block(vanG, bathWalnutMat, [17.172, sz, 0.018, 0.022, 0.445, 0.812], 0.5);
      }
      // Subtle matte-black horizontal finger-pull shadow reveals & vertical drawer dividers
      block(vanG, blackMetalMat, [17.168, 6.53, 0.022, 1.75, 0.805, 0.82], 0.4);
      for (const dz of [7.11, 7.70]) block(vanG, blackMetalMat, [17.169, dz, 0.020, 0.010, 0.44, 0.82], 0.4);
      // Calacatta marble countertop (exact plan span z 6.52..8.29)
      block(vanG, bathMarbleMat, [17.152, 6.52, 0.525, 1.77, 0.82, 0.86], 0.9);
      // Under-vanity warm LED strip + soft floor wash connected to ZONES.bano_ppal (strictly inside room walls)
      const vLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 1.65), Z.lensMat);
      vLed.position.set(17.30, 0.434, 7.405); vanG.add(vLed);
      const vFloorGlow = new THREE.Mesh(poolGeo, Z.poolMat);
      vFloorGlow.position.set(17.32, 0.014, 7.405); vFloorGlow.scale.set(0.62, 1, 1.68);
      Z.group.add(noPick(vFloorGlow));
      // Minimalist countertop tray + amber soap dispenser + folded hand towel on South side
      block(vanG, bathMarbleMat, [17.32, 7.62, 0.18, 0.30, 0.86, 0.875], 0.4);
      const soapB = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.13, 18), blackMetalMat), vanG); soapB.position.set(17.41, 0.94, 7.70);
      const soapP = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.032, 12), blackMetalMat), vanG); soapP.position.set(17.41, 1.02, 7.70);
      const cup = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.095, 18), ceramicMat), vanG); cup.position.set(17.41, 0.922, 7.82);
      block(vanG, towelLightMat, [17.26, 8.02, 0.24, 0.18, 0.86, 0.915], 0.4);
      realView.add(vanG);

      // 7) Bacha de Apoyo Esculpida (LatheGeometry curva real) + Grifería Pico Alto Negra Mate (z = 7.01 según plano)
      const sinkG = new THREE.Group();
      tagInfo(sinkG, {
        name: 'Bacha de Apoyo Cerámica + Grifería Pico Alto', cat: 'Sanitarios · Baño Principal',
        w: 0.44, h: 0.32, d: 0.44, y0: 0.86, y1: 1.18,
        notes: ['Bacha de apoyo circular Ø 42 cm × 14 cm en porcelana sanitaria blanca brillo', 'Ubicada en eje exacto del plano aprobado (z = 7,01 m)', 'Grifería monocomando pico alto y válvula click-clack en negro mate']
      });
      const sinkProfile = [
        new THREE.Vector2(0.001, 0.000), new THREE.Vector2(0.135, 0.000),
        new THREE.Vector2(0.175, 0.028), new THREE.Vector2(0.205, 0.085),
        new THREE.Vector2(0.212, 0.142), new THREE.Vector2(0.198, 0.142),
        new THREE.Vector2(0.188, 0.085), new THREE.Vector2(0.150, 0.032),
        new THREE.Vector2(0.032, 0.018), new THREE.Vector2(0.001, 0.018)
      ];
      const sinkMesh = bpAdd(new THREE.Mesh(new THREE.LatheGeometry(sinkProfile, 36), ceramicMat), sinkG);
      sinkMesh.position.set(17.39, 0.86, 7.014);
      const drainCap = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 18), blackMetalMat), sinkG);
      drainCap.position.set(17.39, 0.882, 7.014);
      // High-arc matte black faucet behind sink (x = 17.61, z = 7.014)
      const fBase = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.023, 0.29, 18), blackMetalMat), sinkG);
      fBase.position.set(17.61, 1.005, 7.014);
      const fSpout = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.011, 0.16, 14).rotateZ(Math.PI / 2), blackMetalMat), sinkG);
      fSpout.position.set(17.53, 1.12, 7.014);
      const fTip = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.009, 0.026, 12), blackMetalMat), sinkG);
      fTip.position.set(17.455, 1.108, 7.014);
      const fHandle = bpAdd(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.085), blackMetalMat), sinkG);
      fHandle.position.set(17.61, 1.158, 7.04);
      realView.add(sinkG);

      // 8) Espejo Retroiluminado LED IP44 con marco fino negro mate (pared Este x 17.64, z 7.40, 1,40 × 0,85 m)
      const bmG = new THREE.Group();
      tagInfo(bmG, {
        name: 'Espejo Retroiluminado LED IP44 (Baño Principal)', cat: 'Iluminación · Baño Principal',
        w: 1.40, h: 0.85, d: 0.04, y0: 1.08, y1: 1.93,
        notes: ['Espejo flotante 1,40 × 0,85 m sobre vanitory en pared Este con marco perimetral negro mate', 'Halo LED perimetral indirecto (12 W · ~1140 lm · IP44) + desempañador táctil']
      });
      const bmGlass = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.83, 1.38), mirrorGlassMat); bmGlass.position.set(17.638, 1.505, 7.405); bmG.add(bmGlass);
      const bmFrame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.854, 1.404), blackMetalMat); bmFrame.position.set(17.646, 1.505, 7.405); bmG.add(bmFrame);
      const bmRim = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.87, 1.42), Z.lensMat); bmRim.position.set(17.664, 1.505, 7.405); bmG.add(bmRim);
      realView.add(bmG);
      const bmHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 1.14), Z.poolMat); bmHalo.position.set(17.674, 1.505, 7.405); bmHalo.rotation.y = -Math.PI / 2;
      Z.group.add(noPick(bmHalo));

      // 9) Inodoro Minimalista Cerámico (pared Sur, x = 16.29, z = 7.75..8.28 según plano)
      const wcG = new THREE.Group();
      tagInfo(wcG, {
        name: 'Inodoro Línea Minimalista + Depósito Apoyado', cat: 'Sanitarios · Baño Principal',
        w: 0.37, h: 0.82, d: 0.56, y0: 0, y1: 0.82,
        notes: ['Inodoro corto carenado blanco brillante con tapa soft-close', 'Mochila delgada apoyada con descarga dual negra mate (3 / 6 L)', 'Ubicación exacta según planta aprobada en pared Sur (x = 16,29 m)']
      });
      const wcX = 16.29, wcZ = 8.01;
      // Sculpted skirted ceramic bowl (oval cylinder + rounded front)
      const wcBase = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.16, 0.39, 28), ceramicMat), wcG);
      wcBase.scale.set(1.0, 1.0, 1.38); wcBase.position.set(wcX, 0.195, wcZ);
      block(wcG, ceramicMat, [wcX - 0.175, wcZ, 0.35, 0.27, 0, 0.39], 0.5);                   // flush back skirt to South wall
      const wcSeat = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.028, 28), ceramicMat), wcG);
      wcSeat.scale.set(1.0, 1.0, 1.36); wcSeat.position.set(wcX, 0.405, wcZ - 0.01);
      // Slim cistern tank against South wall + matte-black dual flush button
      block(wcG, ceramicMat, [wcX - 0.18, 8.135, 0.36, 0.15, 0.39, 0.81], 0.5);
      const flushBtn = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 18), blackMetalMat), wcG);
      flushBtn.position.set(wcX, 0.816, 8.21);
      // Matte black toilet roll holder beside WC
      block(wcG, blackMetalMat, [wcX + 0.25, 8.22, 0.13, 0.07, 0.62, 0.638], 0.3);
      const tpRoll = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.105, 16).rotateZ(Math.PI / 2), towelLightMat), wcG);
      tpRoll.position.set(wcX + 0.315, 0.628, 8.23);
      realView.add(wcG);

      // 10) Bidet Esculpido Cerámico + Grifería Negra Mate (pared Sur, x = 15.69, z = 7.84..8.28 según plano)
      const bidG = new THREE.Group();
      tagInfo(bidG, {
        name: 'Bidet Línea Minimalista + Grifería Negra Mate', cat: 'Sanitarios · Baño Principal',
        w: 0.36, h: 0.40, d: 0.52, y0: 0, y1: 0.40,
        notes: ['Bidet carenado blanco brillante a juego con inodoro', 'Grifería mezcladora con transferencia y lluvia en negro mate', 'Ubicación exacta según planta aprobada (x = 15,69 m)']
      });
      const bidX = 15.69, bidZ = 8.03;
      const bidBody = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.155, 0.385, 28), ceramicMat), bidG);
      bidBody.scale.set(1.0, 1.0, 1.32); bidBody.position.set(bidX, 0.192, bidZ);
      block(bidG, ceramicMat, [bidX - 0.172, bidZ, 0.344, 0.25, 0, 0.385], 0.5);
      // Inner recessed basin shadow + matte-black 3-piece mixer
      const bidRim = bpAdd(new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.024, 12, 28).rotateX(Math.PI / 2), ceramicMat), bidG);
      bidRim.scale.set(1.0, 1.0, 1.24); bidRim.position.set(bidX, 0.388, bidZ - 0.03);
      const bidBowl = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.07, 0.015, 20), new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.14 })), bidG);
      bidBowl.scale.set(1.0, 1.0, 1.2); bidBowl.position.set(bidX, 0.378, bidZ - 0.03);
      for (const bxOff of [-0.075, 0, 0.075]) {
        const tap = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, bxOff === 0 ? 0.075 : 0.052, 12), blackMetalMat), bidG);
        tap.position.set(bidX + bxOff, 0.385 + (bxOff === 0 ? 0.038 : 0.026), 8.215);
      }
      realView.add(bidG);

      // 11) Toallero Radiador Eléctrico Negro Mate (pared Sur entre inodoro y vanitory, x = 16.66..17.08)
      const radG = new THREE.Group();
      tagInfo(radG, {
        name: 'Toallero Radiador Eléctrico Negro Mate', cat: 'Climatización · Baño Principal',
        w: 0.44, h: 0.86, d: 0.08, y0: 0.94, y1: 1.80,
        notes: ['Secatoallas eléctrico 44 × 86 cm en acero pintado negro mate (80 W)', '8 barras horizontales calefaccionadas en pared Sur junto al vanitory']
      });
      for (const rx of [16.68, 17.08]) {
        const post = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.86, 12), blackMetalMat), radG);
        post.position.set(rx, 1.37, 8.245);
      }
      for (let ri = 0; ri < 8; ri++) {
        const bar = bpAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.40, 12).rotateZ(Math.PI / 2), blackMetalMat), radG);
        bar.position.set(16.88, 1.00 + ri * 0.105, 8.245);
      }
      // Draped grey spa towel on radiator
      block(radG, towelGreyMat, [16.73, 8.222, 0.30, 0.042, 1.18, 1.44], 0.4);
      realView.add(radG);

      // Grilla simétrica 2×2 de spots IP65 (alineados en x = 15,92 / 17,08 y z = 6,10 ducha / 7,40 zona seca, sin desborde exterior) + luz principal
      downlight(15.92, 6.10, H - 0.01, 'bano_ppal', false, 4, 0.72, 'Spot IP65 Ducha Oeste (Baño Principal)');
      downlight(17.08, 6.10, H - 0.01, 'bano_ppal', false, 4, 0.72, 'Spot IP65 Ducha Este (Baño Principal)');
      downlight(15.92, 7.40, H - 0.01, 'bano_ppal', false, 4, 1.05, 'Spot IP65 Zona Seca Oeste (Baño Principal)');
      downlight(17.08, 7.40, H - 0.01, 'bano_ppal', false, 4, 1.05, 'Spot IP65 Vanitory Este (Baño Principal)');
      addZoneLight('bano_ppal', 16.50, 2.25, 7.05, 1.08, 5.4);
    }

