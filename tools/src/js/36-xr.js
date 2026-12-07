  // ---- Headset (WebXR, immersive-vr): walk the house at real scale. The button shows only where the browser offers it
  // (a headset's own browser). Left stick walks towards where you look, right stick turns in 30° steps, and walls and
  // windows stop you; doors, open or not, let you through. Rendering is the plain Realista path every headset frame
  // (no HD post-processing); the on-demand render() of 26-controls.js stands down while the session runs. ----
  (function xrWalk() {
    const btn = $('btnXr');
    if (!navigator.xr || !navigator.xr.isSessionSupported) return;
    navigator.xr.isSessionSupported('immersive-vr').then(ok => { btn.hidden = !ok; }).catch(() => {});

    // What stops a walker: walls standing from the floor past 1,8 m and openings with a sill (windows), as plan boxes
    // [x0, z0, x1, z1] in world coordinates, grown by the walker's radius
    const R = 0.22, wp = world.position, bb = new THREE.Box3();
    let BLOCK = null;
    function blocks() {
      world.updateMatrixWorld(true);
      const out = [];
      for (const { mesh } of wallRecords) {
        bb.setFromObject(mesh);
        if (bb.min.y < 1 && bb.max.y > 1.8) out.push([bb.min.x - R, bb.min.z - R, bb.max.x + R, bb.max.z + R]);
      }
      for (const [x, z, w, d, sill, , , type] of D.openings) {
        if (type && sill > 0.3) out.push([x + wp.x - R, z + wp.z - R, x + w + wp.x + R, z + d + wp.z + R]);
      }
      return out;
    }
    const free = (x, z) => !BLOCK.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
    // Indoors the floor is level 0; outside it is the terrain (never under the slab's level next to the house)
    const inHouse = (x, z) => ROOM_BOUNDS.some(r => x - wp.x > r.x0 - 0.3 && x - wp.x < r.x1 + 0.3 && z - wp.z > r.z0 - 0.3 && z - wp.z < r.z1 + 0.3);
    const floorAt = (x, z) => (inHouse(x, z) ? 0 : groundAt(x - wp.x, z - wp.z));

    const rig = new THREE.Group(), head = new THREE.Vector3(), fwd = new THREE.Vector3();
    scene.add(rig);
    let session = null, saved = null, last = 0, turned = false;

    function frame(t) {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
      last = t;
      const xrCam = renderer.xr.getCamera();
      xrCam.getWorldPosition(head);
      xrCam.getWorldDirection(fwd);
      fwd.y = 0;
      if (fwd.lengthSq() > 1e-6) fwd.normalize();
      let mx = 0, mz = 0, turn = 0;
      for (const src of session.inputSources) {
        const a = src.gamepad && src.gamepad.axes;
        if (!a || a.length < 4) continue;
        if (src.handedness === 'right') turn = a[2];
        else { mx = a[2]; mz = a[3]; }
      }
      if (Math.abs(turn) > 0.6) {
        if (!turned) {                                // turn about the head, not the rig's origin
          const ang = -Math.sign(turn) * Math.PI / 6, dx = rig.position.x - head.x, dz = rig.position.z - head.z, c = Math.cos(ang), s = Math.sin(ang);
          rig.position.x = head.x + dx * c + dz * s;
          rig.position.z = head.z - dx * s + dz * c;
          rig.rotation.y += ang;
          turned = true;
        }
      } else if (Math.abs(turn) < 0.3) turned = false;
      if (Math.hypot(mx, mz) > 0.15) {
        const sp = 1.6 * dt, dx = (-fwd.x * mz - fwd.z * mx) * sp, dz = (-fwd.z * mz + fwd.x * mx) * sp;
        // slide along what stops the head: the whole step, else one axis at a time
        const [sx, sz] = free(head.x + dx, head.z + dz) ? [dx, dz] : free(head.x + dx, head.z) ? [dx, 0] : free(head.x, head.z + dz) ? [0, dz] : [0, 0];
        rig.position.x += sx; rig.position.z += sz;
        head.x += sx; head.z += sz;
      }
      rig.position.y += (floorAt(head.x, head.z) - rig.position.y) * Math.min(1, dt * 8);
      if (physSky.visible) physSky.position.copy(head);
      if (starField.visible) starField.position.copy(head);
      if (moonSprite.visible) moonSprite.position.copy(head).addScaledVector(MOON_DIR, 850);
      renderer.render(scene, camera);
    }

    function end() {
      renderer.setAnimationLoop(null);
      renderer.xr.enabled = false;
      scene.add(camera);                             // back out of the rig, standing where the walk ended
      camera.position.set(head.x, floorAt(head.x, head.z) + 1.6, head.z);
      camera.fov = saved.fov; camera.near = saved.near;
      camera.updateProjectionMatrix();
      session = null;
      btn.textContent = '🥽 Entrar con visor (VR)';
      setNavMode('orbit', false);
      setNavMode('fp');
      resize();
      render();
    }

    btn.addEventListener('click', async () => {
      if (session) { session.end(); return; }
      if (!realView.visible) document.querySelector('[data-vmode="real"]').click();
      else if (hqParams.on) document.querySelector('[data-vmode="real"]').click();
      try {
        session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
      } catch (e) { session = null; return; }
      BLOCK = BLOCK || blocks();
      saved = { fov: camera.fov, near: camera.near };
      // Start where the view is when it is a walker's (1ª Persona, near the floor), else in the living room
      let x = camera.position.x, z = camera.position.z;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      if (camera.position.y - floorAt(x, z) > 2.2 || !free(x, z)) {
        const p = ROOM_PRESETS.estar;
        x = p.pos[0] + wp.x; z = p.pos[2] + wp.z;
        dir.set(p.look[0] - p.pos[0], 0, p.look[2] - p.pos[2]);
      }
      rig.position.set(x, floorAt(x, z), z);
      rig.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
      rig.add(camera);
      camera.position.set(0, 0, 0);
      camera.rotation.set(0, 0, 0);
      camera.near = 0.05;
      head.set(x, 0, z);
      last = 0;
      renderer.xr.enabled = true;
      renderer.xr.setReferenceSpaceType('local-floor');
      session.addEventListener('end', end);
      await renderer.xr.setSession(session);
      btn.textContent = '🥽 Salir del visor';
      renderer.setAnimationLoop(frame);
    });
  })();
