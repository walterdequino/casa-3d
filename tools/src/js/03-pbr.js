  // Real CC0 photographic PBR sets (Poly Haven + ambientCG; sources and authors in textures/CREDITS.md), fetched from
  // textures/pbr/ with a real progress callback. 2K maps, 1K when the quality tier asks for it. A map that cannot be
  // fetched (offline, file://) leaves its material on the procedural textures.
  let pbrReal = null, pbrReady = false, pbrLoadingPromise = null, terrainDetailUniform = null, pbrActive = false;
  const PBR_LABELS = {
    stone: 'Piedra serrana', stucco: 'Revoque exterior', deck: 'Madera lapacho',
    timber: 'Madera pérgola', concrete: 'Hormigón visto',
    floor: 'Porcelanato gris 60 × 120', roof: 'Chapa cubierta', bark: 'Corteza árboles', cobble: 'Adoquines rampa', paver: 'Adoquines calle',
    walnut: 'Nogal', marble: 'Mármol Calacatta', fabric: 'Tapizado bouclé', linen: 'Lino', carpet: 'Alfombra', metal: 'Acero cepillado'
  };
  const PBR_SETS = {                   // set -> maps loaded: d albedo (sRGB), n normal (OpenGL), r roughness
    stone: 'dnr', stucco: 'dnr', deck: 'dnr', concrete: 'dn', floor: 'd', roof: 'dnr', bark: 'dn',
    cobble: 'dnr', paver: CASA_QUALITY.tier === 'high' ? 'dn' : 'd', timber: 'dnr', walnut: 'dn', marble: 'dr', fabric: 'dnr', linen: 'dn', carpet: 'dn', metal: 'nr'
  };
  const WOOD_TILE = [1.8, 1.8], MARBLE_TILE = 2.0;          // metres the veneer (across x along the grain) and the slab photos span (UVs: 22b-acabado.js)
  function decodeTexAsync(uri, isColor) {
    if (!uri) return Promise.resolve(null);
    return new Promise(resolve => {
      const img = new Image();
      const finish = () => {
        const tex = new THREE.Texture(img);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      };
      img.onload = () => {
        if (typeof img.decode === 'function') img.decode().then(finish, finish);
        else finish();
      };
      img.onerror = () => resolve(null);
      img.src = uri;
    });
  }
  const PBR_SMALL = new Set(['bark', 'fabric', 'linen', 'metal']);   // small or far objects, or small tiles: 1K is enough
  const TEX_V = '?v=__TEX_V__';        // hash of textures/ (build.py): a browser never pairs this code with the files it kept from an older version
  const pbrUrl = (k, ch) => `textures/pbr/${k}_${ch}_${PBR_SMALL.has(k) || (window.CASA_QUALITY && window.CASA_QUALITY.pbrRes === '1k') ? '1k' : '2k'}.${ch === 'r' ? 'jpg' : 'webp'}${TEX_V}`;
  const fetchPbr = (k, ch) => fetch(pbrUrl(k, ch))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
      .then(bmp => {                        // decoded off the main thread: the GPU upload is a plain copy
        const tex = new THREE.Texture(bmp);
        tex.flipY = false;                  // flipped by the decoder
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        if (ch === 'd') tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      }, () => {
        const u = URL.createObjectURL(b);   // no ImageBitmap options: decode through a same-origin blob: image
        return decodeTexAsync(u, ch === 'd').finally(() => URL.revokeObjectURL(u));
      }))
    .catch(() => null);
  function loadRealPbrAsync(onProgress) {
    if (pbrReady && pbrReal) {
      if (onProgress) onProgress(1, 1, 'Texturas PBR en caché');
      return Promise.resolve(pbrReal);
    }
    if (pbrLoadingPromise) return pbrLoadingPromise;
    pbrLoadingPromise = (async () => {
      const jobs = [];
      const out = {};
      for (const [k, chans] of Object.entries(PBR_SETS)) {
        out[k] = { d: null, n: null, r: null };
        for (const ch of chans) jobs.push({ k, ch });
      }
      const total = Math.max(1, jobs.length);
      let done = 0, failed = 0;
      await Promise.all(jobs.map(async j => {
        out[j.k][j.ch] = await fetchPbr(j.k, j.ch);
        if (!out[j.k][j.ch]) failed++;
        done++;
        if (onProgress) onProgress(done, total, `Cargando ${PBR_LABELS[j.k] || j.k} (${done}/${total})`);
      }));
      if (failed) showFxNotice();
      for (const [k, n] of [['fabric', 4], ['linen', 3.7], ['carpet', 0.588]]) for (const t of Object.values(out[k])) if (t) t.repeat.set(n, n);   // tiles of 0.25, 0.27 and 1.70 m on UVs in metres
      if (out.floor.d) out.floor.d = floorTileTex(out.floor.d);
      pbrReal = out;
      pbrReady = true;
      return pbrReal;
    })();
    return pbrLoadingPromise;
  }
  function loadRealPbr() {
    return pbrReal;
  }
  // The floor photo is a random-ashlar set of small slabs. A 2:1 window inside its largest slab (no joints) is turned
  // upright into the same 512 x 1024 / repeat (1, 0.5) layout as the procedural tile, so Realista gets photographic stone
  // in true 60 x 120 tiles with the same ~2 mm joint; relief and roughness stay on the procedural tile maps.
  function floorTileTex(src) {
    const img = src.image, iw = img.width, ih = img.height, [c, g] = sheet(512, 1024);
    const y = src.flipY ? 0.2285 : 1 - 0.2285 - 0.196;     // the ImageBitmap path decodes the photo upside down
    g.setTransform(0, 1, -1, 0, 512, 0);                    // 90° turn: the slab's long side runs along v
    g.drawImage(img, iw * 0.068, ih * y, iw * 0.392, ih * 0.196, 0, 0, 1024, 512);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = '#5a5a5a'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 511, 1023);
    if (img.close) img.close();
    const t = texture(c, true, true);
    t.repeat.set(1, 0.5);
    return t;
  }
  // Materials built on the shared procedural marble / dark woodgrain, the boucle upholstery and bare metals take the
  // matching photographic set in Realista; their own colour, roughness and repeat stay, and leaving Realista restores the originals.
  let pbrSwaps = null;
  const FINISHES = {};                             // materials with finishes to choose: { fronts, worktop, tvWall, skirting } (13, 14, 22c)
  const floorTint = new THREE.Color(1, 1, 1);      // the porcelain's finish (29d)
  function linMean(img) {                       // mean linear colour of a procedural canvas
    const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, s = [0, 0, 0];
    const lin = Float64Array.from({ length: 256 }, (_, v) => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) s[c] += lin[d[i + c]];
    return s.map(v => v / (d.length / 4));
  }
  // A colour on the shared dark woodgrain is the wood's own swatch: the grain only modulates it (dividing by its mean). And
  // nothing painted is blacker than about 3 % reflectance; darker swatches read as holes, not as black furniture.
  function groundTints() {
    const k = linMean(doorWoodTex.image), seen = new Set();
    scene.traverse(o => {
      for (const m of [].concat(o.material || [])) {
        if (seen.has(m) || !m.isMeshStandardMaterial || m.transparent) continue;
        seen.add(m);
        const wood = m.map === doorWoodTex, c = m.color, l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
        const hi = Math.max(c.r, c.g, c.b);
        if ((m === doorMetalMat || !m.map) && l < 0.06 && hi - Math.min(c.r, c.g, c.b) < 0.45 * hi) c.setRGB(c.r + (l - c.r) * 0.75, c.g + (l - c.g) * 0.75, c.b + (l - c.b) * 0.75);     // black and graphite paint, not navy
        if ((wood || !m.map) && m.metalness < 0.9 && l < 0.03) c.addScalar(0.03 - l);
        if (wood) {
          const g = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, d = v => (v + (g - v) * 0.30) * 1.10;     // walnut is browner than its swatch once lit by warm light
          c.setRGB(0.93 * d(c.r) / k[0], 1.02 * d(c.g) / k[1], 0.93 * d(c.b) / k[2]);
          m.normalScale.multiplyScalar(0.35);                 // satin varnish, not bark
        }
      }
    });
  }
  function collectPbrSwaps() {
    const list = [], seen = new Set();
    scene.traverse(o => {
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        if (seen.has(m) || !m.isMeshStandardMaterial) continue;
        seen.add(m);
        const f = m.userData.finish, set = f ? f.set : m.map === marbleTex ? 'marble' : m.map === doorWoodTex ? 'walnut' : m.userData.pbr
          || (m.metalness >= 0.6 && !m.map && !m.normalMap && !m.transparent ? 'metal' : null);
        if (set) list.push({ m, set, map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, color: m.color.clone(), tex: null, tint: f && f.tint });
      }
    });
    return list;
  }
  function swapPbr(sw, P) {
    const m = sw.m, S = P && P[sw.set];
    if (S && !sw.tex) {
      const rep = sw.map && (sw.map.repeat.x !== 1 || sw.map.repeat.y !== 1) ? sw.map.repeat : null;
      const own = t => { if (!t || !rep) return t; const c = t.clone(); c.repeat.copy(rep); return c; };
      sw.tex = { d: own(S.d), n: own(S.n), r: own(S.r) };
      if (/fabric|linen|carpet/.test(sw.set) && S.d) {   // tint the neutral cloth (linear mean 0.5) to the material's own colour
        const mean = sw.map ? linMean(sw.map.image) : [1, 1, 1];
        sw.tint = new THREE.Color(mean[0] * 2 * sw.color.r, mean[1] * 2 * sw.color.g, mean[2] * 2 * sw.color.b);
      }
    }
    if (S && sw.set === 'walnut' && !sw.tint) {
      const k = linMean(doorWoodTex.image), h = [0.2556, 0.1433, 0.0817];      // means of the drawn grain and of walnut_d
      sw.tint = new THREE.Color(sw.color.r * k[0] / h[0], sw.color.g * k[1] / h[1], sw.color.b * k[2] / h[2]);
    }
    const T = S ? sw.tex : null, slots = `${!!m.map}${!!m.normalMap}${!!m.roughnessMap}`;
    m.map = T && T.d || sw.map;
    m.normalMap = T && T.n || sw.normalMap;
    m.roughnessMap = T && T.r || sw.roughnessMap;
    m.color.copy(T && sw.tint || sw.color);
    if (sw.set === 'metal' && !sw.normalMap) m.normalScale.setScalar(0.2);
    if (slots !== `${!!m.map}${!!m.normalMap}${!!m.roughnessMap}`) m.needsUpdate = true;
  }
  // Another finish for one material, live (29d-terminaciones.js). f: { color, roughness, map, normalMap } is how it looks on
  // the procedural textures; { set, tint } the photographic set it takes in Realista, brought the first time it is asked for.
  const EXTRA_REPEAT = { ash: 1.8, travertine: MARBLE_TILE / 1.2 };      // their photos are 1 m and 1.2 m wide, on the UVs of 22b
  async function refinish(m, f) {
    const sw = pbrSwaps && pbrSwaps.find(q => q.m === m);
    if (sw && pbrActive) swapPbr(sw, null);
    const slots = `${!!m.map}${!!m.normalMap}`;
    Object.assign(m, { map: f.map, normalMap: f.normalMap, roughness: f.roughness });
    m.color.copy(f.color);
    if (slots !== `${!!m.map}${!!m.normalMap}`) m.needsUpdate = true;
    m.userData.finish = f;
    if (!sw) return;                                         // Realista has not been opened yet: collectPbrSwaps() reads it from the material
    Object.assign(sw, { set: f.set, map: m.map, normalMap: m.normalMap, color: m.color.clone(), tex: null, tint: f.tint || null });
    if (!pbrActive) return;
    await needPbr(f.set);
    if (pbrActive && m.userData.finish === f) swapPbr(sw, pbrReal);
  }
  async function needPbr(set) {
    if (!EXTRA_REPEAT[set] || pbrReal[set]) return;
    const d = await fetchPbr(set, 'd');
    if (d) d.repeat.setScalar(EXTRA_REPEAT[set]);
    pbrReal[set] = { d, n: null, r: null };
  }
  function syncPbrMaterials(useReal) {
    const ready = !!(useReal && pbrReady && pbrReal);
    if (ready === pbrActive) return;
    pbrActive = ready;
    const P = ready ? pbrReal : null;
    if (ready && !pbrSwaps) pbrSwaps = collectPbrSwaps();
    if (pbrSwaps) for (const sw of pbrSwaps) {
      if (P && EXTRA_REPEAT[sw.set] && !P[sw.set]) needPbr(sw.set).then(() => { if (pbrActive) { swapPbr(sw, pbrReal); render(); } });
      else swapPbr(sw, P);
    }
    const ok = k => P && P[k] && P[k].d;
    // Stone (basamento, lavadero, front wall, columns, terraces)
    if (ok('stone')) stoneMat.color.setRGB(0.80, 0.93, 1.25); else stoneMat.color.setRGB(0.85, 0.88, 0.95);   // greyer: sierra granite
    stoneMat.map = ok('stone') ? P.stone.d : stoneTex;
    stoneMat.normalMap = ok('stone') ? P.stone.n : stoneNorm;
    stoneMat.roughnessMap = ok('stone') ? P.stone.r : stoneRough;
    stoneMat.normalScale.set(ready ? 1.35 : 1.3, ready ? 1.35 : 1.3);
    stoneMat.roughness = ready ? 0.90 : 0.95;
    stoneMat.needsUpdate = true;
    // Deck wood
    if (ok('deck')) deckMat.color.setRGB(0.95, 1.85, 4.6); else deckMat.color.set(0xffffff);      // sun-bleached lapacho
    deckMat.map = ok('deck') ? P.deck.d : woodTex;
    deckMat.normalMap = ok('deck') ? P.deck.n : woodNorm;
    deckMat.roughnessMap = ok('deck') ? P.deck.r : woodRough;
    deckMat.normalScale.set(ready ? 0.9 : 0.7, ready ? 0.9 : 0.7);
    deckMat.roughness = ready ? 0.82 : 0.9;
    deckMat.needsUpdate = true;
    // Dark timber (pergola)
    for (const [m, c] of [[pergMat, 0x4b3524]]) {
      if (ok('timber')) m.color.setRGB(0.80, 1.5, 1.7);         // the photo is redder than lapacho
      else m.color.set(c);
      m.map = ok('timber') ? P.timber.d : null;
      m.normalMap = ok('timber') ? P.timber.n : null;
      m.roughnessMap = ok('timber') ? P.timber.r : null;
      m.normalScale = new THREE.Vector2(0.75, 0.75);
      m.roughness = ok('timber') ? 0.78 : 0.7;
      m.needsUpdate = true;
    }
    // Interior / gallery porcelain floor, 60 x 120 satin-matte neutral grey. The photo slab averages ~23 % linear albedo
    // (the old Realista floor ~24 %): the 0.74 gain takes it to ~17 %, the same ~30 % darkening as the procedural tile.
    floorMat.map = ok('floor') ? P.floor.d : tileTex;
    floorMat.color.setScalar(ok('floor') ? 0.74 : 1).multiply(floorTint);
    floorMat.normalScale.set(ready ? 0.45 : 0.50, ready ? 0.45 : 0.50);
    floorMat.roughness = ready ? 0.66 : 0.72;
    floorMat.envMapIntensity = ready ? 0.62 : 0.58;
    floorMat.needsUpdate = true;
    // Black trapezoidal sheet-metal roof
    roofMat.color.set(ok('roof') ? 0xffffff : 0x1a1b1e);
    roofMat.map = ok('roof') ? P.roof.d : ribTex;
    roofMat.normalMap = ok('roof') ? P.roof.n : ribNorm;
    roofMat.roughnessMap = ok('roof') ? P.roof.r : null;
    roofMat.normalScale.set(ready ? 1.15 : 0.9, ready ? 1.15 : 0.9);
    roofMat.roughness = ready ? 0.55 : 0.42;
    roofMat.needsUpdate = true;
    // Concrete (coping, slab edges, steps)
    if (ok('concrete')) concMat.color.setRGB(0.72, 0.75, 0.86); else concMat.color.set(0xbdb8ad);
    concMat.map = ok('concrete') ? P.concrete.d : stuccoTex;
    concMat.normalMap = ok('concrete') ? P.concrete.n : null;
    concMat.normalScale = new THREE.Vector2(0.65, 0.65);
    concMat.needsUpdate = true;
    // Tree bark
    barkMat.map = ok('bark') ? P.bark.d : barkTex;
    barkMat.normalMap = ok('bark') ? P.bark.n : null;
    barkMat.normalScale = new THREE.Vector2(1.0, 1.0);
    barkMat.needsUpdate = true;
    // Cobblestone driveway ("adoquines / adoquinado")
    cobbleMat.map = ok('cobble') ? P.cobble.d : cobbleTex;
    cobbleMat.normalMap = ok('cobble') ? P.cobble.n : cobbleNorm;
    cobbleMat.roughnessMap = ok('cobble') ? P.cobble.r : null;
    cobbleMat.normalScale.set(ready ? 1.25 : 1.0, ready ? 1.25 : 1.0);
    cobbleMat.roughness = ready ? 0.86 : 0.88;
    cobbleMat.needsUpdate = true;
    // Street pavers: the photo dresses each piece the street's shader lays out (06b)
    streetPhoto(ok('paver') ? P.paver : null);
  }
