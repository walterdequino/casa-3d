  // ---- Static batching: ~3,100 fixed meshes become a few hundred draw calls ----
  // Opaque meshes that never move, swap material or toggle visibility on their own are baked into one geometry per
  // (material, shadow flags, attribute layout, 8 m cell) under the group whose visibility they follow. The cell keeps
  // frustum culling and rough front-to-back sorting useful. The originals stay in the graph on layer 1, which the
  // camera and shadow passes skip, so picking, the inspector and computeWorldBox still see the real furniture.
  (function batchStatic() {
    const CELL = 8;
    const roots = [realView, roofView, shadowRoof, roofFixtures];
    const barriers = new Set([aoGroup, ...wallRecords.map(w => w.mesh), ...openingMeshes]);   // toggled or re-materialised by apply()
    for (const Z of Object.values(ZONES)) {
      roots.push(Z.group, Z.roofGroup);
      for (const ch of Z.roofGroup.children) if (ch.userData.ceilOnly) barriers.add(ch);
    }
    for (const r of roots) barriers.add(r);
    const ATTRS = new Set(['position', 'normal', 'uv', 'uv1', 'color']);
    const plainRender = THREE.Object3D.prototype.onBeforeRender, plainCompile = THREE.Material.prototype.onBeforeCompile;
    const mergeable = m => {
      const mat = m.material, g = m.geometry;
      if (!m.isMesh || m.isInstancedMesh || Array.isArray(mat) || !mat.visible || mat.transparent) return false;   // transparent ones need per-object sorting
      if (m.renderOrder || m.onBeforeRender !== plainRender || mat.onBeforeCompile !== plainCompile || !m.frustumCulled || m.layers.mask !== 1) return false;
      if (m.customDepthMaterial || m.customDistanceMaterial || Object.keys(g.morphAttributes).length || g.drawRange.start || g.drawRange.count !== Infinity) return false;
      for (const k in g.attributes) {
        const a = g.attributes[k];
        if (!ATTRS.has(k) || a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) return false;
      }
      return true;
    };
    scene.updateMatrixWorld(true);
    const rel = new THREE.Matrix4(), nrm = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const root of roots) {
      const inv = root.matrixWorld.clone().invert(), buckets = new Map();
      (function walk(o) {
        for (const ch of o.children) {
          if (barriers.has(ch) || !ch.visible) continue;
          if (mergeable(ch)) {
            const g = ch.geometry;
            if (!g.boundingSphere) g.computeBoundingSphere();
            v.copy(g.boundingSphere.center).applyMatrix4(ch.matrixWorld).applyMatrix4(inv);
            const layout = Object.entries(g.attributes).map(([k, a]) => k + a.itemSize).sort();
            const key = [ch.material.uuid, +ch.castShadow, +ch.receiveShadow, layout, Math.floor(v.x / CELL), Math.floor(v.z / CELL)].join('|');
            if (!buckets.has(key)) buckets.set(key, []);
            buckets.get(key).push(ch);
          }
          walk(ch);
        }
      })(root);
      for (const list of buckets.values()) {
        if (list.length < 2) continue;
        const first = list[0], names = Object.keys(first.geometry.attributes);
        let nv = 0, ni = 0;
        for (const m of list) {
          const g = m.geometry;
          nv += g.attributes.position.count;
          ni += g.index ? g.index.count : g.attributes.position.count;
        }
        const out = {};
        for (const k of names) out[k] = new Float32Array(nv * first.geometry.attributes[k].itemSize);
        const index = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
        let vo = 0, io = 0;
        for (const m of list) {
          const g = m.geometry, n = g.attributes.position.count;
          rel.multiplyMatrices(inv, m.matrixWorld);
          nrm.getNormalMatrix(rel);
          for (const k of names) {
            const sz = g.attributes[k].itemSize, dst = out[k];
            dst.set(g.attributes[k].array.subarray(0, n * sz), vo * sz);
            if (k === 'position') for (let i = vo; i < vo + n; i++) v.fromArray(dst, i * 3).applyMatrix4(rel).toArray(dst, i * 3);
            else if (k === 'normal') for (let i = vo; i < vo + n; i++) v.fromArray(dst, i * 3).applyMatrix3(nrm).normalize().toArray(dst, i * 3);
          }
          const flip = rel.determinant() < 0;     // a mirrored transform reverses triangle winding once baked
          const src = g.index ? g.index.array : null, cnt = src ? g.index.count : n;
          for (let i = 0; i < cnt; i += 3) {
            const a = src ? src[i] : i, b = src ? src[i + 1] : i + 1, c = src ? src[i + 2] : i + 2;
            index[io++] = vo + a; index[io++] = vo + (flip ? c : b); index[io++] = vo + (flip ? b : c);
          }
          vo += n;
          m.layers.set(1);
        }
        const geo = new THREE.BufferGeometry();
        for (const k of names) geo.setAttribute(k, new THREE.BufferAttribute(out[k], first.geometry.attributes[k].itemSize));
        geo.setIndex(new THREE.BufferAttribute(index, 1));
        const merged = new THREE.Mesh(geo, first.material);
        merged.castShadow = first.castShadow;
        merged.receiveShadow = first.receiveShadow;
        merged.matrixAutoUpdate = false;
        merged.userData.noPick = true;
        merged.raycast = () => {};
        root.add(merged);
      }
    }
  })();

  for (const b of document.querySelectorAll('.hv-focus')) b.setAttribute('aria-label', b.title);   // the 🎯 alone names nothing
  // Button groups (role="group") mark the chosen button with the class .on: screen readers get it as aria-pressed. Only
  // groups that use .on (one has it now, or a button's class just changed); groups that set aria-pressed themselves keep theirs.
  {
    const sync = g => { for (const b of g.querySelectorAll('button')) b.setAttribute('aria-pressed', b.classList.contains('on')); };
    const groups = document.querySelectorAll('[role="group"]');
    for (const g of groups) if (g.querySelector('button.on')) sync(g);
    const watch = new MutationObserver(recs => {
      const touched = new Set();
      for (const r of recs) {
        const g = r.target.closest('[role="group"]');
        if (g && (r.type === 'attributes' ? r.target.tagName === 'BUTTON' : g.querySelector('button.on'))) touched.add(g);
      }
      touched.forEach(sync);
    });
    for (const g of groups) watch.observe(g, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  }
  resize();
  if (location.hash.startsWith('#tour')) reset(true);                // the tour (35) starts from a clean Plano state
  else if (!restore()) reset();
  backReady = true;                                // from here on, what opens can be left with Back (30)
  syncBack();
  setTimeout(probeFps, 1500);
  // The low tier keeps the painted sky as its light (envDay, 25): the photographic one is a ~1 MB download, more than
  // the whole viewer, and is fetched there only on the way to HD (28).
  if (CASA_QUALITY.tier !== 'low') setTimeout(loadHdriEnv, 400);
  // The loading card is in the page from its first paint (shell.html). A start with no mode transition of its own
  // (Plano, a saved Realista view, #snap=) closes it once its first frame is drawn; 80 ms: after restore()'s HD timer.
  setTimeout(() => { if (!modeTransitionId) nextPaint().then(() => { if (!modeTransitionId) setLoadingUI(false); }); }, 80);

  // ---- Optional Headless Capture / Verification Hash (#snap=room:<key> | hvac | elec | red | agua[:3d] | seg | solar | plan | roof:<0|1>) ----
  if (location.hash && location.hash.startsWith('#snap=')) {
    const spec = location.hash.slice(6);
    const ox = world.position.x, oz = world.position.z;
    const setCam = (p, t, mode = 'orbit') => {
      cancelFocusAnim();
      setNavMode(mode, false);
      camera.position.set(p[0] + ox, p[1], p[2] + oz);
      controls.target.set(t[0] + ox, t[1], t[2] + oz);
      if (mode === 'fp') { syncFpAnglesFromLook(); applyFpCamera(); }
      else { syncPolarLimit(); controls.update(); updateCompass(); render(); }
    };
    if (spec.startsWith('room:')) {
      const k = spec.slice(5);
      $('panel').style.display = 'none';
      $('compass').style.display = 'none';
      $('navBadge').style.display = 'none';
      $('real').checked = true;
      $('hq').checked = false;
      $('roof').checked = true;
      $('tags').checked = false;
      $('roomTags').checked = false;
      sunHour = (k === 'cochera') ? 17.5 : 15.0;
      season = 'equinox';
      lightState.override = true;
      for (const zk of ZONE_KEYS) lightState.zones[zk] = (zk === k || (k === 'comedor' && (zk === 'cocina' || zk === 'estar')) || (k === 'estar' && zk === 'comedor') || (k === 'cocina' && zk === 'comedor'));
      apply();
      const pr = ROOM_PRESETS[k];
      if (pr) {
        camera.fov = (k === 'bano_serv' || k === 'vestidor' || k === 'bano_ppal') ? 66 : 56;
        camera.updateProjectionMatrix();
        setCam(pr.pos, pr.look, 'fp');
      }
    } else if (spec === 'hvac') {
      $('panel').style.display = 'none';
      $('real').checked = true;
      $('roof').checked = false;
      $('tags').checked = false;
      $('roomTags').checked = false;
      sunHour = 15.5; season = 'summer';
      apply();
      hvacSim.setActive(true);
      setCam([6.8, 17.5, 29.0], [13.5, 0.5, 17.8], 'orbit');
    } else if (spec === 'elec') {
      $('panel').style.display = 'none';
      $('real').checked = true;
      apply();
      elecPlan.setActive(true);
      setCam([14.0, 31.5, 19.3], [14.0, 0.0, 18.8], 'orbit');
    } else if (spec === 'red') {
      $('panel').style.display = 'none';
      $('real').checked = true;
      apply();
      redPlan.setActive(true);
      setCam([14.0, 31.5, 19.3], [14.0, 0.0, 18.8], 'orbit');
    } else if (spec === 'agua' || spec === 'agua:3d') {
      $('panel').style.display = 'none';
      $('real').checked = true;
      apply();
      aguaPlan.setActive(true);
      if (spec === 'agua') setCam([13.0, 39.5, 20.5], [13.0, 0.0, 20.0], 'orbit');
      else setCam([1.5, 16.5, 36.0], [13.5, -0.8, 17.5], 'orbit');
    } else if (spec === 'seg') {
      $('panel').style.display = 'none'; $('real').checked = true; apply(); segPlan.setActive(true);
      setCam([14.0, 31.5, 19.3], [14.0, 0.0, 18.8], 'orbit');
    } else if (spec === 'solar') {
      $('panel').style.display = 'none';
      $('real').checked = $('roof').checked = $('pvShow').checked = true;
      $('tags').checked = $('roomTags').checked = false;
      sunHour = 13.0; season = 'summer';
      apply();
      solarPlan.setCount(10);
      solarPlan.setActive(true);
      setCam([21.0, 13.5, 1.5], [14.5, 3.4, 12.5], 'orbit');
    } else if (spec === 'plan') {                     // Plano with the room labels, framed as «Perspectiva» (promo/plano.webp)
      $('panel').style.display = 'none';
      transitionVisualMode(false, false);              // also over a page that starts in Realista (the demo: reset above)
      $('tags').checked = false;
      apply();
      view();
    } else if (spec.startsWith('roof:')) {
      const rf = spec.slice(5) === '1';
      $('panel').style.display = 'none';
      $('compass').style.display = 'none';
      $('navBadge').style.display = 'none';
      $('real').checked = true;
      $('roof').checked = rf;
      $('tags').checked = false;
      $('roomTags').checked = false;
      sunHour = 15.5; season = 'summer';
      lightState.override = false;
      apply();
      setCam([12.2, 6.2, 29.5], [11.0, 0.5, 21.5], 'orbit');
    }
  }

