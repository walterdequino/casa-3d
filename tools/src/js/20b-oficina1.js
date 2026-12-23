    // 4I-C. OFICINA DANIELA / OFICINA 1: puesto de trabajo sobrio (amoblamiento supuesto: el plano la da vacía)
    // Interior x 13.557..16.593, z 12.573..15.595. Libres: puerta P3 (z 14.695..15.595, abre hacia adentro hasta x 14.45), el split
    // sobre ella, la llave de luz (z 14.48) y el centro del cielorraso. Escritorio contra la pared Norte, donde el plano
    // eléctrico tiene la toma triple (x 14.55), la boca de red (x 15.08) y la toma con USB-C sobre la tapa (x 15.72).
    {
      rng('oficina-1');
      const Z = ZONES.oficina1, ROOM = 'Oficina Daniela', SUPUESTO = 'Amoblamiento supuesto: el plano no define muebles en esta oficina';
      const std = (color, roughness, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.6, ...more });
      const woodMat = std(0x6b4b33, 0.48, { map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.9 });
      const blackMat = std(0x17191c, 0.42, { metalness: 0.6, envMapIntensity: 1.1 }), lacMat = std(0xd9d4c9, 0.55), paperMat = std(0xefebe2, 0.85);
      const seatMat = std(0x7f8578, 0.93), sandMat = std(0xb9aa96, 0.94), rugMat = std(0xb3ab9d, 0.96), drapeMat = std(0x8f897f, 0.94), potMat = std(0xc9c2b5, 0.8), soilMat1 = std(0x2f2720, 0.98), stemMat = std(0x6a5440, 0.9);
      const gauzeMat = std(0xf3f0ea, 0.92, { transparent: true, opacity: 0.36, depthWrite: false });
      cloth('fabric', seatMat, sandMat); cloth('carpet', rugMat); cloth('linen', drapeMat, gauzeMat);
      const group = (name, cat, w, h, d, y0, notes) => { const g = new THREE.Group(); tagInfo(g, { name, cat: `${cat} · ${ROOM}`, w, h, d, y0, y1: y0 + h, notes: [...notes, SUPUESTO] }); realView.add(g); return g; };
      const cyl = (g, mat, x, y, z, r0, r1, h, n = 18) => { const m = addCast(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), mat), g); m.position.set(x, y, z); return m; };
      const tube = (g, mat, pts, r) => addCast(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 18, r, 8), mat), g);

      // 1) Escritorio 1,80 × 0,70 m: tapa de nogal, pata en U de acero negro y cajonera laqueada
      const deskG = group('Escritorio con Cajonera (1,80 × 0,70 m)', 'Mobiliario', 1.80, 0.75, 0.70, 0, [
        'Tapa de nogal de 3 cm a +0,75 m, pata en U de acero negro y cajonera laqueada de 3 cajones a la derecha',
        'Contra la pared Norte: la toma triple y la boca de red quedan bajo la tapa y la toma con USB-C, 15 cm sobre ella'
      ]);
      block(deskG, woodMat, [14.15, 12.600, 1.80, 0.70, 0.72, 0.75], 1);
      for (const z of [12.64, 13.22]) block(deskG, blackMat, [14.19, z, 0.04, 0.04, 0, 0.72], 0.4);
      block(deskG, blackMat, [14.19, 12.68, 0.04, 0.54, 0, 0.03], 0.4);
      block(deskG, blackMat, [14.23, 12.66, 1.28, 0.03, 0.66, 0.70], 0.4);
      block(deskG, lacMat, [15.51, 12.64, 0.40, 0.62, 0.06, 0.72], 1);
      block(deskG, blackMat, [15.53, 12.66, 0.36, 0.58, 0, 0.06], 1);
      for (const [y0, y1] of [[0.075, 0.345], [0.353, 0.525], [0.533, 0.705]]) {
        block(deskG, lacMat, [15.514, 13.262, 0.392, 0.016, y0, y1], 1);
        block(deskG, blackMat, [15.62, 13.278, 0.18, 0.010, y1 - 0.026, y1 - 0.016], 1);
      }

      // 2) Monitor 27" en su pie, notebook cerrada en base vertical, teclado y mouse
      const [c, g2] = sheet(640, 360);                      // a spreadsheet and a letter: quiet, light desktop
      g2.fillStyle = '#dfe3e6'; g2.fillRect(0, 0, 640, 360);
      g2.fillStyle = '#ffffff'; g2.fillRect(22, 22, 372, 300); g2.fillRect(412, 22, 206, 300);
      g2.fillStyle = '#4e6b5c'; g2.fillRect(22, 22, 372, 20);
      for (let r = 0; r < 15; r++) for (let k = 0; k < 6; k++) { g2.fillStyle = k ? '#c3c9cc' : '#8b969b'; g2.fillRect(34 + k * 60, 54 + r * 17, 22 + rnd() * 26, 5); }
      for (let r = 0; r < 20; r++) { g2.fillStyle = r ? '#b3b9bc' : '#59656b'; g2.fillRect(430, 42 + r * 13, r % 6 === 5 ? 70 : 140 + rnd() * 30, r ? 4 : 8); }
      g2.fillStyle = '#2d3438'; g2.fillRect(0, 340, 640, 20);
      const scr = texture(c, false, true), scrMat = new THREE.MeshStandardMaterial({ map: scr, emissiveMap: scr, emissive: 0xffffff, emissiveIntensity: 0.34, roughness: 0.3, envMapIntensity: 0.7 });
      const monG = group('Monitor 27" y Notebook', 'Equipamiento', 0.61, 0.52, 0.22, 0.75, ['Monitor de 27" (61 × 36 cm) con el borde superior a la altura de los ojos', 'Notebook cerrada en base vertical, teclado y mouse inalámbricos']);
      block(monG, blackMat, [14.94, 12.70, 0.24, 0.18, 0.75, 0.758], 1);
      block(monG, blackMat, [15.035, 12.735, 0.05, 0.02, 0.758, 1.10], 1);
      block(monG, blackMat, [14.755, 12.755, 0.61, 0.022, 0.90, 1.262], 1);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.596, 0.336), scrMat); face.position.set(15.06, 1.085, 12.7785); monG.add(face);
      block(monG, blackMat, [14.42, 12.72, 0.10, 0.10, 0.75, 0.775], 1);
      block(monG, std(0x9aa0a4, 0.35, { metalness: 0.8, envMapIntensity: 1.1 }), [14.462, 12.67, 0.016, 0.24, 0.765, 1.09], 1);
      block(monG, lacMat, [14.86, 13.03, 0.36, 0.12, 0.75, 0.762], 1);
      for (let r = 0; r < 4; r++) block(monG, paperMat, [14.87, 13.040 + r * 0.026, 0.34, 0.021, 0.762, 0.766], 1);
      const mouse = addCast(new THREE.Mesh(softGeo(0.062, 0.034, 0.104, 0.016, 0.004, 6), lacMat), monG); mouse.position.set(15.33, 0.767, 13.09);

      // 3) Lámpara de escritorio (se enciende con las luces de la oficina), cuaderno y portalápices
      const lampG = group('Lámpara de Escritorio y Útiles', 'Mobiliario', 0.36, 0.46, 0.20, 0.75, ['Brazo de acero negro y cabezal LED orientable, enchufada en la toma con USB-C sobre la tapa']);
      cyl(lampG, blackMat, 15.80, 0.758, 12.78, 0.075, 0.080, 0.016, 28);
      tube(lampG, blackMat, [[15.80, 0.765, 12.78], [15.80, 1.02, 12.77], [15.77, 1.17, 12.79], [15.66, 1.20, 12.87], [15.58, 1.175, 12.92]], 0.006);
      const head = addCast(new THREE.Mesh(softGeo(0.20, 0.018, 0.06, 0.008, 0, 6), blackMat), lampG); head.position.set(15.55, 1.168, 12.93); head.rotation.y = 0.6;
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.003, 0.04), Z.lensMat); lens.position.set(15.55, 1.157, 12.93); lens.rotation.y = 0.6; lampG.add(lens);
      block(lampG, std(0x4f5a4e, 0.7), [14.57, 13.00, 0.15, 0.21, 0.75, 0.766], 1);
      cyl(lampG, potMat, 15.62, 0.80, 12.70, 0.036, 0.034, 0.10, 22);
      for (const [dx, dz, t, k] of [[-0.01, 0.005, 0.12, stemMat], [0.012, -0.008, -0.10, blackMat], [0.002, 0.014, 0.05, lacMat]]) { const p = cyl(lampG, k, 15.62 + dx, 0.855, 12.70 + dz, 0.0035, 0.0035, 0.16, 6); p.rotation.z = t; }

      // 4) Silla de trabajo tapizada, base de 5 ruedas
      const chairG = group('Silla de Trabajo Tapizada', 'Mobiliario', 0.62, 0.88, 0.62, 0, ['Asiento y respaldo tapizados en verde salvia, base giratoria de 5 ruedas y altura regulable']);
      chairG.position.set(15.02, 0, 13.60); chairG.rotation.y = 0.42;
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4 + 0.2, leg = addCast(new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.022, 0.27), blackMat), chairG);
        leg.position.set(Math.sin(a) * 0.14, 0.072, Math.cos(a) * 0.14); leg.rotation.y = a;
        const wheel = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.034, 14).rotateZ(Math.PI / 2), blackMat), chairG);
        wheel.position.set(Math.sin(a) * 0.265, 0.029, Math.cos(a) * 0.265); wheel.rotation.y = a + 0.5;
      }
      cyl(chairG, blackMat, 0, 0.24, 0, 0.022, 0.026, 0.34);
      const seat = addCast(new THREE.Mesh(softGeo(0.50, 0.09, 0.48, 0.042, 0.012, 12), seatMat), chairG); seat.position.set(0, 0.455, 0);
      const back = softGeo(0.48, 0.40, 0.07, 0.034, 0.010, 14), bp = back.attributes.position;
      for (let i = 0; i < bp.count; i++) bp.setZ(i, bp.getZ(i) - 0.9 * bp.getX(i) * bp.getX(i));             // wraps the back of whoever sits
      back.computeVertexNormals();
      const backM = addCast(new THREE.Mesh(back, seatMat), chairG); backM.position.set(0, 0.70, 0.245); backM.rotation.x = 0.12;
      tube(chairG, blackMat, [[0, 0.41, 0.05], [0, 0.41, 0.22], [0, 0.52, 0.285], [0, 0.68, 0.285]], 0.013);

      // 5) Estantería abierta sobre la pared Oeste, entre el rincón y la llave de luz
      const shelfG = group('Estantería Abierta (1,20 × 1,85 × 0,30 m)', 'Mobiliario', 1.20, 1.85, 0.30, 0, ['Estructura de acero negro y 5 estantes de nogal · amurar al muro Oeste', 'Termina 23 cm antes de la llave de luz y 44 cm antes de la puerta P3']);
      const sx = 13.575, sz = 13.05, levels = [0.12, 0.52, 0.92, 1.32, 1.80];
      for (const x of [sx, sx + 0.275]) for (const z of [sz, sz + 1.175]) block(shelfG, blackMat, [x, z, 0.022, 0.022, 0, 1.85], 1);
      for (const y of levels) block(shelfG, woodMat, [sx + 0.002, sz + 0.004, 0.292, 1.19, y, y + 0.026], 1);
      const books = [], BOOK = [0x5d6b66, 0xc8bca8, 0x8a4f35, 0x34393c, 0xe4dfd3, 0x9c8a72, 0x47555f];
      for (const [y, z0, z1] of [[0.546, 13.09, 13.62], [0.946, 13.55, 14.16], [1.346, 13.09, 13.44]]) for (let z = z0; z < z1;) {
        const w = 0.016 + rnd() * 0.026, h = 0.20 + rnd() * 0.075, d = 0.15 + rnd() * 0.05;
        books.push([sx + 0.03, z, d, w - 0.0015, y, y + h, pick(BOOK)]);
        z += w;
      }
      boxes(shelfG, plainMat, books);
      for (const [z, y, n] of [[13.70, 0.546, 3], [13.12, 0.946, 4]]) for (let i = 0; i < n; i++) block(shelfG, [paperMat, lacMat, sandMat][i % 3], [sx + 0.03 + i * 0.006, z + i * 0.008, 0.21, 0.28, y + i * 0.028, y + 0.026 + i * 0.028], 1);
      for (const z of [13.09, 13.49, 13.89]) { block(shelfG, sandMat, [sx + 0.02, z, 0.255, 0.33, 0.146, 0.40], 1); block(shelfG, blackMat, [sx + 0.275, z + 0.13, 0.004, 0.07, 0.31, 0.33], 1); }
      const vase = addCast(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.055, 0], [0.078, 0.05], [0.074, 0.11], [0.034, 0.18], [0.030, 0.22], [0.036, 0.235], [0.028, 0.235], [0.024, 0.20]].map(p => new THREE.Vector2(...p)), 32), potMat), shelfG);
      vase.position.set(sx + 0.14, 1.346, 13.72);
      block(shelfG, blackMat, [sx + 0.05, 13.90, 0.014, 0.20, 1.346, 1.60], 1);
      block(shelfG, paperMat, [sx + 0.062, 13.912, 0.004, 0.176, 1.358, 1.588], 1);
      cyl(shelfG, potMat, sx + 0.14, 1.886, 13.30, 0.070, 0.056, 0.12, 26);
      foliage(shelfG, [[sx + 0.14, 1.99, 13.30, 0.085], [sx + 0.20, 1.93, 13.36, 0.06], [sx + 0.25, 1.80, 13.38, 0.05], [sx + 0.26, 1.68, 13.40, 0.042], [sx + 0.16, 1.95, 13.21, 0.06]], 1, [0.66, 0.98, 0.62], 1.3, 0.9);

      // 6) Sillón de lectura y lámpara de pie, junto a la toma auxiliar Sur
      const armG = group('Sillón de Lectura', 'Mobiliario', 0.74, 0.78, 0.72, 0, ['Tapizado bouclé arena con patas de nogal, de espaldas a la ventana', 'Libera el barrido completo de la puerta P3']);
      armG.position.set(15.98, 0, 14.98); armG.rotation.y = -2.30 + Math.PI;
      for (const [w, h, d, r, x, y, z, rx] of [[0.56, 0.16, 0.56, 0.05, 0, 0.36, -0.04, 0], [0.72, 0.24, 0.62, 0.05, 0, 0.22, 0.01, 0], [0.72, 0.46, 0.15, 0.06, 0, 0.55, 0.27, 0.16], [0.13, 0.30, 0.60, 0.055, -0.31, 0.43, 0.01, 0], [0.13, 0.30, 0.60, 0.055, 0.31, 0.43, 0.01, 0]]) {
        const m = addCast(new THREE.Mesh(softGeo(w, h, d, r, 0.012, 12), sandMat), armG); m.position.set(x, y, z); m.rotation.x = rx;
      }
      const cush = addCast(new THREE.Mesh(rumple(softGeo(0.40, 0.32, 0.12, 0.045, 0.035, 16), 0.005, 2.6, 2), seatMat), armG); cush.position.set(0.03, 0.57, 0.12); cush.rotation.set(0.32, 0, 0.06);
      for (const x of [-0.28, 0.28]) for (const z of [-0.24, 0.24]) cyl(armG, woodMat, x, 0.055, z, 0.018, 0.012, 0.11, 12);
      const floorG = group('Lámpara de Pie', 'Iluminación', 0.34, 1.60, 0.34, 0, ['Pantalla de lino y caño negro, enchufada en la toma auxiliar Sur · se enciende con las luces de la oficina']);
      cyl(floorG, blackMat, 15.32, 0.012, 15.36, 0.13, 0.135, 0.022, 32);
      cyl(floorG, blackMat, 15.32, 0.72, 15.36, 0.009, 0.009, 1.40, 12);
      const shade = addCast(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.24, 36, 1, true), std(0xe9e1d2, 0.9, { side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.05 })), floorG); shade.position.set(15.32, 1.47, 15.36); shade.castShadow = false;
      shade.onBeforeRender = () => { shade.material.emissiveIntensity = Z.lensMat.emissiveIntensity * 0.22; };      // the linen glows while the office lights are on
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), Z.lensMat); bulb.position.set(15.32, 1.45, 15.36); floorG.add(bulb);

      // 7) Alfombra, cortinado, cuadro y planta
      rug(group('Alfombra Tejida (1,90 × 1,60 m)', 'Textiles', 1.90, 0.012, 1.60, 0, ['Pelo corto en tono arena, apta para las ruedas de la silla']), rugMat, [14.30, 13.38, 1.90, 1.60], 0.012);
      const curtG = group('Cortinado Doble Piso-Techo (Ventana V4)', 'Textiles', 2.66, H - 0.02, 0.11, 0.02, ['Riel negro de 2,66 m, paños laterales de lino y gasa traslúcida al centro, igual que en el resto de la casa']);
      block(curtG, blackMat, [16.475, 12.79, 0.085, 2.66, H - 0.035, H - 0.005], 0.4);
      for (const [z0, z1] of [[12.80, 13.07], [15.17, 15.44]]) curtain(curtG, drapeMat, 16.525, z0, z1, -1);
      curtain(curtG, gauzeMat, 16.551, 13.05, 15.19, -1, { gauze: true, depth: 0.014, pitch: 0.10 });
      const [ac, ag] = sheet(360, 480);                      // abstract print: hills in three tones
      ag.fillStyle = '#ece6da'; ag.fillRect(0, 0, 360, 480);
      ag.fillStyle = '#c98f5e'; ag.beginPath(); ag.arc(236, 158, 46, 0, 7); ag.fill();
      for (const [y, col, k] of [[270, '#a9ad9b', 0.9], [325, '#747e6d', 1.4], [385, '#3f4a42', 2.1]]) {
        ag.fillStyle = col; ag.beginPath(); ag.moveTo(0, 480);
        for (let x = 0; x <= 360; x += 12) ag.lineTo(x, y - 30 * Math.sin(x * 0.013 * k + k) - 12 * Math.sin(x * 0.03 + k * 3));
        ag.lineTo(360, 480); ag.fill();
      }
      const artG = group('Lámina Enmarcada (0,60 × 0,80 m)', 'Decoración', 0.60, 0.80, 0.025, 1.15, ['Lámina abstracta de sierras con marco de nogal, centrada a la altura de los ojos']);
      block(artG, woodMat, [14.62, 15.570, 0.60, 0.024, 1.15, 1.95], 1);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.555, 0.755), std(0xffffff, 0.75, { map: texture(ac, false, true) })); art.position.set(14.92, 1.55, 15.5685); art.rotation.y = Math.PI; artG.add(art);
      const plantG = group('Planta de Interior', 'Decoración', 0.52, 1.45, 0.52, 0, ['Maceta de cemento claro en el rincón Noroeste, a 2,6 m de la ventana: elegir una especie de media sombra']);
      cyl(plantG, potMat, 13.84, 0.17, 12.84, 0.155, 0.125, 0.34, 32);
      cyl(plantG, soilMat1, 13.84, 0.325, 12.84, 0.142, 0.142, 0.02, 24);
      branchedPlant(plantG, stemMat, [13.84, 0.33, 12.84], [[-0.03, 1.08, -0.03], [0.14, 0.92, 0.07], [-0.11, 0.80, 0.12], [0.10, 0.66, -0.10], [-0.10, 0.55, -0.08], [0.03, 0.46, 0.15]], { leaf: 0.085, tint: [0.58, 0.95, 0.60], size: 1.1 });
    }

