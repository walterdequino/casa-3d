  // ---- Real Progress Loading Overlay with Chunked Texture Upload & Incremental Shader Compilation ----
  // Two rAFs guarantee the browser paints the exact bar width & spinner before the next WebGL work chunk runs.
  const nextPaint = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
  let modeTransitionId = 0;
  // While the card is up the rest of the page is inert: no key reaches a button it hides. The focus comes back after.
  let refocus = null;
  function setLoadingUI(show, title = '', step = '', pct = 0) {
    const ov = $('loadingOverlay');
    if (!ov) return;
    if (show && !refocus) refocus = document.activeElement || document.body;
    for (const el of document.body.children) if (el !== ov) el.inert = show;
    if (!show && refocus) {
      if (document.activeElement === document.body && refocus.isConnected) refocus.focus({ preventScroll: true });
      refocus = null;
    }
    if (!show) {
      ov.classList.remove('show');
      setTimeout(() => { if (!ov.classList.contains('show')) { ov.hidden = true; ov.classList.remove('boot'); } }, 180);   // boot: the start-up picture (styles.css)
      return;
    }
    ov.hidden = false;
    ov.classList.add('show');
    if (title) $('loadTitle').textContent = title;
    if (step) $('loadStep').textContent = step;
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    const fill = $('loadBarFill');
    fill.style.width = p + '%';
    $('loadPct').textContent = p + '%';
    void fill.offsetWidth;
  }

  // Compile the EXACT shader variants the next frame needs in small batches: a staging scene holds one proxy per
  // material combination, while lights, fog and environment come from the real scene (compile's targetScene).
  // key: the lamp regime being compiled (compileRegime below); the run stops if the scene leaves it meanwhile.
  async function compileSceneChunked(myId, title, pctStart, pctEnd, key = '') {
    const stage = new THREE.Scene();

    // Collect one lightweight proxy per unique (material, instanced, receiveShadow) combination
    const seen = new Set();
    const proxies = [];
    scene.traverseVisible(o => {
      if (!o.material || (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        const key = `${m.uuid}|${o.isInstancedMesh ? 1 : 0}|${o.instanceColor ? 1 : 0}|${o.receiveShadow ? 1 : 0}|${o.isPoints ? 'p' : o.isLine ? 'l' : o.isSprite ? 's' : 'm'}`;
        if (seen.has(key)) continue;
        seen.add(key);
        let proxy;
        if (o.isInstancedMesh) {
          proxy = new THREE.InstancedMesh(o.geometry, m, 1);
          if (o.instanceColor) proxy.instanceColor = o.instanceColor;
        } else if (o.isPoints) proxy = new THREE.Points(o.geometry, m);
        else if (o.isLine) proxy = new THREE.Line(o.geometry, m);
        else if (o.isSprite) proxy = new THREE.Sprite(m);
        else proxy = new THREE.Mesh(o.geometry, m);
        proxy.receiveShadow = o.receiveShadow;
        proxies.push(proxy);
      }
    });

    const total = Math.max(1, proxies.length);
    const BATCH = 24;                       // most proxies reuse a cached program; bigger batches keep the driver's
                                            // parallel compile busy and wait fewer frames
    let done = 0;
    for (let i = 0; i < proxies.length; i += BATCH) {
      if (myId !== modeTransitionId || (key && key !== regimeKey())) return false;
      const slice = proxies.slice(i, i + BATCH);
      for (const p of slice) stage.add(p);
      renderer.setRenderTarget(hqParams.on ? post.target : null);   // HQ draws into a linear HDR target: other variants
      const ready = renderer.compileAsync(stage, camera, scene);       // KHR_parallel_shader_compile when available
      renderer.setRenderTarget(null);
      try { await ready; } catch (e) { /* ignore driver warnings */ }
      for (const p of slice) stage.remove(p);
      if (myId !== modeTransitionId) return false;   // a newer call owns the card now (it may have closed it)
      done += slice.length;
      const frac = done / total;
      const pct = pctStart + frac * (pctEnd - pctStart);
      setLoadingUI(true, title, 'Armando la escena…', pct);
      await nextPaint();
    }
    return myId === modeTransitionId && (!key || key === regimeKey());
  }

  // ---- Lamps on <-> off is the other half of the shaders: compiled the first time it is needed, under the card ----
  // It used to be precompiled before the card closed (40 % of the first wait, for a regime many visits never use).
  // Drawn uncompiled it freezes the page for seconds (three then links every program one by one), so render() (26) asks
  // regimePending() first: a frame of a regime not compiled yet is held, the card comes up, the programs compile in
  // parallel batches and the frame is drawn after. The same covers a start that restores a saved Realista view.
  const regimesReady = new Set();
  let loadBusy = false, regimeBusy = false;      // loadBusy: transitionVisualMode owns the card and draws its own frame
  const regimeKey = () => `${+hqParams.on}${+ZONES[ZONE_KEYS[0]].lights[0].light.visible}`;   // HD or not, lamps in the shader or not
  function regimePending() {
    if (!realView.visible || regimesReady.has(regimeKey())) return false;
    if (!loadBusy && !regimeBusy) compileRegime();
    return true;
  }
  async function compileRegime() {
    regimeBusy = true;
    const myId = ++modeTransitionId, key = regimeKey(), title = regimesReady.size ? 'Preparando las luces…' : 'Preparando tu casa en 3D…';
    setLoadingUI(true, title, 'Armando la escena…', 5);
    await nextPaint();
    if (await compileSceneChunked(myId, title, 5, 100, key)) regimesReady.add(key);
    regimeBusy = false;
    // stopped by a mode switch (it owns the card now) or by a change of regime (regimePending starts over): keep the card
    if (!loadBusy && !regimePending()) { setLoadingUI(false); render(); }
  }

  async function uploadPbrTexturesChunked(myId, title, pctStart, pctEnd) {
    if (!pbrReal) return true;
    const texList = [];
    for (const [k, v] of Object.entries(pbrReal)) {
      for (const ch of ['d', 'n', 'r']) {
        if (v && v[ch]) texList.push({ k, tex: v[ch] });
      }
    }
    const total = Math.max(1, texList.length);
    const BATCH = 3;
    let done = 0;
    for (let i = 0; i < texList.length; i += BATCH) {
      if (myId !== modeTransitionId) return false;
      const slice = texList.slice(i, i + BATCH);
      for (const item of slice) {
        try { renderer.initTexture(item.tex); } catch (e) { /* ignore */ }
        done++;
      }
      const pct = pctStart + (done / total) * (pctEnd - pctStart);
      setLoadingUI(true, title, 'Cargando materiales…', pct);
      await nextPaint();
    }
    return myId === modeTransitionId;
  }

  async function transitionVisualMode(targetReal, targetHq, opts = {}) {
    const myId = ++modeTransitionId;
    const prevReal = $('real').checked, prevHq = $('hq').checked;
    const wantReal = !!targetReal, wantHq = wantReal && !!targetHq && CASA_QUALITY.hqAllowed;
    const needsHeavy = (wantHq && (!pbrReady || !compiledHq)) || (wantReal && !prevReal && !compiledReal) || (wantHq && !prevHq);
    loadBusy = needsHeavy;

    $('real').checked = wantReal;
    $('hq').checked = wantHq;
    if (opts.syncAux !== false) {
      if (wantReal && !prevReal) {
        $('roof').checked = true;
        $('tags').checked = false;
      } else if (!wantReal) {
        $('roof').checked = false;
        $('tags').checked = true;
        $('night').checked = false;
      }
    }
    syncStudioModeUI();

    if (!needsHeavy) {                            // the newest call wins: a load still on its way stops at its next step
      setLoadingUI(false);
      apply();
      return;
    }

    // Plain words and one counter: the percentage. Each step's own tally (files, shaders) restarted and read as a jump.
    const title = wantHq ? 'Preparando la calidad HD…' : 'Preparando tu casa en 3D…';
    setLoadingUI(true, title, 'Empezando…', 3);
    await nextPaint();
    if (myId !== modeTransitionId) return;

    if (wantHq) loadHdriEnv();                    // the low tier fetches it only for HD (27): start it with the textures
    if (wantHq && !pbrReady) {
      setLoadingUI(true, title, 'Descargando materiales…', 6);
      await nextPaint();
      if (myId !== modeTransitionId) return;
      await loadRealPbrAsync((done, total) => {
        if (myId !== modeTransitionId) return;
        const pct = 6 + (done / Math.max(1, total)) * 22;
        setLoadingUI(true, title, 'Descargando materiales…', pct);
      });
      if (myId !== modeTransitionId) return;
      await nextPaint();
      const upOk = await uploadPbrTexturesChunked(myId, title, 28, 42);
      if (!upOk) return;
    } else if (wantHq) {
      setLoadingUI(true, title, 'Materiales listos…', 20);
      await nextPaint();
    } else {
      setLoadingUI(true, title, 'Terreno, plantas y luz del sol…', 15);
      await nextPaint();
    }
    if (myId !== modeTransitionId) return;

    const applyPct = wantHq ? 45 : 22;
    setLoadingUI(true, title, 'Poniendo luz y materiales…', applyPct);
    await nextPaint();
    if (myId !== modeTransitionId) return;
    apply(true);

    const compileOk = await compileSceneChunked(myId, title, applyPct + 3, 93);
    if (!compileOk) return;
    regimesReady.add(regimeKey());
    if (wantReal) compiledReal = true;
    if (wantHq) compiledHq = true;

    setLoadingUI(true, title, 'Últimos detalles…', 96);
    await nextPaint();
    if (myId !== modeTransitionId) return;
    if (physSky.visible) physSky.position.copy(camera.position);
    if (starField.visible) starField.position.copy(camera.position);
    if (moonSprite.visible) moonSprite.position.copy(camera.position).addScaledVector(MOON_DIR, 850);
    if (hqParams.on) post.render(hqParams.exposure, hqParams.bloom, hqParams.thresh, hqParams.ao);
    else renderer.render(scene, camera);

    setLoadingUI(true, title, '¡Listo!', 100);
    await nextPaint();
    await new Promise(r => setTimeout(r, 120));
    if (myId === modeTransitionId) { loadBusy = false; setLoadingUI(false); probeFps(); }
  }

