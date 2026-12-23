  rng('barrio');
  // ---- realistic view: neighbouring houses traced on the aerial photo + warm night windows (zone: garden) ----
  if (A) {
    const sides = [0xe4e0d6, 0xd3c8b4, 0xb9b4aa, 0xc9b193, 0xdcd9d2].map(color => new THREE.MeshStandardMaterial({ color, map: stuccoTex, roughness: 0.95, envMapIntensity: 0.5 }));
    const top = new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.9, envMapIntensity: 0.4 });
    const plinth = new THREE.MeshStandardMaterial({ color: 0x8b857b, map: stuccoTex, roughness: 0.95, envMapIntensity: 0.4 }), tank = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.6, envMapIntensity: 0.6 }), sheetEdge = new THREE.MeshStandardMaterial({ color: 0x33373c, roughness: 0.6, envMapIntensity: 0.6 });
    // Openings: one drawing by day and the same one lit from inside. [width, height, sill] in metres and place on the sheet
    const KINDS = { doors: [2.4, 2.1, 0.02, 0, 0, 448, 392], window: [1.5, 1.2, 0.92, 452, 0, 280, 224], small: [0.6, 0.6, 1.5, 452, 230, 112, 112], door: [1.0, 2.1, 0.02, 740, 0, 188, 392], garage: [2.8, 2.15, 0.02, 0, 396, 640, 116] };
    const openings = lit => {
      const [c, g] = sheet(1024, 512);
      for (const [name, [w, , , x, y, pw, ph]] of Object.entries(KINDS)) {
        const f = Math.round(pw / w * (name === 'small' ? 0.05 : 0.06)), glass = (gx, gy, gw, gh) => {
          const q = g.createLinearGradient(gx, gy, gx + gw * 0.3, gy + gh);
          for (const [at, colour] of lit ? [[0, '#ffe9bd'], [0.55, '#f3c983'], [1, '#a87438']] : [[0, '#1a232b'], [0.5, '#2f3f4b'], [0.52, '#202b34'], [1, '#11181d']]) q.addColorStop(at, colour);
          g.fillStyle = q; g.fillRect(gx, gy, gw, gh);
          if (name === 'doors' || name === 'window') { g.fillStyle = lit ? 'rgba(255,238,205,.55)' : 'rgba(190,192,188,.22)'; for (let i = 0; i < 9; i++) g.fillRect(gx + (i % 2 ? gw * 0.98 - i * 4 : i * 4), gy, 3, gh); }        // curtains
        };
        g.fillStyle = lit ? '#0b0a09' : name === 'door' ? '#5b4030' : name === 'garage' ? '#7d7f80' : '#24272a'; g.fillRect(x, y, pw, ph);
        if (name === 'door') { g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 1; i < 6; i++) g.fillRect(x + i * pw / 6, y, 2, ph); glass(x + pw * 0.78, y + ph * 0.08, pw * 0.13, ph * 0.84); }
        else if (name === 'garage') { g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 1; i < 8; i++) g.fillRect(x, y + i * ph / 8, pw, 2); }
        else { const n = name === 'small' ? 1 : 2, gw = (pw - f * (n + 1)) / n; for (let i = 0; i < n; i++) glass(x + f + i * (gw + f), y + f, gw, ph - f * 2); }
        if (name === 'window') { g.fillStyle = lit ? '#6b5a42' : '#b9bab6'; g.fillRect(x + f, y + f, pw - f * 2, ph * 0.26); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 1; i < 7; i++) g.fillRect(x + f, y + f + i * ph * 0.037, pw - f * 2, 1.5); }      // roller shutter, a quarter down
        if (!lit) { const q = g.createLinearGradient(0, y, 0, y + ph * 0.16); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, y, pw, ph * 0.16); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, f * 0.6, ph); }      // shade of the recess
      }
      return c;
    };
    const dayTex = openings(false), day = [[], [], [], []], glow = [[], [], [], []];      // position, normal, uv, colour of every opening
    const V = new THREE.Vector3();
    const quad = (out, frame, lx, y, lz, nx, nz, kind, colour) => {
      const [w, h, , x, py, pw, ph] = KINDS[kind];
      for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
        V.set(lx + nz * i * w / 2, y + j * h, lz - nx * i * w / 2).applyMatrix4(frame); out[0].push(V.x, V.y, V.z);
        V.set(nx, 0, nz).transformDirection(frame); out[1].push(V.x, V.y, V.z);
        out[2].push((x + (i + 1) / 2 * pw) / 1024, 1 - (py + ph - j * ph) / 512); out[3].push(colour.r, colour.g, colour.b);
      }
    };
    const white = new THREE.Color(1, 1, 1), warm = [0xffd9a0, 0xffe8c4, 0xffc27a].map(c => new THREE.Color(c));
    for (const [cx, cz, w, d, turn, height, sheetRoof] of A.houses) {
      const side = pick(sides);
      const cos = Math.cos(turn), sin = Math.sin(turn), at = (lx, lz) => [cx + lx * cos - lz * sin, cz + lx * sin + lz * cos];
      const levels = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(p => groundAt(...at(...p)));
      const y0 = Math.min(...levels) - 0.5, floor = Math.max(...levels) + 0.12, y1 = Math.max(...levels) + height;
      const house = new THREE.Group();
      house.position.set(cx, 0, cz); house.rotation.y = -turn; house.updateMatrix();
      const block = (material, bw, bh, bd, x, y, z) => {                 // a box with its stucco to scale; y: its base
        const geo = new THREE.BoxGeometry(bw, bh, bd), uv = geo.attributes.uv, N = geo.attributes.normal;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (N.getX(i) ? bd : bw) / 2.4, uv.getY(i) * (N.getY(i) ? bd : bh) / 2.4);
        const m = new THREE.Mesh(geo, material); m.position.set(x, y + bh / 2, z); m.castShadow = m.receiveShadow = true;
        house.add(m);
        return m;
      };
      // Roof: the photo laid from above on a flat slab behind a parapet or, where it shows dark metal sheet, on two gentle slopes
      const over = sheetRoof ? 0.35 : 0, rise = sheetRoof ? Math.min(w, d) * 0.07 : 0, yr = y1 - (sheetRoof ? rise : 0.28), long = w >= d, hw = w / 2 + over, hd = d / 2 + over;
      const pts = long ? [[-hw, -hd, 0], [hw, -hd, 0], [hw, 0, rise], [-hw, 0, rise], [-hw, 0, rise], [hw, 0, rise], [hw, hd, 0], [-hw, hd, 0]] : [[-hw, hd, 0], [-hw, -hd, 0], [0, -hd, rise], [0, hd, rise], [0, hd, rise], [0, -hd, rise], [hw, -hd, 0], [hw, hd, 0]];
      const roof = new THREE.BufferGeometry(), rp = [], ru = [];
      for (const [lx, lz, up] of pts) { const [x, z] = at(lx, lz); rp.push(lx, yr + up + 0.02, lz); ru.push((A.a[0] * x - A.a[1] * z + A.b[0]) / A.size[0], 1 - (A.a[1] * x + A.a[0] * z + A.b[1]) / A.size[1]); }
      roof.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); roof.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); roof.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6]); roof.computeVertexNormals();
      const lid = new THREE.Mesh(roof, top); lid.castShadow = lid.receiveShadow = true; house.add(lid);
      const walls = block(side, w, yr - y0, d, 0, y0, 0);
      block(plinth, w + 0.06, floor - y0, d + 0.06, 0, y0, 0);
      if (sheetRoof) {
        for (const s of [-1, 1]) {
          const tri = new THREE.Shape([[-1, 0], [1, 0], [0, 1]].map(([x, y]) => new THREE.Vector2(x * (long ? d : w) / 2, y * rise))), gable = new THREE.Mesh(new THREE.ShapeGeometry(tri), side);
          gable.position.set(long ? s * w / 2 : 0, yr, long ? 0 : s * d / 2); gable.rotation.y = long ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI;
          house.add(gable);
          if (long) block(sheetEdge, hw * 2, 0.14, 0.06, 0, yr - 0.10, s * hd); else block(sheetEdge, 0.06, 0.14, hd * 2, s * hw, yr - 0.10, 0);       // gutters
        }
      } else for (const s of [-1, 1]) { block(side, w, y1 - yr, 0.18, 0, yr, s * (d / 2 - 0.09)); block(side, 0.18, y1 - yr, d - 0.36, s * (w / 2 - 0.09), yr, 0); }
      if (!sheetRoof && rnd() < 0.6) {                    // water tank on its stand
        const tx = (rnd() - 0.5) * w * 0.5, tz = (rnd() - 0.5) * d * 0.4, t = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.05, 18), tank);
        block(side, 1.3, 0.55, 1.3, tx, yr, tz); t.position.set(tx, yr + 1.08, tz); t.castShadow = true; house.add(t);
      } else block(side, 0.5, 1.0 + rise, 0.5, w * 0.22, yr, d * 0.12);            // chimney
      house.traverse(m => m.isMesh && noPick(m)); delete walls.userData.noPick;
      tagInfo(walls, { name: 'Vivienda Vecina (Volumen Entorno)', cat: 'Entorno · Barrio', w, h: height, d, y0, y1, notes: ['Huella trazada sobre mosaico satelital (altura y aberturas estimadas)'] });
      realView.add(house);

      const faces = [[w, d / 2, 0, 1], [w, d / 2, 0, -1], [d, w / 2, 1, 0], [d, w / 2, -1, 0]], front = Math.floor(rnd() * 2);
      let litCount = 0;
      faces.forEach(([span, depth, nx, nz], f) => {
        const count = Math.max(1, Math.floor((span - 1.0) / 3.4));
        for (let k = 0; k < count; k++) {
          const kind = f === front && k === 0 && count > 2 ? 'garage' : f === front && k === Math.min(1, count - 1) ? 'door' : pick(['doors', 'window', 'window', f === front ? 'doors' : 'small']);
          const along = (k - (count - 1) / 2) * (span - 0.6) / count, y = floor + KINDS[kind][2], out = depth + 0.035, lx = nz * along + nx * out, lz = -nx * along + nz * out;
          quad(day, house.matrix, lx, y, lz, nx, nz, kind, white);
          if (kind === 'window') block(plinth, nx ? 0.12 : 1.66, 0.05, nx ? 1.66 : 0.12, lx, y - 0.05, lz).userData.noPick = true;
          if (kind === 'garage' || !(rnd() < 0.6 || (litCount === 0 && k === count - 1))) continue;
          litCount++;
          quad(glow, house.matrix, lx + nx * 0.02, y, lz + nz * 0.02, nx, nz, kind, pick(warm));
          if (rnd() < 0.45) {
            const hs = new THREE.Sprite(ZONES.barrio.haloMat);
            hs.position.set(lx + nx * 0.25, y + 0.8, lz + nz * 0.25).applyMatrix4(house.matrix);
            hs.scale.set(3.2, 2.4, 1);
            ZONES.barrio.group.add(noPick(hs));
          }
        }
      });
      for (let p = 0; p < 2; p++) {
        const ang = p * Math.PI + (rnd() - 0.5) * 1.2;
        const [gx, gz] = at(Math.cos(ang) * (w / 2 + 2.2), Math.sin(ang) * (d / 2 + 2.2));
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ZONES.barrio.poolMat);
        pl.position.set(gx, groundAt(gx, gz) + 0.14, gz);
        pl.scale.setScalar(5.5 + rnd() * 2.5);
        ZONES.barrio.group.add(noPick(pl));
      }
    }
    for (const [out, material, parent] of [[day, new THREE.MeshStandardMaterial({ map: texture(dayTex), roughnessMap: texture(dayTex, false, false), roughness: 1.15, envMapIntensity: 1.1 }), realView], [glow, new THREE.MeshBasicMaterial({ map: texture(openings(true)), vertexColors: true }), ZONES.barrio.group]]) {
      const g = new THREE.BufferGeometry();
      ['position', 'normal', 'uv', 'color'].forEach((k, i) => g.setAttribute(k, new THREE.Float32BufferAttribute(out[i], k === 'uv' ? 2 : 3)));
      const m = new THREE.Mesh(g, material); m.receiveShadow = true;
      parent.add(noPick(m));
    }
    for (const [nxp, nzp] of [[42.5, -4.5], [32.0, -56.0]]) {
      addZoneLight('barrio', nxp, groundAt(nxp, nzp) + 3.5, nzp, 1.15, 24, false);
    }
  }

