  // ---- camera / interaction (Orbital + First-Person 360° in-place mode) ----
  // What stops a walker (1ª Persona and the headset): walls standing from the floor past 1,8 m and openings with a sill
  // (windows), as plan boxes [x0, z0, x1, z1] in world coordinates grown by the walker's radius. Doors let you through.
  let walkBlocks = null;
  function walkFree(x, z) {
    if (!walkBlocks) {
      const R = 0.22, wp = world.position, bb = new THREE.Box3();
      world.updateMatrixWorld(true);
      walkBlocks = [];
      for (const { mesh } of wallRecords) {
        bb.setFromObject(mesh);
        if (bb.min.y < 1 && bb.max.y > 1.8) walkBlocks.push([bb.min.x - R, bb.min.z - R, bb.max.x + R, bb.max.z + R]);
      }
      for (const [ox, oz, w, d, sill, , , type] of D.openings) {
        if (type && sill > 0.3) walkBlocks.push([ox + wp.x - R, oz + wp.z - R, ox + w + wp.x + R, oz + d + wp.z + R]);
      }
    }
    return !walkBlocks.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
  }
  // Moves the 1ª Persona camera by v, sliding along walls. Flying over them (Q/E) or already inside one, it moves freely
  function walkBy(v) {
    const p = camera.position, n = Math.ceil(Math.hypot(v.x, v.z) / 0.15) || 1, dx = v.x / n, dz = v.z / n;
    p.y += v.y;
    for (let i = 0; i < n; i++) {
      const open = p.y > H + 0.2 || !walkFree(p.x, p.z);
      if (open || walkFree(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; }
      else if (walkFree(p.x + dx, p.z)) p.x += dx;
      else if (walkFree(p.x, p.z + dz)) p.z += dz;
    }
  }
  const controls = new THREE.OrbitControls(camera, canvas);
  controls.screenSpacePanning = false;          // pan along the ground
  controls.maxPolarAngle = Math.PI / 2 - 0.02;  // never go below the floor when target is at ground
  controls.minDistance = 0.25;
  controls.maxDistance = 320;
  controls.panSpeed = 1.15;
  controls.listenToKeyEvents(window);
  function syncPolarLimit() {
    controls.maxPolarAngle = controls.target.y > 0.35 ? Math.PI * 0.72 : Math.PI / 2 - 0.02;
  }
  function updateCompass() {
    const fx = controls.target.x - camera.position.x, fz = controls.target.z - camera.position.z;
    const fl = Math.hypot(fx, fz) || 1, ux = fx / fl, uz = fz / fl, rx = -uz, rz = ux;
    const dx = nx * rx + nz * rz, dy = nx * ux + nz * uz;
    const deg = Math.atan2(dx, dy) * 180 / Math.PI;
    $('dial').setAttribute('transform', `rotate(${deg.toFixed(1)})`);
    const dot = $('sunDot');
    if (lastSolar.el > -0.04) {
      const r = 24 * Math.cos(Math.max(0, lastSolar.el));
      dot.setAttribute('cx', (Math.sin(lastSolar.az) * r).toFixed(1));
      dot.setAttribute('cy', (-Math.cos(lastSolar.az) * r).toFixed(1));
      dot.setAttribute('opacity', '1');
    } else dot.setAttribute('opacity', '0');
  }
  controls.addEventListener('change', () => { if (navMode === 'orbit') { syncPolarLimit(); updateCompass(); render(); } });

  // Hand cursor over the 3D view: grab at rest (styles.css; move in Ctrl/Shift pan mode), grabbing while a button or finger
  // is down (orbit, pan, free camera, 1ª Persona look). A tool's own cursor (canvasCursor: the measure tool's crosshair) wins.
  let canvasCursor = '', camGrab = false;
  function syncCursor() { canvas.style.cursor = canvasCursor || (camGrab ? 'grabbing' : ''); }
  canvas.addEventListener('pointerdown', () => { camGrab = true; syncCursor(); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, () => { camGrab = false; syncCursor(); });

  // Dual navigation:
  // - 'orbit': classic exterior/maquette orbit + Ctrl/Shift pan + WASD
  // - 'fp' (1ª Persona): drag rotates 360° IN PLACE on your own axis, wheel walks forward/back,
  //   WASD / Arrows walk & turn, Q/E height, double-click teleports to stand there (ideal for small rooms!)
  const navBadge = $('navBadge');
  let navMode = 'orbit', fpYaw = 0, fpPitch = 0;
  let modCtrl = false, modShift = false, modAlt = false;
  function syncFpAnglesFromLook() {
    const d = controls.target.clone().sub(camera.position);
    if (d.lengthSq() < 1e-6) camera.getWorldDirection(d); else d.normalize();
    fpPitch = Math.max(-1.38, Math.min(1.38, Math.asin(Math.max(-1, Math.min(1, d.y)))));
    fpYaw = Math.atan2(-d.x, -d.z);
  }
  function applyFpCamera() {
    fpPitch = Math.max(-1.38, Math.min(1.38, fpPitch));
    camera.rotation.order = 'YXZ';
    camera.rotation.set(fpPitch, fpYaw, 0);
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
    controls.target.copy(camera.position).addScaledVector(dir, 2.0);
    updateCompass();
    render();
  }
  function syncModUI() {
    controls.screenSpacePanning = modShift && !modCtrl;
    canvas.classList.toggle('pan-mode', navMode === 'orbit' && (modCtrl || modShift));
    canvas.classList.toggle('fp-mode', navMode === 'fp');
    for (const b of document.querySelectorAll('.navmodes button')) b.classList.toggle('on', b.dataset.nav === navMode);
    const fpBtn = $('btnFpQuick');
    if (fpBtn) {
      fpBtn.classList.toggle('on', navMode === 'fp');
      fpBtn.textContent = navMode === 'fp' ? '🧭 Salir 1ª Persona' : '🚶 1ª Persona';
    }
    if (navMode === 'fp') {
      navBadge.textContent = matchMedia('(pointer: coarse)').matches       // touch screen: its own gestures, no keys
        ? '1ª Persona · Un dedo: mirar · Dos dedos: caminar · Doble toque: ir ahí'
        : '1ª Persona · Arrastrá para girar 360° en el lugar · Rueda / WASD / Flechas para caminar · Doble clic: ir ahí · F: Orbital';
      navBadge.hidden = false;
    } else if (modCtrl) {
      navBadge.textContent = 'Modo desplazamiento libre (Ctrl) · Arrastrá para moverte · Rueda para avanzar/retroceder';
      navBadge.hidden = false;
    } else if (modShift) {
      navBadge.textContent = 'Desplazamiento vertical / lateral (Shift) · Arrastrá para subir o bajar';
      navBadge.hidden = false;
    } else {
      navBadge.hidden = true;
    }
  }
  // The orbit target sets the pace of every orbit move: OrbitControls zooms by a share of the camera-target distance per
  // notch and pans by that distance, and WASD / Ctrl+wheel (below) scale their speed with it. A target floating in front
  // of what is on screen (leaving 1ª Persona put it 2.5 m ahead of the walker, and WASD / Ctrl moves carry it along)
  // made everything crawl until a framed view put it back on the house. Here it slides along the view ray, so the picture
  // does not change, out to the first surface under the screen centre (the house's distance when that is sky), never
  // past the far side of the house and never nearer than it was.
  function pivotOnView() {
    const p = camera.position, dir = controls.target.clone().sub(p).normalize();   // the orbit's own aim (the camera may not face it yet)
    raycaster.set(p, dir);
    const hit = pickHits().find(h => wallMode === 'solid' || !(h.object.userData && h.object.userData.isWall));
    const d = Math.min(hit ? hit.distance : p.length(), p.length() + span);   // world origin = middle of the plan (frameHouse)
    if (d > p.distanceTo(controls.target)) controls.target.copy(p).addScaledVector(dir, d);
  }
  function setNavMode(mode, persist = true) {
    if (mode !== 'fp' && mode !== 'orbit') return;
    if (navMode === mode) { syncModUI(); return; }
    navMode = mode;
    if (navMode === 'fp') {
      if (matchMedia('(max-width: 720px)').matches) clearSelection();   // a phone's card would cover the walk
      syncFpAnglesFromLook();
      controls.enabled = false;
      camera.fov = 64;
      camera.near = 0.08;
      camera.updateProjectionMatrix();
      applyFpCamera();
    } else {
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      controls.target.copy(camera.position).addScaledVector(dir, 2.5);
      pivotOnView();
      camera.fov = 45;
      camera.near = 0.12;
      camera.updateProjectionMatrix();
      controls.enabled = true;
      controls.update();
      updateCompass();
      render();
    }
    syncModUI();
    syncBack();                                  // 1ª Persona is one of the things the Back button leaves (30)
    if (persist) save();
  }

  // Smooth fly-to animation (works seamlessly in both Orbital and 1ª Persona)
  let focusAnim = 0;
  function cancelFocusAnim() { if (focusAnim) { cancelAnimationFrame(focusAnim); focusAnim = 0; } }
  controls.addEventListener('start', cancelFocusAnim);
  function flyTo(endPos, endTarget, targetMode = null, dur = 360) {
    cancelFocusAnim();
    if (REDUCED_MOTION) dur = 1;                  // "reduce motion": the camera jumps instead of flying
    const startPos = camera.position.clone();
    const startTarget = controls.target.clone();
    if (targetMode && targetMode !== navMode) setNavMode(targetMode, false);
    const t0 = performance.now();
    const anim = now => {
      const u = Math.min(1, (now - t0) / dur);
      const k = 1 - Math.pow(1 - u, 3);
      camera.position.lerpVectors(startPos, endPos, k);
      controls.target.lerpVectors(startTarget, endTarget, k);
      if (navMode === 'fp') {
        syncFpAnglesFromLook();
        applyFpCamera();
      } else {
        controls.update();
        syncPolarLimit();
        updateCompass();
        render();
      }
      if (u < 1) focusAnim = requestAnimationFrame(anim);
      else { focusAnim = 0; save(); }
    };
    focusAnim = requestAnimationFrame(anim);
  }

  // Room interior presets (plan coords -> world coords, eye-level 1ª Persona standing inside each room)
  const ROOM_PRESETS = {
    vestidor:   { pos: [14.95, 1.50, 7.20],  look: [12.50, 1.32, 7.20] },
    bano_ppal:  { pos: [15.65, 1.52, 7.55],  look: [17.15, 1.28, 6.45] },
    dormitorio: { pos: [12.85, 1.55, 11.75], look: [15.30, 1.05, 9.40] },
    estar:      { pos: [12.48, 1.52, 25.45], look: [10.22, 1.14, 28.12] },
    comedor:    { pos: [12.00, 1.58, 25.40], look: [9.80,  1.25, 22.80] },
    cocina:     { pos: [11.20, 1.48, 22.65], look: [10.35, 1.25, 20.75] },
    quincho:    { pos: [14.18, 1.56, 25.42], look: [15.95, 1.18, 22.15] },
    oficina1:   { pos: [14.20, 1.55, 15.10], look: [15.80, 1.25, 13.80] },
    oficina2:   { pos: [13.88, 1.46, 18.24], look: [15.26, 1.06, 16.18] },
    lavadero:   { pos: [11.82, 1.48, 19.12], look: [9.25, 1.18, 18.96] },
    bano_serv:  { pos: [13.72, 1.46, 19.95], look: [15.65, 1.24, 19.38] },
    pasillo:    { pos: [12.90, 1.56, 19.60], look: [12.90, 1.45, 13.00] },
    deck:       { pos: [11.15, 1.60, 17.00], look: [11.15, 1.30, 14.20] },
    cochera:    { pos: [16.45, 1.68, 34.40], look: [16.40, 1.40, 27.60] },
  };
  function jumpToRoom(key) {
    const p = ROOM_PRESETS[key];
    if (!p) return;
    if (matchMedia('(max-width: 720px)').matches) clearSelection();
    const ox = world.position.x, oz = world.position.z;
    flyTo(
      new THREE.Vector3(p.pos[0] + ox, p.pos[1], p.pos[2] + oz),
      new THREE.Vector3(p.look[0] + ox, p.look[1], p.look[2] + oz),
      'fp', 420
    );
  }
  // «1ª Persona» asked by button or F. From the air, setNavMode alone would leave the walker floating where the orbit
  // camera was: more than 3 m over the ground, it first goes into the room under the middle of the screen (the orbit
  // target), or into the living room when the view shows the whole house, through the "Ir adentro de un ambiente" path.
  function toggleFp() {
    const p = camera.position, t = controls.target, ox = world.position.x, oz = world.position.z;
    if (navMode === 'fp' || p.y - (realView.visible ? groundAt(p.x - ox, p.z - oz) : 0) < 3) { setNavMode(navMode === 'fp' ? 'orbit' : 'fp'); return; }
    let key = 'estar', near = 2;                   // a target farther than 2 m from every room names none
    if (p.distanceTo(t) < 15) for (const r of ROOM_BOUNDS) {
      const d = Math.hypot(Math.max(r.x0 - t.x + ox, 0, t.x - ox - r.x1), Math.max(r.z0 - t.z + oz, 0, t.z - oz - r.z1));
      if (d < near) { near = d; key = r.key; }
    }
    $('roomJump').value = key;
    $('roomJump').dispatchEvent(new Event('change'));
  }

  // First-person pointer & touch handlers (drag = look 360° in place, right/Ctrl drag = strafe/pan, pinch = walk)
  let fpDrag = null;
  const fpTouches = new Map();
  let fpPinchDist = 0;
  canvas.addEventListener('contextmenu', e => { if (navMode === 'fp') e.preventDefault(); });
  canvas.addEventListener('pointerdown', e => {
    if (navMode !== 'fp') return;
    cancelFocusAnim();
    if (e.pointerType === 'touch') {
      fpTouches.set(e.pointerId, [e.clientX, e.clientY]);
      if (fpTouches.size === 2) {
        const pts = [...fpTouches.values()];
        fpPinchDist = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
        fpDrag = null;
        return;
      }
    }
    const mode = (e.button === 2 || e.button === 1 || e.ctrlKey || e.metaKey) ? 'pan' : (e.shiftKey ? 'vpan' : 'look');
    fpDrag = { id: e.pointerId, mode, x: e.clientX, y: e.clientY };
    canvas.classList.add('dragging');
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', e => {
    if (navMode !== 'fp') return;
    if (e.pointerType === 'touch' && fpTouches.has(e.pointerId)) {
      fpTouches.set(e.pointerId, [e.clientX, e.clientY]);
      if (fpTouches.size === 2) {
        const pts = [...fpTouches.values()];
        const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
        if (fpPinchDist > 0) {
          const step = (d - fpPinchDist) * 0.015;
          const fwd = new THREE.Vector3(-Math.sin(fpYaw), 0, -Math.cos(fpYaw));
          walkBy(fwd.multiplyScalar(step));
          applyFpCamera();
          save();
        }
        fpPinchDist = d;
        return;
      }
    }
    if (!fpDrag || e.pointerId !== fpDrag.id) return;
    const dx = e.clientX - fpDrag.x, dy = e.clientY - fpDrag.y;
    fpDrag.x = e.clientX; fpDrag.y = e.clientY;
    if (fpDrag.mode === 'look') {
      const sens = 0.0042;
      fpYaw += dx * sens;
      fpPitch += dy * sens;
      applyFpCamera();
      save();
    } else {
      const fwd = new THREE.Vector3(-Math.sin(fpYaw), 0, -Math.cos(fpYaw));
      const right = new THREE.Vector3(Math.cos(fpYaw), 0, -Math.sin(fpYaw));
      const k = 0.0055 * (modAlt ? 0.4 : 1);
      walkBy(right.multiplyScalar(-dx * k));
      if (fpDrag.mode === 'vpan') camera.position.y = Math.max(-6, camera.position.y + dy * k);
      else walkBy(fwd.multiplyScalar(dy * k));
      applyFpCamera();
      save();
    }
  });
  const endFpDrag = e => {
    fpTouches.delete(e.pointerId);
    if (fpTouches.size < 2) fpPinchDist = 0;
    if (fpDrag && e.pointerId === fpDrag.id) {
      fpDrag = null;
      canvas.classList.remove('dragging');
    }
  };
  canvas.addEventListener('pointerup', endFpDrag);
  canvas.addEventListener('pointercancel', endFpDrag);

  const navKeys = new Set();
  const NAV_CODES = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  let navRaf = 0, navLastT = 0;
  function isTypingTarget(el) {
    return !!(el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'checkbox')));
  }
  function navStep(ts) {
    if (!navKeys.size) { navRaf = 0; return; }
    const dt = Math.min(0.05, navLastT ? (ts - navLastT) / 1000 : 0.016);
    navLastT = ts;
    let moved = false;
    if (navMode === 'fp') {
      const turnSpeed = 1.65 * (modShift ? 1.5 : (modAlt ? 0.45 : 1));
      if (navKeys.has('ArrowLeft'))  { fpYaw += turnSpeed * dt; moved = true; }
      if (navKeys.has('ArrowRight')) { fpYaw -= turnSpeed * dt; moved = true; }
      const fwd = new THREE.Vector3(-Math.sin(fpYaw), 0, -Math.cos(fpYaw));
      const right = new THREE.Vector3(Math.cos(fpYaw), 0, -Math.sin(fpYaw));
      const move = new THREE.Vector3();
      if (navKeys.has('KeyW') || navKeys.has('ArrowUp'))   move.add(fwd);
      if (navKeys.has('KeyS') || navKeys.has('ArrowDown')) move.sub(fwd);
      if (navKeys.has('KeyD')) move.add(right);
      if (navKeys.has('KeyA')) move.sub(right);
      if (navKeys.has('KeyE')) move.y += 0.7;
      if (navKeys.has('KeyQ')) move.y -= 0.7;
      if (move.lengthSq() > 0) {
        move.normalize();
        const speed = 2.35 * (modShift ? 2.2 : (modAlt ? 0.35 : 1));
        move.multiplyScalar(speed * dt);
        if (camera.position.y + move.y < -6) move.y = -6 - camera.position.y;
        walkBy(move);
        moved = true;
      }
      if (moved) { applyFpCamera(); save(); }
    } else {
      const fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      fwd.y = 0;
      if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1); else fwd.normalize();
      const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();
      const move = new THREE.Vector3();
      if (navKeys.has('KeyW')) move.add(fwd);
      if (navKeys.has('KeyS')) move.sub(fwd);
      if (navKeys.has('KeyD')) move.add(right);
      if (navKeys.has('KeyA')) move.sub(right);
      if (navKeys.has('KeyE')) move.y += 1;
      if (navKeys.has('KeyQ')) move.y -= 1;
      if (move.lengthSq() > 0) {
        move.normalize();
        const dist = camera.position.distanceTo(controls.target);
        const speed = Math.max(3.5, Math.min(28, dist * 0.65)) * (modShift ? 2.2 : (modAlt ? 0.35 : 1));
        move.multiplyScalar(speed * dt);
        if (camera.position.y + move.y < -6) move.y = -6 - camera.position.y;
        camera.position.add(move);
        controls.target.add(move);
        syncPolarLimit();
        updateCompass();
        render();
        save();
      }
    }
    navRaf = requestAnimationFrame(navStep);
  }
  // Arrows on a slider, a select or a text field belong to that control: OrbitControls listens on window (above) and would
  // pan the camera and cancel the control's step. Stopped on the way up at the document, so the control's own listeners
  // and the capture ones on window still run (no preventDefault: the control keeps its step)
  document.addEventListener('keydown', e => { if (e.code.startsWith('Arrow') && isTypingTarget(e.target)) e.stopPropagation(); });
  window.addEventListener('keydown', e => {
    modCtrl = e.ctrlKey || e.metaKey; modShift = e.shiftKey; modAlt = e.altKey;
    syncModUI();
    if (isTypingTarget(document.activeElement)) return;
    if (e.code === 'KeyF' && !modCtrl && !e.repeat) {
      e.preventDefault();
      toggleFp();
      return;
    }
    if (NAV_CODES.has(e.code) && !modCtrl) {
      if (navMode === 'fp' && e.code.startsWith('Arrow')) e.preventDefault();
      if (navMode === 'orbit' && e.code.startsWith('Arrow')) return; // let OrbitControls handle arrows in orbit mode
      cancelFocusAnim();
      navKeys.add(e.code);
      if (!navRaf) { navLastT = 0; navRaf = requestAnimationFrame(navStep); }
    }
  });
  window.addEventListener('keyup', e => {
    modCtrl = e.ctrlKey || e.metaKey; modShift = e.shiftKey; modAlt = e.altKey;
    syncModUI();
    navKeys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    modCtrl = modShift = modAlt = false;
    navKeys.clear();
    fpDrag = null;
    camGrab = false;
    canvas.classList.remove('dragging');
    syncModUI();
    syncCursor();
  });
  canvas.addEventListener('wheel', e => {
    if (navMode === 'fp') {
      e.preventDefault();
      e.stopImmediatePropagation();
      cancelFocusAnim();
      const step = (e.altKey ? 0.16 : (e.shiftKey ? 0.90 : 0.42)) * (e.deltaY < 0 ? 1 : -1);
      const dir = new THREE.Vector3();
      if (e.ctrlKey || e.metaKey) camera.getWorldDirection(dir);
      else dir.set(-Math.sin(fpYaw), 0, -Math.cos(fpYaw));
      if (e.ctrlKey || e.metaKey) camera.position.addScaledVector(dir, step); else walkBy(dir.multiplyScalar(step));      // Ctrl flies through
      if (camera.position.y < -6) camera.position.y = -6;
      applyFpCamera();
      save();
      return;
    }
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    cancelFocusAnim();
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const dist = camera.position.distanceTo(controls.target);
    const step = Math.max(0.35, Math.min(4.5, dist * 0.14)) * (e.deltaY < 0 ? 1 : -1);
    const delta = dir.multiplyScalar(step);
    if (camera.position.y + delta.y < -6) delta.y = -6 - camera.position.y;
    camera.position.add(delta);
    controls.target.add(delta);
    syncPolarLimit();
    updateCompass();
    render();
    save();
  }, { passive: false, capture: true });

  const span = Math.max(X1 - X0, Z1 - Z0);
  // The opening views frame the house in the free part of the screen: what the open menu (a left column on wide
  // screens; on a phone it covers the whole width and is folded at start) leaves. Portrait screens: the vertical field
  // of view is fixed, so a narrow free area crops the sides: the camera steps back until the house fits.
  function freeView() {
    const w = canvas.clientWidth, h = canvas.clientHeight, p = $('panel');
    const r = p.classList.contains('collapsed') || !p.offsetWidth ? null : p.getBoundingClientRect();
    const left = r && r.left < 40 && r.width < w * 0.5 ? r.right + 12 : 0;
    return { left, w, aspect: (w - left) / h };
  }
  // Camera on the line `dir` from the plan's centre, as near as shows the whole house (plan bbox, floor to roof) inside
  // the free area; then camera and target slide sideways so the house sits in the middle of that area.
  function frameHouse(dir) {
    const f = freeView(), tanV = Math.tan(camera.fov * Math.PI / 360), tanH = tanV * f.aspect, v = new THREE.Vector3();
    const ox = world.position.x, oz = world.position.z;
    controls.target.set(0, 0, 0);
    let dist = span, midX = 0;
    for (let pass = 0; pass < 4; pass++) {       // perspective: each pass corrects the distance of the one before
      camera.position.copy(dir).setLength(dist);
      camera.lookAt(controls.target);
      camera.updateMatrixWorld();
      let need = 0, lo = Infinity, hi = -Infinity;
      for (const x of [X0 + ox, X1 + ox]) for (const z of [Z0 + oz, Z1 + oz]) for (const y of [0, 3.4]) {
        v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
        need = Math.max(need, Math.abs(v.y / v.z) / tanV);
        lo = Math.min(lo, v.x / -v.z); hi = Math.max(hi, v.x / -v.z);
      }
      midX = (lo + hi) / 2;
      dist *= Math.max(need, (hi - lo) / 2 / tanH) * 1.12;   // 12 % of air around it
    }
    camera.position.copy(dir).setLength(dist);
    // the bbox's middle (seen at an angle it is not the target) goes to the centre of the free area
    const side = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar((midX - f.left / f.w * tanV * camera.aspect) * dist);
    camera.position.add(side);
    controls.target.add(side);
    controls.update();
  }
  function view(kind) {
    cancelFocusAnim();
    if (kind !== 'eye') {
      setNavMode('orbit', false);               // first: leaving 1ª Persona re-aims the target 2.5 m ahead of the walker
      frameHouse(kind === 'top' ? new THREE.Vector3(0, 1, 0.0003) : new THREE.Vector3(-0.6, 0.55, 0.72));
      render();
    } else {                // standing on the entrance street at the driveway, eye height 1.65 m in 1ª Persona
      const x = (DRIVE.x0 + DRIVE.x1) / 2, z = DRIVE.kerb(x) + 5;
      controls.target.set(x + world.position.x, 1.2, DRIVE.z0 + world.position.z);
      camera.position.set(x + world.position.x, groundAt(x, z) + 1.65, z + world.position.z);
      setNavMode('fp', false);
      syncFpAnglesFromLook();
      applyFpCamera();
    }
    save();
  }

  // ---- adaptive resolution: cheaper frames while the camera moves, one full-ratio frame once it rests ----------
  // Any camera change between two frames (orbit drag, wheel, keys, 1st-person walk, flyTo) is drawn at
  // fullDpr * motionScale. 160 ms after the last change, and only once no drag or pinch is held, one full-ratio frame
  // follows: render on demand, so the resting image is the full-quality one and nothing loops while idle. The ratio only
  // changes inside the rAF callback right before drawing, so a cleared or stretched canvas is never presented.
  const camLast = new THREE.Matrix4();
  let camKnown = false, settleTimer = 0, orbitHeld = false;
  controls.addEventListener('start', () => { orbitHeld = true; });
  controls.addEventListener('end', () => { orbitHeld = false; });
  function settle() {
    settleTimer = orbitHeld || fpDrag || fpTouches.size ? setTimeout(settle, 160) : 0;   // still held: stay cheap, look again later
    if (!settleTimer) render();
  }
  function adaptDpr() {
    camera.updateMatrixWorld();
    if (camKnown && !camLast.equals(camera.matrixWorld)) { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 160); }
    camLast.copy(camera.matrixWorld);
    camKnown = true;
    const r = settleTimer ? fullDpr() * CASA_QUALITY.motionScale : fullDpr();
    if (r === renderer.getPixelRatio()) return;
    renderer.setPixelRatio(r);                    // resizes the drawing buffer; the HQ chain follows
    post.resize(canvas.clientWidth, canvas.clientHeight);
    starField.userData.px = starField.userData.px || starField.material.size;     // star points are sized in device pixels
    starField.material.size = starField.userData.px * r / fullDpr();
  }

  // ---- never below the ground ----------------------------------------------------------------------------------------
  // Every camera change (orbit, pan, zoom, damping, keys, Ctrl free moves, 1ª Persona, flyTo, "Ver …" buttons, restore,
  // #snap=) is drawn through render(), so the clamp runs there, right before drawing: a camera that moved is kept
  // GROUND_CLEAR over the ground under it, and in orbit the target never sinks into the terrain. The ground is the surveyed
  // terrain in 3D (groundAt holds the grid's edge height beyond it) and the plan sheet (y 0) in Plano. Floors stand
  // above the terrain (at most -0.15 m under the house), so rooms, stairs, roof_open and the plan views never trip it.
  // One groundAt sample per moved point, nothing while the camera rests.
  const GROUND_CLEAR = 0.5, camChecked = new THREE.Vector3(NaN, 0, 0), tgtChecked = new THREE.Vector3(NaN, 0, 0);
  let groundReal = null;
  function keepAboveGround() {
    const p = camera.position, t = controls.target, real = realView.visible, ox = world.position.x, oz = world.position.z;
    const recheck = real !== groundReal;
    let moved = false;
    groundReal = real;
    if (recheck || !p.equals(camChecked)) {
      const lift = (real ? groundAt(p.x - ox, p.z - oz) : 0) + GROUND_CLEAR - p.y;
      if (lift > 0) {
        p.y += lift;
        if (navMode === 'fp') t.y += lift;      // 1ª Persona: same view direction, just raised
        moved = true;
      }
      camChecked.copy(p);
    }
    // Plano has no terrain to sink into, and the Sanitaria 3D view aims below the slab on purpose: target clamp in 3D only
    if (real && navMode === 'orbit' && (recheck || !t.equals(tgtChecked))) {
      const g = groundAt(t.x - ox, t.z - oz);
      if (t.y < g) { t.y = g; syncPolarLimit(); moved = true; }
      tgtChecked.copy(t);
    }
    if (moved && navMode === 'orbit') camera.lookAt(t);    // what OrbitControls.update() would aim at
  }

  // Overlays drawn in screen space (the measure tool's lines and labels) follow the camera from here, right before each
  // frame is drawn (camera matrices are current), so the scene-label declutter in that frame sees where they sit.
  const frameHooks = [];
  let queued = false, hqParams = { on: false, exposure: 0.9, bloom: 0.32, thresh: 0.85, ao: 0.72 };
  // Realista with nothing moving: after a short rest the picture refines itself, one sample per frame (post.refine, 25), and then
  // the GPU goes idle again. Any new frame starts over. Off in automated runs unless ?refine=1 asks for it.
  const REFINE_N = !AUTOMATED || /[?&]refine=1/.test(location.search) ? { high: 96, medium: 36, low: 0 }[CASA_QUALITY.tier] : 0;
  let refineTimer = 0, refineRaf = 0, refined = 0;
  function stopRefine() { clearTimeout(refineTimer); cancelAnimationFrame(refineRaf); refined = 0; }
  function refineStep(t0, last, now) {
    if (!hqParams.on || renderer.xr.isPresenting) return;
    if (refined === 6 && now - t0 > 900) return;     // too slow here (over 150 ms a sample): keep the ordinary frame
    post.refine(hqParams.plan, hqParams.exposure, hqParams.bloom, hqParams.thresh, hqParams.ao);
    if (++refined < REFINE_N) refineRaf = requestAnimationFrame(t => refineStep(t0 || now, now, t));
  }
  function render() {                           // render on demand: no idle GPU use
    if (queued || renderer.xr.isPresenting) return;   // a headset session draws its own frames (36-xr.js)
    queued = true;
    stopRefine();
    requestAnimationFrame(() => {
      queued = false;
      keepAboveGround();
      adaptDpr();
      if (physSky.visible) physSky.position.copy(camera.position);
      if (starField.visible) starField.position.copy(camera.position);
      if (moonSprite.visible) moonSprite.position.copy(camera.position).addScaledVector(MOON_DIR, 850);
      for (const f of frameHooks) f();
      if (regimePending()) return;               // 28: this lamp regime compiles under the card first, then the frame is drawn
      drawMirror();
      if (hqParams.on) {
        post.render(hqParams.exposure, hqParams.bloom, hqParams.thresh, hqParams.ao);
        if (REFINE_N) refineTimer = setTimeout(() => { refineRaf = requestAnimationFrame(t => refineStep(0, t, t)); }, 180);
      } else renderer.render(scene, camera);
    });
  }
  function resize() {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    post.resize(canvas.clientWidth, canvas.clientHeight);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    render();
  }

  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const fmtHour = h => {
    const m = Math.round(((h % 24) + 24) % 24 * 60);
    return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  noPick(tags);

