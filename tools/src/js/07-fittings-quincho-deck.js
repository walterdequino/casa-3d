  rng('quincho-deck');
  // ---- realistic view: fixed fittings the plan draws (footprints from the sheet; heights and finishes after the owner's renders) ----
  {
    const F = D.fittings, BLACK = 0x0c0d0e;          // linear tints / shared constants
    const under = Math.min(...D.roof.map(r => r[4]));                                   // underside of the quincho roof (+2.56 m)
    const [cx, cz, cw, cd] = F.counter, [gx, gz, gw, gd] = F.grill, [fx, fz, fr] = F.flue;

    const addPickBox = (x, z, w, d, y0, y1, info) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, d), pickMat);
      m.position.set(x + w / 2, (y0 + y1) / 2, z + d / 2);
      tagInfo(m, info); realView.add(m); return m;
    };
    const metal = new THREE.MeshStandardMaterial({ color: BLACK, roughness: 0.45, metalness: 0.68, envMapIntensity: 1.35 });
    const piece = (geometry, material, x, y, z, parent = realView) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // ---- Quincho architectural PBR materials & procedural textures ----
    const [qFireBrickTex, qFireBrickNorm] = (() => {
      const s = 256, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
      gc.fillStyle = '#382a22'; gc.fillRect(0, 0, s, s);                                // dark refractory mortar joints
      gh.fillStyle = '#343434'; gh.fillRect(0, 0, s, s);
      const rows = 8, cols = 4, rh = s / rows, cwB = s / cols, jt = 3;
      const tones = ['#a8643e', '#b67149', '#995836', '#c07e54', '#8f5232', '#ad6a43'];
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cwB / 2);
        for (let c = -1; c <= cols; c++) {
          const bx = c * cwB + off + jt * 0.5, by = r * rh + jt * 0.5;
          const bw = cwB - jt, bh = rh - jt;
          gc.fillStyle = tones[(r * 7 + c * 3 + 11) % tones.length];
          gc.fillRect(bx, by, bw, bh);
          gh.fillStyle = '#c8c8c8';
          gh.fillRect(bx, by, bw, bh);
        }
      }
      mottle(gc, 420, ['#4d3020', '#d6996c', '#2b1f19'], [4, 18], [0.08, 0.22], true);  // fire-brick mineral speckles & patina
      const soot = gc.createLinearGradient(0, 0, 0, s);
      soot.addColorStop(0, 'rgba(22,16,12,0.42)');
      soot.addColorStop(0.45, 'rgba(22,16,12,0.10)');
      soot.addColorStop(1, 'rgba(22,16,12,0.0)');
      gc.fillStyle = soot; gc.fillRect(0, 0, s, s);
      return [texture(cc, true, true), toNormal(ch, 2.2)];
    })();
    const qCoolerDispTex = (() => {
      const [c, g] = sheet(128, 40);
      g.fillStyle = '#090c10'; g.fillRect(0, 0, 128, 40);
      g.fillStyle = '#7ad8ff'; g.font = 'bold 24px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('04°C', 64, 21);
      return texture(c, false, true);
    })();
    const qMicroMat     = new THREE.MeshStandardMaterial({ map: stuccoTex, normalMap: stuccoNorm, normalScale: new THREE.Vector2(0.45, 0.45), color: 0x2a2c30, roughness: 0.72, metalness: 0.06, envMapIntensity: 0.72 });
    const qGraniteMat   = new THREE.MeshStandardMaterial({ color: 0x161719, roughness: 0.22, metalness: 0.08, envMapIntensity: 1.40 });
    const qFireBrickMat = new THREE.MeshStandardMaterial({ map: qFireBrickTex, normalMap: qFireBrickNorm, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.88, envMapIntensity: 0.45 });
    const qWalnutMat    = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.50, 0.50), color: 0x6b4b32, roughness: 0.48, envMapIntensity: 0.85 });
    const qWalnutDkMat  = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.50, 0.50), color: 0x4b3220, roughness: 0.54, envMapIntensity: 0.75 });
    const qIronMat      = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.36, metalness: 0.82, envMapIntensity: 1.45 });
    const qSteelMat     = new THREE.MeshStandardMaterial({ color: 0xb6bcc2, roughness: 0.22, metalness: 0.90, envMapIntensity: 1.70 });
    const qSinkMat      = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.28, metalness: 0.78, envMapIntensity: 1.45 });
    const qSmokeGlMat   = new THREE.MeshStandardMaterial({ color: 0x1c2229, roughness: 0.06, metalness: 0.22, transparent: true, opacity: 0.44, side: THREE.DoubleSide, envMapIntensity: 1.85 });
    const qCoolerDispMat= new THREE.MeshStandardMaterial({ map: qCoolerDispTex, emissive: 0x4cc4ff, emissiveMap: qCoolerDispTex, emissiveIntensity: 0.85, roughness: 0.2 });
    const qEmberMat     = new THREE.MeshStandardMaterial({ color: 0x28120c, emissive: 0xd93f0b, emissiveIntensity: 0.55, roughness: 0.88 });
    const qLogBarkMat   = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.90 });
    const qLogEndMat    = new THREE.MeshStandardMaterial({ color: 0xa6784c, roughness: 0.82 });
    const qCharcoalMat  = new THREE.MeshStandardMaterial({ color: 0x2d3035, roughness: 0.90, envMapIntensity: 0.40 });
    const qCeramicBlkMat= new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.32, metalness: 0.08, envMapIntensity: 1.15 });
    const qGlassClrMat  = new THREE.MeshStandardMaterial({ color: 0xeaf2f7, roughness: 0.05, metalness: 0.10, transparent: true, opacity: 0.36, envMapIntensity: 1.90 });
    const qWineMat      = new THREE.MeshStandardMaterial({ color: 0x4e0b18, roughness: 0.12, envMapIntensity: 1.45 });
    const qBottleGrnMat = new THREE.MeshStandardMaterial({ color: 0x1a381e, roughness: 0.14, metalness: 0.08, envMapIntensity: 1.60 });
    const qBottleAmbMat = new THREE.MeshStandardMaterial({ color: 0x6b3812, roughness: 0.15, metalness: 0.08, envMapIntensity: 1.55 });
    const qCanGoldMat   = new THREE.MeshStandardMaterial({ color: 0xc99c3c, roughness: 0.26, metalness: 0.82, envMapIntensity: 1.50 });

    // ---- 1. ASADOR / PARRILLA ARQUITECTÓNICA (F.grill: x 15.30..17.55, z 20.51..21.30, y 0..2.56) ----
    {
      const grillG = new THREE.Group();
      // Outer graphite microcement body (wraps thin masonry partition at x=15.30..15.357 cleanly with -0.004 m offset)
      block(grillG, qMicroMat, [gx - 0.004, gz, gw + 0.004, gd, 0, 0.08], 1.1);                     // plinth
      block(grillG, qMicroMat, [gx - 0.004, gz, 0.124, gd, 0.08, 1.75], 1.1);                       // left cheek
      block(grillG, qMicroMat, [gx + gw - 0.12, gz, 0.12, gd, 0.08, 1.75], 1.1);                    // right cheek
      block(grillG, qMicroMat, [gx + 0.12, gz, gw - 0.24, 0.08, 0.08, 0.84], 1.1);                  // lower back
      block(grillG, qMicroMat, [gx - 0.004, gz, gw + 0.004, gd, 1.75, under], 1.1);                 // full-height hood up to +2.56 m
      // Basalt hearth ledge (+1.5 cm proud front lip) & slim black iron hood valence
      block(grillG, qGraniteMat, [gx - 0.004, gz, gw + 0.004, gd + 0.015, 0.84, 0.90], 0.9);
      block(grillG, qIronMat, [gx - 0.004, gz + gd - 0.012, gw + 0.004, 0.018, 1.744, 1.774], 0.6);

      // Refractory fire-brick firebox interior (floor, back wall, left & right inner cheeks)
      block(grillG, qFireBrickMat, [gx + 0.12, gz + 0.02, gw - 0.24, gd - 0.05, 0.90, 0.935], 0.65);
      block(grillG, qFireBrickMat, [gx + 0.12, gz + 0.02, gw - 0.24, 0.07, 0.935, 1.75], 0.65);
      block(grillG, qFireBrickMat, [gx + 0.12, gz + 0.09, 0.05, gd - 0.13, 0.935, 1.75], 0.65);
      block(grillG, qFireBrickMat, [gx + gw - 0.17, gz + 0.09, 0.05, gd - 0.13, 0.935, 1.75], 0.65);

      // Argentine V-channel iron parrilla grate (left 72% of firebox: x 15.50..16.93) + grease channel + lifting crank wheel
      const grX0 = gx + 0.20, grW = 1.43, grZ0 = gz + 0.14, grZ1 = gz + gd - 0.12, grY = 1.015;
      block(grillG, qSteelMat, [grX0, grZ1 - 0.032, grW, 0.044, grY - 0.014, grY + 0.014], 0.5);    // front V-grease trough (grasera)
      block(grillG, qIronMat,  [grX0, grZ0, grW, 0.026, grY - 0.008, grY + 0.012], 0.5);            // rear rail
      block(grillG, qIronMat,  [grX0, grZ0, 0.022, grZ1 - grZ0, grY - 0.008, grY + 0.014], 0.5);    // left frame rail
      block(grillG, qIronMat,  [grX0 + grW - 0.022, grZ0, 0.022, grZ1 - grZ0, grY - 0.008, grY + 0.014], 0.5); // right frame rail
      const nBars = 18;
      for (let i = 0; i < nBars; i++) {
        const bx = grX0 + 0.045 + (grW - 0.09) * i / (nBars - 1);
        block(grillG, qIronMat, [bx - 0.009, grZ0 + 0.02, 0.018, grZ1 - grZ0 - 0.045, grY, grY + 0.016], 0.4);
      }
      // Side guide rails, lifting chains & front height-adjustment hand-crank wheel (volante)
      for (const gxRail of [grX0 + 0.01, grX0 + grW - 0.01]) {
        piece(new THREE.CylinderGeometry(0.007, 0.007, 0.78, 8), qIronMat, gxRail, 1.33, grZ1 - 0.01, grillG);
        piece(new THREE.CylinderGeometry(0.004, 0.004, 0.68, 6), qSteelMat, gxRail, 1.36, grZ1 - 0.01, grillG);
      }
      piece(new THREE.CylinderGeometry(0.011, 0.011, grW + 0.14, 10).rotateZ(Math.PI / 2), qIronMat, grX0 + grW / 2 - 0.04, 1.70, grZ1 - 0.01, grillG);
      const wheelG = new THREE.Group();
      wheelG.position.set(gx + 0.06, 1.40, gz + gd + 0.032);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 10, 24), qIronMat); wheelG.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 12).rotateX(Math.PI / 2), qIronMat); wheelG.add(hub);
      for (let k = 0; k < 4; k++) {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6), qIronMat);
        sp.rotation.z = k * Math.PI / 4; wheelG.add(sp);
      }
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.065, 10).rotateX(Math.PI / 2), qWalnutMat);
      grip.position.set(0.115, 0, 0.035); wheelG.add(grip);
      grillG.add(wheelG);

      // Iron Brasero / Fogonero in right sector of firebox (x 17.00..17.34, z 20.66..21.14) + subtle glowing embers & wood
      const brX0 = gx + gw - 0.55, brZ0 = gz + 0.16, brW = 0.34, brD = 0.46;
      for (const [lx, lz] of [[brX0, brZ0], [brX0 + brW - 0.018, brZ0], [brX0, brZ0 + brD - 0.018], [brX0 + brW - 0.018, brZ0 + brD - 0.018]]) {
        block(grillG, qIronMat, [lx, lz, 0.018, 0.018, 0.935, 1.29], 0.4);
      }
      for (const ry of [1.01, 1.275]) {
        block(grillG, qIronMat, [brX0, brZ0, brW, 0.016, ry, ry + 0.016], 0.4);
        block(grillG, qIronMat, [brX0, brZ0 + brD - 0.016, brW, 0.016, ry, ry + 0.016], 0.4);
        block(grillG, qIronMat, [brX0, brZ0, 0.016, brD, ry, ry + 0.016], 0.4);
        block(grillG, qIronMat, [brX0 + brW - 0.016, brZ0, 0.016, brD, ry, ry + 0.016], 0.4);
      }
      for (let i = 1; i <= 4; i++) {
        const bz = brZ0 + brD * i / 5;
        block(grillG, qIronMat, [brX0, bz - 0.006, 0.012, 0.012, 1.01, 1.28], 0.3);
        block(grillG, qIronMat, [brX0 + brW - 0.012, bz - 0.006, 0.012, 0.012, 1.01, 1.28], 0.3);
      }
      for (let i = 1; i <= 3; i++) {
        const bx = brX0 + brW * i / 4;
        block(grillG, qIronMat, [bx - 0.006, brZ0 + brD - 0.012, 0.012, 0.012, 1.01, 1.28], 0.3);
      }
      // Glowing charcoal bed & 2 firewood billets inside brasero
      block(grillG, qEmberMat, [brX0 + 0.03, brZ0 + 0.04, brW - 0.06, brD - 0.08, 0.94, 0.99], 0.4);
      block(grillG, qEmberMat, [brX0 + 0.04, brZ0 + 0.06, brW - 0.08, brD - 0.12, 1.025, 1.075], 0.4);
      for (const [ox, oy, rz] of [[-0.04, 1.11, 0.18], [0.05, 1.12, -0.22], [0.0, 1.17, 0.06]]) {
        const billet = piece(new THREE.CylinderGeometry(0.032, 0.036, 0.36, 10).rotateX(Math.PI / 2), qLogBarkMat, brX0 + brW / 2 + ox, oy, brZ0 + brD / 2, grillG);
        billet.rotation.z = rz;
      }

      // Lower bay split: left open quebracho firewood niche (leñero) + right matte-black double steel cabinet
      const divX = gx + 1.02;
      block(grillG, qMicroMat, [divX, gz + 0.08, 0.04, gd - 0.10, 0.08, 0.84], 0.8);                 // center divider
      // Stacked quebracho firewood logs in left niche (x 15.44..16.30, y 0.08..0.82)
      const logGeo = new THREE.CylinderGeometry(1, 1, 0.54, 10).rotateX(Math.PI / 2);
      const logMats = [qLogBarkMat, qLogEndMat, qLogEndMat];
      const logRows = [
        { y: 0.14, r: 0.056, xs: [0.18, 0.30, 0.42, 0.54, 0.66, 0.78, 0.90] },
        { y: 0.245, r: 0.052, xs: [0.23, 0.34, 0.46, 0.58, 0.70, 0.82] },
        { y: 0.345, r: 0.050, xs: [0.19, 0.31, 0.43, 0.55, 0.67, 0.79, 0.90] },
        { y: 0.445, r: 0.048, xs: [0.24, 0.36, 0.48, 0.60, 0.72, 0.83] },
        { y: 0.540, r: 0.046, xs: [0.20, 0.32, 0.44, 0.56, 0.68, 0.80] },
        { y: 0.630, r: 0.044, xs: [0.26, 0.38, 0.50, 0.62, 0.74] },
      ];
      for (const row of logRows) {
        for (const ox of row.xs) {
          const lm = new THREE.Mesh(logGeo, logMats);
          lm.scale.set(row.r, row.r * 0.94, 1);
          lm.position.set(gx + ox, row.y, gz + 0.44);
          lm.castShadow = lm.receiveShadow = true;
          grillG.add(lm);
        }
      }
      // Right double steel cabinet doors (x 16.36..17.43, y 0.08..0.84) with vertical matte-black handles
      const cabX0 = divX + 0.04, cabW = (gx + gw - 0.12) - cabX0, doorW = cabW / 2 - 0.008;
      block(grillG, qIronMat, [cabX0, gz + gd - 0.045, doorW, 0.024, 0.095, 0.828], 0.6);
      block(grillG, qIronMat, [cabX0 + doorW + 0.016, gz + gd - 0.045, doorW, 0.024, 0.095, 0.828], 0.6);
      for (const hx of [cabX0 + doorW - 0.036, cabX0 + doorW + 0.052]) {
        block(grillG, qSteelMat, [hx, gz + gd - 0.018, 0.014, 0.022, 0.48, 0.76], 0.3);
      }
      noPick(grillG);
      realView.add(grillG);
    }

    // ---- 2. MESADA WET BAR, BACHA PVD, CAVA DE BEBIDAS 60 CM Y ESTANTE FLOTANTE (F.counter: x 13.55..15.30, z 20.51..21.30) ----
    {
      const barG = new THREE.Group();
      const bx0 = cx + 0.005, bx1 = cx + cw - 0.005, bw = bx1 - bx0;                                // x 13.555..15.295 (1.74 m)
      // Continuous dark honed granite backsplash on North wall (y 0.90..1.72, tracked with walls)
      trackWall(block(realView, qGraniteMat, [bx0, cz + 0.002, bw, 0.016, 0.90, 1.72], 0.9, {
        name: 'Salpicadero Granito Negro Mate (Quincho)', cat: 'Revestimiento · Quincho', w: bw, h: 0.82, d: 0.016, y0: 0.90, y1: 1.72,
        notes: ['Revestimiento continuo en granito negro mate sobre muro Norte', 'Acompaña zona húmeda de bacha y estante flotante LED']
      }));

      // Recessed black toe-kick plinth (y 0..0.08)
      block(barG, qIronMat, [bx0, cz + 0.02, bw, cd - 0.07, 0, 0.08], 0.8);

      // Left under-sink dark walnut cabinet (x 13.555..14.52) with 2 flush doors + black Gola channel
      const cabLW = 0.965;
      block(barG, qWalnutDkMat, [bx0, cz + 0.01, cabLW, cd - 0.032, 0.08, 0.86], 0.8);
      for (let i = 0; i < 2; i++) {
        const dx = bx0 + 0.006 + i * (cabLW / 2);
        block(barG, qWalnutMat, [dx, cz + cd - 0.024, cabLW / 2 - 0.010, 0.022, 0.086, 0.824], 0.7);
      }
      block(barG, qIronMat, [bx0, cz + cd - 0.034, cabLW, 0.030, 0.826, 0.860], 0.5);               // Gola recessed finger pull
      // Right walnut filler panel (x 15.16..15.295) beside built-in beverage cooler
      block(barG, qWalnutMat, [15.16, cz + 0.01, bx1 - 15.16, cd - 0.012, 0.08, 0.86], 0.7);

      // Countertop honed black granite slab (y 0.86..0.90) split cleanly around undermount sink cutout (x 13.85..14.41, z 20.67..21.07)
      const skX0 = 13.85, skX1 = 14.41, skZ0 = 20.67, skZ1 = 21.07;
      block(barG, qGraniteMat, [bx0, cz, skX0 - bx0, cd, 0.86, 0.90], 0.9);                         // left of sink
      block(barG, qGraniteMat, [skX1, cz, bx1 - skX1, cd, 0.86, 0.90], 0.9);                        // right of sink (over cava)
      block(barG, qGraniteMat, [skX0, cz, skX1 - skX0, skZ0 - cz, 0.86, 0.90], 0.9);                // back strip behind sink
      block(barG, qGraniteMat, [skX0, skZ1, skX1 - skX0, (cz + cd) - skZ1, 0.86, 0.90], 0.9);       // front strip before sink

      // Undermount black PVD sink (56 × 40 × 18 cm) + tall matte-black gooseneck monocomando faucet
      block(barG, qSinkMat, [skX0, skZ0, skX1 - skX0, skZ1 - skZ0, 0.69, 0.705], 0.4);              // bottom
      block(barG, qSinkMat, [skX0, skZ0, 0.014, skZ1 - skZ0, 0.705, 0.86], 0.4);                    // left wall
      block(barG, qSinkMat, [skX1 - 0.014, skZ0, 0.014, skZ1 - skZ0, 0.705, 0.86], 0.4);            // right wall
      block(barG, qSinkMat, [skX0, skZ0, skX1 - skX0, 0.014, 0.705, 0.86], 0.4);                    // back wall
      block(barG, qSinkMat, [skX0, skZ1 - 0.014, skX1 - skX0, 0.014, 0.705, 0.86], 0.4);            // front wall
      piece(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 16), qSteelMat, (skX0 + skX1) / 2, 0.708, (skZ0 + skZ1) / 2, barG); // drain
      const fX = 14.13, fZ = 20.60;
      piece(new THREE.CylinderGeometry(0.024, 0.028, 0.04, 14), qIronMat, fX, 0.92, fZ, barG);      // faucet base
      piece(new THREE.CylinderGeometry(0.012, 0.014, 0.28, 12), qIronMat, fX, 1.07, fZ, barG);      // tall riser
      const spoutArch = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.010, 10, 18, Math.PI), qIronMat);
      spoutArch.rotation.y = Math.PI / 2; spoutArch.position.set(fX, 1.21, fZ + 0.095); barG.add(spoutArch);
      piece(new THREE.CylinderGeometry(0.010, 0.012, 0.055, 10), qIronMat, fX, 1.185, fZ + 0.19, barG); // aerator tip
      piece(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 8).rotateZ(Math.PI / 2), qIronMat, fX + 0.045, 0.96, fZ, barG); // lever
      noPick(barG);
      realView.add(barG);

      // Built-in 60 cm Beverage & Wine Cooler / Cava de Bebidas (x 14.54..15.14, z 20.58..21.29, y 0.08..0.855)
      const cavaG = new THREE.Group();
      const cvX0 = 14.54, cvW = 0.60, cvZ0 = 20.60, cvZ1 = 21.28, cvY0 = 0.085, cvY1 = 0.855;
      tagInfo(cavaG, {
        name: 'Cava / Enfriador de Bebidas Empotrable 60 cm', cat: 'Equipamiento · Quincho', w: cvW, h: cvY1 - cvY0, d: cvZ1 - cvZ0, y0: cvY0, y1: cvY1,
        notes: ['Capacidad ~120 latas + 18 botellas · Rango 2°C – 12°C (display digital 04°C)', 'Puerta de vidrio doble templado ahumado + marco aluminio negro mate', 'Estantes metálicos con frente de madera e iluminación interior LED cálida']
      });
      block(cavaG, qIronMat, [cvX0, cvZ0, cvW, cvZ1 - cvZ0 - 0.03, cvY0, cvY1], 0.5);               // insulated cabinet shell
      block(cavaG, qCeramicBlkMat, [cvX0 + 0.03, cvZ0 + 0.03, cvW - 0.06, cvZ1 - cvZ0 - 0.08, cvY0 + 0.03, cvY1 - 0.05], 0.5); // dark interior cavity
      // Door perimeter aluminum frame (2.8 cm) + smoked glass pane + left vertical bar handle + digital display header
      const fT = 0.028;
      block(cavaG, qIronMat, [cvX0, cvZ1 - 0.028, cvW, 0.028, cvY1 - 0.062, cvY1], 0.4);            // top frame + display fascia
      block(cavaG, qIronMat, [cvX0, cvZ1 - 0.028, cvW, 0.028, cvY0, cvY0 + fT], 0.4);               // bottom frame
      block(cavaG, qIronMat, [cvX0, cvZ1 - 0.028, fT, 0.028, cvY0 + fT, cvY1 - 0.062], 0.4);        // left stile
      block(cavaG, qIronMat, [cvX0 + cvW - fT, cvZ1 - 0.028, fT, 0.028, cvY0 + fT, cvY1 - 0.062], 0.4); // right stile
      block(cavaG, qSmokeGlMat, [cvX0 + fT, cvZ1 - 0.018, cvW - fT * 2, 0.008, cvY0 + fT, cvY1 - 0.062], 0.5); // smoked glass
      block(cavaG, qCoolerDispMat, [cvX0 + cvW / 2 - 0.055, cvZ1 - 0.002, 0.11, 0.005, cvY1 - 0.048, cvY1 - 0.016], 0.2); // 04°C LED screen
      block(cavaG, qIronMat, [cvX0 + 0.012, cvZ1 + 0.004, 0.014, 0.026, cvY0 + 0.16, cvY1 - 0.12], 0.3); // vertical handle
      // 3 interior shelves with chilled craft beer cans & wine bottles visible behind smoked glass
      for (const sy of [0.26, 0.46, 0.65]) {
        block(cavaG, qSteelMat, [cvX0 + 0.036, cvZ0 + 0.06, cvW - 0.072, cvZ1 - cvZ0 - 0.13, sy, sy + 0.010], 0.4);
        block(cavaG, qWalnutMat, [cvX0 + 0.036, cvZ1 - 0.075, cvW - 0.072, 0.018, sy - 0.004, sy + 0.014], 0.3);
      }
      // Top shelf: chilled cans; middle shelf: craft beer bottles; bottom shelf: horizontal wine bottles
      for (let i = 0; i < 6; i++) {
        const bx = cvX0 + 0.09 + i * 0.084;
        piece(new THREE.CylinderGeometry(0.028, 0.028, 0.115, 10), i % 2 ? qCanGoldMat : qSteelMat, bx, 0.718, cvZ1 - 0.14, cavaG);
      }
      for (let i = 0; i < 5; i++) {
        const bx = cvX0 + 0.11 + i * 0.095;
        const bm = i % 2 ? qBottleAmbMat : qBottleGrnMat;
        piece(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 10), bm, bx, 0.530, cvZ1 - 0.15, cavaG);
        piece(new THREE.CylinderGeometry(0.011, 0.014, 0.06, 8), bm, bx, 0.610, cvZ1 - 0.15, cavaG);
      }
      for (let i = 0; i < 4; i++) {
        const bx = cvX0 + 0.12 + i * 0.115;
        piece(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 12).rotateX(Math.PI / 2), qBottleGrnMat, bx, 0.31, cvZ1 - 0.20, cavaG);
      }
      realView.add(cavaG);

      // Floating walnut & black-iron upper shelf (x 13.62..15.20, y 1.66..1.70) + BBQ utensil rail & styling
      const shG = new THREE.Group();
      tagInfo(shG, {
        name: 'Estante Flotante de Nogal con Barral y LED', cat: 'Equipamiento · Quincho', w: 1.58, h: 0.22, d: 0.27, y0: 1.52, y1: 1.98,
        notes: ['Madera nogal macizo (4 cm) con ménsulas de hierro negro mate', 'Barral portautensilios con pinza, pala y atizador de asador', 'Tira LED cálida integrada en cara inferior iluminando mesada']
      });
      block(shG, qWalnutMat, [13.62, cz + 0.02, 1.58, 0.26, 1.66, 1.70], 0.8);
      for (const sbx of [13.80, 15.00]) {
        block(shG, qIronMat, [sbx, cz + 0.02, 0.024, 0.014, 1.54, 1.66], 0.3);
        block(shG, qIronMat, [sbx, cz + 0.02, 0.024, 0.23, 1.646, 1.66], 0.3);
      }
      // Utensil hanging bar (x 14.42..15.12, y 1.54) + 3 hanging black/steel BBQ tools
      piece(new THREE.CylinderGeometry(0.008, 0.008, 0.70, 10).rotateZ(Math.PI / 2), qIronMat, 14.77, 1.55, cz + 0.065, shG);
      for (const [ux, uLen] of [[14.56, 0.34], [14.77, 0.38], [14.98, 0.36]]) {
        piece(new THREE.CylinderGeometry(0.005, 0.005, uLen, 6), qSteelMat, ux, 1.55 - uLen / 2, cz + 0.065, shG);
        block(shG, qWalnutDkMat, [ux - 0.011, cz + 0.056, 0.022, 0.018, 1.44, 1.53], 0.2);
      }
      // Shelf styling: leaning solid-wood carving board, 4 wine glasses, ceramic canisters
      const boardLean = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.022), qWalnutDkMat);
      boardLean.position.set(13.86, 1.815, cz + 0.09); boardLean.rotation.x = -0.22; boardLean.castShadow = true; shG.add(boardLean);
      for (const gxCup of [14.22, 14.33, 14.44, 14.55]) {
        piece(new THREE.CylinderGeometry(0.028, 0.028, 0.005, 12), qGlassClrMat, gxCup, 1.703, cz + 0.16, shG);
        piece(new THREE.CylinderGeometry(0.003, 0.003, 0.075, 8), qGlassClrMat, gxCup, 1.743, cz + 0.16, shG);
        piece(new THREE.CylinderGeometry(0.032, 0.018, 0.085, 12), qGlassClrMat, gxCup, 1.820, cz + 0.16, shG);
      }
      piece(new THREE.CylinderGeometry(0.048, 0.048, 0.13, 14), qCeramicBlkMat, 14.88, 1.765, cz + 0.15, shG);
      piece(new THREE.CylinderGeometry(0.042, 0.042, 0.10, 14), qCeramicBlkMat, 15.02, 1.750, cz + 0.16, shG);
      realView.add(shG);
    }

    // Click-to-inspect pick boxes for counter & grill
    addPickBox(cx, cz, cw, cd, 0, 0.90, {
      name: 'Mesada Wet Bar Quincho (Granito Negro)', cat: 'Equipamiento · Quincho', w: cw, h: 0.90, d: cd, y0: 0, y1: 0.90,
      notes: ['Tapa de granito negro mate con salpicadero continuo (+1,72 m)', 'Bacha bajo mesada negro PVD (56 × 40 cm) + monocomando pico alto', 'Bajo mesada en nogal con perfil Gola + Cava de bebidas empotrada 60 cm']
    });
    addPickBox(gx, gz, gw, gd, 0, under, {
      name: 'Asador / Parrilla Arquitectónica con Campana', cat: 'Equipamiento · Quincho', w: gw, h: under, d: gd, y0: 0, y1: under,
      notes: [`Microcemento grafito mate hasta cielorraso (+2,56 m) · Boca útil ${(gw - 0.24).toFixed(2).replace('.', ',')} × 0,85 m`, 'Interior ladrillo refractario · Parrilla en V con volante regulable y brasero', 'Leñero inferior con quebracho + gabinete doble en acero negro mate · LED bajo campana']
    });

    // Flue / Tiraje circular Ø 30 cm up to +4.21 m
    const flueG = new THREE.Group();
    tagInfo(flueG, { name: 'Conducto / Tiraje Asador', cat: 'Equipamiento · Quincho', w: fr * 2, h: 4.21 - under, d: fr * 2, y0: under, y1: 4.21, notes: [`Diámetro de conducto: ${(fr * 200).toFixed(0)} mm`, 'Sombrerete metálico anti-lluvia a +4,21 m'] });
    const pipe = (radius, y0, y1) => piece(new THREE.CylinderGeometry(radius, radius, y1 - y0, 24), metal, fx, (y0 + y1) / 2, fz, flueG);
    pipe(fr, under, 4.1); pipe(fr * 0.4, 4.1, 4.17); pipe(fr * 1.5, 4.17, 4.21);
    realView.add(flueG);

    // ---- 3. ISLA WATERFALL DE MÁRMOL CALACATTA + FRENTE VARILLADO + 2 BANQUETAS DE DISEÑO (F.island: x 14.75..16.35, z 22.29..23.00) ----
    const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, color: 0xf7f6f2, roughness: 0.16, metalness: 0.03, envMapIntensity: 1.55 });
    const [ix, iz, iw, id] = F.island;
    const islandG = new THREE.Group();
    tagInfo(islandG, {
      name: 'Isla Waterfall de Mármol Calacatta', cat: 'Equipamiento · Quincho', w: iw, h: 0.90, d: id, y0: 0, y1: 0.90,
      notes: ['Tapa y laterales waterfall en mármol Calacatta veteado (6 cm)', 'Retranqueo de piernas (24 cm) revestido en nogal varillado vertical + LED oculto', 'Guardado oculto en cara Norte frente al asador · 2 colgantes LED arriba']
    });
    block(islandG, marbleMat, [ix, iz, iw, id, 0.84, 0.90], 0.8);                                   // waterfall top
    block(islandG, marbleMat, [ix, iz, 0.06, id, 0, 0.84], 0.8);                                    // west waterfall leg
    block(islandG, marbleMat, [ix + iw - 0.06, iz, 0.06, id, 0, 0.84], 0.8);                        // east waterfall leg
    block(islandG, qMicroMat, [ix + 0.06, iz + 0.015, iw - 0.12, id - 0.275, 0, 0.84], 0.8);        // cabinet core
    // Vertical walnut slatted cladding on South knee-recess face (z = iz + id - 0.26 .. iz + id - 0.24)
    const islSlats = 26;
    for (let i = 0; i < islSlats; i++) {
      const sx = ix + 0.075 + (iw - 0.175) * i / (islSlats - 1);
      block(islandG, qWalnutMat, [sx, iz + id - 0.26, 0.032, 0.022, 0.04, 0.84], 0.7);
    }
    // Flush matte-black cabinet doors on North face (facing grill)
    for (let i = 0; i < 3; i++) {
      const dwI = (iw - 0.14) / 3;
      block(islandG, qIronMat, [ix + 0.07 + i * dwI + 0.004, iz, dwI - 0.008, 0.016, 0.08, 0.82], 0.6);
    }
    // Subtle island styling: solid-wood carving board + knife + black ceramic bowl + 2 Malbec wine glasses
    block(islandG, qWalnutMat, [ix + 0.24, iz + 0.22, 0.42, 0.26, 0.90, 0.926], 0.5);               // carving board
    block(islandG, qSteelMat,  [ix + 0.34, iz + 0.34, 0.18, 0.028, 0.926, 0.932], 0.3);             // knife blade
    block(islandG, qWalnutDkMat,[ix + 0.52, iz + 0.343, 0.10, 0.022, 0.926, 0.942], 0.3);           // knife handle
    piece(new THREE.CylinderGeometry(0.11, 0.07, 0.065, 20), qCeramicBlkMat, ix + 0.95, 0.932, iz + 0.28, islandG); // matte ceramic bowl
    for (const [wx, wz] of [[ix + 1.24, iz + 0.42], [ix + 1.35, iz + 0.34]]) {
      piece(new THREE.CylinderGeometry(0.032, 0.032, 0.005, 14), qGlassClrMat, wx, 0.903, wz, islandG);
      piece(new THREE.CylinderGeometry(0.0035, 0.0035, 0.085, 8), qGlassClrMat, wx, 0.948, wz, islandG);
      piece(new THREE.CylinderGeometry(0.036, 0.020, 0.092, 14), qGlassClrMat, wx, 1.032, wz, islandG);
      piece(new THREE.CylinderGeometry(0.029, 0.019, 0.038, 12), qWineMat, wx, 1.012, wz, islandG);
    }
    realView.add(islandG);

    // Shared materials & helpers expected by Deck and Master Bedroom code below
    const shell = new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.7, side: THREE.DoubleSide });
    const cushion = new THREE.MeshStandardMaterial({ color: 0x6e7175, roughness: 0.9 });
    const wood = new THREE.MeshStandardMaterial({ color: 0xa48a66, roughness: 0.6 });
    const set = (x, z, turn) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; realView.add(g); return g; };
    const legs = (parent, spread, height, n) => {
      for (let i = 0; i < n; i++) piece(new THREE.CylinderGeometry(0.012, 0.012, height, 6), metal, Math.cos(i / n * 6.283 + 0.4) * spread, height / 2, Math.sin(i / n * 6.283 + 0.4) * spread, parent);
    };

    // 2 Designer High Bar Stools tucked cleanly at South overhang (z = 23.06, rear back <= 23.23)
    for (const sx of [ix + iw * 0.28, ix + iw * 0.72]) {
      const st = set(sx, iz + id + 0.06, Math.PI);
      tagInfo(st, {
        name: 'Banqueta Alta de Diseño (Isla Quincho)', cat: 'Mobiliario · Quincho', w: 0.38, h: 0.85, d: 0.36, y0: 0, y1: 0.85,
        notes: ['Estructura tubular acero negro mate con apoyapiés perimetral', 'Asiento tapizado bouclé carbón (+65 cm) y respaldo curvo ergonómico', 'Acomodadas bajo voladizo Sur de isla Calacatta']
      });
      for (const [lx, lz] of [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]) {
        piece(new THREE.CylinderGeometry(0.011, 0.009, 0.635, 8), qIronMat, lx, 0.318, lz, st);
      }
      // Footrest perimeter bars at y = 0.21
      piece(new THREE.BoxGeometry(0.31, 0.016, 0.016), qIronMat, 0, 0.21, 0.14, st);
      piece(new THREE.BoxGeometry(0.31, 0.016, 0.016), qIronMat, 0, 0.21, -0.14, st);
      piece(new THREE.BoxGeometry(0.016, 0.016, 0.28), qIronMat, -0.15, 0.21, 0, st);
      piece(new THREE.BoxGeometry(0.016, 0.016, 0.28), qIronMat, 0.15, 0.21, 0, st);
      // Upholstered seat cushion & curved low ergonomic backrest
      piece(new THREE.BoxGeometry(0.38, 0.052, 0.35), qCharcoalMat, 0, 0.66, 0, st);
      const backArc = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.16, 18, 1, true, Math.PI * 0.68, Math.PI * 0.64), qCharcoalMat);
      backArc.material = qCharcoalMat.clone(); backArc.material.side = THREE.DoubleSide;
      backArc.position.set(0, 0.77, 0.02); backArc.castShadow = true; st.add(backArc);
      for (const bxPost of [-0.13, 0.13]) {
        piece(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 8), qIronMat, bxPost, 0.72, -0.155, st);
      }
    }

    // West side: the slab outside the corridor's sliding door, as a timber deck on a concrete basamento with a small table set.
    const [dx, dz, dw, dd] = F.deck, door = D.openings.find(o => o[7] === 'PV2'), zc = door ? door[1] + door[3] / 2 : dz + dd / 2;
    const base = Math.min(groundAt(dx, dz), groundAt(dx, dz + dd), groundAt(dx + dw, dz), groundAt(dx + dw, dz + dd)) - 0.5;
    noPick(block(realView, deckMat, [dx, dz, dw, dd, -0.14, 0], 1.35));
    if (base < -0.14) block(realView, basamentoMat, [dx + 0.02, dz + 0.02, dw - 0.04, dd - 0.04, base, -0.14], 1.45, {
      name: 'Basamento de Piedra bajo Deck', cat: 'Estructura · Exterior', w: dw - 0.04, h: -0.14 - base, d: dd - 0.04, y0: base, y1: -0.14,
      notes: ['Muro portante revestido en piedra serrana acompañando el desnivel natural']
    });
    for (const [z, turn] of [[zc - 1.0, 0], [zc + 1.05, Math.PI]]) {              // two tub chairs facing each other
      const c = set(dx + 0.8, z, turn);
      tagInfo(c, { name: 'Sillón Exterior Tipo Tub', cat: 'Mobiliario · Deck', w: 0.58, h: 0.80, d: 0.58, y0: 0, y1: 0.80, notes: ['Altura de asiento: 49 cm con almohadón tapizado', 'Respaldo envolvente apto intemperie'] });
      legs(c, 0.2, 0.4, 4);
      piece(new THREE.CylinderGeometry(0.27, 0.23, 0.07, 20), shell, 0, 0.42, 0, c);
      piece(new THREE.CylinderGeometry(0.23, 0.22, 0.04, 20), cushion, 0, 0.47, 0, c);
      piece(new THREE.CylinderGeometry(0.29, 0.26, 0.36, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), shell, 0, 0.62, 0, c);   // wrap-around back, open towards +z
    }
    for (const [x, z, radius, height, lbl] of [[dx + 0.95, zc - 0.1, 0.36, 0.45, 'Mesa Ratona Grande (Deck)'], [dx + 1.25, zc + 0.38, 0.26, 0.38, 'Mesa Ratona Auxiliar (Deck)']]) {   // nesting round tables
      const t = set(x, z, 0);
      tagInfo(t, { name: lbl, cat: 'Mobiliario · Deck', w: radius * 2, h: height, d: radius * 2, y0: 0, y1: height, notes: [`Tapa circular Ø ${(radius * 200).toFixed(0)} cm en madera maciza`, 'Base trípode metálica negra'] });
      legs(t, radius * 0.6, height, 3);
      piece(new THREE.CylinderGeometry(radius, radius, 0.03, 28), wood, 0, height, 0, t);
    }

    // Master bedroom ("DORMITORIO PRINCIPAL", inner x 12.42..17.04, z 8.47..12.44):
    // King bed 2.00 x 2.00 m against north wall + 55" OLED TV (LG C4 exact: 1.222 x 0.703 x 0.045 m) facing it on south wall.
    const bx = 15.10, nzWall = 8.472, szWall = 12.440;                                  // centered on solid wall span (clear of both P2 doors & V4 window)
    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 0.92 });
    const sheetMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.88 });
    const duvetMat = new THREE.MeshStandardMaterial({ color: 0xd9d3c7, roughness: 0.92 });
    const throwMat = new THREE.MeshStandardMaterial({ color: 0x8f7e6a, roughness: 0.95 });
    cloth('linen', fabricMat, sheetMat, duvetMat, throwMat);
    const wr = CASA_QUALITY.tier === 'low' ? 14 : 34;       // steps of the wrinkled pieces
    const oledBodyMat = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.35, metalness: 0.7 });
    const oledGlassMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.05, metalness: 0.25, envMapIntensity: 1.8 });
    // Headboard (2.16 x 1.15 x 0.08 m) + King sommier & mattress (exact 2.000 x 2.000 m, total height 0.60 m)
    const bedZ0 = nzWall + 0.08;
    const bedG = new THREE.Group();
    tagInfo(bedG, {
      name: 'Cama King Size (2,00 × 2,00 m)', cat: 'Mobiliario · Dormitorio Principal', w: 2.16, h: 1.15, d: 2.08, y0: 0, y1: 1.15,
      notes: ['Colchón y sommier King exacto: 2,00 × 2,00 m · Alto cama: 0,60 m', 'Respaldo tapizado: 2,16 × 1,15 × 0,08 m con tira LED indirecta 2700K', 'Distancia libre a pared de TV: ~1,89 m (circulación cómoda)']
    });
    const footMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.7 });
    soft(bedG, fabricMat, [bx - 1.08, nzWall, 2.16, 0.08, 0, 1.15], 1, 0.02, 0.006);  // upholstered headboard
    for (const [fxBed, fzBed] of [                                                  // recessed dark sommier feet
      [bx - 0.92, bedZ0 + 0.08], [bx + 0.86, bedZ0 + 0.08],
      [bx - 0.92, bedZ0 + 1.86], [bx + 0.86, bedZ0 + 1.86]
    ]) block(bedG, footMat, [fxBed, fzBed, 0.06, 0.06, 0, 0.08], 1);
    soft(bedG, fabricMat, [bx - 1.00, bedZ0, 2.00, 2.00, 0.08, 0.32], 1, 0.02, 0);   // sommier base (exact 2.00 x 2.00 m)
    soft(bedG, sheetMat,  [bx - 1.00, bedZ0, 2.00, 2.00, 0.32, 0.60], 1, 0.05, 0.01);          // King mattress (exact 2.00 x 2.00 x 0.28 m)
    piece(rumple(softGeo(2.08, 0.27, 1.47, 0.07, 0.020, wr), 0.016, 1), duvetMat, bx, 0.508, bedZ0 + 1.295, bedG);          // duvet
    piece(rumple(softGeo(2.12, 0.31, 0.55, 0.08, 0.012, wr), 0.012, 1.5, 4), throwMat, bx, 0.516, bedZ0 + 1.775, bedG);     // foot throw blanket
    for (const px of [bx - 0.49, bx + 0.49]) {                                      // two King pillows (0.90 x 0.48 m) + accent cushions
      piece(rumple(softGeo(0.88, 0.15, 0.46, 0.055, 0.04, wr >> 1), 0.008, 2.2, px), sheetMat, px, 0.67, bedZ0 + 0.28, bedG);
      piece(rumple(softGeo(0.54, 0.26, 0.10, 0.04, 0.045, wr >> 1), 0.006, 2.6, px), throwMat, px, 0.75, bedZ0 + 0.12, bedG);
    }
    realView.add(bedG);
    for (const [nxBed, sideLbl] of [[bx - 1.58, 'Oeste'], [bx + 1.08, 'Este']]) {   // two floating nightstands (0.50 x 0.40 m)
      block(realView, walnutMat, [nxBed, nzWall, 0.50, 0.40, 0.32, 0.50], 0.8, {
        name: `Mesa de Luz Flotante (${sideLbl})`, cat: 'Mobiliario · Dormitorio Principal', w: 0.50, h: 0.18, d: 0.40, y0: 0.32, y1: 0.50,
        notes: ['Madera nogal · Montaje suspendido a +32 cm del piso', 'Colgante velador LED suspendido exactamente arriba']
      });
    }
    // 55" OLED TV (LG C4 exact without stand: 1.222 m wide x 0.703 m tall x 0.045 m deep) on south wall facing bed (-z)
    const tvW = 1.222, tvH = 0.703, tvCy = 1.25, tvBack = szWall - 0.025;           // 2.5 cm wall-mount bracket clearance
    const tvG = new THREE.Group();
    tagInfo(tvG, {
      name: 'Televisor OLED 55" (LG C4)', cat: 'Electrónica · Dormitorio Principal', w: tvW, h: tvH, d: 0.045, y0: tvCy - tvH / 2, y1: tvCy + tvH / 2,
      notes: ['Diagonal: 55 pulgadas (139,7 cm) · Panel ultra-delgado 4,5 cm (sin base)', 'Soporte VESA mural a 2,5 cm de pared Sur · Centro de pantalla a +1,25 m', 'Distancia visual desde cabecera de cama: ~3,40 m (óptima para 55" 4K)', 'Incluye luz LED ambiental trasera (bias lighting) anti-fatiga visual']
    });
    block(tvG, oledBodyMat,  [bx - 0.22, szWall - 0.025, 0.44, 0.025, tvCy - 0.16, tvCy + 0.16], 1);               // VESA mount
    block(tvG, oledBodyMat,  [bx - tvW * 0.42, tvBack - 0.037, tvW * 0.84, 0.037, tvCy - tvH / 2 + 0.02, tvCy - 0.02], 1); // lower electronics housing (4.5 cm total)
    block(tvG, oledBodyMat,  [bx - tvW / 2, tvBack - 0.045, tvW, 0.008, tvCy - tvH / 2, tvCy + tvH / 2], 1);       // ultra-thin OLED panel + bezel
    block(tvG, oledGlassMat, [bx - (tvW - 0.014) / 2, tvBack - 0.047, tvW - 0.014, 0.003, tvCy - (tvH - 0.014) / 2, tvCy + (tvH - 0.014) / 2], 1); // OLED screen
    realView.add(tvG);
    block(realView, walnutMat, [bx - 0.90, szWall - 0.34, 1.80, 0.34, 0.38, 0.56], 0.8, {
      name: 'Rack Flotante TV (Nogal)', cat: 'Mobiliario · Dormitorio Principal', w: 1.80, h: 0.18, d: 0.34, y0: 0.38, y1: 0.56,
      notes: ['Mueble suspendido bajo TV OLED 55" · Despeje inferior de 38 cm', 'Acabado madera nogal a juego con mesas de luz']
    });
  }

  // ---- realistic view: stone basamento dropping into the untouched natural slope ----
  for (const [x, z, w, d] of D.roof) {
    let minG = -0.18;
    const nx = Math.max(2, Math.ceil(w)), nz = Math.max(2, Math.ceil(d));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      minG = Math.min(minG, groundAt(x + w * i / nx, z + d * j / nz));
    }
    if (minG < -0.18) noPick(block(realView, basamentoMat, [x + 0.005, z + 0.005, w - 0.01, d - 0.01, minG - 0.65, -0.18], 1.4));
  }

