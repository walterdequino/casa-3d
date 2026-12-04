  // ---- Exact Per-Room Interior Bounds, Click-to-Inspect Floors & Floating Room Dimension Labels ----
  // Verified against Exp. 721 approved municipal sheet & Plano 92 (1:100) to < 1 cm
  const ROOM_BOUNDS = [
    { key: 'vestidor',   name: 'Vestidor',             sec: 'Interior',           x0: 12.416, x1: 15.152, z0:  6.109, z1:  8.307, h: 2.63, w: 2.74, d: 2.20, area:  6.01,
      plan: 'Exp. 721: 2,74 × 2,20 m · Plano 92: 2,75 × 2,20 m',
      extra: 'Placard Norte (60 cm) + pasillo libre (1,00 m) + Placard Sur (60 cm) = 2,20 m exactos' },
    { key: 'bano_ppal',  name: 'Baño Principal',       sec: 'Interior',           x0: 15.317, x1: 17.691, z0:  5.708, z1:  8.307, h: 2.63, w: 2.37, d: 2.60, area:  6.17,
      plan: 'Exp. 721: 2,38 × 2,62 m · Plano 92: 2,40 × 2,60 m',
      extra: 'Ducha completa Norte (2,37 × 0,76 m) bajo ventana V1 · Vanitory Este · Inodoro/Bidet Sur' },
    { key: 'dormitorio', name: 'Dormitorio Principal', sec: 'Interior',           x0: 12.416, x1: 17.043, z0:  8.472, z1: 12.440, h: 2.63, w: 4.63, d: 3.97, area: 18.36,
      plan: 'Exp. 721: 4,64 × 3,97 m · Plano 92: 4,65 × 3,95 m',
      extra: 'Cama King + mesas de luz + TV 55" OLED + Split Inverter 3500 fg en pared Oeste (pie de cama) · Acceso a Vestidor (P2) y V4 Este' },
    { key: 'oficina1',   name: 'Oficina Daniela (Of. 1)', sec: 'Interior',           x0: 13.557, x1: 16.593, z0: 12.573, z1: 15.595, h: 2.63, w: 3.04, d: 3.02, area:  9.17,
      plan: 'Exp. 721: 3,04 × 3,02 m · Plano 92: 3,05 × 3,00 m',
      extra: 'Split Inverter Grafito 3500 fg sobre puerta P3 · Punto Principal Wi-Fi / ONT Fibra · Puerta P3 y ventana V4 Este' },
    { key: 'oficina2',   name: 'Oficina Walter',       sec: 'Interior',           x0: 13.561, x1: 16.597, z0: 15.728, z1: 18.793, h: 2.63, w: 3.04, d: 3.07, area:  9.31,
      plan: 'Exp. 721: 3,04 × 3,07 m · Plano 92: 3,05 × 3,05 m',
      extra: 'Escritorio 2,55 m (3×24" + 2 torres PC) · TV 65" + PS5 · Split Inverter Grafito 3500 fg sobre P3 · Cortinado doble V4 Este' },
    { key: 'bano_serv',  name: 'Baño Servicio',        sec: 'Interior',           x0: 13.555, x1: 16.152, z0: 18.926, z1: 20.344, h: 2.63, w: 2.60, d: 1.42, area:  3.68,
      plan: 'Exp. 721: 2,60 × 1,42 m · Plano 92: 2,60 × 1,40 m',
      extra: 'Pared húmeda única Norte: Vanitory nogal 0,74 m + Bidet + Inodoro + Ducha walk-in Este bajo V6 · Puerta P2' },
    { key: 'pasillo',    name: 'Pasillo',              sec: 'Interior',           x0: 12.416, x1: 13.402, z0: 12.573, z1: 20.454, h: 2.63, w: 0.99, d: 7.77, area:  7.66,
      plan: 'Circulación libre 0,99 × 7,77 m (Exp. 721) · 1,00 × 7,75 m (Plano 92)',
      extra: 'Conecta zona social con oficinas, lavadero, dormitorio y salida PV2 (2,05 m) al Deck Oeste' },
    { key: 'lavadero',   name: 'Lavadero',             sec: 'Interior',           x0:  8.479, x1: 12.277, z0: 17.832, z1: 20.308, h: 2.63, w: 3.80, d: 2.48, area:  9.40,
      plan: 'Exp. 721: 3,80 × 2,49 m (4,13 m ext.) · Plano 92: 3,80 × 2,50 m',
      extra: 'Pared húmeda Sur (2,96 m · pileta + mesada Calacatta + lavarropas Inverter 10 kg + alacenas + barral) · Placard piso-techo Norte (2,14 m) · Zona Tender doble bajo V2 (techo retráctil + pie plegable) + radiador secarropa' },
    { key: 'cocina',     name: 'Cocina',               sec: 'Interior',           x0:  8.479, x1: 13.389, z0: 20.454, z1: 22.253, h: 2.63, w: 4.91, d: 1.73, area:  8.40,
      plan: 'Sector mesada: 3,80 × 1,73 m (6,59 m²) · Ancho total integrado: 4,91 × 1,73 m',
      extra: 'Cocina moderna en L abierta sin isla · Heladera Inverter Combi 1 puerta (70 × 70 × 185 cm) en mocheta Oeste + alacena superior separada (5 cm ventilación) + rincón L continuo Calacatta (cafetera espresso, air fryer, estante flotante) + bacha XL negro/bronce + lavavajillas 60 cm + anafe inducción 4 zonas + campana oculta LED + vitrina vidrio acanalado LED + zócalo flotante LED + torre ventilada con descarga térmica (horno eléctrico chico de apoyo 45–50 L + microondas común de apoyo 25–28 L) + riel magnético 48V' },
    { key: 'comedor',    name: 'Comedor',              sec: 'Interior',           x0:  8.479, x1: 13.389, z0: 22.253, z1: 26.320, h: 2.63, w: 4.91, d: 4.00, area: 19.64,
      plan: 'Exp. 721 y Plano 92: 4,91 × 4,00 m (entre ventanales PV1)',
      extra: 'Mesa principal nogal 2,40 × 1,06 m (8 personas) + 8 sillas bouclé + alfombra 3,20 × 2,00 m + colgante lineal LED 1,60 m + cortinados doble PV1 (4,00 × 2,25 m) Oeste y Este hacia Quincho' },
    { key: 'estar',      name: 'Estar',                sec: 'Interior',           x0:  8.479, x1: 13.389, z0: 26.320, z1: 28.858, h: 2.63, w: 4.91, d: 2.54, area: 12.46,
      plan: 'Exp. 721: 4,92 × 2,54 m · Plano 92: 4,93 × 2,55 m',
      extra: 'Muro TV Sur (nogal varillado + Calacatta + Smart TV 65" OLED + rack flotante LED) · Sofá 3 cuerpos bouclé + dúo mesas ratonas Calacatta/nogal + sillón cuero coñac + lámpara de pie + cuadro Oeste + Split Inverter 5500–6000 fg sobre la TV (muro Sur) · Hall ingreso P1 con consola flotante, espejo cápsula LED y cortinado doble V3' },
    { key: 'quincho',    name: 'Quincho',              sec: 'Galería y Exterior', x0: 13.554, x1: 17.700, z0: 20.509, z1: 26.087, h: 2.56, w: 4.15, d: 5.58, area: 23.13,
      plan: 'Exp. 721: 4,15 × 5,58 m · Plano 92: 4,15 × 5,60 m (4,00 m libre hasta asador)',
      extra: 'Galería semicubierta (h = 2,56 m) · Asador microcemento grafito con ladrillo refractario, parrilla en V con volante, brasero y leñero · Mesada granito negro con bacha PVD, cava 60 cm y estante LED · Isla waterfall Calacatta varillada + 2 banquetas · Mesa lapacho/nogal 6 pers. con colgante lineal y faja madera · Muro Sur varillado con bajorrelieve exterior texturado (1,10 × 0,82 m), repisa flotante nogal/acero (vasijas cerámicas, fanal LED y romero), carro bar SO y macetero escultórico SE' },
    { key: 'cochera',    name: 'Cochera Doble',        sec: 'Galería y Exterior', x0: 13.554, x1: 19.554, z0: 26.252, z1: 31.927, h: 2.56, w: 6.00, d: 5.68, area: 34.05,
      plan: 'Libre entre columnas: 6,00 × 5,68 m · Entre ejes/cotas plano: 6,00 × 5,84 m',
      extra: 'Semicubierta (h = 2,56 m · vano libre 6,00 m) · Cielorraso listonado lapacho + 2 líneas LED + cenefa frontal LED · Muro Norte varillado + cargador Wallbox EV + mueble taller antracita/granito + topes vehiculares + rejilla drenaje + placa dirección LED + maceteros escultóricos + Peugeot 3008 Ocean Blue' },
    { key: 'deck',       name: 'Deck Oeste',           sec: 'Galería y Exterior', x0: 10.250, x1: 12.250, z0: 13.600, z1: 17.670, h: 2.52, w: 2.00, d: 4.07, area:  8.14,
      plan: 'Exp. 721 y Plano 92: 2,00 × 4,07 m (8,14 m²)',
      extra: 'Deck de madera lapacho con pérgola voladiza (+2,52 m) y acceso PV2 desde pasillo' },
  ];
  const roomPickMeshes = {};
  for (const r of ROOM_BOUNDS) {
    const rw = r.x1 - r.x0, rd = r.z1 - r.z0;
    const pm = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.004, rd), pickMat);
    pm.position.set((r.x0 + r.x1) / 2, 0.003, (r.z0 + r.z1) / 2);
    pm.userData.isRoom = true;
    pm.userData.roomKey = r.key;
    tagInfo(pm, {
      isRoom: true,
      roomKey: r.key,
      name: r.name,
      cat: r.sec === 'Interior' ? 'Ambiente · Interior' : 'Ambiente · Galería / Exterior',
      w: r.w, h: r.h, d: r.d, area: r.area, y0: 0, y1: r.h,
      notes: [
        `Medidas interiores libres: ${num(r.w)} m (E–O) × ${num(r.d)} m (N–S) = ${num(r.area)} m²`,
        r.plan,
        r.extra
      ]
    });
    world.add(pm);
    roomPickMeshes[r.key] = pm;

    // Floating 3D room dimension badge
    const [c, g] = sheet(512, 138);
    g.fillStyle = 'rgba(18, 30, 40, 0.88)';
    g.beginPath();
    if (g.roundRect) g.roundRect(4, 4, 504, 130, 22); else g.rect(4, 4, 504, 130);
    g.fill();
    g.strokeStyle = '#58c4f6'; g.lineWidth = 4.5;
    g.stroke();
    g.fillStyle = '#ffffff';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 34px system-ui, "Segoe UI", Arial, sans-serif';
    g.fillText(r.name, 256, 46, 480);
    g.fillStyle = '#9fe2ff';
    g.font = '600 30px system-ui, "Segoe UI", Arial, sans-serif';
    g.fillText(`${num(r.w)} × ${num(r.d)} m · ${r.area.toFixed(1).replace('.', ',')} m²`, 256, 98, 480);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(c), depthTest: false, toneMapped: false }));
    const sc = Math.min(2.35, Math.max(1.45, Math.min(rw, rd) * 0.72));
    sp.scale.set(sc, sc * (138 / 512), 1);
    sp.renderOrder = 11;
    sp.position.set((r.x0 + r.x1) / 2, H + 0.18, (r.z0 + r.z1) / 2);
    sp.userData.baseH = r.h;
    roomTags.add(sp);
  }

  // ---- opening tags: what each opening is, in words --------------------------
  for (const [x, z, w, d, , , , type] of D.openings) {
    if (!type) continue;
    const t = D.types[type];
    const [c, g] = sheet(512, 128);
    g.fillStyle = 'rgba(255,255,255,.94)';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#2f6f8f'; g.lineWidth = 5;
    g.strokeRect(2.5, 2.5, 507, 123);
    g.fillStyle = '#16212a';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 32px system-ui, "Segoe UI", Arial, sans-serif';
    g.fillText(t.name, 256, 42, 490);
    g.font = '30px system-ui, "Segoe UI", Arial, sans-serif';
    g.fillText(`${type} · ${num(t.w)} × ${num(t.h)} m`, 256, 90, 490);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(c), depthTest: false, toneMapped: false }));
    sp.scale.set(2.2, 0.55, 1);
    sp.renderOrder = 10;
    sp.position.set(x + w / 2, 0, z + d / 2);
    tags.add(sp);
  }

