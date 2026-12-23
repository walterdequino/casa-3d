    rng('vestidor');
    // 4E. VESTIDOR (6,0 m² · Diseño integral arquitectónico mixto abierto + vidrio ahumado + 36 W LED CRI 95)
    // Interior exacto según plano aprobado: x 12.416..15.152 (2,74 m), z 6.109..8.307 (2,20 m), y 0..2.60 m
    // Puerta P2 Sur (x 12.41..13.11, abre adentro contra pared Oeste hasta z 7.65) · Puerta P2 Este al Baño (z 6.89..7.59, abre hacia el baño) · Ventana V5 Oeste (z 6.84..7.49, y 1.05..2.25)
    // Placard Norte (x 12.42..15.15, z 6.11..6.70 · 2,74 m) + Placard Sur (x 13.11..15.15, z 7.70..8.30 · 2,05 m) · Pasillo central libre 1,00 m
    {
      const Z = ZONES.vestidor;
      Z.watts += 36; // perfil lineal techo 18 W + tiras LED verticales interiores placares 14 W + halo espejo cuerpo entero 4 W

      // Procedural fine linen-graphite interior melamine texture
      const [vLinTex, vLinNorm] = (() => {
        const s = 256, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
        gc.fillStyle = '#585550'; gc.fillRect(0, 0, s, s);
        gh.fillStyle = '#808080'; gh.fillRect(0, 0, s, s);
        gc.strokeStyle = 'rgba(255,250,242,0.06)'; gc.lineWidth = 1;
        gh.strokeStyle = 'rgba(200,200,200,0.18)'; gh.lineWidth = 1;
        for (let i = 0; i < s; i += 4) {
          gc.beginPath(); gc.moveTo(0, i); gc.lineTo(s, i); gc.stroke();
          gc.beginPath(); gc.moveTo(i, 0); gc.lineTo(i, s); gc.stroke();
          gh.beginPath(); gh.moveTo(0, i); gh.lineTo(s, i); gh.stroke();
        }
        mottle(gc, 420, ['#63605b', '#4d4a46', '#5e5a54'], [3, 12], [0.12, 0.22], true);
        return [texture(cc, true, true), toNormal(ch, 0.55)];
      })();

      const vWalnutMat = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), color: 0x68482f, roughness: 0.48, envMapIntensity: 0.9 });
      const vLinenMat = new THREE.MeshStandardMaterial({ map: vLinTex, normalMap: vLinNorm, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.72, envMapIntensity: 0.65 });
      const vBlackMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.55 });
      const vSmokedGlassMat = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.05, metalness: 0.16, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.9 });
      const vClearGlassMat = new THREE.MeshStandardMaterial({ color: 0xd6e6e6, roughness: 0.04, metalness: 0.08, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 });
      const vVelvetMat = new THREE.MeshStandardMaterial({ color: 0x3b3936, roughness: 0.94, envMapIntensity: 0.35 });
      const vBoucleMat = new THREE.MeshStandardMaterial({ color: 0xcbc3b7, roughness: 0.95, envMapIntensity: 0.32 });
      const vRugMat = new THREE.MeshStandardMaterial({ color: 0xb7afa3, roughness: 0.97, envMapIntensity: 0.28 });
      const vScreenMat = new THREE.MeshStandardMaterial({ color: 0x9e988e, roughness: 0.88, transparent: true, opacity: 0.84, side: THREE.DoubleSide });
      const vGarmentMats = [
        new THREE.MeshStandardMaterial({ color: 0xebe6dd, roughness: 0.92 }), // off-white linen
        new THREE.MeshStandardMaterial({ color: 0xbba082, roughness: 0.92 }), // camel
        new THREE.MeshStandardMaterial({ color: 0x7a7a77, roughness: 0.90 }), // stone grey
        new THREE.MeshStandardMaterial({ color: 0x2e3136, roughness: 0.88 }), // charcoal
        new THREE.MeshStandardMaterial({ color: 0x253040, roughness: 0.88 }), // midnight navy
        new THREE.MeshStandardMaterial({ color: 0x6b6658, roughness: 0.92 }), // warm olive taupe
        new THREE.MeshStandardMaterial({ color: 0xd7cfc3, roughness: 0.93 }), // sand beige
      ];
      const vLeatherMat = new THREE.MeshStandardMaterial({ color: 0x7e4d2e, roughness: 0.42, envMapIntensity: 0.9 });
      const vShoeDarkMat = new THREE.MeshStandardMaterial({ color: 0x222427, roughness: 0.48, envMapIntensity: 0.85 });
      const vShoeLightMat = new THREE.MeshStandardMaterial({ color: 0xe2ddd4, roughness: 0.65 });
      const vBoxMat = new THREE.MeshStandardMaterial({ color: 0xd4cdc2, roughness: 0.88 });

      cloth('linen', ...vGarmentMats); cloth('fabric', vBoucleMat); cloth('carpet', vRugMat);

      const addHangingRack = (parent, x0, x1, zMid, yRod, dropLen, count, seedOff) => {
        const wSpan = x1 - x0;
        const rod = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, wSpan, 14).rotateZ(Math.PI / 2), vBlackMat), parent);
        rod.position.set((x0 + x1) / 2, yRod, zMid);
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count;
          const gx = x0 + 0.035 + t * (wSpan - 0.07);
          const idx = (i * 3 + seedOff) % vGarmentMats.length;
          const hG = dropLen * (0.82 + ((i * 7 + seedOff) % 5) * 0.045);
          const thk = 0.022 + ((i + seedOff) % 3) * 0.008;
          const dG = 0.40 + ((i * 5 + seedOff) % 3) * 0.028;
          // Hanger shoulder bar
          const hng = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, dG * 0.88), vBlackMat), parent);
          hng.position.set(gx, yRod - 0.035, zMid);
          // Hanging garment volume
          const gar = addCast(new THREE.Mesh(softGeo(thk, hG, dG, 0.012, 0.008, 6), vGarmentMats[idx]), parent);
          gar.position.set(gx, yRod - 0.045 - hG / 2, zMid);
        }
      };
      const addFoldedStack = (parent, cx, zMid, yBase, layers, w, d, seedOff) => {
        let cy = yBase;
        for (let i = 0; i < layers; i++) {
          const lh = 0.042 + ((i + seedOff) % 2) * 0.012;
          const m = addCast(new THREE.Mesh(softGeo(w - i * 0.006, lh, d - i * 0.005, 0.018, 0.004, 6), vGarmentMats[(i * 2 + seedOff) % vGarmentMats.length]), parent);
          m.position.set(cx, cy + lh / 2, zMid);
          cy += lh + 0.003;
        }
      };
      const addShoePair = (parent, cx, zMid, yBase, rotX, mat) => {
        for (const ox of [-0.048, 0.048]) {
          const sG = new THREE.Group();
          sG.position.set(cx + ox, yBase, zMid);
          sG.rotation.x = rotX;
          const sole = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.020, 0.24), vShoeLightMat), sG);
          sole.position.set(0, 0.010, 0);
          const upper = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.052, 0.16), mat), sG);
          upper.position.set(0, 0.044, -0.02);
          const toe = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.030, 0.08), mat), sG);
          toe.position.set(0, 0.032, 0.08);
          parent.add(sG);
        }
      };
      const addSmokedDoor = (parent, x0, x1, zFace, y0, y1, handleSide, outDirZ) => {
        const w = x1 - x0, h = y1 - y0, f = 0.022, th = 0.020;
        const z0 = zFace - th / 2;
        block(parent, vBlackMat, [x0, z0, f, th, y0, y1], 0.4);
        block(parent, vBlackMat, [x1 - f, z0, f, th, y0, y1], 0.4);
        block(parent, vBlackMat, [x0 + f, z0, w - 2 * f, th, y0, y0 + f], 0.4);
        block(parent, vBlackMat, [x0 + f, z0, w - 2 * f, th, y1 - f, y1], 0.4);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 2 * f, h - 2 * f, 0.008), vSmokedGlassMat);
        pane.position.set((x0 + x1) / 2, (y0 + y1) / 2, zFace);
        pane.renderOrder = 3;
        parent.add(pane);
        // Long sleek matte-black vertical pull handle
        const hx = handleSide === 'left' ? x0 + 0.034 : x1 - 0.034;
        const hBar = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.44, 0.022), vBlackMat), parent);
        hBar.position.set(hx, 1.12, zFace + outDirZ * 0.018);
      };
      const addVertLed = (parent, xPos, zPos, y0, y1, normalX) => {
        const h = y1 - y0;
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.010, h, 0.014), vBlackMat);
        ch.position.set(xPos, (y0 + y1) / 2, zPos);
        parent.add(ch);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.006, h - 0.04, 0.008), Z.lensMat);
        strip.position.set(xPos + normalX * 0.005, (y0 + y1) / 2, zPos);
        parent.add(strip);
      };

      // 1) FRENTE NORTE — Placard integral piso-techo mixto (2,74 × 0,60 × 2,60 m · x 12.42..15.15, z 6.11..6.70)
      // 4 módulos: N1 Zapatero/Carteras abierto (0,64 m) · N2 Colgado largo + cajones vidrio ahumado (0,82 m) · N3 Cajonera abierta + joyero vidrio + estantes (0,64 m) · N4 Doble colgado vidrio ahumado (0,63 m)
      const northG = new THREE.Group();
      tagInfo(northG, {
        name: 'Placard Vestidor Frente Norte (2,74 m · Mixto Nogal y Vidrio Ahumado)', cat: 'Mobiliario · Vestidor',
        w: 2.74, h: H, d: 0.60, y0: 0, y1: H,
        notes: [
          'Estructura piso-techo (2,74 × 0,60 × 2,60 m) en nogal oscuro exterior + interior lino grafito y zócalo negro mate',
          'Mód. 1 (Oeste, abierto): 4 estantes inclinados zapateros + 3 estantes exhibición carteras con LED',
          'Mód. 2 (vidrio ahumado marco negro): colgado largo vestidos/tapados + 2 cajones profundos',
          'Mód. 3 (abierto boutique): cajonera 4 cajones con bandeja superior joyero/relojero tapa vidrio + estantes',
          'Mód. 4 (vidrio ahumado): doble barral de colgado corto · Baulera continua superior hasta +2,60 m'
        ]
      });
      const nX0 = 12.424, nX1 = 15.148, nZ0 = 6.113, nZ1 = 6.695, nD = nZ1 - nZ0;
      const nCols = [12.424, 13.060, 13.880, 14.520, 15.148];
      // Back panel (linen graphite), recessed plinth (matte black), top ceiling trim, horizontal deck @ 0.08 & baulera deck @ 2.15
      block(northG, vLinenMat, [nX0, nZ0, nX1 - nX0, 0.016, 0.08, H - 0.02], 0.7);
      block(northG, vBlackMat, [nX0 + 0.01, nZ0 + 0.02, nX1 - nX0 - 0.02, nD - 0.05, 0, 0.08], 0.6);
      block(northG, vWalnutMat, [nX0, nZ0, nX1 - nX0, nD, 0.08, 0.10], 0.8);
      block(northG, vWalnutMat, [nX0, nZ0, nX1 - nX0, nD, 2.14, 2.162], 0.8);
      block(northG, vWalnutMat, [nX0, nZ0, nX1 - nX0, nD, H - 0.025, H - 0.005], 0.8);
      // 5 vertical full-height walnut dividers
      for (let i = 0; i < nCols.length; i++) {
        const px = i === nCols.length - 1 ? nCols[i] - 0.020 : (i === 0 ? nCols[i] : nCols[i] - 0.010);
        block(northG, vWalnutMat, [px, nZ0, 0.020, nD, 0.08, H - 0.02], 0.8);
      }
      // Continuous upper baulera push-to-open walnut doors (y 2.16..H - 0.025) with slim matte-black shadow joints
      for (let i = 0; i < 4; i++) {
        const mx0 = nCols[i] + 0.004, mx1 = nCols[i + 1] - 0.004;
        block(northG, vWalnutMat, [mx0, nZ1 - 0.004, mx1 - mx0, 0.018, 2.165, H - 0.028], 0.8);
      }

      // Module N1 (x 12.44..13.05): Open slanted illuminated shoe shelves + upper handbag/box display
      {
        const x0 = 12.440, x1 = 13.050, w = x1 - x0;
        for (let si = 0; si < 4; si++) {
          const sy = 0.25 + si * 0.22;
          const shelf = addCast(new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, 0.44), vLinenMat), northG);
          shelf.position.set((x0 + x1) / 2, sy, nZ0 + 0.29);
          shelf.rotation.x = 0.20;
          const lip = addCast(new THREE.Mesh(new THREE.BoxGeometry(w, 0.024, 0.012), vBlackMat), northG);
          lip.position.set((x0 + x1) / 2, sy - 0.036, nZ0 + 0.50);
          addShoePair(northG, x0 + 0.16, nZ0 + 0.30, sy + 0.012, 0.20, si % 2 === 0 ? vShoeDarkMat : vLeatherMat);
          addShoePair(northG, x0 + 0.45, nZ0 + 0.30, sy + 0.012, 0.20, si % 2 === 0 ? vShoeLightMat : vShoeDarkMat);
        }
        for (const sy of [1.14, 1.48, 1.82]) {
          block(northG, vWalnutMat, [x0, nZ0 + 0.018, w, nD - 0.04, sy, sy + 0.020], 0.7);
          const uLed = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.008, 0.010), Z.lensMat);
          uLed.position.set((x0 + x1) / 2, sy - 0.004, nZ0 + 0.50); northG.add(uLed);
        }
        // Leather handbags & linen storage boxes on upper open shelves
        block(northG, vLeatherMat, [x0 + 0.09, nZ0 + 0.24, 0.22, 0.12, 1.16, 1.34], 0.4);
        block(northG, vShoeDarkMat, [x0 + 0.36, nZ0 + 0.25, 0.18, 0.11, 1.16, 1.31], 0.4);
        block(northG, vBoxMat, [x0 + 0.07, nZ0 + 0.18, 0.24, 0.32, 1.50, 1.66], 0.4);
        block(northG, vBoxMat, [x0 + 0.34, nZ0 + 0.18, 0.22, 0.32, 1.50, 1.64], 0.4);
        block(northG, vBoxMat, [x0 + 0.12, nZ0 + 0.18, 0.36, 0.32, 1.84, 2.02], 0.4);
        addVertLed(northG, x0 + 0.008, nZ0 + 0.52, 0.12, 2.12, 1);
      }

      // Module N2 (x 13.07..13.87): Long hanging (coats/dresses) + 2 deep walnut drawers behind twin smoked-glass doors
      {
        const x0 = 13.070, x1 = 13.870, w = x1 - x0;
        // 2 bottom drawers (y 0.10..0.60)
        block(northG, vLinenMat, [x0, nZ0 + 0.018, w, nD - 0.06, 0.10, 0.58], 0.6);
        for (const [dy0, dy1] of [[0.11, 0.33], [0.35, 0.58]]) {
          block(northG, vWalnutMat, [x0 + 0.006, nZ1 - 0.068, w - 0.012, 0.020, dy0, dy1], 0.7);
          block(northG, vBlackMat, [x0 + 0.006, nZ1 - 0.070, w - 0.012, 0.018, dy1 - 0.016, dy1], 0.3);
        }
        block(northG, vWalnutMat, [x0, nZ0 + 0.018, w, nD - 0.05, 0.585, 0.605], 0.7);
        // Long hanging rod @ y 2.02
        addHangingRack(northG, x0 + 0.01, x1 - 0.01, nZ0 + 0.30, 2.02, 1.18, 12, 1);
        addVertLed(northG, x0 + 0.008, nZ0 + 0.51, 0.62, 2.12, 1);
        addVertLed(northG, x1 - 0.008, nZ0 + 0.51, 0.62, 2.12, -1);
        // Twin smoked-glass doors with matte-black aluminum frames
        const midX = (x0 + x1) / 2;
        addSmokedDoor(northG, x0 - 0.006, midX - 0.003, nZ1 + 0.004, 0.09, 2.14, 'right', 1);
        addSmokedDoor(northG, midX + 0.003, x1 + 0.006, nZ1 + 0.004, 0.09, 2.14, 'left', 1);
      }

      // Module N3 (x 13.89..14.51): Open boutique center — 4 walnut drawers with glass-top velvet jewelry/watch tray + 4 open illuminated shelves
      {
        const x0 = 13.890, x1 = 14.510, w = x1 - x0;
        block(northG, vLinenMat, [x0, nZ0 + 0.018, w, nD - 0.03, 0.10, 0.78], 0.6);
        for (const [dy0, dy1] of [[0.105, 0.28], [0.295, 0.47], [0.485, 0.66], [0.675, 0.78]]) {
          block(northG, vWalnutMat, [x0 + 0.004, nZ1 - 0.022, w - 0.008, 0.020, dy0, dy1], 0.7);
          block(northG, vBlackMat, [x0 + 0.004, nZ1 - 0.024, w - 0.008, 0.018, dy1 - 0.016, dy1], 0.3);
        }
        // Velvet organizer grid visible under clear glass counter @ y 0.88
        block(northG, vVelvetMat, [x0 + 0.018, nZ0 + 0.06, w - 0.036, nD - 0.11, 0.785, 0.84], 0.4);
        for (let ci = 1; ci <= 3; ci++) {
          block(northG, vWalnutMat, [x0 + 0.018 + (w - 0.036) * ci / 4, nZ0 + 0.06, 0.010, nD - 0.11, 0.785, 0.855], 0.3);
        }
        block(northG, vWalnutMat, [x0 + 0.018, nZ0 + 0.29, w - 0.036, 0.010, 0.785, 0.855], 0.3);
        // Subtle metallic watches / accessories inside organizer tray
        for (const wx of [x0 + 0.10, x0 + 0.24, x0 + 0.38]) {
          const wt = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16), brassMat), northG);
          wt.position.set(wx, 0.848, nZ0 + 0.20);
        }
        // Clear glass display top + matte-black trim
        const jGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.016, 0.010, nD - 0.04), vClearGlassMat);
        jGlass.position.set((x0 + x1) / 2, 0.875, nZ0 + 0.30); jGlass.renderOrder = 3; northG.add(jGlass);
        block(northG, vBlackMat, [x0, nZ1 - 0.022, w, 0.022, 0.862, 0.884], 0.3);
        // 3 open illuminated shelves with folded knitwear
        for (const [si, sy] of [[0, 1.18], [1, 1.50], [2, 1.82]]) {
          block(northG, vWalnutMat, [x0, nZ0 + 0.018, w, nD - 0.04, sy, sy + 0.020], 0.7);
          const sLed = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.008, 0.010), Z.lensMat);
          sLed.position.set((x0 + x1) / 2, sy - 0.004, nZ0 + 0.50); northG.add(sLed);
          addFoldedStack(northG, x0 + 0.17, nZ0 + 0.30, sy + 0.022, 4, 0.23, 0.30, si * 2 + 1);
          addFoldedStack(northG, x0 + 0.45, nZ0 + 0.30, sy + 0.022, 3, 0.23, 0.30, si * 2 + 4);
        }
        addVertLed(northG, x0 + 0.008, nZ0 + 0.52, 0.90, 2.12, 1);
        addVertLed(northG, x1 - 0.008, nZ0 + 0.52, 0.90, 2.12, -1);
      }

      // Module N4 (x 14.53..15.13): Double short hanging (shirts + trousers) behind smoked-glass door
      {
        const x0 = 14.530, x1 = 15.128, w = x1 - x0;
        block(northG, vWalnutMat, [x0, nZ0 + 0.018, w, nD - 0.06, 1.11, 1.13], 0.7);
        addHangingRack(northG, x0 + 0.01, x1 - 0.01, nZ0 + 0.30, 2.02, 0.74, 9, 3);
        addHangingRack(northG, x0 + 0.01, x1 - 0.01, nZ0 + 0.30, 1.03, 0.76, 8, 5);
        addVertLed(northG, x0 + 0.008, nZ0 + 0.51, 0.12, 2.12, 1);
        addSmokedDoor(northG, x0 - 0.006, x1 + 0.006, nZ1 + 0.004, 0.09, 2.14, 'left', 1);
      }
      // Subtle interior warm wash along North wardrobe
      const nWash = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.95), Z.poolMat);
      nWash.position.set(13.78, 1.12, nZ1 + 0.03); Z.group.add(noPick(nWash));
      realView.add(northG);

      // 2) FRENTE SUR — Placard integral mixto (2,05 × 0,60 × 2,60 m · x 13.11..15.15, z 7.70..8.30)
      // Mód. S1 (Oeste, abierto): doble colgado + zapatero bajo + lateral Oeste en nogal varillado piso-techo
      // Mód. S2 (Centro): puerta batiente con espejo cuerpo entero marco negro mate + halo LED + guarda interna
      // Mód. S3 (Este, vidrio ahumado): colgado corto + cajonera 3 cajones · Baulera continua superior hasta +2,60 m
      const southG = new THREE.Group();
      tagInfo(southG, {
        name: 'Placard Vestidor Frente Sur (2,03 m · Lateral Varillado + Vidrio Ahumado)', cat: 'Mobiliario · Vestidor',
        w: 2.03, h: H, d: 0.60, y0: 0, y1: H,
        notes: [
          'Estructura piso-techo (2,03 × 0,60 × 2,60 m) a la derecha de puerta P2 (deja 100 % libre su barrido)',
          'Vestidor interior exacto 2,74 × 2,20 m: Placard Norte (60 cm) + pasillo libre (1,00 m) + Placard Sur (60 cm)',
          'Lateral Oeste visible al ingresar: panel de nogal oscuro varillado (continuidad con vanitory del Baño Principal)',
          'Mód. 1 (abierto): doble barral diario + 2 bandejas zapateras bajas · Mód. 2: guarda tras espejo cuerpo entero',
          'Mód. 3 (vidrio ahumado marco negro): barral colgado + 3 cajones inferiores · Baulera superior hasta +2,60 m'
        ]
      });
      const sX0 = 13.124, sX1 = 15.148, sZ0 = 7.720, sZ1 = 8.302, sD = sZ1 - sZ0;
      const sCols = [13.124, 13.793, 14.479, 15.148];
      block(southG, vLinenMat, [sX0, sZ1 - 0.016, sX1 - sX0, 0.016, 0.08, H - 0.02], 0.7);
      block(southG, vBlackMat, [sX0 + 0.01, sZ0 + 0.03, sX1 - sX0 - 0.02, sD - 0.05, 0, 0.08], 0.6);
      block(southG, vWalnutMat, [sX0, sZ0, sX1 - sX0, sD, 0.08, 0.10], 0.8);
      block(southG, vWalnutMat, [sX0, sZ0, sX1 - sX0, sD, 2.14, 2.162], 0.8);
      block(southG, vWalnutMat, [sX0, sZ0, sX1 - sX0, sD, H - 0.025, H - 0.005], 0.8);
      for (let i = 0; i < sCols.length; i++) {
        const px = i === sCols.length - 1 ? sCols[i] - 0.020 : (i === 0 ? sCols[i] : sCols[i] - 0.010);
        block(southG, vWalnutMat, [px, sZ0, 0.020, sD, 0.08, H - 0.02], 0.8);
      }
      // Fluted dark walnut vertical slats on West return face (x = 13.112, facing Dormitorio entry!)
      for (let fz = sZ0 + 0.018; fz <= sZ1 - 0.025; fz += 0.038) {
        block(southG, vWalnutMat, [sX0 - 0.014, fz, 0.014, 0.020, 0.08, H - 0.02], 0.5);
      }
      // Continuous upper baulera push-to-open walnut doors
      for (let i = 0; i < 3; i++) {
        const mx0 = sCols[i] + 0.004, mx1 = sCols[i + 1] - 0.004;
        block(southG, vWalnutMat, [mx0, sZ0 - 0.014, mx1 - mx0, 0.018, 2.165, H - 0.028], 0.8);
      }

      // Module S1 (x 13.144..13.783): Open daily double hanging + 2 bottom shoe trays
      {
        const x0 = 13.144, x1 = 13.783, w = x1 - x0;
        block(southG, vWalnutMat, [x0, sZ0 + 0.03, w, sD - 0.05, 0.30, 0.32], 0.7);
        block(southG, vWalnutMat, [x0, sZ0 + 0.03, w, sD - 0.05, 0.52, 0.54], 0.7);
        block(southG, vWalnutMat, [x0, sZ0 + 0.03, w, sD - 0.05, 1.32, 1.34], 0.7);
        addShoePair(southG, x0 + 0.17, sZ0 + 0.28, 0.105, -0.06, vShoeDarkMat);
        addShoePair(southG, x0 + 0.46, sZ0 + 0.28, 0.105, -0.06, vShoeLightMat);
        addShoePair(southG, x0 + 0.17, sZ0 + 0.28, 0.325, -0.06, vLeatherMat);
        addShoePair(southG, x0 + 0.46, sZ0 + 0.28, 0.325, -0.06, vShoeDarkMat);
        addHangingRack(southG, x0 + 0.01, x1 - 0.01, sZ0 + 0.29, 2.02, 0.60, 9, 2);
        addHangingRack(southG, x0 + 0.01, x1 - 0.01, sZ0 + 0.29, 1.24, 0.62, 8, 6);
        addVertLed(southG, x0 + 0.008, sZ0 + 0.07, 0.12, 2.12, 1);
        addVertLed(southG, x1 - 0.008, sZ0 + 0.07, 0.12, 2.12, -1);
      }

      // Module S2 (x 13.803..14.469): Hidden linen cabinet behind full-length backlit mirror door (mirror itself tagged separately below)
      {
        const x0 = 13.803, x1 = 14.469, w = x1 - x0;
        block(southG, vWalnutMat, [x0, sZ0 + 0.018, w, sD - 0.036, 0.10, 2.14], 0.8);
      }

      // Module S3 (x 14.489..15.128): Hanging + 3 walnut drawers behind smoked-glass door
      {
        const x0 = 14.489, x1 = 15.128, w = x1 - x0;
        block(southG, vLinenMat, [x0, sZ0 + 0.04, w, sD - 0.06, 0.10, 0.76], 0.6);
        for (const [dy0, dy1] of [[0.11, 0.31], [0.33, 0.53], [0.55, 0.75]]) {
          block(southG, vWalnutMat, [x0 + 0.005, sZ0 + 0.046, w - 0.010, 0.020, dy0, dy1], 0.7);
          block(southG, vBlackMat, [x0 + 0.005, sZ0 + 0.044, w - 0.010, 0.018, dy1 - 0.016, dy1], 0.3);
        }
        block(southG, vWalnutMat, [x0, sZ0 + 0.04, w, sD - 0.06, 0.765, 0.785], 0.7);
        addHangingRack(southG, x0 + 0.01, x1 - 0.01, sZ0 + 0.30, 2.02, 0.96, 9, 4);
        addVertLed(southG, x1 - 0.008, sZ0 + 0.08, 0.80, 2.12, -1);
        addSmokedDoor(southG, x0 - 0.006, x1 + 0.006, sZ0 - 0.004, 0.09, 2.14, 'left', -1);
      }
      const sWash = new THREE.Mesh(new THREE.PlaneGeometry(1.90, 1.95), Z.poolMat);
      sWash.position.set(14.136, 1.12, sZ0 - 0.03); sWash.rotation.y = Math.PI; Z.group.add(noPick(sWash));
      realView.add(southG);

      // 3) ESPEJO CUERPO ENTERO RETROILUMINADO LED (integrado en centro Frente Sur · x 13.80..14.47, y 0.09..2.14)
      const vmG = new THREE.Group();
      tagInfo(vmG, {
        name: 'Espejo Cuerpo Entero Retroiluminado LED (Vestidor)', cat: 'Iluminación · Vestidor',
        w: 0.66, h: 2.05, d: 0.035, y0: 0.09, y1: 2.14,
        notes: [
          'Espejo de cuerpo entero 0,66 × 2,05 m integrado sobre puerta batiente central del frente Sur',
          'Marco fino perimetral en aluminio negro mate + halo LED perimetral 3000K CRI 95 (4 W)',
          'Distancia visual de 1,00 m en pasillo central con luz natural lateral de ventana V5'
        ]
      });
      const vmCx = 14.136, vmCy = 1.115;
      const vmGlass = new THREE.Mesh(new THREE.BoxGeometry(0.635, 2.02, 0.014), mirrorGlassMat); vmGlass.position.set(vmCx, vmCy, sZ0 - 0.018); vmG.add(vmGlass);
      const vmFrame = new THREE.Mesh(new THREE.BoxGeometry(0.665, 2.05, 0.018), vBlackMat); vmFrame.position.set(vmCx, vmCy, sZ0 - 0.010); vmG.add(vmFrame);
      const vmRim = new THREE.Mesh(new THREE.BoxGeometry(0.682, 2.066, 0.010), Z.lensMat); vmRim.position.set(vmCx, vmCy, sZ0 - 0.002); vmG.add(vmRim);
      realView.add(vmG);
      const vmHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 2.22), Z.poolMat);
      vmHalo.position.set(vmCx, vmCy, sZ0 - 0.008); vmHalo.rotation.y = Math.PI; Z.group.add(noPick(vmHalo));

      // 4) BANQUETA DESCALZADOR BAJO VENTANA V5 + CORTINA ROLLER SCREEN (x 12.44..12.80, z 6.81..7.51 · libre de puerta P2)
      const vBenchG = new THREE.Group();
      tagInfo(vBenchG, {
        name: 'Banqueta Descalzador Tapizada bajo Ventana V5', cat: 'Mobiliario · Vestidor',
        w: 0.70, h: 0.45, d: 0.36, y0: 0, y1: 0.45,
        notes: [
          'Banqueta compacta 70 × 36 × 45 cm ubicada bajo ventana V5 (antepecho +1,05 m)',
          '100 % libre del barrido de la puerta P2 desde el dormitorio (termina en z = 7,65 m)',
          'Estructura metálica negra mate + estante inferior en nogal + asiento tapizado bouclé piedra'
        ]
      });
      const bx0 = 12.44, bw = 0.36, bz0 = 6.81, bd = 0.70;
      for (const lx of [bx0 + 0.015, bx0 + bw - 0.015]) for (const lz of [bz0 + 0.015, bz0 + bd - 0.015]) {
        block(vBenchG, vBlackMat, [lx - 0.010, lz - 0.010, 0.020, 0.020, 0, 0.37], 0.3);
      }
      block(vBenchG, vBlackMat, [bx0 + 0.005, bz0 + 0.005, bw - 0.01, bd - 0.01, 0.355, 0.375], 0.4);
      block(vBenchG, vWalnutMat, [bx0 + 0.02, bz0 + 0.02, bw - 0.04, bd - 0.04, 0.14, 0.16], 0.6);
      block(vBenchG, vBoucleMat, [bx0 + 0.005, bz0 + 0.005, bw - 0.01, bd - 0.01, 0.375, 0.45], 0.5);
      realView.add(vBenchG);
      // Roller Screen blind neatly tucked inside West window V5 (z 6.843..7.493, y 1.05..2.25): its own card, it belongs to the window
      const vRollerG = new THREE.Group();
      tagInfo(vRollerG, {
        name: 'Cortina Roller Screen (Ventana V5)', cat: 'Textiles · Vestidor',
        w: 0.635, h: 0.29, d: 0.045, y0: 1.955, y1: 2.248,
        notes: ['Cofre negro mate dentro del vano de V5 (+2,21 m) · tela screen gris cálido recogida hasta +1,96 m', 'Filtra el sol de la tarde (ventana Oeste) sin sobresalir del vano']
      });
      block(vRollerG, vBlackMat, [12.395, 6.850, 0.045, 0.635, 2.205, 2.248], 0.3);
      const rollerDrop = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.24, 0.625), vScreenMat);
      rollerDrop.position.set(12.412, 2.08, 7.168); vRollerG.add(rollerDrop);
      block(vRollerG, vBlackMat, [12.408, 6.855, 0.012, 0.625, 1.955, 1.970], 0.3);
      realView.add(vRollerG);

      // 5) ALFOMBRA PASILLO CENTRAL TEJIDO BOUCLÉ (x 13.06..14.94, z 6.82..7.58 · 1,88 × 0,76 m)
      const rugG = new THREE.Group();
      tagInfo(rugG, {
        name: 'Alfombra Pasillo Vestidor (Lino / Bouclé 1,88 × 0,76 m)', cat: 'Textiles · Vestidor',
        w: 1.88, h: 0.012, d: 0.76, y0: 0, y1: 0.012,
        notes: ['Alfombra pasillo tejido plano bouclé gris piedra cálido (1,88 × 0,76 m)', 'Aporta calidez al pisar descalzo entre los frentes de placard y el acceso al baño']
      });
      rug(rugG, vRugMat, [13.06, 6.82, 1.88, 0.76]);
      realView.add(rugG);

      // 6) PERFIL LINEAL LED EMPOTRADO EN CIELORRASO (1,80 m · 18 W · CRI 95) + LUZ DE AMBIENTE CON SOMBRAS
      const vestG = new THREE.Group();
      tagInfo(vestG, {
        name: 'Perfil Lineal LED Empotrado + Tiras Interiores (Vestidor)', cat: 'Iluminación · Vestidor',
        w: 1.80, h: 0.03, d: 0.055, y0: H - 0.03, y1: H,
        notes: [
          'Perfil aluminio negro empotrado 1,80 m centrado en pasillo (18 W · ~1750 lm · CRI 95)',
          'Tiras LED verticales empotradas en todos los módulos de placard (14 W) + halo espejo (4 W)',
          'Total 36 W LED · ~320 lx reales para fidelidad cromática en prendas'
        ]
      });
      const vFrame = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.025, 0.055), fixMat); vFrame.position.set(13.86, H - 0.012, 7.20); vestG.add(vFrame);
      const vLens = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.012, 0.042), Z.lensMat); vLens.position.set(13.86, H - 0.025, 7.20); vestG.add(vLens);
      realView.add(vestG);
      const vPool = new THREE.Mesh(poolGeo, Z.poolMat); vPool.position.set(13.86, 0.02, 7.20); vPool.scale.set(2.4, 1, 1.45);
      Z.group.add(noPick(vPool));
      addZoneLight('vestidor', 13.86, 2.28, 7.20, 1.05, 5.2);
    }

