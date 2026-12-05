  rng('barrio');
  // ---- realistic view: neighbouring houses traced on the aerial photo + warm night windows (zone: garden) ----
  if (A) {
    const side = new THREE.MeshStandardMaterial({ color: 0xbfb8aa, roughness: 0.95, envMapIntensity: 0.5 });
    const top = new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.9, envMapIntensity: 0.4 });
    const nWinWarm = [
      new THREE.MeshBasicMaterial({ color: 0xffd288 }),
      new THREE.MeshBasicMaterial({ color: 0xffe4b2 }),
      new THREE.MeshBasicMaterial({ color: 0xffb85e }),
    ];
    const nWinDark = new THREE.MeshStandardMaterial({ color: 0x161e28, roughness: 0.15, metalness: 0.25 });
    const nWinGeo = new THREE.PlaneGeometry(1.45, 1.15);
    const nGlowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (const [cx, cz, w, d, turn, height] of A.houses) {
      const cos = Math.cos(turn), sin = Math.sin(turn), at = (lx, lz) => [cx + lx * cos - lz * sin, cz + lx * sin + lz * cos];
      const levels = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(p => groundAt(...at(...p)));
      const y0 = Math.min(...levels) - 0.5, y1 = Math.max(...levels) + height;
      const geo = new THREE.BoxGeometry(w, y1 - y0, d), P = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 8; i < 12; i++) {
        const [x, z] = at(P.getX(i), P.getZ(i));
        uv.setXY(i, (A.a[0] * x - A.a[1] * z + A.b[0]) / A.size[0], 1 - (A.a[1] * x + A.a[0] * z + A.b[1]) / A.size[1]);
      }
      const m = new THREE.Mesh(geo, [side, side, top, side, side, side]);
      m.position.set(cx, (y0 + y1) / 2, cz);
      m.rotation.y = -turn;
      m.castShadow = m.receiveShadow = true;
      tagInfo(m, { name: 'Vivienda Vecina (Volumen Entorno)', cat: 'Entorno · Barrio', w, h: height, d, y0, y1, notes: ['Huella trazada sobre mosaico satelital (altura estimada)'] });
      realView.add(m);

      const hNight = new THREE.Group();
      hNight.position.set(cx, 0, cz);
      hNight.rotation.y = -turn;
      const yWin = y1 - Math.min(height * 0.46, 1.48);
      const faces = [
        { span: w, depth: d / 2, rotY: 0, sx: 1, sz: 0, nx: 0, nz: 1 },
        { span: w, depth: d / 2, rotY: Math.PI, sx: 1, sz: 0, nx: 0, nz: -1 },
        { span: d, depth: w / 2, rotY: Math.PI / 2, sx: 0, sz: 1, nx: 1, nz: 0 },
        { span: d, depth: w / 2, rotY: -Math.PI / 2, sx: 0, sz: 1, nx: -1, nz: 0 },
      ];
      let litCount = 0;
      for (const f of faces) {
        const count = Math.max(1, Math.floor((f.span - 1.4) / 3.6));
        for (let k = 0; k < count; k++) {
          const offset = (k - (count - 1) / 2) * (f.span - 2.0) / Math.max(count, 1);
          const lit = rnd() < 0.68 || (litCount === 0 && k === 0);
          const wm = new THREE.Mesh(nWinGeo, lit ? pick(nWinWarm) : nWinDark);
          const lx = f.sx * offset + f.nx * (f.depth + 0.04);
          const lz = f.sz * offset + f.nz * (f.depth + 0.04);
          wm.position.set(lx, yWin, lz);
          wm.rotation.y = f.rotY;
          if (lit) {
            litCount++;
            hNight.add(wm);
            if (rnd() < 0.45) {
              const hs = new THREE.Sprite(ZONES.barrio.haloMat);
              hs.position.set(lx + f.nx * 0.25, yWin, lz + f.nz * 0.25);
              hs.scale.set(3.2, 2.4, 1);
              hNight.add(hs);
            }
          }
        }
      }
      for (let p = 0; p < 2; p++) {
        const ang = p * Math.PI + (rnd() - 0.5) * 1.2;
        const [gx, gz] = at(Math.cos(ang) * (w / 2 + 2.2), Math.sin(ang) * (d / 2 + 2.2));
        const pl = new THREE.Mesh(nGlowGeo, ZONES.barrio.poolMat);
        pl.position.set(gx, groundAt(gx, gz) + 0.14, gz);
        pl.scale.setScalar(5.5 + rnd() * 2.5);
        ZONES.barrio.group.add(noPick(pl));
      }
      ZONES.barrio.group.add(noPick(hNight));
    }
    for (const [nxp, nzp] of [[42.5, -4.5], [32.0, -56.0]]) {
      addZoneLight('barrio', nxp, groundAt(nxp, nzp) + 3.5, nzp, 1.15, 24, false);
    }
  }

  // ---- realistic view: Peugeot 3008 Ocean Blue (exact 4.447 x 1.841 x 1.624 m, WB 2.675 m) ----
  let carDrlMat = null, carClawMat = null;
  {
    const low = D.roof.filter(r => r[5] < 3);              // park in the east bay of the double carport
    const car = new THREE.Group(), L = 4.447;
    tagInfo(car, {
      name: 'Peugeot 3008 (Ocean Blue)', cat: 'Vehículo · Cochera Doble', w: 1.841, h: 1.624, d: 4.447, y0: 0, y1: 1.624,
      notes: ['Largo: 4,447 m · Ancho carrocería: 1,841 m (2,08 m con espejos)', 'Altura total con barras: 1,624 m · Distancia entre ejes: 2,675 m', 'Despeje a pared divisoria de cochera: ~63 cm · Llantas 18"']
    });
    car.position.set(Math.max(...low.map(r => r[0] + r[2])) - 1.6, 0, Math.max(...low.map(r => r[1] + r[3])) - 2.95);
    car.rotation.y = Math.PI / 2;                         // nose (-x local) faces south (+z world) toward entrance street

    const oceanBlue = new THREE.MeshPhysicalMaterial({ color: 0x0b4372, metalness: 0.52, roughness: 0.24, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.15 });
    const blackDiamond = new THREE.MeshPhysicalMaterial({ color: 0x090b0f, metalness: 0.14, roughness: 0.18, clearcoat: 0.85, clearcoatRoughness: 0.06, envMapIntensity: 0.75 });
    const cladding = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.86, metalness: 0.06 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe4eaf0, metalness: 0.92, roughness: 0.16, envMapIntensity: 1.6 });
    const autoGlass = new THREE.MeshPhysicalMaterial({ color: 0x091118, metalness: 0.12, roughness: 0.06, clearcoat: 0.95, clearcoatRoughness: 0.04, envMapIntensity: 1.15 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: 0.88 });
    const rotorMat = new THREE.MeshStandardMaterial({ color: 0x8f969e, metalness: 0.82, roughness: 0.35 });
    carDrlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 0.85, roughness: 0.12 });
    carClawMat = new THREE.MeshStandardMaterial({ color: 0xb80808, emissive: 0xe00000, emissiveIntensity: 0.45, roughness: 0.18 });
    const plateTex = (() => {                             // Argentine Mercosur license plate
      const [c, g] = sheet(256, 84);
      g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 256, 84);
      g.fillStyle = '#12428c'; g.fillRect(0, 0, 256, 18);
      g.strokeStyle = '#1d2228'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 80);
      g.fillStyle = '#14181e'; g.font = '700 42px "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('AF 308 OB', 128, 53);
      return texture(c);
    })();
    const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35, metalness: 0.15 });

    const part = (geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
      m.castShadow = m.receiveShadow = true;
      car.add(m);
      return m;
    };
    const slab = (shape, width, bevel) => new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 })
      .translate(-L / 2, 0, -(width - bevel * 2) / 2);

    // 1. Sculpted Peugeot 3008 SUV body profile (sporty sloped front nose, sculpted hood, rising beltline, fastback tailgate)
    const xFrontAx = 0.90, xRearAx = xFrontAx + 2.675;    // exact 2.675 m wheelbase
    const body = new THREE.Shape();
    body.moveTo(0.12, 0.28); body.lineTo(0.02, 0.42); body.lineTo(0.00, 0.72);
    body.quadraticCurveTo(0.08, 0.86, 0.38, 0.90);        // sleek sporty Peugeot 3008 nose & sculpted bonnet
    body.lineTo(1.22, 0.98);                              // base of A-pillar
    body.lineTo(3.92, 1.09);                              // rising beltline & rear haunch
    body.quadraticCurveTo(4.30, 1.07, 4.42, 0.92);        // upper tailgate lip
    body.lineTo(L, 0.46); body.lineTo(L - 0.10, 0.29);    // rear bumper & departure angle
    body.absarc(xRearAx, 0.30, 0.43, 0, Math.PI, false);
    body.absarc(xFrontAx, 0.30, 0.43, 0, Math.PI, false);
    part(slab(body, 1.78, 0.05), oceanBlue);

    // Lower matte-black SUV rocker cladding & front/rear bumper valence
    part(new THREE.BoxGeometry(1.76, 0.14, 1.81), cladding, 0.01, 0.30, 0);
    part(new THREE.BoxGeometry(0.42, 0.16, 1.72), cladding, -L / 2 + 0.19, 0.33, 0);
    part(new THREE.BoxGeometry(0.46, 0.18, 1.74), cladding, L / 2 - 0.20, 0.35, 0);
    // Satin silver front & rear SUV skid plates ("cubrecarter")
    part(new THREE.BoxGeometry(0.12, 0.08, 0.96), chrome, -L / 2 - 0.01, 0.29, 0);
    part(new THREE.BoxGeometry(0.10, 0.09, 1.12), chrome, L / 2 + 0.01, 0.31, 0);
    // Iconic Peugeot 3008 chrome lower door blade + Ocean Blue flush door handles
    for (const s of [-1, 1]) {
      part(new THREE.BoxGeometry(1.68, 0.036, 0.02), chrome, 0.01, 0.38, s * 0.905);
      part(new THREE.BoxGeometry(0.20, 0.035, 0.03), oceanBlue, -0.22, 0.95, s * 0.905);
      part(new THREE.BoxGeometry(0.20, 0.035, 0.03), oceanBlue, 0.72, 0.98, s * 0.905);
    }

    // 2. Tapered dark-tinted SUV greenhouse + Black Diamond floating roof & rear spoiler
    const cabin = new THREE.Shape([
      [1.18, 0.99], [1.94, 1.54], [3.74, 1.53], [4.30, 1.07]
    ].map(p => new THREE.Vector2(...p)));
    part(slab(cabin, 1.48, 0.04), autoGlass);
    // Black Diamond gloss roof cap + overhanging rear tailgate spoiler + shark-fin antenna
    const roofCap = new THREE.Shape([
      [1.88, 1.53], [1.98, 1.59], [3.74, 1.58], [4.02, 1.54], [3.96, 1.51], [1.92, 1.52]
    ].map(p => new THREE.Vector2(...p)));
    part(slab(roofCap, 1.46, 0.025), blackDiamond);
    part(new THREE.BoxGeometry(0.18, 0.075, 0.028), blackDiamond, 1.24, 1.62, 0, 0, 0, -0.32); // shark-fin antenna
    // Black Diamond A / B / C / floating D-pillars + iconic satin-chrome hockey-stick roofline trim & roof rails
    for (const s of [-1, 1]) {
      part(new THREE.BoxGeometry(0.11, 0.56, 0.04), blackDiamond, -0.02, 1.28, s * 0.735);         // B-pillar
      part(new THREE.BoxGeometry(0.16, 0.50, 0.04), blackDiamond, 1.02, 1.30, s * 0.735, 0, 0, 0.14); // C-pillar
      part(new THREE.BoxGeometry(0.32, 0.42, 0.04), blackDiamond, 1.66, 1.31, s * 0.73, 0, 0, 0.62);  // floating D-pillar
      // Signature satin-chrome roofline arch ("hockey stick" from A-pillar over roof to D-pillar)
      part(new THREE.BoxGeometry(0.92, 0.028, 0.032), chrome, -0.68, 1.27, s * 0.745, 0, 0, 0.62);
      part(new THREE.BoxGeometry(1.88, 0.028, 0.032), chrome, 0.62, 1.56, s * 0.745);
      part(new THREE.BoxGeometry(0.42, 0.042, 0.032), chrome, 1.68, 1.42, s * 0.745, 0, 0, -0.68);
      // Satin aluminum roof rails (y = 1.624 m total height)
      part(new THREE.BoxGeometry(1.66, 0.038, 0.032), chrome, 0.62, 1.615, s * 0.58);
      part(new THREE.BoxGeometry(0.06, 0.04, 0.032), cladding, -0.14, 1.59, s * 0.58);
      part(new THREE.BoxGeometry(0.06, 0.04, 0.032), cladding, 1.38, 1.59, s * 0.58);
      // Sculpted Black Diamond side mirrors (total width 2.08 m) + LED turn signal strip
      part(new THREE.BoxGeometry(0.10, 0.04, 0.14), blackDiamond, -0.78, 1.02, s * 0.89);
      part(new THREE.BoxGeometry(0.16, 0.11, 0.19), blackDiamond, -0.80, 1.07, s * 0.98);
      part(new THREE.BoxGeometry(0.02, 0.018, 0.14), carDrlMat, -0.885, 1.06, s * 0.99);
    }

    // 3. Signature Peugeot 3008 facelift front fascia (frameless chrome grille + vertical LED "lion fangs")
    const xN = -L / 2 - 0.048;
    part(new THREE.BoxGeometry(0.03, 0.26, 1.18), blackDiamond, xN, 0.62, 0);               // dark frameless grille backing
    for (let row = 0; row < 4; row++) {                                                   // staggered horizontal chrome dashes
      const ry = 0.53 + row * 0.058, nCol = row < 2 ? 7 : 9;
      for (let c = 0; c < nCol; c++) {
        const cz = (c - (nCol - 1) / 2) * 0.13;
        if (Math.abs(cz) < 0.09 && (row === 1 || row === 2)) continue;                    // clear center Lion badge
        part(new THREE.BoxGeometry(0.022, 0.015, 0.072), chrome, xN - 0.012, ry, cz);
      }
    }
    part(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 18).rotateZ(Math.PI / 2), chrome, xN - 0.014, 0.63, 0); // Lion emblem
    part(new THREE.BoxGeometry(0.03, 0.12, 1.06), cladding, xN + 0.005, 0.37, 0);         // lower front air intake
    part(new THREE.BoxGeometry(0.015, 0.11, 0.38), plateMat, xN - 0.014, 0.41, 0);        // front Mercosur plate
    for (const s of [-1, 1]) {
      // Narrow full-LED sculpted headlights tucked along the sleeker nose
      part(new THREE.BoxGeometry(0.11, 0.082, 0.34), blackDiamond, xN + 0.05, 0.77, s * 0.66, 0, s * 0.22, 0);
      part(new THREE.BoxGeometry(0.025, 0.036, 0.28), carDrlMat, xN + 0.005, 0.77, s * 0.66, 0, s * 0.22, 0);
      // Iconic vertical glowing LED "Lion Fangs" (colmillos LED) running down the bumper cheeks
      part(new THREE.BoxGeometry(0.024, 0.30, 0.030), carDrlMat, xN - 0.004, 0.59, s * 0.76, s * 0.08, 0, 0);
      part(new THREE.BoxGeometry(0.026, 0.15, 0.075), blackDiamond, xN + 0.008, 0.47, s * 0.75); // side air curtain vent
    }

    // 4. Signature Peugeot 3008 rear fascia (full-width gloss-black band + 3-claw red LED taillights + twin chrome exhausts)
    const xT = L / 2 + 0.046;
    part(new THREE.BoxGeometry(0.028, 0.175, 1.66), blackDiamond, xT, 0.94, 0);           // full-width gloss-black "bandeau noir"
    part(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 16).rotateZ(Math.PI / 2), chrome, xT + 0.014, 0.94, 0); // rear Lion badge
    part(new THREE.BoxGeometry(0.015, 0.115, 0.38), plateMat, xT + 0.012, 0.63, 0);       // rear Mercosur plate
    for (const s of [-1, 1]) {
      // 3-claw diagonal red LED taillights on each side
      for (let k = 0; k < 3; k++) {
        part(new THREE.BoxGeometry(0.022, 0.115, 0.032), carClawMat, xT + 0.012, 0.94, s * (0.48 + k * 0.115), s * -0.18, 0, 0);
      }
      // Twin chrome trapezoidal exhaust outlets in the lower rear diffuser
      part(new THREE.BoxGeometry(0.04, 0.075, 0.24), chrome, xT - 0.01, 0.34, s * 0.60);
      part(new THREE.BoxGeometry(0.045, 0.048, 0.19), cladding, xT - 0.004, 0.34, s * 0.60);
    }

    // 5. Matte-black wheel-arch flares + 4 detailed 18" Detroit/Los Angeles diamond-cut alloy wheels (225/55 R18)
    const R = 0.352, rimR = 0.232;
    const archGeo = new THREE.TorusGeometry(0.435, 0.036, 8, 22, Math.PI);
    const tireGeo = new THREE.CylinderGeometry(R, R, 0.225, 28).rotateX(Math.PI / 2);
    const barrelGeo = new THREE.CylinderGeometry(rimR, rimR, 0.232, 24).rotateX(Math.PI / 2);
    const rotorGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20).rotateX(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.244, 14).rotateX(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(0.034, rimR * 1.88, 0.018);
    for (const ax of [xFrontAx, xRearAx]) {
      const lx = ax - L / 2;
      for (const s of [-1, 1]) {
        part(archGeo, cladding, lx, 0.31, s * 0.895);                                     // black wheel-arch flare
        const wg = new THREE.Group();
        wg.position.set(lx, R, s * 0.785);
        const addW = (geo, mat, zOff = 0, rz = 0) => {
          const m = new THREE.Mesh(geo, mat); m.position.z = zOff; m.rotation.z = rz; m.castShadow = m.receiveShadow = true; wg.add(m);
        };
        addW(tireGeo, rubber);
        addW(barrelGeo, blackDiamond);
        addW(rotorGeo, rotorMat, s * 0.02);
        addW(hubGeo, chrome);
        for (let sp = 0; sp < 5; sp++) {                                                  // 5 diamond-cut alloy spokes
          addW(spokeGeo, chrome, s * 0.114, sp * Math.PI / 5);
        }
        car.add(wg);
      }
    }
    realView.add(car);
  }

