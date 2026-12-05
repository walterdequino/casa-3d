    // 4I. OFICINA DANIELA / OFICINA 1 (9,2 m² · ~390 lx · 36 W LED)
    for (const [zKey, oz, lbl] of [['oficina1', 14.08, 'Oficina Daniela']]) {
      const Z = ZONES[zKey];
      const ox = 15.08, oy = 2.22, oLen = 1.20;
      Z.watts += 26;
      const g = new THREE.Group();
      tagInfo(g, {
        name: `Colgante Lineal Up/Down UGR<19 (${lbl})`, cat: `Iluminación · ${lbl}`, w: oLen, h: 0.065, d: 0.05, y0: oy - 0.032, y1: oy + 0.032,
        notes: ['Luminaria de oficina directa + indirecta (70%/30%) anti-reflejo en monitores', `26 W LED alta eficiencia (~2600 lm · UGR < 19) · Ideal 400 lx en ${Z.area.toFixed(1).replace('.', ',')} m²`, 'Suspendida a +2,22 m centrada en el ambiente']
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(oLen, 0.055, 0.05), fixMat); body.position.set(ox, oy, oz); body.castShadow = true; g.add(body);
      const dnL = new THREE.Mesh(new THREE.BoxGeometry(oLen - 0.04, 0.012, 0.04), Z.lensMat); dnL.position.set(ox, oy - 0.030, oz); g.add(dnL);
      const upL = new THREE.Mesh(new THREE.BoxGeometry(oLen - 0.08, 0.008, 0.034), Z.lensMat); upL.position.set(ox, oy + 0.030, oz); g.add(upL);
      for (const dx of [-0.42, 0.42]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, H - oy - 0.03, 6), wireMat); w.position.set(ox + dx, (H + oy + 0.03) / 2, oz); g.add(w);
      }
      realView.add(g);
      const pl = new THREE.Mesh(poolGeo, Z.poolMat); pl.position.set(ox, 0.02, oz); pl.scale.set(2.4, 1, 2.0);
      Z.group.add(noPick(pl));
      downlight(ox - 0.85, oz - 0.85, H - 0.01, zKey, false, 5, 1.4, `Spot Apoyo ${lbl}`);
      downlight(ox + 0.85, oz + 0.85, H - 0.01, zKey, false, 5, 1.4, `Spot Apoyo ${lbl}`);
      addZoneLight(zKey, ox, 2.20, oz, 1.30, 5.8);
    }

    // 4I-B. OFICINA WALTER (ex Oficina 2 · 9,3 m² · Diseño integral Tech & Gaming · 50 W LED)
    // Interior exacto: x 13.561..16.597 (3,04 m), z 15.728..18.793 (3,07 m), y 0..2.60 m
    // Puerta P3 Oeste (z 17.893..18.793, abre hacia adentro x 13.56..14.45) · Ventana V4 Este (z 16.25..18.45, y 1.00..2.25)
    // Pared Norte: Escritorio Nogal 2,55 m + 3 Monitores 24" + 2 Torres PC en pedestales · Pared Sur: TV 65" OLED + Rack flotante + PS5 + Soundbar
    // Pared Oeste: Estantería flotante iluminada + Puff lounge + Split AC Grafito sobre P3 · Pared Este: Cortinado doble piso-techo
    {
      const Z = ZONES.oficina2;
      const wWalnutMat = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), color: 0x65452d, roughness: 0.48, envMapIntensity: 0.9 });
      const wBlackMat = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.30, metalness: 0.82, envMapIntensity: 1.5 });
      const wDarkMetalMat = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.36, metalness: 0.72, envMapIntensity: 1.35 });
      const wFeltMat = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.95, envMapIntensity: 0.25 });
      const wMeshChairMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.82, envMapIntensity: 0.45 });
      const wLeatherMat = new THREE.MeshStandardMaterial({ color: 0x23252a, roughness: 0.48, metalness: 0.08, envMapIntensity: 0.85 });
      const wSmokedGlassMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.06, metalness: 0.18, transparent: true, opacity: 0.52, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.9 });
      const wPs5WhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f2f5, roughness: 0.34, metalness: 0.04, envMapIntensity: 1.15 });
      const wPs5CoreMat = new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.08, metalness: 0.28, envMapIntensity: 1.85 });
      const wPs5BlueLed = new THREE.MeshBasicMaterial({ color: 0x5ab8ff });
      const wPcGlowMat = new THREE.MeshBasicMaterial({ color: 0xdbeeff });
      const wPcAmberMat = new THREE.MeshBasicMaterial({ color: 0xffd296 });
      const wRugMat = new THREE.MeshStandardMaterial({ color: 0x5b5e63, roughness: 0.97, envMapIntensity: 0.25 });
      const wPoufMat = new THREE.MeshStandardMaterial({ color: 0x76787c, roughness: 0.94, envMapIntensity: 0.30 });
      const wCurtainMat = new THREE.MeshStandardMaterial({ color: 0x57595d, roughness: 0.94, envMapIntensity: 0.28 });
      const wSheerMat = new THREE.MeshStandardMaterial({ color: 0xf2f0eb, roughness: 0.92, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide });
      const wAcBodyMat = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.32, metalness: 0.42, envMapIntensity: 1.25 });
      const wAcVentMat = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.58, metalness: 0.35 });
      const wAcLedMat = new THREE.MeshBasicMaterial({ color: 0xcceeff });
      const wPlantMat = new THREE.MeshStandardMaterial({ color: 0x3b593c, roughness: 0.78, envMapIntensity: 0.4 });

      // Procedural refined dark UI textures for the 3 × 24" monitors & 65" 4K OLED TV (non-garish architectural dark mode)
      const makeMonitorMat = (variant) => {
        const [c, g] = sheet(512, 288);
        const bg = g.createLinearGradient(0, 0, 512, 288);
        bg.addColorStop(0, '#0f131a');
        bg.addColorStop(1, '#161c26');
        g.fillStyle = bg; g.fillRect(0, 0, 512, 288);
        // Top minimal window bar
        g.fillStyle = '#0b0e14'; g.fillRect(0, 0, 512, 18);
        g.fillStyle = '#3c4657';
        for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(12 + i * 11, 9, 3, 0, Math.PI * 2); g.fill(); }
        if (variant === 'code') {
          // Left monitor: dark IDE sidebar + syntax-highlighted clean code lines
          g.fillStyle = '#121721'; g.fillRect(0, 18, 86, 270);
          g.fillStyle = '#252f40';
          for (let r = 0; r < 9; r++) g.fillRect(14, 34 + r * 20, 46 + (r % 3) * 10, 6);
          const cols = ['#7eb8f7', '#a8b5c8', '#d9a86c', '#74c7a4', '#9aa6b8'];
          for (let ln = 0; ln < 18; ln++) {
            const indent = (ln % 4) * 16;
            g.fillStyle = cols[ln % cols.length];
            g.fillRect(104 + indent, 32 + ln * 13, 52 + ((ln * 37) % 110), 5);
            if (ln % 2 === 0) {
              g.fillStyle = '#475569';
              g.fillRect(260 + (ln % 3) * 18, 32 + ln * 13, 45 + ((ln * 23) % 80), 5);
            }
          }
          // Subtle bottom terminal panel
          g.fillStyle = '#0c1017'; g.fillRect(86, 212, 426, 76);
          g.fillStyle = '#6ec4a8'; g.fillRect(102, 228, 120, 5);
          g.fillStyle = '#5c6b80'; g.fillRect(102, 244, 240, 4);
          g.fillRect(102, 258, 180, 4);
        } else if (variant === 'center') {
          // Center monitor: refined dark CAD / architectural telemetry + subtle warm-gold horizon accent
          const rad = g.createRadialGradient(256, 152, 18, 256, 152, 190);
          rad.addColorStop(0, 'rgba(116,162,214,0.22)');
          rad.addColorStop(1, 'rgba(15,19,26,0)');
          g.fillStyle = rad; g.fillRect(0, 18, 512, 270);
          g.strokeStyle = 'rgba(130,158,196,0.16)'; g.lineWidth = 1;
          for (let gx = 32; gx < 512; gx += 32) { g.beginPath(); g.moveTo(gx, 24); g.lineTo(gx, 280); g.stroke(); }
          for (let gy = 36; gy < 288; gy += 32) { g.beginPath(); g.moveTo(12, gy); g.lineTo(500, gy); g.stroke(); }
          // Clean UI cards + metric waveform
          g.fillStyle = 'rgba(26,34,48,0.85)';
          g.fillRect(24, 34, 290, 152); g.fillRect(328, 34, 160, 152); g.fillRect(24, 198, 464, 72);
          g.strokeStyle = '#7bb8f5'; g.lineWidth = 2.2;
          g.beginPath(); g.moveTo(42, 148);
          for (let px = 0; px <= 248; px += 16) g.lineTo(42 + px, 132 - Math.sin(px * 0.038) * 34 - Math.cos(px * 0.08) * 12);
          g.stroke();
          g.strokeStyle = '#d8aa6e'; g.lineWidth = 1.8;
          g.beginPath(); g.moveTo(42, 160);
          for (let px = 0; px <= 248; px += 16) g.lineTo(42 + px, 156 - Math.sin(px * 0.025 + 1.1) * 18);
          g.stroke();
          g.fillStyle = '#9bb3cc'; g.fillRect(344, 52, 92, 8);
          g.fillStyle = '#d8aa6e'; g.fillRect(344, 74, 122, 6);
          g.fillStyle = '#4e637d'; g.fillRect(344, 92, 108, 6); g.fillRect(344, 110, 86, 6);
        } else {
          // Right monitor: clean dashboard / comms / schedule tiles
          g.fillStyle = '#151c27'; g.fillRect(18, 32, 224, 110); g.fillRect(256, 32, 238, 110);
          g.fillRect(18, 156, 476, 114);
          g.fillStyle = '#d4a367'; g.fillRect(34, 48, 88, 7);
          g.fillStyle = '#6ea8dc'; g.fillRect(272, 48, 110, 7);
          g.fillStyle = '#3f4f66';
          for (let k = 0; k < 4; k++) { g.fillRect(34, 70 + k * 15, 160 - k * 18, 5); g.fillRect(272, 70 + k * 15, 175 - k * 12, 5); }
          for (let b = 0; b < 8; b++) {
            g.fillStyle = b % 3 === 0 ? '#7ab5e8' : '#3a4a61';
            const bh = 24 + ((b * 29) % 54);
            g.fillRect(42 + b * 54, 252 - bh, 28, bh);
          }
        }
        const tex = texture(c, false, true);
        return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.14, metalness: 0.08, envMapIntensity: 1.2 });
      };

      const makeTvMat = () => {
        const [c, g] = sheet(640, 360);
        const sky = g.createLinearGradient(0, 0, 0, 360);
        sky.addColorStop(0.0, '#0a0f1a');
        sky.addColorStop(0.45, '#152033');
        sky.addColorStop(0.72, '#2d2838');
        sky.addColorStop(0.86, '#5c4034');
        sky.addColorStop(1.0, '#12141a');
        g.fillStyle = sky; g.fillRect(0, 0, 640, 360);
        // Soft cinematic horizon glow (tasteful PS5 / 4K OLED home ambience)
        const sun = g.createRadialGradient(355, 228, 8, 355, 228, 150);
        sun.addColorStop(0, 'rgba(255,204,142,0.52)');
        sun.addColorStop(0.5, 'rgba(130,178,240,0.16)');
        sun.addColorStop(1, 'rgba(10,15,26,0)');
        g.fillStyle = sun; g.fillRect(0, 0, 640, 360);
        // Layered dark mountain silhouettes
        g.fillStyle = '#141924';
        g.beginPath(); g.moveTo(0, 275); g.lineTo(130, 215); g.lineTo(270, 255); g.lineTo(435, 198); g.lineTo(640, 248); g.lineTo(640, 360); g.lineTo(0, 360); g.closePath(); g.fill();
        g.fillStyle = '#0c0f16';
        g.beginPath(); g.moveTo(0, 305); g.lineTo(190, 268); g.lineTo(380, 294); g.lineTo(540, 256); g.lineTo(640, 285); g.lineTo(640, 360); g.lineTo(0, 360); g.closePath(); g.fill();
        // Minimal console home tiles along top-left
        for (let i = 0; i < 5; i++) {
          g.fillStyle = i === 0 ? 'rgba(240,244,250,0.85)' : 'rgba(180,195,215,0.28)';
          g.fillRect(42 + i * 52, 42, 40, 40);
        }
        const tex = texture(c, false, true);
        return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.38, roughness: 0.08, metalness: 0.14, envMapIntensity: 1.65 });
      };

      // 1) Panel Acústico de Nogal Varillado Piso-Techo en Pared Norte (detrás del escritorio · x 13.78..16.36)
      const slatWallG = new THREE.Group();
      tagInfo(slatWallG, {
        name: 'Panel Acústico Nogal Varillado Piso-Techo (Oficina Walter)', cat: 'Diseño · Oficina Walter',
        w: 2.58, h: H, d: 0.03, y0: 0, y1: H,
        notes: [
          'Revestimiento acústico en fieltro negro + listones verticales de nogal oscuro (2,58 × 2,60 m)',
          'Mejora absorción acústica en videollamadas y gaming, con continuidad estética respecto al Dormitorio Principal y Baño Principal',
          'Incluye doble tira LED cálida 3000K oculta: garganta superior en techo + luz rasante detrás del escritorio (6 W totales)'
        ]
      });
      block(slatWallG, wFeltMat, [13.78, 15.730, 2.58, 0.010, 0, H - 0.005], 0.8);
      for (let lx = 13.794; lx <= 16.338; lx += 0.042) {
        block(slatWallG, wWalnutMat, [lx, 15.740, 0.022, 0.018, 0, H - 0.005], 0.6);
      }
      realView.add(slatWallG);
      // Warm indirect ceiling cove + up-washing behind-desk LED strips on North slat wall (3 W + 3 W = 6 W)
      cutLed(13.80, 15.748, 16.34, 15.748, H - 0.018, 0, 1, 0.56, 'oficina2', 1.2, false);
      cutLed(13.82, 15.748, 16.32, 15.748, 0.768, 0, 1, 0.46, 'oficina2', 1.2, true);

      // 2) Escritorio Ejecutivo Tech en Nogal + Acero Negro Mate (2,55 × 0,78 × 0,755 m · x 13.80..16.35, z 15.76..16.54)
      // Pedestales laterales elevados ventilados para las 2 torres PC · Vano central despejado de 1,69 m para piernas
      const deskG = new THREE.Group();
      tagInfo(deskG, {
        name: 'Escritorio Ejecutivo Tech en Nogal y Acero (2,55 × 0,78 m)', cat: 'Mobiliario · Oficina Walter',
        w: 2.55, h: 0.755, d: 0.78, y0: 0, y1: 0.755,
        notes: [
          'Tapa en nogal macizo/enchapado oscuro de 4 cm (2,55 × 0,78 m · altura ergonómica +0,755 m)',
          'Estructura metálica en caño rectangular acero negro mate + bandeja ocultacables trasera integrada',
          'Dos pedestales laterales elevados ventilados (+10,5 cm del piso) para alojar las 2 torres PC sin polvo ni pérdida de espacio',
          'Vano central libre de 1,69 m de ancho × 71,5 cm de alto para máxima comodidad y giro 180° hacia la TV 65"',
          'Incluye desk pad fieltro grafito, teclado mecánico 75%, mouse inalámbrico, parlantes de estudio y soporte de auriculares'
        ]
      });
      // Main walnut slab + subtle matte-black rear grommet rail + under-desk steel cable tray
      block(deskG, wWalnutMat, [13.80, 15.76, 2.55, 0.78, 0.715, 0.755], 1.0);
      block(deskG, wBlackMat, [14.72, 15.79, 0.71, 0.05, 0.752, 0.758], 0.4);
      block(deskG, wBlackMat, [14.28, 15.80, 1.59, 0.13, 0.625, 0.715], 0.5);
      block(deskG, wBlackMat, [13.86, 15.84, 2.43, 0.04, 0.675, 0.715], 0.5);
      // Left & right structural matte-black steel rectangular frames
      for (const fx of [13.82, 16.29]) {
        block(deskG, wBlackMat, [fx, 15.80, 0.04, 0.04, 0.00, 0.715], 0.4);
        block(deskG, wBlackMat, [fx, 16.46, 0.04, 0.04, 0.00, 0.715], 0.4);
        block(deskG, wBlackMat, [fx, 15.80, 0.04, 0.70, 0.00, 0.035], 0.4);
        block(deskG, wBlackMat, [fx, 15.80, 0.04, 0.70, 0.680, 0.715], 0.4);
      }
      // Elevated ventilated side PC pedestals (left x 13.87..14.23, right x 15.92..16.28, y 0.085..0.105 -> 1,69 m central legroom)
      for (const px0 of [13.87, 15.92]) {
        block(deskG, wDarkMetalMat, [px0, 15.86, 0.36, 0.58, 0.085, 0.105], 0.5);
        for (const [rx, rz] of [[px0 + 0.02, 15.89], [px0 + 0.31, 15.89], [px0 + 0.02, 16.39], [px0 + 0.31, 16.39]]) {
          block(deskG, wBlackMat, [rx, rz, 0.03, 0.03, 0.00, 0.085], 0.3);
        }
      }
      // Desk pad, 75% mechanical keyboard, ergonomic wireless mouse
      block(deskG, wFeltMat, [14.595, 16.09, 0.96, 0.42, 0.755, 0.760], 0.6);
      block(deskG, wBlackMat, [14.84, 16.26, 0.33, 0.13, 0.760, 0.774], 0.3);
      block(deskG, wDarkMetalMat, [14.855, 16.272, 0.30, 0.106, 0.774, 0.782], 0.3);
      const mouseM = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.032, 16), wBlackMat), deskG);
      mouseM.scale.set(0.95, 1, 1.55); mouseM.position.set(15.32, 0.776, 16.32);
      // Pair of compact studio monitor speakers flanking the 3-monitor span (angled 16° toward user)
      for (const [sx, sAng] of [[14.07, 0.28], [16.08, -0.28]]) {
        const spG = new THREE.Group();
        spG.position.set(sx, 0.755, 15.94); spG.rotation.y = sAng;
        const spBody = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.235, 0.185), wBlackMat), spG);
        spBody.position.y = 0.118;
        for (const sideX of [-0.074, 0.074]) {
          const cheek = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.228, 0.178), wWalnutMat), spG);
          cheek.position.set(sideX, 0.118, 0);
        }
        const woofer = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.034, 0.014, 20).rotateX(Math.PI / 2), brassMat), spG);
        woofer.position.set(0, 0.088, 0.092);
        const dustCap = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.016, 14).rotateX(Math.PI / 2), wBlackMat), spG);
        dustCap.position.set(0, 0.088, 0.095);
        const tweeter = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 16).rotateX(Math.PI / 2), wDarkMetalMat), spG);
        tweeter.position.set(0, 0.182, 0.092);
        deskG.add(spG);
      }
      // Minimalist headphone stand + over-ear studio headphones (left) & notebook + ceramic espresso mug (right)
      const hpBase = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.010, 18), wBlackMat), deskG);
      hpBase.position.set(13.94, 0.760, 16.28);
      const hpStem = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 12), wDarkMetalMat), deskG);
      hpStem.position.set(13.94, 0.885, 16.28);
      const hpArc = addCast(new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 10, 22, Math.PI), wLeatherMat), deskG);
      hpArc.position.set(13.94, 0.945, 16.28);
      for (const hdx of [-0.065, 0.065]) {
        const cup = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 16).rotateZ(Math.PI / 2), wBlackMat), deskG);
        cup.position.set(13.94 + hdx, 0.91, 16.28);
      }
      block(deskG, wLeatherMat, [16.01, 16.22, 0.16, 0.22, 0.755, 0.769], 0.3);
      const mug = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.030, 0.085, 18), wBlackMat), deskG);
      mug.position.set(16.24, 0.798, 16.32);
      realView.add(deskG);

      // 3) Dos Torres PC ATX Mid-Tower (Workstation #1 Izquierda + Gaming/Server #2 Derecha · vidrio templado ahumado hacia el centro)
      const buildPcTower = (tx0, label, roleNote, glassOnRight, accentMat) => {
        const pcG = new THREE.Group();
        const pcW = 0.23, pcH = 0.48, pcD = 0.47, ty0 = 0.105, tz0 = 15.92;
        tagInfo(pcG, {
          name: label, cat: 'Equipamiento Tech · Oficina Walter',
          w: pcW, h: pcH, d: pcD, y0: ty0, y1: ty0 + pcH,
          notes: [
            roleNote,
            'Gabinete ATX Mid-Tower aluminio anodizado negro mate (23 × 48 × 47 cm) con frente mesh perforado 3×120 mm',
            'Panel lateral en vidrio templado ahumado hacia el interior + iluminación interna sutil cálida/blanca (sin RGB estridente)',
            'Elevada a +10,5 cm sobre pedestal ventilado con 13 cm de despeje superior bajo tapa de escritorio'
          ]
        });
        // Solid outer shell panels (top, bottom, back, solid outer side, recessed interior chassis)
        block(pcG, wBlackMat, [tx0, tz0, pcW, pcD, ty0, ty0 + 0.024], 0.4);                         // base
        block(pcG, wBlackMat, [tx0, tz0, pcW, pcD, ty0 + pcH - 0.022, ty0 + pcH], 0.4);             // top with mesh filter
        block(pcG, wDarkMetalMat, [tx0 + 0.03, tz0 + 0.04, pcW - 0.06, pcD - 0.09, ty0 + pcH - 0.002, ty0 + pcH + 0.004], 0.4);
        block(pcG, wBlackMat, [tx0, tz0, pcW, 0.022, ty0, ty0 + pcH], 0.4);                         // rear I/O panel
        const solidX = glassOnRight ? tx0 : tx0 + pcW - 0.022;
        block(pcG, wBlackMat, [solidX, tz0, 0.022, pcD, ty0, ty0 + pcH], 0.4);                      // outer solid side
        // Front perforated mesh fascia + 3 subtle 120mm intake fan rings
        block(pcG, wDarkMetalMat, [tx0 + 0.012, tz0 + pcD - 0.018, pcW - 0.024, 0.018, ty0 + 0.024, ty0 + pcH - 0.024], 0.4);
        for (const fy of [ty0 + 0.115, ty0 + 0.245, ty0 + 0.375]) {
          const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.0045, 8, 22), accentMat);
          fRing.position.set(tx0 + pcW / 2, fy, tz0 + pcD - 0.002); pcG.add(fRing);
        }
        // Subtle stylized interior hardware visible behind smoked glass (PSU shroud, horizontal GPU, CPU cooler block, subtle LED strip)
        block(pcG, wDarkMetalMat, [tx0 + 0.022, tz0 + 0.025, pcW - 0.044, pcD - 0.055, ty0 + 0.024, ty0 + 0.125], 0.4); // PSU shroud
        block(pcG, wBlackMat, [tx0 + 0.032, tz0 + 0.06, pcW - 0.064, 0.29, ty0 + 0.20, ty0 + 0.245], 0.4);              // GPU card
        block(pcG, wDarkMetalMat, [tx0 + 0.032, tz0 + 0.10, pcW - 0.09, 0.11, ty0 + 0.30, ty0 + 0.39], 0.4);            // CPU cooler
        const iLed = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.34, 0.008), accentMat);
        iLed.position.set(glassOnRight ? tx0 + pcW - 0.028 : tx0 + 0.028, ty0 + 0.28, tz0 + pcD - 0.05); pcG.add(iLed);
        // Smoked tempered glass inward-facing side panel + slender perimeter bezel
        const glassX = glassOnRight ? tx0 + pcW - 0.006 : tx0 + 0.006;
        const gPane = new THREE.Mesh(new THREE.BoxGeometry(0.008, pcH - 0.044, pcD - 0.044), wSmokedGlassMat);
        gPane.position.set(glassX, ty0 + pcH / 2, tz0 + pcD / 2); gPane.renderOrder = 3; pcG.add(gPane);
        realView.add(pcG);
      };
      buildPcTower(13.935, 'Torre PC #1 — Workstation Principal (ATX)', 'Estación de trabajo principal dedicada (desarrollo / arquitectura / render)', true, wPcGlowMat);
      buildPcTower(15.985, 'Torre PC #2 — Gaming / Server Rig (ATX)', 'Segunda torre dedicada (gaming / servidor local / multitarea)', false, wPcAmberMat);

      // 4) Sistema Triple Monitor 24" (3 × 24" 16:9 · 54 × 31 cm c/u) en Brazo Articulado Flotante Negro Mate
      const monG = new THREE.Group();
      tagInfo(monG, {
        name: 'Sistema Triple Monitor 24" en Brazo Articulado Flotante', cat: 'Equipamiento Tech · Oficina Walter',
        w: 1.58, h: 0.48, d: 0.36, y0: 0.755, y1: 1.235,
        notes: [
          'Tres monitores idénticos de 24" (16:9 · 54 × 31 cm c/u, bisel ultradelgado) en configuración envolvente ergonómica',
          'Monitor central plano + laterales inclinados 18° hacia adentro (ancho total 1,58 m · centro de pantalla a +1,065 m)',
          'Soporte brazo triple articulado negro mate fijado al borde trasero del escritorio (escritorio 100 % despejado debajo)'
        ]
      });
      // Central heavy-duty desk clamp + vertical riser column + articulated rear arm struts
      block(monG, wBlackMat, [15.025, 15.775, 0.10, 0.075, 0.745, 0.780], 0.3);
      const mPost = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.38, 16), wBlackMat), monG);
      mPost.position.set(15.075, 0.96, 15.815);
      // Articulated lateral arms behind monitors
      for (const sgn of [-1, 1]) {
        const arm1 = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.024, 0.026), wBlackMat), monG);
        arm1.position.set(15.075 + sgn * 0.16, 1.065, 15.86); arm1.rotation.y = -sgn * 0.22;
        const arm2 = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.024), wBlackMat), monG);
        arm2.position.set(15.075 + sgn * 0.40, 1.065, 15.945); arm2.rotation.y = -sgn * 0.44;
      }
      const cVesa = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.14), wBlackMat), monG);
      cVesa.position.set(15.075, 1.065, 15.89);

      const monSpecs = [
        { cx: 14.543, cz: 16.065, ry:  0.314, mat: makeMonitorMat('code')   }, // Left 24" (+18° inward)
        { cx: 15.075, cz: 15.980, ry:  0.000, mat: makeMonitorMat('center') }, // Center 24" (flat)
        { cx: 15.607, cz: 16.065, ry: -0.314, mat: makeMonitorMat('right')  }, // Right 24" (-18° inward)
      ];
      for (const ms of monSpecs) {
        const mSub = new THREE.Group();
        mSub.position.set(ms.cx, 1.065, ms.cz); mSub.rotation.y = ms.ry;
        const chassis = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.540, 0.310, 0.020), wBlackMat), mSub);
        chassis.position.z = -0.004;
        const vesaBack = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.018), wDarkMetalMat), mSub);
        vesaBack.position.z = -0.018;
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.526, 0.296), ms.mat);
        screen.position.z = 0.007; mSub.add(screen);
        monG.add(mSub);
      }
      realView.add(monG);

      // 5) Silla Ergonómica Ejecutiva / Gaming High-Back Giratoria 360° (x 15.075, z 16.92 · gira 180° hacia la TV 65")
      const chG = new THREE.Group();
      const chX = 15.075, chZ = 16.92;
      tagInfo(chG, {
        name: 'Silla Ergonómica High-Back Giratoria 360°', cat: 'Mobiliario · Oficina Walter',
        w: 0.66, h: 1.28, d: 0.64, y0: 0, y1: 1.28,
        notes: [
          'Silla ejecutiva ergonómica respaldo alto en malla técnica grafito respirable + apoyo lumbar y cabezal regulable',
          'Base estrella 5 radios aluminio negro mate con ruedas silenciosas para porcelanato y apoyabrazos 4D',
          'Ubicada en eje central: con un giro de 180° enfrenta la TV 65" OLED y PS5 a ~1,85–2,05 m de distancia óptima 4K'
        ]
      });
      chG.position.set(chX, 0, chZ);
      // 5-star base & casters
      for (let i = 0; i < 5; i++) {
        const a = i * (Math.PI * 2 / 5) + 0.3;
        const leg = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.30), wBlackMat), chG);
        leg.position.set(Math.sin(a) * 0.15, 0.068, Math.cos(a) * 0.15); leg.rotation.y = a;
        const wheel = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 12).rotateZ(Math.PI / 2), wDarkMetalMat), chG);
        wheel.position.set(Math.sin(a) * 0.285, 0.026, Math.cos(a) * 0.285); wheel.rotation.y = a;
      }
      const piston = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.36, 16), wBlackMat), chG);
      piston.position.y = 0.255;
      const mech = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.045, 0.24), wBlackMat), chG);
      mech.position.y = 0.445;
      // Contoured seat cushion (facing -z toward desk)
      const seat = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.068, 0.48), wLeatherMat), chG);
      seat.position.set(0, 0.495, -0.02);
      // Ergonomic S-curve high backrest + lumbar frame + headrest (at +z behind user)
      const backFrame = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.62, 0.042), wBlackMat), chG);
      backFrame.position.set(0, 0.825, 0.225); backFrame.rotation.x = 0.08;
      const backMesh = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.026), wMeshChairMat), chG);
      backMesh.position.set(0, 0.825, 0.208); backMesh.rotation.x = 0.08;
      const lumbar = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.095, 0.036), wDarkMetalMat), chG);
      lumbar.position.set(0, 0.67, 0.22);
      const hrStem = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.022), wBlackMat), chG);
      hrStem.position.set(0, 1.15, 0.25);
      const headrest = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.135, 0.045), wLeatherMat), chG);
      headrest.position.set(0, 1.225, 0.235); headrest.rotation.x = -0.14;
      // Pair of 4D matte-black T-armrests
      for (const sx of [-0.285, 0.285]) {
        const post = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.19, 0.038), wBlackMat), chG);
        post.position.set(sx, 0.565, 0.02);
        const pad = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.026, 0.24), wLeatherMat), chG);
        pad.position.set(sx, 0.665, -0.01);
      }
      realView.add(chG);

      // 6) ZONA TV 65" 4K OLED + CONSOLA FLOTANTE NOGAL + PLAYSTATION 5 + SOUNDBAR (Pared Sur z = 18.793 · estrictamente Este de P3: x >= 14.58)
      // 6A) Consola / Rack Flotante en Nogal Varillado (1,84 × 0,34 × 0,20 m · x 14.58..16.42, y 0.34..0.54)
      const rackG = new THREE.Group();
      tagInfo(rackG, {
        name: 'Rack Flotante Nogal Varillado + LED Indirecto (1,84 m)', cat: 'Mobiliario · Oficina Walter',
        w: 1.84, h: 0.20, d: 0.34, y0: 0.34, y1: 0.54,
        notes: [
          'Mueble suspendido de 1,84 × 0,34 m en nogal oscuro con frente varillado y nicho central AV en vidrio ahumado ventilado',
          'Despeje de 13 cm respecto al batiente abierto de puerta P3 (x = 14,45 m) y 6,5 cm respecto al cortinado V4',
          'Tira LED cálida inferior indirecta (3 W) sincronizada con la iluminación de Oficina Walter'
        ]
      });
      block(rackG, wWalnutMat, [14.58, 18.458, 1.84, 0.330, 0.34, 0.54], 0.9);
      block(rackG, wBlackMat, [14.58, 18.450, 1.84, 0.014, 0.526, 0.54], 0.4); // top reveal
      // Ribbed vertical walnut slats flanking the central smoked-glass AV compartment
      for (const [rx0, rx1] of [[14.598, 15.165], [15.835, 16.402]]) {
        for (let slx = rx0; slx <= rx1; slx += 0.038) {
          block(rackG, wWalnutMat, [slx, 18.444, 0.020, 0.014, 0.348, 0.524], 0.5);
        }
      }
      // Central smoked-glass AV bay door
      block(rackG, wBlackMat, [15.18, 18.452, 0.64, 0.010, 0.348, 0.524], 0.4);
      const avGlass = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.156, 0.008), wSmokedGlassMat);
      avGlass.position.set(15.50, 0.436, 18.446); avGlass.renderOrder = 3; rackG.add(avGlass);
      // Under-console warm indirect LED strip + floor glow (3 W)
      Z.watts += 3;
      const rLed = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.012, 0.016), Z.lensMat);
      rLed.position.set(15.50, 0.334, 18.58); rackG.add(rLed);
      const rPool = new THREE.Mesh(poolGeo, Z.poolMat);
      rPool.position.set(15.50, 0.014, 18.54); rPool.scale.set(1.90, 1, 0.56);
      Z.group.add(noPick(rPool));
      realView.add(rackG);

      // 6B) TV 65" 4K OLED/QLED Wall-Mounted (1,45 × 0,83 × 0,042 m · centrada en x 15.50, y 0.905..1.735)
      const tvG = new THREE.Group();
      tagInfo(tvG, {
        name: 'Smart TV 65" 4K OLED/QLED con Bias LED Trasero', cat: 'Entretenimiento · Oficina Walter',
        w: 1.45, h: 0.83, d: 0.045, y0: 0.905, y1: 1.735,
        notes: [
          'Pantalla 65 pulgadas 4K 120 Hz HDMI 2.1 (1,45 × 0,83 m · marco ultradelgado aluminio negro mate)',
          'Montaje mural plano en pared Sur (centro a +1,32 m · distancia de visionado óptima 1,85–2,05 m desde silla o puff)',
          'Retroiluminación perimetral Bias LED cálida (3 W) para reducir fatiga visual en sesiones nocturnas de cine y PS5'
        ]
      });
      Z.watts += 3;
      block(tvG, wBlackMat, [14.775, 18.750, 1.45, 0.036, 0.905, 1.735], 0.6);
      const tvScr = new THREE.Mesh(new THREE.PlaneGeometry(1.426, 0.806), makeTvMat());
      tvScr.position.set(15.50, 1.32, 18.748); tvScr.rotation.y = Math.PI; tvG.add(tvScr);
      const tvBiasRim = new THREE.Mesh(new THREE.BoxGeometry(1.47, 0.85, 0.012), Z.lensMat);
      tvBiasRim.position.set(15.50, 1.32, 18.784); tvG.add(tvBiasRim);
      realView.add(tvG);
      const tvHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.12), Z.poolMat);
      tvHalo.position.set(15.50, 1.32, 18.786); tvHalo.rotation.y = Math.PI;
      Z.group.add(noPick(tvHalo));

      // 6C) PlayStation 5 (PS5) Vertical + Base de Carga DualSense con 2 Controles + Soundbar Dolby Atmos
      const ps5G = new THREE.Group();
      tagInfo(ps5G, {
        name: 'PlayStation 5 (PS5) + 2 Controles DualSense + Soundbar', cat: 'Entretenimiento · Oficina Walter',
        w: 1.70, h: 0.39, d: 0.26, y0: 0.54, y1: 0.93,
        notes: [
          'Consola PlayStation 5 vertical (10,4 × 39 × 26 cm) a izquierda del rack (sin superposición con la TV 65")',
          'Base de carga DualSense con 2 controles inalámbricos a derecha del rack para partidas individuales o co-op',
          'Soundbar Dolby Atmos negra mate de 96 cm centrada bajo la TV 65"'
        ]
      });
      // PS5 vertical silhouette at x = 14.685, z = 18.59 (cleanly West of TV left edge x = 14.775!)
      const ps5Unit = new THREE.Group();
      ps5Unit.position.set(14.685, 0.54, 18.59); ps5Unit.rotation.y = 0.18;
      const psBase = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.076, 0.012, 22), wBlackMat), ps5Unit);
      psBase.position.y = 0.006;
      const psCore = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.365, 0.22), wPs5CoreMat), ps5Unit);
      psCore.position.y = 0.194;
      for (const sgn of [-1, 1]) {
        const wing = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.382, 0.248), wPs5WhiteMat), ps5Unit);
        wing.position.set(sgn * 0.040, 0.201, -0.004);
        wing.rotation.z = -sgn * 0.045; // iconic subtle outward flare at top
        const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.28, 0.005), wPs5BlueLed);
        ledBar.position.set(sgn * 0.032, 0.23, -0.112); ps5Unit.add(ledBar);
      }
      ps5G.add(ps5Unit);
      // Slim Matte-Black Soundbar centered beneath 65" TV (x 15.02..15.98, y 0.54..0.602)
      block(ps5G, wBlackMat, [15.02, 18.54, 0.96, 0.095, 0.54, 0.602], 0.4);
      block(ps5G, wDarkMetalMat, [15.04, 18.536, 0.92, 0.006, 0.550, 0.594], 0.3);
      const sbLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.005, 0.004), wPcGlowMat);
      sbLed.position.set(15.50, 0.572, 18.534); ps5G.add(sbLed);
      // DualSense Charging Dock + 2 Controllers on right side of console (x = 16.18, z = 18.57)
      block(ps5G, wBlackMat, [16.06, 18.51, 0.24, 0.12, 0.54, 0.562], 0.3);
      for (const cxOff of [-0.058, 0.058]) {
        const ctrlG = new THREE.Group();
        ctrlG.position.set(16.18 + cxOff, 0.595, 18.57); ctrlG.rotation.x = -0.35;
        addCast(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.028, 0.056), wPs5WhiteMat), ctrlG);
        addCast(new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.030, 0.034), wBlackMat), ctrlG);
        for (const gx of [-0.042, 0.042]) {
          const grip = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.068, 12), wPs5WhiteMat), ctrlG);
          grip.position.set(gx, -0.016, 0.022); grip.rotation.x = 0.55; grip.rotation.z = gx < 0 ? 0.18 : -0.18;
        }
        ps5G.add(ctrlG);
      }
      realView.add(ps5G);

      // 7) Estantería Flotante Iluminada + Puff Lounge Compacto (Pared Oeste x 13.561 · al Norte de puerta P3)
      const shelfG = new THREE.Group();
      tagInfo(shelfG, {
        name: 'Estantería Flotante Nogal y Acero con LED (Pared Oeste)', cat: 'Mobiliario · Oficina Walter',
        w: 1.16, h: 0.90, d: 0.22, y0: 1.20, y1: 2.10,
        notes: [
          'Tres estantes flotantes de nogal (1,16 × 0,22 m) con parantes metálicos finos negros mate en pared Oeste',
          'Ubicados entre z = 16,58 y 17,74 m: libres del escritorio Norte y de la puerta P3 al Sur',
          'Tiras LED cálidas inferiores embutidas (4 W totales) para libros, coleccionables y planta interior'
        ]
      });
      Z.watts += 4;
      for (const uz of [16.64, 17.68]) {
        block(shelfG, wBlackMat, [13.568, uz, 0.020, 0.020, 1.22, 2.08], 0.3);
      }
      for (const sy of [1.24, 1.62, 2.00]) {
        block(shelfG, wWalnutMat, [13.568, 16.58, 0.215, 1.16, sy, sy + 0.032], 0.7);
        const sLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 1.08), Z.lensMat);
        sLed.position.set(13.66, sy - 0.004, 17.16); shelfG.add(sLed);
      }
      // Curated books, small dark planter with foliage & minimalist collectibles on shelves
      const bookMats = [0x2a313c, 0x7a6a58, 0x3a3e44, 0x9b8e7e, 0x1d232b].map(col => new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }));
      for (let bi = 0; bi < 6; bi++) {
        const bh = 0.20 + (bi % 3) * 0.028;
        block(shelfG, bookMats[bi % bookMats.length],
          [13.60, 16.70 + bi * 0.032, 0.15, 0.026, 1.272, 1.272 + bh], 0.4);
      }
      for (let bi = 0; bi < 4; bi++) {
        block(shelfG, bookMats[(bi + 2) % bookMats.length],
          [13.60, 17.34 + bi * 0.030, 0.14, 0.024, 1.652, 1.652 + 0.19 + (bi % 2) * 0.03], 0.4);
      }
      // Small ceramic planter + foliage on top shelf (z = 16.84, y = 2.032)
      const pot = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.044, 0.095, 16), wBlackMat), shelfG);
      pot.position.set(13.67, 2.08, 16.84);
      for (const [dx, dy, dz, r] of [[0, 0.06, 0, 0.055], [0.03, 0.04, 0.03, 0.044], [-0.02, 0.05, -0.03, 0.048], [0.04, -0.02, 0.02, 0.036]]) {
        const lf = addCast(new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), wPlantMat), shelfG);
        lf.position.set(13.67 + dx, 2.13 + dy, 16.84 + dz);
      }
      // Minimalist matte-brass sculptural cube & dark frames
      const cube = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), brassMat), shelfG);
      cube.position.set(13.67, 1.692, 16.92); cube.rotation.y = 0.35;
      realView.add(shelfG);

      // Compact Round Bouclé Designer Pouf / Ottoman tucked under West shelves (x 13.68..14.20, z 16.94..17.46 · 39 cm clear of P3!)
      const poufG = new THREE.Group();
      tagInfo(poufG, {
        name: 'Puff Lounge Redondo Bouclé (Ø 52 cm)', cat: 'Mobiliario · Oficina Walter',
        w: 0.52, h: 0.42, d: 0.52, y0: 0, y1: 0.42,
        notes: [
          'Puff cilíndrico tapizado en bouclé gris piedra con zócalo metálico negro mate retraído (Ø 52 × 42 cm)',
          'Funciona como apoyapiés ergonómico al girar hacia la TV 65" o asiento compacto para 2do jugador en PS5',
          'Ubicado junto a pared Oeste dejando 39 cm de despeje total respecto al giro de puerta P3 y 53 cm hasta la silla'
        ]
      });
      const pBase = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.045, 28), wBlackMat), poufG);
      pBase.position.set(13.94, 0.0225, 17.20);
      const pBody = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.255, 0.34, 28), wPoufMat), poufG);
      pBody.position.set(13.94, 0.215, 17.20);
      const pTop = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.042, 28), wPoufMat), poufG);
      pTop.position.set(13.94, 0.405, 17.20);
      realView.add(poufG);

      // 8) Textiles: Alfombra Tejida Bajo Perfil + Cortinado Doble Piso-Techo en Ventana Este V4
      const rugG = new THREE.Group();
      tagInfo(rugG, {
        name: 'Alfombra Tejida Bajo Perfil Gris Grafito (1,80 × 1,70 m)', cat: 'Textiles · Oficina Walter',
        w: 1.80, h: 0.010, d: 1.70, y0: 0.002, y1: 0.011,
        notes: [
          'Alfombra tejida de bajo perfil apta para ruedas de silla ergonómica (1,80 × 1,70 m)',
          'Ancla el eje central entre el escritorio y la TV 65" sin interferir con el barrido de puerta P3 (x ≥ 14,52 m)'
        ]
      });
      block(rugG, wRugMat, [14.52, 16.58, 1.80, 1.70, 0.002, 0.011], 0.9);
      realView.add(rugG);

      const oCurtG = new THREE.Group();
      tagInfo(oCurtG, {
        name: 'Cortinado Doble Blackout + Gasa Piso-Techo (Ventana V4)', cat: 'Textiles · Oficina Walter',
        w: 2.66, h: H - 0.02, d: 0.11, y0: 0.02, y1: H,
        notes: [
          'Riel embutido negro mate de 2,66 m sobre ventana Este V4 (2,20 × 1,25 m)',
          'Blackout lino grafito para control total de reflejos en los 3 monitores y TV OLED 65" + gasa blanca traslúcida'
        ]
      });
      block(oCurtG, wBlackMat, [16.475, 16.02, 0.085, 2.66, H - 0.035, H - 0.005], 0.4);
      for (const [cz0, cz1] of [[16.05, 16.29], [18.40, 18.66]]) {
        for (let cz = cz0; cz <= cz1; cz += 0.064) {
          const fold = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, H - 0.06, 12), wCurtainMat), oCurtG);
          fold.position.set(16.525, (H - 0.04) / 2, cz);
        }
      }
      const oSheer = new THREE.Mesh(new THREE.PlaneGeometry(2.22, H - 0.07), wSheerMat);
      oSheer.position.set(16.565, (H - 0.04) / 2, 17.34); oSheer.rotation.y = -Math.PI / 2; oSheer.renderOrder = 3;
      oCurtG.add(oSheer);
      realView.add(oCurtG);

      // 9) Aire Acondicionado Split Inverter Grafito 3500 fg sobre Puerta P3 (Pared Oeste · 0,88 × 0,29 × 0,21 m · y 2,20..2,49 m)
      // 10 cm libre sobre marco P3 (2,10 m), 11 cm libre a cielorraso (2,60 m) y 12 cm libre respecto a estantería flotante (z = 17,74)
      buildSplitAC({
        name: 'Aire Acondicionado Split Inverter Grafito 3500 fg (Oficina Walter)', cat: 'Climatización · Oficina Walter',
        cx: 13.562, cz: 18.30, y0: 2.20, w: 0.88, h: 0.29, d: 0.21,
        wallFace: 'east', bodyMat: wAcBodyMat, ventMat: wAcVentMat, ledMat: wAcLedMat, tempText: '22°',
        notes: [
          'Unidad interior Split Inverter Frío/Calor 3500 fg acabado negro/grafito mate (88 × 29 × 21 cm) a juego con setup Tech & Gaming',
          'Montado sobre puerta P3 en pared Oeste (z = 17,86..18,74 m · y = +2,20..2,49 m · 100 % libre de estantería y cortinas V4)',
          'Dimensionado en 3500 fg para compensar 9,3 m² + carga térmica de 2 torres PC, 3 monitores 24" y PS5 (~800–1000 W)',
          'Impulsión Oeste→Este frente a zona TV sin aire frío directo sobre la nuca en el escritorio · Condensadora oculta en azotea'
        ]
      });

      // 10) Iluminación Arquitectónica (Colgante Lineal Up/Down UGR<19 + 2 Spots Trimless + Luz Principal · 50 W LED totales)
      const ox = 15.08, ozPend = 16.72, oy = 2.26, oLen = 1.30;
      Z.watts += 24;
      const pendG = new THREE.Group();
      tagInfo(pendG, {
        name: 'Colgante Lineal Up/Down UGR<19 (Oficina Walter)', cat: 'Iluminación · Oficina Walter',
        w: oLen, h: 0.065, d: 0.05, y0: oy - 0.032, y1: oy + 0.032,
        notes: [
          'Luminaria lineal arquitectónica directa + indirecta (70%/30%) en aluminio negro mate con detalles bronce',
          '24 W LED alta eficiencia (~2400 lm · óptica prismática anti-reflejo UGR < 19 para 3 monitores y TV OLED)',
          'Suspendida a +2,26 m alineada al eje del escritorio (sin obstruir visual hacia TV 65" ni flujo del Split AC)'
        ]
      });
      const pendBody = new THREE.Mesh(new THREE.BoxGeometry(oLen, 0.052, 0.048), fixMat); pendBody.position.set(ox, oy, ozPend); pendBody.castShadow = true; pendG.add(pendBody);
      const pendDn = new THREE.Mesh(new THREE.BoxGeometry(oLen - 0.04, 0.012, 0.038), Z.lensMat); pendDn.position.set(ox, oy - 0.028, ozPend); pendG.add(pendDn);
      const pendUp = new THREE.Mesh(new THREE.BoxGeometry(oLen - 0.08, 0.008, 0.032), Z.lensMat); pendUp.position.set(ox, oy + 0.028, ozPend); pendG.add(pendUp);
      for (const dx of [-0.46, 0.46]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, H - oy - 0.028, 6), wireMat);
        w.position.set(ox + dx, (H + oy + 0.028) / 2, ozPend); pendG.add(w);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 12), brassMat);
        cap.position.set(ox + dx, oy + 0.032, ozPend); pendG.add(cap);
      }
      realView.add(pendG);
      const oPl = new THREE.Mesh(poolGeo, Z.poolMat); oPl.position.set(ox, 0.02, ozPend); oPl.scale.set(2.3, 1, 1.8);
      Z.group.add(noPick(oPl));
      downlight(14.30, 17.55, H - 0.01, 'oficina2', false, 5, 1.35, 'Spot Trimless Estantería Oeste (Oficina Walter)');
      downlight(15.65, 18.05, H - 0.01, 'oficina2', false, 5, 1.35, 'Spot Trimless Zona TV/PS5 (Oficina Walter)');
      addZoneLight('oficina2', 15.08, 2.20, 17.15, 1.35, 6.0);
    }

