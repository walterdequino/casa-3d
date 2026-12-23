    // 4B. COCINA — DISEÑO ARQUITECTÓNICO EN L ABIERTA SIN ISLA (3,80 × 1,73 m + apertura total al Comedor · h = 2,60 m)
    // Muro Norte (x 8.479..12.283, z 20.454, 3,80 m): Rincón L continuo Café & Air Fryer + Bacha XL + Lavavajillas 60 cm + Anafe 4 zonas + Torre Ventilada (Horno eléctrico chico de apoyo + Microondas común de apoyo con chimenea térmica)
    // Muro Oeste (x 8.479, z 21.30..22.186, oculta tras mocheta de 79 cm): Heladera Inverter Combi 1 puerta (70 × 70 × 185 cm) + alacena superior separada con 5 cm de ventilación
    // Sin isla · Integración abierta con Comedor, vidrio acanalado LED, zócalo flotante LED y riel magnético 48V
    {
      const Z = ZONES.cocina;
      const kcMarbleMat      = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf7f8f9, roughness: 0.14, metalness: 0.04, envMapIntensity: 1.70 });
      const kcWalnutMat      = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.5, 0.5), color: 0x69482f, roughness: 0.48, envMapIntensity: 0.88 });
      const kcWalnutDkMat    = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.5, 0.5), color: 0x4a311e, roughness: 0.56, envMapIntensity: 0.72 });
      const kcBoardMat       = kcWalnutMat.clone();        // board, lids and handles: they stay walnut whatever the fronts
      Object.assign(FINISHES, { fronts: [kcWalnutMat, kcWalnutDkMat], worktop: [kcMarbleMat] });
      const kcBlackMat       = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.55 });
      const kcSteelMat       = new THREE.MeshStandardMaterial({ color: 0xc6ccd2, roughness: 0.22, metalness: 0.92, envMapIntensity: 1.78 });
      const kcGraphiteMat    = new THREE.MeshStandardMaterial({ color: 0x33373f, roughness: 0.26, metalness: 0.84, envMapIntensity: 1.62 });
      const kcGlassBlkMat    = new THREE.MeshStandardMaterial({ color: 0x080a0e, roughness: 0.05, metalness: 0.25, envMapIntensity: 2.15 });
      const kcGlassClrMat    = new THREE.MeshStandardMaterial({ color: 0xdce6ec, roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.34, side: THREE.DoubleSide, envMapIntensity: 1.75 });
      const kcCeramicMat     = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.20, metalness: 0.02, envMapIntensity: 1.30 });
      const kcCeramicWarmMat = new THREE.MeshStandardMaterial({ color: 0xd8d1c5, roughness: 0.26, metalness: 0.02, envMapIntensity: 1.15 });
      const kcAmberMat       = new THREE.MeshStandardMaterial({ color: 0x784218, roughness: 0.14, metalness: 0.06, envMapIntensity: 1.50 });
      const kcOliveGlassMat  = new THREE.MeshStandardMaterial({ color: 0x2d4323, roughness: 0.14, metalness: 0.08, envMapIntensity: 1.55 });
      const kcCoffeeMat      = new THREE.MeshStandardMaterial({ color: 0x362014, roughness: 0.72, envMapIntensity: 0.40 });
      const kcLemonMat       = new THREE.MeshStandardMaterial({ color: 0xe8c838, roughness: 0.42, envMapIntensity: 0.65 });
      const kcHerbMat        = new THREE.MeshStandardMaterial({ color: 0x3c6b35, roughness: 0.62, envMapIntensity: 0.45 });
      const kcHeatShieldMat  = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.42, metalness: 0.72, envMapIntensity: 1.25 });

      // Procedural vertical fluted / reeded glass texture + height bump map for display vitrine doors
      const kcFlutedGlMat = (() => {
        const [cc, cg] = sheet(256, 256);
        const [bc, bg] = sheet(256, 256);
        const flutes = 28, fw = 256 / flutes;
        for (let i = 0; i < flutes; i++) {
          const x0 = i * fw;
          const gr = cg.createLinearGradient(x0, 0, x0 + fw, 0);
          gr.addColorStop(0.00, 'rgba(26, 30, 36, 0.92)');
          gr.addColorStop(0.16, 'rgba(130, 138, 146, 0.56)');
          gr.addColorStop(0.42, 'rgba(232, 236, 240, 0.78)');
          gr.addColorStop(0.68, 'rgba(165, 172, 180, 0.52)');
          gr.addColorStop(0.92, 'rgba(60, 66, 74, 0.74)');
          gr.addColorStop(1.00, 'rgba(22, 26, 32, 0.92)');
          cg.fillStyle = gr;
          cg.fillRect(x0, 0, fw + 0.6, 256);

          const bgr = bg.createLinearGradient(x0, 0, x0 + fw, 0);
          bgr.addColorStop(0.00, '#181818');
          bgr.addColorStop(0.50, '#f2f2f2');
          bgr.addColorStop(1.00, '#181818');
          bg.fillStyle = bgr;
          bg.fillRect(x0, 0, fw + 0.6, 256);
        }
        // Subtle warm architectural diagonal reflection across the fluted glass
        const sheen = cg.createLinearGradient(0, 0, 256, 256);
        sheen.addColorStop(0.00, 'rgba(255,248,236,0.04)');
        sheen.addColorStop(0.45, 'rgba(255,248,236,0.18)');
        sheen.addColorStop(0.60, 'rgba(255,248,236,0.02)');
        sheen.addColorStop(1.00, 'rgba(255,248,236,0.10)');
        cg.fillStyle = sheen;
        cg.fillRect(0, 0, 256, 256);
        return new THREE.MeshStandardMaterial({
          map: texture(cc, true, true),
          bumpMap: texture(bc, true, false),
          bumpScale: 0.014,
          color: 0xe2e6ea,
          roughness: 0.14,
          metalness: 0.14,
          transparent: true,
          opacity: 0.56,
          side: THREE.DoubleSide,
          envMapIntensity: 1.85
        });
      })();

      const makeLedScreen = (txt, accent = '#7ad4ff') => {
        const [c, g] = sheet(128, 40);
        g.fillStyle = '#090b0f'; g.fillRect(0, 0, 128, 40);
        g.fillStyle = accent; g.font = 'bold 18px monospace'; g.fillText(txt, 14, 26);
        const tex = texture(c, false, true);
        return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.10, metalness: 0.2 });
      };
      const kcOvenDispMat   = makeLedScreen('200°C', '#ffb86c');
      const kcMwDispMat     = makeLedScreen('12:30', '#9ae6ff');
      const kcAfDispMat     = makeLedScreen('180°', '#ff9e64');
      const kcDwDispMat     = makeLedScreen('ECO', '#7ee8b4');
      const kcCookDispMat   = makeLedScreen('3·6·9', '#ff7b54');
      const kcFridgeDispMat = makeLedScreen('4°C', '#9ae6ff');

      // 1) SALPICADERO CONTINUO CALACATTA EN L + ESTANTE FLOTANTE + TIRA DE TOMAS NEGRO MATE (sin hueco contra heladera)
      const backG = new THREE.Group();
      trackWall(block(backG, kcMarbleMat, [8.481, 20.456, 3.149, 0.016, 0.905, 1.520], 0.9)); // North backsplash
      trackWall(block(backG, kcMarbleMat, [8.481, 20.472, 0.016, 0.828, 0.905, 1.520], 0.9)); // West L-return backsplash meeting fridge panel at z 21.300
      // Recessed matte-black outlet strips (West coffee corner + center prep zone)
      for (const [ox, ow] of [[8.56, 0.22], [10.30, 0.18]]) {
        block(backG, kcBlackMat, [ox, 20.472, ow, 0.008, 1.045, 1.110], 0.3);
        block(backG, kcGraphiteMat, [ox + 0.016, 20.478, ow - 0.032, 0.004, 1.062, 1.093], 0.3);
      }
      // Slender floating Calacatta quartz shelf on West backsplash (x 8.500..9.240, y 1.275..1.298, clear above coffee/air fryer)
      block(backG, kcBlackMat,  [8.500, 20.472, 0.740, 0.014, 1.268, 1.275], 0.4); // concealed shadow bracket
      block(backG, kcMarbleMat, [8.500, 20.472, 0.740, 0.105, 1.275, 1.298], 0.8); // floating quartz ledge
      // Airtight glass jars with walnut lids (coffee, tea, sugar) on floating quartz ledge
      for (const [jx, jh, fillMat] of [[8.57, 0.115, kcCoffeeMat], [8.67, 0.132, kcCeramicWarmMat], [8.77, 0.105, kcCeramicMat]]) {
        const jar = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, jh, 16), kcGlassClrMat), backG);
        jar.position.set(jx, 1.298 + jh / 2, 20.524);
        const fill = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, jh * 0.62, 14), fillMat), backG);
        fill.position.set(jx, 1.298 + jh * 0.33, 20.524);
        const lid = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.016, 16), kcBoardMat), backG);
        lid.position.set(jx, 1.298 + jh + 0.008, 20.524);
      }
      // Designer olive-oil & balsamic-vinegar glass cruets with slim brushed-brass pour spouts
      for (const [bx, bh, bMat] of [[8.98, 0.160, kcOliveGlassMat], [9.08, 0.145, kcAmberMat]]) {
        const bot = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, bh, 16), bMat), backG);
        bot.position.set(bx, 1.298 + bh / 2, 20.524);
        const neck = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.016, 0.022, 12), bMat), backG);
        neck.position.set(bx, 1.298 + bh + 0.011, 20.524);
        const spout = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.008, 0.026, 10), brassMat), backG);
        spout.position.set(bx, 1.298 + bh + 0.032, 20.524);
      }
      realView.add(noPick(backG));

      // 2) MESADA CONTINUA EN L DE CUARZO CALACATTA + BACHA XL + GRIFERÍA ARQUITECTÓNICA + ZONA PREPARACIÓN
      const counterG = new THREE.Group();
      tagInfo(counterG, {
        name: 'Mesada en L Cuarzo Calacatta + Bacha XL + Grifería Arquitectónica (3,15 m)', cat: 'Equipamiento · Cocina',
        w: 3.15, h: 0.67, d: 0.84, y0: 0.64, y1: 1.31,
        notes: [
          'Losa mesada cuarzo Calacatta: 3,15 × 0,65 m × 4 cm (+0,865 a +0,905 m) + retorno continuo L Oeste (0,84 m envolvente total hasta panel heladera)',
          'Bacha XL acero inoxidable satinado bajo mesada (70 × 44 × 22 cm · +0,64 a +0,865 m) con grifería monocomando pico alto (+0,905 a +1,31 m · 41 cm) y dosificador',
          'Salpicadero Calacatta completo con estante flotante de especieros/aceiteras y zona de preparación despejada (sin isla)'
        ]
      });
      // Main North slabs framing sink opening (x 9.30..10.00, z 20.56..21.00) + seamless West L-return (z 21.106..21.300)
      block(counterG, kcMarbleMat, [8.481, 20.456, 0.819, 0.650, 0.865, 0.905], 0.9); // West appliance station
      block(counterG, kcMarbleMat, [8.481, 21.106, 0.540, 0.194, 0.865, 0.905], 0.9); // Seamless L-return meeting fridge panel at z 21.300
      block(counterG, kcMarbleMat, [10.000, 20.456, 1.630, 0.650, 0.865, 0.905], 0.9); // Prep + cooktop run
      block(counterG, kcMarbleMat, [9.300, 20.456, 0.700, 0.104, 0.865, 0.905], 0.9); // Back sink rim
      block(counterG, kcMarbleMat, [9.300, 21.000, 0.700, 0.106, 0.865, 0.905], 0.9); // Front sink rim
      // Deep stainless steel undermount XL sink basin (70 × 44 × 22 cm)
      block(counterG, kcSteelMat, [9.295, 20.555, 0.710, 0.450, 0.642, 0.656], 0.5);
      block(counterG, kcSteelMat, [9.295, 20.555, 0.014, 0.450, 0.656, 0.865], 0.5);
      block(counterG, kcSteelMat, [9.991, 20.555, 0.014, 0.450, 0.656, 0.865], 0.5);
      block(counterG, kcSteelMat, [9.309, 20.555, 0.682, 0.014, 0.656, 0.865], 0.5);
      block(counterG, kcSteelMat, [9.309, 20.991, 0.682, 0.014, 0.656, 0.865], 0.5);
      const kDrain = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.006, 18), kcBlackMat), counterG);
      kDrain.position.set(9.65, 0.658, 20.78);
      const kDrainRim = addCast(new THREE.Mesh(new THREE.RingGeometry(0.040, 0.048, 18).rotateX(-Math.PI / 2), kcSteelMat), counterG);
      kDrainRim.position.set(9.65, 0.662, 20.78);
      // Matte-black architectural pull-down gooseneck faucet with brushed-brass accent rings (x 9.65, z 20.510)
      const kfBase = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, 0.024, 16), kcBlackMat), counterG);
      kfBase.position.set(9.65, 0.917, 20.510);
      const kfCollar = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.019, 0.012, 16), brassMat), counterG);
      kfCollar.position.set(9.65, 0.935, 20.510);
      const kfStem = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.275, 14), kcBlackMat), counterG);
      kfStem.position.set(9.65, 1.076, 20.510);
      const kfArc = addCast(new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.011, 10, 22, Math.PI), kcBlackMat), counterG);
      kfArc.rotation.y = Math.PI / 2; kfArc.position.set(9.65, 1.210, 20.602);
      const kfNozRing = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.010, 14), brassMat), counterG);
      kfNozRing.position.set(9.65, 1.202, 20.694);
      const kfNoz = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.068, 14), kcBlackMat), counterG);
      kfNoz.position.set(9.65, 1.164, 20.694);
      const kfLev = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.074, 10).rotateZ(Math.PI / 2), kcBlackMat), counterG);
      kfLev.position.set(9.698, 0.972, 20.510);
      const kfLevTip = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.012, 10).rotateZ(Math.PI / 2), brassMat), counterG);
      kfLevTip.position.set(9.736, 0.972, 20.510);
      // Built-in matte-black soap dispenser (x 9.79) + amber apothecary soap bottle (x 9.90)
      const kDispBase = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.014, 14), kcBlackMat), counterG);
      kDispBase.position.set(9.79, 0.912, 20.515);
      const kDispStem = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.048, 12), kcBlackMat), counterG);
      kDispStem.position.set(9.79, 0.942, 20.515);
      const kDispHead = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.010, 0.056), kcBlackMat), counterG);
      kDispHead.position.set(9.79, 0.968, 20.535);
      const kSoap = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.145, 14), kcAmberMat), counterG);
      kSoap.position.set(9.90, 0.978, 20.525);
      const kPump = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.030, 10), kcBlackMat), counterG);
      kPump.position.set(9.90, 1.064, 20.525);
      // Prep zone styling: walnut cutting board + minimalist ceramic bowl with fresh lemons & herbs
      block(counterG, kcBoardMat, [10.12, 20.58, 0.36, 0.26, 0.905, 0.928], 0.6);
      block(counterG, kcBoardMat, [10.42, 20.67, 0.028, 0.08, 0.926, 0.930], 0.4); // carved board grip groove
      const kBowlFoot = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.016, 20), kcCeramicWarmMat), counterG);
      kBowlFoot.position.set(10.61, 0.913, 20.67);
      const kBowl = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.068, 0.064, 22), kcCeramicMat), counterG);
      kBowl.position.set(10.61, 0.952, 20.67);
      for (const [lx, ly, lz, rz] of [[10.575, 0.986, 20.66, 0.25], [10.642, 0.988, 20.68, -0.30], [10.608, 1.006, 20.645, 0.15]]) {
        const lem = addCast(new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), kcLemonMat), counterG);
        lem.scale.set(1.25, 0.88, 0.92); lem.rotation.z = rz; lem.position.set(lx, ly, lz);
      }
      for (const [hx, hz, ry] of [[10.655, 20.635, 0.5], [10.560, 20.695, -0.8]]) {
        const herb = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.005, 0.055, 8), kcHerbMat), counterG);
        herb.rotation.set(0.55, ry, 0.35); herb.position.set(hx, 0.995, hz);
      }
      counterG.userData.info.finishes = ['finMesada', 'finFrente'];
      realView.add(counterG);

      // 3) ESTACIÓN CAFÉ ESPRESSO CON PORTAFILTRO & AIR FRYER DIGITAL EN RINCÓN L OESTE
      const airFryerG = new THREE.Group();
      tagInfo(airFryerG, {
        name: 'Estación Café Espresso (Portafiltro) + Air Fryer Digital', cat: 'Electrodomésticos · Cocina',
        w: 0.65, h: 0.365, d: 0.60, y0: 0.905, y1: 1.27,
        notes: [
          'Cafetera espresso moderna negro mate / acero (25 × 28 × 31 cm · 36,5 cm con tazas calientatazas) con portafiltro mango nogal en el retorno L Oeste',
          'Freidora eléctrica digital (Air Fryer 6 L · 32 × 32 × 32,5 cm · 36 cm con manija) negro mate con display táctil LED y canasto extraíble',
          'Estante flotante de cuarzo Calacatta sobre salpicadero con frascos herméticos, aceitera/vinagrera y tomas embutidos negro mate'
        ]
      });
      // Modern espresso machine on West L-return facing East (+x) (x 8.53..8.81, z 20.97..21.22)
      block(airFryerG, kcBlackMat,    [8.53, 20.97, 0.21, 0.25, 0.905, 1.210], 0.4); // main body
      block(airFryerG, kcSteelMat,    [8.73, 20.98, 0.02, 0.23, 1.070, 1.205], 0.4); // brushed stainless front fascia
      block(airFryerG, kcSteelMat,    [8.73, 20.98, 0.08, 0.23, 0.905, 0.934], 0.4); // stainless drip tray
      block(airFryerG, kcBlackMat,    [8.74, 20.99, 0.06, 0.21, 0.933, 0.938], 0.4); // drip grate
      // Pressure gauge dial + chrome grouphead + portafilter with walnut handle
      const epGauge = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.008, 16).rotateZ(Math.PI / 2), kcCeramicMat), airFryerG);
      epGauge.position.set(8.752, 1.158, 21.095);
      const epGroup = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.036, 16), kcSteelMat), airFryerG);
      epGroup.position.set(8.765, 1.062, 21.095);
      const epHandle = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.11, 12).rotateZ(Math.PI / 2), kcBoardMat), airFryerG);
      epHandle.position.set(8.832, 1.054, 21.095);
      // Steam wand + top cup-warmer rail with 2 ceramic espresso cups + active cup on drip tray
      const epWand = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.11, 8), kcSteelMat), airFryerG);
      epWand.rotation.z = -0.22; epWand.position.set(8.768, 1.028, 21.175);
      block(airFryerG, kcSteelMat, [8.54, 20.98, 0.19, 0.23, 1.210, 1.218], 0.4);
      for (const [cx, cy, cz, cMat] of [[8.765, 0.968, 21.095, kcCeramicWarmMat], [8.61, 1.242, 21.05, kcCeramicMat], [8.61, 1.242, 21.14, kcCeramicMat]]) {
        const cup = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.056, 16), cMat), airFryerG);
        cup.position.set(cx, cy, cz);
      }
      // Digital matte-black Air Fryer on North counter (x 8.86..9.18, z 20.62..20.94, clear in front of floating ledge)
      for (const [fx, fz] of [[8.89, 20.65], [9.15, 20.65], [8.89, 20.91], [9.15, 20.91]]) {
        const afFoot = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.010, 10), kcBlackMat), airFryerG);
        afFoot.position.set(fx, 0.910, fz);
      }
      block(airFryerG, kcBlackMat,    [8.86, 20.62, 0.32, 0.32, 0.915, 1.218], 0.4); // main matte-black housing
      block(airFryerG, kcGraphiteMat, [8.87, 20.63, 0.30, 0.30, 1.218, 1.230], 0.4); // beveled graphite top cap
      block(airFryerG, kcSteelMat,    [8.862, 20.938, 0.316, 0.008, 1.090, 1.098], 0.4); // brushed-steel basket trim
      block(airFryerG, kcAfDispMat,   [8.92, 20.938, 0.20, 0.008, 1.135, 1.195], 0.4); // glowing LED touch display
      block(airFryerG, kcSteelMat,    [8.99, 20.940, 0.06, 0.034, 1.045, 1.062], 0.3); // handle mount
      block(airFryerG, kcBlackMat,    [9.00, 20.962, 0.04, 0.022, 0.955, 1.060], 0.3); // vertical basket handle
      realView.add(airFryerG);

      // 4) BAJOMESADA MODULAR EN NOGAL EN L + PERFIL GOLA NEGRO MATE + LED DE ZÓCALO FLOTANTE
      const baseCabG = new THREE.Group();
      tagInfo(baseCabG, {
        name: 'Bajomesada Modular Nogal en L con Perfil Gola + Zócalo LED (3,15 m)', cat: 'Mobiliario · Cocina',
        w: 3.15, h: 0.865, d: 0.84, y0: 0, y1: 0.865,
        notes: [
          'Cuerpo principal Norte: 62 cm prof. · Retorno esquinero L Oeste continuo hasta panel de heladera (84 cm envolvente total) + extraíble especiero 25 cm',
          'Módulo Bajo Bacha (80 cm): 2 puertas batientes con cesto doble extraíble (húmedos / reciclables)',
          'Vano Lavavajillas (60 cm) + Módulo Bajo Anafe (98 cm): 3 cajones caceroleros profundos con perfiles Gola aluminio negro mate',
          'Zócalo negro mate retraído (8,5 cm) con tira LED cálida 3000K embutida (efecto flotante arquitectónico)'
        ]
      });
      // Recessed matte-black toe-kick plinths (West L-return + North left + North right)
      block(baseCabG, kcBlackMat, [8.481, 21.016, 0.460, 0.284, 0, 0.085], 0.5);
      block(baseCabG, kcBlackMat, [8.481, 20.456, 1.569, 0.560, 0, 0.085], 0.5);
      block(baseCabG, kcBlackMat, [10.650, 20.456, 0.980, 0.560, 0, 0.085], 0.5);
      // Corner L-return cabinet (x 8.481..8.995, z 20.456..21.298) meeting fridge side panel cleanly
      block(baseCabG, kcWalnutDkMat, [8.481, 20.456, 0.492, 0.842, 0.085, 0.865], 0.8);
      block(baseCabG, kcWalnutMat,   [8.973, 21.076, 0.022, 0.222, 0.088, 0.840], 0.8); // East-facing L-return front
      block(baseCabG, kcBlackMat,    [8.969, 21.076, 0.018, 0.222, 0.840, 0.865], 0.4); // L-return Gola channel
      // North run: 25 cm pull-out pantry (x 8.998..9.250) + 80 cm under-sink double doors (x 9.250..10.050)
      block(baseCabG, kcWalnutDkMat, [8.973, 20.456, 0.315, 0.598, 0.085, 0.865], 0.8);
      block(baseCabG, kcWalnutDkMat, [9.288, 20.456, 0.762, 0.598, 0.085, 0.640], 0.8);     // stops under the sink's bowl
      block(baseCabG, kcWalnutMat,   [8.998, 21.054, 0.250, 0.022, 0.088, 0.840], 0.8); // 25 cm pull-out bottle/spice pantry
      block(baseCabG, kcWalnutMat,   [9.253, 21.054, 0.396, 0.022, 0.088, 0.840], 0.8); // under-sink left door
      block(baseCabG, kcWalnutMat,   [9.653, 21.054, 0.394, 0.022, 0.088, 0.840], 0.8); // under-sink right door
      // Triple wide pot drawers under cooktop (x 10.650..11.630)
      block(baseCabG, kcWalnutDkMat, [10.650, 20.456, 0.980, 0.598, 0.085, 0.865], 0.8);
      block(baseCabG, kcWalnutMat,   [10.653, 21.054, 0.974, 0.022, 0.088, 0.365], 0.8); // bottom deep pot drawer
      block(baseCabG, kcWalnutMat,   [10.653, 21.054, 0.974, 0.022, 0.390, 0.645], 0.8); // mid drawer
      block(baseCabG, kcWalnutMat,   [10.653, 21.054, 0.974, 0.022, 0.670, 0.840], 0.8); // top cutlery drawer
      block(baseCabG, kcBlackMat,    [10.651, 21.050, 0.978, 0.018, 0.365, 0.390], 0.4); // lower Gola
      block(baseCabG, kcBlackMat,    [10.651, 21.050, 0.978, 0.018, 0.645, 0.670], 0.4); // mid Gola
      // Top continuous matte-black Gola channels
      block(baseCabG, kcBlackMat, [8.995, 21.050, 1.055, 0.018, 0.840, 0.865], 0.4);
      block(baseCabG, kcBlackMat, [10.650, 21.050, 0.980, 0.018, 0.840, 0.865], 0.4);
      baseCabG.userData.info.finishes = ['finFrente', 'finMesada'];
      realView.add(baseCabG);
      // Warm 3000K recessed toe-kick LED strip (zócalo flotante · 4 W + L-return 1 W)
      cutLed(8.98, 21.016, 12.26, 21.016, 0.080, 0, 1, 0.078, 'cocina', 1.2);
      cutLed(8.940, 21.020, 8.940, 21.290, 0.080, 1, 0, 0.078, 'cocina', 1);
      const kickGlow = new THREE.Mesh(poolGeo, Z.poolMat);
      kickGlow.position.set(10.62, 0.015, 21.14); kickGlow.scale.set(3.45, 1, 0.46);
      Z.group.add(noPick(kickGlow));

      // 5) LAVAVAJILLAS EMPOTRABLE 60 CM INVERTER GRAFITO OSCURO (x 10.054..10.646, z 20.475..21.075 · contiguo a la bacha)
      const dwG = new THREE.Group();
      tagInfo(dwG, {
        name: 'Lavavajillas Empotrable Inverter 12–14 Cubiertos (60 cm)', cat: 'Electrodomésticos · Cocina',
        w: 0.60, h: 0.855, d: 0.60, y0: 0, y1: 0.855,
        notes: [
          'Lavavajillas empotrable estándar 60 × 60 × 85,5 cm (cuerpo 59,2 cm en vano de 60 cm) · 12–14 cubiertos · < 44 dB',
          'Contiguo a la derecha de la bacha XL para conexión directa al sifón y carga sin goteos',
          'Frente en acero grafito oscuro con panel negro mate superior, manija embutida y display LED digital'
        ]
      });
      block(dwG, kcBlackMat,    [10.054, 20.480, 0.592, 0.536, 0, 0.085], 0.4);        // toe-kick
      block(dwG, kcGraphiteMat, [10.054, 20.475, 0.592, 0.596, 0.085, 0.855], 0.6);    // chassis & flush door
      block(dwG, kcBlackMat,    [10.058, 21.066, 0.584, 0.009, 0.768, 0.851], 0.4);    // upper control fascia
      block(dwG, kcSteelMat,    [10.220, 21.071, 0.250, 0.010, 0.790, 0.818], 0.4);    // integrated pocket handle bar
      block(dwG, kcDwDispMat,   [10.505, 21.071, 0.115, 0.007, 0.790, 0.832], 0.4);    // ECO LED display
      for (const ix of [10.092, 10.120, 10.148]) {
        block(dwG, kcSteelMat, [ix, 21.073, 0.012, 0.004, 0.806, 0.816], 0.3);         // tactile program icons
      }
      realView.add(dwG);

      // 6) ANAFE INDUCCIÓN 4 ZONAS VIDRIO NEGRO BISELADO + OLLA DECORATIVA NEGRO MATE / BRONCE (x 10.84..11.44)
      const cooktopG = new THREE.Group();
      tagInfo(cooktopG, {
        name: 'Anafe Inducción / Vitrocerámico 4 Zonas (60 × 52 cm)', cat: 'Electrodomésticos · Cocina',
        w: 0.60, h: 0.015, d: 0.52, y0: 0.905, y1: 0.92,
        notes: [
          'Anafe empotrable 4 zonas de inducción (60 × 52 cm · perfil biselado de 1,5 cm sobre mesada) con control táctil deslizante LED',
          'Centrado sobre cajonera cacerolera de 98 cm bajo campana extractora oculta con 2 focos LED de trabajo'
        ]
      });
      block(cooktopG, kcGlassBlkMat, [10.84, 20.52, 0.60, 0.52, 0.905, 0.918], 0.5);
      block(cooktopG, kcSteelMat,    [10.84, 20.52, 0.006, 0.52, 0.906, 0.919], 0.4); // left brushed trim
      block(cooktopG, kcSteelMat,    [11.434, 20.52, 0.006, 0.52, 0.906, 0.919], 0.4); // right brushed trim
      for (const [bx, bz, br] of [[10.99, 20.66, 0.088], [11.29, 20.65, 0.072], [10.99, 20.88, 0.070], [11.29, 20.87, 0.095]]) {
        const ring = addCast(new THREE.Mesh(new THREE.RingGeometry(br - 0.005, br, 28).rotateX(-Math.PI / 2), kcSteelMat), cooktopG);
        ring.position.set(bx, 0.9192, bz);
        const dot = addCast(new THREE.Mesh(new THREE.CircleGeometry(0.007, 12).rotateX(-Math.PI / 2), kcSteelMat), cooktopG);
        dot.position.set(bx, 0.9195, bz);
      }
      block(cooktopG, kcCookDispMat, [11.02, 20.985, 0.24, 0.028, 0.917, 0.920], 0.3);
      realView.add(cooktopG);
      // Decorative matte-black cast-iron casserole pot (non-pickable prop so cooktop height stays exact)
      {
        const potG = new THREE.Group();
        const pot = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.092, 0.112, 24), kcBlackMat), potG);
        pot.position.set(10.99, 0.975, 20.66);
        const potLid = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.099, 0.014, 24), kcGraphiteMat), potG);
        potLid.position.set(10.99, 1.036, 20.66);
        const potKnob = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 0.020, 14), brassMat), potG);
        potKnob.position.set(10.99, 1.051, 20.66);
        for (const sx of [-0.098, 0.098]) {
          const pH = addCast(new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.005, 8, 14, Math.PI), kcBlackMat), potG);
          pH.rotation.set(Math.PI / 2, 0, sx < 0 ? Math.PI / 2 : -Math.PI / 2);
          pH.position.set(10.99 + sx, 1.008, 20.66);
        }
        realView.add(noPick(potG));
      }

      // 7) ALACENAS PISO-TECHO + VITRINA VIDRIO ACANALADO (FLUTED GLASS) LED + CAMPANA OCULTA CON 2 FOCOS LED
      const upperCabG = new THREE.Group();
      tagInfo(upperCabG, {
        name: 'Alacenas Piso-Techo + Vitrina Vidrio Acanalado LED + Campana Oculta (3,15 m)', cat: 'Mobiliario · Cocina',
        w: 3.15, h: H - 1.52, d: 0.38, y0: 1.52, y1: H,
        notes: [
          'Alacenas piso-techo (+1,52 a +2,60 m · 38 cm prof.) en nogal con faja perimetral negra mate al cielorraso',
          'Vitrina central (1,40 m · 3 puertas): vidrio acanalado vertical (fluted/reeded glass) con marco aluminio negro mate, estantes iluminados e iluminación LED cálida 3000K para vajilla y copas',
          'Sector Oeste (77 cm): puertas nogal + nicho abierto cálido sobre estación café/air fryer',
          'Sector Este (98 cm): campana extractora oculta negra mate (90 cm · 600 m³/h) con rejilla inoxidable y 2 focos LED de trabajo'
        ]
      });
      // West upper module (x 8.481..9.250): closed floor-to-ceiling top (y 1.72..H) + warm open niche (y 1.52..1.72)
      block(upperCabG, kcWalnutDkMat, [8.481, 20.456, 0.769, 0.358, 1.720, H - 0.004], 0.8);
      block(upperCabG, kcWalnutMat,   [8.484, 20.814, 0.380, 0.022, 1.724, H - 0.014], 0.8);
      block(upperCabG, kcWalnutMat,   [8.868, 20.814, 0.379, 0.022, 1.724, H - 0.014], 0.8);
      block(upperCabG, kcWalnutMat,   [8.481, 20.456, 0.769, 0.370, 1.520, 1.542], 0.8); // open niche floor
      block(upperCabG, kcWalnutDkMat, [8.481, 20.456, 0.022, 0.370, 1.542, 1.720], 0.8); // left side
      block(upperCabG, kcWalnutDkMat, [9.228, 20.456, 0.022, 0.370, 1.542, 1.720], 0.8); // right side
      for (const [cx, cr, ch, mat] of [
        [8.60, 0.032, 0.085, kcCeramicMat],
        [8.71, 0.032, 0.085, kcCeramicWarmMat],
        [8.94, 0.036, 0.130, kcAmberMat],
        [9.08, 0.038, 0.115, kcCeramicMat]
      ]) {
        const obj = addCast(new THREE.Mesh(new THREE.CylinderGeometry(cr, cr * 0.92, ch, 16), mat), upperCabG);
        obj.position.set(cx, 1.542 + ch / 2, 20.66);
      }
      // Center 3-door Fluted/Reeded Glass Vitrine (x 9.250..10.650): top walnut doors (y 2.18..H) + fluted glass doors (y 1.52..2.18)
      block(upperCabG, kcWalnutDkMat, [9.250, 20.456, 1.400, 0.358, 2.180, H - 0.004], 0.8);
      for (let i = 0; i < 3; i++) {
        block(upperCabG, kcWalnutMat, [9.254 + i * 0.466, 20.814, 0.461, 0.022, 2.184, H - 0.014], 0.8);
      }
      // Vitrine warm walnut interior carcass + 2 glass/walnut display shelves
      block(upperCabG, kcWalnutDkMat, [9.250, 20.456, 1.400, 0.020, 1.520, 2.180], 0.8); // warm back panel
      block(upperCabG, kcWalnutMat,   [9.250, 20.456, 1.400, 0.365, 1.520, 1.542], 0.8); // bottom shelf
      block(upperCabG, kcWalnutDkMat, [9.250, 20.456, 0.022, 0.365, 1.542, 2.180], 0.8); // left cheek
      block(upperCabG, kcWalnutDkMat, [10.628, 20.456, 0.022, 0.365, 1.542, 2.180], 0.8); // right cheek
      for (const sy of [1.745, 1.960]) {
        block(upperCabG, kcGlassClrMat, [9.272, 20.478, 1.356, 0.320, sy, sy + 0.012], 0.6); // tempered glass shelf
        block(upperCabG, kcBlackMat,    [9.272, 20.794, 1.356, 0.008, sy, sy + 0.012], 0.4); // sleek black shelf edge
      }
      // Minimalist tableware & stemmed wine glasses glowing behind the fluted glass
      for (const px of [9.46, 9.74]) {
        const stack = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.106, 0.088, 20), kcCeramicMat), upperCabG);
        stack.position.set(px, 1.586, 20.64);
      }
      for (const bx of [9.48, 9.72, 9.96]) {
        const bowlS = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.064, 18), kcCeramicWarmMat), upperCabG);
        bowlS.position.set(bx, 1.789, 20.64);
      }
      for (const [gx, gy] of [[10.18, 1.542], [10.30, 1.542], [10.42, 1.542], [10.22, 1.757], [10.34, 1.757], [10.46, 1.757]]) {
        const gBase = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.006, 14), kcGlassClrMat), upperCabG);
        gBase.position.set(gx, gy + 0.003, 20.65);
        const gStem = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.068, 10), kcGlassClrMat), upperCabG);
        gStem.position.set(gx, gy + 0.040, 20.65);
        const gCup = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.020, 0.072, 16), kcGlassClrMat), upperCabG);
        gCup.position.set(gx, gy + 0.108, 20.65);
      }
      for (const px of [9.50, 9.78, 10.06]) {
        const mug = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.030, 0.086, 16), kcCeramicMat), upperCabG);
        mug.position.set(px, 2.015, 20.64);
      }
      // 3 slim matte-black aluminum frames fitted with procedural vertical fluted/reeded glass (y 1.52..2.18)
      for (let i = 0; i < 3; i++) {
        const dx0 = 9.254 + i * 0.466, dw = 0.461;
        block(upperCabG, kcBlackMat,    [dx0, 20.818, dw, 0.020, 1.522, 1.542], 0.4);
        block(upperCabG, kcBlackMat,    [dx0, 20.818, dw, 0.020, 2.158, 2.178], 0.4);
        block(upperCabG, kcBlackMat,    [dx0, 20.818, 0.020, 0.020, 1.542, 2.158], 0.4);
        block(upperCabG, kcBlackMat,    [dx0 + dw - 0.020, 20.818, 0.020, 0.020, 1.542, 2.158], 0.4);
        block(upperCabG, kcFlutedGlMat, [dx0 + 0.020, 20.824, dw - 0.040, 0.006, 1.542, 2.158], 0.45);
      }
      // East upper cabinet concealing slim 90 cm extractor hood above cooktop (x 10.650..11.630)
      block(upperCabG, kcWalnutDkMat, [10.650, 20.456, 0.980, 0.358, 1.580, H - 0.004], 0.8);
      block(upperCabG, kcWalnutMat,   [10.654, 20.814, 0.484, 0.022, 1.584, H - 0.014], 0.8);
      block(upperCabG, kcWalnutMat,   [11.142, 20.814, 0.484, 0.022, 1.584, H - 0.014], 0.8);
      // Concealed matte-black 90 cm extractor hood with stainless grease filter grille & 2 LED work spots
      block(upperCabG, kcBlackMat, [10.690, 20.480, 0.900, 0.360, 1.525, 1.580], 0.4);
      block(upperCabG, kcSteelMat, [10.780, 20.530, 0.720, 0.240, 1.521, 1.528], 0.4);
      Z.watts += 4;
      for (const hx of [10.94, 11.34]) {
        const hTrim = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 14), kcBlackMat), upperCabG);
        hTrim.position.set(hx, 1.523, 20.66);
        const hLens = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 14), Z.lensMat);
        hLens.position.set(hx, 1.520, 20.66);
        upperCabG.add(hLens);
      }
      const hoodPool = new THREE.Mesh(poolGeo, Z.poolMat);
      hoodPool.position.set(11.14, 0.922, 20.78); hoodPool.scale.set(0.95, 1, 0.65);
      Z.group.add(noPick(hoodPool));
      // Sleek matte-black ceiling shadow trim framing top of all upper cabinetry
      block(upperCabG, kcBlackMat, [8.481, 20.814, 3.149, 0.022, H - 0.014, H - 0.002], 0.5);
      upperCabG.userData.info.finishes = ['finFrente', 'finMesada'];
      realView.add(upperCabG);
      // Warm 3000K under-cabinet linear LED (3,09 m · 9 W) + vitrine interior warm LED (1,34 m · 4 W)
      cutLed(8.51, 20.48, 11.60, 20.48, 1.506, 0, 1, 0.58, 'cocina', 3);
      cutLed(9.28, 20.485, 10.62, 20.485, 2.160, 0, 1, 0.60, 'cocina', 3);

      // 8A) TORRE DE GUARDADO Y NICHOS VENTILADOS CON DESCARGA TÉRMICA (Este x 11.630..12.280 · 65 × 65 × 260 cm · mirando al Sur)
      // Separada en 3 grupos clicables: towerCabG (carpintería + chimenea trasera 8 cm + barrera térmica), ovenG (horno de apoyo) y microG (microondas común de apoyo)
      const towerCabG = new THREE.Group();
      tagInfo(towerCabG, {
        name: 'Torre de Guardado y Nichos Ventilados con Descarga Térmica (65 × 65 × 260 cm)', cat: 'Mobiliario · Cocina',
        w: 0.65, h: H, d: 0.65, y0: 0, y1: H,
        notes: [
          'Columna en nogal (65 × 65 × 260 cm · ancho interior útil 60,6 cm) contenida 16,6 cm dentro de la mocheta Este (82 cm)',
          'Base ignífuga en cuarzo/piedra (+0,855 a +0,885 m) + nicho abierto ventilado para horno (+0,885 a +1,42 m · 53,5 cm libres) revestido con chapas deflectoras',
          'Chimenea trasera de evacuación de calor de 8 cm detrás del fondo falso + barrera térmica doble (5 cm · +1,42 a +1,47 m) aislando el microondas superior',
          'Nicho 100% abierto para microondas común de apoyo (+1,47 a +1,87 m · 40 cm libres), guardado inferior para asaderas, alacena superior (+1,87 a +2,52 m) y rejilla negra de descarga superior (+2,52 a +2,58 m)'
        ]
      });
      // Toe-kick recessed plinth with rear intake airflow space (y 0..0.085)
      block(towerCabG, kcBlackMat,    [11.630, 20.536, 0.650, 0.510, 0, 0.085], 0.5);
      // Full-height structural walnut side cheeks (18 mm walnut outer + 4 mm thermal liner in oven niche = 22 mm -> 60.6 cm exact clear width x 11.652..12.258)
      block(towerCabG, kcWalnutMat,   [11.630, 20.456, 0.018, 0.648, 0.085, H - 0.004], 0.8); // left outer cheek
      block(towerCabG, kcWalnutMat,   [12.262, 20.456, 0.018, 0.648, 0.085, H - 0.004], 0.8); // right outer cheek
      // Inner wood cheek thickness outside oven zone (lower cab + microwave niche + upper cab)
      block(towerCabG, kcWalnutDkMat, [11.648, 20.536, 0.004, 0.548, 0.085, 0.885], 0.8);
      block(towerCabG, kcWalnutDkMat, [12.258, 20.536, 0.004, 0.548, 0.085, 0.885], 0.8);
      block(towerCabG, kcWalnutDkMat, [11.648, 20.536, 0.004, 0.568, 1.470, H - 0.004], 0.8);
      block(towerCabG, kcWalnutDkMat, [12.258, 20.536, 0.004, 0.568, 1.470, H - 0.004], 0.8);
      // Lower storage cabinet carcass (y 0.085..0.855, stopping at z 20.536 so cool air rises through rear 8 cm chimney)
      block(towerCabG, kcWalnutDkMat, [11.652, 20.536, 0.606, 0.548, 0.085, 0.855], 0.8);
      // 2 lower drawers/doors for baking trays with matte-black Gola channels (y 0.088..0.855)
      block(towerCabG, kcWalnutMat,   [11.634, 21.084, 0.642, 0.022, 0.088, 0.458], 0.8);
      block(towerCabG, kcBlackMat,    [11.634, 21.078, 0.642, 0.018, 0.458, 0.482], 0.4);
      block(towerCabG, kcWalnutMat,   [11.634, 21.084, 0.642, 0.022, 0.482, 0.832], 0.8);
      block(towerCabG, kcBlackMat,    [11.634, 21.078, 0.642, 0.018, 0.832, 0.855], 0.4);
      // Heat-resistant quartz/stone base supporting the electric oven (y 0.855..0.885, 3 cm thick · leaves 8 cm rear chimney z 20.456..20.536)
      block(towerCabG, kcMarbleMat,   [11.652, 20.536, 0.606, 0.570, 0.855, 0.885], 0.8);
      block(towerCabG, kcBlackMat,    [11.652, 20.516, 0.606, 0.020, 0.876, 0.885], 0.3); // rear air-slot trim
      // Ventilated oven niche interior: 4 mm dark insulated steel thermal liners on both sides + false back panel (z 20.536..20.556) creating 8 cm rear chimney
      block(towerCabG, kcHeatShieldMat, [11.648, 20.536, 0.004, 0.568, 0.885, 1.420], 0.6); // left heat shield
      block(towerCabG, kcHeatShieldMat, [12.258, 20.536, 0.004, 0.568, 0.885, 1.420], 0.6); // right heat shield
      block(towerCabG, kcHeatShieldMat, [11.652, 20.536, 0.606, 0.020, 0.885, 1.335], 0.6); // insulated false back panel
      // Rear upper exhaust louver slots evacuating hot oven air directly into the 8 cm rear chimney (y 1.335..1.420)
      block(towerCabG, kcBlackMat, [11.652, 20.458, 0.606, 0.010, 0.885, H - 0.010], 0.5); // dark back of 8 cm flue
      for (let i = 0; i < 4; i++) {
        block(towerCabG, kcBlackMat, [11.664, 20.536, 0.582, 0.016, 1.342 + i * 0.018, 1.350 + i * 0.018], 0.3);
      }
      // Double thermal barrier divider shelf (y 1.420..1.470, 5 cm total: steel reflector + insulated core + walnut top)
      block(towerCabG, kcBlackMat,      [11.652, 20.556, 0.606, 0.546, 1.420, 1.430], 0.4); // underside radiant steel shield
      block(towerCabG, kcHeatShieldMat, [11.652, 20.556, 0.606, 0.544, 1.430, 1.452], 0.4); // 2.2 cm mineral thermal core
      block(towerCabG, kcWalnutMat,     [11.652, 20.556, 0.606, 0.550, 1.452, 1.470], 0.8); // walnut microwave shelf surface
      // Open ventilated niche for freestanding microwave (y 1.470..1.870 · 100% open front, NO built-in trim kit)
      block(towerCabG, kcWalnutDkMat, [11.652, 20.536, 0.606, 0.020, 1.470, 1.815], 0.8); // false back preserving 8 cm rear flue
      for (let i = 0; i < 3; i++) {
        block(towerCabG, kcBlackMat, [11.664, 20.536, 0.582, 0.014, 1.822 + i * 0.015, 1.829 + i * 0.015], 0.3); // microwave rear vent slot
      }
      // Upper storage cabinet (y 1.870..H - 0.080) leaving rear 8 cm chimney clear up to the top exhaust grille
      block(towerCabG, kcWalnutDkMat, [11.652, 20.536, 0.606, 0.548, 1.870, H - 0.080], 0.8);
      block(towerCabG, kcBlackMat,    [11.634, 21.078, 0.642, 0.018, 1.870, 1.890], 0.4); // bottom Gola finger pull
      block(towerCabG, kcWalnutMat,   [11.634, 21.084, 0.642, 0.022, 1.890, H - 0.082], 0.8); // upper walnut door
      // Top metallic matte-black thermal discharge louver grille (y H - 0.080..H - 0.015) + ceiling shadow trim (y H - 0.015..H - 0.002)
      block(towerCabG, kcBlackMat, [11.630, 20.536, 0.650, 0.548, H - 0.080, H - 0.072], 0.4); // plenum floor
      block(towerCabG, kcBlackMat, [11.630, 20.456, 0.650, 0.650, H - 0.015, H - 0.002], 0.4); // top shadow cap
      block(towerCabG, kcBlackMat, [11.630, 21.084, 0.018, 0.022, H - 0.080, H - 0.015], 0.3); // left grille frame
      block(towerCabG, kcBlackMat, [12.262, 21.084, 0.018, 0.022, H - 0.080, H - 0.015], 0.3); // right grille frame
      for (let i = 0; i < 4; i++) {
        block(towerCabG, kcBlackMat, [11.648, 21.088, 0.614, 0.018, H - 0.074 + i * 0.014, H - 0.067 + i * 0.014], 0.3); // exhaust louver slats
      }
      towerCabG.userData.info.finishes = ['finFrente', 'finMesada'];
      realView.add(towerCabG);

      // 8B) HORNO ELÉCTRICO CHICO DE APOYO / 45–50 L (54 × 35 × 42 cm · y 0.885..1.235)
      // Holguras térmicas reales: 3,3 cm libres a cada lado, 18,5 cm cámara libre arriba y 12 cm hasta el fondo falso (chimenea 8 cm atrás)
      const ovenG = new THREE.Group();
      tagInfo(ovenG, {
        name: 'Horno Eléctrico Chico de Apoyo (45–50 L · 54 × 35 × 42 cm)', cat: 'Electrodomésticos · Cocina',
        w: 0.54, h: 0.35, d: 0.42, y0: 0.885, y1: 1.235,
        notes: [
          'Horno eléctrico chico de apoyo 45–50 L (54 × 35 × 42 cm reales) sobre patitas de 2 cm en base de piedra/cuarzo (+0,885 m)',
          'Despejes térmicos verificados: 3,3 cm laterales a cada lado, 18,5 cm de aire libre arriba y 12 cm hacia la chimenea trasera de evacuación',
          'Cuerpo negro mate con puerta de vidrio templado, rejilla interior visible, manija barra acero/bronce y 3 perillas + display LED a la derecha'
        ]
      });
      // 4 rubber/steel feet elevating the oven 2 cm above the stone base (y 0.885..0.905)
      for (const [fx, fz] of [[11.725, 20.716], [12.185, 20.716], [11.725, 21.050], [12.185, 21.050]]) {
        const oFoot = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.020, 12), kcBlackMat), ovenG);
        oFoot.position.set(fx, 0.895, fz);
      }
      // Matte-black benchtop oven housing (x 11.685..12.225 = 54 cm, z 20.676..21.084 = 40.8 cm + 1.2 cm door = 42 cm, y 0.905..1.235 = 33 cm + 2 cm feet = 35 cm)
      block(ovenG, kcBlackMat,    [11.685, 20.676, 0.540, 0.408, 0.905, 1.235], 0.5); // outer insulated shell
      // Side heat-dissipation louvers on both oven walls
      for (let i = 0; i < 4; i++) {
        block(ovenG, kcGraphiteMat, [11.683, 20.760, 0.004, 0.240, 0.985 + i * 0.042, 0.999 + i * 0.042], 0.3);
        block(ovenG, kcGraphiteMat, [12.223, 20.760, 0.004, 0.240, 0.985 + i * 0.042, 0.999 + i * 0.042], 0.3);
      }
      // Front tempered glass drop-down door (left 42.5 cm) with visible stainless rack bars inside
      block(ovenG, kcBlackMat,    [11.693, 21.084, 0.426, 0.012, 0.916, 1.224], 0.4); // door perimeter frame
      block(ovenG, kcGlassBlkMat, [11.711, 21.089, 0.390, 0.007, 0.934, 1.198], 0.5); // tempered viewing glass
      block(ovenG, kcSteelMat,    [11.745, 21.087, 0.322, 0.004, 1.018, 1.024], 0.3); // interior wire rack 1
      block(ovenG, kcSteelMat,    [11.745, 21.087, 0.322, 0.004, 1.088, 1.094], 0.3); // interior wire rack 2
      // Sleek stainless/brushed-bronze bar handle across top of oven door
      block(ovenG, kcSteelMat, [11.730, 21.110, 0.352, 0.014, 1.196, 1.210], 0.4);
      for (const hx of [11.758, 12.054]) block(ovenG, brassMat, [hx, 21.096, 0.012, 0.016, 1.197, 1.209], 0.3);
      // Right vertical control panel: LED temperature readout + 3 rotary knobs (Temp / Function / Timer)
      block(ovenG, kcGraphiteMat, [12.126, 21.084, 0.091, 0.012, 0.916, 1.224], 0.4);
      block(ovenG, kcOvenDispMat, [12.134, 21.092, 0.075, 0.006, 1.174, 1.212], 0.3);
      for (const ky of [1.124, 1.052, 0.980]) {
        const kn = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.018, 16).rotateX(Math.PI / 2), kcBlackMat), ovenG);
        kn.position.set(12.172, ky, 21.104);
        const knRing = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.004, 16).rotateX(Math.PI / 2), kcSteelMat), ovenG);
        knRing.position.set(12.172, ky, 21.112);
      }
      realView.add(ovenG);

      // 8C) MICROONDAS COMÚN DE APOYO 25–28 L (49 × 30 × 38 cm · y 1.47..1.77 · NO empotrable)
      // Holguras reales: 5,8 cm libres a cada costado, 10 cm libres arriba y 15,4 cm detrás hacia el fondo falso
      const microG = new THREE.Group();
      tagInfo(microG, {
        name: 'Microondas Común de Apoyo (25–28 L · 49 × 30 × 38 cm)', cat: 'Electrodomésticos · Cocina',
        w: 0.49, h: 0.30, d: 0.38, y0: 1.47, y1: 1.77,
        notes: [
          'Microondas común de apoyo 25–28 L (49 × 30 × 38 cm reales · NO empotrable, apoyado con patitas en estante aislado +1,47 m)',
          'Ventilación libre verificada: 5,8 cm a cada lado, 10 cm libres arriba y 15,4 cm detrás dentro del nicho 100% abierto',
          'Frente en acero grafito y vidrio ahumado con reloj digital LED (12:30), pulsador de apertura y ranuras laterales de ventilación'
        ]
      });
      // 4 rubber feet resting on the insulated walnut shelf (y 1.470..1.484)
      for (const [fx, fz] of [[11.748, 20.748], [12.162, 20.748], [11.748, 21.050], [12.162, 21.050]]) {
        const mFoot = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.014, 12), kcBlackMat), microG);
        mFoot.position.set(fx, 1.477, fz);
      }
      // Freestanding graphite/black cabinet (x 11.710..12.200 = 49 cm, z 20.710..21.076 = 36.6 cm + 1.4 cm door = 38 cm, y 1.484..1.770 = 28.6 cm + 1.4 cm feet = 30 cm)
      block(microG, kcGraphiteMat, [11.710, 20.710, 0.490, 0.366, 1.484, 1.770], 0.5);
      // Left-side freestanding ventilation slots (classic countertop microwave intake)
      for (let i = 0; i < 5; i++) {
        block(microG, kcBlackMat, [11.708, 20.785, 0.004, 0.165, 1.545 + i * 0.032, 1.555 + i * 0.032], 0.3);
      }
      // Front smoked-glass door (x 11.718..12.086) + right digital touch control panel (x 12.092..12.192)
      block(microG, kcBlackMat,    [11.718, 21.076, 0.368, 0.014, 1.494, 1.760], 0.4); // door frame
      block(microG, kcGlassBlkMat, [11.734, 21.084, 0.336, 0.007, 1.514, 1.740], 0.5); // dark viewing glass
      block(microG, kcBlackMat,    [12.092, 21.076, 0.100, 0.014, 1.494, 1.760], 0.4); // right control panel
      block(microG, kcMwDispMat,   [12.104, 21.086, 0.076, 0.006, 1.700, 1.742], 0.3); // digital clock LED
      // Minimalist membrane keypad dots + bottom brushed-steel push-open button
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          block(microG, kcGraphiteMat, [12.114 + c * 0.022, 21.088, 0.012, 0.004, 1.652 - r * 0.028, 1.664 - r * 0.028], 0.3);
        }
      }
      block(microG, kcSteelMat, [12.106, 21.088, 0.072, 0.006, 1.508, 1.542], 0.3); // push-button door release
      realView.add(microG);

      // 9A) ALACENA SUPERIOR Y ENMARCADO EN NOGAL SOBRE HELADERA (Oeste · y 1.90..2.60 · 5 cm cámara ventilación libre)
      const fridgeCabG = new THREE.Group();
      tagInfo(fridgeCabG, {
        name: 'Alacena Superior y Enmarcado sobre Heladera (74 × 88 × 70 cm)', cat: 'Mobiliario · Cocina',
        w: 0.74, h: H - 1.90, d: 0.88, y0: 1.90, y1: H,
        notes: [
          'Alacena superior doble en nogal (+1,90 a +2,60 m · 70 cm alto × 74 cm prof. × 88 cm ancho total con panel lateral)',
          'Deja cámara libre real de 5 cm (+1,85 a +1,90 m) sobre la heladera para disipación térmica reglamentaria',
          'Incluye panel lateral divisorio en nogal piso-techo (z = 21,30 m) con detalle acanalado de remate contra el retorno L y faja negra al cielorraso'
        ]
      });
      // Walnut framing side panel on North edge (z 21.300..21.326) + subtle vertical walnut slats on exposed outer edge (x 9.03..9.21)
      block(fridgeCabG, kcWalnutMat,   [8.481, 21.300, 0.740, 0.026, 0, H - 0.004], 0.8);
      for (let i = 0; i < 5; i++) {
        block(fridgeCabG, kcWalnutDkMat, [9.032 + i * 0.038, 21.294, 0.020, 0.007, 0.085, H - 0.014], 0.6);
      }
      // Upper storage cabinet above fridge (y 1.900..H, leaving y 1.850..1.900 completely OPEN for 5 cm ventilation)
      block(fridgeCabG, kcWalnutDkMat, [8.481, 21.326, 0.714, 0.858, 1.900, H - 0.004], 0.8);
      block(fridgeCabG, kcWalnutMat,   [9.195, 21.328, 0.024, 0.425, 1.904, H - 0.014], 0.8);
      block(fridgeCabG, kcWalnutMat,   [9.195, 21.757, 0.024, 0.425, 1.904, H - 0.014], 0.8);
      block(fridgeCabG, kcBlackMat,    [9.195, 21.326, 0.024, 0.858, H - 0.014, H - 0.002], 0.4);
      fridgeCabG.userData.info.finishes = ['finFrente', 'finMesada'];
      realView.add(fridgeCabG);

      // 9B) HELADERA INVERTER NO-FROST COMBI 1 PUERTA (70 × 70 × 185 cm · ~400–450 L · x 8.53..9.23, z 21.40..22.10, y 0..1.85)
      // Ventilación real verificada: 5 cm atrás (muro Oeste 8.479), 7,4 cm al Norte (panel 21.326), 8,6 cm al Sur (mocheta 22.186) y 5 cm arriba (alacena 1.90)
      const fridgeG = new THREE.Group();
      tagInfo(fridgeG, {
        name: 'Heladera Inverter Combi 1 Puerta (70 × 185 × 70 cm)', cat: 'Electrodomésticos · Cocina',
        w: 0.70, h: 1.85, d: 0.70, y0: 0, y1: 1.85,
        notes: [
          'Heladera Inverter No-Frost Combi 1 puerta (~400–450 L · 70 × 70 × 185 cm reales · acero grafito oscuro · medidas exclusivas del equipo sin mueble)',
          'Puerta superior refrigerador (+0,72 a +1,85 m) + puerta inferior freezer (+0,02 a +0,70 m) con manija embutida limpia y display LED slim (4°C)',
          'Oculta 4,3 cm dentro de la mocheta Oeste (79 cm) con ventilación reglamentaria: 5 cm atrás, 7–8 cm a cada lado y 5 cm libres arriba'
        ]
      });
      // 4 leveling feet (y 0..0.020)
      for (const [fx, fz] of [[8.58, 21.45], [9.16, 21.45], [8.58, 22.05], [9.16, 22.05]]) {
        const fFoot = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.020, 12), kcBlackMat), fridgeG);
        fFoot.position.set(fx, 0.010, fz);
      }
      // Insulated main body (x 8.530..9.184, z 21.400..22.100, y 0.020..1.850)
      block(fridgeG, kcGraphiteMat, [8.530, 21.400, 0.654, 0.700, 0.020, 1.850], 0.6);
      // Single-door bottom freezer (y 0.020..0.700) + single-door top refrigerator (y 0.720..1.850) -> front face x = 9.230 (total depth 70 cm exact)
      block(fridgeG, kcGraphiteMat, [9.184, 21.402, 0.046, 0.696, 0.020, 0.700], 0.6); // bottom freezer door
      block(fridgeG, kcGraphiteMat, [9.184, 21.402, 0.046, 0.696, 0.720, 1.850], 0.6); // top fridge door
      // Clean recessed matte-black horizontal waist pocket handle (y 0.700..0.720) + subtle vertical side pocket grip on North edge (hinges on South/mocheta side)
      block(fridgeG, kcBlackMat, [9.218, 21.404, 0.012, 0.692, 0.700, 0.720], 0.4); // horizontal pocket channel
      block(fridgeG, kcBlackMat, [9.220, 21.404, 0.010, 0.018, 0.760, 1.480], 0.4); // clean recessed vertical side grip (fridge)
      block(fridgeG, kcBlackMat, [9.220, 21.404, 0.010, 0.018, 0.420, 0.680], 0.4); // clean recessed vertical side grip (freezer)
      // Minimalist slim digital temperature readout on upper door (centered at z = 21.750, y = 1.495)
      block(fridgeG, kcGlassBlkMat,   [9.226, 21.695, 0.006, 0.110, 1.445, 1.545], 0.4);
      block(fridgeG, kcFridgeDispMat, [9.228, 21.708, 0.005, 0.084, 1.472, 1.518], 0.3);
      realView.add(fridgeG);

      // 10) DETALLE CIELORRASO ARQUITECTÓNICO + RIEL MAGNÉTICO 48V NEGRO MATE (2,40 m · 27 W) + ILUMINACIÓN BALANCEADA
      Z.watts += 27;
      const trG = new THREE.Group();
      const tx = 10.35, tz = 21.40, tLen = 2.40;
      tagInfo(trG, {
        name: 'Riel Magnético 48V Negro Mate + Detalle Cielorraso (Cocina)', cat: 'Iluminación · Cocina',
        w: tLen, h: 0.13, d: 0.06, y0: H - 0.13, y1: H,
        notes: [
          'Sistema riel magnético arquitectónico 48V negro mate (2,40 m · 5,6 cm ala embutida × 13 cm descenso total con spots) con faja perimetral sobre alacenas',
          '1 módulo lineal difuso (12 W) + 3 spots orientables con aro interno bronce (3 × 5 W) = 27 W LED (~2600 lm)',
          'Se suma a LED bajo alacena (9 W) + vitrina vidrio acanalado (4 W) + campana (4 W) + zócalo flotante (5 W) = ~49 W totales (~420 lx)'
        ]
      });
      // Recessed ceiling flange + extruded 48V magnetic track channel
      const railFlange = new THREE.Mesh(new THREE.BoxGeometry(tLen + 0.04, 0.008, 0.056), fixMat);
      railFlange.position.set(tx, H - 0.005, tz); trG.add(railFlange);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(tLen, 0.036, 0.038), fixMat);
      rail.position.set(tx, H - 0.022, tz); trG.add(rail);
      // 1 central diffused linear LED module (12 W) over sink/prep zone
      const modBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.018, 0.028), Z.lensMat);
      modBar.position.set(tx - 0.12, H - 0.044, tz); trG.add(modBar);
      // 3 articulated matte-black cylindrical 48V spotlights with subtle brushed-brass anti-glare rings
      for (const [ox, rx, rz] of [[-0.92, 0.24, 0.14], [0.58, 0.22, 0.0], [0.98, 0.22, -0.14]]) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.028, 8), fixMat);
        stem.position.set(tx + ox, H - 0.046, tz); trG.add(stem);
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.088, 16), fixMat);
        sp.position.set(tx + ox, H - 0.084, tz - 0.006); sp.rotation.set(rx, 0, rz); trG.add(sp);
        const sRing = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.003, 8, 16).rotateX(Math.PI / 2), brassMat);
        sRing.position.set(tx + ox - rz * 0.04, H - 0.125, tz - 0.016); sRing.rotation.set(rx, 0, rz); trG.add(sRing);
        const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 14), Z.lensMat);
        sl.position.set(tx + ox - rz * 0.04, H - 0.123, tz - 0.016); sl.rotation.set(rx, 0, rz); trG.add(sl);
      }
      realView.add(trG);
      const kPool = new THREE.Mesh(poolGeo, Z.poolMat); kPool.position.set(tx, 0.02, tz); kPool.scale.set(3.6, 1, 2.1);
      Z.group.add(noPick(kPool));
      addZoneLight('cocina', 10.35, 2.32, 21.45, 1.48, 6.8);
    }

