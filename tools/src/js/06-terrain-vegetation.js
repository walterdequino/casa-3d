  rng('vegetacion');
  // ---- realistic view: ground --------------------------------------------------
  const TW = (G.nx - 1) * G.step, TD = (G.ny - 1) * G.step, lot = S.lot, LN = lot.length;
  function groundAt(x, z) {              // bilinear sample of the height grid
    const fx = Math.min(Math.max((x - G.x0) / G.step, 0), G.nx - 1.001), fz = Math.min(Math.max((z - G.y0) / G.step, 0), G.ny - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, h = (a, b) => G.h[b * G.nx + a];
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  }
  const inLot = (x, z) => {
    let c = false;
    for (let i = 0, j = LN - 1; i < LN; j = i++) {
      const [xi, zi] = lot[i], [xj, zj] = lot[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const STREET = S.sidewalk * 2 + S.roadway;
  const onStreet = (x, z, pad = 1) => S.streets.some(([ax, ay, , , nx, ny]) => { const o = (x - ax) * nx + (z - ay) * ny; return o > -pad && o < STREET + pad; });
  // Driveway. The owner confirmed the carport side is the front and the way in; no document draws the access,
  // so it is assumed: straight out of the "cochera doble" to the entrance street, as an even ramp from the
  // platea up to the kerb (the surveyed street is ~3 m above the floor there).
  const DRIVE = (() => {
    const low = D.roof.filter(r => r[5] < 3), [ax, az, bx, bz, nx, nz] = S.streets[1];
    const kerb = x => az + nz * S.sidewalk + (x - ax - nx * S.sidewalk) * (bz - az) / (bx - ax);     // z of the roadway edge at x
    return { x0: Math.min(...low.map(r => r[0])), x1: Math.max(...low.map(r => r[0] + r[2])), z0: Math.max(...low.map(r => r[1] + r[3])), kerb };
  })();
  const inDrive = (x, z, pad = 0) => x > DRIVE.x0 - pad && x < DRIVE.x1 + pad && z > DRIVE.z0 && z < DRIVE.kerb(x);
  {
    const natural = G.h.slice(), FEATHER = 2;             // banks blend back to the natural ground over 2 m each side
    const at = (x, z) => natural[Math.round((z - G.y0) / G.step) * G.nx + Math.round((x - G.x0) / G.step)];
    for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) {
      const x = G.x0 + i * G.step, z = G.y0 + j * G.step;
      if (!inDrive(x, z, FEATHER)) continue;
      const xc = Math.min(Math.max(x, DRIVE.x0), DRIVE.x1), t = (z - DRIVE.z0) / (DRIVE.kerb(x) - DRIVE.z0);
      const ramp = at(xc, DRIVE.z0) + (at(xc, DRIVE.kerb(xc)) - at(xc, DRIVE.z0)) * t;
      G.h[j * G.nx + i] += (ramp - G.h[j * G.nx + i]) * (1 - Math.abs(x - xc) / FEATHER);
    }
  }
  // Surroundings (optional, added by entorno.py): an aerial photo registered onto the sheet, photo pixel = a * (x + i z) + b,
  // plus neighbouring houses and trees traced on it. With it, nothing around the lot is made up.
  const A = S.around, photo = A && new Image(), photoTex = A && new THREE.Texture(photo);
  if (A) { photoTex.colorSpace = THREE.SRGBColorSpace; photoTex.anisotropy = renderer.capabilities.getMaxAnisotropy(); }
  {
    const PPM = Math.min(CASA_QUALITY.texSize, maxTex) / Math.max(TW, TD), [c, g] = sheet(TW * PPM, TD * PPM);
    const px = (x, y) => [(x - G.x0) * PPM, (y - G.y0) * PPM];
    const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...px(...p)) : g.moveTo(...px(...p))); g.closePath(); };
    const BASE = A ? '#8a7d67' : '#8b8d5a';   // untended hillside: dry grass, bare patches (browner to meet the photo's edge)
    g.fillStyle = BASE;
    g.fillRect(0, 0, c.width, c.height);
    mottle(g, 9000, ['#7c8750', '#9c9a68', '#a8a273', '#6e7c47', '#b3a97c', '#8a7f5c'], [PPM * 0.5, PPM * 3], [0.06, 0.2], true);
    const overlays = () => {             // everything painted over the plain ground / the aerial photo
    g.save();                            // the lot: lawn, greener and more even
    path(lot); g.clip();
    g.fillStyle = '#58863a';
    g.fillRect(0, 0, c.width, c.height);
    mottle(g, 2200, ['#4c7632', '#689a45', '#456e2e', '#74a04e', '#8a9f58', '#52803a'], [PPM * 0.6, PPM * 4], [0.14, 0.34], true);
    g.restore();
    if (!A) for (const [ax, ay, bx, by, nx, ny] of S.streets) {       // sidewalk / roadway / sidewalk, outwards from the lot line (the photo has the real streets)
      const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len, E = 400;
      const band = (o0, o1, colour) => {
        path([[ax - ux * E + nx * o0, ay - uy * E + ny * o0], [bx + ux * E + nx * o0, by + uy * E + ny * o0],
              [bx + ux * E + nx * o1, by + uy * E + ny * o1], [ax - ux * E + nx * o1, ay - uy * E + ny * o1]]);
        g.fillStyle = colour; g.fill();
      };
      const sw = S.sidewalk, rw = S.roadway;
      band(0, sw, '#b3afa3'); band(sw, sw + rw, '#4d5054'); band(sw + rw, STREET, '#b3afa3');
      band(sw - 0.09, sw + 0.09, '#d0cdc4'); band(sw + rw - 0.09, sw + rw + 0.09, '#d0cdc4');   // kerbs
    }
    path([[DRIVE.x0, DRIVE.z0], [DRIVE.x1, DRIVE.z0], [DRIVE.x1, DRIVE.kerb(DRIVE.x1)], [DRIVE.x0, DRIVE.kerb(DRIVE.x0)]]);
    g.save(); g.clip();                                   // driveway: concrete, across the sidewalk (dropped kerb)
    g.fillStyle = '#a7a296'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 1500; i++) {
      g.globalAlpha = 0.1 + rnd() * 0.15; g.fillStyle = pick(['#8f8a7d', '#bcb7aa', '#9d988b']);
      g.fillRect(...px(DRIVE.x0 + rnd() * (DRIVE.x1 - DRIVE.x0), DRIVE.z0 + rnd() * 20), PPM * 0.4, PPM * (0.3 + rnd()));
    }
    g.restore();
    g.shadowColor = 'rgba(20,28,12,.6)'; g.shadowBlur = 1.6 * PPM;            // soft contact shadow around the platea, deck and front planter
    for (const [x, y, w, d] of D.roof) g.fillRect(...px(x, y), w * PPM, d * PPM);
    if (D.fittings && D.fittings.deck) { const [x, y, w, d] = D.fittings.deck; g.fillRect(...px(x, y), w * PPM, d * PPM); }
    g.fillRect(...px(8.28, 29.00), 3.77 * PPM, 1.01 * PPM);
    g.shadowColor = 'transparent'; g.shadowBlur = 0;
    };
    overlays();
    const geo = new THREE.PlaneGeometry(TW, TD, G.nx - 1, G.ny - 1).rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, G.h[i]);    // same row-major order as the grid
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: texture(c), roughness: 1, envMapIntensity: 0.4 });
    terrainDetailUniform = { detailMap: { value: detailTex }, detailBoost: { value: 1.72 } };
    // Brightness only: multiplied in colour, the HD grass photo turned the dry hillside (and the aerial photo, with its
    // roofs and streets) lawn green, and the dry tufts then stood out on it as pale dashes.
    mat.onBeforeCompile = sh => {        // multiply a fine repeating grain (or real Poly Haven grass in HQ) over the painted ground
      sh.uniforms.detailMap = terrainDetailUniform.detailMap;
      sh.uniforms.detailBoost = terrainDetailUniform.detailBoost;
      sh.fragmentShader = 'uniform sampler2D detailMap;\nuniform float detailBoost;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        `#include <map_fragment>\n\tdiffuseColor.rgb *= dot( texture2D( detailMap, vMapUv * vec2( ${(TW / 2.6).toFixed(1)}, ${(TD / 2.6).toFixed(1)} ) ).rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) * detailBoost;`);
    };
    const terrain = new THREE.Mesh(geo, mat);
    terrain.position.set(G.x0 + TW / 2, 0, G.y0 + TD / 2);
    terrain.receiveShadow = true;
    realView.add(noPick(terrain));
    if (A) {                             // the aerial photo becomes the ground once it has decoded; the overlays go back on top
      photo.onload = () => {
        const [ar, ai] = A.a, [br, bi] = A.b, n = ar * ar + ai * ai, ir = ar / n, ii = -ai / n;       // 1 / a: photo pixel -> sheet metres
        g.save();
        g.setTransform(PPM * ir, PPM * ii, -PPM * ii, PPM * ir, PPM * (-ir * br + ii * bi - G.x0), PPM * (-ii * br - ir * bi - G.y0));
        g.drawImage(photo, 0, 0);
        for (const [x, y] of A.marks) g.drawImage(photo, x - 34, y - 12, 24, 24, x - 12, y - 12, 24, 24);   // hide the owner's red corner marks under the ground beside them
        g.strokeStyle = g.shadowColor = BASE; g.lineWidth = 8; g.shadowBlur = 3 * PPM;      // soften the photo's edge into the plain ground
        g.strokeRect(0, 0, ...A.size);
        g.restore();
        overlays();
        mat.map.needsUpdate = photoTex.needsUpdate = true;
        render();
      };
      photo.src = A.src;
    }
    // 3D cobblestone ("adoquines / adoquinado") driveway ramp following exact terrain grade + poured concrete side curbs
    {
      const nxD = 20, nzD = 42, dw = DRIVE.x1 - DRIVE.x0;
      const dGeo = new THREE.PlaneGeometry(1, 1, nxD, nzD), dPos = dGeo.attributes.position, dUv = dGeo.attributes.uv;
      for (let j = 0; j <= nzD; j++) for (let i = 0; i <= nxD; i++) {
        const idx = j * (nxD + 1) + i, u = i / nxD, v = j / nzD;
        const x = DRIVE.x0 + u * dw, zEnd = DRIVE.kerb(x), z = DRIVE.z0 + v * (zEnd - DRIVE.z0);
        dPos.setXYZ(idx, x, groundAt(x, z) + 0.032, z);
        dUv.setXY(idx, u * dw / 1.45, (z - DRIVE.z0) / 1.45);
      }
      dGeo.computeVertexNormals();
      const dMesh = new THREE.Mesh(dGeo, cobbleMat);
      dMesh.receiveShadow = true;
      const dLen = DRIVE.kerb((DRIVE.x0 + DRIVE.x1) / 2) - DRIVE.z0;
      const dy = groundAt((DRIVE.x0 + DRIVE.x1) / 2, DRIVE.kerb((DRIVE.x0 + DRIVE.x1) / 2)) - groundAt((DRIVE.x0 + DRIVE.x1) / 2, DRIVE.z0);
      tagInfo(dMesh, {
        name: 'Rampa Vehicular de Adoquines', cat: 'Exterior · Acceso', w: dw, h: Math.abs(dy), d: dLen, y0: Math.min(0, dy), y1: Math.max(0, dy),
        notes: [`Largo en planta: ${dLen.toFixed(2).replace('.', ',')} m · Desnivel: ${dy.toFixed(2).replace('.', ',')} m (pendiente ~${Math.round(Math.abs(dy) / dLen * 100)}%)`, 'Adoquinado intertrabado con cordones de hormigón y 8 balizas LED laterales']
      });
      realView.add(dMesh);
      // Concrete containment curbs ("cordones") along both sides of the cobblestone ramp
      for (const side of [0, 1]) {
        const cx = side === 0 ? DRIVE.x0 - 0.07 : DRIVE.x1 + 0.07, zEnd = DRIVE.kerb(side === 0 ? DRIVE.x0 : DRIVE.x1);
        const nSeg = 14;
        for (let k = 0; k < nSeg; k++) {
          const za = DRIVE.z0 + (zEnd - DRIVE.z0) * k / nSeg, zb = DRIVE.z0 + (zEnd - DRIVE.z0) * (k + 1) / nSeg;
          const ya = groundAt(cx, za), yb = groundAt(cx, zb), len = Math.hypot(zb - za, yb - ya);
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, len + 0.03), concMat);
          m.position.set(cx, (ya + yb) / 2 + 0.035, (za + zb) / 2);
          m.rotation.x = -Math.atan2(yb - ya, zb - za);
          m.castShadow = m.receiveShadow = true;
          realView.add(noPick(m));
        }
      }
    }
    // beyond the surveyed area: plain land fading into the haze
    const far = new THREE.Mesh(new THREE.CircleGeometry(2200, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8b8d5a, roughness: 1 }));
    far.position.set(G.x0 + TW / 2, Math.min(...G.h) - 1.5, G.y0 + TD / 2);
    realView.add(noPick(far));
  }

  // ---- realistic view: fences, trees, rocks, poles -----------------------------
  const O = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3();
  // instanced(parent, geometry, material, items, place(object3D, item) -> colour)
  function instanced(parent, geometry, material, items, place) {
    const m = new THREE.InstancedMesh(geometry, material, items.length);
    items.forEach((it, i) => {
      O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1);
      const colour = place(O, it);
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
      m.setColorAt(i, new THREE.Color(colour));
    });
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    parent.add(m);
    return m;
  }
  // a lumpy sphere with smooth normals, darker underneath (cheap self-shadowing)
  function lump(detail, amount) {
    const geo = new THREE.IcosahedronGeometry(1, detail), p = geo.attributes.position, shade = [], normal = [];
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i);
      normal.push(V.x, V.y, V.z);
      const k = 1 + amount * (Math.sin(V.x * 5.1 + 1.3) * Math.sin(V.y * 4.3 + 0.7) * Math.sin(V.z * 4.7) + 0.45 * Math.sin(V.x * 11 + V.z * 9) * Math.sin(V.y * 8));
      const s = 0.38 + 0.62 * (V.y * 0.5 + 0.5);
      shade.push(s, s, s);
      p.setXYZ(i, V.x * k, V.y * k, V.z * k);
    }
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
    geo.attributes.uv.array.forEach((v, i, a) => a[i] = v * 7);
    return geo;
  }
  {
    // Boundaries. Fronts: "verja 0.70 m, bloque". Sides ("eje medianero: tejido romboidal h 2.00 m con
    // vegetación" on the sheet) are left open: the owner asked for no side fence in the model.
    const wall = [];
    for (const [a, b] of [[lot[0], lot[1]], [lot[LN - 1], lot[LN - 2]]]) {
      const k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));               // ~1 m panels follow the slope
      for (let i = 0; i < k; i++) wall.push({ p: [a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k], q: [a[0] + (b[0] - a[0]) * (i + 1) / k, a[1] + (b[1] - a[1]) * (i + 1) / k] });
    }
    instanced(realView, unitBox, plainMat, wall.filter(f => !inDrive((f.p[0] + f.q[0]) / 2, (f.p[1] + f.q[1]) / 2, 0.3)), (o, f) => {     // open at the driveway
      const base = Math.min(groundAt(...f.p), groundAt(...f.q)) - 0.1, top = Math.max(groundAt(...f.p), groundAt(...f.q)) + 0.7;
      o.position.set((f.p[0] + f.q[0]) / 2, (base + top) / 2, (f.p[1] + f.q[1]) / 2);
      o.rotation.y = -Math.atan2(f.q[1] - f.p[1], f.q[0] - f.p[0]);
      o.scale.set(Math.hypot(f.q[0] - f.p[0], f.q[1] - f.p[1]) + 0.04, top - base, 0.15);
      return 0xa8a193;
    });

    // Trees: 0 "árbol" and 1 "espinillo" where the surveyor marked them, 2 arce = the street trees the sheet
    // asks for, 3 shrub. Wild shrubs outside the lot are scattered at random (not surveyed).
    const KIND = [{ trunk: 2.8, girth: 0.16, r: [1.55, 1.25, 1.55], blobs: 7, spread: 1.25, leaf: ['#2f6a1e', '#285c1a', '#387524', '#235217'] },
                  { trunk: 1.3, girth: 0.10, r: [1.2, 0.55, 1.2], blobs: 7, spread: 1.25, leaf: ['#4a6a1f', '#415f1b', '#557524', '#3a5518'] },
                  { trunk: 2.3, girth: 0.09, r: [0.95, 1.15, 0.95], blobs: 5, spread: 0.5, leaf: ['#3f8a26', '#4a962c', '#377c21'] },
                  { trunk: 0.12, girth: 0.04, r: [0.6, 0.42, 0.6], blobs: 2, spread: 0.4, leaf: ['#4f6a26', '#5c7030', '#42581f', '#6a7438'] }];
    const crowns = [], limbs = [], sprays = [];
    function plant(x, z, kind, s) {
      const y = groundAt(x, z) - 0.05, k = KIND[kind], th = k.trunk * s, tint = pick(k.leaf);
      limbs.push({ a: [x, y, z], b: [x, y + th, z], r: k.girth * s, colour: '#93795c' });
      for (let i = 0; i < k.blobs; i++) {
        const ang = rnd() * 6.283, off = i ? k.spread * s * (0.55 + rnd() * 0.55) : 0, r = (i ? 0.6 + rnd() * 0.3 : 1) * s;
        const c = [x + Math.cos(ang) * off, y + th + k.r[1] * s * (i ? 0.25 + rnd() * 0.6 : 0.7), z + Math.sin(ang) * off];
        crowns.push({ c, r: [k.r[0] * r, k.r[1] * r, k.r[2] * r], tint, turn: [rnd() * 6.283, rnd() * 6.283] });
        for (let j = kind < 3 ? 24 : 8; j--;) {            // leaf sprays standing off the blob: a ragged outline, darker underneath
          const dy = Math.min(1, rnd() * 1.5 - 0.5), a = rnd() * 6.283, hr = Math.sqrt(1 - dy * dy), dir = [Math.cos(a) * hr, dy, Math.sin(a) * hr], out = 0.85 + rnd() * 0.25;
          sprays.push({ p: c.map((v, n) => v + dir[n] * k.r[n] * r * out), dir, roll: rnd() * 6.283, size: (k.r[0] + k.r[1]) / 2 * r * (0.95 + rnd() * 0.5),
                        colour: new THREE.Color(tint).multiplyScalar((0.6 + 0.2 * (dy + 1)) * (0.85 + rnd() * 0.3)) });
        }
        if (i && i < 4 && kind < 3) limbs.push({ a: [x, y + th * 0.75, z], b: c, r: k.girth * s * 0.42, colour: '#93795c' });
      }
    }
    // 2.4 m = crown radius of a size-1 tree. Espinillos have no surveyed size: on the aerial photo they are ~1.5 m bushes.
    for (const [x, z, kind, radius] of S.trees) if (!inDrive(x, z, 0.5)) plant(x, z, kind, radius ? radius / 2.4 : kind === 1 ? 0.35 + rnd() * 0.2 : 0.8 + rnd() * 0.45);
    for (const [x, z, radius] of A ? A.trees : []) plant(x, z, 0, radius / 2.4);          // neighbours' trees, traced on the photo
    for (let i = 0; i < (A ? 0 : 330); i++) {            // filler shrubs only when there is no photo of the surroundings
      const x = G.x0 + 2 + rnd() * (TW - 4), z = G.y0 + 2 + rnd() * (TD - 4);
      if (!inLot(x, z) && !onStreet(x, z)) plant(x, z, rnd() < 0.1 ? 1 : 3, 0.6 + rnd() * 0.8);
    }
    for (const [x, z] of S.poles) {      // "P luz" survey points: street-light poles
      const y = groundAt(x, z);
      limbs.push({ a: [x, y - 0.2, z], b: [x, y + 7.5, z], r: 0.11, colour: '#a3a29b' });
      limbs.push({ a: [x, y + 7.3, z], b: [x + (x < (X0 + X1) / 2 ? 1.2 : -1.2), y + 7.6, z + 0.9], r: 0.05, colour: '#a3a29b' });
    }
    instanced(realView, new THREE.CylinderGeometry(0.7, 1, 1, 7).translate(0, 0.5, 0), barkMat, limbs, (o, l) => {
      V.set(l.b[0] - l.a[0], l.b[1] - l.a[1], l.b[2] - l.a[2]);
      const len = V.length();
      o.position.set(...l.a);
      o.quaternion.setFromUnitVectors(UP, V.normalize());
      o.scale.set(l.r, len, l.r);
      return l.colour;
    });
    instanced(realView, lump(2, 0.2), leafMat, crowns, (o, t) => {
      o.position.set(...t.c);
      o.rotation.set(0, t.turn[0], 0);
      o.scale.set(...t.r).multiplyScalar(0.85);          // dark core; the sprays around it make the outline
      return new THREE.Color(t.tint).multiplyScalar(0.8);
    });
    instanced(realView, card([0, 0, 1], -0.5), sprayMat, sprays, (o, s) => {
      o.position.set(...s.p);
      o.quaternion.setFromUnitVectors(FWD, V.set(...s.dir));
      o.rotateZ(s.roll);
      o.scale.setScalar(s.size);
      return s.colour;
    }).customDepthMaterial = sprayDepth;
    // Terrain rocks ("piedra" survey points) omitted per owner: lot has no boulders on site.

    // Grass tufts (decoration, not surveyed): exclude house, deck, front planter, west/east/north stone terraces & walkway.
    const footprints = D.roof.concat(D.fittings && D.fittings.deck ? [D.fittings.deck] : [],
      [[8.28, 29.00, 3.77, 1.01], [6.4, 8.5, 5.9, 9.2], [16.2, 4.2, 5.2, 22.0], [12.1, 4.2, 7.8, 2.0]]);
    const built = (x, z) => footprints.some(([rx, rz, rw, rd]) => x > rx - 0.2 && x < rx + rw + 0.2 && z > rz - 0.2 && z < rz + rd + 0.2);
    // instance tints are linear values (unlike the sRGB ground texture), hence much darker hex than the ground paint
    const LAWN = ['#2a6412', '#347a1a', '#22540e', '#3c8220'], DRY = ['#8f8440', '#a39648', '#6f7436', '#5c6a2c', '#b3a556'];
    const lx = lot.map(p => p[0]), lz = lot.map(p => p[1]), lx0 = Math.min(...lx), lz0 = Math.min(...lz), lw = Math.max(...lx) - lx0, ld = Math.max(...lz) - lz0;
    const tufts = [];
    for (let i = 0; i < (A ? 34000 : 64000); i++) {      // with the photo: lawn only, no clumps over the neighbours
      const lawn = i < 34000, x = lawn ? lx0 + rnd() * lw : G.x0 + rnd() * TW, z = lawn ? lz0 + rnd() * ld : G.y0 + rnd() * TD;
      if (inLot(x, z) !== lawn || built(x, z) || onStreet(x, z, 0.2) || inDrive(x, z, 0.2)) continue;
      tufts.push(lawn ? [x, z, 0.45 + rnd() * 0.35, 0.1 + rnd() * 0.1, pick(LAWN)] : [x, z, 0.5 + rnd() * 0.6, 0.3 + rnd() * 0.45, pick(DRY)]);
    }
    // The tufts are tinted to melt into the ground they stand on, so they take the ground's average gain (the mean of
    // its detail map, read from the coarsest mip, times the boost): the HD ground is darker, and they stood out pale.
    grassMat.onBeforeCompile = sh => {
      sh.uniforms.detailMap = terrainDetailUniform.detailMap;
      sh.uniforms.detailBoost = terrainDetailUniform.detailBoost;
      sh.fragmentShader = 'uniform sampler2D detailMap;\nuniform float detailBoost;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n\tdiffuseColor.rgb *= dot( texture2D( detailMap, vec2( 0.5 ), 16.0 ).rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) * detailBoost;');
    };
    const tuftsMesh = instanced(realView, card([0, 1, 0], 0), grassMat, tufts, (o, [x, z, w, h, colour]) => {
      o.position.set(x, groundAt(x, z) - 0.02, z);
      o.rotation.y = rnd() * 6.283;
      o.scale.set(w, h, 1);
      return colour;
    });
    tuftsMesh.castShadow = false;
    tuftsMesh.count = Math.round(tufts.length * CASA_QUALITY.grassDensity);   // random positions, so a prefix thins evenly (lawn first without the photo)
    noPick(tuftsMesh);
  }

