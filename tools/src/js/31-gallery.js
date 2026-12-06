  // ---- Photorealistic Room Renders Gallery Modal (renders/ beside index.html, fetched on demand · up to 3 views per room) ----
  // file names the original JPG; the gallery shows its WebP copies (tools/renders.py: <name>-900.webp and <name>-1200.webp)
  const RENDER_GALLERY = [
    {
      key: 'dormitorio', name: 'Dormitorio Principal', variant: 1, tag: 'Opción 1', file: 'render-dormitorio-principal.jpg',
      desc: '4,63 × 3,97 m (18,4 m²) · Opción 1: Nogal varillado + colgante doble aro LED + veladores vidrio ámbar · Luz de día'
    },
    {
      key: 'dormitorio', name: 'Dormitorio Principal', variant: 2, tag: 'Opción 2', file: 'render-dormitorio-principal-2.jpg',
      desc: '4,63 × 3,97 m (18,4 m²) · Opción 2: Roble ahumado con filetes bronce + respaldo capitoné lino + apliques alabastro'
    },
    {
      key: 'dormitorio', name: 'Dormitorio Principal', variant: 3, tag: '3 · Noche', file: 'render-dormitorio-principal-3.jpg',
      desc: '4,63 × 3,97 m (18,4 m²) · Vista 3 (Noche / Contraplano): Muro Oeste con TV 55" OLED, rack flotante nogal LED 3000K y Split Inverter blanco perlado 3500 fg'
    },
    {
      key: 'vestidor', name: 'Vestidor', variant: 1, tag: 'Opción 1', file: 'render-vestidor.jpg',
      desc: '2,74 × 2,20 m (6,0 m²) · Opción 1: Placares nogal oscuro + vidrio ahumado negro mate (60 cm × 2 + pasillo 1,00 m) · Espejo LED'
    },
    {
      key: 'vestidor', name: 'Vestidor', variant: 2, tag: 'Opción 2', file: 'render-vestidor-2.jpg',
      desc: '2,74 × 2,20 m (6,0 m²) · Opción 2: Roble ahumado claro + vidrio acanalado bronce + banqueta curva bouclé + doble riel magnético'
    },
    {
      key: 'vestidor', name: 'Vestidor', variant: 3, tag: '3 · Noche', file: 'render-vestidor-3.jpg',
      desc: '2,74 × 2,20 m (6,0 m²) · Vista 3 (Noche / Contraplano): LED vertical 3000K interior en ambos placares, espejo arco retroiluminado y banqueta bouclé bajo V5'
    },
    {
      key: 'bano_ppal', name: 'Baño Principal', variant: 1, tag: 'Opción 1', file: 'render-bano-principal.jpg',
      desc: '2,37 × 2,60 m (6,2 m²) · Opción 1: Porcelanato gris claro y grafito 60×120 · Vanitory nogal varillado + Calacatta · Espejo rectangular LED'
    },
    {
      key: 'bano_ppal', name: 'Baño Principal', variant: 2, tag: 'Opción 2', file: 'render-bano-principal-2.jpg',
      desc: '2,37 × 2,60 m (6,2 m²) · Opción 2: Travertino arena cálido + basalto oscuro · Vanitory nogal liso + mesada travertino · Espejo esquinas curvas LED'
    },
    {
      key: 'bano_ppal', name: 'Baño Principal', variant: 3, tag: '3 · Ducha', file: 'render-bano-principal-3.jpg',
      desc: '2,37 × 2,60 m (6,2 m²) · Vista 3 (Noche / Ducha): Ducha walk-in Norte completa bajo V1 con nicho LED 3000K, mampara negra mate y vanitory nogal'
    },
    {
      key: 'oficina2', name: 'Oficina Walter', variant: 1, tag: 'Opción 1', file: 'render-oficina-walter.jpg',
      desc: '3,04 × 3,07 m (9,3 m²) · Opción 1: Nogal varillado + acero negro mate · Escritorio 3×24" + 2 torres PC · TV 65" OLED + PS5'
    },
    {
      key: 'oficina2', name: 'Oficina Walter', variant: 2, tag: 'Opción 2', file: 'render-oficina-walter-2.jpg',
      desc: '3,04 × 3,07 m (9,3 m²) · Opción 2: Roble ahumado + gris grafito + LED ámbar cálido · Escritorio 3×24" + 2 torres PC · TV 65" OLED + PS5'
    },
    {
      key: 'oficina2', name: 'Oficina Walter', variant: 3, tag: '3 · Noche', file: 'render-oficina-walter-3.jpg',
      desc: '3,04 × 3,07 m (9,3 m²) · Vista 3 (Noche / Split + TV): Setup triple monitor + TV 65" OLED + PS5 + Split Inverter Grafito 3500 fg sobre P3 + garganta LED 3000K'
    },
    {
      key: 'bano_serv', name: 'Baño Servicio', variant: 1, tag: 'Opción 1', file: 'render-bano-servicio.jpg',
      desc: '2,60 × 1,42 m (3,7 m²) · Opción 1: Porcelanato gris piedra y grafito 60×120 · Vanitory nogal varillado + Calacatta · Espejo circular LED Ø 70 · Ducha walk-in'
    },
    {
      key: 'bano_serv', name: 'Baño Servicio', variant: 2, tag: 'Opción 2', file: 'render-bano-servicio-2.jpg',
      desc: '2,60 × 1,42 m (3,7 m²) · Opción 2: Travertino arena cálido + basalto oscuro · Vanitory nogal/roble liso + mesada travertino · Espejo cápsula LED · Detalles negro mate'
    },
    {
      key: 'bano_serv', name: 'Baño Servicio', variant: 3, tag: '3 · Noche', file: 'render-bano-servicio-3.jpg',
      desc: '2,60 × 1,42 m (3,7 m²) · Vista 3 (Noche / Contraplano): Ducha walk-in Este bajo V6 con nicho LED cálido, espejo circular retroiluminado y vanitory nogal varillado'
    },
    {
      key: 'lavadero', name: 'Lavadero', variant: 1, tag: 'Opción 1', file: 'render-lavadero.jpg',
      desc: '3,80 × 2,48 m (9,4 m²) · Opción 1: Nogal varillado + porcelanato gris piedra y grafito 60×120 + mesada Calacatta · Lavarropas + pileta + placard piso-techo LED + doble tender bajo V2 + radiador secarropa'
    },
    {
      key: 'lavadero', name: 'Lavadero', variant: 2, tag: 'Opción 2', file: 'render-lavadero-2.jpg',
      desc: '3,80 × 2,48 m (9,4 m²) · Opción 2: Travertino arena cálido + piso basalto + roble ahumado · Mesada travertino + barral perchas + placard piso-techo LED + doble tender (techo retráctil + pie) + radiador secarropa'
    },
    {
      key: 'lavadero', name: 'Lavadero', variant: 3, tag: '3 · Noche', file: 'render-lavadero-3.jpg',
      desc: '3,80 × 2,48 m (9,4 m²) · Vista 3 (Noche / Tender): Placard piso-techo nogal con marco LED 3000K, doble tender (techo retráctil + pie) bajo V2, radiador secarropa negro y mesada Calacatta'
    },
    {
      key: 'cocina', name: 'Cocina', variant: 1, tag: 'Opción 1', file: 'render-cocina.jpg',
      desc: '3,80 × 1,73 m abierta sin isla · Opción 1 (Actualizada): Nogal oscuro + Calacatta continuo en L · Heladera Inverter Combi 1 puerta (70 cm) con 5 cm ventilación + café/air fryer + bacha XL + lavavajillas + anafe + torre ventilada con horno eléctrico chico y microondas común de apoyo'
    },
    {
      key: 'cocina', name: 'Cocina', variant: 2, tag: 'Opción 2', file: 'render-cocina-2.jpg',
      desc: '3,80 × 1,73 m abierta sin isla · Opción 2 (Actualizada Serrano): Roble ahumado + alacenas greige mate + travertino arena continuo en L · Heladera 1 puerta (70 cm) + café/air fryer + vitrina acanalada LED + torre con horno eléctrico chico y microondas común de apoyo'
    },
    {
      key: 'cocina', name: 'Cocina', variant: 3, tag: '3 · Noche', file: 'render-cocina-3.jpg',
      desc: '3,80 × 1,73 m abierta sin isla · Vista 3 (Noche 3000K): Riel magnético 48V, LED bajo alacena, vitrina acanalada y zócalo flotante · Heladera 1 puerta (70 cm) y torre ventilada con horno chico + microondas de apoyo'
    },
    {
      key: 'comedor', name: 'Comedor', variant: 1, tag: 'Opción 1', file: 'render-comedor.jpg',
      desc: '4,91 × 4,00 m (19,6 m² · h = 2,60 m) · Opción 1: Moderno cálido-oscuro · Mesa nogal oscuro 2,40 × 1,06 m (8 pers.) sobre pedestal negro/bronce + sillas bouclé gris piedra + alfombra greige + colgante lineal LED 1,60 m + cortinados doble PV1'
    },
    {
      key: 'comedor', name: 'Comedor', variant: 2, tag: 'Opción 2', file: 'render-comedor-2.jpg',
      desc: '4,91 × 4,00 m (19,6 m² · h = 2,60 m) · Opción 2: Serrano cálido-claro · Mesa roble ahumado 2,40 × 1,06 m (8 pers.) + sillas lino crema bouclé + alfombra arena + colgante lineal bronce/negro LED + cortinados lino en doble PV1'
    },
    {
      key: 'comedor', name: 'Comedor', variant: 3, tag: '3 · Noche', file: 'render-comedor-3.jpg',
      desc: '4,91 × 4,00 m (19,6 m²) · Vista 3 (Atardecer / Noche 3000K): Colgante lineal LED encendido sobre mesa 8 personas, doble PV1 hacia jardín iluminado y Quincho, con Cocina cálida al fondo'
    },
    {
      key: 'estar', name: 'Estar / Living', variant: 1, tag: 'Opción 1', file: 'render-estar.jpg',
      desc: '4,91 × 2,54 m (12,5 m² integrado al Comedor) · Opción 1: Moderno cálido-oscuro · Muro TV nogal varillado + Calacatta + OLED 65" + rack flotante LED · Sofá bouclé gris piedra + sillón cuero coñac + Split Inverter en pared Oeste + hall ingreso P1'
    },
    {
      key: 'estar', name: 'Estar / Living', variant: 2, tag: 'Opción 2', file: 'render-estar-2.jpg',
      desc: '4,91 × 2,54 m (12,5 m² integrado al Comedor) · Opción 2: Serrano cálido-claro · Muro TV roble ahumado + travertino arena + OLED 65" · Sofá bouclé crema + mesas nido travertino/roble + sillón caramelo + Split Inverter en pared Oeste'
    },
    {
      key: 'quincho', name: 'Quincho', variant: 1, tag: 'Opción 1', file: 'render-quincho.jpg',
      desc: '4,15 × 5,58 m (23,1 m² · h = 2,56 m) · Opción 1: Moderno cálido-oscuro · Asador microcemento grafito + parrilla en V + mesada granito negro + cava 60 cm + isla waterfall Calacatta varillada + mesa 6 pers. (sin TV)'
    },
    {
      key: 'quincho', name: 'Quincho', variant: 2, tag: 'Opción 2', file: 'render-quincho-2.jpg',
      desc: '4,15 × 5,58 m (23,1 m² · h = 2,56 m) · Opción 2: Mediterráneo serrano cálido-claro · Asador microcemento piedra arena + mesada travertino + bajomesada roble y cava 60 cm + isla waterfall travertino + iluminación 3000K (sin TV)'
    },
    {
      key: 'quincho', name: 'Quincho', variant: 3, tag: '3 · Noche', file: 'render-quincho-3.jpg',
      desc: '4,15 × 5,58 m (23,1 m²) · Vista 3 (Atardecer / Noche 3000K): Asador encendido con brasas y volante negro, cava iluminada, isla Calacatta con LED, mesa lapacho 6 pers. y bajorrelieve exterior (sin TV) mirando las sierras'
    },
    {
      key: 'cochera', name: 'Cochera Exterior', variant: 1, tag: 'Opción 1', file: 'render-cochera.jpg',
      desc: '6,00 × 5,68 m (34,1 m² · vano libre 6,00 m · h = 2,56 m) · Opción 1: Atardecer / Hora Dorada · Columnas piedra serrana + cielorraso listonado lapacho con LEDs + Peugeot 3008 Ocean Blue + placa "283"'
    },
    {
      key: 'cochera', name: 'Cochera Exterior', variant: 2, tag: 'Opción 2', file: 'render-cochera-2.jpg',
      desc: '6,00 × 5,68 m (34,1 m² · vano libre 6,00 m · h = 2,56 m) · Opción 2: Luz de Día Serrana · Cochera semicubierta abierta al Este con cielorraso madera y líneas LED + Peugeot 3008 Ocean Blue + acceso P1'
    },
  ];
  const RENDER_ROOMS = [];
  for (const r of RENDER_GALLERY) {
    if (!RENDER_ROOMS.some(x => x.key === r.key)) RENDER_ROOMS.push({ key: r.key, name: r.name });
  }
  let curRenderIdx = Math.max(0, RENDER_GALLERY.findIndex(r => r.key === 'estar')), activeRoomKey = '';   // opens on the living room, as the service page does
  const rmTabs = $('rmTabs'), rmVariants = $('rmVariants');
  RENDER_ROOMS.forEach(room => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.room = room.key;
    b.textContent = room.name;
    b.addEventListener('click', () => {
      const curVar = RENDER_GALLERY[curRenderIdx].variant;
      const idx = RENDER_GALLERY.findIndex(x => x.key === room.key && x.variant === curVar);
      showRender(idx >= 0 ? idx : RENDER_GALLERY.findIndex(x => x.key === room.key));
    });
    rmTabs.appendChild(b);
  });
  function syncRenderBtn() {
    const hits = RENDER_GALLERY.filter(r => r.key === activeRoomKey);
    $('btnRenders').textContent = `🖼️ Imágenes (${hits.length || RENDER_GALLERY.length})`;   // short: the dock must not grow inside a room
    $('btnRenders').title = hits.length ? `Imágenes realistas · ${hits[0].name}` : 'Imágenes realistas de los ambientes';
  }
  syncRenderBtn();
  // The images are only requested while the gallery is open; the neighbours are fetched ahead so the arrows feel instant.
  const rmDlg = $('renderModal'), rmImg = $('rmImg'), rmOffline = $('rmOffline');
  const renderSrc = (file, w) => `renders/${file.slice(0, -4)}-${w}.webp`;
  const setRenderImg = (img, file) => Object.assign(img, { sizes: '100vw', srcset: `${renderSrc(file, 900)} 900w, ${renderSrc(file, 1200)} 1200w`, src: renderSrc(file, 1200) });
  const setRenderOffline = off => { rmOffline.hidden = !off; rmImg.hidden = off; };
  rmImg.addEventListener('load', () => setRenderOffline(false));
  rmImg.addEventListener('error', () => setRenderOffline(true));
  const syncNet = () => {
    $('netBanner').hidden = navigator.onLine !== false;
    if (navigator.onLine !== false && rmDlg.open && !rmOffline.hidden) showRender(curRenderIdx);   // back online: retry
  };
  addEventListener('online', syncNet);
  addEventListener('offline', syncNet);
  syncNet();
  function showRender(idx) {
    const n = RENDER_GALLERY.length;
    curRenderIdx = ((idx % n) + n) % n;
    const item = RENDER_GALLERY[curRenderIdx];
    setRenderImg(rmImg, item.file);
    setRenderOffline(navigator.onLine === false && !(rmImg.complete && rmImg.naturalWidth));
    for (const d of [-1, 1]) setRenderImg(new Image(), RENDER_GALLERY[(curRenderIdx + d + n) % n].file);
    $('rmImg').alt = `Imagen realista · ${item.name} (${item.tag || 'Opción ' + item.variant})`;
    $('rmTitle').textContent = `${item.name} · ${item.tag || 'Opción ' + item.variant}`;
    $('rmDesc').textContent = item.desc;
    for (const b of rmTabs.children) b.classList.toggle('on', b.dataset.room === item.key);
    const sameRoom = RENDER_GALLERY.map((r, i) => ({ r, i })).filter(x => x.r.key === item.key);
    rmVariants.innerHTML = '';
    for (const { r, i } of sameRoom) {
      const vb = document.createElement('button');
      vb.type = 'button';
      vb.textContent = r.tag || `Opción ${r.variant}`;
      vb.classList.toggle('on', i === curRenderIdx);
      vb.addEventListener('click', () => showRender(i));
      rmVariants.appendChild(vb);
    }
  }
  function openRenderModal(roomKey = null) {
    const target = roomKey || activeRoomKey;
    const idx = RENDER_GALLERY.findIndex(r => r.key === target);
    showRender(idx >= 0 ? idx : curRenderIdx);
    navKeys.clear();
    if (!rmDlg.open) rmDlg.showModal();          // inert page, focus moves in and returns to the opener on close
    syncBack();                                  // the phone's Back button closes the gallery (30)
  }
  function closeRenderModal() { rmDlg.close(); }
  rmDlg.addEventListener('close', () => { $('rmBox').classList.remove('full'); syncBack(); });
  // Touch or click on the picture: it takes the whole screen at full height (drag sideways to see the rest, pinch to
  // zoom as on any page); again, and the gallery comes back.
  rmImg.addEventListener('click', () => {
    const stage = rmImg.parentNode;
    $('rmBox').classList.toggle('full');
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;   // starts on the middle of the picture
  });
  function stepRender(delta) { showRender(curRenderIdx + delta); }

  $('btnRenders').addEventListener('click', () => openRenderModal());
  $('rmClose').addEventListener('click', closeRenderModal);
  $('rmPrev').addEventListener('click', () => stepRender(-1));
  $('rmNext').addEventListener('click', () => stepRender(1));
  $('rmJump').addEventListener('click', () => {
    const item = RENDER_GALLERY[curRenderIdx];
    closeRenderModal();
    activeRoomKey = item.key;
    $('roomJump').value = item.key;
    syncRenderBtn();
    jumpToRoom(item.key);
  });
  rmDlg.addEventListener('click', e => { if (e.target === rmDlg) closeRenderModal(); });

  $('tags').addEventListener('change', apply);
  $('roomTags').addEventListener('change', apply);
  for (const b of document.querySelectorAll('.navmodes button')) {
    b.addEventListener('click', () => { if (b.dataset.nav !== navMode) toggleFp(); });
  }
  $('roomJump').addEventListener('change', e => {
    const k = e.target.value;
    activeRoomKey = k || '';
    syncRenderBtn();
    if (k) {
      jumpToRoom(k);
      e.target.blur(); // keep WASD/Arrows immediately usable after picking a room
    }
  });
  $('vPersp').addEventListener('click', () => { activeRoomKey = ''; $('roomJump').value = ''; syncRenderBtn(); view(); });
  $('vTop').addEventListener('click', () => { activeRoomKey = ''; $('roomJump').value = ''; syncRenderBtn(); view('top'); });
  $('vEye').addEventListener('click', () => {
    activeRoomKey = ''; $('roomJump').value = ''; syncRenderBtn(); view('eye');
    if (!$('real').checked) transitionVisualMode(true, false);        // the street only exists in Realista
  });
  $('reset').addEventListener('click', () => { activeRoomKey = ''; $('roomJump').value = ''; syncRenderBtn(); reset(); });
  addEventListener('resize', resize);

  controls.addEventListener('change', () => { if (navMode === 'orbit') save(); });


