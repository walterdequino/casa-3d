  // Remember what the user was looking at (checkboxes + sun + lighting + camera + nav mode) across reloads, in this browser only.
  const KEY = 'casa-3d:view', BOXES = ['real', 'hq', 'roof', 'tags', 'roomTags', 'night'];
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
  // ---- Studio Sidebar Collapse, Tabs, Visual Mode Bar & Floating Dock Bindings ----
  function setPanelCollapsed(collapsed) {
    $('panel').classList.toggle('collapsed', !!collapsed);
    $('panelToggle').hidden = !collapsed;
  }
  $('btnPanelCollapse').addEventListener('click', () => setPanelCollapsed(true));
  $('panelToggle').addEventListener('click', () => setPanelCollapsed(false));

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
