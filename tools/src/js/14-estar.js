    // 4C. ESTAR / LIVING (12,5 m² integrado al Comedor · Diseño integral moderno cálido + Recibidor + Baja Silueta · ~52 W LED)
    // Interior exacto: x 8.479..13.389 (4,91 m), z 26.320..28.858 (2,54 m + transición abierta al Comedor), h = 2,63 m
    // Respeta 100 %: Puerta Principal P1 (z 28.858, x 12.189..13.389), doble V3 Este (z 26.745..27.345 y 27.904..28.504) y PV1 Oeste (z <= 26.320)
    {
      const Z = ZONES.estar;
      const lvWalnutMat     = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), color: 0x69482f, roughness: 0.48, envMapIntensity: 0.90 });
      const lvWalnutDkMat   = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.50, 0.50), color: 0x4b321f, roughness: 0.56, envMapIntensity: 0.72 });
      const lvCalacattaMat  = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf7f6f2, roughness: 0.14, metalness: 0.04, envMapIntensity: 1.65 });
      const lvBlackMat      = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.55 });
      const lvFeltMat       = new THREE.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.95, envMapIntensity: 0.20 });
      const lvAcVentMat     = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.52, metalness: 0.45 });
      const lvLeatherMat    = new THREE.MeshStandardMaterial({ color: 0x8c5331, roughness: 0.48, metalness: 0.05, envMapIntensity: 0.85 });
      const lvAccentMat     = new THREE.MeshStandardMaterial({ color: 0x8e6b54, roughness: 0.92, envMapIntensity: 0.28 });
      const lvSandMat       = new THREE.MeshStandardMaterial({ color: 0xd8cec0, roughness: 0.93, envMapIntensity: 0.28 });
      const lvThrowMat      = new THREE.MeshStandardMaterial({ color: 0x685d54, roughness: 0.96, envMapIntensity: 0.24 });
      const lvCurtainMat    = new THREE.MeshStandardMaterial({ color: 0x8d877f, roughness: 0.94, envMapIntensity: 0.28 });
      const lvSheerMat      = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.92, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide });
      const lvMirrorMat     = new THREE.MeshStandardMaterial({ color: 0xdde4ea, roughness: 0.04, metalness: 0.96, envMapIntensity: 2.20 });
      const lvCeramicMat    = new THREE.MeshStandardMaterial({ color: 0xdad3c7, roughness: 0.28, metalness: 0.02, envMapIntensity: 1.15 });
      const lvCeramicWMat   = new THREE.MeshStandardMaterial({ color: 0xf1ede5, roughness: 0.22, metalness: 0.02, envMapIntensity: 1.25 });
      const lvAmberGlassMat = new THREE.MeshStandardMaterial({ color: 0x9b5a22, roughness: 0.10, metalness: 0.08, transparent: true, opacity: 0.72, envMapIntensity: 1.65 });
      const lvPotMat        = new THREE.MeshStandardMaterial({ color: 0x5c5954, roughness: 0.82, envMapIntensity: 0.42 });
      const lvSoilMat       = new THREE.MeshStandardMaterial({ color: 0x352a22, roughness: 0.96, envMapIntensity: 0.15 });
      const lvStemMat       = new THREE.MeshStandardMaterial({ color: 0x5c4634, roughness: 0.88, envMapIntensity: 0.25 });
      const lvLeafMat1      = new THREE.MeshStandardMaterial({ color: 0x3e5638, roughness: 0.72, envMapIntensity: 0.45 });
      const lvLeafMat2      = new THREE.MeshStandardMaterial({ color: 0x526d47, roughness: 0.70, envMapIntensity: 0.45 });
      const lvBookDarkMat   = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.78, envMapIntensity: 0.32 });
      const lvBookSandMat   = new THREE.MeshStandardMaterial({ color: 0xc9beae, roughness: 0.82, envMapIntensity: 0.30 });
      const lvSoundGrillMat = new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.65, metalness: 0.55 });
      const lvAdd = (mesh, parent) => { mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
      const lvTrackWall = obj => { obj.traverse(c => { if (c.isMesh) trackWall(c); }); return obj; };

      // Procedural bouclé fabric texture (warm stone-grey for sofa & woven greige for area rug)
      const makeBoucleMat = (baseHex, grainA, grainB, rep = 6) => {
        const [c, g] = sheet(256, 256);
        g.fillStyle = baseHex; g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 4) {
          g.fillStyle = (y % 8 === 0) ? grainA : grainB;
          g.fillRect(0, y, 256, 2);
        }
        for (let x = 0; x < 256; x += 6) {
          g.fillStyle = (x % 12 === 0) ? grainA : grainB;
          g.fillRect(x, 0, 2, 256);
        }
        for (let i = 0; i < 900; i++) {
          const px = (i * 73) % 256, py = (i * 137) % 256;
          g.fillStyle = (i % 2 === 0) ? grainA : grainB;
          g.fillRect(px, py, 3, 2);
        }
        const t = texture(c, true, true);
        t.repeat.set(rep, rep);
        const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.94, envMapIntensity: 0.28 });
        m.userData.pbr = 'fabric';
        return m;
      };
      const lvSofaMat = makeBoucleMat('#a9a299', 'rgba(245,240,232,0.16)', 'rgba(55,50,45,0.12)', 5);
      const lvRugMat  = makeBoucleMat('#cfc6b8', 'rgba(255,250,242,0.22)', 'rgba(90,82,72,0.14)', 8);

      // Procedural 4K OLED Living TV ambient artwork (warm Córdoba sierras sunset)
      const makeLivingTvMat = () => {
        const [c, g] = sheet(640, 360);
        const sky = g.createLinearGradient(0, 0, 0, 360);
        sky.addColorStop(0.00, '#121826');
        sky.addColorStop(0.38, '#2b3246');
        sky.addColorStop(0.66, '#7a5a4d');
        sky.addColorStop(0.84, '#d39c68');
        sky.addColorStop(1.00, '#1a181c');
        g.fillStyle = sky; g.fillRect(0, 0, 640, 360);
        const glow = g.createRadialGradient(340, 224, 10, 340, 224, 185);
        glow.addColorStop(0, 'rgba(255,222,172,0.68)');
        glow.addColorStop(0.45, 'rgba(230,152,96,0.28)');
        glow.addColorStop(1, 'rgba(18,24,38,0)');
        g.fillStyle = glow; g.fillRect(0, 0, 640, 360);
        g.fillStyle = '#25212c';
        g.beginPath(); g.moveTo(0, 268); g.lineTo(140, 214); g.lineTo(290, 244); g.lineTo(465, 194); g.lineTo(640, 238); g.lineTo(640, 360); g.lineTo(0, 360); g.closePath(); g.fill();
        g.fillStyle = '#141318';
        g.beginPath(); g.moveTo(0, 304); g.lineTo(195, 266); g.lineTo(395, 290); g.lineTo(548, 254); g.lineTo(640, 278); g.lineTo(640, 360); g.lineTo(0, 360); g.closePath(); g.fill();
        const t = texture(c, false, true);
        return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.34, roughness: 0.08, metalness: 0.14, envMapIntensity: 1.70 });
      };
      const lvTvMat = makeLivingTvMat();

      // Procedural minimalist textured architectural canvas painting (West wall)
      const makeWestArtMat = () => {
        const [c, g] = sheet(384, 304);
        g.fillStyle = '#ece6db'; g.fillRect(0, 0, 384, 304);
        // Warm travertine/sand organic blocks
        g.fillStyle = '#d6c9b6'; g.fillRect(28, 30, 178, 244);
        g.fillStyle = '#bfb09a'; g.beginPath(); g.arc(248, 178, 92, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#33312f'; g.fillRect(166, 72, 118, 162);
        // Subtle ochre/bronze architectural arch & linework
        g.fillStyle = '#b48758'; g.beginPath(); g.arc(166, 152, 54, Math.PI * 0.5, Math.PI * 1.5); g.fill();
        g.strokeStyle = '#efeae0'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(58, 212); g.lineTo(324, 212); g.stroke();
        g.strokeStyle = 'rgba(28,26,24,0.35)'; g.lineWidth = 2;
        g.beginPath(); g.arc(224, 152, 68, 0, Math.PI * 1.35); g.stroke();
        // Subtle plaster texture grain
        for (let i = 0; i < 650; i++) {
          g.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.08)' : 'rgba(40,35,30,0.05)';
          g.fillRect((i * 53) % 384, (i * 97) % 304, 5, 2);
        }
        const t = texture(c, false, true);
        return new THREE.MeshStandardMaterial({ map: t, roughness: 0.88, envMapIntensity: 0.35 });
      };
      const lvArtMat = makeWestArtMat();

      // 1) ILUMINACIÓN PRINCIPAL EXISTENTE INTEGRADA: Colgante Doble Aro LED (18 W) + Gargantas LED (9 W) + Lámpara de Pie SO (7 W)
      Z.watts += 18;
      const ringG = new THREE.Group();
      const ex = 10.58, ez = 27.55;
      tagInfo(ringG, {
        name: 'Colgante Doble Aro LED Moderno (Estar)', cat: 'Iluminación · Estar', w: 0.68, h: 0.48, d: 0.68, y0: 2.10, y1: 2.58,
        notes: ['Dos anillos concéntricos aluminio negro mate con detalle bronce (Ø 68 cm y Ø 42 cm)', 'Difusor acrílico opalino perimetral · 18 W LED 3000K (~1700 lm · CRI ≥ 90)', 'Centrado sobre el eje del Living (x = 10,58 m · altura inferior +2,13 m)']
      });
      const rRose = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.028, 20), fixMat), ringG); rRose.position.set(ex, H - 0.014, ez);
      const rCollar = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.010, 18), brassMat), ringG); rCollar.position.set(ex, H - 0.032, ez);
      for (const [rad, ry, tilt] of [[0.34, 2.27, 0.05], [0.21, 2.13, -0.07]]) {
        const ringOuter = lvAdd(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.017, 12, 40), fixMat), ringG);
        ringOuter.rotation.x = Math.PI / 2 + tilt; ringOuter.position.set(ex, ry, ez);
        const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(rad - 0.012, 0.009, 10, 40), Z.lensMat);
        ringGlow.rotation.x = Math.PI / 2 + tilt; ringGlow.position.set(ex, ry - 0.006, ez); ringG.add(ringGlow);
        for (let k = 0; k < 3; k++) {
          const a = k * 2.094 + rad * 4, wx = ex + Math.cos(a) * rad, wz = ez + Math.sin(a) * rad;
          const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, H - ry, 6), wireMat);
          wire.position.set(wx, (H + ry) / 2, wz); ringG.add(wire);
        }
      }
      realView.add(ringG);
      const ePool = new THREE.Mesh(poolGeo, Z.poolMat); ePool.position.set(ex, 0.02, ez); ePool.scale.setScalar(3.3);
      const eHalo = new THREE.Sprite(Z.haloMat); eHalo.position.set(ex, 2.20, ez); eHalo.scale.set(1.3, 0.9, 1);
      Z.group.add(noPick(ePool), noPick(eHalo));

      // Garganta LED perimetral en cielorraso Oeste y Sur (~9 W total)
      cutLed(8.51, 26.32, 8.51, 28.80, 2.57, 1, 0, 0.42, 'estar', 1.5);
      cutLed(8.55, 28.82, 12.10, 28.82, 2.57, 0, -1, 0.42, 'estar', 1.5);

      // Lámpara de pie minimalista de lectura en rincón SO (x = 8.92, z = 28.32 · 7 W)
      Z.watts += 7;
      const flG = new THREE.Group();
      const flx = 8.92, flz = 28.32;
      tagInfo(flG, {
        name: 'Lámpara de Pie Minimalista (Estar)', cat: 'Iluminación · Estar', w: 0.36, h: 1.86, d: 0.52, y0: 0, y1: 1.86,
        notes: ['Base mármol/acero negro mate Ø 30 cm · Brazo estilizado h = 1,86 m', 'Cúpula negro mate con brazo en bronce cepillado · 7 W LED (~670 lm)', 'Iluminación puntual de lectura sobre el sillón en rincón SO']
      });
      const flBase = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.035, 20), fixMat), flG); flBase.position.set(flx, 0.018, flz);
      const flStem = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 1.72, 10), fixMat), flG); flStem.position.set(flx, 0.88, flz);
      const flArm  = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.42, 10), brassMat), flG); flArm.position.set(flx + 0.14, 1.79, flz - 0.10); flArm.rotation.z = -1.1; flArm.rotation.y = 0.6;
      const flDome = lvAdd(new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), fixMat), flG); flDome.position.set(flx + 0.28, 1.73, flz - 0.20);
      const flBulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), Z.lensMat); flBulb.position.set(flx + 0.28, 1.66, flz - 0.20); flG.add(flBulb);
      realView.add(flG);
      const flPool = new THREE.Mesh(poolGeo, Z.poolMat); flPool.position.set(flx + 0.28, 0.02, flz - 0.20); flPool.scale.setScalar(1.65);
      Z.group.add(noPick(flPool));

      // 2) MURO PROTAGONISTA MEDIA SUR (x 9.28..11.88, z 28.808..28.858 · centrado en x = 10.58 · 31 cm libre a P1 y 80 cm libre a muro Oeste)
      const mediaWallG = new THREE.Group();
      tagInfo(mediaWallG, {
        name: 'Panel Arquitectónico Nogal Varillado + Placa Calacatta (Estar)', cat: 'Diseño · Estar',
        w: 2.60, h: 2.52, d: 0.05, y0: 0, y1: 2.52,
        notes: [
          'Revestimiento protagonista de 2,60 × 2,52 m sobre muro Sur sólido (deja 31 cm libres hasta puerta principal P1)',
          'Dos paños laterales de listones verticales en nogal oscuro (47 cm c/u) sobre fieltro acústico negro',
          'Placa central de mármol/cuarzo Calacatta (1,66 × 2,52 m) con filetes verticales en bronce cepillado',
          'Bañado superiormente por la garganta LED 3000K del cielorraso (+2,57 m)'
        ]
      });
      block(mediaWallG, lvFeltMat, [9.28, 28.846, 2.60, 0.012, 0, 2.52], 0.8);
      // Left & right vertical dark walnut slat wings (x 9.28..9.75 and x 11.41..11.88)
      for (const [sx0, sx1] of [[9.28, 9.74], [11.42, 11.88]]) {
        for (let lx = sx0 + 0.010; lx <= sx1 - 0.022; lx += 0.042) {
          block(mediaWallG, lvWalnutMat, [lx, 28.822, 0.022, 0.024, 0, 2.52], 0.6);
        }
      }
      // Central bookmatched Calacatta marble slab + thin brushed-brass side inlays
      block(mediaWallG, lvCalacattaMat, [9.75, 28.814, 1.66, 0.032, 0, 2.52], 1.2);
      block(mediaWallG, brassMat, [9.742, 28.812, 0.008, 0.034, 0, 2.52], 0.5);
      block(mediaWallG, brassMat, [11.410, 28.812, 0.008, 0.034, 0, 2.52], 0.5);
      realView.add(lvTrackWall(mediaWallG));

      // 3) SMART TV 65" 4K OLED (grupo independiente · 1,45 × 0,83 × 0,045 m · centro visual a +1,275 m · distancia 2,45 m desde sofá)
      const livingTvG = new THREE.Group();
      tagInfo(livingTvG, {
        name: 'Smart TV 65" 4K OLED (Estar)', cat: 'Electrónica · Estar',
        w: 1.45, h: 0.83, d: 0.045, y0: 0.86, y1: 1.69,
        notes: [
          'Pantalla 65" 4K OLED ultradelgada (145 × 83 × 4,5 cm) con bisel aluminio negro mate',
          'Montaje mural slim al ras de la placa Calacatta · Centro visual +1,275 m (ergonómico a 2,45 m del sofá)',
          'Retroiluminación bias LED cálida 3000K perimetral trasera (6 W) para descanso visual nocturno'
        ]
      });
      // Slim wall mount bracket + OLED body + bezel + active screen
      block(livingTvG, lvBlackMat, [10.22, 28.795, 0.72, 0.019, 1.06, 1.49], 0.5);
      block(livingTvG, lvBlackMat, [9.855, 28.768, 1.45, 0.028, 0.86, 1.69], 0.7);
      const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.428, 0.808), lvTvMat);
      tvScreen.position.set(10.58, 1.275, 28.765);
      tvScreen.rotation.y = Math.PI;
      livingTvG.add(tvScreen);
      // Warm bias backlight strip behind TV (6 W total)
      cutLed(9.92, 28.798, 11.24, 28.798, 1.67, 0, -1, 0.34, 'estar', 2.2, true);
      cutLed(9.92, 28.798, 11.24, 28.798, 0.88, 0, -1, 0.32, 'estar', 2.2, false);
      realView.add(livingTvG);

      // 4) RACK FLOTANTE NOGAL Y TAPA CALACATTA (2,50 × 0,34 × 0,40 m · y 0,24..0,58 m · con barra de sonido y LED inferior 5 W)
      const tvRackG = new THREE.Group();
      tagInfo(tvRackG, {
        name: 'Rack Flotante Nogal y Tapa Calacatta (Estar)', cat: 'Mobiliario · Estar',
        w: 2.50, h: 0.34, d: 0.40, y0: 0.24, y1: 0.58,
        notes: [
          'Mueble suspendido a +24 cm del piso (2,50 × 0,40 × 0,34 m) centrado bajo la TV 65"',
          'Cuerpo en nogal oscuro con 3 frentes sin tiradores (perfil Gola negro mate) y tapa en cuarzo Calacatta 2,4 cm',
          'Tira LED cálida 3000K embutida inferior para efecto flotante (5 W)',
          'Incluye barra de sonido slim negro mate (96 cm), libros de arquitectura y bowl cerámico artesanal'
        ]
      });
      // Main floating walnut carcass + recessed shadow plinth + Calacatta top slab
      block(tvRackG, lvWalnutMat, [9.33, 28.414, 2.50, 0.40, 0.24, 0.556], 0.9);
      block(tvRackG, lvCalacattaMat, [9.33, 28.410, 2.50, 0.404, 0.556, 0.580], 1.1);
      // Matte-black horizontal Gola handle channel + vertical drawer reveals (3 bays of ~82 cm)
      block(tvRackG, lvBlackMat, [9.34, 28.410, 2.48, 0.012, 0.526, 0.554], 0.5);
      for (const gx of [10.163, 10.997]) {
        block(tvRackG, lvBlackMat, [gx - 0.004, 28.410, 0.008, 0.010, 0.246, 0.526], 0.4);
      }
      // Subtle lower brushed-brass reveal trim
      block(tvRackG, brassMat, [9.34, 28.412, 2.48, 0.008, 0.240, 0.248], 0.5);
      // Slim matte-black soundbar centered on rack top (96 × 5.8 × 8.5 cm)
      block(tvRackG, lvBlackMat, [10.10, 28.56, 0.96, 0.085, 0.580, 0.638], 0.5);
      block(tvRackG, lvSoundGrillMat, [10.12, 28.556, 0.92, 0.006, 0.588, 0.630], 0.4);
      // Left rack styling: 2 stacked architecture books + brushed brass sculptural sphere
      block(tvRackG, lvBookDarkMat, [9.52, 28.50, 0.30, 0.22, 0.580, 0.606], 0.4);
      block(tvRackG, lvBookSandMat, [9.55, 28.52, 0.25, 0.18, 0.606, 0.628], 0.4);
      const rObj = lvAdd(new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), brassMat), tvRackG);
      rObj.position.set(9.68, 0.662, 28.61);
      // Right rack styling: matte ceramic bowl + amber glass candle holder
      const bowl = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.072, 0.068, 22), lvCeramicMat), tvRackG);
      bowl.position.set(11.46, 0.614, 28.59);
      const rCandle = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.036, 0.095, 16), lvAmberGlassMat), tvRackG);
      rCandle.position.set(11.65, 0.628, 28.62);
      // Under-cabinet floating warm LED strip (~5 W)
      cutLed(9.38, 28.56, 11.78, 28.56, 0.238, 0, -1, 0.24, 'estar', 2.0, false);
      realView.add(tvRackG);

      // 5) ALFOMBRA TEJIDA BOUCLÉ GRAN FORMATO (2,85 × 2,15 m · x 9.05..11.90, z 26.35..28.50)
      const rugG = new THREE.Group();
      tagInfo(rugG, {
        name: 'Alfombra Tejida Bouclé Gran Formato (2,85 × 2,15 m)', cat: 'Textiles · Estar',
        w: 2.85, h: 0.012, d: 2.15, y0: 0, y1: 0.012,
        notes: ['Tejido bouclé natural tono greige/arena (2,85 × 2,15 m)', 'Unifica visualmente el sofá 3 cuerpos, el dúo de mesas ratonas y el sillón de lectura']
      });
      block(rugG, lvRugMat, [9.05, 26.35, 2.85, 2.15, 0.002, 0.012], 1.4);
      realView.add(rugG);

      // 6) SOFÁ MODERNO 3 CUERPOS (2,36 × 0,92 × 0,78 m · x 9.40..11.76, z 26.02..26.94 · mirando al Sur hacia la TV)
      const sofaG = new THREE.Group();
      tagInfo(sofaG, {
        name: 'Sofá Moderno 3 Cuerpos en Bouclé Gris Piedra (2,36 m)', cat: 'Mobiliario · Estar',
        w: 2.36, h: 0.78, d: 0.92, y0: 0, y1: 0.78,
        notes: [
          'Medidas: 2,36 m ancho × 0,92 m profundidad × 0,78 m alto · Tapizado lino/bouclé gris piedra cálido',
          'Patas estilizadas en acero negro mate (14 cm) y respaldo trasero tapizado continuo hacia el Comedor',
          'Funciona como divisor natural entre Living y Comedor dejando 1,32 m de paso libre al hall recibidor',
          'Incluye 3 asientos generosos, 3 almohadones de respaldo, 2 cojines acento y manta tejida doblada'
        ]
      });
      // 4 slim matte-black metal legs + 1 central support leg (h = 14 cm)
      for (const [lx, lz] of [[9.48, 26.10], [11.66, 26.10], [9.48, 26.84], [11.66, 26.84], [10.57, 26.47]]) {
        const leg = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.14, 12), lvBlackMat), sofaG);
        leg.position.set(lx, 0.07, lz);
      }
      // Upholstered lower base platform + clean rear backrest (visible from Comedor) + wide armrests
      block(sofaG, lvSofaMat, [9.40, 26.02, 2.36, 0.92, 0.14, 0.25], 0.9);
      block(sofaG, lvSofaMat, [9.40, 26.02, 2.36, 0.16, 0.25, 0.72], 0.9); // Rear continuous backrest
      block(sofaG, lvSofaMat, [9.40, 26.02, 0.16, 0.92, 0.25, 0.60], 0.8); // West armrest
      block(sofaG, lvSofaMat, [11.60, 26.02, 0.16, 0.92, 0.25, 0.60], 0.8); // East armrest
      // 3 generous seat cushions (each 0.67 m wide) + 3 plush angled backrest cushions
      for (let i = 0; i < 3; i++) {
        const cx0 = 9.565 + i * 0.680;
        block(sofaG, lvSofaMat, [cx0, 26.19, 0.668, 0.74, 0.25, 0.43], 0.8);
        const bc = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.655, 0.36, 0.18), lvSofaMat), sofaG);
        bc.position.set(cx0 + 0.334, 0.59, 26.275);
        bc.rotation.x = -0.14;
      }
      // 2 warm accent throw pillows (terracotta-taupe & sand linen) angled against armrests
      const p1 = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.38, 0.12), lvAccentMat), sofaG);
      p1.position.set(9.74, 0.56, 26.44); p1.rotation.set(-0.18, 0.48, 0.08);
      const p2 = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.11), lvSandMat), sofaG);
      p2.position.set(11.42, 0.55, 26.44); p2.rotation.set(-0.16, -0.45, -0.07);
      const p3 = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.10), lvAccentMat), sofaG);
      p3.position.set(11.24, 0.53, 26.38); p3.rotation.set(-0.20, -0.22, -0.04);
      // Folded woven throw draped casually over West armrest
      block(sofaG, lvThrowMat, [9.388, 26.36, 0.184, 0.42, 0.596, 0.622], 0.5);
      block(sofaG, lvThrowMat, [9.386, 26.36, 0.022, 0.42, 0.32, 0.605], 0.5);
      block(sofaG, lvThrowMat, [9.556, 26.36, 0.020, 0.42, 0.43, 0.605], 0.5);
      realView.add(sofaG);

      // 7) DÚO DE MESAS RATONAS NIDO CALACATTA Y NOGAL (1,18 × 0,68 × 0,36 m + auxiliar Ø 54 cm × 0,42 m · centradas en x 10.58, z 27.64)
      const coffeeTableG = new THREE.Group();
      tagInfo(coffeeTableG, {
        name: 'Dúo de Mesas Ratonas Nido Calacatta y Nogal (Estar)', cat: 'Mobiliario · Estar',
        w: 1.50, h: 0.42, d: 0.79, y0: 0, y1: 0.42,
        notes: [
          'Mesa principal en cuarzo Calacatta (1,18 × 0,68 m · h = 36 cm) con base escultural hierro negro mate',
          'Mesa auxiliar nido redonda en nogal oscuro (Ø 54 cm · h = 42 cm) anidada hacia el Este',
          'Holguras verificadas: 36 cm libres al frente del sofá y 43 cm libres hacia el rack flotante',
          'Styling: bandeja negro mate, libros de arquitectura, vela en vidrio ámbar y florero cerámico'
        ]
      });
      // Main rectangular Calacatta table (x 9.89..11.07, z 27.30..27.98, y 0..0.36)
      block(coffeeTableG, lvCalacattaMat, [9.89, 27.30, 1.18, 0.68, 0.332, 0.360], 1.0);
      // Sculptural matte-black iron perimeter frame + sled legs
      for (const lx of [9.95, 10.99]) {
        block(coffeeTableG, lvBlackMat, [lx, 27.35, 0.022, 0.022, 0.012, 0.332], 0.4);
        block(coffeeTableG, lvBlackMat, [lx, 27.91, 0.022, 0.022, 0.012, 0.332], 0.4);
        block(coffeeTableG, lvBlackMat, [lx, 27.35, 0.022, 0.58, 0.012, 0.032], 0.4);
        block(coffeeTableG, lvBlackMat, [lx, 27.35, 0.022, 0.58, 0.310, 0.332], 0.4);
      }
      block(coffeeTableG, lvBlackMat, [9.95, 27.35, 1.06, 0.022, 0.310, 0.332], 0.4);
      block(coffeeTableG, lvBlackMat, [9.95, 27.91, 1.06, 0.022, 0.310, 0.332], 0.4);
      // Nesting round dark-walnut table (cx = 11.12, cz = 27.82, Ø 0.54 m, h = 0.42 m)
      const ntTop = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.028, 30), lvWalnutMat), coffeeTableG);
      ntTop.position.set(11.12, 0.406, 27.82);
      const ntBaseRing = lvAdd(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.010, 10, 32).rotateX(Math.PI / 2), lvBlackMat), coffeeTableG);
      ntBaseRing.position.set(11.12, 0.022, 27.82);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094 + 0.4;
        const nLeg = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.375, 10), lvBlackMat), coffeeTableG);
        nLeg.position.set(11.12 + Math.cos(a) * 0.19, 0.21, 27.82 + Math.sin(a) * 0.19);
      }
      // Styling on main coffee table: matte-black tray + architecture books + candle + ceramic vase
      block(coffeeTableG, lvBlackMat, [10.02, 27.45, 0.38, 0.26, 0.360, 0.376], 0.4);
      const ctVase = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.056, 0.155, 18), lvCeramicWMat), coffeeTableG);
      ctVase.position.set(10.14, 0.453, 27.56);
      const ctCandle = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.075, 16), lvAmberGlassMat), coffeeTableG);
      ctCandle.position.set(10.29, 0.413, 27.60);
      block(coffeeTableG, lvBookSandMat, [10.52, 27.46, 0.30, 0.23, 0.360, 0.384], 0.4);
      block(coffeeTableG, lvBookDarkMat, [10.55, 27.48, 0.25, 0.19, 0.384, 0.405], 0.4);
      // Small ceramic cup on round nesting walnut table
      const ntBowl = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.044, 18), lvCeramicMat), coffeeTableG);
      ntBowl.position.set(11.14, 0.442, 27.80);
      realView.add(coffeeTableG);

      // 8) SILLÓN INDIVIDUAL DE LECTURA / ACENTO (0,76 × 0,76 × 0,76 m · x = 9.02, z = 27.62 · rotado hacia centro/TV · 0 colisión con lámpara SO)
      const armchairG = new THREE.Group();
      tagInfo(armchairG, {
        name: 'Sillón Individual de Lectura en Cuero Coñac y Nogal (Estar)', cat: 'Mobiliario · Estar',
        w: 0.76, h: 0.76, d: 0.76, y0: 0, y1: 0.76,
        notes: [
          'Sillón acento moderno (76 × 76 × 76 cm) con estructura nogal oscuro/acero negro y tapizado cuero coñac tostado',
          'Ubicado junto a la lámpara de pie de lectura en rincón SO (13 cm libres a la base y 45 cm libres a la mesa ratona)',
          'Orientado en diagonal hacia la zona central del Living y la TV 65" · Incluye almohadón lumbar lino arena'
        ]
      });
      const acLocal = new THREE.Group();
      acLocal.position.set(9.02, 0.012, 27.62);
      acLocal.rotation.y = 0.88; // Facing SE-E toward coffee table & TV
      // Sculptural walnut/black frame legs + side rails + armrests
      for (const [lx, lz, hLeg] of [[-0.31, -0.30, 0.54], [0.31, -0.30, 0.54], [-0.31, 0.29, 0.56], [0.31, 0.29, 0.56]]) {
        const leg = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, hLeg, 12), lvWalnutDkMat), acLocal);
        leg.position.set(lx, hLeg / 2, lz);
      }
      for (const sx of [-0.31, 0.31]) {
        const arm = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.64), lvWalnutMat), acLocal);
        arm.position.set(sx, 0.56, 0);
        const rail = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 0.60), lvBlackMat), acLocal);
        rail.position.set(sx, 0.26, 0);
      }
      const acCrossF = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.030, 0.030), lvBlackMat), acLocal); acCrossF.position.set(0, 0.26, 0.27);
      const acCrossB = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.030, 0.030), lvBlackMat), acLocal); acCrossB.position.set(0, 0.24, -0.27);
      // Cognac leather seat + reclined backrest + sand lumbar cushion
      const acSeat = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.14, 0.60), lvLeatherMat), acLocal);
      acSeat.position.set(0, 0.35, 0.02); acSeat.rotation.x = -0.06;
      const acBack = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.42, 0.13), lvLeatherMat), acLocal);
      acBack.position.set(0, 0.56, -0.24); acBack.rotation.x = -0.22;
      const acLumbar = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.20, 0.09), lvSandMat), acLocal);
      acLumbar.position.set(0, 0.48, -0.14); acLumbar.rotation.x = -0.18;
      armchairG.add(acLocal);
      realView.add(armchairG);

      // 9) MESITA AUXILIAR REDONDA DE LECTURA (Ø 42 cm · h = 50 cm · x = 9.12, z = 26.90 · entre sofá y sillón)
      const sideTableG = new THREE.Group();
      tagInfo(sideTableG, {
        name: 'Mesita Auxiliar Redonda Calacatta y Bronce (Ø 42 cm)', cat: 'Mobiliario · Estar',
        w: 0.42, h: 0.50, d: 0.42, y0: 0, y1: 0.50,
        notes: [
          'Tapa circular en cuarzo Calacatta (Ø 42 cm · h = 50 cm) con aro perimetral en bronce cepillado',
          'Base pedestal estilizada en acero negro mate · Sirve simultáneamente al sofá y al sillón de lectura'
        ]
      });
      const stx = 9.12, stz = 26.90;
      const stBase = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.022, 22), lvBlackMat), sideTableG); stBase.position.set(stx, 0.023, stz);
      const stStem = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.445, 14), lvBlackMat), sideTableG); stStem.position.set(stx, 0.255, stz);
      const stTop  = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.022, 28), lvCalacattaMat), sideTableG); stTop.position.set(stx, 0.489, stz);
      const stRim  = lvAdd(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.005, 8, 32).rotateX(Math.PI / 2), brassMat), sideTableG); stRim.position.set(stx, 0.489, stz);
      const stCup  = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 0.072, 14), lvCeramicWMat), sideTableG); stCup.position.set(stx + 0.05, 0.536, stz - 0.04);
      realView.add(sideTableG);

      // 10) MURO OESTE: CUADRO ARQUITECTÓNICO GRAN FORMATO (1,20 × 0,95 m · z 26.95..28.15 · y 1.08..2.03 · trackWall) + MACETERO ESCULTÓRICO ALTO (NO)
      const westArtG = new THREE.Group();
      tagInfo(westArtG, {
        name: 'Cuadro Arquitectónico Abstracto Gran Formato (Estar)', cat: 'Decoración · Estar',
        w: 0.04, h: 0.95, d: 1.20, y0: 1.08, y1: 2.03,
        notes: [
          'Lienzo abstracto geométrico texturado (1,20 × 0,95 m) en paleta arena, carbón y acento ocre',
          'Marco fino en aluminio negro mate (2,5 cm) centrado en el muro Oeste sólido (z = 27,55 m · y 1,08..2,03 m, 15 cm libre bajo Split AC)'
        ]
      });
      block(westArtG, lvBlackMat, [8.481, 26.95, 0.036, 1.20, 1.08, 2.03], 0.8);
      const artCanvas = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.90), lvArtMat);
      artCanvas.position.set(8.519, 1.555, 27.55);
      artCanvas.rotation.y = Math.PI / 2;
      westArtG.add(artCanvas);
      realView.add(lvTrackWall(westArtG));

      // Macetero escultórico alto con Ficus/Olivo interior en borde NO sólido (x = 8.68, z = 26.62 · maceta 14 cm y follaje 11 cm libres del marco de PV1 Oeste, z <= 26.32)
      const planterG = new THREE.Group();
      tagInfo(planterG, {
        name: 'Macetero Escultórico Alto con Olivo / Ficus Interior (Estar)', cat: 'Decoración · Estar',
        w: 0.36, h: 1.48, d: 0.36, y0: 0, y1: 1.48,
        notes: [
          'Maceta cilíndrica escultórica en microcemento gris piedra (Ø 32 cm · h = 50 cm)',
          'Planta interior de porte vertical (h total 1,48 m) junto al borde Sur de PV1 Oeste sin obstruir el ventanal'
        ]
      });
      const px = 8.68, pz = 26.62;
      const pot = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.50, 22), lvPotMat), planterG); pot.position.set(px, 0.25, pz);
      const soil = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.02, 18), lvSoilMat), planterG); soil.position.set(px, 0.485, pz);
      const trunk1 = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.72, 10), lvStemMat), planterG); trunk1.position.set(px - 0.02, 0.84, pz + 0.01); trunk1.rotation.z = 0.08;
      const trunk2 = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.014, 0.58, 10), lvStemMat), planterG); trunk2.position.set(px + 0.03, 0.76, pz - 0.02); trunk2.rotation.z = -0.14;
      for (const [ox, oy, oz, rad, m] of [
        [-0.04, 1.24,  0.02, 0.15, lvLeafMat1],
        [ 0.07, 1.14, -0.05, 0.14, lvLeafMat2],
        [ 0.01, 1.36, -0.01, 0.12, lvLeafMat2],
        [-0.08, 1.06, -0.05, 0.11, lvLeafMat1],
        [ 0.06, 1.28,  0.07, 0.11, lvLeafMat1],
        [-0.02, 1.10,  0.09, 0.10, lvLeafMat2]
      ]) {
        const crown = lvAdd(new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), m), planterG);
        crown.position.set(px + ox, oy, pz + oz);
      }
      realView.add(planterG);

      // 11) HALL DE INGRESO / RECIBIDOR EN PILAR ESTE SÓLIDO (x 13.389, z 25.292..26.745 · 100 % libre de P1, PV1 y V3)
      const consoleG = new THREE.Group();
      tagInfo(consoleG, {
        name: 'Consola Recibidor Flotante Nogal y Calacatta (Hall Ingreso)', cat: 'Mobiliario · Estar',
        w: 0.30, h: 0.18, d: 1.06, y0: 0.72, y1: 0.90,
        notes: [
          'Consola recibidor suspendida (1,06 × 0,30 × 0,18 m · altura +0,90 m) sobre pilar Este limpio junto al ingreso P1',
          'Cuerpo nogal oscuro con 2 cajones ocultos + tapa cuarzo Calacatta + LED cálido inferior (2 W)',
          'Incluye bandeja portallaves negro mate y florero cerámico difusor de aroma · Deja 1,32 m de paso libre hacia el Comedor'
        ]
      });
      block(consoleG, lvWalnutMat, [13.089, 25.49, 0.30, 1.06, 0.72, 0.878], 0.8);
      block(consoleG, lvCalacattaMat, [13.085, 25.49, 0.304, 1.06, 0.878, 0.900], 0.9);
      block(consoleG, lvBlackMat, [13.085, 25.50, 0.008, 1.04, 0.854, 0.876], 0.4); // Gola handle reveal
      block(consoleG, lvBlackMat, [13.085, 26.017, 0.008, 0.006, 0.724, 0.854], 0.3); // Center drawer seam
      block(consoleG, brassMat, [13.087, 25.50, 0.006, 1.04, 0.720, 0.728], 0.4);
      // Key tray + ceramic reed diffuser on top
      block(consoleG, lvBlackMat, [13.14, 25.60, 0.18, 0.24, 0.900, 0.916], 0.3);
      const diffVase = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.125, 16), lvCeramicMat), consoleG);
      diffVase.position.set(13.22, 0.962, 26.32);
      for (const [rx, rz] of [[-0.08, 0.12], [0.06, -0.09], [0.02, 0.14], [-0.05, -0.11]]) {
        const reed = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.21, 6), lvWalnutDkMat), consoleG);
        reed.position.set(13.22, 1.06, 26.32); reed.rotation.set(rx, 0, rz);
      }
      cutLed(13.20, 25.54, 13.20, 26.50, 0.718, -1, 0, 0.40, 'estar', 2.0, false);
      realView.add(consoleG);

      // Espejo Vertical Cápsula con Retroiluminación LED (grupo independiente · 0,64 × 1,45 × 0,03 m · y 0,98..2,43 · trackWall)
      Z.watts += 5;
      const entryMirrorG = new THREE.Group();
      tagInfo(entryMirrorG, {
        name: 'Espejo Vertical Cápsula Retroiluminado LED (Hall Ingreso)', cat: 'Decoración · Estar',
        w: 0.03, h: 1.45, d: 0.64, y0: 0.98, y1: 2.43,
        notes: [
          'Espejo vertical formato cápsula/arco (64 × 145 cm · y 0,98..2,43 m) centrado sobre la consola recibidor',
          'Marco perimetral ultrafino aluminio negro mate + retroiluminación LED cálida 3000K perimetral (5 W)',
          'Multiplica la luz natural y brinda amplitud inmediata al ingresar por la puerta principal P1'
        ]
      });
      const mz = 26.02, myMid = 1.705, mRad = 0.32, mRectH = 0.81; // Total H = 0.81 + 2*0.32 = 1.45 m
      // Backlit warm LED halo plate behind mirror
      const haloRect = new THREE.Mesh(new THREE.BoxGeometry(0.012, mRectH, mRad * 2 + 0.025), Z.lensMat);
      haloRect.position.set(13.382, myMid, mz); entryMirrorG.add(haloRect);
      for (const cy of [myMid + mRectH / 2, myMid - mRectH / 2]) {
        const haloCap = new THREE.Mesh(new THREE.CylinderGeometry(mRad + 0.012, mRad + 0.012, 0.012, 28).rotateZ(Math.PI / 2), Z.lensMat);
        haloCap.position.set(13.382, cy, mz); entryMirrorG.add(haloCap);
      }
      // Matte-black capsule frame + reflective mirror glass
      const fRect = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.022, mRectH, mRad * 2), lvBlackMat), entryMirrorG);
      fRect.position.set(13.368, myMid, mz);
      const gRect = lvAdd(new THREE.Mesh(new THREE.BoxGeometry(0.008, mRectH + 0.004, (mRad - 0.014) * 2), lvMirrorMat), entryMirrorG);
      gRect.position.set(13.356, myMid, mz);
      for (const cy of [myMid + mRectH / 2, myMid - mRectH / 2]) {
        const fCap = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(mRad, mRad, 0.022, 28).rotateZ(Math.PI / 2), lvBlackMat), entryMirrorG);
        fCap.position.set(13.368, cy, mz);
        const gCap = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(mRad - 0.014, mRad - 0.014, 0.008, 28).rotateZ(Math.PI / 2), lvMirrorMat), entryMirrorG);
        gCap.position.set(13.356, cy, mz);
      }
      const mHalo = new THREE.Sprite(Z.haloMat); mHalo.position.set(13.30, myMid, mz); mHalo.scale.set(0.95, 1.65, 1);
      Z.group.add(noPick(mHalo));
      realView.add(lvTrackWall(entryMirrorG));

      // 12) CORTINADO DOBLE PISO-TECHO EN VENTANAS VERTICALES V3 ESTE (z 26.64..28.54 · 9 cm libre a consola)
      // Linen stacks only at the North edge and on the central pier: a South stack would stand in the swing of the main door P1
      const v3CurtainG = new THREE.Group();
      tagInfo(v3CurtainG, {
        name: 'Cortinado Doble Piso-Techo en Ventanas V3 Este (Estar)', cat: 'Textiles · Estar',
        w: 0.11, h: 2.60, d: 1.90, y0: 0.03, y1: 2.63,
        notes: [
          'Riel doble embutido negro mate de 1,90 m cubriendo ambas ventanas verticales V3 (z 26,75..28,50 m)',
          'Paños recogidos en lino gris piedra (extremo Norte + pilar central) y gasa blanca traslúcida de piso a techo',
          'Mantiene libre la entrada de luz natural del Este; el barrido de la puerta principal P1 queda libre (35 cm al paño de lino más cercano)'
        ]
      });
      block(v3CurtainG, lvBlackMat, [13.285, 26.64, 0.095, 1.90, H - 0.035, H - 0.005], 0.4);
      // Gathered linen drape folds at North edge (26.66..26.82) and on the central pier between both V3 (27.40..27.86)
      for (const [cz0, cz1] of [[26.66, 26.82], [27.40, 27.86]]) {
        for (let cz = cz0; cz <= cz1; cz += 0.064) {
          const fold = lvAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, H - 0.06, 12), lvCurtainMat), v3CurtainG);
          fold.position.set(13.325, (H - 0.03) / 2, cz);
        }
      }
      // Subtle translucent white sheer veil across both V3 openings
      for (const [vz0, vz1] of [[26.86, 27.36], [27.90, 28.50]]) {
        const sheer = new THREE.Mesh(new THREE.PlaneGeometry(vz1 - vz0, H - 0.07), lvSheerMat);
        sheer.position.set(13.362, (H - 0.03) / 2, (vz0 + vz1) / 2);
        sheer.rotation.y = -Math.PI / 2;
        sheer.renderOrder = 3;
        v3CurtainG.add(sheer);
      }
      realView.add(v3CurtainG);

      // 13) AIRE ACONDICIONADO SPLIT INVERTER INTERIOR LIVING-COMEDOR (5500–6000 fg · Muro TV Sur, centrado sobre la TV · 1,08 × 0,32 × 0,23 m)
      const lvAcBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f0ec, roughness: 0.28, metalness: 0.08, envMapIntensity: 1.15 });
      const lvAcLedMat  = new THREE.MeshBasicMaterial({ color: 0x9be7ff });
      buildSplitAC({
        name: 'Aire Acondicionado Split Inverter 5500–6000 fg (Living-Comedor)', cat: 'Climatización · Estar',
        cx: 10.58, cz: 28.812, y0: 2.18, w: 1.08, h: 0.32, d: 0.23,
        wallFace: 'north', bodyMat: lvAcBodyMat, ventMat: lvAcVentMat, ledMat: lvAcLedMat, tempText: '23°',
        notes: [
          'Unidad interior Split Inverter Frío/Calor 5500–6000 fg (108 × 32 × 23 cm) acabado blanco perlado mate',
          'Montado sobre el muro TV Sur a +2,18..2,50 m, centrado sobre la TV OLED 65" (49 cm libres sobre la TV y 13 cm a cielorraso)',
          'Impulsión Sur→Norte a lo largo del Living hacia el Comedor, por encima del sofá y sin chorro directo sobre la TV',
          'Cañería frigorífica y desagüe embutidos hacia condensadora exterior oculta en cerramiento técnico de azotea'
        ]
      });

      // Balanced warm interior illumination for Estar + Entry Hall
      addZoneLight('estar', 10.58, 2.15, 27.55, 1.38, 7.6);
      addZoneLight('estar', 12.68, 2.08, 26.05, 0.55, 4.6);
    }

