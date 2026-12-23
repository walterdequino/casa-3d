  rng('cielo');
  // ---- sky, real sun (Villa Carlos Paz, Córdoba: 31.424° S, 64.498° W, UTC-3) & dynamic lighting ----
  // True north comes from the georeferenced 3D DXF; East = 90° clockwise from North in XZ (+x right, +z down).
  const [nx, nz] = S.north, ex = -nz, ez = nx;
  const LAT = -31.424 * Math.PI / 180, LON = -64.498, TZ = -3;
  const SEASONS = {
    summer:  { dec: -23.44 * Math.PI / 180, doy: 355 },     // 21 dic (solsticio de verano)
    equinox: { dec:   0.00,                 doy:  80 },     // 21 mar (in September the equation of time puts the sun ~15 min earlier)
    winter:  { dec: +23.44 * Math.PI / 180, doy: 172 },     // 21 jun (solsticio de invierno)
  };
  let season = 'equinox', sunHour = 15.5, lastSolar = { az: 0, el: 0.7, vec: new THREE.Vector3(0, 1, 0) };
  function solarPos(hour, sKey) {
    const { dec, doy } = SEASONS[sKey] || SEASONS.equinox;
    const B = 2 * Math.PI * (doy - 81) / 365;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);      // equation of time (min)
    const lst = hour + ((LON - TZ * 15) * 4 + eot) / 60;                              // local solar time (hours)
    const ha = (lst - 12) * Math.PI / 12;
    const sinEl = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(ha);
    const el = Math.asin(Math.max(-1, Math.min(1, sinEl)));
    const sinAz = -Math.cos(dec) * Math.sin(ha);
    const cosAz = Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.sin(LAT) * Math.cos(ha);
    const az = (Math.atan2(sinAz, cosAz) + Math.PI * 2) % (Math.PI * 2);              // 0=N, 90=E, 180=S, 270=O
    const ce = Math.cos(el), hx = nx * Math.cos(az) + ex * Math.sin(az), hz = nz * Math.cos(az) + ez * Math.sin(az);
    return { az, el, vec: new THREE.Vector3(hx * ce, Math.sin(el), hz * ce) };
  }
  const flat = new THREE.Color(0xdfe6ea);
  let skyDay, envDay, skyGold, envGold, skyNight, envNight;
  const pmrem = new THREE.PMREMGenerator(renderer);      // one for every sky, kept: a new one compiles its shaders again
  {
    const W = 2048, HH = 1024, hz = HH / 2;
    const ridge = (ctx, base, colour, f) => {                                // the sierras on the horizon, two hazy layers
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.moveTo(0, hz + 2);
      for (let x = 0; x <= W; x += 4) {
        const a = x / W * 6.2832;
        ctx.lineTo(x, hz - base - base * (0.55 * Math.sin(a * 3 + f) + 0.3 * Math.sin(a * 7 + f * 2.1) + 0.15 * Math.sin(a * 17 + f * 3.3)));
      }
      ctx.lineTo(W, hz + 2); ctx.closePath(); ctx.fill();
    };
    const clouds = (ctx, rgba0, rgba1) => {
      let s0 = seed; seed = 777123;                                          // identical clouds between day & golden skies
      for (let k = 0; k < 30; k++) {
        const cx = rnd() * W, cy = hz * (0.42 + rnd() * 0.46), cw = 50 + rnd() * 130;
        for (let i = 0; i < 16; i++) {
          const x = cx + (rnd() - 0.5) * cw * 2, y = cy + (rnd() - 0.5) * cw * 0.35, r = cw * (0.25 + rnd() * 0.4);
          const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, rgba0); gr.addColorStop(1, rgba1);
          ctx.fillStyle = gr;
          for (const dx of [-W, 0, W]) ctx.fillRect(x - r + dx, y - r, r * 2, r * 2);
        }
      }
      seed = s0;
    };
    const makeSky = (topStops, botStops, r1, r2, cl0, cl1) => {
      const [c, g] = sheet(W, HH);
      let gr = g.createLinearGradient(0, 0, 0, hz);
      for (const [p, col] of topStops) gr.addColorStop(p, col);
      g.fillStyle = gr; g.fillRect(0, 0, W, hz);
      gr = g.createLinearGradient(0, hz, 0, HH);
      for (const [p, col] of botStops) gr.addColorStop(p, col);
      g.fillStyle = gr; g.fillRect(0, hz, W, hz);
      if (cl0) clouds(g, cl0, cl1);
      ridge(g, 26, r1, 1.3); ridge(g, 13, r2, 4.1);
      const t = texture(c); t.mapping = THREE.EquirectangularReflectionMapping;
      return [t, c, g];
    };
    [skyDay] = makeSky(
      [[0, '#2a62b5'], [0.5, '#4f8fd4'], [0.84, '#86b8e6'], [1, '#bcd9f0']],
      [[0, '#8f9366'], [1, '#5d6642']], '#9fb3c6', '#8d9f93', 'rgba(255,255,255,.26)', 'rgba(255,255,255,0)'
    );
    [skyGold] = makeSky(
      [[0, '#1e3566'], [0.42, '#495a88'], [0.74, '#b86d58'], [0.92, '#e89d60'], [1, '#f4be7c']],
      [[0, '#625645'], [1, '#342f26']], '#6e5c64', '#4d4147', 'rgba(255,198,142,.24)', 'rgba(255,160,100,0)'
    );
    const [, cn, gn] = makeSky(
      [[0, '#050b1a'], [0.55, '#0c1a33'], [0.86, '#162b4c'], [1, '#20385e']],
      [[0, '#0c121c'], [1, '#060a10']], '#101d32', '#09111e', null, null
    );
    ridge(gn, 26, '#101d32', 1.3); ridge(gn, 13, '#09111e', 4.1);
    // Distant Córdoba valley / hillside neighborhood lights nestled along the lower dark ridges
    for (let i = 0; i < 190; i++) {
      const x = rnd() * W, y = hz - 10 + rnd() * 11, r = 0.35 + rnd() * 0.45;
      const col = pick(['255,214,138', '255,190,96', '255,236,188', '255,172,76']);
      gn.fillStyle = `rgba(${col},${(0.38 + rnd() * 0.46).toFixed(2)})`;
      gn.beginPath(); gn.arc(x, y, r, 0, 6.283); gn.fill();
    }
    skyNight = texture(cn); skyNight.mapping = THREE.EquirectangularReflectionMapping;

    const envFrom = t => {                       // 1024 px copy: painted and HDRI environments share one PMREM size, so swapping them never recompiles
      const [c, g] = sheet(1024, 512);
      g.drawImage(t.image, 0, 0, 1024, 512);
      const small = texture(c);
      small.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(small).texture;
      small.dispose();
      return env;
    };
    envDay = envFrom(skyDay);
    envGold = envFrom(skyGold);
    envNight = envFrom(skyNight);
  }
  // ---- Photographic HDRI sky light for 3D / Realista (Poly Haven CC0 "pure sky" HDRIs in textures/hdri) ----
  // Day and golden-hour image-based lighting and reflections. The sun is clipped out of the HDRI (the DirectionalLight
  // already is the sun) and the sky is turned so its bright side follows the real solar azimuth. Its brightness is
  // matched to the painted sky it replaces, which keeps lighting the scene until it loads, or for good when offline.
  // The day sky (~1.4 MB, more than the whole viewer) loads the first time 3D is drawn, never in Plano; the low tier
  // keeps the painted sky until Realista. The golden-hour one (another ~1.2 MB) the first time the sun gets that low. apply()
  // asks for both, and the painted sky lights the scene until they arrive.
  const hdri = { day: null, gold: null, failed: false, loading: {} };
  function loadHdriEnv(which = 'day') {
    if (hdri.loading[which]) return hdri.loading[which];
    loadSkyPhoto(which);
    // ref: mean green (linear) of the painted sky it replaces, upper half, measured once (reading the canvas back stalls the
    // start 0.3 s): same overall sky brightness, real light distribution. Measure it again if that sky is repainted.
    const one = async (file, ref) => {
      const t = await new THREE.HDRLoader().setDataType(THREE.HalfFloatType).loadAsync('textures/hdri/' + file + TEX_V);
      const { data: d, width: w, height: h } = t.image, cap = THREE.DataUtils.toHalfFloat(14);
      let maxI = 0, sum = 0;
      for (let i = 0; i < d.length; i += 4) {          // half-float bits of positive values sort like the values
        if (d[i] + d[i + 1] > d[maxI] + d[maxI + 1]) maxI = i;
        for (let c = 0; c < 3; c++) if (d[i + c] > cap) d[i + c] = cap;
        if ((i >> 2) % 7 === 0 && i < d.length / 2) sum += THREE.DataUtils.fromHalfFloat(d[i + 1]);   // upper (sky) half
      }
      const px = (maxI >> 2) % w, py = Math.floor((maxI >> 2) / w);
      const sunAz = ((px + 0.5) / w - 0.5) * Math.PI * 2;                 // three's equirect: u = atan(z, x) / 2pi + 0.5
      t.mapping = THREE.EquirectangularReflectionMapping;
      t.needsUpdate = true;
      const env = pmrem.fromEquirectangular(t).texture;
      t.dispose();
      return { env, sunAz, sunEl: (0.5 - (py + 0.5) / h) * Math.PI, scale: ref / (sum / (d.length / 56)) };
    };
    const job = which === 'gold' ? one('kloppenheim_06_puresky_1k.hdr', 0.1775) : one('kloofendal_48d_partly_cloudy_puresky_1k.hdr', 0.4234);
    return hdri.loading[which] = job.then(sky => { hdri[which] = sky; if ($('real').checked) apply(); })
      .catch(() => { hdri.failed = true; showFxNotice(); });
  }
  // The sky you see: the same two Poly Haven skies as photographs (textures/nature), far sharper than the 1K HDRI. Loaded
  // with the HDRI they match; the painted sky stays behind until then, or for good when offline.
  const skyPhoto = { day: null, gold: null };
  const natureUrl = f => 'textures/nature/' + f + TEX_V;
  const natureTex = (file, done) => decodeTexAsync(natureUrl(file), true).then(t => { if (t) done(t); else showFxNotice(); });
  function loadSkyPhoto(which) {
    natureTex(`sky_${which}_${CASA_QUALITY.tier === 'high' && maxTex >= 8192 ? '6k' : '3k'}.webp`, t => {
      t.generateMipmaps = false;                   // no mips: they would draw a seam where u wraps
      t.minFilter = THREE.LinearFilter;
      t.colorSpace = THREE.NoColorSpace;           // the dome decodes it itself
      skyPhoto[which] = t;
      if ($('real').checked) apply();
    });
  }
  const MOON_DIR = new THREE.Vector3(0.32, 0.19, -0.927).normalize();
  // Crisp 3D pinpoint starfield dome (shown at night in standard mode; matched by procedural shader stars in HQ)
  const starField = (() => {
    const N = 1300, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const palette = [new THREE.Color(0xffffff), new THREE.Color(0xd0e4ff), new THREE.Color(0xfff0d2), new THREE.Color(0xb8d4ff)];
    for (let i = 0; i < N; i++) {
      const az = rnd() * 6.2832, el = Math.asin(0.115 + Math.pow(rnd(), 1.25) * 0.875), R = 920;
      pos[i * 3] = Math.cos(el) * Math.cos(az) * R;
      pos[i * 3 + 1] = Math.sin(el) * R;
      pos[i * 3 + 2] = Math.cos(el) * Math.sin(az) * R;
      const b = i < 90 ? 0.95 : 0.45 + rnd() * 0.45, c = pick(palette);
      col[i * 3] = c.r * b; col[i * 3 + 1] = c.g * b; col[i * 3 + 2] = c.b * b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, fog: false, toneMapped: false }));
    pts.visible = false; pts.frustumCulled = false;
    scene.add(pts);
    return pts;
  })();
  // Visible 3D sun disc + corona moving dynamically across the sky dome
  const sunSprite = (() => {
    const [c, g] = sheet(256, 256);
    for (const [r, a] of [[126, 0.22], [68, 0.55], [26, 1]]) {
      const gr = g.createRadialGradient(128, 128, 0, 128, 128, r);
      gr.addColorStop(0, `rgba(255,252,232,${a})`); gr.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    sp.scale.set(220, 220, 1);
    scene.add(sp);
    return sp;
  })();
  // Visible 3D textured full Moon + cool atmospheric halo (shown at night in standard mode; matched in physSky for HQ)
  const moonSprite = (() => {
    const [c, g] = sheet(256, 256);
    for (const [r, a] of [[124, 0.16], [76, 0.30], [42, 0.45]]) {
      const gr = g.createRadialGradient(128, 128, 0, 128, 128, r);
      gr.addColorStop(0, `rgba(196,220,255,${a})`); gr.addColorStop(1, 'rgba(180,208,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    }
    g.save();
    g.beginPath(); g.arc(128, 128, 25, 0, 6.283); g.clip();
    const dg = g.createRadialGradient(122, 122, 4, 128, 128, 26);
    dg.addColorStop(0, '#fcfdff'); dg.addColorStop(0.72, '#dce6f4'); dg.addColorStop(1, '#aab8cc');
    g.fillStyle = dg; g.fillRect(100, 100, 56, 56);
    for (const [mx, my, mr, ma] of [[121, 120, 9, 0.22], [134, 124, 7, 0.18], [126, 134, 8, 0.16], [116, 131, 5, 0.15], [136, 136, 5, 0.14]]) {
      g.fillStyle = `rgba(92,106,128,${ma})`;
      g.beginPath(); g.arc(mx, my, mr, 0, 6.283); g.fill();
    }
    g.restore();
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(c), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    sp.scale.set(165, 165, 1);
    sp.visible = false;
    scene.add(sp);
    return sp;
  })();
  // Physical atmospheric Rayleigh/Mie sky dome (active in "Calidad alta" mode; follows real solar vector live)
  const physSky = (() => {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uSun: { value: new THREE.Vector3(0, 0.6, -0.8) }, uSunEl: { value: 0.7 }, uMoon: { value: MOON_DIR.clone() },
        tPhoto: { value: null }, uPhoto: { value: 0 }, uTurn: { value: 0 }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uHaze: { value: new THREE.Color() } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uSun; uniform float uSunEl; uniform vec3 uMoon; varying vec3 vDir;
        uniform sampler2D tPhoto; uniform float uPhoto, uTurn; uniform vec3 uGain, uHaze;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
        }
        float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a * noise(p); p *= 2.07; a *= 0.5; } return v; }
        void main(){
          vec3 d = normalize(vDir);
          if (uPhoto > 0.5) {                      // photographed sky (upper hemisphere), turned with its own HDRI light
            float u = fract((atan(d.z, d.x) + uTurn) * 0.15915494 + 0.5), v = clamp(asin(clamp(d.y, 0.0, 1.0)) * 0.63661977, 0.002, 0.998);
            vec3 c = pow(texture2D(tPhoto, vec2(u, v)).rgb, vec3(2.2));
            c *= uGain * (1.0 + 2.2 * smoothstep(0.35, 1.0, dot(c, vec3(0.333))));      // the clipped clouds and glare get their range back
            gl_FragColor = vec4(mix(uHaze, c, smoothstep(-0.01, 0.10, d.y)), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            return;
          }
          float h = max(d.y, 0.0);
          float dayT = smoothstep(-0.06, 0.28, uSunEl);
          float goldT = smoothstep(-0.08, 0.06, uSunEl) * (1.0 - smoothstep(0.10, 0.34, uSunEl));
          float nightT = 1.0 - smoothstep(-0.06, 0.14, uSunEl);
          // Zenith & horizon atmospheric palette across night -> golden hour -> bright sierra day
          vec3 zenDay = vec3(0.09, 0.28, 0.68), horDay = vec3(0.62, 0.79, 0.94);
          vec3 zenGold = vec3(0.08, 0.14, 0.34), horGold = vec3(0.95, 0.52, 0.25);
          vec3 zenNight = vec3(0.0035, 0.0075, 0.020), horNight = vec3(0.020, 0.033, 0.060);
          vec3 zen = mix(mix(zenNight, zenDay, dayT), zenGold, goldT * 0.75);
          vec3 hor = mix(mix(horNight, horDay, dayT), horGold, goldT);
          vec3 col = mix(hor, zen, pow(h, 0.52));
          // Mie solar scattering & sun disc
          float cosA = max(dot(d, normalize(uSun)), 0.0);
          vec3 sunTint = mix(vec3(1.0, 0.45, 0.16), vec3(1.0, 0.95, 0.85), smoothstep(0.0, 0.32, uSunEl));
          float vis = smoothstep(-0.05, 0.04, uSunEl);
          col += sunTint * (pow(cosA, 6.0) * (0.28 + 0.55 * goldT) + pow(cosA, 96.0) * 0.9 + smoothstep(0.9994, 0.99985, cosA) * 3.8) * vis;
          // Luminous textured full Moon & cool silver atmospheric halo at night
          if (nightT > 0.01) {
            float cosM = max(dot(d, normalize(uMoon)), 0.0);
            float haloM = pow(cosM, 14.0) * 0.035 + pow(cosM, 160.0) * 0.30;
            float discM = smoothstep(0.99988, 0.99993, cosM);
            float maria = 0.78 + 0.22 * fbm(d.xy * 120.0 + d.z * 40.0);
            col += vec3(0.62, 0.76, 1.0) * haloM * nightT;
            col = mix(col, vec3(1.35, 1.42, 1.55) * maria, discM * nightT);
          }
          // Volumetric-style FBM clouds in the upper dome
          if (d.y > 0.02) {
            vec2 uv = d.xz / (d.y + 0.16) * 0.65;
            float c = smoothstep(0.46, 0.78, fbm(uv + vec2(1.7, 3.1)));
            vec3 clCol = mix(mix(vec3(0.07, 0.10, 0.16), vec3(0.97, 0.98, 1.0), dayT), vec3(1.0, 0.72, 0.46), goldT * (0.45 + 0.55 * pow(cosA, 2.0)));
            col = mix(col, clCol, c * smoothstep(0.02, 0.22, d.y) * (0.14 + 0.55 * max(dayT, goldT)));
          }
          // Two-layer crisp starfield at night (dense fine stars + bright tinted hero stars)
          if (nightT > 0.02 && d.y > 0.03) {
            float fadeY = smoothstep(0.03, 0.20, d.y) * nightT;
            vec2 sc = vec2(atan(d.z, d.x), asin(d.y));
            // Layer 1: bright hero stars
            vec2 sg1 = sc * 95.0, id1 = floor(sg1), f1 = fract(sg1) - 0.5;
            float r1s = hash(id1), r1c = hash(id1 + 19.3);
            vec2 off1 = (vec2(hash(id1 + 7.1), hash(id1 + 13.7)) - 0.5) * 0.55;
            float dot1 = smoothstep(0.14, 0.015, length(f1 - off1)) * step(0.972, r1s);
            vec3 stCol = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.92, 0.78), r1c);
            col += stCol * dot1 * fadeY * 2.1;
            // Layer 2: dense crisp background stars
            vec2 sg2 = sc * 210.0, id2 = floor(sg2), f2 = fract(sg2) - 0.5;
            float r2s = hash(id2 + 41.2);
            vec2 off2 = (vec2(hash(id2 + 3.4), hash(id2 + 9.8)) - 0.5) * 0.5;
            float dot2 = smoothstep(0.16, 0.02, length(f2 - off2)) * step(0.955, r2s);
            col += vec3(0.84, 0.91, 1.0) * dot2 * fadeY * 0.95;
          }
          vec3 m2 = mix(mix(vec3(0.005, 0.010, 0.020), vec3(0.28, 0.38, 0.34), dayT), vec3(0.20, 0.16, 0.18), goldT);     // under the horizon; the hills are real (06)
          if (d.y < 0.0) col = mix(m2, mix(vec3(0.01, 0.015, 0.025), vec3(0.24, 0.27, 0.18), dayT), smoothstep(0.0, -0.18, d.y));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 28), mat);
    m.visible = false; m.frustumCulled = false;
    scene.add(m);
    return m;
  })();

  // ---- Ultra Quality Real-Time SSAO + HDR Bloom + FXAA + Filmic Post-Processing (active when "Calidad alta" is ON) ----
  const post = (() => {
    const isW2 = renderer.capabilities.isWebGL2;
    const type = isW2 && renderer.extensions.get('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const opts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type };
    const hasDepthTex = isW2 || !!renderer.extensions.get('WEBGL_depth_texture');
    const rtScene = new THREE.WebGLRenderTarget(1, 1, { ...opts, samples: isW2 && type === THREE.HalfFloatType ? (CASA_QUALITY.tier === 'high' ? 4 : 2) : 0 });
    if (hasDepthTex) {
      rtScene.depthTexture = new THREE.DepthTexture(1, 1);
      rtScene.depthTexture.type = isW2 ? THREE.UnsignedIntType : THREE.UnsignedShortType;
    }
    const rtA = new THREE.WebGLRenderTarget(1, 1, opts);
    const rtB = new THREE.WebGLRenderTarget(1, 1, opts);
    const rtAoA = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const rtAoB = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const vs = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
    const pass = (fs, uniforms) => {
      const s = new THREE.Scene(), mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
      s.add(new THREE.Mesh(quadGeo, mat));
      return { scene: s, u: uniforms };
    };
    // Ground-truth ambient occlusion (Jimenez et al. 2016): for a few directions around the pixel, the horizon on both
    // sides gives the share of the hemisphere that is open. Radius in metres, so a room corner and a far wall agree.
    const ssao = pass(`
      uniform sampler2D tDepth; uniform vec2 uRes, uProj; uniform float uNear, uFar, uSeed, uRadius; varying vec2 vUv;
      float linZ(vec2 uv){
        float z = texture2D(tDepth, clamp(uv, vec2(0.001), vec2(0.999))).x * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
      }
      vec3 viewPos(vec2 uv){ float z = linZ(uv); return vec3((uv * 2.0 - 1.0) / uProj * z, -z); }
      void main(){
        vec3 P = viewPos(vUv);
        float z0 = -P.z;
        if (z0 > 140.0) { gl_FragColor = vec4(1.0); return; }
        vec2 px = 1.0 / uRes;
        vec3 l = P - viewPos(vUv - vec2(px.x, 0.0)), r = viewPos(vUv + vec2(px.x, 0.0)) - P;
        vec3 d = P - viewPos(vUv - vec2(0.0, px.y)), u = viewPos(vUv + vec2(0.0, px.y)) - P;
        vec3 N = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u)), V = normalize(-P);
        float rpx = clamp(uRadius * uProj.y * 0.5 * uRes.y / z0, 2.0, 0.16 * uRes.y);
        float n1 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uSeed);
        float n2 = fract(sin(dot(gl_FragCoord.xy + uSeed * 61.7, vec2(12.9898, 78.233))) * 43758.5453);
        float vis = 0.0;
        for (int s = 0; s < SLICES; s++) {
          float phi = (float(s) + n1) * 3.14159265 / float(SLICES);
          vec2 om = vec2(cos(phi), sin(phi));
          vec3 dir = vec3(om, 0.0), od = dir - dot(dir, V) * V, axis = normalize(cross(od, V)), pn = N - axis * dot(N, axis);
          float pl = max(length(pn), 1e-4), cn = clamp(dot(pn, V) / pl, -1.0, 1.0), n = (dot(od, pn) >= 0.0 ? 1.0 : -1.0) * acos(cn);
          float lo0 = cos(n + 1.5707963), lo1 = cos(n - 1.5707963), hc0 = lo0, hc1 = lo1;
          for (int k = 0; k < STEPS; k++) {
            float t = (float(k) + n2) / float(STEPS);
            vec2 o = om * max(t * t * rpx, float(k) + 1.0) * px;
            vec3 a = viewPos(vUv + o) - P, b = viewPos(vUv - o) - P;
            float la = length(a), lb = length(b);
            hc0 = max(hc0, mix(lo0, dot(a, V) / la, clamp(1.6 - 1.6 * la / uRadius, 0.0, 1.0)));
            hc1 = max(hc1, mix(lo1, dot(b, V) / lb, clamp(1.6 - 1.6 * lb / uRadius, 0.0, 1.0)));
          }
          float h0 = -acos(clamp(hc1, -1.0, 1.0)), h1 = acos(clamp(hc0, -1.0, 1.0));
          vis += pl * 0.25 * ((cn + 2.0 * h0 * sin(n) - cos(2.0 * h0 - n)) + (cn + 2.0 * h1 * sin(n) - cos(2.0 * h1 - n)));
        }
        float ao = mix(clamp(vis / float(SLICES), 0.03, 1.0), 1.0, smoothstep(70.0, 140.0, z0));
        gl_FragColor = vec4(ao, ao, ao, 1.0);
      }`.replace(/SLICES/g, CASA_QUALITY.tier === 'high' ? 3 : 2).replace(/STEPS/g, CASA_QUALITY.tier === 'high' ? 6 : 4),
      { tDepth: { value: rtScene.depthTexture }, uRes: { value: new THREE.Vector2(640, 400) }, uProj: { value: new THREE.Vector2(1, 1) }, uNear: { value: camera.near }, uFar: { value: camera.far },
        uSeed: { value: 0 }, uRadius: { value: 0.9 } });
    const aoBlurFS = `
      uniform sampler2D tAo, tDepth; uniform vec2 uStep; uniform float uNear, uFar; varying vec2 vUv;
      float linZ(vec2 uv){
        float d = texture2D(tDepth, clamp(uv, vec2(0.001), vec2(0.999))).x;
        float z = d * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
      }
      void main(){
        float z0 = linZ(vUv), sum = 0.0, wsum = 0.0;
        for (int i = -3; i <= 3; i++) {
          vec2 uv = vUv + uStep * float(i);
          float zs = linZ(uv);
          float w = exp(-float(i * i) * 0.18) * smoothstep(0.65, 0.05, abs(z0 - zs) / max(z0 * 0.04, 0.12));
          sum += texture2D(tAo, uv).r * w;
          wsum += w;
        }
        float ao = wsum > 0.001 ? sum / wsum : texture2D(tAo, vUv).r;
        gl_FragColor = vec4(ao, ao, ao, 1.0);
      }`;
    const aoBlurH = pass(aoBlurFS, { tAo: { value: rtAoA.texture }, tDepth: { value: rtScene.depthTexture }, uStep: { value: new THREE.Vector2(0.002, 0) }, uNear: { value: camera.near }, uFar: { value: camera.far } });
    const aoBlurV = pass(aoBlurFS, { tAo: { value: rtAoB.texture }, tDepth: { value: rtScene.depthTexture }, uStep: { value: new THREE.Vector2(0, 0.002) }, uNear: { value: camera.near }, uFar: { value: camera.far } });
    const bright = pass(`
      uniform sampler2D tIn; uniform float uThresh; uniform vec2 uPx; varying vec2 vUv;
      void main(){
        vec3 sum = vec3(0.0); float w = 0.0;       // each sample weighs less the brighter it is: a lone hot pixel makes no dot grid
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec3 c = texture2D(tIn, vUv + vec2(float(x), float(y)) * uPx * 1.5).rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)), k = 1.0 / (1.0 + lum);
          sum += c * smoothstep(uThresh, uThresh + 0.45, lum) * k; w += k;
        }
        gl_FragColor = vec4(min(sum / w, vec3(12.0)), 1.0);
      }`, { tIn: { value: rtScene.texture }, uThresh: { value: 0.85 }, uPx: { value: new THREE.Vector2(0.001, 0.001) } });
    const blurFS = `
      uniform sampler2D tIn; uniform vec2 uStep; varying vec2 vUv;
      void main(){
        vec3 s = texture2D(tIn, vUv).rgb * 0.227027;
        s += (texture2D(tIn, vUv + uStep * 1.3846).rgb + texture2D(tIn, vUv - uStep * 1.3846).rgb) * 0.316216;
        s += (texture2D(tIn, vUv + uStep * 3.2308).rgb + texture2D(tIn, vUv - uStep * 3.2308).rgb) * 0.070270;
        gl_FragColor = vec4(s, 1.0);
      }`;
    const blurH = pass(blurFS, { tIn: { value: rtA.texture }, uStep: { value: new THREE.Vector2(0.002, 0) } });
    const blurV = pass(blurFS, { tIn: { value: rtB.texture }, uStep: { value: new THREE.Vector2(0, 0.002) } });
    const comp = pass(`
      uniform sampler2D tScene, tBloom, tAo; uniform vec2 uInvRes; uniform float uExposure, uBloomAmt, uAoAmt, uFxaa; varying vec2 vUv;
      float luma(vec3 c){ float l = dot(c, vec3(0.299, 0.587, 0.114)); return l / (1.0 + l); }   // HDR input: compress so FXAA thresholds hold
      void main(){
        // Fast FXAA edge smoothing + subtle architectural micro-sharpening
        vec3 cM = texture2D(tScene, vUv).rgb;
        vec3 cNW = texture2D(tScene, vUv + vec2(-1.0, -1.0) * uInvRes).rgb;
        vec3 cNE = texture2D(tScene, vUv + vec2( 1.0, -1.0) * uInvRes).rgb;
        vec3 cSW = texture2D(tScene, vUv + vec2(-1.0,  1.0) * uInvRes).rgb;
        vec3 cSE = texture2D(tScene, vUv + vec2( 1.0,  1.0) * uInvRes).rgb;
        float lNW = luma(cNW), lNE = luma(cNE), lSW = luma(cSW), lSE = luma(cSE), lM = luma(cM);
        float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
        float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
        vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
        float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
        float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
        dir = clamp(dir * rcpDirMin, vec2(-4.0), vec2(4.0)) * uInvRes;
        vec3 rgbA = 0.5 * (texture2D(tScene, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tScene, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
        vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tScene, vUv + dir * -0.5).rgb + texture2D(tScene, vUv + dir * 0.5).rgb);
        float lB = luma(rgbB);
        vec3 c = mix(cM, (lB < lMin || lB > lMax) ? rgbA : rgbB, uFxaa);
        // Subtle texture micro-clarity on non-edge interior detail
        vec3 blur4 = 0.25 * (cNW + cNE + cSW + cSE);
        c = max(c + (c - blur4) * 0.10, vec3(0.0));
        // Apply real-time Depth SSAO crevice shadowing
        float ao = mix(1.0, texture2D(tAo, vUv).r, uAoAmt * (1.0 - 0.55 * smoothstep(0.25, 1.4, dot(c, vec3(0.333)))));
        c = c * ao + texture2D(tBloom, vUv).rgb * uBloomAmt;
        // Exposure trim + natural lens vignette in linear light, then the renderer's own tone mapping and sRGB output
        vec2 d = vUv - 0.5;
        c *= uExposure * (1.0 - dot(d, d) * 0.11);
        gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, { tScene: { value: rtScene.texture }, tBloom: { value: rtA.texture }, tAo: { value: rtAoA.texture }, uInvRes: { value: new THREE.Vector2(1 / 1280, 1 / 800) }, uExposure: { value: 0.92 }, uBloomAmt: { value: 0.35 }, uAoAmt: { value: hasDepthTex ? 0.72 : 0.0 }, uFxaa: { value: 1 } });

    // ---- Still-camera refinement: when nothing moves, the picture keeps improving ----
    // Every extra frame shifts the camera by a fraction of a pixel, moves the sun inside its real disc (penumbras that
    // widen with distance) and, two frames out of three, lights the scene from one direction of the sky instead: the
    // average is the sky's true shadowed light under eaves, furniture and through windows, which no single frame has.
    const accOpts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: renderer.extensions.get('OES_texture_float_linear') && type === THREE.HalfFloatType ? THREE.FloatType : type, depthBuffer: false };
    const rtAcc = [new THREE.WebGLRenderTarget(1, 1, accOpts), new THREE.WebGLRenderTarget(1, 1, accOpts)];
    const blend = pass(`
      uniform sampler2D tNew, tOld, tAo; uniform float uK, uAoAmt; varying vec2 vUv;
      void main(){
        vec3 c = min(texture2D(tNew, vUv).rgb, vec3(16.0));
        c *= mix(1.0, texture2D(tAo, vUv).r, uAoAmt * (1.0 - 0.55 * smoothstep(0.25, 1.4, dot(c, vec3(0.333)))));
        gl_FragColor = vec4(mix(texture2D(tOld, vUv).rgb, c, uK), 1.0);
      }`, { tNew: { value: rtScene.texture }, tOld: { value: null }, tAo: { value: rtAoA.texture }, uK: { value: 1 }, uAoAmt: { value: 0 } });
    const bounce = new THREE.AmbientLight(0xffffff, 0);       // light the sunlit ground throws back while the sky is being sampled
    scene.add(bounce);
    const acc = { i: 0, cur: 0 }, V3 = new THREE.Vector3(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3();
    const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    return {
      target: rtScene,                           // the HDR target the scene renders into: compile HQ programs against it
      compile() {                                // the passes' own programs, against what each draws into (HDR or the screen)
        for (const p of [bright, blurH, comp, ...(hasDepthTex ? [ssao, aoBlurH] : [])]) { renderer.setRenderTarget(p === comp ? null : rtA); renderer.compile(p.scene, ortho); }
        renderer.setRenderTarget(null);
      },
      resize(w, h) {
        const pw = Math.max(1, Math.floor(w * renderer.getPixelRatio())), ph = Math.max(1, Math.floor(h * renderer.getPixelRatio()));
        rtScene.setSize(pw, ph);
        comp.u.uInvRes.value.set(1 / pw, 1 / ph);
        for (const t of rtAcc) if (t.width !== 1) t.setSize(pw, ph);
        acc.i = 0;
        const aw = Math.max(1, pw >> 1), ah = Math.max(1, ph >> 1);
        rtAoA.setSize(aw, ah); rtAoB.setSize(aw, ah);
        ssao.u.uRes.value.set(aw, ah);
        aoBlurH.u.uStep.value.set(1.25 / aw, 0);
        aoBlurV.u.uStep.value.set(0, 1.25 / ah);
        const bw = Math.max(1, pw >> 2), bh = Math.max(1, ph >> 2);
        rtA.setSize(bw, bh); rtB.setSize(bw, bh);
        blurH.u.uStep.value.set(1.35 / bw, 0);
        blurV.u.uStep.value.set(0, 1.35 / bh);
      },
      render(exposure, bloomAmt, thresh, aoAmt = 0.72) {
        acc.i = 0;
        drawScene(0.37);
        if (hasDepthTex) {
          renderer.setRenderTarget(rtAoB); renderer.render(aoBlurH.scene, ortho);
          renderer.setRenderTarget(rtAoA); renderer.render(aoBlurV.scene, ortho);
        }
        finish(rtScene.texture, exposure, bloomAmt, thresh, aoAmt, 1);
      },
      // One more sample of the still picture; plan: { base (sun, sky and bounce of apply()), day }
      refine(plan, exposure, bloomAmt, thresh, aoAmt) {
        if (rtAcc[0].width !== rtScene.width || rtAcc[0].height !== rtScene.height) for (const t of rtAcc) t.setSize(rtScene.width, rtScene.height);
        const i = acc.i, w = rtScene.width, h = rtScene.height, keep = { p: sun.position.clone(), i: sun.intensity, c: sun.color.clone(), h: hemi.intensity, r: sun.shadow.radius };
        if (!i) blendIn(1, aoAmt);                              // starts from the frame on screen, which fades as the samples come in
        const n = i + 1, u = halton(n, 2), v = halton(n, 3), dist = keep.p.distanceTo(sun.target.position);
        camera.setViewOffset(w, h, u - 0.5, v - 0.5, w, h);
        V3.copy(keep.p).sub(sun.target.position).normalize();
        if (plan.day) {
          hemi.intensity = 0;
          bounce.color.copy(plan.bounce); bounce.intensity = plan.bounceI;
          if (n % 3) {                                          // a direction of the sky, uniform over the dome
            const a = halton(n, 5) * Math.PI * 2, y = 0.07 + 0.93 * halton(n, 7), q = Math.sqrt(1 - y * y);
            V3.set(Math.cos(a) * q, y, Math.sin(a) * q);
            sun.color.copy(plan.sky); sun.intensity = plan.skyI * 1.5 * (1.25 - 0.5 * y);
            sun.shadow.radius = 5;
          } else sun.intensity = keep.i * 3;
        }
        if (!plan.day || n % 3 === 0) {                         // the sun's (or moon's) own disc: 0.27° of radius
          const a = halton(n, 5) * Math.PI * 2, q = Math.sqrt(halton(n, 7)) * 0.0066;
          T1.set(0, 1, 0).cross(V3).normalize(); T2.crossVectors(V3, T1);
          V3.addScaledVector(T1, Math.cos(a) * q).addScaledVector(T2, Math.sin(a) * q).normalize();
          sun.shadow.radius = 1.2;
        }
        sun.position.copy(sun.target.position).addScaledVector(V3, dist);
        renderer.shadowMap.needsUpdate ||= 'sun';               // the lamps have not moved: their maps stay (34)
        drawScene(fract(n * 0.61803));
        camera.clearViewOffset();
        sun.position.copy(keep.p); sun.intensity = keep.i; sun.color.copy(keep.c); hemi.intensity = keep.h; sun.shadow.radius = keep.r; bounce.intensity = 0;
        renderer.shadowMap.needsUpdate = 'sun';                 // the next ordinary frame needs its own shadow map back
        blendIn(1 / (i + 3), aoAmt * (plan.day ? 0.45 : 1));
        acc.i++;
        finish(rtAcc[acc.cur].texture, exposure, bloomAmt, thresh, 0, 0);
      },
    };
    function fract(x) { return x - Math.floor(x); }
    function drawScene(seed) {
      camera.layers.disable(LABEL_LAYER);
      renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
      if (!hasDepthTex) return;
      ssao.u.uSeed.value = seed;
      ssao.u.uProj.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]);
      for (const p of [ssao, aoBlurH, aoBlurV]) p.u.uNear.value = camera.near;      // 1ª Persona brings it closer
      renderer.setRenderTarget(rtAoA); renderer.render(ssao.scene, ortho);
    }
    function blendIn(k, aoAmt) {
      const to = 1 - acc.cur;
      blend.u.tOld.value = rtAcc[acc.cur].texture; blend.u.uK.value = k; blend.u.uAoAmt.value = hasDepthTex ? aoAmt : 0;
      renderer.setRenderTarget(rtAcc[to]); renderer.render(blend.scene, ortho);
      acc.cur = to;
    }
    function finish(tex, exposure, bloomAmt, thresh, aoAmt, fxaa) {
      bright.u.uPx.value.set(1 / rtScene.width, 1 / rtScene.height);
      bright.u.uThresh.value = thresh; bright.u.tIn.value = tex;
      renderer.setRenderTarget(rtA); renderer.render(bright.scene, ortho);
      for (let i = 0; i < 2; i++) {
        renderer.setRenderTarget(rtB); renderer.render(blurH.scene, ortho);
        renderer.setRenderTarget(rtA); renderer.render(blurV.scene, ortho);
      }
      comp.u.tScene.value = tex; comp.u.uFxaa.value = fxaa;
      comp.u.uExposure.value = exposure; comp.u.uBloomAmt.value = bloomAmt;
      comp.u.uAoAmt.value = hasDepthTex ? aoAmt : 0.0;
      renderer.setRenderTarget(null); renderer.render(comp.scene, ortho);
      // the labels alone, straight onto the screen as in 3D (no background, nothing cleared)
      if (!labelsShown()) return;
      const sky = scene.background;
      scene.background = null;
      scene.matrixWorldAutoUpdate = false;                     // current since the scene's own pass
      camera.layers.set(LABEL_LAYER);
      renderer.autoClear = false;
      const stale = renderer.shadowMap.needsUpdate;            // the labels cast nothing: leave a due shadow pass to the next frame
      renderer.shadowMap.needsUpdate = false;
      renderer.render(scene, camera);
      renderer.shadowMap.needsUpdate = stale;
      renderer.autoClear = scene.matrixWorldAutoUpdate = true;
      camera.layers.set(0);
      camera.layers.enable(LABEL_LAYER);
      scene.background = sky;
    }
  })();

  const hazeDay = new THREE.Fog(0xbcd9f0, 250, 4600);
  const hazeGold = new THREE.Fog(0xd8a07a, 200, 3400);
  const hazeNight = new THREE.Fog(0x132238, 180, 1400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb8b0a2, 0.62 * LU);
  const sun = new THREE.DirectionalLight(0xfff3df, 0.5 * LU);
  sun.target.position.set(0, 0, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(Math.min(CASA_QUALITY.texSize, maxTex));
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 75, bottom: -75, near: 1, far: 300 });
  sun.shadow.bias = 0;                        // the casters are back faces, so no bias is needed; with one the sun comes in under the walls
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2.5;
  scene.add(hemi, sun, sun.target);

