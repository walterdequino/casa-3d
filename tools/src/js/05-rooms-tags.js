  // ---- Exact Per-Room Interior Bounds, Click-to-Inspect Floors & Floating Room Dimension Labels ----
  // Verified against Exp. 721 approved municipal sheet & Plano 92 (1:100) to < 1 cm, except the depths of Pasillo, Cocina and
  // Comedor (boxes 7,88 / 1,80 / 4,07 m against 7,77 / 1,73 / 4,00 m quoted from the plan: open question, flagged in their cards).
  // Width, depth and area are NOT typed here: they are derived from the box right below the list.
  const ROOM_BOUNDS = [
    { key: 'vestidor',   name: 'Vestidor',             sec: 'Interior',           x0: 12.416, x1: 15.152, z0:  6.109, z1:  8.307, h: H,
      plan: 'Exp. 721: 2,74 × 2,20 m · Plano 92: 2,75 × 2,20 m',
      extra: 'Placard Norte (60 cm) + pasillo libre (1,00 m) + Placard Sur (60 cm) = 2,20 m exactos' },
    { key: 'bano_ppal',  name: 'Baño Principal',       sec: 'Interior',           x0: 15.317, x1: 17.691, z0:  5.708, z1:  8.307, h: H,
      plan: 'Exp. 721: 2,38 × 2,62 m · Plano 92: 2,40 × 2,60 m',
      extra: 'Ducha completa Norte ({w} × 0,76 m) bajo ventana V1 · Vanitory Este · Inodoro/Bidet Sur' },
    { key: 'dormitorio', name: 'Dormitorio Principal', sec: 'Interior',           x0: 12.416, x1: 17.043, z0:  8.472, z1: 12.440, h: H,
      plan: 'Exp. 721: 4,64 × 3,97 m · Plano 92: 4,65 × 3,95 m',
      extra: 'Cama King + mesas de luz + TV 55" OLED + Split Inverter 3500 frigorías en pared Oeste (pie de cama) · Acceso a Vestidor (P2) y V4 Este' },
    { key: 'oficina1',   name: 'Oficina Daniela (Of. 1)', sec: 'Interior',           x0: 13.557, x1: 16.593, z0: 12.573, z1: 15.595, h: H,
      plan: 'Exp. 721: 3,04 × 3,02 m · Plano 92: 3,05 × 3,00 m',
      extra: 'Split Inverter Grafito 3500 frigorías sobre puerta P3 · Puerta P3 y ventana V4 Este' },
    { key: 'oficina2',   name: 'Oficina Walter',       sec: 'Interior',           x0: 13.561, x1: 16.597, z0: 15.728, z1: 18.793, h: H,
      plan: 'Exp. 721: 3,04 × 3,07 m · Plano 92: 3,05 × 3,05 m',
      extra: 'Escritorio 2,55 m (3×24" + 2 torres PC) · TV 65" + PS5 · Split Inverter Grafito 3500 frigorías sobre P3 · Rack de red con ONT de fibra y router (muro Oeste) · Cortinado doble V4 Este' },
    { key: 'bano_serv',  name: 'Baño Servicio',        sec: 'Interior',           x0: 13.555, x1: 16.152, z0: 18.926, z1: 20.344, h: H,
      plan: 'Exp. 721: 2,60 × 1,42 m · Plano 92: 2,60 × 1,40 m',
      extra: 'Pared húmeda única Norte: Vanitory nogal 0,74 m + Bidet + Inodoro + Ducha walk-in Este bajo V6 · Puerta P2' },
    { key: 'pasillo',    name: 'Pasillo',              sec: 'Interior',           x0: 12.416, x1: 13.402, z0: 12.573, z1: 20.454, h: H,
      plan: 'Circulación libre 0,99 × 7,77 m (Exp. 721) · 1,00 × 7,75 m (Plano 92) · el modelo 3D mide {wd}: diferencia a verificar en obra',
      extra: 'Conecta zona social con oficinas, lavadero, dormitorio y salida PV2 (2,05 m) al Deck Oeste' },
    { key: 'lavadero',   name: 'Lavadero',             sec: 'Interior',           x0:  8.479, x1: 12.277, z0: 17.832, z1: 20.308, h: H,
      plan: 'Exp. 721: 3,80 × 2,49 m (4,13 m ext.) · Plano 92: 3,80 × 2,50 m',
      extra: 'Pared húmeda Sur (2,96 m · pileta + mesada Calacatta + lavarropas Inverter 10 kg + alacenas + barral) · Placard piso-techo Norte (2,14 m) · Zona Tender doble bajo V2 (techo retráctil + pie plegable) + radiador secarropa' },
    { key: 'cocina',     name: 'Cocina',               sec: 'Interior',           x0:  8.479, x1: 13.389, z0: 20.454, z1: 22.253, h: H,
      plan: 'Integrada al Comedor, sin muro entre ambos: el límite Sur del ambiente es una línea del modelo 3D, no una pared',
      extra: 'Cocina moderna en L abierta sin isla · Heladera Inverter Combi 1 puerta (70 × 70 × 185 cm) en mocheta Oeste + alacena superior separada (5 cm ventilación) + rincón L continuo Calacatta (cafetera espresso, air fryer, estante flotante) + bacha XL negro/bronce + lavavajillas 60 cm + anafe inducción 4 zonas + campana oculta LED + vitrina vidrio acanalado LED + zócalo flotante LED + torre ventilada con descarga térmica (horno eléctrico chico de apoyo 45–50 L + microondas común de apoyo 25–28 L) + riel magnético 48V' },
    { key: 'comedor',    name: 'Comedor',              sec: 'Interior',           x0:  8.479, x1: 13.389, z0: 22.253, z1: 26.320, h: H,
      plan: 'Exp. 721 y Plano 92: 4,91 × 4,00 m (entre ventanales PV1) · el modelo 3D mide {wd} hasta el límite con la Cocina: diferencia a verificar en obra',
      extra: 'Mesa principal nogal 2,40 × 1,06 m (8 personas) + 8 sillas bouclé + alfombra 3,20 × 2,00 m + colgante lineal LED 1,60 m + cortinados doble PV1 (4,00 × 2,25 m) Oeste y Este hacia Quincho' },
    { key: 'estar',      name: 'Estar',                sec: 'Interior',           x0:  8.479, x1: 13.389, z0: 26.320, z1: 28.858, h: H,
      plan: 'Exp. 721: 4,92 × 2,54 m · Plano 92: 4,93 × 2,55 m',
      extra: 'Muro TV Sur (nogal varillado + Calacatta + Smart TV 65" OLED + rack flotante LED) · Sofá 3 cuerpos bouclé + dúo mesas ratonas Calacatta/nogal + sillón cuero coñac + lámpara de pie + cuadro Oeste + Split Inverter 5500–6000 frigorías sobre la TV (muro Sur) · Hall ingreso P1 con consola flotante, espejo cápsula LED y cortinado doble V3' },
    { key: 'quincho',    name: 'Quincho',              sec: 'Galería y Exterior', x0: 13.554, x1: 17.700, z0: 20.509, z1: 26.087, h: 2.56,
      plan: 'Exp. 721: 4,15 × 5,58 m · Plano 92: 4,15 × 5,60 m (4,00 m libre hasta asador)',
      extra: 'Galería semicubierta (h = 2,56 m) · Asador microcemento grafito con ladrillo refractario, parrilla en V con volante, brasero y leñero · Mesada granito negro con bacha PVD, cava 60 cm y estante LED · Isla waterfall Calacatta varillada + 2 banquetas · Mesa lapacho/nogal 6 pers. con colgante lineal y faja madera · Ventilador de techo DC 52" entre isla y mesa · Muro Sur varillado con bajorrelieve exterior texturado (1,10 × 0,82 m), repisa flotante nogal/acero (vasijas cerámicas, fanal LED y romero), carro bar SO y macetero escultórico SE' },
    { key: 'cochera',    name: 'Cochera Doble',        sec: 'Galería y Exterior', x0: 13.554, x1: 19.554, z0: 26.252, z1: 31.927, h: 2.56,
      plan: 'Libre entre columnas: {wd} · Entre ejes/cotas plano: 6,00 × 5,84 m',
      extra: 'Semicubierta (h = 2,56 m · vano libre 6,00 m) · Cielorraso listonado lapacho + 2 líneas LED + cenefa frontal LED · Muro Norte varillado + topes vehiculares + rejilla drenaje + placa dirección LED + maceteros escultóricos + Peugeot 3008 Ocean Blue' },
    { key: 'deck',       name: 'Deck Oeste',           sec: 'Galería y Exterior', x0: 10.250, x1: 12.250, z0: 13.600, z1: 17.670, h: 2.52,
      plan: 'Exp. 721 y Plano 92: 2,00 × 4,07 m (8,14 m²)',
      extra: 'Deck de madera lapacho con pérgola voladiza (+2,52 m) y acceso PV2 desde pasillo' },
  ];
  // Sides to the cm (the plan's precision), area = their product: the two factors shown always multiply to the area shown.
  // dimTxt / areaTxt are the one format every card, badge and list uses; areas are kept to 4 decimals so sums stay exact.
  {
    const cm = v => Math.round(Math.round(v * 1000) / 10) / 100;
    for (const r of ROOM_BOUNDS) {
      r.w = cm(r.x1 - r.x0); r.d = cm(r.z1 - r.z0); r.area = Math.round(r.w * r.d * 1e4) / 1e4;
      r.dimTxt = `${num(r.w)} × ${num(r.d)} m`; r.areaTxt = `${num(r.area)} m²`;
      r.plan = r.plan.replace('{wd}', r.dimTxt); r.extra = r.extra.replace('{w}', num(r.w));
      // "Ir adentro de un ambiente" (shell.html holds only its first, empty option): same name and measure as the Medidas tab
      $('roomJump').add(new Option(`${r.name} · ${r.dimTxt} (${r.areaTxt})`, r.key));
    }
  }
  // Compact version of a floating label: one line of larger type on a badge just wide enough for it. fitLabel() below
  // swaps to it when the full label would be too small to read.
  function compactBadge(text, font, fill, stroke, ink) {
    const probe = sheet(1, 1)[1];
    probe.font = font;
    const [c, g] = sheet(Math.ceil(probe.measureText(text).width) + 56, 96);
    g.fillStyle = fill;
    g.beginPath();
    if (g.roundRect) g.roundRect(4, 4, c.width - 8, 88, 20); else g.rect(4, 4, c.width - 8, 88);
    g.fill();
    g.strokeStyle = stroke; g.lineWidth = 4.5;
    g.stroke();
    g.fillStyle = ink;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = font;
    g.fillText(text, c.width / 2, 50);
    return texture(c);
  }
  // Room and opening labels live on their own layer: in Realista they are drawn after the post-processing chain (25), whose
  // antialiasing, sharpening and ambient occlusion would smear and darken their text. Picking skips sprites anyway (29).
  const LABEL_LAYER = 5;                           // not 1 or 2: in VR three draws those for one eye only
  camera.layers.enable(LABEL_LAYER);
  const screenLabels = [];
  const labelsShown = () => screenLabels.some(o => { while (o && o.visible) o = o.parent; return !o; });
  const fitData = (sp, compact) => { screenLabels.push(sp); sp.layers.set(LABEL_LAYER); sp.userData.fit = { w: sp.scale.x, h: sp.scale.y, full: sp.material.map, compact, ca: compact.image.width / 96 }; };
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
        `Medidas interiores libres: ${num(r.w)} m (E–O) × ${num(r.d)} m (N–S) = ${r.areaTxt}`,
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
    g.fillText(`${r.dimTxt} · ${r.areaTxt}`, 256, 98, 480);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(c), depthTest: false, toneMapped: false }));
    const sc = Math.min(2.35, Math.max(1.45, Math.min(rw, rd) * 0.72));
    sp.scale.set(sc, sc * (138 / 512), 1);
    sp.renderOrder = 11;
    sp.position.set((r.x0 + r.x1) / 2, H + 0.18, (r.z0 + r.z1) / 2);
    sp.userData.baseH = r.h;
    sp.userData.roomKey = r.key;                 // a click on it goes into the room (29)
    fitData(sp, compactBadge(r.name, '700 50px system-ui, "Segoe UI", Arial, sans-serif', 'rgba(18, 30, 40, 0.88)', '#58c4f6', '#ffffff'));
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
    fitData(sp, compactBadge(type, '600 52px system-ui, "Segoe UI", Arial, sans-serif', 'rgba(255,255,255,.94)', '#2f6f8f', '#16212a'));
    tags.add(sp);
  }

  // ---- Labels never overlap: one screen-space pass over every floating label, right before each frame ----
  // Sources push a function returning items { obj, prio, corners(q, right, up), show(on) }: obj's visibility chain says
  // whether the label is drawn at all, corners() fills its 4 world corners. Drawn labels are projected in priority order
  // and one whose screen rectangle meets a label already placed is hidden (show(false)) until the view changes. Runs in
  // scene.onBeforeRender (hooked in 30-persistence-ui.js, after 27 sets the base hook; matrices are current there) and
  // only when the camera, the viewport or the labels changed.
  const labelSources = [];
  let labelUid = 0, labelKey = '';
  const _lq = [0, 1, 2, 3].map(() => new THREE.Vector3()), _lc = new THREE.Vector3(), _ls = new THREE.Vector3();
  const _lr = new THREE.Vector3(), _lu = new THREE.Vector3();
  // A camera-facing sprite (world size): its own material hides it, so its owner keeps toggling `visible` freely
  const spriteLabel = (sp, prio = sp.renderOrder) => ({ obj: sp, prio, show: on => { sp.material.visible = on; },
    fit: sp.userData.fit && (() => fitLabel(sp)),
    corners: (q, R, U) => {
      _lc.setFromMatrixPosition(sp.matrixWorld); _ls.setFromMatrixScale(sp.matrixWorld);
      for (let i = 0; i < 4; i++) q[i].copy(_lc).addScaledVector(R, (i & 1 ? 0.5 : -0.5) * _ls.x).addScaledVector(U, (i & 2 ? 0.5 : -0.5) * _ls.y);
    } });
  // A flat label sx × sz centred at (x, y, z) in obj's frame, lying in the plan
  const flatLabel = (obj, x, y, z, sx, sz, prio, show) => ({ obj, prio, show,
    corners: q => { for (let i = 0; i < 4; i++) q[i].set(x + (i & 1 ? sx : -sx) / 2, y, z + (i & 2 ? sz : -sz) / 2).applyMatrix4(obj.matrixWorld); } });
  // Readable at any distance: a room or opening label whose full version would be under FULL_PX tall on screen (type
  // of about 9 px) shows its compact version instead, name or code without the measure, never under COMPACT_PX tall.
  // Sizes depend on the camera only, so they are set in the declutter pass, which then tests the rectangles as drawn.
  const FULL_PX = 40, COMPACT_PX = 18;
  function fitLabel(sp) {
    const f = sp.userData.fit, depth = -_lc.setFromMatrixPosition(sp.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
    if (depth <= camera.near) return;
    const pxPerM = canvas.clientHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * depth);
    const compact = f.h * pxPerM < FULL_PX, h = compact ? Math.max(f.h * 0.6, COMPACT_PX / pxPerM) : f.h;
    sp.material.map = compact ? f.compact : f.full;
    sp.scale.set(compact ? h * f.ca : f.w, h, 1);
    sp.updateMatrixWorld();
  }
  function declutterLabels() {
    const live = [], W = canvas.clientWidth, H = canvas.clientHeight;
    let key = `${W}|${H}|${camera.projectionMatrix.elements[5]}|${camera.matrixWorld.elements.join()}`;
    for (const src of labelSources) for (const it of src()) {
      let p = it.obj;                                      // drawn = visible all the way up to the scene
      while (p && p.visible && p !== scene) p = p.parent;
      if (p !== scene) continue;
      it.uid = it.uid || ++labelUid;
      const m = it.obj.matrixWorld.elements;
      key += `|${it.uid}:${m[12]},${m[13]},${m[14]}`;
      live.push(it);
    }
    if (key === labelKey) return;
    labelKey = key;
    _lr.setFromMatrixColumn(camera.matrixWorld, 0); _lu.setFromMatrixColumn(camera.matrixWorld, 1);
    live.sort((a, b) => b.prio - a.prio);                // stable: same priority keeps the source order
    // 1ª Persona inside a room: the room tags are drawn over everything, so the other rooms' names would float on the
    // walls in front of the visitor. They come back in the open and in orbit. cameraRoom(): 27-lighting-apply.js.
    const indoors = navMode === 'fp' && !!cameraRoom();
    const placed = [];
    for (const it of live) {
      if (it.roomTag && indoors) { if (!it.hidden) { it.hidden = true; it.show(false); } continue; }
      if (it.fit) it.fit();
      it.corners(_lq, _lr, _lu);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, front = true;
      for (const p of _lq) {
        if (p.applyMatrix4(camera.matrixWorldInverse).z > -camera.near) { front = false; break; }
        p.applyMatrix4(camera.projectionMatrix);
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      }
      let hide = false;
      if (front) {
        const r = [(x0 + 1) * W / 2, (1 - y1) * H / 2, (x1 + 1) * W / 2, (1 - y0) * H / 2];
        hide = placed.some(o => r[0] < o[2] - 1 && r[2] > o[0] + 1 && r[1] < o[3] - 1 && r[3] > o[1] + 1);
        if (!hide) placed.push(r);
      }
      if (it.hidden !== hide) { it.hidden = hide; it.show(!hide); }
    }
  }
  {
    const rooms = roomTags.children.map(sp => Object.assign(spriteLabel(sp), { roomTag: true })), openings = tags.children.map(sp => spriteLabel(sp));
    labelSources.push(() => rooms, () => openings);
  }
  // Badges that share one plan height are spread apart in plan once, when they are built: the projection of coplanar
  // squares that do not overlap never overlaps, so the top views keep every badge (the screen pass only acts when
  // tilted). list: { x, z, s } (s = side), moved in place; `gap` m between neighbours.
  function spreadBadges(list, gap = 0.02) {
    for (let pass = 0; pass < 120; pass++) {
      let moved = false;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], m = (a.s + b.s) / 2 + gap, dx = b.x - a.x, dz = b.z - a.z, ox = m - Math.abs(dx), oz = m - Math.abs(dz);
        if (ox <= 1e-4 || oz <= 1e-4) continue;
        moved = true;
        if (ox < oz) { const d = (dx < 0 ? -ox : ox) / 2; a.x -= d; b.x += d; } else { const d = (dz < 0 ? -oz : oz) / 2; a.z -= d; b.z += d; }
      }
      if (!moved) return;
    }
  }
