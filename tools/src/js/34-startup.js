  // ---- Static batching: ~3,600 fixed meshes become a few hundred draw calls ----
  // Meshes that never move, swap material or toggle visibility on their own are baked into one geometry per (material,
  // shadow flags, attribute layout, 8 m cell) under the group whose visibility they follow. The cell keeps frustum culling
  // and rough front-to-back sorting useful. The originals stay in the graph on layer PARKED, which the camera and shadow passes
  // skip, so picking, the inspector and computeWorldBox still see the real furniture.
  // Shadow passes need no material: what casts is baked again, positions only, on a layer that only they draw.
  (function batchStatic() {
    const CELL = 8, CASTERS = 3;
    const roots = [realView, roofView, shadowRoof, roofFixtures, ...segPlan.bodies];
    const walls = new Set(wallRecords.map(w => w.mesh));
    const barriers = new Set([aoGroup, ...walls, ...openingMeshes]);   // toggled or re-materialised by apply()
    for (const Z of Object.values(ZONES)) {
      roots.push(Z.group, Z.roofGroup);
      for (const ch of Z.roofGroup.children) if (ch.userData.ceilOnly) barriers.add(ch);
    }
    for (const r of roots) barriers.add(r);
    const ATTRS = new Set(['position', 'normal', 'uv', 'uv1', 'color']);
    const plainRender = THREE.Object3D.prototype.onBeforeRender, plainCompile = THREE.Material.prototype.onBeforeCompile;
    const additive = mat => mat.transparent && mat.blending === THREE.AdditiveBlending && !mat.depthWrite;      // adds up the same in any order; other transparent ones need per-object sorting
    const steady = mat => mat.visible && (!mat.transparent || additive(mat)) && (mat.onBeforeCompile === plainCompile || mat.userData.batch);
    const mergeable = m => {
      const g = m.geometry;
      if (!m.isMesh || m.isInstancedMesh || ![].concat(m.material).every(steady)) return false;
      if (m.renderOrder || m.onBeforeRender !== plainRender || !m.frustumCulled || m.layers.mask !== 1) return false;
      if (m.customDepthMaterial || m.customDistanceMaterial || Object.keys(g.morphAttributes).length || g.drawRange.start || g.drawRange.count !== Infinity) return false;
      for (const k in g.attributes) {
        const a = g.attributes[k];
        if (!ATTRS.has(k) || a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) return false;
      }
      return true;
    };
    // One material group of a mesh as a geometry of its own (only read here, never drawn)
    function piece(g, { start, count }) {
      const src = g.index ? g.index.array.subarray(start, start + count) : Array.from({ length: count }, (_, i) => start + i), at = new Map(), out = new THREE.BufferGeometry(), idx = [];
      for (const i of src) { if (!at.has(i)) at.set(i, at.size); idx.push(at.get(i)); }
      for (const [k, a] of Object.entries(g.attributes)) {
        const arr = new Float32Array(at.size * a.itemSize);
        for (const [i, j] of at) for (let c = 0; c < a.itemSize; c++) arr[j * a.itemSize + c] = a.array[i * a.itemSize + c];
        out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize));
      }
      out.setIndex(idx);
      return out;
    }
    const rel = new THREE.Matrix4(), nrm = new THREE.Matrix3(), v = new THREE.Vector3();
    // list: [{ m, g }] -> one geometry in the root's space; attrs: [[name, size]]
    function bake(list, inv, attrs) {
      let nv = 0, ni = 0;
      for (const { g } of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const out = {}, index = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
      for (const [k, size] of attrs) out[k] = new Float32Array(nv * size);
      let vo = 0, io = 0;
      for (const { m, g } of list) {
        const n = g.attributes.position.count;
        rel.multiplyMatrices(inv, m.matrixWorld);
        nrm.getNormalMatrix(rel);
        for (const [k, size] of attrs) {
          const dst = out[k];
          dst.set(g.attributes[k].array.subarray(0, n * size), vo * size);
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
      }
      const geo = new THREE.BufferGeometry();
      for (const [k, size] of attrs) geo.setAttribute(k, new THREE.BufferAttribute(out[k], size));
      geo.setIndex(new THREE.BufferAttribute(index, 1));
      return geo;
    }
    function put(root, geo, mat) {
      const merged = new THREE.Mesh(geo, mat);
      merged.matrixAutoUpdate = false;
      merged.matrixWorldNeedsUpdate = true;       // once: the frozen groups above it will not ask for it
      merged.userData.noPick = true;
      merged.raycast = () => {};
      root.add(merged);
      return merged;
    }
    const castMats = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide].map(side => new THREE.MeshBasicMaterial({ side }));
    function batch(root, meshes) {
      const inv = root.matrixWorld.clone().invert(), buckets = new Map(), casters = new Map(), made = [];
      const add = (map, key, part) => { if (!map.has(key)) map.set(key, []); map.get(key).push(part); };
      for (const m of meshes) {
        const parts = Array.isArray(m.material) ? m.geometry.groups.map(q => ({ m, g: piece(m.geometry, q), mat: m.material[q.materialIndex] })) : [{ m, g: bevelled(m), mat: m.material }];
        for (const p of parts) {
          const { g, mat } = p;
          if (!g.boundingSphere) g.computeBoundingSphere();
          v.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
          const cell = additive(mat) ? '' : [Math.floor(v.x / CELL), Math.floor(v.z / CELL)].join();
          const layout = Object.entries(g.attributes).map(([k, a]) => k + a.itemSize).sort().join();
          p.solid = m.castShadow && !mat.alphaTest && !mat.transparent;      // casts through the caster meshes below
          p.alone = parts.length === 1 && !walls.has(m);
          add(buckets, [mat.uuid, !p.solid && m.castShadow, m.receiveShadow, layout, cell].join('|'), p);
          if (p.solid) add(casters, mat.side + '|' + cell, p.alone ? { ...p, g: m.geometry } : p);
        }
      }
      for (const list of buckets.values()) {
        const { m, g, mat, solid, alone } = list[0];
        if (list.length < 2 && alone) { if (solid) m.castShadow = false; continue; }
        if (additive(mat)) mat.forceSinglePass = true;
        const merged = put(root, bake(list, inv, Object.entries(g.attributes).map(([k, a]) => [k, a.itemSize])), mat);
        merged.castShadow = m.castShadow && !solid;
        merged.receiveShadow = m.receiveShadow;
        made.push(merged);
        for (const p of list) {
          p.m.layers.set(PARKED);
          for (let o = p.m; o !== root; o = o.parent) o.matrixAutoUpdate = false;      // baked in place: it cannot move any more
        }
      }
      for (const list of casters.values()) {
        const merged = put(root, bake(list, inv, [['position', 3]]), castMats[list[0].mat.side]);
        merged.castShadow = true;
        merged.layers.set(CASTERS);
        made.push(merged);
      }
      return made;
    }
    const drawShadows = renderer.shadowMap.render;
    renderer.shadowMap.render = (lights, sc, cam) => {
      if (renderer.shadowMap.needsUpdate === 'sun') lights = lights.filter(l => l === sun);      // post.refine (25) moves nothing else
      cam.layers.enable(CASTERS);
      drawShadows.call(renderer.shadowMap, lights, sc, cam);
      cam.layers.disable(CASTERS);
    };
    scene.updateMatrixWorld(true);
    const bake1 = root => {
      const meshes = [];
      (function walk(o) {
        for (const ch of o.children) {
          if (barriers.has(ch) || !ch.visible) continue;
          if (mergeable(ch)) meshes.push(ch);
          walk(ch);
        }
      })(root);
      batch(root, meshes);
    };
    roots.forEach(bake1);
    segPlan.bake = root => { root.updateWorldMatrix(true, true); bake1(root); };      // its devices, built again after an edit (33h)
    // Walls, and what hangs on them: drawn like this while they are solid; X-ray and hidden walls are the pieces themselves (27)
    const rootOf = o => { while (o !== world && !roots.includes(o)) o = o.parent; return o; };
    for (const root of [world, ...roots]) wallBatch.push(...batch(root, [...walls].filter(m => mergeable(m) && rootOf(m) === root)));
    for (const wr of wallRecords) wr.baked = wr.mesh.layers.isEnabled(PARKED);
    for (const o of [scene, world, ...roots]) o.matrixAutoUpdate = false;      // one that updates makes everything under it recompute, every frame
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
  // The loading card is in the page from its first paint (shell.html). A start with no mode transition of its own
  // (Plano, a saved 3D view, #snap=) closes it once its first frame is drawn; 80 ms: after restore()'s Realista timer.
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
      transitionVisualMode(false, false);              // also over a page that starts in 3D (the demo: reset above)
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

