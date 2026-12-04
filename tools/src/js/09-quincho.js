    // ---- 3. Entrance Spot + Quincho & Cochera Downlights + Island Pendants + Grill Light ----
    downlight(12.80, 29.45, 2.62, 'fachada', true, 6, 2.0, 'Spot Acceso Principal P1');
    for (const [x, z] of [[14.6, 21.7], [16.5, 21.7], [14.6, 24.4], [16.5, 24.4]]) downlight(x, z, 2.55, 'quincho', true, 6, 2.1, 'Spot Embutido Quincho');
    for (const [x, z] of [[15.0, 27.6], [18.1, 27.6], [15.0, 30.6], [18.1, 30.6]]) downlight(x, z, 2.55, 'cochera', true, 7, 2.2, 'Spot Embutido Cochera');
    // Two modern matte-black & brushed-brass dome/cylinder pendants over the marble island (zone: quincho)
    if (D.fittings && D.fittings.island) {
      const [ix, iz, iw, id] = D.fittings.island;
      for (const [px, lbl] of [[ix + iw * 0.28, 'Colgante Isla Quincho (Oeste)'], [ix + iw * 0.72, 'Colgante Isla Quincho (Este)']]) {
        const pz = iz + id / 2, yHang = 1.88, yCeil = 2.56;
        ZONES.quincho.watts += 7;
        const g = new THREE.Group();
        tagInfo(g, {
          name: lbl, cat: 'Iluminación · Quincho', w: 0.22, h: 0.24, d: 0.22, y0: yHang - 0.12, y1: yHang + 0.12,
          notes: ['Campana cilíndrica moderna aluminio negro mate + interior bronce', '7 W LED E27 · ~665 lm · Altura base +1,76 m (86 cm sobre isla)', 'Apto galería semi-cubierta IP44']
        });
        const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 16), fixMat); rose.position.set(px, yCeil - 0.012, pz); g.add(rose);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, yCeil - yHang - 0.10, 8), wireMat); cord.position.set(px, (yCeil + yHang + 0.10) / 2, pz); g.add(cord);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.07, 16), brassMat); neck.position.set(px, yHang + 0.11, pz); g.add(neck);
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.18, 22, 1, true), fixMat); shade.material = fixMat.clone(); shade.material.side = THREE.DoubleSide; shade.position.set(px, yHang, pz); shade.castShadow = true; g.add(shade);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 22), fixMat); cap.position.set(px, yHang + 0.09, pz); g.add(cap);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), ZONES.quincho.lensMat); bulb.position.set(px, yHang - 0.04, pz); g.add(bulb);
        realView.add(g);
        const pl = new THREE.Mesh(poolGeo, ZONES.quincho.poolMat); pl.position.set(px, 0.912, pz); pl.scale.setScalar(1.15);
        const hl = new THREE.Sprite(ZONES.quincho.haloMat); hl.position.set(px, yHang - 0.06, pz); hl.scale.set(0.42, 0.42, 1);
        ZONES.quincho.group.add(noPick(pl), noPick(hl));
      }
      // Grill under-hood LED task light
      const [gx, gz, gw, gd] = D.fittings.grill;
      ZONES.quincho.watts += 10;
      const gBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.025, 0.04), fixMat);
      gBar.position.set(gx + gw / 2, 1.735, gz + gd * 0.5);
      const gLens = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.012, 0.028), ZONES.quincho.lensMat);
      gLens.position.set(gx + gw / 2, 1.720, gz + gd * 0.5);
      const gGrp = new THREE.Group(); gGrp.add(gBar, gLens);
      tagInfo(gGrp, { name: 'Luminaria LED Bajo Campana Asador', cat: 'Iluminación · Quincho', w: 1.45, h: 0.03, d: 0.04, y0: 1.71, y1: 1.75, notes: ['Perfil aluminio estanco alta temperatura IP65', '10 W LED · ~1000 lm CRI > 90 directo sobre parrilla'] });
      realView.add(gGrp);
      const gPool = new THREE.Mesh(poolGeo, ZONES.quincho.poolMat); gPool.position.set(gx + gw / 2, 1.02, gz + gd * 0.5); gPool.scale.set(1.8, 1, 0.72);
      ZONES.quincho.group.add(noPick(gPool));
    }

    // 3B. QUINCHO — COMEDOR 6 PERSONAS, FAJA MADERA, MURO SUR VARILLADO + BAJORRELIEVE EXTERIOR Y REPISA, CARRO BAR, MACETERO Y LEDs INTEGRADOS
    {
      const Z = ZONES.quincho;
      const qnWalnutMat  = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.50, 0.50), color: 0x6b4b32, roughness: 0.46, envMapIntensity: 0.88 });
      const qnLapachoMat = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), color: 0x5d3d26, roughness: 0.48, envMapIntensity: 0.85 });
      const qnBlackMat   = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.34, metalness: 0.78, envMapIntensity: 1.45 });
      const qnAlumMat    = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.38, metalness: 0.72, envMapIntensity: 1.35 });
      const qnCushMat    = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.92, envMapIntensity: 0.38 });
      const qnBackFeltMat= new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.92 });
      const qnStoneTrMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.55, envMapIntensity: 0.75 });
      const qnCandleMat  = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.72, emissive: 0xffb85c, emissiveIntensity: 0.18 });
      const qnPotMat     = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.76, envMapIntensity: 0.55 });
      const qnSteelMat   = new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.20, metalness: 0.92, envMapIntensity: 1.75 });
      const qnLeafMat    = new THREE.MeshStandardMaterial({ color: 0x3f6239, roughness: 0.68, side: THREE.DoubleSide, envMapIntensity: 0.55 });
      const qnLeafLtMat  = new THREE.MeshStandardMaterial({ color: 0x527547, roughness: 0.66, side: THREE.DoubleSide, envMapIntensity: 0.55 });
      const qnTrunkMat   = new THREE.MeshStandardMaterial({ color: 0x594432, roughness: 0.90 });

      const qMesh = (geo, mat, x, y, z, parent) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
        parent.add(m); return m;
      };

      // ---- 1) COMEDOR DE QUINCHO PARA 6 PERSONAS (Zona Sur: x 14.65..16.65, z 24.22..25.14) ----
      // Holguras verificadas: 1,10 m libre frente a PV1 (Oeste), 1,00 m libre hasta baranda vidrio (Este),
      // 0,50 m detrás de sillas Norte hasta banquetas isla, 0,45 m detrás de sillas Sur hasta muro Sur.
      const tblG = new THREE.Group();
      const tx0 = 14.65, tz0 = 24.22, tw = 2.00, td = 0.92, txC = tx0 + tw / 2, tzC = tz0 + td / 2;
      tagInfo(tblG, {
        name: 'Mesa de Quincho en Lapacho / Nogal (6 Personas)', cat: 'Mobiliario · Quincho', w: tw, h: 0.76, d: td, y0: 0, y1: 0.76,
        notes: ['Tapa maciza en lapacho/nogal de 4,5 cm con canto biselado', 'Patas esculturales trapecio en acero estructural negro mate', 'Paso libre verificado: 1,10 m frente a PV1 (Oeste) y 1,00 m hacia baranda Este']
      });
      block(tblG, qnLapachoMat, [tx0, tz0, tw, td, 0.715, 0.760], 0.9);                             // thick solid-wood top
      block(tblG, qnBlackMat,   [tx0 + 0.03, tz0 + 0.03, tw - 0.06, td - 0.06, 0.704, 0.715], 0.8); // recessed shadow bevel
      block(tblG, qnBlackMat,   [tx0 + 0.28, tzC - 0.035, tw - 0.56, 0.070, 0.665, 0.704], 0.6);    // central structural steel spine
      // Sculptural matte-black trapeze legs at West & East ends
      for (const lxLeg of [tx0 + 0.30, tx0 + tw - 0.30]) {
        block(tblG, qnBlackMat, [lxLeg - 0.032, tz0 + 0.10, 0.064, td - 0.20, 0.0, 0.042], 0.5);    // bottom runner
        block(tblG, qnBlackMat, [lxLeg - 0.032, tz0 + 0.14, 0.064, td - 0.28, 0.665, 0.704], 0.5);  // top mounting plate
        for (const [zBot, zTop] of [[tz0 + 0.13, tz0 + 0.22], [tz0 + td - 0.13, tz0 + td - 0.22]]) {
          const legH = 0.665, dz = zTop - zBot, len = Math.hypot(legH, dz);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.060, len, 0.055), qnBlackMat);
          post.position.set(lxLeg, 0.03 + legH / 2, (zBot + zTop) / 2);
          post.rotation.x = Math.atan2(dz, legH);
          post.castShadow = post.receiveShadow = true;
          tblG.add(post);
        }
      }
      // Minimalist centerpiece: honed travertine tray + 2 warm candles + low black ceramic vessel
      block(tblG, qnStoneTrMat, [txC - 0.23, tzC - 0.10, 0.46, 0.20, 0.760, 0.780], 0.4);
      qMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.11, 14), qnCandleMat, txC - 0.11, 0.835, tzC - 0.01, tblG);
      qMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.075, 14), qnCandleMat, txC - 0.02, 0.818, tzC + 0.03, tblG);
      qMesh(new THREE.CylinderGeometry(0.058, 0.044, 0.070, 16), qnPotMat, txC + 0.12, 0.815, tzC, tblG);
      realView.add(tblG);

      // 6 Contemporary Gallery Dining Chairs (3 North at z=23.96 facing South, 3 South at z=25.40 facing North)
      const makeChair = (cxPos, czPos, ry, sideLabel) => {
        const ch = new THREE.Group();
        ch.position.set(cxPos, 0, czPos); ch.rotation.y = ry;
        tagInfo(ch, {
          name: `Silla Exterior de Diseño (Quincho ${sideLabel})`, cat: 'Mobiliario · Quincho', w: 0.54, h: 0.80, d: 0.50, y0: 0, y1: 0.80,
          notes: ['Armazón aluminio negro mate con apoyabrazos en madera nogal', 'Almohadones de asiento y respaldo en tela exterior carbón']
        });
        // 4 slim aluminum legs + under-seat frame
        for (const [lx, lz] of [[-0.22, -0.20], [0.22, -0.20], [-0.22, 0.20], [0.22, 0.20]]) {
          qMesh(new THREE.CylinderGeometry(0.013, 0.011, 0.44, 8), qnAlumMat, lx, 0.22, lz, ch);
        }
        qMesh(new THREE.BoxGeometry(0.46, 0.024, 0.42), qnAlumMat, 0, 0.435, 0, ch);
        // Backrest uprights + armrests with walnut top detail
        for (const sx of [-0.235, 0.235]) {
          qMesh(new THREE.BoxGeometry(0.024, 0.36, 0.024), qnAlumMat, sx, 0.61, -0.205, ch);        // rear upright
          qMesh(new THREE.BoxGeometry(0.024, 0.21, 0.024), qnAlumMat, sx, 0.54, 0.16, ch);          // front arm post
          qMesh(new THREE.BoxGeometry(0.028, 0.022, 0.39), qnAlumMat, sx, 0.642, -0.02, ch);        // arm rail
          qMesh(new THREE.BoxGeometry(0.032, 0.014, 0.34), qnWalnutMat, sx, 0.658, -0.01, ch);      // walnut armrest inlay
        }
        qMesh(new THREE.BoxGeometry(0.49, 0.024, 0.024), qnAlumMat, 0, 0.785, -0.205, ch);          // top back rail
        // Seat & backrest cushions
        qMesh(new THREE.BoxGeometry(0.45, 0.056, 0.42), qnCushMat, 0, 0.474, 0.01, ch);
        qMesh(new THREE.BoxGeometry(0.44, 0.24, 0.058), qnCushMat, 0, 0.665, -0.172, ch);
        realView.add(ch);
      };
      for (const chX of [15.02, 15.65, 16.28]) {
        makeChair(chX, 23.96, 0, 'Norte');
        makeChair(chX, 25.40, Math.PI, 'Sur');
      }

      // ---- 2) FAJA DE CIELORRASO EN LISTONES DE MADERA + COLGANTE LINEAL ESCULTURAL LED ----
      // Ubicada entre x 14.90..16.40, z 24.38..25.38 (despeja los spots existentes en [14.6, 24.4] y [16.5, 24.4] y el barrido
      // del ventilador de techo, Ø 1,32 m centrado en z 23.66 -> aspas hasta z 24.32)
      {
        const ceilG = new THREE.Group();
        const cx0 = 14.90, cwS = 1.50, cz0 = 24.38, cdS = 1.00;
        tagInfo(ceilG, {
          name: 'Faja Cielorraso Varillado de Madera (Quincho)', cat: 'Diseño · Quincho', w: cwS, h: 0.032, d: cdS, y0: 2.526, y1: 2.558,
          notes: ['13 listones longitudinales de madera nogal sobre fondo fonoabsorbente negro mate', 'Enmarca la mesa del quincho sin obstruir los 4 spots embutidos ni el barrido del ventilador de techo']
        });
        block(ceilG, qnBackFeltMat, [cx0, cz0, cwS, cdS, 2.546, 2.558], 1.0);
        const nCeilSlats = 13;
        for (let i = 0; i < nCeilSlats; i++) {
          const sz = cz0 + 0.025 + (cdS - 0.085) * i / (nCeilSlats - 1);
          block(ceilG, qnWalnutMat, [cx0 + 0.01, sz, cwS - 0.02, 0.038, 2.526, 2.546], 0.9);
        }
        roofFixtures.add(ceilG);
      }

      // Colgante Lineal Escultural LED Negro Mate (1,40 m · 18 W · eje X sobre mesa de quincho)
      {
        Z.watts += 18;
        const linG = new THREE.Group();
        const lx = txC, lz = tzC, ly = 2.02, lLen = 1.40, yCeil = 2.526;
        tagInfo(linG, {
          name: 'Colgante Lineal Escultural LED (Mesa Quincho)', cat: 'Iluminación · Quincho', w: lLen, h: 0.065, d: 0.055, y0: ly - 0.032, y1: ly + 0.032,
          notes: ['Perfil aluminio extruido negro mate IP44 · Difusor microprismático UGR < 19', '18 W LED SMD cálido (~1750 lm · CRI ≥ 90 · doble emisión directa + rasante superior)', 'Suspendido por tensores de acero desde faja de madera (+2,53 m) a +2,02 m']
        });
        qMesh(new THREE.BoxGeometry(lLen, 0.052, 0.052), fixMat, lx, ly, lz, linG);
        qMesh(new THREE.BoxGeometry(lLen - 0.04, 0.014, 0.040), Z.lensMat, lx, ly - 0.029, lz, linG);
        qMesh(new THREE.BoxGeometry(lLen - 0.12, 0.008, 0.034), Z.lensMat, lx, ly + 0.028, lz, linG);
        qMesh(new THREE.BoxGeometry(0.92, 0.022, 0.072), fixMat, lx, yCeil - 0.011, lz, linG);
        for (const dxW of [-0.44, 0.44]) {
          qMesh(new THREE.CylinderGeometry(0.0025, 0.0025, yCeil - ly - 0.028, 6), wireMat, lx + dxW, (yCeil + ly + 0.028) / 2, lz, linG);
        }
        realView.add(linG);
        const tPool = new THREE.Mesh(poolGeo, Z.poolMat); tPool.position.set(lx, 0.772, lz); tPool.scale.set(2.35, 1, 1.38);
        const fPool = new THREE.Mesh(poolGeo, Z.poolMat); fPool.position.set(lx, 0.018, lz); fPool.scale.set(2.65, 1, 1.85);
        const lHalo = new THREE.Sprite(Z.haloMat); lHalo.position.set(lx, ly - 0.035, lz); lHalo.scale.set(1.45, 0.48, 1);
        Z.group.add(noPick(tPool), noPick(fPool), noPick(lHalo));
      }

      // ---- 3) MURO SUR DEL QUINCHO (z = 26.087): PANEL VARILLADO + BAJORRELIEVE EXTERIOR + REPISA FLOTANTE DECORATIVA ----
      // Centrado en x = 15.60 entre los 2 apliques existentes (x = 14.65 y 16.55 -> 27 cm libres a cada lado · sin TV ni barra de sonido)
      {
        const southZ = 26.087;
        const panelFront = southZ - 0.042;
        const slG = new THREE.Group();
        const sx0 = 14.92, sw = 1.36, sy0 = 0.08, sy1 = 2.46;
        tagInfo(slG, {
          name: 'Panel Varillado Nogal / Lapacho (Pared Sur Quincho)', cat: 'Diseño · Quincho', w: sw, h: sy1 - sy0, d: 0.042, y0: sy0, y1: sy1,
          notes: ['19 listones verticales de madera nogal/lapacho sobre fondo fonoabsorbente negro mate', 'Centrado con 27 cm de margen libre respecto a los 2 apliques bidireccionales existentes']
        });
        block(slG, qnBackFeltMat, [sx0, southZ - 0.014, sw, 0.013, sy0, sy1], 1.0);
        const nSl = 19;
        for (let i = 0; i < nSl; i++) {
          const lx = sx0 + 0.022 + (sw - 0.080) * i / (nSl - 1);
          block(slG, qnLapachoMat, [lx, panelFront, 0.036, 0.028, sy0, sy1], 0.9);
        }
        realView.add(slG);

        // Cuadro / Bajorrelieve Arquitectónico Texturado Exterior (1,10 × 0,82 m · centrado en x = 15.60, y = 1.66)
        const artCx = 15.60, artCy = 1.66, artW = 1.10, artH = 0.82, artD = 0.036;
        const artReliefMat = (() => {
          const [cc, cg] = sheet(512, 384);
          const [bc, bg] = sheet(512, 384);
          // Warm sand-stone microcement organic base
          const gr = cg.createLinearGradient(0, 0, 512, 384);
          gr.addColorStop(0.0, '#dfd8cc');
          gr.addColorStop(0.5, '#d1c7b8');
          gr.addColorStop(1.0, '#c2b6a4');
          cg.fillStyle = gr; cg.fillRect(0, 0, 512, 384);
          bg.fillStyle = '#707070'; bg.fillRect(0, 0, 512, 384);
          mottle(cg, 420, ['#e8e2d7', '#c5b9a8', '#b5a793', '#d9d1c3'], [4, 24], [0.05, 0.16], true);
          mottle(bg, 380, ['#9a9a9a', '#555555', '#828282'], [3, 18], [0.06, 0.18], true);
          // Architectural minimalist plaster relief: recessed geometric arch + concentric travertine grooves
          cg.save(); bg.save();
          // Vertical combed lime-plaster striations on left field
          for (let x = 36; x < 216; x += 9) {
            cg.fillStyle = 'rgba(130, 118, 102, 0.16)'; cg.fillRect(x, 38, 3, 308);
            cg.fillStyle = 'rgba(250, 246, 238, 0.22)'; cg.fillRect(x + 3, 38, 2, 308);
            bg.fillStyle = '#484848'; bg.fillRect(x, 38, 3, 308);
            bg.fillStyle = '#c8c8c8'; bg.fillRect(x + 3, 38, 3, 308);
          }
          // Sculpted interlocking architectural arcs on right/center field
          const drawReliefArc = (cx, cy, r, a0, a1, lw, fillCol, bumpCol) => {
            cg.strokeStyle = fillCol; cg.lineWidth = lw;
            cg.beginPath(); cg.arc(cx, cy, r, a0, a1); cg.stroke();
            bg.strokeStyle = bumpCol; bg.lineWidth = lw;
            bg.beginPath(); bg.arc(cx, cy, r, a0, a1); bg.stroke();
          };
          drawReliefArc(316, 212, 118, Math.PI * 0.85, Math.PI * 2.15, 22, 'rgba(242, 237, 228, 0.78)', '#dcdcdc');
          drawReliefArc(316, 212, 104, Math.PI * 0.85, Math.PI * 2.15, 5,  'rgba(128, 116, 100, 0.36)', '#383838');
          drawReliefArc(316, 212, 74,  Math.PI * 0.95, Math.PI * 2.05, 16, 'rgba(232, 224, 210, 0.82)', '#cfcfcf');
          drawReliefArc(316, 212, 64,  Math.PI * 0.95, Math.PI * 2.05, 4,  'rgba(118, 106, 92, 0.34)', '#404040');
          // Subtle warm terracotta/stone horizontal datum band
          cg.fillStyle = 'rgba(168, 152, 134, 0.32)'; cg.fillRect(216, 258, 256, 46);
          bg.fillStyle = '#9c9c9c'; bg.fillRect(216, 258, 256, 46);
          cg.strokeStyle = 'rgba(92, 82, 70, 0.30)'; cg.lineWidth = 3;
          cg.beginPath(); cg.moveTo(42, 258); cg.lineTo(470, 258); cg.stroke();
          bg.strokeStyle = '#303030'; bg.lineWidth = 3;
          bg.beginPath(); bg.moveTo(42, 258); bg.lineTo(470, 258); bg.stroke();
          cg.restore(); bg.restore();
          return new THREE.MeshStandardMaterial({
            map: texture(cc, false, true),
            bumpMap: texture(bc, false, false),
            bumpScale: 0.020,
            roughness: 0.78,
            metalness: 0.02,
            envMapIntensity: 0.60
          });
        })();
        const artG = new THREE.Group();
        tagInfo(artG, {
          name: 'Cuadro / Bajorrelieve Arquitectónico Texturado Exterior (1,10 × 0,82 m)', cat: 'Decoración · Quincho',
          w: artW, h: artH, d: artD, y0: artCy - artH / 2, y1: artCy + artH / 2,
          notes: [
            'Bajorrelieve orgánico en microcemento piedra arena sellado apto galería semicubierta (1,10 × 0,82 m)',
            'Marco fino en aluminio negro mate (14 mm de frente × 3,6 cm de profundidad)',
            'Centrado sobre panel varillado a +1,66 m entre los 2 apliques bidireccionales existentes'
          ]
        });
        const ax0 = artCx - artW / 2, ay0 = artCy - artH / 2, ay1 = artCy + artH / 2, af = 0.014;
        // Slim matte-black aluminum perimeter frame (depth 3.6 cm from slatted panel)
        block(artG, qnBlackMat, [ax0, panelFront - artD, artW, artD, ay1 - af, ay1], 0.5);           // top bar
        block(artG, qnBlackMat, [ax0, panelFront - artD, artW, artD, ay0, ay0 + af], 0.5);           // bottom bar
        block(artG, qnBlackMat, [ax0, panelFront - artD, af, artD, ay0 + af, ay1 - af], 0.5);        // left bar
        block(artG, qnBlackMat, [ax0 + artW - af, panelFront - artD, af, artD, ay0 + af, ay1 - af], 0.5); // right bar
        // Textured microcement bas-relief canvas recessed 6 mm inside outer frame
        const artCanvas = new THREE.Mesh(new THREE.BoxGeometry(artW - af * 2, artH - af * 2, 0.024), artReliefMat);
        artCanvas.position.set(artCx, artCy, panelFront - 0.018);
        artCanvas.castShadow = artCanvas.receiveShadow = true;
        artG.add(artCanvas);
        // Subtle physical 3D plaster relief ridge catching side sconce grazing light
        block(artG, qnStoneTrMat, [artCx - 0.42, panelFront - 0.034, 0.36, 0.005, artCy - 0.28, artCy + 0.28], 0.4);
        realView.add(artG);

        // Repisa Flotante Delgada en Nogal y Acero Negro (1,24 × 0,15 × 0,035 m · y = 1.04 · 24 cm sobre respaldo sillas)
        // Estilizada con 2 vasijas cerámicas escultóricas, 1 fanal exterior negro mate con vela LED cálida (2 W) y maceta cemento con romero
        const shfW = 1.24, shfD = 0.15, shfY0 = 1.040, shfTop = 1.075;
        const shfX0 = artCx - shfW / 2; // 14.98..16.22
        const shfG = new THREE.Group();
        tagInfo(shfG, {
          name: 'Repisa Flotante Nogal / Acero + Decoración Exterior (Quincho)', cat: 'Mobiliario · Quincho',
          w: shfW, h: 0.27, d: shfD, y0: shfY0, y1: 1.31,
          notes: [
            'Repisa flotante delgada en nogal y acero negro mate (1,24 × 0,15 × 0,035 m · +1,04 a +1,075 m · 24 cm sobre respaldo de sillas)',
            'Composición sobria apta galería: 2 vasijas cerámicas escultóricas (negro mate y arena), fanal negro mate con vela LED cálida (2 W) y maceta cemento con romero',
            'Muro Sur libre de TV y barra de sonido para conservar una estética arquitectónica cálida y despejada'
          ]
        });
        // Matte-black structural steel underside bracket + solid walnut top board
        block(shfG, qnBlackMat,  [shfX0, panelFront - shfD, shfW, shfD, shfY0, shfY0 + 0.010], 0.6);
        block(shfG, qnWalnutMat, [shfX0, panelFront - shfD + 0.003, shfW, shfD - 0.003, shfY0 + 0.010, shfTop], 0.7);

        const decoZ = panelFront - 0.082; // centered on shelf, clear in front of wall relief
        // 1) Two sculptural matte ceramic vessels (left side: tall matte-black + lower sand ceramic)
        const v1Base = qMesh(new THREE.CylinderGeometry(0.036, 0.044, 0.050, 18), qnPotMat, 15.16, shfTop + 0.025, decoZ, shfG);
        const v1Body = qMesh(new THREE.SphereGeometry(0.050, 18, 14), qnPotMat, 15.16, shfTop + 0.095, decoZ, shfG);
        v1Body.scale.set(1.0, 1.32, 1.0);
        qMesh(new THREE.CylinderGeometry(0.022, 0.032, 0.068, 16), qnPotMat, 15.16, shfTop + 0.172, decoZ, shfG);
        qMesh(new THREE.TorusGeometry(0.022, 0.004, 8, 16).rotateX(Math.PI / 2), qnPotMat, 15.16, shfTop + 0.206, decoZ, shfG);
        // Second warm-sand ceramic vessel
        const v2Body = qMesh(new THREE.SphereGeometry(0.046, 18, 14), qnStoneTrMat, 15.32, shfTop + 0.056, decoZ + 0.006, shfG);
        v2Body.scale.set(1.05, 1.18, 1.05);
        qMesh(new THREE.CylinderGeometry(0.026, 0.034, 0.034, 16), qnStoneTrMat, 15.32, shfTop + 0.118, decoZ + 0.006, shfG);

        // 2) Outdoor matte-black architectural lantern / fanal with warm LED pillar candle (2 W, zone: quincho)
        const lanX = 15.72, lanW = 0.116, lanH = 0.210;
        block(shfG, qnBlackMat, [lanX - lanW / 2, decoZ - lanW / 2, lanW, lanW, shfTop, shfTop + 0.010], 0.3); // base tray
        block(shfG, qnBlackMat, [lanX - lanW / 2, decoZ - lanW / 2, lanW, lanW, shfTop + lanH - 0.010, shfTop + lanH], 0.3); // top rim
        for (const [ox, oz] of [[-lanW / 2 + 0.005, -lanW / 2 + 0.005], [lanW / 2 - 0.005, -lanW / 2 + 0.005], [-lanW / 2 + 0.005, lanW / 2 - 0.005], [lanW / 2 - 0.005, lanW / 2 - 0.005]]) {
          qMesh(new THREE.BoxGeometry(0.009, lanH - 0.016, 0.009), qnBlackMat, lanX + ox, shfTop + lanH / 2, decoZ + oz, shfG);
        }
        const lanRing = qMesh(new THREE.TorusGeometry(0.020, 0.0035, 8, 16), qnBlackMat, lanX, shfTop + lanH + 0.016, decoZ, shfG);
        lanRing.rotation.y = Math.PI / 4;
        // Warm LED wax candle inside lantern
        qMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.105, 14), qnCandleMat, lanX, shfTop + 0.062, decoZ, shfG);
        const lanFlame = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), Z.lensMat);
        lanFlame.scale.set(0.8, 1.5, 0.8); lanFlame.position.set(lanX, shfTop + 0.125, decoZ);
        shfG.add(lanFlame);
        Z.watts += 2;
        const lanHalo = new THREE.Sprite(Z.haloMat);
        lanHalo.position.set(lanX, shfTop + 0.125, decoZ); lanHalo.scale.set(0.28, 0.28, 1);
        Z.group.add(noPick(lanHalo));

        // 3) Concrete herb pot with aromatic rosemary & trailing stems (right end of shelf)
        const potX = 16.06;
        qMesh(new THREE.CylinderGeometry(0.056, 0.048, 0.102, 18), qnStoneTrMat, potX, shfTop + 0.051, decoZ, shfG);
        qMesh(new THREE.CylinderGeometry(0.050, 0.050, 0.012, 16), qnTrunkMat, potX, shfTop + 0.098, decoZ, shfG);
        // Upright rosemary sprigs
        for (const [ox, oz, hSp, rx, rz, lt] of [
          [-0.014,  0.008, 0.095,  0.12,  0.18, false],
          [ 0.016,  0.004, 0.108, -0.10, -0.14, true],
          [ 0.002, -0.015, 0.088, -0.18,  0.06, false],
          [-0.022, -0.012, 0.076,  0.08,  0.26, true],
          [ 0.024, -0.010, 0.082, -0.08, -0.24, false]
        ]) {
          const sp = qMesh(new THREE.ConeGeometry(0.015, hSp, 7), lt ? qnLeafLtMat : qnLeafMat, potX + ox, shfTop + 0.100 + hSp / 2, decoZ + oz, shfG);
          sp.rotation.set(rx, 0, rz);
        }
        // Subtle trailing aromatic stems cascading toward front edge of shelf (staying neatly within y >= 1.04)
        for (const [ox, dz, dy, rx, rz] of [[-0.024, -0.056, 0.045, -1.15, 0.25], [0.012, -0.062, 0.026, -1.32, -0.18], [0.036, -0.048, 0.052, -0.98, -0.32]]) {
          const tr = qMesh(new THREE.ConeGeometry(0.014, 0.072, 6), qnLeafLtMat, potX + ox, shfTop + dy, decoZ + dz, shfG);
          tr.rotation.set(rx, 0, rz);
        }
        realView.add(shfG);
      }

      // ---- 4) REMATES DE ESQUINAS SUR (cero bloqueo de PV1 que termina en z = 25.292) ----
      // Esquina Sur-Oeste: Mueble / Carro Bar Vertical Negro Mate y Nogal (x 13.62..14.16, z 25.56..26.02, h = 1.05 m)
      {
        const cartG = new THREE.Group();
        const bx0 = 13.62, bz0 = 25.56, bw = 0.54, bd = 0.46;
        tagInfo(cartG, {
          name: 'Mueble / Carro Bar Vertical (Esquina SO Quincho)', cat: 'Mobiliario · Quincho', w: bw, h: 1.05, d: bd, y0: 0, y1: 1.05,
          notes: ['Estructura tubular acero negro mate + 3 estantes en nogal macizo (54 × 46 × 105 cm)', 'Ubicado 27 cm al Sur del fin de PV1 (cero interferencia con puerta corrediza)', 'Equipado con frapera de acero, coctelera, botellas y copas']
        });
        for (const [lx, lz] of [[bx0, bz0], [bx0 + bw - 0.022, bz0], [bx0, bz0 + bd - 0.022], [bx0 + bw - 0.022, bz0 + bd - 0.022]]) {
          block(cartG, qnBlackMat, [lx, lz, 0.022, 0.022, 0.0, 1.05], 0.4);
        }
        for (const sy of [0.14, 0.54, 0.96]) {
          block(cartG, qnWalnutMat, [bx0 + 0.015, bz0 + 0.015, bw - 0.030, bd - 0.030, sy, sy + 0.026], 0.6);
        }
        // Top guard rails (y = 1.04)
        block(cartG, qnBlackMat, [bx0, bz0 + bd - 0.016, bw, 0.016, 1.035, 1.050], 0.4);
        block(cartG, qnBlackMat, [bx0, bz0, 0.016, bd, 1.035, 1.050], 0.4);
        block(cartG, qnBlackMat, [bx0 + bw - 0.016, bz0, 0.016, bd, 1.035, 1.050], 0.4);
        // Barware styling on top & mid shelves
        qMesh(new THREE.CylinderGeometry(0.085, 0.068, 0.16, 18), qnSteelMat, bx0 + 0.16, 1.066, bz0 + 0.24, cartG); // ice bucket / frapera
        qMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 12), qnLeafMat,  bx0 + 0.16, 1.13,  bz0 + 0.24, cartG); // chilled bottle in bucket
        qMesh(new THREE.CylinderGeometry(0.036, 0.026, 0.18, 14), qnSteelMat, bx0 + 0.36, 1.076, bz0 + 0.18, cartG); // cocktail shaker
        for (const [gxB, gzB] of [[bx0 + 0.34, bz0 + 0.33], [bx0 + 0.43, bz0 + 0.32]]) {
          qMesh(new THREE.CylinderGeometry(0.030, 0.028, 0.088, 12), qnSteelMat, gxB, 1.030, gzB, cartG);
        }
        for (let i = 0; i < 4; i++) {
          qMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 10), i % 2 ? qnLapachoMat : qnLeafMat, bx0 + 0.11 + i * 0.105, 0.676, bz0 + 0.26, cartG);
        }
        realView.add(cartG);
      }

      // Esquina Sur-Este: Macetero Arquitectónico Cilíndrico Grafito + Planta Escultórica (cx = 17.27, cz = 25.71)
      {
        const plG = new THREE.Group();
        const px = 17.27, pz = 25.71;
        tagInfo(plG, {
          name: 'Macetero Arquitectónico Grafito + Planta Escultórica', cat: 'Paisajismo · Quincho', w: 0.46, h: 1.68, d: 0.46, y0: 0, y1: 1.68,
          notes: ['Macetero cilíndrico de cemento/cerámica grafito mate (Ø 46 × 58 cm)', 'Ejemplar escultórico de olivo / ficus aportando continuidad verde con las sierras']
        });
        qMesh(new THREE.CylinderGeometry(0.23, 0.185, 0.58, 24), qnPotMat, px, 0.29, pz, plG);
        qMesh(new THREE.CylinderGeometry(0.205, 0.205, 0.03, 20), qnTrunkMat, px, 0.56, pz, plG);
        // Sculptural multi-stem branching olive/ficus tree with layered foliage canopy
        const stems = [
          [0, 0, 0.026, 0.72, 0.06, 0.08],
          [0.03, -0.02, 0.020, 0.64, -0.18, 0.14],
          [-0.03, 0.03, 0.019, 0.58, 0.16, -0.16],
        ];
        for (const [ox, oz, rad, hS, rx, rz] of stems) {
          const st = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.65, rad, hS, 8), qnTrunkMat);
          st.position.set(px + ox, 0.56 + hS / 2, pz + oz);
          st.rotation.set(rx, 0, rz); st.castShadow = true; plG.add(st);
        }
        const tufts = [
          [0.00, 1.44, 0.00, 0.24], [0.14, 1.32, 0.08, 0.19], [-0.14, 1.28, 0.09, 0.18],
          [0.07, 1.24, -0.13, 0.19], [-0.11, 1.38, -0.09, 0.17], [0.02, 1.56, 0.03, 0.16],
          [0.16, 1.18, -0.04, 0.15], [-0.15, 1.14, 0.02, 0.15],
        ];
        tufts.forEach(([ox, oy, oz, r], idx) => {
          const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), idx % 2 ? qnLeafLtMat : qnLeafMat);
          lf.position.set(px + ox, oy, pz + oz);
          lf.scale.set(1.12, 0.78, 1.05);
          lf.rotation.set(idx * 0.6, idx * 1.1, idx * 0.4);
          lf.castShadow = lf.receiveShadow = true;
          plG.add(lf);
        });
        realView.add(plG);
      }

      // ---- 5) LEDs INTEGRADOS DE QUINCHO (Mesada, Isla Waterfall, Cava) + PUNTO DE LUZ SUR ----
      // Bajo estante flotante de mesada (x 13.64..15.18, y 1.655, 6 W)
      cutLed(13.64, 20.64, 15.18, 20.64, 1.655, 0, 1, 0.72, 'quincho', 4);
      // Bajo voladizo de isla waterfall bañando el varillado de nogal (x 14.82..16.28, y 0.832, 4 W)
      if (D.fittings && D.fittings.island) {
        const [ix, iz, iw, id] = D.fittings.island;
        cutLed(ix + 0.08, iz + id - 0.22, ix + iw - 0.08, iz + id - 0.22, 0.832, 0, 1, 0.68, 'quincho', 3);
      }
      // Luz interior cálida de la Cava de Bebidas 60 cm (3 W)
      Z.watts += 3;
      const cavaLedBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.012, 0.014), Z.ledMat);
      cavaLedBar.position.set(14.84, 0.785, 21.18);
      const cavaWash = new THREE.Mesh(cutWashGeo, Z.cutWashMat);
      cavaWash.position.set(14.84, 0.46, 21.20); cavaWash.scale.set(0.50, 0.62, 1);
      Z.group.add(noPick(cavaLedBar), noPick(cavaWash));

      // Luz dinámica 3D adicional dedicada a la zona Sur del Quincho (mesa 6 pers. + muro varillado TV)
      addZoneLight('quincho', txC, 1.92, tzC, 1.15, 6.2);
    }

