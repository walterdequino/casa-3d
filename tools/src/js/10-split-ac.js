    // ---- Shared Builder: Modern Wall-Mounted Split Inverter AC Unit (Indoor) ----
    // wallFace: 'east' (mounted on West wall, blows +X), 'west' (East wall, -X), 'north' (South wall, -Z), 'south' (North wall, +Z)
    // The body can move (32-hvac.js hangs it where the owner drags it): g.userData.ac = { id, put(x, z, wallFace) }. Its boxes are
    // instanced, one draw per material, so the static batching (34-startup.js) leaves them alone.
    function buildSplitAC({ id, name, cat, cx, cz, y0, w, h, d, wallFace, bodyMat, ventMat, ledMat, tempText = '23°', notes = [] }) {
      const g = tagInfo(new THREE.Group(), { name, cat, w, h, d, y0, y1: y0 + h, notes });
      const local = new THREE.Group();
      const put = (x, z, face) => {
        const isXWall = face === 'east' || face === 'west', i = g.userData.info;
        local.position.set(x, y0, z);
        local.rotation.y = face === 'east' ? Math.PI / 2 : face === 'west' ? -Math.PI / 2 : face === 'north' ? Math.PI : 0;
        i.w = isXWall ? d : w; i.d = isXWall ? w : d;
      };
      put(cx, cz, wallFace);
      g.userData.ac = { id, put };
      const addM = (mat, list) => {                // list: [width, height, depth, x, y, z, tilt]
        const m = new THREE.InstancedMesh(unitBox, mat, list.length), size = new THREE.Vector3();
        list.forEach(([sx, sy, sz, x, y, z, rx = 0], i) => m.setMatrixAt(i, M.makeRotationX(rx).scale(size.set(sx, sy, sz)).setPosition(x, y, z)));
        m.castShadow = m.receiveShadow = true;
        local.add(m);
      };
      addM(bodyMat, [
        // Main sculpted chassis (backplate + chamfered front housing + top intake grille)
        [w, h, d * 0.68, 0, h * 0.50, d * 0.34],
        [w - 0.012, h * 0.84, d * 0.34, 0, h * 0.54, d * 0.80],
        [w - 0.020, h * 0.14, d * 0.30, 0, h * 0.09, d * 0.72, 0.24],
        [w - 0.09, 0.010, 0.046, 0, 0.036, d * 0.91, 0.34],          // motorized horizontal deflector vane
      ]);
      addM(ventMat, [
        [w - 0.08, 0.012, d * 0.42, 0, h + 0.002, d * 0.48],         // top air-intake dark recessed louvre slot
        [w - 0.08, 0.044, 0.035, 0, 0.046, d * 0.88],                // lower air discharge dark cavity
        [w - 0.016, 0.007, 0.006, 0, h * 0.24, d * 0.975],           // subtle dark-accent reveal trim across the front face
      ]);
      // Micro LED temperature indicator (e.g. "23°") on right side of front fascia
      const [lc, lg] = sheet(96, 40);
      lg.fillStyle = 'rgba(0,0,0,0)'; lg.clearRect(0, 0, 96, 40);
      lg.fillStyle = '#bfefff'; lg.font = '600 28px "Segoe UI", Arial, sans-serif'; lg.textAlign = 'center'; lg.textBaseline = 'middle';
      lg.fillText(tempText, 48, 22);
      const dispMat = new THREE.MeshBasicMaterial({ map: texture(lc), transparent: true, opacity: 0.92 });
      const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.028), dispMat);
      disp.position.set(w * 0.32, h * 0.50, d * 0.978);
      local.add(disp);
      // Tiny status power dot
      addM(ledMat, [[0.009, 0.005, 0.004, w * 0.40, h * 0.50, d * 0.978]]);
      g.add(local);
      g.traverse(c => { if (c.isMesh) trackWall(c); });
      realView.add(g);
      return g;
    }

