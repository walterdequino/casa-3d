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
  const STREET = S.sidewalk * 2 + S.roadway, A = S.around;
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
  // Streets: concrete pavers between poured gutters and kerbs (06b builds them). The real ones follow the aerial photo (site.around.roads,
  // [width kerb to kerb, axis points]); without it they are the two straight streets of the plan. Each axis is resampled
  // every ROAD_STEP metres with its height smoothed along the way, and the ground is graded to it.
  const ROAD_STEP = 1, GUTTER = 0.5, KERB_W = 0.15, KERB_H = 0.15, WALK = A ? 0 : S.sidewalk;
  const roadFall = (o, half) => o < half - GUTTER ? -0.055 * (o / (half - GUTTER)) ** 2 : -0.055 - 0.05 * Math.min(1, (o - half + GUTTER) / GUTTER);      // crown, then the gutter; o: distance from the axis
  const ROADS = (A ? A.roads || [] : S.streets.map(([ax, az, bx, bz, nx, nz]) => {
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, o = S.sidewalk + S.roadway / 2, at = t => [ax + ux * t + nx * o, az + uz * t + nz * o];
    return [S.roadway, [at(-260), at(-120), at(0), at(l), at(l + 120), at(l + 260)]];
  })).map(([w, pts]) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(curve.getLength() / ROAD_STEP);
    curve.arcLengthDivisions = n * 4; curve.updateArcLengths();
    const raw = curve.getSpacedPoints(n), h = raw.map(v => groundAt(v.x, v.z)), R = 7;
    const at = raw.map((v, i) => {
      const a = raw[Math.max(0, i - 1)], b = raw[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z);
      let y = 0, k = 0;
      for (let j = Math.max(0, i - R); j <= Math.min(n, i + R); j++) { const q = R + 1 - Math.abs(j - i); y += h[j] * q; k += q; }
      return { x: v.x, z: v.z, y: y / k, nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l };      // n: to the right of the way it runs
    });
    return { half: w / 2, at };
  });
  // Closest street within reach metres of its axis: { road, i, o: signed distance from the axis, y: the axis' height }, or null
  function roadNear(x, z, reach = 12, skip = null) {
    let best = null, bd = reach * reach;
    for (const road of ROADS) if (road !== skip) for (let i = 0; i < road.at.length; i++) {
      const p = road.at[i], dx = x - p.x, dz = z - p.z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = { road, i, o: dx * p.nx + dz * p.nz, y: p.y }; }
    }
    return best;
  }
  const inFrame = (x, z, pad = 0) => x > G.x0 - pad && x < G.x0 + TW + pad && z > G.y0 - pad && z < G.y0 + TD + pad;
  const sunk = new Uint8Array(G.h.length);                // terrain vertices that go under a street
  {
    // The surveyed level at the driveway is where the ramp meets the gutter: the entrance street moves up or down as a whole to it
    const x = (DRIVE.x0 + DRIVE.x1) / 2, st = roadNear(x, DRIVE.kerb(x));
    if (st) { const d = groundAt(x, DRIVE.kerb(x)) - st.y - roadFall(st.road.half, st.road.half); for (const p of st.road.at) p.y += d; }
    const reach = Math.max(0, ...ROADS.map(r => r.half)) + 4, near = new Map();
    for (const road of ROADS) for (const p of road.at) if (inFrame(p.x, p.z, reach)) {
      for (let j = Math.max(0, Math.ceil(p.z - reach - G.y0)); j <= Math.min(G.ny - 1, p.z + reach - G.y0); j++) for (let i = Math.max(0, Math.ceil(p.x - reach - G.x0)); i <= Math.min(G.nx - 1, p.x + reach - G.x0); i++) {
        const dx = G.x0 + i - p.x, dz = G.y0 + j - p.z, d = dx * dx + dz * dz, k = j * G.nx + i, q = near.get(k);
        if (!q || d < q.d) near.set(k, { d, o: Math.abs(dx * p.nx + dz * p.nz), y: p.y, half: road.half });
      }
    }
    for (const [k, { d, o, y, half }] of near) {
      if (d > (o + 1) ** 2) continue;                       // past the end of the street
      const t = Math.min(1, Math.max(0, (o - half - 0.3) / 1.6)), top = o < half ? y + roadFall(o, half) : y + roadFall(half, half) + KERB_H;
      G.h[k] = top + (G.h[k] - top) * t * t * (3 - 2 * t);
      if (o < half + WALK + 1.1) sunk[k] = 1;
    }
  }
  {
    const natural = G.h.slice(), FEATHER = 2;             // banks blend back to the natural ground over 2 m each side
    const at = (x, z) => natural[Math.round((z - G.y0) / G.step) * G.nx + Math.round((x - G.x0) / G.step)];
    for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) {
      const x = G.x0 + i * G.step, z = G.y0 + j * G.step;
      if (!inDrive(x, z, FEATHER)) continue;
      const xc = Math.min(Math.max(x, DRIVE.x0), DRIVE.x1), t = (z - DRIVE.z0) / (DRIVE.kerb(x) - DRIVE.z0);
      const st = roadNear(xc, DRIVE.kerb(xc)), end = st ? st.y + roadFall(st.road.half, st.road.half) : at(xc, DRIVE.kerb(xc));      // down to the gutter
      const ramp = at(xc, DRIVE.z0) + (end - at(xc, DRIVE.z0)) * t;
      G.h[j * G.nx + i] += (ramp - G.h[j * G.nx + i]) * (1 - Math.abs(x - xc) / FEATHER);
    }
  }
  let terrainMat = null, landAt = null;
  // Surroundings (optional, added by entorno.py): an aerial photo registered onto the sheet, photo pixel = a * (x + i z) + b,
  // plus neighbouring houses and trees traced on it. With it, nothing around the lot is made up.
  const photo = A && new Image(), photoTex = A && new THREE.Texture(photo);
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
    if (A) {                             // the verges of the streets: they also hide the old pavement and kerbs of the photo
      const keep = seed;
      rng('banquinas');
      g.save();
      g.lineCap = g.lineJoin = 'round'; g.shadowBlur = 1.4 * PPM;
      for (const { half, at } of ROADS) {
        g.beginPath(); at.forEach((p, i) => i ? g.lineTo(...px(p.x, p.z)) : g.moveTo(...px(p.x, p.z)));
        g.lineWidth = (half * 2 + 5.5) * PPM; g.strokeStyle = g.shadowColor = '#81785a'; g.stroke();
      }
      g.shadowBlur = 0;
      for (const { half, at } of ROADS) for (const p of at) for (const side of [-1, 1]) for (let k = 0; k < 7; k++) {
        const o = side * (half + 0.2 + rnd() * 3.2), r = (0.15 + rnd() * 0.6) * PPM;
        g.globalAlpha = 0.10 + rnd() * 0.22; g.fillStyle = pick(['#6d7a3f', '#7f8a4c', '#9a8f69', '#665f45', '#a59b78', '#5f7038']);
        g.beginPath(); g.ellipse(...px(p.x + p.nx * o + rnd() - 0.5, p.z + p.nz * o + rnd() - 0.5), r, r * (0.4 + rnd() * 0.6), rnd() * 3, 0, 6.283); g.fill();
      }
      g.restore();
      seed = keep;
    }
    g.save();                            // the lot: lawn, greener and more even
    path(lot); g.clip();
    g.fillStyle = '#58863a';
    g.fillRect(0, 0, c.width, c.height);
    mottle(g, 2200, ['#4c7632', '#689a45', '#456e2e', '#74a04e', '#8a9f58', '#52803a'], [PPM * 0.6, PPM * 4], [0.14, 0.34], true);
    g.restore();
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
    for (let i = 0; i < pos.count; i++) if (sunk[i]) pos.setY(i, G.h[i] - 0.4);      // out of the way of the streets, which bring their own verges
    const mat = terrainMat = new THREE.MeshStandardMaterial({ map: texture(c), roughness: 1, envMapIntensity: 0.4 });
    terrainDetailUniform = { detailMap: { value: detailTex }, detailBoost: { value: 1.72 }, tLawn: { value: detailTex }, tDry: { value: detailTex }, uNature: { value: 0 } };
    // The painted ground (or the aerial photo) gives the colour; two photographed soils, each divided by its own mean, give
    // the grain and hue variation at two scales so no tile shows. Until they load, the procedural grain does it.
    mat.onBeforeCompile = sh => {
      bollardLit(sh);
      Object.assign(sh.uniforms, terrainDetailUniform);
      sh.fragmentShader = 'uniform sampler2D detailMap, tLawn, tDry;\nuniform float detailBoost, uNature;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        `#include <map_fragment>
        vec2 gp = vMapUv * vec2( ${TW.toFixed(1)}, ${TD.toFixed(1)} );
        if ( uNature > 0.5 ) {
          float lawn = smoothstep( 0.0, 0.05, diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) * 1.08 );
          mat2 turn = mat2( 0.8, 0.6, -0.6, 0.8 );
          vec3 a = texture2D( tLawn, gp / 2.3 ).rgb * 0.62 + texture2D( tLawn, turn * gp / 9.7 ).rgb * 0.38;
          vec3 b = texture2D( tDry, turn * gp / 3.1 ).rgb * 0.6 + texture2D( tDry, gp / 13.0 ).rgb * 0.4;
          a = mix( vec3( dot( a, vec3( 0.26, 0.68, 0.06 ) ) / 0.2505 ), a / vec3( 0.3212, 0.2362, 0.1064 ), 0.55 );
          b = mix( vec3( dot( b, vec3( 0.26, 0.68, 0.06 ) ) / 0.1301 ), b / vec3( 0.1711, 0.1234, 0.0291 ), 0.30 );
          diffuseColor.rgb *= pow( mix( b, a, lawn ), vec3( 1.25 ) ) * mix( vec3( 0.82 ), vec3( 0.60, 0.37, 0.66 ), lawn );
          diffuseColor.rgb *= mix( vec3( 0.98, 0.98, 0.80 ), vec3( 1.0 ), lawn );
        } else diffuseColor.rgb *= dot( texture2D( detailMap, gp / 2.6 ).rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) * detailBoost;`);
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
        notes: [`Largo en planta: ${dLen.toFixed(2).replace('.', ',')} m · Desnivel: ${dy.toFixed(2).replace('.', ',')} m (pendiente ~${Math.round(Math.abs(dy) / dLen * 100)}%)`, 'Adoquinado intertrabado con cordones de hormigón y 8 balizas LED laterales', 'Calle: adoquín de hormigón intertrabado de 10 × 20 cm con cordón cuneta (dibujo, tono y anchos supuestos)']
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
    // Beyond the surveyed area the ground goes on from the terrain's own edge: gentle land that rises into wooded hills
    // about 1 km away, softened by the haze (invented relief: it only gives the house a believable horizon).
    {
      const cx = G.x0 + TW / 2, cz = G.y0 + TD / 2, NA = 220, NR = 46, pos = [], col = [], uv = [], idx = [];
      const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
      const noise = (x, y) => {
        const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
        return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
      };
      const fbm = (x, y) => noise(x, y) * 0.52 + noise(x * 2.1 + 7, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 3) * 0.14 + noise(x * 9.1, y * 9.1) * 0.07;
      const ease = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
      landAt = (x, z, d = Math.hypot(Math.max(G.x0 - x, 0, x - G.x0 - TW), Math.max(G.y0 - z, 0, z - G.y0 - TD))) => {                    // d: distance beyond the terrain's edge
        const ridge = 1 - Math.abs(fbm(x / 620 + 3.1, z / 620 + 8.7) * 2 - 1);
        return groundAt(x, z) + ease(0, 160, d) * (fbm(x / 130, z / 130) - 0.5) * 13 + ease(140, 1050, d) * (26 + 165 * ridge * ridge * fbm(x / 340 + 20, z / 340)) - ease(0, 60, d) * 1.2;
      };
      const wood = new THREE.Color(0x2f3d22), scrub = new THREE.Color(0x4d552f), dry = new THREE.Color(0x716d43), c = new THREE.Color();
      const trees = [];
      for (let k = 0; k <= NR; k++) for (let i = 0; i <= NA; i++) {
        const a = i / NA * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), edge = Math.min(TW / 2 / Math.max(1e-6, Math.abs(dx)), TD / 2 / Math.max(1e-6, Math.abs(dz)));
        const d = k ? 3 * Math.pow(620, (k - 1) / (NR - 1)) : -0.4, x = cx + dx * (edge + d), z = cz + dz * (edge + d), y = landAt(x, z, Math.max(0, d)) - (k ? 0 : 0.03);
        const w = fbm(x / 95 + 40, z / 95), v = 0.82 + 0.36 * noise(x / 17, z / 17);
        c.copy(dry).lerp(scrub, ease(0.36, 0.5, w)).lerp(wood, ease(0.47, 0.6, w) * ease(20, 140, d)).multiplyScalar(v);
        pos.push(x, y, z); col.push(c.r, c.g, c.b); uv.push(x / 14, z / 14);
        if (k < NR && i < NA) { const p = k * (NA + 1) + i, q = p + NA + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.4 });
      landMat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, terrainDetailUniform);
        sh.vertexShader = 'varying vec2 vLand;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvLand = uv;');
        sh.fragmentShader = 'uniform sampler2D tDry;\nuniform float uNature;\nvarying vec2 vLand;\n' + sh.fragmentShader.replace('#include <color_fragment>',
          `#include <color_fragment>
          if ( uNature > 0.5 ) diffuseColor.rgb *= mix( 1.0, dot( texture2D( tDry, vLand * 2.0 ).rgb * 0.4 + texture2D( tDry, vLand * 0.23 ).rgb * 0.6, vec3( 0.26, 0.68, 0.06 ) ) / 0.1301, 0.75 );
${CASA_QUALITY.tier === 'low' ? '' : `// low scrub dotting the slopes: a bush and its shade in most cells of two grids, until they are too small to tell
          for ( int i = 0; i < 2; i++ ) {
            vec2 p = vLand * ( i == 0 ? 1.9 : 0.93 ) + float( i ) * 7.3, cell = floor( p );
            vec3 h = fract( sin( vec3( dot( cell, vec2( 127.1, 311.7 ) ), dot( cell, vec2( 269.5, 183.3 ) ), dot( cell, vec2( 419.2, 371.9 ) ) ) ) * 43758.5453 );
            vec2 q = p - cell - 0.3 - 0.4 * h.xy;
            float blur = clamp( fwidth( p.x ) + fwidth( p.y ), 0.03, 1.0 ), r = 0.10 + 0.17 * h.z, on = step( 0.38, fract( h.x * 7.7 + h.y * 3.1 ) ), a = r * r * 3.1;
            float bush = on * mix( smoothstep( r + blur * 0.5, r - blur * 0.5, length( q ) * ( 1.0 + 0.28 * sin( atan( q.y, q.x ) * 3.0 + h.z * 40.0 ) ) ), a, smoothstep( 0.35, 1.0, blur ) ), shade = on * mix( smoothstep( r + 0.06, r - 0.06, length( q - vec2( 0.09, 0.07 ) ) ), a, smoothstep( 0.35, 1.0, blur ) );
            diffuseColor.rgb = mix( diffuseColor.rgb * ( 1.0 - 0.45 * shade ), vec3( 0.040, 0.060, 0.018 ) * ( 0.7 + 0.8 * h.z ), bush * 0.85 );
          }`}`);
      };
      const land = new THREE.Mesh(geo, landMat);
      land.receiveShadow = false;
      land.frustumCulled = false;
      realView.add(noPick(land));
      for (let n = 0; n < 5200 * CASA_QUALITY.grassDensity; n++) {        // woods and lone trees out there: six leafy cards each
        const a = rnd() * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), edge = Math.min(TW / 2 / Math.max(1e-6, Math.abs(dx)), TD / 2 / Math.max(1e-6, Math.abs(dz)));
        const d = 8 + 560 * Math.pow(rnd(), 1.4), x = cx + dx * (edge + d), z = cz + dz * (edge + d), w = fbm(x / 95 + 40, z / 95);
        if (rnd() > ease(0.38, 0.56, w) * 0.95 + 0.05) continue;
        const r = 3 + rnd() * 4.2;
        if (!roadNear(x, z, 9)) trees.push([x, landAt(x, z, d), z, r]);
      }
      for (let n = 0; n < 160; n++) {                    // lit windows out there, seen at night (24b)
        const a = rnd() * Math.PI * 2, d = 110 + 620 * rnd(), x = cx + Math.cos(a) * (TW / 2 + d), z = cz + Math.sin(a) * (TD / 2 + d);
        townLights.push(x, landAt(x, z, d) + 2.5, z);
      }
      for (const [x, y, z, r] of trees) for (let j = 0, k = 0.8 + rnd() * 0.3; j < 6; j++) {
        const a = j * 2.4, h = j / 5, g = (0.42 + 0.42 * h) * k, q = r * 0.42 * (1 - h * 0.7);
        leafCards.push({ p: [x + Math.cos(a) * q, y + r * (0.35 + 0.6 * h), z + Math.sin(a) * q], n: [cx - x, r * 6, cz - z], face: [cx - x, 0, cz - z], size: r * 0.85, tile: r > 5 ? 1 : 2, roll: rnd() * 6.283, c: [0.76 * g, 1.02 * g, 0.72 * g] });
      }
    }
  }

  // ---- realistic view: fences, trees, rocks, poles -----------------------------
  const O = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3();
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
    const lowWall = new THREE.MeshStandardMaterial({ map: stuccoTex, normalMap: stuccoNorm, roughness: 0.95, envMapIntensity: 0.5 });
    const run = wall.filter(f => !inDrive((f.p[0] + f.q[0]) / 2, (f.p[1] + f.q[1]) / 2, 0.3));      // open at the driveway
    for (const cope of [false, true]) instanced(realView, unitBox, lowWall, run, (o, f) => {     // rendered block and its concrete coping
      const base = Math.min(groundAt(...f.p), groundAt(...f.q)) - 0.1, top = Math.max(groundAt(...f.p), groundAt(...f.q)) + 0.7;
      o.position.set((f.p[0] + f.q[0]) / 2, cope ? top + 0.02 : (base + top) / 2, (f.p[1] + f.q[1]) / 2);
      o.rotation.y = -Math.atan2(f.q[1] - f.p[1], f.q[0] - f.p[0]);
      o.scale.set(Math.hypot(f.q[0] - f.p[0], f.q[1] - f.p[1]) + 0.04, cope ? 0.05 : top - base, cope ? 0.21 : 0.15);
      return cope ? 0x8f8b83 : 0xa8a193;
    });

    // Trees: 0 "árbol" and 1 "espinillo" where the surveyor marked them, 2 arce = the street trees the sheet
    // asks for, 3 shrub. Wild shrubs outside the lot are scattered at random (not surveyed). Each is a trunk that forks
    // into branches, with sprays of photographed leaves (24b-foliage.js) around the branch tips: r crown radii, tile of
    // the leaf atlas, tips x cards per tip, tint over the photo.
    const KIND = [{ trunk: 2.1, girth: 0.15, r: [2.3, 1.75, 2.3], tile: 0, tips: 22, cards: 20, size: 0.62, tint: [0.66, 0.91, 0.68] },
                  { trunk: 1.0, girth: 0.09, r: [2.1, 0.95, 2.1], tile: 2, tips: 15, cards: 15, size: 0.62, tint: [0.62, 0.77, 0.58] },
                  { trunk: 1.9, girth: 0.08, r: [1.35, 1.65, 1.35], tile: 1, tips: 18, cards: 18, size: 0.52, tint: [0.62, 0.89, 0.66] },
                  { trunk: 0.10, girth: 0.03, r: [0.62, 0.46, 0.62], tile: 3, tips: 4, cards: 7, size: 0.52, tint: [0.64, 0.75, 0.60] }];
    const limbs = [], posts = [], SPLIT = { high: 3, medium: 2, low: 1 }[CASA_QUALITY.tier];
    function plant(x, z, kind, s) {
      const y = groundAt(x, z) - 0.05, k = KIND[kind], th = k.trunk * s, big = Math.max(1, Math.sqrt(s)), lean = [(rnd() - 0.5) * 0.24 * s, (rnd() - 0.5) * 0.24 * s];
      const top = [x + lean[0], y + th, z + lean[1]], R = k.r.map(v => v * s), centre = [top[0], top[1] + R[1] * 0.62, top[2]], hue = 0.90 + rnd() * 0.2, warm = 0.92 + rnd() * 0.16;
      limbs.push({ a: [x, y - 0.1, z], b: top, r: k.girth * s, colour: '#b5a793' });
      const tips = Math.round(k.tips * big), forks = Array.from({ length: kind === 3 ? 1 : 4 }, (_, i) => {       // main boughs
        const a = i * 1.571 + rnd() * 0.9, b = [top[0] + Math.cos(a) * R[0] * 0.34, top[1] + R[1] * (0.22 + rnd() * 0.30), top[2] + Math.sin(a) * R[2] * 0.34];
        if (kind < 3) limbs.push({ a: top, b, r: k.girth * s * 0.62, colour: '#b5a793' });
        return b;
      });
      for (let i = 0; i < tips; i++) {
        const a = i * 2.39996 + rnd() * 0.5, h = 1 - (i + 0.5) / tips * 1.25, q = Math.sqrt(Math.max(0.05, 1 - h * h)), f = 0.62 + rnd() * 0.26;
        const t = [centre[0] + Math.cos(a) * q * R[0] * f, centre[1] + h * R[1] * f, centre[2] + Math.sin(a) * q * R[2] * f];
        if (kind < 3) {
          const from = forks.reduce((m, b) => Math.hypot(b[0] - t[0], b[2] - t[2]) < Math.hypot(m[0] - t[0], m[2] - t[2]) ? b : m);
          limbs.push({ a: from, b: t, r: k.girth * s * 0.26, colour: '#b5a793' });
        }
        for (let j = 0; j < k.cards; j++) {
          const spread = 0.42 * Math.max(R[0], 0.4), p = [t[0] + (rnd() + rnd() - 1) * spread, t[1] + (rnd() + rnd() - 1) * spread * 0.62, t[2] + (rnd() + rnd() - 1) * spread];
          const n = [(p[0] - centre[0]) / R[0], (p[1] - centre[1]) / R[1], (p[2] - centre[2]) / R[2]], out = Math.min(1.1, Math.hypot(...n));
          const light = (0.42 + 0.58 * Math.min(1, out * out)) * (0.80 + 0.20 * Math.max(-1, Math.min(1, n[1]))) * (0.88 + rnd() * 0.24) * hue;
          const size = k.size * big * (0.8 + rnd() * 0.45), tile = kind === 3 && rnd() < 0.35 ? 2 : k.tile, roll = rnd() * 6.283;
          for (let m = 0; m < SPLIT; m++) {              // several small sprays around the place of a big one: leaves closer to life size
            const a = roll + m * 6.283 / SPLIT, e = SPLIT > 1 ? size * 0.36 : 0, v = 1 + (m % 2 ? -0.08 : 0.06) * (SPLIT > 1);
            leafCards.push({ p: [p[0] + Math.cos(a) * e, p[1] + Math.sin(a * 1.7) * e * 0.6, p[2] + Math.sin(a) * e], n: [n[0], n[1] + 0.35, n[2]], tilt: 0.95, size: size * [1, 1, 0.68, 0.57][SPLIT], tile, roll: roll + m * 2.4,
                             c: [k.tint[0] * light * warm * v, k.tint[1] * light * v, k.tint[2] * light * v] });
          }
        }
      }
    }
    // 2.4 m = crown radius of a size-1 tree. Espinillos have no surveyed size: on the aerial photo they are ~1.5 m bushes.
    for (const [x, z, kind, radius] of S.trees) if (!inDrive(x, z, 0.5)) plant(x, z, kind, radius ? radius / 2.4 : kind === 1 ? 0.35 + rnd() * 0.2 : 0.8 + rnd() * 0.45);
    for (const [x, z, radius] of A ? A.trees : []) {      // neighbours' trees, traced on the photo: a crown over the street has its trunk on the verge
      const st = roadNear(x, z), out = st ? Math.max(0, st.road.half + 1.1 - Math.abs(st.o)) * (st.o < 0 ? -1 : 1) : 0, p = st && st.road.at[st.i];
      plant(x + (out && p.nx * out), z + (out && p.nz * out), 0, radius / 2.4);
    }
    for (let i = 0; i < (A ? 0 : 330); i++) {            // filler shrubs only when there is no photo of the surroundings
      const x = G.x0 + 2 + rnd() * (TW - 4), z = G.y0 + 2 + rnd() * (TD - 4);
      if (!inLot(x, z) && !onStreet(x, z)) plant(x, z, rnd() < 0.1 ? 1 : 3, 0.6 + rnd() * 0.8);
    }
    for (const [x, z] of S.poles) {      // "P luz" survey points: street-light poles
      const y = groundAt(x, z);
      posts.push({ a: [x, y - 0.2, z], b: [x, y + 7.5, z], r: 0.11, colour: '#a3a29b' });
      posts.push({ a: [x, y + 7.3, z], b: [x + (x < (X0 + X1) / 2 ? 1.2 : -1.2), y + 7.6, z + 0.9], r: 0.05, colour: '#a3a29b' });
    }
    const stick = (o, l) => {
      V.set(l.b[0] - l.a[0], l.b[1] - l.a[1], l.b[2] - l.a[2]);
      const len = V.length();
      o.position.set(...l.a);
      o.quaternion.setFromUnitVectors(UP, V.normalize());
      o.scale.set(l.r, len, l.r);
      return l.colour;
    };
    instanced(realView, new THREE.CylinderGeometry(0.7, 1, 1, 7).translate(0, 0.5, 0), barkMat, limbs, stick);
    instanced(realView, new THREE.CylinderGeometry(0.8, 1, 1, 10).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.6, envMapIntensity: 0.8 }), posts, stick);
    // Terrain rocks ("piedra" survey points) omitted per owner: lot has no boulders on site.

    // Grass tufts (decoration, not surveyed): exclude house, deck, front planter, west/east/north stone terraces & walkway.
    const footprints = D.roof.concat(D.fittings && D.fittings.deck ? [D.fittings.deck] : [],
      [[8.28, 29.00, 3.77, 1.01], [6.4, 8.5, 5.9, 9.2], [16.2, 4.2, 5.2, 22.0], [12.1, 4.2, 7.8, 2.0]]);
    const built = (x, z) => footprints.some(([rx, rz, rw, rd]) => x > rx - 0.2 && x < rx + rw + 0.2 && z > rz - 0.2 && z < rz + rd + 0.2);
    // tints over the photographed tufts (linear)
    const LAWN = [[1.00, 1.42, 0.95], [1.12, 1.50, 0.98], [0.90, 1.30, 0.90], [1.22, 1.52, 1.05]], DRY = [[0.60, 0.72, 0.70], [0.50, 0.64, 0.56], [0.70, 0.82, 0.78]];
    const lx = lot.map(p => p[0]), lz = lot.map(p => p[1]), lx0 = Math.min(...lx), lz0 = Math.min(...lz), lw = Math.max(...lx) - lx0, ld = Math.max(...lz) - lz0;
    const tufts = [];
    for (let i = 0; i < (A ? 110000 : 138000); i++) {     // with the photo: lawn only, no clumps over the neighbours
      const lawn = i < 110000, u = i * 0.7548776662 % 1, v = i * 0.5698402910 % 1;      // R2 sequence: even cover, no bald spots, and so is any prefix
      const x = lawn ? lx0 + u * lw : G.x0 + u * TW + (rnd() - 0.5) * 3, z = lawn ? lz0 + v * ld : G.y0 + v * TD + (rnd() - 0.5) * 3;      // wild clumps: scattered, not even
      if (inLot(x, z) !== lawn || built(x, z) || onStreet(x, z, 0.2) || inDrive(x, z, 0.2)) continue;
      tufts.push(lawn ? [x, z, 0.17 + rnd() * 0.10, pick(LAWN), 0] : [x, z, 0.30 + rnd() ** 2 * 0.65, pick(DRY), rnd() < 0.45 ? 1 : 0]);
    }
    plantTufts(tufts);
  }

