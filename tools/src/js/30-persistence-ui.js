  // Remember what the user was looking at (checkboxes + sun + lighting + camera + nav mode) across reloads, in this browser only.
  const KEY = 'casa-3d:view', BOXES = ['real', 'hq', 'roof', 'tags', 'roomTags', 'night', 'pvShow'];
  let saving = 0;
  function save() {
    clearTimeout(saving);
    saving = setTimeout(() => {
      const s = { pos: camera.position.toArray(), target: controls.target.toArray(), navMode, hour: sunHour, season, wallMode, lightState };
      for (const id of BOXES) s[id] = $(id).checked;
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage blocked */ }
    }, 300);
  }
  function restore() {
    let s;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { return false; }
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
  function reset() {
    $('real').checked = $('hq').checked = $('roof').checked = $('night').checked = false;
    $('tags').checked = true;
    $('roomTags').checked = true;
    sunHour = 15.5; season = 'equinox'; wallMode = 'solid';
    lightState = defaultLightState();
    clearSelection();
    apply();
    view();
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
      else if (m === 'hq') transitionVisualMode(true, true);
    });
  }
  {                                              // quality tier label (Guía tab) and HD availability
    const q = CASA_QUALITY, hd = document.querySelector('[data-vmode="hq"]');
    $('qTier').textContent = `${{ high: 'Alta', medium: 'Media', low: 'Baja' }[q.tier]} · ${q.mobile ? 'móvil / tablet' : 'escritorio'}${q.forced ? ' (forzada)' : ''}`;
    $('qTier').title = 'Detectada según el dispositivo: resolución, texturas, sombras y pasto. Para probar otra: ?q=low, ?q=medium o ?q=high en la dirección.';
    if (!q.hqAllowed) { hd.disabled = true; hd.title = 'Calidad HD no disponible en este dispositivo'; }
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
