  // Remember what the user was looking at (checkboxes + sun + lighting + camera + nav mode) across reloads, in this browser only.
  // A shared link carries the same state in ?view= (base64 of the JSON): it wins over this browser's memory once and
  // is then dropped from the address, so a reload keeps whatever the visitor changed afterwards.
  const KEY = storeKey('view'), BOXES = ['real', 'hq', 'roof', 'tags', 'roomTags', 'night', 'pvShow'];
  let saving = 0;
  function viewState() {
    const s = { pos: camera.position.toArray(), target: controls.target.toArray(), navMode, hour: sunHour, season, wallMode, lightState };
    for (const id of BOXES) s[id] = $(id).checked;
    return s;
  }
  function save() {
    clearTimeout(saving);
    saving = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(viewState())); } catch (e) { /* storage blocked */ }
    }, 300);
  }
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
    if (!s || !point(s.pos) || !point(s.target)) return false;
    for (const id of BOXES) if (typeof s[id] === 'boolean') $(id).checked = s[id];
    if (CASA_QUALITY.tier === 'low' || !CASA_QUALITY.hqAllowed) $('hq').checked = false;   // low tier opens in Realista; HD stays one click away
    if (Number.isFinite(s.hour)) sunHour = Math.max(0, Math.min(24, s.hour));
    else if (s.night) sunHour = 21.5;
    if (s.season && SEASONS[s.season]) season = s.season;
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
    camera.position.fromArray(s.pos);
    controls.target.fromArray(s.target);
    if (s.navMode === 'fp') {
      setNavMode('fp', false);
      syncFpAnglesFromLook();
      applyFpCamera();
    } else {
      setNavMode('orbit', false);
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
    view();
    if (plain !== true && CASA.start === 'real') {          // the demo opens on the street side, in Realista
      controls.target.set(2, 1, 6);              // from the SW corner, above the front trees: no canopy in the frame
      camera.position.set(-14, 8, 9).multiplyScalar(portraitFit()).add(controls.target);   // same angle from further back on a portrait screen
      controls.update();
      transitionVisualMode(true, false);
    }
  }
  // Floating labels never overlap (05-rooms-tags.js): one pass right before each frame, chained after 27's exposure hook
  const declutterPrev = scene.onBeforeRender;
  scene.onBeforeRender = (...a) => { declutterPrev.apply(scene, a); declutterLabels(); };

  // ---- Studio Sidebar Collapse, Tabs, Visual Mode Bar & Floating Dock Bindings ----
  function setPanelCollapsed(collapsed) {
    $('panel').classList.toggle('collapsed', !!collapsed);
    $('panelToggle').hidden = !collapsed;
  }
  $('btnPanelCollapse').addEventListener('click', () => setPanelCollapsed(true));
  $('panelToggle').addEventListener('click', () => setPanelCollapsed(false));
  // Phones and portrait tablets open with the menu folded: the first thing seen is the house, not the menu
  if (matchMedia('(max-width: 720px), (max-width: 1024px) and (orientation: portrait)').matches) setPanelCollapsed(true);
  // Phones: a plan HUD is a bottom sheet and the open menu would cover its header (grip, fold, ×)
  for (const id of ['btnHvacSim', 'btnElecPlan', 'btnRedPlan', 'btnAguaPlan', 'btnSolar']) {
    $(id).addEventListener('click', () => { if (matchMedia('(max-width: 720px)').matches) setPanelCollapsed(true); });
  }

  // ---- Floating panels: drag by the header (or arrow keys on its grip), double-click / Home puts it back, fold ----
  // The panels are siblings of the canvas, so their pointer events never reach OrbitControls or the 1ª Persona drag.
  let frontPanel = null;
  function raisePanel(el) {                     // 29: over the dock (27) and the menu (28), under its toggle (30)
    if (frontPanel === el) return;
    if (frontPanel) frontPanel.style.zIndex = '';
    (frontPanel = el).style.zIndex = 29;
  }
  for (const el of [$('panel'), $('inspector'), $('hvacHud'), $('elecHud'), $('redHud'), $('aguaHud'), $('solarHud')]) {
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
  // or 🎯 put what they focus. While one is unfolded the picture is drawn shifted up (view offset: same camera, same
  // picking), so the screen's free upper half is centred on the target.
  {
    const huds = [$('hvacHud'), $('elecHud'), $('redHud'), $('aguaHud'), $('solarHud')], phone = matchMedia('(max-width: 720px)');
    const syncSheet = () => {
      const on = phone.matches && huds.some(el => !el.hidden && !el.classList.contains('min'));
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (on) camera.setViewOffset(w, h, 0, Math.round(h * 0.22), w, h);
      else if (camera.view && camera.view.enabled) camera.clearViewOffset();
      else return;
      render();
    };
    const watch = new MutationObserver(syncSheet);
    for (const el of huds) watch.observe(el, { attributes: true, attributeFilter: ['hidden', 'class'] });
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
        // Phones: say what HD downloads before spending mobile data (asked until the textures are in; 1K maps on mobile tiers)
        if (CASA_QUALITY.mobile && !pbrReady && !confirm('La calidad HD descarga unos 7 MB de texturas. ¿Seguimos?')) return;
        transitionVisualMode(true, true);
      }
    });
  }
  {                                              // quality tier label (Guía tab) and HD availability
    const q = CASA_QUALITY, hd = document.querySelector('[data-vmode="hq"]');
    $('qTier').textContent = `${{ high: 'Alta', medium: 'Media', low: 'Baja' }[q.tier]} · ${q.mobile ? 'móvil / tablet' : 'escritorio'}${q.forced ? ' (forzada)' : ''}`;
    $('qTier').title = 'Detectada según el dispositivo: resolución, texturas, sombras y pasto. Para probar otra: ?q=low, ?q=medium o ?q=high en la dirección.';
    if (!q.hqAllowed) { hd.disabled = true; hd.title = 'Calidad HD no disponible en este dispositivo'; }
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
  // and once after the first switch to Realista (28-loading.js); never in automated captures, with a forced ?q= tier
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
    const url = `${location.href.split(/[?#]/)[0]}?view=${encodeURIComponent(btoa(JSON.stringify(viewState())))}`;
    try {
      if (CASA_QUALITY.mobile && navigator.share) await navigator.share({ title: document.title, url });
      else { await navigator.clipboard.writeText(url); notice('Link de esta vista copiado: pegalo donde quieras.'); }
    } catch (e) {                                 // no clipboard (http, file://): the link is shown to copy by hand
      if (e.name !== 'AbortError') prompt('Copiá el link de esta vista:', url);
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

  // ---- First visit: three short steps with this device's gestures (once per browser and house) ----
  // Not modal: the 3D view stays usable behind it. "Saltar", finishing the steps or Esc closes it for good.
  {
    const HINT = storeKey('hint'), el = $('firstHint');
    const steps = matchMedia('(pointer: coarse)').matches ? [
      'Con un dedo girás la casa. Con dos dedos la acercás o la movés.',
      'Tocá un mueble, una abertura o un ambiente para ver su ficha con medidas.',
      'Abrí «☰ Menú» y elegí un ambiente para entrar y recorrerlo por dentro.',
    ] : [
      'Arrastrá para girar la casa. Con la rueda la acercás y con Ctrl + arrastrar te desplazás.',
      'Hacé clic en un mueble, una abertura o un ambiente para ver su ficha con medidas.',
      'Elegí un ambiente en «Ir adentro de un ambiente» para entrar y recorrerlo por dentro.',
    ];
    let step = 0, seen = AUTOMATED;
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
    $('fhNext').addEventListener('click', () => { if (++step < steps.length) show(); else close(); });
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
    $('btnFpQuick').addEventListener('click', () => setNavMode(navMode === 'fp' ? 'orbit' : 'fp'));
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
  $('hour').addEventListener('input', () => {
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
