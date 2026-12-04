    // ---- Shared Builder: Modern Wall-Mounted Split Inverter AC Unit (Indoor) ----
    // wallFace: 'east' (mounted on West wall, blows +X), 'west' (East wall, -X), 'north' (South wall, -Z), 'south' (North wall, +Z)
    function buildSplitAC({ name, cat, cx, cz, y0, w, h, d, wallFace, bodyMat, ventMat, ledMat, tempText = '23°', notes = [] }) {
      const g = new THREE.Group();
      const isXWall = (wallFace === 'east' || wallFace === 'west');
      tagInfo(g, {
        name, cat,
        w: isXWall ? d : w, h, d: isXWall ? w : d,
        y0, y1: y0 + h, notes
      });
      const local = new THREE.Group();
      local.position.set(cx, y0, cz);
      local.rotation.y = wallFace === 'east' ? Math.PI / 2 : wallFace === 'west' ? -Math.PI / 2 : wallFace === 'north' ? Math.PI : 0;
      const addM = (geo, mat, x, y, z, rx = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z); m.rotation.x = rx;
        m.castShadow = m.receiveShadow = true;
        local.add(m);
        return m;
      };
      // Main sculpted chassis (backplate + chamfered front housing + top intake grille)
      addM(new THREE.BoxGeometry(w, h, d * 0.68), bodyMat, 0, h * 0.50, d * 0.34);
      addM(new THREE.BoxGeometry(w - 0.012, h * 0.84, d * 0.34), bodyMat, 0, h * 0.54, d * 0.80);
      addM(new THREE.BoxGeometry(w - 0.020, h * 0.14, d * 0.30), bodyMat, 0, h * 0.09, d * 0.72, 0.24);
      // Top air-intake dark recessed louvre slot
      addM(new THREE.BoxGeometry(w - 0.08, 0.012, d * 0.42), ventMat, 0, h + 0.002, d * 0.48);
      // Lower air discharge dark cavity + motorized horizontal deflector vane
      addM(new THREE.BoxGeometry(w - 0.08, 0.044, 0.035), ventMat, 0, 0.046, d * 0.88);
      addM(new THREE.BoxGeometry(w - 0.09, 0.010, 0.046), bodyMat, 0, 0.036, d * 0.91, 0.34);
      // Subtle horizontal chrome/dark-accent reveal trim across front face
      addM(new THREE.BoxGeometry(w - 0.016, 0.007, 0.006), ventMat, 0, h * 0.24, d * 0.975);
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
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.005, 0.004), ledMat);
      dot.position.set(w * 0.40, h * 0.50, d * 0.978);
      local.add(dot);
      g.add(local);
      g.traverse(c => { if (c.isMesh) trackWall(c); });
      realView.add(g);
      return g;
    }

