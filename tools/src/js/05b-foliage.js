  // ---- foliage: photographed leaves and grass on instanced cards -----------------
  // textures/nature/leaves_<1k|2k>.webp is a 2 x 2 atlas of leaf sprays (0 broad leaves, 1 heart-shaped leaves, 2 feathery fronds,
  // 3 olive-like) and tufts.webp a 4 x 2 atlas of grass (top row green, bottom row dry). Every tree, shrub and potted plant
  // adds its cards to leafCards; growLeaves() (24b) turns them all into one InstancedMesh per 16 m cell. Until the photos
  // load, or for good when offline, the procedural spray and tuft stand in on the same atlas layout.
  const leafCards = [], townLights = [], CARD_CELL = 16;
  const atlasOf = (canvas, nx, ny) => {
    const w = canvas.width, h = canvas.height, [c, g] = sheet(w * nx, h * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g.drawImage(canvas, i * w, j * h);
    return texture(c);
  };
  sprayMat.map = sprayDepth.map = atlasOf(sprayTex.image, 2, 2);
  // The woods in the distance: the same atlas, but each tile holds a crown of small sprays instead of one, for their big cards
  const woodMat = sprayMat.clone();
  function tuftAtlas(image) {
    const size = CASA_QUALITY.tier === 'high' ? 2048 : 1024, half = size / 2, src = image.width / 2, [c, g] = sheet(size, size), keep = seed;
    rng('matas');
    for (let t = 0; t < 4; t++) {
      const [q, k] = sheet(half, half);
      for (let i = 0, n = 15; i < n; i++) {
        const a = i * 2.39996, r = half * 0.35 * Math.sqrt(1 - i / n) * (0.8 + rnd() * 0.2), s = half * (0.22 + rnd() * 0.10);      // from the rim in: the last ones lie on top
        if (i % 5 === 4) { k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(6,12,4,.13)'; k.fillRect(0, 0, half, half); k.globalCompositeOperation = 'source-over'; }
        k.setTransform(1, 0, 0, 1, half / 2 + Math.cos(a) * r, half / 2 + Math.sin(a) * r); k.rotate(rnd() * 6.283);
        k.drawImage(image, t % 2 * src, (t >> 1) * src, src, src, -s / 2, -s / 2, s, s);
        k.setTransform(1, 0, 0, 1, 0, 0);
      }
      g.drawImage(q, t % 2 * half, (t >> 1) * half);
    }
    seed = keep;
    return texture(c);
  }
  grassMat.map = atlasOf(grassTex.image, 4, 2);
  // Leaves are thin: light from behind comes through them, yellower. The normal is the crown's (aNrm), not the card's, so
  // a tree shades as a volume; the card itself never shows.
  const cardShader = (nx, ny, leafy) => sh => {
    bollardLit(sh);
    sh.vertexShader = 'attribute vec3 aNrm;\nattribute vec2 aTile;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n\tvMapUv = ( uv + aTile ) * vec2( ${(1 / nx).toFixed(4)}, ${(1 / ny).toFixed(4)} );${leafy ? '' : '\n\tvRoot = uv.y;'}`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n\ttransformedNormal = normalMatrix * aNrm;');
    if (!leafy) {
      sh.vertexShader = 'varying float vRoot;\n' + sh.vertexShader;
      sh.fragmentShader = 'varying float vRoot;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb *= 0.42 + 1.25 * min( vRoot, 0.6 );');   // darker between the blades
    }
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void RE_Direct_Leaf( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
        float nl = dot( geometryNormal, directLight.direction );
        vec3 through = material.diffuseColor * vec3( 1.25, 1.15, 0.45 ) * ( 0.22 + 0.55 * pow( saturate( - dot( geometryViewDir, directLight.direction ) ), 3.0 ) );
        reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * ( material.diffuseColor * saturate( nl * 0.72 + 0.28 ) + through * saturate( 0.75 - nl * 0.5 ) );
      }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Leaf`);
  };
  sprayMat.alphaTest = sprayDepth.alphaTest = woodMat.alphaTest = 0.5;           // the sprays cover ~0.45 of their tile: lower would fill them in at a distance
  sprayMat.alphaToCoverage = woodMat.alphaToCoverage = grassMat.alphaToCoverage = true; // soft leaf edges on the multisampled targets
  sprayMat.onBeforeCompile = woodMat.onBeforeCompile = cardShader(2, 2, true);
  grassMat.onBeforeCompile = cardShader(4, 2, false);
  sprayDepth.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec2 aTile;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvMapUv = ( uv + aTile ) * 0.5;');
  };
  let natureAsked = false;
  function loadNature() {                          // asked by apply() with the first 3D, like the HDRI sky
    if (natureAsked) return;
    natureAsked = true;
    const swap = () => { renderer.shadowMap.needsUpdate = true; render(); };
    natureTex(`leaves_${CASA_QUALITY.pbrRes}.webp`, t => { sprayMat.map = sprayDepth.map = t; woodMat.map = tuftAtlas(t.image); swap(); });
    natureTex('tufts.webp', t => { grassMat.map = t; swap(); });
    let got = 0;
    for (const [file, slot] of [['lawn.webp', 'tLawn'], ['hill.webp', 'tDry']]) natureTex(file, t => { terrainDetailUniform[slot].value = t; if (++got === 2) { terrainDetailUniform.uNature.value = 1; swap(); } });
  }
  // cards: [{ p, n, tile: [i, j], c: [r, g, b] linear, m: Matrix4 }] in realView space -> one culled InstancedMesh per cell
  function cardMeshes(geometry, material, cards, cell = CARD_CELL) {
    const cells = new Map(), meshes = [];
    for (const k of cards) {
      const key = `${Math.floor(k.p[0] / cell)},${Math.floor(k.p[2] / cell)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(k);
    }
    for (const list of cells.values()) {
      const g = geometry.clone(), nrm = new Float32Array(list.length * 3), tile = new Float32Array(list.length * 2), m = new THREE.InstancedMesh(g, material, list.length), v = new THREE.Vector3(), col = new THREE.Color();
      list.forEach((k, i) => {
        m.setMatrixAt(i, k.m);
        m.setColorAt(i, col.setRGB(...k.c));
        v.set(...k.n).normalize().toArray(nrm, i * 3);
        tile.set(k.tile, i * 2);
      });
      g.setAttribute('aNrm', new THREE.InstancedBufferAttribute(nrm, 3));
      g.setAttribute('aTile', new THREE.InstancedBufferAttribute(tile, 2));
      m.computeBoundingSphere();
      m.receiveShadow = true;
      m.raycast = () => {};
      realView.add(noPick(m));
      meshes.push(m);
    }
    return meshes;
  }
  function plantTufts(tufts) {                     // [x, z, width, tint, row]: two crossed cards each
    const quad = card([0, 1, 0], 0), geo = quad.clone(), turned = quad.clone().rotateY(Math.PI / 2);
    for (const k of ['position', 'normal', 'uv']) geo.setAttribute(k, new THREE.Float32BufferAttribute([...quad.attributes[k].array, ...turned.attributes[k].array], k === 'uv' ? 2 : 3));
    geo.setIndex([...quad.index.array, ...[...quad.index.array].map(i => i + 4)]);
    const o = new THREE.Object3D(), step = 0.4;
    const cards = tufts.slice(0, Math.round(tufts.length * CASA_QUALITY.grassDensity)).map(([x, z, w, c, row]) => {     // random positions, so a prefix thins evenly
      const y = groundAt(x, z), n = [y - groundAt(x + step, z), step, y - groundAt(x, z + step)];
      o.position.set(x, y - 0.015, z);
      o.rotation.y = rnd() * 6.283;
      o.scale.set(w, w * (row ? 0.85 + rnd() * 0.4 : 0.45 + rnd() * 0.25), w);      // the lawn is mown
      o.updateMatrix();
      return { p: [x, y, z], n, tile: [Math.floor(rnd() * 4), row ? 0 : 1], c, m: o.matrix.clone() };
    });
    cardMeshes(geo, grassMat, cards);
  }
  // A potted plant: balls [x, y, z, radius] in a group's own space become sprays of leaves around the same outline
  function foliage(group, balls, tile = 3, tint = [0.8, 1, 0.75], size = 0.8, density = 1) {
    for (const [x, y, z, r] of balls) for (let i = Math.round(16 * density); i--;) {
      const h = 1 - 2 * rnd(), a = rnd() * 6.283, q = Math.sqrt(1 - h * h), n = [Math.cos(a) * q, h, Math.sin(a) * q], f = r * (0.35 + rnd() * 0.55), l = (0.62 + 0.38 * (h * 0.5 + 0.5)) * (0.85 + rnd() * 0.3);
      leafCards.push({ group, p: [x + n[0] * f, y + n[1] * f, z + n[2] * f], n: [n[0], n[1] + 0.4, n[2]], tilt: 1.1, size: r * 1.5 * size, tile, roll: rnd() * 6.283, c: tint.map(v => v * l) });
    }
  }
