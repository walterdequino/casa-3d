  // Remember what the user was looking at (checkboxes + sun + lighting + camera + nav mode) across reloads, in this browser only.
  // A shared link carries the same state in ?view= (base64 of the JSON): it wins over this browser's memory once and
  // is then dropped from the address, so a reload keeps whatever the visitor changed afterwards.
  // An open plan layer (its HUD) goes in too, as layer: the HUD's id. Its switches are the ones from before it opened
  // (layerBoxes, taken by its dock button below), which closing it gives back, and reopen() opens it with that button.
  // [data-keep] marks one more control to keep (a <select> or a checkbox, with an id): its value goes in keep.
  const KEY = storeKey('view'), BOXES = ['real', 'hq', 'roof', 'tags', 'roomTags', 'night', 'pvShow'];
  const LAYER_BTNS = { hvacHud: 'btnHvacSim', elecHud: 'btnElecPlan', redHud: 'btnRedPlan', aguaHud: 'btnAguaPlan', solarHud: 'btnSolar', segHud: 'btnSegPlan', recsHud: 'btnRecs', askHud: 'btnAsk' };
  const openHud = () => document.querySelector('aside[id$="Hud"]:not([hidden])');
  let saving = 0, layerBoxes = null;
  function viewState() {
    const s = { pos: camera.position.toArray(), target: controls.target.toArray(), navMode, hour: sunHour, season, wallMode, lightState, keep: {}, layout: layout.all() };
    for (const id of BOXES) s[id] = $(id).checked;
    const hud = openHud();
    if (hud) Object.assign(s, layerBoxes, { layer: hud.id });
    for (const el of document.querySelectorAll('[data-keep]')) s.keep[el.id] = el.type === 'checkbox' ? el.checked : el.value;
    return s;
  }
  // The saved camera, the saved layer (opened by its dock button, after the camera: that is the view it flies back to
  // on closing) and the kept controls, then the saved camera again over the layer's own framing
  function reopen(s) {
    const cam = () => { cancelFocusAnim(); camera.position.fromArray(s.pos); controls.target.fromArray(s.target); };
    const btn = LAYER_BTNS[s.layer] && $(LAYER_BTNS[s.layer]), keep = s.keep && typeof s.keep === 'object' ? s.keep : {};
    cam();
    if (btn && btn.getAttribute('aria-pressed') !== 'true') btn.click();
    for (const el of document.querySelectorAll('[data-keep]')) {
      const v = keep[el.id], box = el.type === 'checkbox';
      if (box ? typeof v !== 'boolean' || v === el.checked : v === el.value || ![...(el.options || [])].some(o => o.value === v)) continue;
      if (box) el.checked = v; else el.value = v;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    cam();
  }
  function save() {
    clearTimeout(saving);
    saving = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(viewState())); } catch (e) { /* storage blocked */ }
    }, 300);
  }
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-keep]')) save(); });
  function restore() {
    const query = new URLSearchParams(location.search), shared = query.get('view');
    let s;
    try { s = JSON.parse(shared ? atob(shared) : AUTOMATED ? null : localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (shared) {
      query.delete('view');
      const rest = query.toString();
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    }
    const point = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
    if (!s || typeof s !== 'object') return false;
    const cam = point(s.pos) && point(s.target);   // without one («Guardar», 34b): the first view of the house
    if (!cam && !(s.keep && typeof s.keep === 'object')) return false;
    for (const id of BOXES) if (typeof s[id] === 'boolean') $(id).checked = s[id];
    if (CASA_QUALITY.tier === 'low' || !CASA_QUALITY.hqAllowed) $('hq').checked = false;   // low tier opens in 3D; Realista stays one click away
    if (Number.isFinite(s.hour)) sunHour = Math.max(0, Math.min(24, s.hour));
    else if (s.night) sunHour = 21.5;
    if (Object.hasOwn(SEASONS, s.season)) season = s.season;
    if (s.wallMode === 'solid' || s.wallMode === 'xray' || s.wallMode === 'hidden') wallMode = s.wallMode;
    if (s.lightState && typeof s.lightState === 'object') {
      const ls = defaultLightState();
      if (s.lightState.override === true || s.lightState.override === false || s.lightState.override === null) ls.override = s.lightState.override;
      if (s.lightState.tone === 'warm' || s.lightState.tone === 'cool') ls.tone = s.lightState.tone;
      if (s.lightState.zones) for (const k of ZONE_KEYS) {
        const z = s.lightState.zones[k];
        if (typeof z === 'boolean') ls.zones[k] = z;
      }
      lightState = ls;
    }
    const wantRestReal = $('real').checked, wantRestHq = wantRestReal && $('hq').checked;
    if (wantRestHq) {
      $('hq').checked = false;
      apply();
      setTimeout(() => transitionVisualMode(true, true, { syncAux: false }), 60);
    } else {
      apply();
    }
    if (!cam) { view(); s.pos = camera.position.toArray(); s.target = controls.target.toArray(); }
    reopen(s);
    if (s.navMode === 'fp') {
      setNavMode('fp', false);
      syncFpAnglesFromLook();
      applyFpCamera();
    } else {
      setNavMode('orbit', false);
      pivotOnView();                            // a view saved with the target floating close ahead (26) comes back at full pace
      controls.update();
      updateCompass();
      render();
    }
    return true;
  }
  function reset(plain) {                       // plain === true: Plano whatever the page's casa-start says
    $('real').checked = $('hq').checked = $('roof').checked = $('night').checked = false;
    $('tags').checked = true;
    $('roomTags').checked = true;
    sunHour = 15.5; season = 'equinox'; wallMode = 'solid';
    lightState = defaultLightState();
    clearSelection();
    apply();
    view();                                     // "Perspectiva": the whole house, beside the open menu
    if (plain !== true && CASA.start === 'real') transitionVisualMode(true, false);   // the demo opens in 3D
  }
  // Floating labels never overlap (05-rooms-tags.js): one pass right before each frame, chained after 27's exposure hook
  const declutterPrev = scene.onBeforeRender;
  scene.onBeforeRender = (...a) => { declutterPrev.apply(scene, a); declutterLabels(); };

  // ---- Studio Sidebar Collapse, Tabs, Visual Mode Bar & Floating Dock Bindings ----
  function setPanelCollapsed(collapsed) {
    $('panel').classList.toggle('collapsed', !!collapsed);
    $('panelToggle').hidden = !collapsed;
    syncBack();
  }
  // ---- Back (the phone's button or gesture, the browser's arrow) closes what is open before it leaves the page ----
  // One history entry stands for "something is open": Back pops it and the top layer closes; while more stay open
  // the entry goes back in. Closing by hand (×, Esc) pops it too, so Back never has a dead step. Not in automated runs.
  const phoneMenu = matchMedia('(max-width: 720px)');
  const backLayers = [
    [() => rmDlg.open, () => closeRenderModal()],
    [() => !$('inspector').hidden, () => clearSelection()],   // an element's card: over a plan layer, it goes first
    [() => !!openHud(), () => closeOverlays()],
    [() => navMode === 'fp', () => setNavMode('orbit')],
    [() => phoneMenu.matches && !$('panel').classList.contains('collapsed'), () => setPanelCollapsed(true)],
  ];
  let backBusy = false, backReady = false;       // ready once the page has started (34): nothing is pushed while it builds
  // backSelf: our own history.back() is on its way. It lands asynchronously, so a layer opened meanwhile (a HUD tapped
  // while the menu folds, the 1ª Persona a closed HUD flies back to) must not be taken for the user's Back.
  let backSelf = false;
  function syncBack() {
    if (AUTOMATED || backBusy || backSelf || !backReady) return;
    const open = backLayers.some(([on]) => on()), held = !!(history.state && history.state.casaBack);
    if (open && !held) history.pushState({ casaBack: 1 }, '');
    else if (!open && held) { backSelf = true; history.back(); }
  }
  addEventListener('popstate', () => {
    if (backSelf) { backSelf = false; syncBack(); return; }   // our own step back: close nothing, re-push if something opened
    const top = backLayers.find(([on]) => on());
    if (!top) return;
    backBusy = true;
    top[1]();
    backBusy = false;
    syncBack();
  });
  new MutationObserver(syncBack).observe($('inspector'), { attributes: true, attributeFilter: ['hidden'] });
  $('btnPanelCollapse').addEventListener('click', () => setPanelCollapsed(true));
  $('panelToggle').addEventListener('click', () => setPanelCollapsed(false));
  // Phones and portrait tablets open with the menu folded: the first thing seen is the house, not the menu
  if (matchMedia('(max-width: 720px), (max-width: 1024px) and (orientation: portrait)').matches) setPanelCollapsed(true);
  // A row of buttons wider than its place slides with the mouse too: the wheel, or dragging it (a drag does not click)
  function slideByMouse(el) {
    const slides = () => el.scrollWidth > el.clientWidth + 6;
    el.addEventListener('wheel', e => {
      if (e.deltaX || e.ctrlKey || !slides()) return;
      e.preventDefault();
      el.scrollLeft += e.deltaMode ? e.deltaY * 30 : e.deltaY;
    }, { passive: false });
    let from = null, slid = false;
    el.addEventListener('pointerdown', e => { slid = false; from = e.pointerType === 'mouse' && e.button === 0 && slides() ? [e.clientX, el.scrollLeft] : null; });
    addEventListener('pointermove', e => {
      if (!from || (!slid && Math.abs(e.clientX - from[0]) < 6)) return;
      slid = true;
      el.scrollLeft = from[1] - (e.clientX - from[0]);
    });
    addEventListener('pointerup', () => { from = null; });
    el.addEventListener('click', e => { if (slid) { slid = false; e.stopPropagation(); e.preventDefault(); } }, true);
  }
  // The dock can be wider than the window: it slides with its slider, the arrows at its ends, the mouse wheel or by
  // dragging it. Phones swipe it, and the end with more buttons fades out
  {
    const dock = $('actionDock'), still = matchMedia('(prefers-reduced-motion: reduce)');
    const more = () => {
      const max = dock.scrollWidth - dock.clientWidth;
      dock.classList.toggle('slides', max > 6);
      dock.classList.toggle('less', dock.scrollLeft > 6);
      dock.classList.toggle('more', dock.scrollLeft < max - 6);
    };
    for (const [cls, dir, txt] of [['prev', -1, '‹'], ['next', 1, '›']]) {      // for the mouse: Tab already brings each button into view
      const b = document.createElement('button');
      b.type = 'button'; b.tabIndex = -1; b.className = `dk-go ${cls}`; b.textContent = txt;
      b.setAttribute('aria-hidden', 'true');
      b.addEventListener('click', () => dock.scrollBy({ left: dir * dock.clientWidth * 0.6, behavior: still.matches ? 'auto' : 'smooth' }));
      dock[dir < 0 ? 'prepend' : 'append'](b);
    }
    dock.addEventListener('scroll', more, { passive: true });
    slideByMouse(dock);
    new ResizeObserver(more).observe(dock);
    addEventListener('resize', more);
    setTimeout(more, 0);                         // once the later modules have set their buttons' texts
  }
  // Phones: a plan HUD is a bottom sheet and the open menu would cover its header (grip, fold, ×); a mode, a camera, a
  // view or a room chosen in the menu folds it too, so what was chosen shows in the 3D
  const foldOnPhone = () => { if (phoneMenu.matches) setPanelCollapsed(true); };
  for (const b of [...Object.values(LAYER_BTNS), 'vPersp', 'vTop', 'vEye', 'reset', 'rmJump'].map($)) b.addEventListener('click', foldOnPhone);
  for (const b of document.querySelectorAll('[data-vmode], [data-nav]')) b.addEventListener('click', foldOnPhone);
  $('roomJump').addEventListener('change', foldOnPhone);

  // ---- Floating panels: drag by the header (or arrow keys on its grip), double-click / Home puts it back, fold ----
  // The panels are siblings of the canvas, so their pointer events never reach OrbitControls or the 1ª Persona drag.
  let frontPanel = null;
  function raisePanel(el) {                     // 29: over the dock (27) and the menu (28), under its toggle (30)
    if (frontPanel === el) return;
    if (frontPanel) frontPanel.style.zIndex = '';
    (frontPanel = el).style.zIndex = 29;
  }
  for (const el of [$('panel'), $('inspector'), $('hvacHud'), $('elecHud'), $('redHud'), $('aguaHud'), $('solarHud'), $('recsHud'), $('segHud'), $('askHud')]) {
    const head = el.querySelector('.st-head, .ins-head, .hv-head, .eh-head'), grip = head.querySelector('.pn-grip');
    const control = e => { const c = e.target.closest('button, input, select, textarea, a, label'); return c && c !== grip; };
    const place = (x, y) => {                   // clamped to the viewport; inline left/top override the CSS layout
      el.style.left = Math.max(0, Math.min(x, innerWidth - el.offsetWidth)) + 'px';
      el.style.top = Math.max(0, Math.min(y, innerHeight - el.offsetHeight)) + 'px';
      el.style.right = el.style.bottom = 'auto';
    };
    const clamp = () => { if (el.style.left && el.offsetWidth) place(el.offsetLeft, el.offsetTop); };   // offset*: fixed box, no transform
    const home = () => { el.style.left = el.style.top = el.style.right = el.style.bottom = ''; };
    let drag = null;
    el.addEventListener('pointerdown', () => raisePanel(el));
    el.addEventListener('focusin', () => raisePanel(el));
    head.addEventListener('pointerdown', e => {
      if (e.button !== 0 || control(e)) return;
      drag = { x: e.clientX, y: e.clientY, dx: e.clientX - el.offsetLeft, dy: e.clientY - el.offsetTop, moved: false };
      head.setPointerCapture(e.pointerId);
      head.classList.add('dragging');           // closed hand from the press on
    });
    head.addEventListener('pointermove', e => {
      if (!drag || !head.hasPointerCapture(e.pointerId)) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;   // a click stays a click
      drag.moved = true;
      place(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    head.addEventListener('lostpointercapture', () => { drag = null; head.classList.remove('dragging'); });
    head.addEventListener('dblclick', e => { if (!control(e)) home(); });
    grip.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.key === 'Home') home();
      else if (k) { const step = e.shiftKey ? 60 : 15; place(el.offsetLeft + k[0] * step, el.offsetTop + k[1] * step); }
      else return;
      e.preventDefault();
      e.stopPropagation();                      // the window listeners would also pan / walk the camera
    });
    // A plan HUD: its × or Esc inside it closes it, and the focus goes back to its dock button (else it would drop to the page)
    const dockBtn = $(LAYER_BTNS[el.id]), close = head.querySelector('[id$="Close"]');
    if (dockBtn) {
      close.addEventListener('click', () => dockBtn.focus());
      el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close.click(); } });   // not the card's Esc too (29)
    }
    const fold = head.querySelector('.pn-min');
    if (fold) fold.addEventListener('click', () => {
      const min = el.classList.toggle('min');
      fold.setAttribute('aria-expanded', !min);
      fold.title = min ? 'Expandir' : 'Minimizar';
    });
    new ResizeObserver(clamp).observe(el);      // folding, unfolding or new content can push it past an edge
    addEventListener('resize', clamp);
  }

  // Phones: an open plan HUD is a bottom sheet over the lower half of the screen, right where "Centrar", a room filter
  // or 🎯 put what they focus. While one is unfolded the picture is drawn through a view offset (same camera, same picking).
  // The free band above the sheet becomes the whole picture: the frame is drawn smaller (by free height / screen height)
  // and centred in that band, so a plan framed for the full screen shows complete above the sheet.
  // A plan layer also borrows the camera: closing the last one gives back the view from before the first one opened
  // (not after "Volver al inicio", a view button or a room jump, which choose a camera of their own).
  {
    const huds = [...document.querySelectorAll('aside[id$="Hud"]')], anyOpen = () => huds.some(el => !el.hidden);
    const syncSheet = () => {
      if (document.documentElement.classList.contains('tour')) return;   // the tour (35) frames every shot itself
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const bar = $('placeBar'), top = !bar.hidden ? bar.getBoundingClientRect().bottom : 0;   // the free band starts under the editing bar (29c),
      const tops = phoneMenu.matches ? huds.filter(el => !el.hidden && (top || !el.classList.contains('min'))).map(el => el.getBoundingClientRect().top) : [];   // and ends over the panel, folded too while editing
      const free = Math.min(h, ...tops), k = Math.max(top ? 0.36 : 0.45, (free - top) / h);
      if (k < 0.97) camera.setViewOffset(w, h, w / 2 - w / (2 * k), h / 2 - (top + free) / (2 * k), w / k, h / k);
      else if (camera.view && camera.view.enabled) camera.clearViewOffset();
      else return;
      render();
    };
    let before = null;
    for (const b of document.querySelectorAll('#actionDock button[aria-pressed]')) {   // capture: before the layer moves the camera
      b.addEventListener('click', () => {                                               // and turns its switches off (viewState)
        if (anyOpen()) return;
        before = { pos: camera.position.clone(), target: controls.target.clone(), mode: navMode };
        layerBoxes = { roof: $('roof').checked, tags: $('tags').checked, roomTags: $('roomTags').checked };
      }, true);
    }
    for (const id of ['reset', 'vPersp', 'vTop', 'vEye', 'roomJump', 'rmJump', 'btnTour']) {
      $(id).addEventListener(id === 'roomJump' ? 'change' : 'click', () => { before = null; }, true);
    }
    const watch = new MutationObserver(recs => {
      for (const r of recs) if (r.attributeName === 'hidden' && !r.target.hidden) $(LAYER_BTNS[r.target.id]).scrollIntoView({ block: 'nearest', inline: 'nearest' });   // phones: its button in sight in the dock
      if (recs.some(r => r.attributeName === 'hidden' && r.target.hidden)) placeTool.close();   // its layer is gone, whatever closed it
      placeTool.fitBars();
      syncSheet();
      syncBack();
      save();                                      // some layers open without moving the camera, which is what else saves
      if (before && !anyOpen()) { flyTo(before.pos, before.target, before.mode, 420); before = null; }
    });
    for (const el of huds) watch.observe(el, { attributes: true, attributeFilter: ['hidden', 'class'] });
    new MutationObserver(syncSheet).observe($('placeBar'), { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('resize', syncSheet);
  }

  for (const tabBtn of document.querySelectorAll('.st-tab')) {
    tabBtn.addEventListener('click', () => {
      const target = tabBtn.dataset.tab;
      for (const t of document.querySelectorAll('.st-tab')) {
        const on = t.dataset.tab === target;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      }
      for (const p of document.querySelectorAll('.st-pane')) {
        p.classList.toggle('on', p.dataset.pane === target);
      }
    });
  }
  for (const b of document.querySelectorAll('[data-vmode]')) {
    b.addEventListener('click', () => {
      const m = b.dataset.vmode;
      if (m === 'plan') transitionVisualMode(false, false);
      else if (m === 'real') transitionVisualMode(true, false);
      else if (m === 'hq') {
        // Phones: say what Realista downloads before spending mobile data (asked until the textures are in; 1K maps on mobile tiers)
        if (CASA_QUALITY.mobile && !pbrReady) notice('La vista Realista descarga unos 7 MB de texturas.', 'Descargar', () => transitionVisualMode(true, true), 12000);
        else transitionVisualMode(true, true);
      }
    });
  }
  {                                              // quality tier label (Guía tab) and Realista availability
    const q = CASA_QUALITY, hd = document.querySelector('[data-vmode="hq"]');
    $('qTier').textContent = `${{ high: 'Alta', medium: 'Media', low: 'Baja' }[q.tier]} · ${q.mobile ? 'celular / tablet' : 'computadora'}${q.forced ? ' (forzada)' : ''}`;
    $('qTier').title = 'Detectada según el dispositivo: resolución, texturas, sombras y pasto. Para probar otra: ?q=low, ?q=medium o ?q=high en la dirección.';
    if (!q.hqAllowed) { hd.disabled = true; hd.title = 'La vista Realista no está disponible en este dispositivo'; }
    // "Modo liviano" reloads with the lowest tier forced (?q=low); once forced, the same button goes back to the detected one
    const lite = $('btnLite');
    lite.hidden = q.tier === 'low' && !q.forced;
    if (q.forced) { lite.textContent = '↺ Calidad automática'; lite.title = 'Recarga el visor con la calidad detectada para este dispositivo'; }
    lite.addEventListener('click', () => {
      const query = new URLSearchParams(location.search);
      if (q.forced) query.delete('q'); else query.set('q', 'low');
      location.search = query.toString();
    });
  }
  // ---- A slow device shows in its first seconds: 2 s of frames, and under 25 fps the resolution drops ----
  // Rendering is on demand, so the probe asks for one frame per rAF while it counts. It runs once in the opening mode
  // and once after the first switch to 3D (28-loading.js); never in automated captures, with a forced ?q= tier
  // or on the low tier, which has nothing left to drop. Only the pixel ratio can change live (textures, lamp shadows
  // and grass are built for the tier at load): the message offers "Modo liviano" for the rest.
  const fpsProbed = new Set();
  function probeFps() {
    const mode = $('real').checked ? 'real' : 'plan';
    if (AUTOMATED || CASA_QUALITY.forced || CASA_QUALITY.tier === 'low' || fpsProbed.has(mode) || !$('loadingOverlay').hidden) return;
    fpsProbed.add(mode);
    const t0 = performance.now();
    let frames = 0, away = document.hidden;
    document.addEventListener('visibilitychange', () => { away = true; }, { once: true });
    const tick = now => {
      if (away || !$('loadingOverlay').hidden) return;                  // tab in the background or a mode switch: no verdict
      if (now - t0 < 2000) { frames++; render(); requestAnimationFrame(tick); return; }
      if (frames * 1000 / (now - t0) >= 25) return;
      Object.assign(CASA_QUALITY, { maxDpr: 1, motionScale: 0.5 });
      $('qTier').textContent += ' · resolución reducida';
      render();
      notice('Este equipo va justo: bajé la resolución para que ande más fluido.', 'Modo liviano', () => $('btnLite').click(), 12000);
    };
    requestAnimationFrame(tick);
  }

  // ---- Share this view (link with camera and mode) and download it as an image ----
  $('btnShare').addEventListener('click', async () => {
    const url = `${location.href.split(/[?#]/)[0]}?view=${encodeURIComponent(btoa(JSON.stringify(viewState()).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))))}`;
    try {
      if (CASA_QUALITY.mobile && navigator.share) await navigator.share({ title: document.title, url });
      else { await navigator.clipboard.writeText(url); notice('Link de esta vista copiado: pegalo donde quieras.'); }
    } catch (e) {                                 // no clipboard (http, file://): the link goes to the address bar to copy by hand
      if (e.name === 'AbortError') return;
      history.replaceState(history.state, '', url);
      notice('No se pudo copiar solo: el link de esta vista quedó en la barra de direcciones, copialo de ahí.', '', null, 12000);
    }
  });
  $('btnShot').addEventListener('click', () => {
    render();                                   // drawn in this rAF turn, right before ours: the drawing buffer is still there
    requestAnimationFrame(() => canvas.toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'vista-3d.jpg';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/jpeg', 0.92));
  });

  // ---- First visit: short steps with this device's gestures (once per browser and house) ----
  // Not modal: the 3D view stays usable behind it. "Saltar", finishing the steps or Esc closes it for good.
  // A shared link (?view=) opens on what was shared: no guide over it (it still shows on a later plain visit).
  {
    const HINT = storeKey('hint'), el = $('firstHint'), touch = matchMedia('(pointer: coarse)').matches;
    const steps = touch ? [
      'Con un dedo girás la casa. Con dos dedos la acercás o la movés.',
      'Tocá un mueble, una abertura o el piso de un ambiente para ver su ficha con medidas.',
      'Tocá el cartel de un ambiente, o elegilo en «☰ Menú», para entrar y recorrerlo por dentro.',
    ] : [
      'Arrastrá para girar la casa. Con la rueda la acercás y con Ctrl + arrastrar te desplazás.',
      'Hacé clic en un mueble, una abertura o el piso de un ambiente para ver su ficha con medidas.',
      'Hacé clic en el cartel de un ambiente, o elegilo en «Ir adentro de un ambiente», para entrar y recorrerlo por dentro.',
    ];
    const layers = [...document.querySelectorAll('#actionDock button[aria-pressed]:not(#btnAsk)')].map(b => b.firstChild.textContent.replace(/^[^\p{L}]+/u, '').trim());
    if (layers.length) steps.push(`Abajo está la barra de capas (${layers.slice(0, 2).join(', ')}${layers.length > 2 ? '…' : ''}): `
      + (touch ? 'deslizala de costado y tocá una para verla sobre la casa.' : 'cada botón muestra una sobre la casa, de a una por vez.'));
    let step = 0, seen = AUTOMATED || new URLSearchParams(location.search).has('view');
    try { seen = seen || !!localStorage.getItem(HINT); } catch (e) { /* storage blocked: it shows on every visit */ }
    const show = () => {
      $('fhStep').textContent = `${step + 1} de ${steps.length}`;
      $('fhText').textContent = steps[step];
      $('fhNext').textContent = step < steps.length - 1 ? 'Siguiente' : 'Entendido';
    };
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => {
      el.hidden = true;
      removeEventListener('keydown', onKey);
      try { localStorage.setItem(HINT, '1'); } catch (e) { /* storage blocked */ }
    };
    $('fhNext').addEventListener('click', () => {
      if (++step < steps.length) { show(); return; }
      close();
      notice('Si preferís mirar, hay un recorrido guiado de la casa.', '▶ Verlo', () => $('btnTour').click(), 12000);
    });
    $('fhSkip').addEventListener('click', close);
    if (!seen) { show(); el.hidden = false; addEventListener('keydown', onKey); }
  }
  $('btnNightQuick').addEventListener('click', () => {
    const on = !$('night').checked;
    $('night').checked = on;
    const elDeg = solarPos(sunHour, season).el * 180 / Math.PI;
    if (on && elDeg >= 2) sunHour = 21.5;
    if (!on && elDeg < 2) sunHour = 15.5;
    lightState.override = null;
    if (on && !$('real').checked) transitionVisualMode(true, false);
    else apply();
  });
  for (const b of document.querySelectorAll('[data-qhour]')) {
    b.addEventListener('click', () => {
      sunHour = parseFloat(b.dataset.qhour);
      $('night').checked = solarPos(sunHour, season).el * 180 / Math.PI < 3;
      lightState.override = null;
      if (!$('real').checked) transitionVisualMode(true, false);
      else apply();
    });
  }
  if ($('btnFpQuick')) {
    $('btnFpQuick').addEventListener('click', toggleFp);
  }

  $('real').addEventListener('change', () => {
    transitionVisualMode($('real').checked, $('real').checked && $('hq').checked);
  });
  $('hq').addEventListener('change', () => {
    transitionVisualMode($('hq').checked ? true : $('real').checked, $('hq').checked);
  });
  $('night').addEventListener('change', () => {
    const on = $('night').checked;
    const elDeg = solarPos(sunHour, season).el * 180 / Math.PI;
    if (on && elDeg >= 2) sunHour = 21.5;
    if (!on && elDeg < 2) sunHour = 15.5;
    lightState.override = null;
    if (on && !$('real').checked) transitionVisualMode(true, false);
    else apply();
  });
  $('btnAllLights').addEventListener('click', () => {
    const elDeg = solarPos(sunHour, season).el * 180 / Math.PI;
    const autoLights = $('night').checked || elDeg < 3;
    const curOn = $('real').checked && (lightState.override !== null ? lightState.override : autoLights) && ZONE_KEYS.some(k => lightState.zones[k]);
    if (!curOn) {
      lightState.override = true;
      for (const k of ZONE_KEYS) lightState.zones[k] = true;
      if (!$('real').checked) { transitionVisualMode(true, false); return; }
    } else {
      lightState.override = false;
    }
    apply();
  });
  for (const b of document.querySelectorAll('.tones button')) {
    b.addEventListener('click', () => {
      lightState.tone = b.dataset.tone === 'cool' ? 'cool' : 'warm';
      if (!$('real').checked) { transitionVisualMode(true, false); return; }
      apply();
    });
  }
  for (const k of ZONE_KEYS) {
    $(`z_${k}`).addEventListener('change', () => {
      lightState.zones[k] = $(`z_${k}`).checked;
      if (lightState.zones[k] && lightState.override === false) lightState.override = true;
      else if (lightState.zones[k] && lightState.override === null && solarPos(sunHour, season).el * 180 / Math.PI >= 3) lightState.override = true;
      if (!$('real').checked) { transitionVisualMode(true, false); return; }
      apply();
    });
  }
  // ---- «Un día de sol»: the sun from sunrise to sunset of the chosen season in ~20 s, the shadows following ----
  // Each step goes through apply() like the slider: one shadow pass per change (the maps are on demand, 01-core). Steps of
  // 2 min, 30 min on the low tier, 1 h with "reduce motion"; the clock waits while a lamp regime compiles under the card.
  // It stops on a second press, at sunset, or as soon as anything else sets the hour or the season (slider, quick hours,
  // night, tour, Volver al inicio): the hour stays where it stopped, the moment that was on screen. Leaving for Plano stops
  // it too and puts back the hour from before it started.
  const sunDay = (() => {
    const btn = $('btnSunDay'), label = btn.textContent, DUR = 20;
    const step = REDUCED_MOTION ? 1 : CASA_QUALITY.tier === 'low' ? 0.5 : 1 / 30;
    let raf = 0, h = 0, h0 = 0, a = 0, b = 0, t = 0, last = 0, played = '';
    const show = on => { btn.setAttribute('aria-pressed', on); btn.textContent = on ? `⏹ ${fmtHour(sunHour)} · Detener` : label; };
    const go = hour => {
      sunHour = h = hour;
      $('night').checked = solarPos(h, season).el * 180 / Math.PI < 3;
      lightState.override = null;
      apply();
      show(true);
    };
    function stop() { cancelAnimationFrame(raf); raf = 0; show(false); }
    function frame(now) {
      if (!$('real').checked) { stop(); sunHour = h0; apply(); return; }   // left for Plano: the hour from before the day
      if (sunHour !== h || season !== played) { stop(); return; }   // something else moved the hour or the season
      const busy = loadBusy || regimeBusy;                         // the card is up: no frames drawn, the day waits
      if (!busy && last) t += Math.min(0.25, (now - last) / 1000); // slow frames keep the pace; a stalled tab pauses, never jumps
      last = busy ? 0 : now;
      const next = t >= DUR ? b : a + Math.floor((b - a) * t / DUR / step) * step;
      if (next !== h) go(next);
      if (t >= DUR) { raf = 0; show(false); return; }
      raf = requestAnimationFrame(frame);
    }
    btn.addEventListener('click', async () => {
      if (raf) { stop(); return; }
      let rise = 24, set = 0;
      for (let m = 0; m < 1440; m++) if (solarPos(m / 60, season).el > 0) { rise = Math.min(rise, m / 60); set = m / 60; }
      a = Math.ceil(rise / step) * step;
      b = Math.floor(set / step) * step;
      raf = -1;                                                      // busy while 3D loads: a second press stops
      h0 = sunHour;
      show(true);
      if (!$('real').checked) await transitionVisualMode(true, false);   // the shadows live in 3D
      if (raf !== -1) return;
      if (!$('real').checked) { stop(); return; }                    // back to Plano before 3D was ready
      played = season; t = 0; last = 0;
      go(a);
      raf = requestAnimationFrame(frame);
    });
    return { stop };
  })();
  $('hour').addEventListener('input', () => {
    sunDay.stop();
    sunHour = parseFloat($('hour').value);
    $('night').checked = solarPos(sunHour, season).el * 180 / Math.PI < 3;
    lightState.override = null;
    if (!$('real').checked) { transitionVisualMode(true, false); return; }
    apply();
  });
  for (const b of document.querySelectorAll('.seasons button')) {
    b.addEventListener('click', () => {
      season = b.dataset.s;
      $('night').checked = solarPos(sunHour, season).el * 180 / Math.PI < 3;
      if (!$('real').checked) { transitionVisualMode(true, false); return; }
      apply();
    });
  }
  $('roof').addEventListener('change', () => apply());
  for (const b of document.querySelectorAll('.walls button')) {
    b.addEventListener('click', () => { wallMode = b.dataset.w; apply(); });
  }
