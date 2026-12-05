  // ---- Real Progress Loading Overlay with Chunked Texture Upload & Incremental Shader Compilation ----
  // Two rAFs guarantee the browser paints the exact bar width & spinner before the next WebGL work chunk runs.
  const nextPaint = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
  let modeTransitionId = 0;
  function setLoadingUI(show, title = '', step = '', pct = 0) {
    const ov = $('loadingOverlay');
    if (!ov) return;
    if (!show) {
      ov.classList.remove('show');
      setTimeout(() => { if (!ov.classList.contains('show')) ov.hidden = true; }, 180);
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
  async function compileSceneChunked(myId, title, pctStart, pctEnd) {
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
    const BATCH = 12;                       // most proxies reuse a cached program; bigger batches keep the driver's
                                            // parallel compile busy and wait fewer frames
    let done = 0;
    for (let i = 0; i < proxies.length; i += BATCH) {
      if (myId !== modeTransitionId) return false;
      const slice = proxies.slice(i, i + BATCH);
      for (const p of slice) stage.add(p);
      renderer.setRenderTarget(hqParams.on ? post.target : null);   // HQ draws into a linear HDR target: other variants
      const ready = renderer.compileAsync(stage, camera, scene);       // KHR_parallel_shader_compile when available
      renderer.setRenderTarget(null);
      try { await ready; } catch (e) { /* ignore driver warnings */ }
      for (const p of slice) stage.remove(p);
      done += slice.length;
      const frac = done / total;
      const pct = pctStart + frac * (pctEnd - pctStart);
      setLoadingUI(true, title, `Compilando shaders WebGL (${done}/${total})…`, pct);
      await nextPaint();
    }
    return myId === modeTransitionId;
  }

  // Precompile the other lamp regime as well (lamps on <-> off, with their fixtures and HQ shadow casters), so the
  // night button, the hour slider or "Apagar todas" never stall on shader compiles; apply() restores the real state.
  async function compileOtherLampRegime(myId, title, pctStart, pctEnd) {
    const live = !ZONES[ZONE_KEYS[0]].lights[0].light.visible;
    for (const k of ZONE_KEYS) {
      const Z = ZONES[k];
      Z.group.visible = Z.roofGroup.visible = live;
      for (const dl of Z.lights) dl.light.visible = live;
    }
    shadowSlots = live && hqParams.on ? Math.min(SHADOW_BUDGET, shadowLamps.length) : 0;
    updatePointShadows(true);
    const ok = await compileSceneChunked(myId, title, pctStart, pctEnd);
    if (ok) {                                     // one hidden frame also builds the shadow-pass and background programs
      renderer.shadowMap.needsUpdate = true;
      if (hqParams.on) post.render(hqParams.exposure, hqParams.bloom, hqParams.thresh, hqParams.ao);
      else renderer.render(scene, camera);
    }
    apply(true);
    return ok;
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
      setLoadingUI(true, title, `Subiendo texturas a GPU (${done}/${total})…`, pct);
      await nextPaint();
    }
    return myId === modeTransitionId;
  }

  async function transitionVisualMode(targetReal, targetHq, opts = {}) {
    const myId = ++modeTransitionId;
    const prevReal = $('real').checked, prevHq = $('hq').checked;
    const wantReal = !!targetReal, wantHq = wantReal && !!targetHq && CASA_QUALITY.hqAllowed;
    const needsHeavy = (wantHq && (!pbrReady || !compiledHq)) || (wantReal && !prevReal && !compiledReal) || (wantHq && !prevHq);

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

    if (!needsHeavy) {
      apply();
      return;
    }

    const title = wantHq
      ? 'Activando Calidad HD (PBR + HDR)'
      : 'Activando Modo Realista 3D';
    setLoadingUI(true, title, 'Preparando escena arquitectónica…', 3);
    await nextPaint();
    if (myId !== modeTransitionId) return;

    if (wantHq && !pbrReady) {
      setLoadingUI(true, title, 'Leyendo paquete de texturas PBR…', 6);
      await nextPaint();
      if (myId !== modeTransitionId) return;
      await loadRealPbrAsync((done, total, label) => {
        if (myId !== modeTransitionId) return;
        const pct = 6 + (done / Math.max(1, total)) * 22;
        setLoadingUI(true, title, label, pct);
      });
      if (myId !== modeTransitionId) return;
      await nextPaint();
      const upOk = await uploadPbrTexturesChunked(myId, title, 28, 42);
      if (!upOk) return;
    } else if (wantHq) {
      setLoadingUI(true, title, 'Texturas PBR listas en caché…', 20);
      await nextPaint();
    } else {
      setLoadingUI(true, title, 'Preparando terreno, vegetación e iluminación natural…', 15);
      await nextPaint();
    }
    if (myId !== modeTransitionId) return;

    const applyPct = wantHq ? 45 : 22;
    setLoadingUI(true, title, 'Aplicando iluminación natural y materiales…', applyPct);
    await nextPaint();
    if (myId !== modeTransitionId) return;
    apply(true);

    const compileOk = await compileSceneChunked(myId, title, applyPct + 3, 72) && await compileOtherLampRegime(myId, title, 72, 93);
    if (!compileOk) return;
    if (wantReal) compiledReal = true;
    if (wantHq) compiledHq = true;

    setLoadingUI(true, title, wantHq ? 'Renderizando primer cuadro HD + SSAO…' : 'Renderizando escena realista…', 96);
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
    if (myId === modeTransitionId) { setLoadingUI(false); probeFps(); }
  }

