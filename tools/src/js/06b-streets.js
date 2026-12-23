  rng('calles');
  // ---- realistic view: streets of interlocking concrete pavers -------------------
  // 10 x 20 cm pieces in a 45° herringbone (the usual laying for traffic), between poured gutters and kerbs. The joints and
  // the relief are a seamless 1.41 m tile; the tone of each paver, the wheel tracks, the dirt and the weeds are worked out in
  // the shader from its position, so nothing repeats from the air, and what a pixel cannot resolve fades out.
  const PAVER = 0.1, PAVE_TILE = PAVER * 10 * Math.SQRT2;
  const [paveTex, paveNorm] = (() => {
    const s = CASA_QUALITY.tier === 'high' ? 1024 : 512, k = s / PAVE_TILE, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s), tones = new Map();
    gc.fillStyle = '#5b564c'; gc.fillRect(0, 0, s, s);                    // sand in the joints
    gh.fillStyle = '#303030'; gh.fillRect(0, 0, s, s);
    const piece = (g, x, y, w, h, m, r) => { g.beginPath(); g.roundRect(x + m, y + m, w - 2 * m, h - 2 * m, r); g.fill(); };
    for (const g of [gc, gh]) g.setTransform(k * Math.SQRT1_2, k * Math.SQRT1_2, -k * Math.SQRT1_2, k * Math.SQRT1_2, 0, 0);     // canvas x: across the street, y: along it
    for (let j = -16; j < 32; j++) for (let i = -16; i < 32; i++) {
      const turn = ((i - j) % 4 + 4) % 4;                                 // 0: a paver starts here along a, 3: along b
      if (turn !== 0 && turn !== 3) continue;
      const w = turn ? PAVER : PAVER * 2, h = turn ? PAVER * 2 : PAVER, x = i * PAVER, y = j * PAVER;
      const mx = (x + w / 2 - y - h / 2) * Math.SQRT1_2, my = (x + w / 2 + y + h / 2) * Math.SQRT1_2, wrap = v => Math.round(((v % PAVE_TILE) + PAVE_TILE) % PAVE_TILE * 200) % Math.round(PAVE_TILE * 200), key = wrap(mx) + ',' + wrap(my);
      if (!tones.has(key)) tones.set(key, [170 + rnd() * 26, 178 + rnd() * 60]);      // the same one on both sides of the tile's edge
      const [tone, top] = tones.get(key), v = Math.round(tone), t = Math.round(top);
      gc.fillStyle = `rgb(${v - 22},${v - 24},${v - 29})`; piece(gc, x, y, w, h, 0.0018, 0.006);      // chamfer
      gc.fillStyle = `rgb(${v},${v - 2},${v - 7})`; piece(gc, x, y, w, h, 0.0050, 0.005);
      for (let e = 0; e < 5; e++) { const q = Math.round(70 + (t - 70) * (e + 1) / 5); gh.fillStyle = `rgb(${q},${q},${q})`; piece(gh, x, y, w, h, 0.0015 + e * 0.0011, 0.006); }
    }
    for (const g of [gc, gh]) g.setTransform(1, 0, 0, 1, 0, 0);
    mottle(gc, s * 26, ['#ffffff', '#6e6a62', '#c9c4b8', '#4e4b45', '#8d8980'], [0.7, s / 380], [0.10, 0.34]);
    mottle(gh, s * 16, ['#ffffff', '#5a5a5a', '#909090'], [0.7, s / 420], [0.08, 0.26]);
    const maps = [texture(cc, true, true), toNormal(ch, s === 1024 ? 1.5 : 1.0)];
    for (const t of maps) t.repeat.setScalar(1 / PAVE_TILE);              // the ribbons' uv are metres
    return maps;
  })();
  const streetMat = new THREE.MeshStandardMaterial({ map: paveTex, normalMap: paveNorm, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.92, envMapIntensity: 0.5 });
  // tGrain: grey grain of the concrete, mean 0.588. tFace, tFaceN: photo of 7 x 12 worn pavers in 1.92 m, uFace says which are in:
  // every piece of the street wears the face of one of them, picked and turned at random.
  const streetU = { tGrain: { value: detailTex }, tFace: { value: detailTex }, tFaceN: { value: detailTex }, uFace: { value: new THREE.Vector2() } };
  function streetPhoto(set) {                             // called by syncPbrMaterials (03) on entering and leaving Realista
    streetU.tFace.value = set ? set.d : detailTex; streetU.tFaceN.value = set && set.n || detailTex;
    streetU.uFace.value.set(set ? 1 : 0, set && set.n ? 1 : 0);
  }
  streetMat.onBeforeCompile = sh => {
    bollardLit(sh);
    Object.assign(sh.uniforms, streetU);
    sh.vertexShader = 'attribute vec2 zone;\nvarying vec4 vStreet;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvStreet = vec4( uv, zone );');
    sh.fragmentShader = `uniform sampler2D tGrain, tFace, tFaceN;
      uniform vec2 uFace;
      vec2 faceN = vec2( 0.0 );
      varying vec4 vStreet;
      float hash2( vec2 p ) { vec3 q = fract( p.xyx * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float blot( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f );
        return mix( mix( hash2( i ), hash2( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash2( i + vec2( 0.0, 1.0 ) ), hash2( i + 1.0 ), f.x ), f.y ); }
      ` + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 q = vStreet.xy;                                     // metres: across from the axis, along the street
        float edge = abs( q.x ), wide = vStreet.w, fw = max( length( dFdx( q ) ), length( dFdy( q ) ) ), paver = 1.0 - step( 0.5, vStreet.z );
        float broad = blot( q * 0.31 ) * 0.6 + blot( q * 1.27 + 9.0 ) * 0.4;
        vec3 c;
        if ( paver > 0.5 ) {
          c = texture2D( map, vMapUv ).rgb;
          float joint = smoothstep( 0.26, 0.12, c.g );
          vec2 a = vec2( q.y + q.x, q.y - q.x ) * ${(Math.SQRT1_2 / PAVER).toFixed(5)}, id = floor( a );
          float k = mod( id.x - id.y, 4.0 );                     // herringbone cell: 0-1 a paver along a, 2-3 one along b
          vec2 da = dFdx( a ), db = dFdy( a );
          id -= k > 0.5 && k < 1.5 ? vec2( 1.0, 0.0 ) : k > 1.5 && k < 2.5 ? vec2( 0.0, 1.0 ) : vec2( 0.0 );
          float r = hash2( id + 7.0 ), r2 = hash2( id.yx + 131.0 ), seen = 1.0 - smoothstep( 0.04, 0.16, fw );
          if ( uFace.x > 0.5 ) {
            bool along = k < 1.5;                                // its long side runs along a
            vec2 pick = floor( vec2( hash2( id + 31.0 ) * 7.0, hash2( id.yx + 57.0 ) * 12.0 ) ), turn = vec2( hash2( id + 83.0 ) > 0.5 ? 1.0 : -1.0, hash2( id + 91.0 ) > 0.5 ? 1.0 : -1.0 );
            vec2 at = a - id - ( along ? vec2( 1.0, 0.5 ) : vec2( 0.5, 1.0 ) ), size = turn * ${(PAVER * 0.96 / 1.92).toFixed(5)};
            at = ( along ? at : at.yx ) * size + vec2( ( pick.x + 0.5 * mod( pick.y, 2.0 ) ) / 7.0, 1.0 - ( pick.y + 0.588 ) / 12.0 );
            da = ( along ? da : da.yx ) * size; db = ( along ? db : db.yx ) * size;
            vec3 worn = textureGrad( tFace, at, da, db ).rgb / vec3( 0.1406, 0.1158, 0.0893 );
            c *= mix( vec3( 1.0 ), worn, 0.85 * ( 1.0 - 0.7 * joint ) );
            if ( uFace.y > 0.5 ) {
              vec2 n = ( textureGrad( tFaceN, at, da, db ).xy * 2.0 - 1.0 ) * turn;
              n = along ? n : n.yx;
              faceN = vec2( n.x - n.y, n.x + n.y ) * 0.7071 * ( 1.0 - joint );
            }
          }
          c *= 1.0 + seen * ( ( r - 0.5 ) * 0.26 - 0.20 * step( 0.94, r2 ) + 0.16 * step( 0.965, r ) );
          c *= 1.0 + seen * ( r2 - 0.5 ) * vec3( 0.06, 0.0, -0.09 );
          float lane = abs( edge - wide * 0.46 ) - 0.74, side = smoothstep( wide - 1.7, wide - 0.5, edge );
          c *= 1.0 - 0.15 * exp( - lane * lane * 11.0 ) * ( 0.5 + blot( q * vec2( 1.1, 0.2 ) ) );
          c *= mix( vec3( 1.0 ), vec3( 0.80, 0.74, 0.61 ), side * ( 0.25 + 0.75 * blot( q * 2.3 + 3.0 ) ) );
          c = mix( c, vec3( 0.050, 0.075, 0.018 ), joint * ( 0.25 + side ) * smoothstep( 0.52, 0.74, blot( q * 1.6 + 40.0 ) ) );
          c *= vec3( 0.435, 0.430, 0.420 ) + 0.26 * broad;
        } else {
          float grain = ( texture2D( tGrain, q / 1.3 ).g * 0.55 + texture2D( tGrain, q.yx / 4.9 ).g * 0.45 ) / 0.588;
          bool walk = vStreet.z > 1.5;
          c = ( walk ? vec3( 0.40, 0.385, 0.35 ) : vec3( 0.315, 0.305, 0.280 ) ) * mix( 1.0, grain, 0.9 ) * ( 0.78 + 0.40 * broad );
          float cut = walk ? min( abs( mod( q.y, 1.2 ) - 0.6 ), abs( mod( edge - wide, 1.0 ) - 0.5 ) ) : abs( mod( q.y, 3.0 ) - 1.5 );      // sawn joints
          c *= 1.0 - 0.62 * ( 1.0 - smoothstep( 0.004, 0.004 + fw, cut ) ) * min( 1.0, 0.012 / fw );
          float wet = walk ? 0.0 : smoothstep( wide - 0.42, wide - 0.04, edge ) * ( 1.0 - smoothstep( wide + 0.004, wide + 0.03, edge ) );
          c *= mix( vec3( 1.0 ), vec3( 0.62, 0.57, 0.48 ), wet * ( 0.35 + 0.65 * blot( q * vec2( 4.0, 0.7 ) ) ) );
          if ( ! walk ) c *= 1.0 - 0.5 * exp( - pow( ( edge - wide + ${GUTTER.toFixed(2)} ) / max( 0.012, fw ), 2.0 ) ) * min( 1.0, 0.02 / fw );      // seam with the pavers
        }
        diffuseColor.rgb *= c;`)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy = ( mapN.xy * normalScale + faceN * 0.9 ) * paver;'));
  };
  {
    const lerp = (a, b, t) => a + (b - a) * t, ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    const make = (names) => ({ pos: [], idx: [], ...Object.fromEntries(names.map(n => [n, []])) }), hard = make(['uv', 'zone']), verge = make(['uv']);
    const outBy = (x, z) => Math.hypot(Math.max(G.x0 - x, 0, x - G.x0 - TW), Math.max(G.y0 - z, 0, z - G.y0 - TD));
    // 1 away from the driveway, 0 where the kerb is dropped for it
    const kerbUp = (x, z) => Math.abs(z - DRIVE.kerb(x)) > 2.5 ? 1 : ease((Math.max(DRIVE.x0 - x, x - DRIVE.x1) - 0.15) / 1.1);
    ROADS.forEach((road, n) => {
      const { half, at } = road, lift = n * 0.012, inner = half - GUTTER;
      // One strip along the street: cols are distances from the axis; height(p, o, x, z, out) and skip(other, o) per point / quad
      const strip = (to, cols, zone, height, skip) => {
        const m = cols.length, base = to.pos.length / 3;
        at.forEach((p, i) => {
          for (const o of cols) {
            const x = p.x + p.nx * o, z = p.z + p.nz * o;
            to.pos.push(x, height(p, o, x, z), z);
            if (to.zone) { to.uv.push(o, i * ROAD_STEP); to.zone.push(zone, half); } else to.uv.push((x - G.x0) / TW, 1 - (z - G.y0) / TD);
          }
        });
        const turned = cols[0] > cols[m - 1];
        for (let i = 0; i + 1 < at.length; i++) {
          const p = at[i], crossing = roadNear(p.x, p.z, 16, road);
          for (let c = 0; c + 1 < m; c++) {
            const o = (cols[c] + cols[c + 1]) / 2, x = p.x + p.nx * o, z = p.z + p.nz * o;
            if (!to.zone && !inFrame(x, z)) continue;
            if (crossing) { const q = roadNear(x, z, 12, road); if (q && skip(Math.abs(q.o), q.road.half, ROADS.indexOf(q.road) < n)) continue; }
            const a = base + i * m + c, b = a + 1, d = a + m, e = d + 1;
            to.idx.push(...(turned ? [a, d, b, b, d, e] : [a, b, d, b, e, d]));
          }
        }
      };
      const level = (p, o, x, z) => {                      // the paved surface; past the surveyed ground it follows the invented land
        const out = outBy(x, z), y = p.y + roadFall(Math.abs(o), half) + lift;
        return out ? lerp(y, landAt(x, z) + 0.10 + roadFall(Math.abs(o), half) + lift, Math.min(1, out / 10)) : y;
      };
      const paved = (o, h, first) => first && o < h - 0.4, over = (o, h) => o < h + 0.06;
      strip(hard, [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map(k => k * inner), 0, level, paved);
      for (const s of [-1, 1]) {
        strip(hard, [inner, half - 0.2, half].map(o => o * s), 1, level, (o, h, first) => first ? o < h - 0.4 : o < h - GUTTER);
        const kerb = [[0, -0.02], [0.012, -0.03], [0.022, -0.010], [0.045, 0], [KERB_W, 0], [KERB_W + 0.004, -0.35]], top = (p, x, z) => level(p, half * s, p.x + p.nx * half * s, p.z + p.nz * half * s) + lerp(0.015, KERB_H, kerbUp(x, z));
        for (const [from, to] of [[0, 2], [1, 4], [3, 5], [4, 6]]) strip(hard, kerb.slice(from, to).map(k => (half + k[0]) * s), 1,      // face, rounded edge, top, back: a crisp line between them
          (p, o, x, z) => {
          const k = kerb[Math.min(5, kerb.findIndex(v => Math.abs(half + v[0] - Math.abs(o)) < 1e-6))], y = top(p, x, z);
          return k[0] ? y + Math.max(k[1], k[0] < 0.1 ? -0.8 * (y - level(p, half * s, x, z)) : -1) : level(p, half * s, x, z) - 0.02;
        }, over);
        if (WALK) strip(hard, [KERB_W, 1, WALK + 0.1].map(o => (half + o) * s), 2, (p, o, x, z) => lerp(top(p, x, z) - 0.004, groundAt(x, z) + 0.025, ease((Math.abs(o) - half - KERB_W) / 1.4) * (outBy(x, z) ? 0 : 1)), over);
        const from = WALK || KERB_W - 0.01;
        strip(verge, [from, from + 0.3, from + 0.8, from + 1.4, from + 2, from + 2.7].map(o => (half + o) * s), 0, (p, o, x, z) => {
          const v = Math.abs(o) - half - from;
          return WALK ? groundAt(x, z) + (v > 2.5 ? -0.03 : 0.012) : lerp(top(p, x, z) - 0.008, groundAt(x, z) + (v > 2.5 ? -0.03 : 0.012), ease(v / 0.9 + (1 - kerbUp(x, z))));
        }, over);
      }
    });
    for (const [b, mat] of [[hard, streetMat], [verge, terrainMat]]) if (b.idx.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      if (b.zone) g.setAttribute('zone', new THREE.Float32BufferAttribute(b.zone, 2));
      g.setIndex(b.idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true; m.castShadow = b === hard;
      realView.add(noPick(m));
    }
  }
