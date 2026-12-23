  const $ = id => document.getElementById(id);
  // ---- page config (shell.html <head>; tools/demo.py flips it for the public demo) -----------------------------
  // casa-id suffixes every localStorage key: two houses on one domain never share a saved view. casa-demo "1" is the
  // public demo (sales link and "Quiero el de mi casa" button), "0" a client's deliverable. casa-start "real" opens a
  // first visit in 3D from the street instead of the plan.
  const pageMeta = name => (document.querySelector(`meta[name="casa-${name}"]`) || {}).content || '';
  const CASA = { id: pageMeta('id') || 'casa', demo: pageMeta('demo') === '1', start: pageMeta('start') === 'real' ? 'real' : 'plan' };
  const storeKey = name => `casa-3d:${name}:${CASA.id}`;
  // Automated captures (check.py's ?run=, #snap=, #tour) take no saved view from this browser, no first-visit hint
  // and no frame-rate probe: every run starts from the same state.
  const AUTOMATED = /[?&]run=/.test(location.search) || /^#(snap=|tour)/.test(location.hash);
  const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (CASA.demo) {
    document.title = $('pageH1').textContent = 'Demo · Visor 3D de tu casa';
    for (const el of document.querySelectorAll('.demo-only')) el.hidden = false;
    // The plan of servicio.html that includes each button above Base (styles.css shows it as a small tag)
    const PLANS = { btnRenders: 'Plus', btnFpQuick: 'Plus', btnTour: 'Plus', btnHvacSim: 'Premium', btnElecPlan: 'Premium', btnRedPlan: 'Premium',
      btnAguaPlan: 'Premium', btnSolar: 'Premium', btnSegPlan: 'Premium', btnRecs: 'Premium', btnPared: 'Premium', btnAsk: 'Premium', btnXr: 'Premium', xrHint: 'Premium' };
    for (const [id, plan] of Object.entries(PLANS)) $(id).dataset.plan = plan;
  }
  // ---- Aviso: the viewer's one disclaimer; change the wording here only --------------------------------------
  // Every plan HUD (shell.html: <aside data-aviso="that panel's own caveat" data-calc="its inputs and standards">) shows
  // `short` under its header and, on "ver más", `full`, its caveat and «Con qué se calcula». The measure tool (33f) and
  // the inspector cards of an open plan (29) show `short`, the Guía tab `full` (#avisoFull) and the tour (35) `mini` over
  // the technical layers.
  const AVISO = {
    mini: 'Estimación orientativa · no reemplaza a profesionales matriculados',
    short: 'Estimación orientativa: puede tener errores. No es un proyecto ni reemplaza a profesionales matriculados.',
    full: 'Todo lo que muestra este visor (planos de instalaciones, cálculos, medidas y consumos) es siempre una '
      + 'estimación orientativa y puede contener errores u omisiones. No es un proyecto ni un cálculo certificado, y no reemplaza a '
      + 'los profesionales matriculados (arquitecto, ingeniero, electricista matriculado, sanitarista, gasista) ni las aprobaciones '
      + 'municipales o de las empresas de servicios. No construyas, compres ni contrates nada a partir de estos datos sin que un '
      + 'profesional los verifique.',
  };
  for (const hud of document.querySelectorAll('aside[data-aviso]')) {
    const d = document.createElement('details'), p = t => Object.assign(document.createElement('p'), { textContent: t });
    d.className = 'hud-note aviso';
    d.innerHTML = '<summary><span></span> <u>ver más</u></summary>';
    d.querySelector('span').textContent = '⚠️ ' + AVISO.short;
    d.append(p(AVISO.full), ...(hud.dataset.aviso ? [p(hud.dataset.aviso)] : []));
    if (hud.dataset.calc) {
      const c = p(' ' + hud.dataset.calc);
      c.prepend(Object.assign(document.createElement('b'), { textContent: 'Con qué se calcula:' }));
      d.append(c);
    }
    hud.firstElementChild.after(d);
  }
  $('avisoFull').textContent = AVISO.full;
  // One-line message at the top of the screen, with an optional action button. ms 0 keeps it until the action is taken.
  let noticeTimer = 0;
  function notice(text, action = '', onAction = null, ms = 6000) {
    const el = $('casaNotice'), btn = $('casaNoticeBtn');
    $('casaNoticeTxt').textContent = text;
    btn.hidden = !action;
    btn.textContent = action;
    btn.onclick = () => { el.hidden = true; onAction(); };
    el.hidden = false;
    clearTimeout(noticeTimer);
    if (ms) noticeTimer = setTimeout(() => { el.hidden = true; }, ms);
  }
  // ---- device quality tier: window.CASA_QUALITY is read by the rest of the viewer ----------------------------
  // Phones/tablets (UA-CH mobile, mobile UA, iPadOS, touch-only pointer) get 'medium' on big screens with >= 4 GB
  // and >= 4 cores, else 'low'. Desktops get 'high', 'medium' with <= 4 GB or <= 4 cores, 'low' with <= 2 GB or
  // <= 2 cores. WebGL 1 only caps 'high' at 'medium' (checked once the renderer exists). ?q=low|medium|high forces a tier.
  const qualityTier = tier => Object.assign({ tier }, {
    high:   { maxDpr: 2,   texSize: 4096, pointShadowBudget: 4, pbrRes: '2k', grassDensity: 1,    motionScale: 0.75 },
    medium: { maxDpr: 1.5, texSize: 2048, pointShadowBudget: 2, pbrRes: '1k', grassDensity: 0.5,  motionScale: 0.65 },
    low:    { maxDpr: 1,   texSize: 1024, pointShadowBudget: 0, pbrRes: '1k', grassDensity: 0.25, motionScale: 0.5 },
  }[tier]);
  const CASA_QUALITY = window.CASA_QUALITY = (() => {
    const nav = navigator, ua = nav.userAgent, mq = q => matchMedia(q).matches;
    const mobile = !!(nav.userAgentData && nav.userAgentData.mobile) || /Android|iPhone|iPad|iPod|Mobile/i.test(ua)
      || (nav.maxTouchPoints > 1 && /Macintosh/.test(ua)) || (mq('(pointer: coarse)') && !mq('(any-pointer: fine)'));
    const mem = nav.deviceMemory || 8, cores = nav.hardwareConcurrency || 8, side = Math.min(screen.width, screen.height);
    const forced = (new URLSearchParams(location.search).get('q') || '').toLowerCase();
    const tier = /^(low|medium|high)$/.test(forced) ? forced
      : mobile ? (side >= 700 && mem >= 4 && cores >= 4 ? 'medium' : 'low')
      : mem <= 2 || cores <= 2 ? 'low' : mem <= 4 || cores <= 4 ? 'medium' : 'high';
    return Object.assign(qualityTier(tier), { mobile, forced: tier === forced, hqAllowed: tier === forced || mem > 2 });
  })();
  // D: metres, x right / y down as on the sheet (y becomes world z).
  //   walls [x,y,w,d] · openings [x,y,w,d, sill, head, glazed, type] ("" = open span) · types {name, w, h}
  //   roof [x,y,w,d, bottom, top] · strokes [width, [x,y,...]] · texts [string, x, y, angle, height]
  //   site: lot [[x,y]...], streets [ax,ay,bx,by,nx,ny], grid {x0,y0,step,nx,ny,h[]} (ground relative to
  //   the floor), trees [x,y,kind, crown radius or 0], rocks [x,y], poles [x,y], north [x,y] unit vector
  const D = JSON.parse($('plan').textContent);
  const S = D.site, G = S.grid, H = D.height;
  const canvas = $('view');

  // Hex colours are sRGB swatches and the lighting maths is linear: three converts them (until 2026-12 they were used raw,
  // which washed every painted material out). setRGB() and the light colours built with it stay linear.
  THREE.ColorManagement.enabled = true;
  // Physical light units: r147's legacy mode scaled every punctual / hemisphere light by PI; LU restores that scale.
  const LU = Math.PI;
  // Each house PointLight stands in for a room's spread of downlights, not one bulb: keep the range-based falloff
  // the scene was lit with ((1 - d / distance) ^ decay) instead of inverse-square, which would hot-spot the ceilings.
  const patchChunk = (name, from, to) => {
    const src = THREE.ShaderChunk[name];
    if (!(typeof from === 'string' ? src.includes(from) : from.test(src))) console.warn(`Casa 3D: shader chunk ${name} changed, lighting patch skipped`);
    THREE.ShaderChunk[name] = src.replace(from, to);
  };
  patchChunk('lights_pars_begin', /float getDistanceAttenuation\([^]*?\n}\n/,
    'float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {\n' +
    '\tif ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );\n' +
    '\treturn 1.0;\n}\n');
  // Interior sky occlusion: the daylight probe grid stores in its spare 28th channel how enclosed each probe is
  // (1 inside rooms, 0.5 in the open galleries). Hemisphere light and sky IBL have no notion of walls, so indoors they
  // are dimmed by that factor and the probes' window light takes over: rooms darken away from their windows, and
  // what shines indoors reflects the light of the room instead of a blue sky.
  patchChunk('lightprobes_pars_fragment', 'uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];',
    'uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];\nfloat probeInterior = 0.0;\nvec3 probeSH[ 4 ];');
  patchChunk('lightprobes_pars_fragment', '\tvec3 c8 = s6.xyz;', '\tvec3 c8 = s6.xyz;\n\tprobeInterior = s6.w;\n\tprobeSH[ 0 ] = c0; probeSH[ 1 ] = c1; probeSH[ 2 ] = c2; probeSH[ 3 ] = c3;');
  patchChunk('lights_fragment_begin',
    'if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );',
    'if ( probeGrid == UNROLLED_LOOP_INDEX ) { vec3 gridIrradiance = getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ); irradiance = irradiance * ( 1.0 - 0.65 * probeInterior ) + gridIrradiance; }');
  patchChunk('lights_fragment_maps', '\t\t\tiblIrradiance += getIBLIrradiance( geometryNormal );',
    '\t\t\tiblIrradiance += getIBLIrradiance( geometryNormal );\n\t\t\t#if NUM_LIGHT_PROBE_GRIDS > 0\n\t\t\t\tiblIrradiance *= 1.0 - 0.65 * probeInterior;\n\t\t\t#endif');
  // With the hemisphere light at zero the sky's diffuse light is being sampled direction by direction (still-camera
  // refinement, 25): the diffuse half of the environment steps aside, its reflections stay.
  patchChunk('lights_fragment_maps', '#if NUM_LIGHT_PROBE_GRIDS > 0\n\t\t\t\tiblIrradiance',
    '#if NUM_HEMI_LIGHTS > 0\n\t\t\t\tif ( hemisphereLights[ 0 ].skyColor.b <= 0.0 ) iblIrradiance *= 0.0;\n\t\t\t#endif\n\t\t\t#if NUM_LIGHT_PROBE_GRIDS > 0\n\t\t\t\tiblIrradiance');
  // Tone curve: AgX (highlights desaturate like film instead of clipping) with a photographic contrast and saturation
  // grade in display space. 3D tone-maps in the materials and Realista in the final pass; both run this function.
  patchChunk('tonemapping_pars_fragment', 'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping( vec3 color ) {
      vec3 c = pow( AgXToneMapping( color ), vec3( 1.0 / 2.2 ) );
      c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.42 );
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      c = clamp( mix( vec3( l ), c, 1.22 ), 0.0, 1.0 );
      return pow( c, vec3( 2.2 ) );
    }`);
  patchChunk('lights_fragment_maps', '\tradiance += iblRadiance;',
    `\t#if NUM_LIGHT_PROBE_GRIDS > 0
\t\tif ( probeInterior > 0.0 ) {      // the same probe seen along the reflected ray: a polished top is brighter towards the window
\t\t\tvec3 roomR = transformNormalByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
\t\t\tvec3 roomL = max( probeSH[ 0 ] * 0.282095 + 0.488603 * ( probeSH[ 1 ] * roomR.y + probeSH[ 2 ] * roomR.z + probeSH[ 3 ] * roomR.x ), probeSH[ 0 ] * 0.12 );
\t\t\tiblRadiance = mix( iblRadiance, mix( roomL, irradiance * RECIPROCAL_PI, material.roughness * material.roughness ), 0.94 * probeInterior );
\t\t}
\t#endif
\tradiance += iblRadiance;`);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.body.classList.add('no-gl');         // styles.css hides the menu, the dock and the compass: nothing would answer
    $('error').hidden = false;
    return;
  }
  // A phone drops the WebGL context when the browser goes to the background or memory runs short: say so instead of
  // leaving a black screen. The saved view survives a reload, so a restored context simply reloads into a clean scene
  // (render targets, baked probes and the environment would otherwise have to be rebuilt one by one).
  canvas.addEventListener('webglcontextlost', () => notice('El 3D se pausó para liberar memoria.', 'Recargar', () => location.reload(), 0));
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  if (!renderer.capabilities.isWebGL2 && CASA_QUALITY.tier === 'high' && !CASA_QUALITY.forced) Object.assign(CASA_QUALITY, qualityTier('medium'));
  const fullDpr = () => Math.min(devicePixelRatio, CASA_QUALITY.maxDpr);
  renderer.setPixelRatio(fullDpr());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;            // r187: hardware-filtered PCF with shadow.radius (PCFSoft was removed)
  renderer.shadowMap.autoUpdate = false;         // the scene is static: apply() requests one shadow pass per state change, camera moves reuse the maps
  const maxTex = renderer.capabilities.maxTextureSize;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.12, 2500);

  // World origin = centre of the house, floor at y = 0.
  const [SW, SH] = D.sheet;
  const [X0, Z0, X1, Z1] = D.bbox;
  const world = new THREE.Group();
  world.position.set(-(X0 + X1) / 2, 0, -(Z0 + Z1) / 2);
  scene.add(world);
  const planView = new THREE.Group(), realView = new THREE.Group(), roofView = new THREE.Group(), shadowRoof = new THREE.Group(), tags = new THREE.Group(), roomTags = new THREE.Group();
  world.add(planView, realView, roofView, shadowRoof, tags, roomTags);
  const tagInfo = (obj, info) => { obj.userData.info = info; return obj; };
  const noPick = obj => { obj.traverse(c => { c.userData.noPick = true; }); return obj; };
  const addCast = (mesh, parent) => { mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };   // furniture: casts and receives

  // Fixed seeds: the scene looks the same on every load. Each module restarts the sequence with rng('<its name>'), so
  // a new rnd() call in one module never shifts what the modules after it generate (vegetation, neighbourhood, sky).
  let seed = 20261130;
  const rng = name => { seed = 20261130; for (let i = 0; i < name.length; i++) seed = (Math.imul(seed, 31) + name.charCodeAt(i)) >>> 0; };
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const pick = list => list[Math.floor(rnd() * list.length)];
  function sheet(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.round(w); c.height = Math.round(h);
    return [c, c.getContext('2d')];
  }
  function texture(c, repeat = false, colour = true) {
    const t = new THREE.CanvasTexture(c);
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  // scatter n translucent marks (rects or soft discs) over a canvas: cheap procedural grain / mottling
  function mottle(g, n, colours, size, alpha, soft = false) {
    const { width: w, height: h } = g.canvas;
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, s = size[0] + rnd() * (size[1] - size[0]);
      g.globalAlpha = alpha[0] + rnd() * (alpha[1] - alpha[0]);
      g.fillStyle = pick(colours);
      if (soft) { g.beginPath(); g.ellipse(x, y, s, s * (0.5 + rnd() * 0.5), rnd() * 3.14, 0, 6.283); g.fill(); }
      else g.fillRect(x, y, s, s * (0.4 + rnd()));
    }
    g.globalAlpha = 1;
  }
  function tile(size, base, paint, colour = true) {       // repeating procedural texture
    const [c, g] = sheet(size, size);
    g.fillStyle = base; g.fillRect(0, 0, size, size);
    paint(g, size);
    return texture(c, true, colour);
  }
  function toNormal(heightCanvas, strength = 2.4) {        // Sobel heightfield -> seamless tangent-space RGB normal map
    const w = heightCanvas.width, h = heightCanvas.height;
    const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const [nc, ng] = sheet(w, h), out = ng.createImageData(w, h), dst = out.data;
    const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
      const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      let nx = -dx * strength, ny = dy * strength, nz = 1, l = Math.sqrt(nx * nx + ny * ny + 1);   // hypot is far slower per pixel
      const o = (y * w + x) * 4;
      dst[o] = (nx / l * 0.5 + 0.5) * 255; dst[o + 1] = (ny / l * 0.5 + 0.5) * 255; dst[o + 2] = (nz / l * 0.5 + 0.5) * 255; dst[o + 3] = 255;
    }
    ng.putImageData(out, 0, 0);
    return texture(nc, true, false);
  }

