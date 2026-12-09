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

    const pmrem = new THREE.PMREMGenerator(renderer);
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
    pmrem.dispose();
  }
  // ---- Photographic HDRI sky light for Realista / HD (Poly Haven CC0 "pure sky" HDRIs in textures/hdri) ----
  // Day and golden-hour image-based lighting and reflections. The sun is clipped out of the HDRI (the DirectionalLight
  // already is the sun) and the sky is turned so its bright side follows the real solar azimuth. Its brightness is
  // matched to the painted sky it replaces, which keeps lighting the scene until it loads, or for good when offline.
  // The day sky (~1.4 MB, more than the whole viewer) loads the first time Realista is drawn, never in Plano; the low tier
  // keeps the painted sky until HD. The golden-hour one (another ~1.2 MB) the first time the sun gets that low. apply()
  // asks for both, and the painted sky lights the scene until they arrive.
  const hdri = { day: null, gold: null, failed: false, loading: {} };
  function loadHdriEnv(which = 'day') {
    if (hdri.loading[which]) return hdri.loading[which];
    const one = async (file, paintedEnvSky) => {
      const t = await new THREE.HDRLoader().setDataType(THREE.HalfFloatType).loadAsync('textures/hdri/' + file);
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
      const pm = new THREE.PMREMGenerator(renderer);
      const env = pm.fromEquirectangular(t).texture;
      pm.dispose();
      t.dispose();
      // painted sky's mean green (linear) vs the clipped HDRI's: same overall sky brightness, real light distribution
      const g = paintedEnvSky.image.getContext('2d').getImageData(0, 0, paintedEnvSky.image.width, paintedEnvSky.image.height / 2).data;
      let ref = 0;
      for (let i = 0; i < g.length; i += 28) ref += Math.pow(g[i + 1] / 255, 2.2);
      ref /= g.length / 28;
      return { env, sunAz, sunEl: (0.5 - (py + 0.5) / h) * Math.PI, scale: ref / (sum / (d.length / 56)) };
    };
    const job = which === 'gold' ? one('kloppenheim_06_puresky_1k.hdr', skyGold) : one('kloofendal_48d_partly_cloudy_puresky_1k.hdr', skyDay);
    return hdri.loading[which] = job.then(sky => { hdri[which] = sky; if ($('real').checked) apply(); })
      .catch(() => { hdri.failed = true; showFxNotice(); });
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
      uniforms: { uSun: { value: new THREE.Vector3(0, 0.6, -0.8) }, uSunEl: { value: 0.7 }, uMoon: { value: MOON_DIR.clone() } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uSun; uniform float uSunEl; uniform vec3 uMoon; varying vec3 vDir;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
        }
        float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a * noise(p); p *= 2.07; a *= 0.5; } return v; }
        void main(){
          vec3 d = normalize(vDir);
          float h = max(d.y, 0.0);
          float dayT = smoothstep(-0.06, 0.28, uSunEl);
          float goldT = smoothstep(-0.08, 0.06, uSunEl) * (1.0 - smoothstep(0.10, 0.34, uSunEl));
          float nightT = 1.0 - smoothstep(-0.06, 0.14, uSunEl);
          // Zenith & horizon atmospheric palette across night -> golden hour -> bright sierra day
          vec3 zenDay = vec3(0.09, 0.28, 0.68), horDay = vec3(0.62, 0.79, 0.94);
          vec3 zenGold = vec3(0.08, 0.14, 0.34), horGold = vec3(0.95, 0.52, 0.25);
          vec3 zenNight = vec3(0.010, 0.022, 0.062), horNight = vec3(0.055, 0.098, 0.185);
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
            float haloM = pow(cosM, 10.0) * 0.16 + pow(cosM, 110.0) * 0.55;
            float discM = smoothstep(0.9989, 0.99935, cosM);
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
          // Distant Cordobesa sierras silhouette + distant hillside neighborhood lights at night
          float ang = atan(d.z, d.x);
          float r1 = 0.048 + 0.022 * (0.55 * sin(ang * 3.0 + 1.3) + 0.3 * sin(ang * 7.0 + 2.7) + 0.15 * sin(ang * 17.0 + 4.3));
          float r2 = 0.024 + 0.012 * (0.55 * sin(ang * 3.0 + 4.1) + 0.3 * sin(ang * 7.0 + 8.6) + 0.15 * sin(ang * 17.0 + 13.5));
          vec3 m1 = mix(mix(vec3(0.022, 0.042, 0.082), vec3(0.38, 0.48, 0.58), dayT), vec3(0.32, 0.24, 0.28), goldT);
          vec3 m2 = mix(mix(vec3(0.012, 0.024, 0.048), vec3(0.28, 0.38, 0.34), dayT), vec3(0.20, 0.16, 0.18), goldT);
          if (d.y < r1) col = mix(col, m1, smoothstep(r1, r1 - 0.004, d.y));
          if (d.y < r2) col = mix(col, m2, smoothstep(r2, r2 - 0.003, d.y));
          if (nightT > 0.05 && d.y > -0.006 && d.y < r2 * 0.85) {
            vec2 tg = vec2(ang * 180.0, d.y * 420.0), tid = floor(tg), tf = fract(tg) - 0.5;
            float rt = hash(tid + 73.1);
            float town = smoothstep(0.18, 0.03, length(tf)) * step(0.958, rt);
            col += mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.88, 0.62), hash(tid + 11.7)) * town * nightT * 1.4;
          }
          if (d.y < 0.0) col = mix(m2, mix(vec3(0.01, 0.015, 0.025), vec3(0.24, 0.27, 0.18), dayT), smoothstep(0.0, -0.18, d.y));
          gl_FragColor = vec4(col, 1.0);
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
    const rtScene = new THREE.WebGLRenderTarget(1, 1, opts);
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
    const ssao = pass(`
      uniform sampler2D tDepth; uniform vec2 uRes; uniform float uNear, uFar; varying vec2 vUv;
      float linZ(vec2 uv){
        float d = texture2D(tDepth, clamp(uv, vec2(0.001), vec2(0.999))).x;
        float z = d * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
      }
      void main(){
        float z0 = linZ(vUv);
        if (z0 > 260.0) { gl_FragColor = vec4(1.0); return; }
        // World-space ~0.55 m radius projected to screen space
        float radPx = clamp(24.0 / max(z0, 1.2), 2.5, 22.0);
        vec2 px = radPx / uRes;
        float ang0 = fract(sin(dot(floor(vUv * uRes), vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
        float occ = 0.0;
        float range = clamp(z0 * 0.085, 0.22, 1.85);
        for (int i = 0; i < 12; i++) {
          float fi = float(i);
          float a = ang0 + fi * 2.3999632;
          float r = sqrt((fi + 0.5) / 12.0);
          vec2 off = vec2(cos(a), sin(a)) * px * r;
          float zs = linZ(vUv + off);
          float dz = z0 - zs;
          float w = smoothstep(range, range * 0.12, abs(dz));
          occ += step(0.015 + z0 * 0.0022, dz) * w;
        }
        float ao = clamp(1.0 - (occ / 12.0) * 0.92, 0.50, 1.0);
        gl_FragColor = vec4(ao, ao, ao, 1.0);
      }`, { tDepth: { value: rtScene.depthTexture }, uRes: { value: new THREE.Vector2(640, 400) }, uNear: { value: camera.near }, uFar: { value: camera.far } });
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
      uniform sampler2D tIn; uniform float uThresh; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tIn, vUv).rgb;
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float soft = smoothstep(uThresh, uThresh + 0.45, lum);
        gl_FragColor = vec4(c * soft, 1.0);
      }`, { tIn: { value: rtScene.texture }, uThresh: { value: 0.85 } });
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
      uniform sampler2D tScene, tBloom, tAo; uniform vec2 uInvRes; uniform float uExposure, uBloomAmt, uAoAmt; varying vec2 vUv;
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
        vec3 c = (lB < lMin || lB > lMax) ? rgbA : rgbB;
        // Subtle texture micro-clarity on non-edge interior detail
        vec3 blur4 = 0.25 * (cNW + cNE + cSW + cSE);
        c += (c - blur4) * 0.14;
        // Apply real-time Depth SSAO crevice shadowing
        float ao = mix(1.0, texture2D(tAo, vUv).r, uAoAmt);
        c = c * ao + texture2D(tBloom, vUv).rgb * uBloomAmt;
        // Exposure trim + natural lens vignette in linear light, then the renderer's own tone mapping and sRGB output
        vec2 d = vUv - 0.5;
        c *= uExposure * (1.0 - dot(d, d) * 0.11);
        gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, { tScene: { value: rtScene.texture }, tBloom: { value: rtA.texture }, tAo: { value: rtAoA.texture }, uInvRes: { value: new THREE.Vector2(1 / 1280, 1 / 800) }, uExposure: { value: 0.92 }, uBloomAmt: { value: 0.35 }, uAoAmt: { value: hasDepthTex ? 0.72 : 0.0 } });
    return {
      target: rtScene,                           // the HDR target the scene renders into: compile HQ programs against it
      resize(w, h) {
        const pw = Math.max(1, Math.floor(w * renderer.getPixelRatio())), ph = Math.max(1, Math.floor(h * renderer.getPixelRatio()));
        rtScene.setSize(pw, ph);
        comp.u.uInvRes.value.set(1 / pw, 1 / ph);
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
        camera.layers.disable(LABEL_LAYER);
        renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
        if (hasDepthTex) {
          renderer.setRenderTarget(rtAoA); renderer.render(ssao.scene, ortho);
          renderer.setRenderTarget(rtAoB); renderer.render(aoBlurH.scene, ortho);
          renderer.setRenderTarget(rtAoA); renderer.render(aoBlurV.scene, ortho);
        }
        bright.u.uThresh.value = thresh;
        renderer.setRenderTarget(rtA); renderer.render(bright.scene, ortho);
        for (let i = 0; i < 2; i++) {
          renderer.setRenderTarget(rtB); renderer.render(blurH.scene, ortho);
          renderer.setRenderTarget(rtA); renderer.render(blurV.scene, ortho);
        }
        comp.u.uExposure.value = exposure; comp.u.uBloomAmt.value = bloomAmt;
        comp.u.uAoAmt.value = hasDepthTex ? aoAmt : 0.0;
        renderer.setRenderTarget(null); renderer.render(comp.scene, ortho);
        // the labels alone, straight onto the screen as in Realista (no background, nothing cleared)
        const sky = scene.background;
        scene.background = null;
        camera.layers.set(LABEL_LAYER);
        renderer.autoClear = false;
        renderer.render(scene, camera);
        renderer.autoClear = true;
        camera.layers.set(0);
        camera.layers.enable(LABEL_LAYER);
        scene.background = sky;
      }
    };
  })();

  const hazeDay = new THREE.Fog(0xbcd9f0, 260, 2000);
  const hazeGold = new THREE.Fog(0xd8a07a, 220, 1700);
  const hazeNight = new THREE.Fog(0x132238, 180, 1400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb8b0a2, 0.62 * LU);
  const sun = new THREE.DirectionalLight(0xfff3df, 0.5 * LU);
  sun.target.position.set(0, 0, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(Math.min(CASA_QUALITY.texSize, maxTex));
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 75, bottom: -75, near: 1, far: 300 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 2.5;
  scene.add(hemi, sun, sun.target);

