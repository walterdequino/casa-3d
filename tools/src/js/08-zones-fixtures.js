  rng('zonas');
  // ---- realistic view: exterior stone cladding, front planter, carport feature wall & per-space interior/exterior lighting ----
  const roofFixtures = new THREE.Group();
  realView.add(roofFixtures);
  const SPACE_DEFS = [
    // Interior (individual rooms with exact verified m² from Exp. 721 & Plano 92)
    { key: 'estar',      name: 'Estar',                sec: 'Interior',           area: 12.5, interior: true,  house: true,  tintable: true  },
    { key: 'comedor',    name: 'Comedor',              sec: 'Interior',           area: 19.6, interior: true,  house: true,  tintable: true  },
    { key: 'cocina',     name: 'Cocina',               sec: 'Interior',           area: 8.4,  interior: true,  house: true,  tintable: true  },
    { key: 'lavadero',   name: 'Lavadero',             sec: 'Interior',           area: 9.4,  interior: true,  house: true,  tintable: true  },
    { key: 'pasillo',    name: 'Pasillo',              sec: 'Interior',           area: 7.7,  interior: true,  house: true,  tintable: true  },
    { key: 'bano_serv',  name: 'Baño Servicio',        sec: 'Interior',           area: 3.7,  interior: true,  house: true,  tintable: true  },
    { key: 'oficina1',   name: 'Oficina Daniela',      sec: 'Interior',           area: 9.2,  interior: true,  house: true,  tintable: true  },
    { key: 'oficina2',   name: 'Oficina Walter',       sec: 'Interior',           area: 9.3,  interior: true,  house: true,  tintable: true  },
    { key: 'dormitorio', name: 'Dormitorio Principal', sec: 'Interior',           area: 18.4, interior: true,  house: true,  tintable: true  },
    { key: 'vestidor',   name: 'Vestidor',             sec: 'Interior',           area: 6.0,  interior: true,  house: true,  tintable: true  },
    { key: 'bano_ppal',  name: 'Baño Principal',       sec: 'Interior',           area: 6.2,  interior: true,  house: true,  tintable: true  },
    // Semi-cubierto y exterior (each space independently controlled)
    { key: 'quincho',    name: 'Quincho',              sec: 'Galería y Exterior', area: 23.1, interior: false, house: true,  tintable: true  },
    { key: 'cochera',    name: 'Cochera Doble',        sec: 'Galería y Exterior', area: 34.1, interior: false, house: true,  tintable: true  },
    { key: 'deck',       name: 'Deck Oeste',           sec: 'Galería y Exterior', area: 8.1,  interior: false, house: true,  tintable: true  },
    { key: 'fachada',    name: 'Fachada y Basamento',  sec: 'Galería y Exterior', area: null, interior: false, house: true,  tintable: true  },
    { key: 'rampa',      name: 'Rampa Vehicular',      sec: 'Galería y Exterior', area: null, interior: false, house: true,  tintable: true  },
    { key: 'jardin',     name: 'Senderos y Jardín',    sec: 'Galería y Exterior', area: null, interior: false, house: true,  tintable: true  },
    { key: 'barrio',     name: 'Calle y Barrio',       sec: 'Galería y Exterior', area: null, interior: false, house: false, tintable: false },
  ];
  const ZONE_KEYS = SPACE_DEFS.map(s => s.key);
  const cutWashTex = (() => {
    const [c, g] = sheet(32, 128);
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,.76)');
    gr.addColorStop(0.24, 'rgba(255,255,255,.38)');
    gr.addColorStop(0.62, 'rgba(255,255,255,.10)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 128);
    return texture(c);
  })();
  const ZONES = {};
  const LED_STRIPS = [];   // every LED strip of the model { zoneKey, x, y, z, len, watts }: read by the electrical plan (33-elec.js)
  for (const def of SPACE_DEFS) {
    const group = new THREE.Group(), roofGroup = new THREE.Group();
    group.visible = roofGroup.visible = false;
    realView.add(group, roofGroup);
    ZONES[def.key] = {
      ...def, watts: 0, group, roofGroup, lights: [],
      lensMat: new THREE.MeshStandardMaterial({ color: 0x55524c, roughness: 0.22 }),
      washMat: new THREE.MeshBasicMaterial({ map: washTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.46, side: THREE.DoubleSide }),
      poolMat: new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.18, side: THREE.DoubleSide }),
      bolPoolMat: new THREE.MeshBasicMaterial({ map: bollardPoolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.46, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }),
      bolConeMat: new THREE.MeshBasicMaterial({ map: bollardConeTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.17, side: THREE.DoubleSide }),
      cutWashMat: new THREE.MeshBasicMaterial({ map: cutWashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.36, side: THREE.DoubleSide }),
      ledMat: new THREE.MeshBasicMaterial({ color: 0xf2bf74 }),
      haloMat: new THREE.SpriteMaterial({ map: glowTex, color: 0xffd28a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.66 }),
    };
  }
  const SHADOW_ZONES = new Set(['bano_ppal', 'bano_serv', 'vestidor', 'dormitorio', 'oficina2', 'estar', 'comedor', 'quincho']);
  const addZoneLight = (zoneKey, x, y, z, power, dist = 8.0, tintable = null) => {
    const Z = ZONES[zoneKey];
    const useTint = tintable === null ? Z.tintable : tintable;
    // Slightly softer 1.75 falloff for house rooms gives even floor illumination without leaking across walls or blowing out ceilings
    const decay = Z.house ? 1.75 : 2.0;
    const effPower = Z.house ? power * 0.90 : power;
    const l = new THREE.PointLight(useTint ? 0xffcb88 : 0xffbe6b, 0, dist, decay);
    l.position.set(x, y, z);
    const canShadow = SHADOW_ZONES.has(zoneKey);
    if (canShadow) {
      l.shadow.mapSize.set(512, 512);
      l.shadow.bias = -0.0022;
      l.shadow.normalBias = 0.022;
      l.shadow.radius = 3.2;
      l.shadow.camera.near = 0.14;
      l.shadow.camera.far = Math.min(7.5, dist);
    }
    realView.add(l);
    Z.lights.push({ light: l, power: effPower, tintable: useTint, canShadow });
    return l;
  };
  {
    const TOP = 3.22, LOW = 2.56, DARK = 0x161719;
    // Stacked natural Córdoba stone accent volumes: front entrance + wing wall, lavadero volume by the deck, carport/quincho columns, grill end wall & east-north carport wall face
    const stonePanels = [
      [8.28, 29.00, 3.77, 0.04, -0.18, TOP],                             // front (south) ESTAR wall behind the planter
      [12.01, 29.00, 0.04, 1.04, -0.18, TOP],                            // entrance wing wall: west face,
      [12.01, 30.00, 0.23, 0.04, -0.18, TOP],                            //   south end face,
      [12.20, 29.00, 0.04, 1.04, -0.18, TOP],                            //   east face beside P1
      [8.28, 17.63, 0.45, 0.04, -0.18, TOP],                             // lavadero north face (facing deck), split around V2:
      [8.73, 17.63, 1.25, 0.04, -0.18, 1.25],                            //   below V2,
      [8.73, 17.63, 1.25, 0.04, 2.05, TOP],                              //   above V2,
      [9.98, 17.63, 2.27, 0.04, -0.18, TOP],                             //   right of V2
      [8.275, 17.63, 0.04, 2.83, -0.18, TOP],                            // lavadero west face
      [17.705, 20.34, 0.04, 0.96, -0.18, LOW],                           // quincho grill east end wall
      [17.70, 26.047, 1.85, 0.04, -0.18, LOW],                           // exterior east-north face of full carport wall
    ];
    for (const [px, pz] of [[13.48, 31.98], [19.63, 32.01], [19.63, 29.16], [19.63, 26.17]]) {
      stonePanels.push([px - 0.11, pz - 0.11, 0.22, 0.22, 0.0, LOW]);    // carport / quincho freestanding columns clad in stone
    }
    for (const r of stonePanels) trackWall(block(realView, stoneMat, r, 1.45, {
      name: r[2] <= 0.25 && r[3] <= 0.25 ? 'Columna Revestida en Piedra Serrana' : 'Revestimiento Piedra Serrana',
      cat: 'Revestimiento · Exterior', w: Math.max(r[2], r[3]), h: r[5] - r[4], d: Math.min(r[2], r[3]), y0: r[4], y1: r[5],
      notes: ['Piedra natural irregular de las sierras de Córdoba']
    }));

    // Architectural slatted timber feature panel ("Varillado de Lapacho") centered on south (cochera) face of the full dividing wall
    {
      const slG = new THREE.Group();
      const sx0 = 15.25, sw = 2.60, sy0 = 0.06, sy1 = 2.50, szBack = 26.252;
      tagInfo(slG, {
        name: 'Panel Varillado de Madera (Pared Cochera)', cat: 'Diseño · Cochera', w: sw, h: sy1 - sy0, d: 0.055, y0: sy0, y1: sy1,
        notes: ['23 listones verticales de madera oscura sobre fondo negro mate fonoabsorbente', 'Retroiluminado con doble perfil LED vertical cálido 2700K (2 × 6 W = 12 W)', 'Centrado sobre el muro divisorio completo de 6,15 m']
      });
      const backMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.85 });
      block(slG, backMat, [sx0, szBack, sw, 0.015, sy0, sy1], 1);
      const nSlats = 23;
      for (let i = 0; i < nSlats; i++) {
        const lx = sx0 + 0.03 + (sw - 0.11) * i / (nSlats - 1);
        block(slG, pergMat, [lx, szBack + 0.015, 0.052, 0.038, sy0, sy1], 1.2);
      }
      realView.add(slG);
    }

    // Front planter ("cantero adelante", right in front of the ESTAR south wall, flush with the entrance wing wall)
    const [px0, pz0, pw, pd] = [8.28, 29.02, 3.74, 0.99], py1 = 0.56, t = 0.14;
    const py0 = Math.min(-0.30, groundAt(px0, pz0), groundAt(px0 + pw, pz0), groundAt(px0, pz0 + pd), groundAt(px0 + pw, pz0 + pd)) - 0.5;
    const planterG = new THREE.Group();
    tagInfo(planterG, { name: 'Cantero Delantero de Piedra', cat: 'Paisajismo · Fachada Sur', w: pw, h: py1 + 0.045, d: pd, y0: 0, y1: py1 + 0.045, notes: ['Muros de piedra serrana + borde de hormigón visto', 'Plantación serrana: formios borravino, lavandas, cortaderas y salvia azul'] });
    for (const r of [
      [px0, pz0, t, pd, py0, py1], [px0 + pw - t, pz0, t, pd, py0, py1],
      [px0, pz0 + pd - t, pw, t, py0, py1], [px0, pz0, pw, t, py0, py1]
    ]) block(planterG, stoneMat, r, 1.45);
    for (const r of [                                                    // poured concrete architectural coping rim
      [px0 - 0.02, pz0 - 0.02, t + 0.04, pd + 0.04, py1, py1 + 0.045],
      [px0 + pw - t - 0.02, pz0 - 0.02, t + 0.04, pd + 0.04, py1, py1 + 0.045],
      [px0 - 0.02, pz0 + pd - t - 0.02, pw + 0.04, t + 0.04, py1, py1 + 0.045],
      [px0 - 0.02, pz0 - 0.02, pw + 0.04, t + 0.04, py1, py1 + 0.045]
    ]) block(planterG, concMat, r, 1.2);
    block(planterG, soilMat, [px0 + t, pz0 + t, pw - t * 2, pd - t * 2, py0, 0.48], 0.6);
    realView.add(planterG);
    // Ornamental sierra plants in front planter
    const pOrn = [], pLav = [], pPhor = [], pCort = [], pSalv = [], pRocks = [];
    for (let k = 0; k < 15; k++) {
      const sx = px0 + 0.32 + (pw - 0.64) * (k + 0.25 + rnd() * 0.5) / 15, sz = pz0 + 0.28 + rnd() * (pd - 0.56);
      const w = 0.50 + rnd() * 0.24, h = 0.46 + rnd() * 0.28;
      const target = (k === 0 || k === 14 || k === 7) ? pPhor : k % 4 === 1 ? pLav : k % 4 === 2 ? pCort : k % 4 === 3 ? pSalv : pOrn;
      for (let c = 0; c < 3; c++) target.push([sx, 0.45, sz, w, target === pPhor ? h * 1.25 : h, c * Math.PI / 3 + rnd() * 0.4]);
    }
    for (let i = 0; i < 8; i++) pRocks.push([px0 + 0.35 + rnd() * (pw - 0.7), pz0 + 0.30 + rnd() * (pd - 0.55)]);
    noPick(instanced(realView, card([0, 1, 0], 0), ornGrassMat, pOrn, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
    noPick(instanced(realView, card([0, 1, 0], 0), lavMat, pLav, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
    noPick(instanced(realView, card([0, 1, 0], 0), phormiumMat, pPhor, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
    noPick(instanced(realView, card([0, 1, 0], 0), cortaderaMat, pCort, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
    noPick(instanced(realView, card([0, 1, 0], 0), salviaMat, pSalv, (o, [x, y, z, w, h, ry]) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(w, h, 1); return '#ffffff'; }));
    noPick(instanced(realView, lump(1, 0.25), rockMat, pRocks, (o, [x, z]) => { o.position.set(x, 0.49, z); o.rotation.set(rnd(), rnd() * 6, rnd()); o.scale.set(0.11 + rnd() * 0.08, 0.06 + rnd() * 0.04, 0.1 + rnd() * 0.07); return '#8e897f'; }));

    // ---- Shared fixture materials & builders ----
    const fixMat = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.42, metalness: 0.68 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a058, roughness: 0.28, metalness: 0.85, envMapIntensity: 1.5 });
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.6, metalness: 0.4 });
    const mirrorTex = (() => {
      const [c, g] = sheet(256, 256);
      const gr = g.createLinearGradient(0, 0, 256, 256);
      gr.addColorStop(0.00, '#c8d0d6'); gr.addColorStop(0.28, '#e6ebee');
      gr.addColorStop(0.42, '#f4f7f8'); gr.addColorStop(0.54, '#bac3ca');
      gr.addColorStop(0.76, '#d6dde2'); gr.addColorStop(1.00, '#a8b2ba');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      // Soft diagonal architectural glass reflection sheen
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.beginPath(); g.moveTo(40, 0); g.lineTo(105, 0); g.lineTo(256, 220); g.lineTo(190, 256); g.closePath(); g.fill();
      return texture(c, false, true);
    })();
    const mirrorGlassMat = new THREE.MeshStandardMaterial({ map: mirrorTex, color: 0xe6edf2, roughness: 0.05, metalness: 0.72, envMapIntensity: 2.0 });
    const sconceGeo = new THREE.BoxGeometry(0.08, 0.24, 0.085);
    const sconceLensGeo = new THREE.BoxGeometry(0.068, 0.012, 0.072);
    const washDownGeo = new THREE.PlaneGeometry(1, 1.42);
    const washUpGeo = new THREE.PlaneGeometry(1, 1);
    const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const cutWashGeo = new THREE.PlaneGeometry(1, 1);
    const trimGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.015, 16);
    const bulbGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.018, 16);

    function sconce(x, z, nx, nz, y = 1.80, upLen = 0.70, washW = 0.88, zoneKey = 'fachada', label = 'Aplique Bidireccional LED', watts = 5) {
      const Z = ZONES[zoneKey], ry = Math.atan2(nx, nz);
      Z.watts += watts;
      const g = new THREE.Group();
      g.position.set(x + nx * 0.044, y, z + nz * 0.044); g.rotation.y = ry;
      tagInfo(g, {
        name: label, cat: `Iluminación · ${Z.name}`,
        w: 0.08, h: 0.24, d: 0.085, y0: y - 0.12, y1: y + 0.12,
        notes: ['Artefacto bidireccional aluminio negro mate IP65', `Potencia: ${watts} W LED (~${watts * 95} lm · doble haz vertical)`, `Altura eje montaje: +${y.toFixed(2).replace('.', ',')} m`]
      });
      const body = new THREE.Mesh(sconceGeo, fixMat); body.castShadow = true; g.add(body);
      for (const dy of [-0.122, 0.122]) { const l = new THREE.Mesh(sconceLensGeo, Z.lensMat); l.position.y = dy; g.add(l); }
      realView.add(g);
      const dn = new THREE.Mesh(washDownGeo, Z.washMat);
      dn.position.set(x + nx * 0.025, y - 0.81, z + nz * 0.025); dn.scale.x = washW; dn.rotation.y = ry;
      const up = new THREE.Mesh(washUpGeo, Z.washMat);
      up.position.set(x + nx * 0.025, y + 0.12 + upLen / 2, z + nz * 0.025); up.scale.set(washW * 0.92, upLen, 1); up.rotation.set(0, ry, Math.PI);
      Z.group.add(noPick(dn), noPick(up));
    }
    function downlight(x, z, y, zoneKey = 'quincho', roofBound = true, watts = 6, poolScale = 2.0, label = 'Spot Empotrado LED Trimless') {
      const Z = ZONES[zoneKey];
      Z.watts += watts;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      tagInfo(g, {
        name: label, cat: `Iluminación · ${Z.name}`, w: 0.13, h: 0.025, d: 0.13, y0: y - 0.015, y1: y + 0.01,
        notes: [`Potencia: ${watts} W LED COB · Antideslumbrante (UGR < 19) · ~${watts * 95} lm`, `Montaje en cielorraso a +${y.toFixed(2).replace('.', ',')} m`]
      });
      g.add(new THREE.Mesh(trimGeo, fixMat));
      const bl = new THREE.Mesh(bulbGeo, Z.lensMat); bl.position.y = -0.004; g.add(bl);
      (roofBound ? roofFixtures : realView).add(g);
      const pl = new THREE.Mesh(poolGeo, Z.poolMat); pl.position.set(x, 0.018, z); pl.scale.setScalar(poolScale);
      const halo = new THREE.Mesh(poolGeo, Z.poolMat); halo.position.set(x, y - 0.025, z); halo.scale.setScalar(0.50);
      halo.userData.ceilOnly = true;
      (roofBound ? Z.roofGroup : Z.group).add(noPick(pl), noPick(halo));
    }
    function cutLed(x0, z0, x1, z1, y, nx, nz, washH = 0.48, zoneKey = 'fachada', wattsPerM = 2, upWash = false) {
      const Z = ZONES[zoneKey], len = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ry = Math.atan2(nx, nz);
      const watts = Math.max(1, Math.round(len * wattsPerM));
      Z.watts += watts;
      LED_STRIPS.push({ zoneKey, x: mx, y, z: mz, len, watts });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.018, 0.018), Z.ledMat);
      bar.position.set(mx + nx * 0.014, y, mz + nz * 0.014); bar.rotation.y = ry;
      const ws = new THREE.Mesh(cutWashGeo, Z.cutWashMat);
      ws.position.set(mx + nx * 0.028, y + (upWash ? washH / 2 : -washH / 2), mz + nz * 0.028);
      ws.scale.set(len, washH, 1); ws.rotation.set(0, ry, upWash ? Math.PI : 0);
      Z.group.add(noPick(bar), noPick(ws));
    }
    // 360° Louvered Cylindrical Architectural Bollard with terrain-conforming 360° light pool & downward volumetric louver cone
    const bolFlangeGeo = new THREE.CylinderGeometry(0.068, 0.072, 0.032, 20);
    const bolLensCylGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.092, 20);
    const bolLouverGeo = new THREE.CylinderGeometry(0.046, 0.052, 0.008, 20, 1, true);
    const bolCapGeo = new THREE.CylinderGeometry(0.054, 0.054, 0.022, 20);
    const bolStrutGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.105, 6);
    function addBollard(bx, bz, zoneKey, label, opts = {}) {
      const Z = ZONES[zoneKey];
      const watts = opts.watts || 5;
      const radius = opts.poolRadius || 2.25;
      const gy = groundAt(bx, bz);
      const topY = Math.max(gy + 0.62, opts.minTopY !== undefined ? opts.minTopY : gy + 0.62);
      const botY = gy - 0.08;
      const totalH = topY - botY;
      const optBot = topY - 0.135;
      const optMid = topY - 0.078;
      const shaftH = Math.max(0.18, optBot - botY);
      Z.watts += watts;

      const bg = new THREE.Group();
      tagInfo(bg, {
        name: label, cat: `Iluminación · ${Z.name}`, w: 0.108, h: topY - gy, d: 0.108, y0: gy, y1: topY,
        notes: [
          `Bolardo cilíndrico aluminio negro mate IP65 · Ø 10,8 cm · h = ${Math.round((topY - gy) * 100)} cm`,
          `Óptica 360° con 3 lamas anti-deslumbramiento y sombrerete superior (haz descendente 360°)`,
          `Potencia: ${watts} W LED (~${watts * 90} lm) · Radio útil de iluminación: ${radius.toFixed(1).replace('.', ',')} m`
        ]
      });
      const flange = new THREE.Mesh(bolFlangeGeo, fixMat); flange.position.set(bx, gy + 0.008, bz); flange.castShadow = true; bg.add(flange);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, shaftH, 20), fixMat);
      shaft.position.set(bx, botY + shaftH / 2, bz); shaft.castShadow = true; shaft.receiveShadow = true; bg.add(shaft);
      const lens = new THREE.Mesh(bolLensCylGeo, Z.lensMat); lens.position.set(bx, optMid, bz); bg.add(lens);
      for (const ly of [optBot + 0.022, optBot + 0.050, optBot + 0.078]) {
        const ring = new THREE.Mesh(bolLouverGeo, fixMat);
        ring.position.set(bx, ly, bz); bg.add(ring);
      }
      for (let k = 0; k < 3; k++) {
        const a = k * (Math.PI * 2 / 3);
        const st = new THREE.Mesh(bolStrutGeo, fixMat);
        st.position.set(bx + Math.cos(a) * 0.044, optMid, bz + Math.sin(a) * 0.044); bg.add(st);
      }
      const cap = new THREE.Mesh(bolCapGeo, fixMat); cap.position.set(bx, topY - 0.011, bz); cap.castShadow = true; bg.add(cap);
      realView.add(bg);

      // 1) Terrain-conforming 360° radial ground pool centered strictly on the bollard (hugs slopes, ramps, steps & lawn)
      const segs = 14;
      const pGeo = new THREE.PlaneGeometry(radius * 2, radius * 2, segs, segs).rotateX(-Math.PI / 2);
      const pos = pGeo.attributes.position;
      const surfYFn = opts.surfYFn || null;
      for (let vi = 0; vi < pos.count; vi++) {
        const vx = bx + pos.getX(vi), vz = bz + pos.getZ(vi);
        const gSurf = groundAt(vx, vz);
        const sSurf = surfYFn ? surfYFn(vx, vz) : -1e9;
        pos.setY(vi, Math.max(gSurf, sSurf) + 0.028);
      }
      pGeo.computeVertexNormals();
      const poolMesh = new THREE.Mesh(pGeo, Z.bolPoolMat);
      poolMesh.position.set(bx, 0, bz);
      poolMesh.renderOrder = 1;

      // 2) Soft 360° downward volumetric cone emerging from the louvered optical head toward the ground
      const coneH = Math.max(0.32, (optBot + 0.05) - (gy + 0.03));
      const coneGeo = new THREE.CylinderGeometry(0.052, 0.54, coneH, 24, 1, true);
      const coneMesh = new THREE.Mesh(coneGeo, Z.bolConeMat);
      coneMesh.position.set(bx, (optBot + 0.05) - coneH / 2, bz);

      // 3) Subtle optical chamber glow halo (centered at louvers, never blinding)
      const hl = new THREE.Sprite(Z.haloMat);
      hl.position.set(bx, optMid, bz);
      hl.scale.set(0.30, 0.24, 1);
      Z.group.add(noPick(poolMesh), noPick(coneMesh), noPick(hl));
    }

    // ---- 1. Exterior Facade & Deck Sconces ----
    sconce(9.30, 29.04, 0, 1, 1.82, 0.70, 0.88, 'fachada', 'Aplique Fachada Sur Oeste');
    sconce(11.05, 29.04, 0, 1, 1.82, 0.70, 0.88, 'fachada', 'Aplique Fachada Sur Este');
    sconce(12.24, 29.52, 1, 0, 1.82, 0.70, 0.76, 'fachada', 'Aplique Acceso Principal P1');
    sconce(13.56, 27.62, 1, 0, 1.80, 0.62, 0.46, 'cochera', 'Aplique Bidireccional Acceso Cochera');
    // Carport exterior stone perimeter columns (facing street/garden -> fachada)
    sconce(13.48, 32.09, 0, 1, 1.76, 0.66, 0.21, 'fachada', 'Aplique Columna Cochera SO');
    sconce(19.63, 32.12, 0, 1, 1.76, 0.66, 0.21, 'fachada', 'Aplique Columna Cochera SE');
    sconce(19.74, 29.16, 1, 0, 1.76, 0.66, 0.21, 'fachada', 'Aplique Columna Cochera Este');
    sconce(19.74, 26.17, 1, 0, 1.76, 0.66, 0.21, 'fachada', 'Aplique Columna Cochera NE');
    // Deck Oeste sconces (zone: deck) & west perimeter facade (zone: fachada)
    sconce(12.25, 10.20, -1, 0, 1.82, 0.70, 0.88, 'fachada', 'Aplique Fachada Oeste Dormitorio');
    sconce(12.25, 14.12, -1, 0, 1.82, 0.70, 0.72, 'deck', 'Aplique Deck Oeste Norte');
    sconce(12.25, 17.02, -1, 0, 1.82, 0.70, 0.72, 'deck', 'Aplique Deck Oeste Sur');
    sconce(11.10, 17.63, 0, -1, 1.82, 0.70, 0.84, 'deck', 'Aplique Muro Piedra Deck');
    sconce(8.31, 21.80, -1, 0, 1.82, 0.70, 0.78, 'fachada', 'Aplique Fachada Oeste Cocina');
    sconce(8.31, 26.85, -1, 0, 1.82, 0.70, 0.78, 'fachada', 'Aplique Fachada Oeste Estar');
    // East & north facades
    sconce(16.76, 15.73, 1, 0, 1.82, 0.70, 0.80, 'fachada', 'Aplique Fachada Este Oficinas');
    sconce(17.21, 12.07, 1, 0, 1.82, 0.70, 0.80, 'fachada', 'Aplique Fachada Este Dormitorio');
    sconce(17.86, 7.00, 1, 0, 1.82, 0.70, 0.84, 'fachada', 'Aplique Fachada Este Baño');
    sconce(13.70, 5.93, 0, -1, 1.82, 0.70, 0.84, 'fachada', 'Aplique Contrafrente Norte');

    // ---- 2. Carport / Quincho Dividing Wall Architectural Lighting ----
    // South face -> zone: cochera
    sconce(14.35, 26.255, 0, 1, 1.76, 0.68, 0.85, 'cochera', 'Aplique Pared Cochera Oeste');
    sconce(16.55, 26.305, 0, 1, 1.76, 0.68, 0.85, 'cochera', 'Aplique Central Varillado Cochera');
    sconce(18.70, 26.255, 0, 1, 1.76, 0.68, 0.85, 'cochera', 'Aplique Pared Cochera Este');
    // Vertical LED grazing bars flanking the timber slat panel (x = 15.23 & 17.87)
    for (const [vx, dirX] of [[15.23, -1], [17.87, 1]]) {
      ZONES.cochera.watts += 6;
      LED_STRIPS.push({ zoneKey: 'cochera', x: vx, y: 1.28, z: 26.272, len: 2.38, watts: 6 });
      const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 2.38, 0.018), ZONES.cochera.ledMat);
      vbar.position.set(vx, 1.28, 26.272);
      const vws = new THREE.Mesh(cutWashGeo, ZONES.cochera.cutWashMat);
      vws.position.set(vx + dirX * 0.14, 1.28, 26.268); vws.scale.set(2.38, 0.30, 1); vws.rotation.z = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      ZONES.cochera.group.add(noPick(vbar), noPick(vws));
    }
    cutLed(13.65, 26.258, 19.45, 26.258, 2.53, 0, 1, 0.62, 'cochera', 2);       // South top soffit grazing LED
    // North face -> zone: quincho (interior) + fachada (east stone accent)
    sconce(14.65, 26.085, 0, -1, 1.78, 0.65, 0.82, 'quincho', 'Aplique Pared Sur Quincho Oeste');
    sconce(16.55, 26.085, 0, -1, 1.78, 0.65, 0.82, 'quincho', 'Aplique Pared Sur Quincho Este');
    sconce(18.60, 26.045, 0, -1, 1.76, 0.65, 0.72, 'fachada', 'Aplique Muro Piedra Cochera NE');
    cutLed(13.65, 26.082, 17.58, 26.082, 2.53, 0, -1, 0.56, 'quincho', 2);      // North quincho top grazing LED

