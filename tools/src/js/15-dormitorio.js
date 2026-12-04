    // 4D. DORMITORIO PRINCIPAL (18,3 m² · Diseño integral + Aire Acondicionado Baja Silueta por Conductos + Colgantes de Diseño · 48 W LED)
    // Interior exacto: x 12.416..17.037 (4,62 m), z 8.472..12.440 (3,97 m), y 0..2.63 m
    // Cama King centrada en x = 15.10 (pared Norte) · TV OLED 55" (pared Sur) · Ventana V4 Este (z 9.37..11.57) · Difusor Lineal Negro Mate embutido en cielorraso Oeste
    {
      const Z = ZONES.dormitorio;
      const dWalnutMat = new THREE.MeshStandardMaterial({ map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), color: 0x68482f, roughness: 0.48, envMapIntensity: 0.9 });
      const dBlackMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.28, metalness: 0.84, envMapIntensity: 1.55 });
      const dAmberGlassMat = new THREE.MeshStandardMaterial({ color: 0xc9945a, roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.85 });
      const dAcBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f0ec, roughness: 0.28, metalness: 0.08, envMapIntensity: 1.15 });
      const dAcVentMat = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.52, metalness: 0.45 });
      const dAcLedMat = new THREE.MeshBasicMaterial({ color: 0x9be7ff });
      const dRugMat = new THREE.MeshStandardMaterial({ color: 0xc2bab0, roughness: 0.97, envMapIntensity: 0.28 });
      const dCurtainMat = new THREE.MeshStandardMaterial({ color: 0x8b867f, roughness: 0.94, envMapIntensity: 0.3 });
      const dSheerMat = new THREE.MeshStandardMaterial({ color: 0xf3f0ea, roughness: 0.92, transparent: true, opacity: 0.46, depthWrite: false, side: THREE.DoubleSide });
      const dAdd = (mesh, parent) => { mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };

      // 1) Paneles de Nogal Varillado piso-techo flanqueando el respaldo tapizado (continuidad con Vestidor y Baño Principal)
      const slatBedG = new THREE.Group();
      tagInfo(slatBedG, {
        name: 'Paneles Cabecera en Nogal Varillado (Piso-Techo)', cat: 'Diseño · Dormitorio Principal',
        w: 3.44, h: H, d: 0.035, y0: 0, y1: H,
        notes: [
          'Dos paños de listones verticales en nogal oscuro (0,64 × 2,63 m c/u) detrás de cada mesa de luz',
          'Enmarcan el respaldo tapizado de 2,16 m con continuidad estética hacia el Vestidor y el Baño Principal'
        ]
      });
      for (const [sx0, sx1] of [[13.38, 14.02], [16.18, 16.82]]) {
        block(slatBedG, dBlackMat, [sx0, 8.474, sx1 - sx0, 0.010, 0, H - 0.005], 0.5);
        for (let lx = sx0 + 0.014; lx <= sx1 - 0.022; lx += 0.042) {
          block(slatBedG, dWalnutMat, [lx, 8.482, 0.022, 0.020, 0, H - 0.005], 0.6);
        }
      }
      realView.add(slatBedG);

      // 2) Alfombra amplia Bouclé bajo cama King (2,80 × 2,40 m) + Cortinado doble piso-techo en ventana Este V4
      const dTextG = new THREE.Group();
      tagInfo(dTextG, {
        name: 'Alfombra Bouclé bajo Cama King (2,80 × 2,40 m)', cat: 'Textiles · Dormitorio Principal',
        w: 2.80, h: 0.012, d: 2.40, y0: 0, y1: 0.012,
        notes: ['Alfombra tejido bouclé piedra cálido (2,80 × 2,40 m)', 'Sobresale 40 cm a cada lado y 95 cm al pie de la cama para calidez al levantarse']
      });
      block(dTextG, dRugMat, [13.70, 9.10, 2.80, 2.40, 0.002, 0.012], 0.9);
      realView.add(dTextG);

      const curtG = new THREE.Group();
      tagInfo(curtG, {
        name: 'Cortinado Doble Piso-Techo (Ventana V4)', cat: 'Textiles · Dormitorio Principal',
        w: 2.66, h: 2.61, d: 0.12, y0: 0.02, y1: 2.63,
        notes: ['Riel embutido negro mate de 2,66 m sobre ventana Este V4 (2,20 × 1,25 m)', 'Paños laterales en blackout lino gris piedra + gasa traslúcida central de piso a techo']
      });
      block(curtG, dBlackMat, [16.90, 9.14, 0.09, 2.66, H - 0.035, H - 0.005], 0.4);
      // Gathered blackout folds framing V4 on North (z 9.15..9.52) and South (z 11.42..11.79)
      for (const [cz0, cz1] of [[9.16, 9.52], [11.42, 11.78]]) {
        for (let cz = cz0; cz <= cz1; cz += 0.068) {
          const fold = dAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, H - 0.06, 12), dCurtainMat), curtG);
          fold.position.set(16.95, (H - 0.04) / 2, cz);
        }
      }
      // Subtle translucent white sheer veil across window
      const sheer = new THREE.Mesh(new THREE.PlaneGeometry(2.10, H - 0.07), dSheerMat);
      sheer.position.set(16.99, (H - 0.04) / 2, 10.47); sheer.rotation.y = -Math.PI / 2; sheer.renderOrder = 3;
      curtG.add(sheer);
      realView.add(curtG);

      // 3) AIRE ACONDICIONADO SPLIT INVERTER INTERIOR 3500 fg (Pared Oeste zona pie de cama · 0,92 × 0,30 × 0,21 m)
      // Ubicado en x = 12.418, z = 10.60..11.52 (centrado en z = 11.06), y = 2.18..2.48 m: 100 % libre de puertas P2 y sin chorro directo sobre almohadas
      buildSplitAC({
        name: 'Aire Acondicionado Split Inverter 3500 fg (Dormitorio Principal)', cat: 'Climatización · Dormitorio Principal',
        cx: 12.418, cz: 11.06, y0: 2.18, w: 0.92, h: 0.30, d: 0.21,
        wallFace: 'east', bodyMat: dAcBodyMat, ventMat: dAcVentMat, ledMat: dAcLedMat, tempText: '22°',
        notes: [
          'Unidad interior Split Inverter Frío/Calor 3500 fg ultra silencioso (~19 dB modo noche) acabado blanco perlado mate (92 × 30 × 21 cm)',
          'Montado en pared sólida Oeste sobre el pasillo al pie de cama (z = 11,06 m · y = +2,18..2,48 m · 15 cm libres a cielorraso)',
          'Impulsión transversal Oeste→Este al pie de la cama King (cero corriente directa sobre cabecera y almohadas)',
          'Preinstalación embutida con condensadora oculta en cerramiento técnico de azotea (fachada Oeste limpia)'
        ]
      });

      // 4) COLGANTE CENTRAL ESCULTURAL DE DOBLE ARO LED (Negro Mate + Bronce Cepillado · Ø 74 cm + Ø 46 cm sobre cama King)
      {
        const cx = 15.10, cz = 10.18, yRing1 = 2.22, yRing2 = 2.13;
        Z.watts += 24;
        const chG = new THREE.Group();
        tagInfo(chG, {
          name: 'Colgante Escultural Doble Aro LED (Dormitorio)', cat: 'Iluminación · Dormitorio Principal',
          w: 0.74, h: 0.52, d: 0.74, y0: 2.11, y1: H,
          notes: [
            'Lámpara colgante de diseño en doble aro asimétrico (Ø 74 cm + Ø 46 cm inclinado 8°)',
            'Aluminio extruido negro mate + detalles bronce cepillado + difusor LED cálido 3000K continuo (24 W · ~2280 lm)',
            'Suspendida a +2,13..2,22 m sobre cama King (altura libre cómoda, no obstruye vista hacia TV OLED 55")'
          ]
        });
        // Matte-black ceiling canopy + brass collar
        const canopy = dAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.028, 24), dBlackMat), chG);
        canopy.position.set(cx, H - 0.014, cz);
        const cCollar = dAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 20), brassMat), chG);
        cCollar.position.set(cx, H - 0.032, cz);
        // Outer sculptural ring (Ø 74 cm horizontal)
        const r1Outer = dAdd(new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.015, 14, 48).rotateX(Math.PI / 2), dBlackMat), chG);
        r1Outer.position.set(cx, yRing1, cz);
        const r1Led = new THREE.Mesh(new THREE.TorusGeometry(0.357, 0.0085, 10, 48).rotateX(Math.PI / 2), Z.lensMat);
        r1Led.position.set(cx, yRing1 - 0.006, cz); chG.add(r1Led);
        // Inner tilted sculptural ring (Ø 46 cm, brass-trimmed, 8° tilt)
        const r2Grp = new THREE.Group();
        r2Grp.position.set(cx, yRing2, cz);
        r2Grp.rotation.set(0.14, 0.35, -0.09);
        const r2Metal = dAdd(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.013, 14, 40).rotateX(Math.PI / 2), brassMat), r2Grp);
        const r2Led = new THREE.Mesh(new THREE.TorusGeometry(0.219, 0.0075, 10, 40).rotateX(Math.PI / 2), Z.lensMat);
        r2Led.position.y = -0.005; r2Grp.add(r2Led);
        chG.add(r2Grp);
        // 3 ultra-fine steel suspension cables from canopy to outer ring + 3 to inner ring
        const addWire = (p0, p1) => {
          const v = p1.clone().sub(p0), len = v.length();
          const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, len, 6), wireMat);
          wMesh.position.copy(p0).add(p1).multiplyScalar(0.5);
          wMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
          chG.add(wMesh);
        };
        for (let k = 0; k < 3; k++) {
          const ang = k * Math.PI * 2 / 3 + 0.4;
          addWire(new THREE.Vector3(cx + Math.cos(ang) * 0.075, H - 0.025, cz + Math.sin(ang) * 0.075),
                  new THREE.Vector3(cx + Math.cos(ang) * 0.365, yRing1 + 0.01, cz + Math.sin(ang) * 0.365));
          const a2 = ang + 1.05;
          addWire(new THREE.Vector3(cx + Math.cos(a2) * 0.05, H - 0.025, cz + Math.sin(a2) * 0.05),
                  new THREE.Vector3(cx + Math.cos(a2) * 0.225, yRing2 + 0.015, cz + Math.sin(a2) * 0.225));
        }
        realView.add(chG);
        const chHalo = new THREE.Sprite(Z.haloMat); chHalo.position.set(cx, yRing2 - 0.02, cz); chHalo.scale.set(1.15, 0.72, 1);
        const chPool = new THREE.Mesh(poolGeo, Z.poolMat); chPool.position.set(cx, 0.66, cz); chPool.scale.set(2.3, 1, 2.3);
        Z.group.add(noPick(chHalo), noPick(chPool));
      }

      // 5) DOS COLGANTES DE DISEÑO SOBRE VELADORES (Vidrio Acanalado Ámbar/Ahumado + Latón Cepillado + Núcleo Opalino)
      const shadeProf = [
        new THREE.Vector2(0.032, 0.24),
        new THREE.Vector2(0.052, 0.21),
        new THREE.Vector2(0.078, 0.14),
        new THREE.Vector2(0.095, 0.06),
        new THREE.Vector2(0.098, 0.00),
      ];
      const shadeGeo = new THREE.LatheGeometry(shadeProf, 28);
      for (const [px, lbl] of [[13.77, 'Colgante Velador Diseño Oeste (Dormitorio)'], [16.43, 'Colgante Velador Diseño Este (Dormitorio)']]) {
        const pz = 8.70, yBase = 1.04;
        Z.watts += 5;
        const g = new THREE.Group();
        tagInfo(g, {
          name: lbl, cat: 'Iluminación · Dormitorio Principal', w: 0.20, h: 0.36, d: 0.20, y0: yBase, y1: yBase + 0.36,
          notes: [
            'Colgante arquitectónico con tulipa acampanada en vidrio acanalado ámbar/ahumado (Ø 20 cm)',
            'Difusor interior opalino satinado + cuerpo negro mate y anillo en latón cepillado',
            '5 W LED cálido (~475 lm) · Suspendido a +1,04 m (54 cm sobre la mesa de luz flotante)'
          ]
        });
        const rose = dAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.022, 18), dBlackMat), g); rose.position.set(px, H - 0.011, pz);
        const cordLen = H - (yBase + 0.35);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, cordLen, 8), wireMat); cord.position.set(px, yBase + 0.35 + cordLen / 2, pz); g.add(cord);
        // Sculpted matte-black upper stem + brushed brass collar ring
        const stem = dAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.09, 18), dBlackMat), g); stem.position.set(px, yBase + 0.305, pz);
        const collar = dAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.026, 20), brassMat), g); collar.position.set(px, yBase + 0.252, pz);
        // Inner warm opaline LED diffuser cylinder/capsule
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.14, 18), Z.lensMat); core.position.set(px, yBase + 0.145, pz); g.add(core);
        const coreTip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), Z.lensMat); coreTip.position.set(px, yBase + 0.075, pz); g.add(coreTip);
        // Flared translucent amber-smoked glass outer shade + delicate brass bottom rim
        const shade = new THREE.Mesh(shadeGeo, dAmberGlassMat); shade.position.set(px, yBase, pz); shade.renderOrder = 3; g.add(shade);
        const rim = dAdd(new THREE.Mesh(new THREE.TorusGeometry(0.097, 0.0035, 8, 28).rotateX(Math.PI / 2), brassMat), g); rim.position.set(px, yBase + 0.004, pz);
        realView.add(g);
        const hl = new THREE.Sprite(Z.haloMat); hl.position.set(px, yBase + 0.11, pz); hl.scale.set(0.58, 0.58, 1);
        const pl = new THREE.Mesh(poolGeo, Z.poolMat); pl.position.set(px, 0.508, pz); pl.scale.setScalar(0.82);
        Z.group.add(noPick(hl), noPick(pl));
      }

      cutLed(14.02, 8.515, 16.18, 8.515, 1.155, 0, 1, 0.55, 'dormitorio', 2.3, true); // Headboard indirect LED (~5 W)
      Z.watts += 3;
      const tvBias = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.05), Z.poolMat);
      tvBias.position.set(15.10, 1.25, 12.425); tvBias.rotation.y = Math.PI;
      Z.group.add(noPick(tvBias));
      addZoneLight('dormitorio', 15.10, 2.15, 10.45, 1.28, 7.4);
    }

