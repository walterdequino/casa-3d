  // ---- textiles: curtains, rugs and rumpled bedding ---------------------------------------------------------------
  // Real weaves in Realista: a material marked here takes the photographic-scale set of 03-pbr.js (linen, carpet, fabric),
  // tinted with its own colour. Their UVs are metres: 22b-acabado.js lays them on every mesh that uses the material.
  const cloth = (set, ...mats) => { for (const m of mats) m.userData.pbr = set; };
  const wave = (k, s) => { const v = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };   // fixed 0..1 per fold: rnd() stays untouched for what is drawn later

  // curtain: one pleated cloth hanging in the plane x, from z0 to z1. `room` is the side it is seen from (+1 East, -1 West).
  // The folds are irregular, tight at the heading tape and open towards the floor; their valleys are baked darker.
  // gauze: a sheer. Seen through its folds the cloth is several layers thick, so it is denser there than on the flat.
  function curtain(parent, material, x, z0, z1, room = 1, { y0 = 0.012, y1 = H - 0.035, depth = 0.034, pitch = 0.076, gauze = false } = {}) {
    const folds = Math.max(2, Math.round((z1 - z0) / pitch)), per = CASA_QUALITY.tier === 'low' ? 6 : 10, nx = folds * per, ny = 7, len = z1 - z0;
    const pos = [], uv = [], col = [], idx = [], C = gauze ? 4 : 3;
    let u = 0, px = 0, pz = 0;
    const at = (i, v) => {                                 // v: 0 at the top, 1 at the floor
      const t = i / nx, f = t * folds, k = Math.floor(f), e = f - k, s = e * e * (3 - 2 * e);
      const amp = ((gauze ? 0.35 : 0.68) + (gauze ? 0.9 : 0.42) * (wave(k, z0) * (1 - s) + wave(k + 1, z0) * s)) * (0.62 + 0.46 * Math.min(1, v * 2.2));
      const ph = f * Math.PI * 2 + 1.1 * (wave(k, z0 + 9) * (1 - s) + wave(k + 1, z0 + 9) * s) + 0.35 * v * (wave(k, 3) - 0.5);
      const edge = Math.min(1, Math.min(t, 1 - t) * folds * 2.5);
      return { x: Math.sin(ph) * depth * amp + (gauze ? 0 : 0.006 * v * Math.sin(t * 5 + z0)), z: z0 + len * t - Math.sin(2 * ph) * len / folds * 0.17 * edge, fold: Math.sin(ph) * amp };
    };
    for (let i = 0; i <= nx; i++) {
      const m = at(i, 0.6), n = at(Math.min(nx, i + 1), 0.6), p = at(Math.max(0, i - 1), 0.6);
      if (i) u += Math.hypot(m.x - px, m.z - pz);
      px = m.x; pz = m.z;
      const slope = Math.abs(n.x - p.x) / (Math.hypot(n.x - p.x, n.z - p.z) || 1);
      for (let j = 0; j <= ny; j++) {
        const v = j / ny, q = at(i, v), shade = gauze ? 1 : 0.60 + 0.40 * Math.min(1, Math.max(0, 0.5 + 0.62 * q.fold * room));
        pos.push(x + q.x, y1 + (y0 - y1) * v, q.z);
        uv.push(u, (y1 - y0) * (1 - v));
        col.push(shade, shade, shade);
        if (gauze) col.push(0.74 + 0.26 * slope);
      }
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = i * (ny + 1) + j, b = a + ny + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geo = new THREE.BufferGeometry();
    for (const [name, a, n] of [['position', pos, 3], ['uv', uv, 2], ['color', col, C]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    material.side = THREE.DoubleSide;
    material.vertexColors = true;
    const m = new THREE.Mesh(geo, material);
    m.receiveShadow = true;
    m.castShadow = !gauze;
    if (gauze) { m.renderOrder = 3; material.forceSinglePass = true; }     // one sheer layer: no separate back-face pass
    parent.add(m);
    return m;
  }

  // rug: a pile with body and a rounded edge, [x, z, w, d]
  const rug = (parent, material, [x, z, w, d], h = 0.014) => soft(parent, material, [x, z, w, d, 0.001, h], 1, 0.006, 0);

  // rumple: wrinkles of `amp` metres on a softGeo() piece, along its own normals (which are tilted to match)
  function rumple(geo, amp, scale = 1, seed = 0) {
    const P = geo.attributes.position, N = geo.attributes.normal, p = new THREE.Vector3(), n = new THREE.Vector3(), g = new THREE.Vector3();
    const s = Math.sin, crease = v => { const c = 1 - Math.abs(v); return c * c; };
    const f = (x, y, z) => {
      x = x * scale + seed; z *= scale; y *= scale;
      const a = 1.4 * s(2.3 * z + 1.9 * y + seed) + 0.8 * s(5.1 * x - 3.3 * z);
      return 0.55 * crease(s(4.1 * x + 1.7 * z + a)) + 0.30 * crease(s(9.7 * z - 5.2 * x + 6 * y + 1.6 * a)) + 0.15 * crease(s(17 * x + 12 * z + 9 * y - 2 * a)) - 0.4;
    };
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      const e = 0.004, v = f(p.x, p.y, p.z);
      g.set(f(p.x + e, p.y, p.z) - v, f(p.x, p.y + e, p.z) - v, f(p.x, p.y, p.z + e) - v).multiplyScalar(amp / e);
      P.setXYZ(i, p.x + n.x * v * amp, p.y + n.y * v * amp, p.z + n.z * v * amp);
      n.sub(g.addScaledVector(n, -g.dot(n))).normalize();
      N.setXYZ(i, n.x, n.y, n.z);
    }
    return geo;
  }

  // An indoor plant that reads as branches with leaves, not as a ball: a bent stem per tip and a loose spray along its top half.
  // tips: [dx, height, dz] from the foot [x, y, z]; leaf: radius of the spray at the tip
  function branchedPlant(group, stem, [x, y, z], tips, { r = 0.008, leaf = 0.10, tile = 0, tint, size = 1.2, density = 0.7 } = {}) {
    const balls = [];
    tips.forEach(([dx, dy, dz], i) => {
      const bow = 0.35 + 0.3 * wave(i, dx), mid = [x + dx * bow * 0.6, y + dy * 0.55, z + dz * bow * 0.6];
      const path = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x + dx * 0.06, y, z + dz * 0.06), new THREE.Vector3(...mid), new THREE.Vector3(x + dx, y + dy, z + dz));
      addCast(new THREE.Mesh(new THREE.TubeGeometry(path, 10, r * (1 - 0.06 * i), 7), stem), group);
      for (const [t, k] of [[1, 0.85], [0.84, 1], [0.68, 0.9], [0.52, 0.62]]) {
        const p = path.getPoint(t), a = wave(i, t * 9) * 6.283, o = leaf * 0.5;
        balls.push([p.x + Math.cos(a) * o * (1.1 - t), p.y, p.z + Math.sin(a) * o * (1.1 - t), leaf * k]);
      }
    });
    foliage(group, balls, tile, tint, size, density);
  }
