  // Real CC0 photographic PBR sets (Poly Haven + ambientCG; sources and authors in textures/CREDITS.md), fetched from
  // textures/pbr/ with a real progress callback. 2K maps, 1K when the quality tier asks for it. A map that cannot be
  // fetched (offline, file://) leaves its material on the procedural textures.
  let pbrReal = null, pbrReady = false, pbrLoadingPromise = null, terrainDetailUniform = null, pbrActive = false;
  const PBR_LABELS = {
    stone: 'Piedra serrana', stucco: 'Revoque exterior', deck: 'Madera lapacho',
    timber: 'Madera pérgola', grass: 'Césped terreno', concrete: 'Hormigón visto',
    floor: 'Porcelanato gris 60 × 120', roof: 'Chapa cubierta', bark: 'Corteza árboles', cobble: 'Adoquines rampa',
    walnut: 'Nogal', marble: 'Mármol Calacatta', fabric: 'Tapizado bouclé', metal: 'Acero cepillado'
  };
  const PBR_SETS = {                   // set -> maps loaded: d albedo (sRGB), n normal (OpenGL), r roughness
    stone: 'dnr', stucco: 'dnr', deck: 'dnr', grass: 'd', concrete: 'dn', floor: 'd', roof: 'dnr', bark: 'dn',
    cobble: 'dnr', timber: 'dnr', walnut: 'd', marble: 'dr', fabric: 'dnr', metal: 'nr'
  };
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
  function loadRealPbrAsync(onProgress) {
    if (pbrReady && pbrReal) {
      if (onProgress) onProgress(1, 1, 'Texturas PBR en caché');
      return Promise.resolve(pbrReal);
    }
    if (pbrLoadingPromise) return pbrLoadingPromise;
    pbrLoadingPromise = (async () => {
      const res = window.CASA_QUALITY && window.CASA_QUALITY.pbrRes === '1k' ? '1k' : '2k';
      const SMALL = new Set(['bark', 'marble', 'fabric', 'metal']);   // small or far objects: 1K is enough (6 MB less on 2K)
      const jobs = [];
      const out = {};
      for (const [k, chans] of Object.entries(PBR_SETS)) {
        out[k] = { d: null, n: null, r: null };
        for (const ch of chans) jobs.push({ k, ch, url: `textures/pbr/${k}_${ch}_${SMALL.has(k) ? '1k' : res}.${ch === 'r' ? 'jpg' : 'webp'}` });
      }
      const fetchTex = j => fetch(j.url)
        .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
          .then(bmp => {                        // decoded off the main thread: the GPU upload is a plain copy
            const tex = new THREE.Texture(bmp);
            tex.flipY = false;                  // flipped by the decoder
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            if (j.ch === 'd') tex.colorSpace = THREE.SRGBColorSpace;
            tex.needsUpdate = true;
            return tex;
          }, () => {
            const u = URL.createObjectURL(b);   // no ImageBitmap options: decode through a same-origin blob: image
            return decodeTexAsync(u, j.ch === 'd').finally(() => URL.revokeObjectURL(u));
          }))
        .catch(() => null);
      const total = Math.max(1, jobs.length);
      let done = 0, failed = 0;
      const BATCH = 4;
      for (let i = 0; i < jobs.length; i += BATCH) {
        const slice = jobs.slice(i, i + BATCH);
        await Promise.all(slice.map(async j => {
          out[j.k][j.ch] = await fetchTex(j);
          if (!out[j.k][j.ch]) failed++;
          done++;
          if (onProgress) onProgress(done, total, `Cargando ${PBR_LABELS[j.k] || j.k} (${done}/${total})`);
        }));
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      }
      if (failed) showFxNotice();
      const W = out.walnut, T = out.timber;       // walnut reuses the timber relief, turned so the grain runs along V
      if (W.d && T.n) {
        W.n = T.n.clone();
        for (const t of [W.d, W.n]) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }
      }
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
  // upright into the same 512 x 1024 / repeat (1, 0.5) layout as the procedural tile, so HD gets photographic stone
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
  // matching photographic set in HD; their own colour, roughness and repeat stay, and leaving HD restores the originals.
  let pbrSwaps = null;
  function linMean(img) {                       // mean linear colour of a procedural canvas
    const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, s = [0, 0, 0];
    const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) s[c] += lin(d[i + c]);
    return s.map(v => v / (d.length / 4));
  }
  function collectPbrSwaps() {
    const list = [], seen = new Set();
    scene.traverse(o => {
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        if (seen.has(m) || !m.isMeshStandardMaterial) continue;
        seen.add(m);
        const set = m.map === marbleTex ? 'marble' : m.map === doorWoodTex ? 'walnut' : m.userData.pbr
          || (m.metalness >= 0.6 && !m.map && !m.normalMap && !m.transparent ? 'metal' : null);
        if (set) list.push({ m, set, map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, color: m.color.clone(), tex: null });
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
      if (sw.set === 'fabric' && sw.map && S.d) {   // tint the neutral fabric (linear mean 0.5) to the procedural colour
        const mean = linMean(sw.map.image);
        sw.tint = new THREE.Color(mean[0] * 2 * sw.color.r, mean[1] * 2 * sw.color.g, mean[2] * 2 * sw.color.b);
      }
    }
    const T = S ? sw.tex : null, slots = `${!!m.map}${!!m.normalMap}${!!m.roughnessMap}`;
    m.map = T && T.d || sw.map;
    m.normalMap = T && T.n || sw.normalMap;
    m.roughnessMap = T && T.r || sw.roughnessMap;
    m.color.copy(T && sw.tint || sw.color);
    if (sw.set === 'metal' && !sw.normalMap) m.normalScale.setScalar(0.2);
    if (slots !== `${!!m.map}${!!m.normalMap}${!!m.roughnessMap}`) m.needsUpdate = true;
  }
  function syncPbrMaterials(useReal) {
    const ready = !!(useReal && pbrReady && pbrReal);
    if (ready === pbrActive) return;
    pbrActive = ready;
    const P = ready ? pbrReal : null;
    if (ready && !pbrSwaps) pbrSwaps = collectPbrSwaps();
    if (pbrSwaps) for (const sw of pbrSwaps) swapPbr(sw, P);
    const ok = k => P && P[k] && P[k].d;
    // Stone (basamento, lavadero, front wall, columns, terraces)
    stoneMat.map = ok('stone') ? P.stone.d : stoneTex;
    stoneMat.normalMap = ok('stone') ? P.stone.n : stoneNorm;
    stoneMat.roughnessMap = ok('stone') ? P.stone.r : stoneRough;
    stoneMat.normalScale.set(ready ? 1.35 : 1.3, ready ? 1.35 : 1.3);
    stoneMat.roughness = ready ? 0.90 : 0.95;
    stoneMat.needsUpdate = true;
    // Deck wood
    deckMat.map = ok('deck') ? P.deck.d : woodTex;
    deckMat.normalMap = ok('deck') ? P.deck.n : woodNorm;
    deckMat.roughnessMap = ok('deck') ? P.deck.r : woodRough;
    deckMat.normalScale.set(ready ? 0.9 : 0.7, ready ? 0.9 : 0.7);
    deckMat.roughness = ready ? 0.82 : 0.9;
    deckMat.needsUpdate = true;
    // Dark timber (pergola + bedroom walnut)
    for (const [m, c] of [[pergMat, 0x4b3524], [walnutMat, 0x6c4f35]]) {
      m.color.set(ok('timber') ? 0xffffff : c);
      m.map = ok('timber') ? P.timber.d : null;
      m.normalMap = ok('timber') ? P.timber.n : null;
      m.roughnessMap = ok('timber') ? P.timber.r : null;
      m.normalScale = new THREE.Vector2(0.75, 0.75);
      m.roughness = ok('timber') ? 0.78 : 0.7;
      m.needsUpdate = true;
    }
    // Interior / gallery porcelain floor, 60 x 120 satin-matte neutral grey. The photo slab averages ~23 % linear albedo
    // (the old HD floor ~24 %): the 0.74 gain takes it to ~17 %, the same ~30 % darkening as the procedural tile.
    floorMat.map = ok('floor') ? P.floor.d : tileTex;
    floorMat.color.setScalar(ok('floor') ? 0.74 : 1);
    floorMat.normalScale.set(ready ? 0.56 : 0.50, ready ? 0.56 : 0.50);
    floorMat.roughness = ready ? 0.84 : 0.78;
    floorMat.envMapIntensity = ready ? 0.62 : 0.58;
    floorMat.needsUpdate = true;
    // Black trapezoidal sheet-metal roof
    roofMat.color.set(ok('roof') ? 0xffffff : 0x1a1b1e);
    roofMat.map = ok('roof') ? P.roof.d : ribTex;
    roofMat.normalMap = ok('roof') ? P.roof.n : ribNorm;
    roofMat.roughnessMap = ok('roof') ? P.roof.r : null;
    roofMat.normalScale.set(ready ? 1.15 : 0.9, ready ? 1.15 : 0.9);
    roofMat.roughness = ready ? 0.55 : 0.38;
    roofMat.metalness = ready ? 0.65 : 0.62;
    roofMat.needsUpdate = true;
    // Concrete (coping, slab edges, steps)
    concMat.color.set(ok('concrete') ? 0xffffff : 0xbdb8ad);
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
    // Terrain photographic grass micro-detail
    if (terrainDetailUniform) {
      terrainDetailUniform.detailMap.value = ok('grass') ? P.grass.d : detailTex;
      terrainDetailUniform.detailBoost.value = ok('grass') ? 1.55 : 1.72;
    }
  }

