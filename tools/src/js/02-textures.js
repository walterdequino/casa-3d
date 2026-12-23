  rng('texturas');
  // ---- procedural PBR materials (Albedo + Normal + Roughness) ----------------
  const [stuccoTex, stuccoNorm] = (() => {
    const s = 512, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
    gc.fillStyle = '#f3f1ec'; gc.fillRect(0, 0, s, s);
    gh.fillStyle = '#808080'; gh.fillRect(0, 0, s, s);
    mottle(gc, 420, ['#ebe7df', '#faf8f4', '#e3ded4', '#f0ece3'], [14, 48], [0.08, 0.18], true);  // subtle plaster trowel clouds
    mottle(gc, 18000, ['#ffffff', '#e0ddd6', '#d4d0c8', '#ece9e2'], [1, 3.2], [0.22, 0.55]);
    mottle(gh, 24000, ['#b8b8b8', '#525252', '#9e9e9e', '#686868', '#d2d2d2'], [1, 3], [0.28, 0.65]);
    return [texture(cc, true, true), toNormal(ch, 1.35)];
  })();
  const [ribTex, ribNorm] = (() => {                       // trapezoidal sheet metal: 4 ribs per metre
    const s = 128, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
    gc.fillStyle = '#c8c8c8'; gc.fillRect(0, 0, s, s);
    gh.fillStyle = '#404040'; gh.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) {
      const y = i * s / 4;
      gc.fillStyle = '#ededed'; gc.fillRect(0, y, s, 6);
      gc.fillStyle = '#8c8c8c'; gc.fillRect(0, y + 6, s, 4);
      gc.fillStyle = '#b4b4b4'; gc.fillRect(0, y + 10, s, 4);
      gh.fillStyle = '#f0f0f0'; gh.fillRect(0, y, s, 6);
      gh.fillStyle = '#9a9a9a'; gh.fillRect(0, y + 6, s, 4);
    }
    return [texture(cc, true, true), toNormal(ch, 2.2)];
  })();
  // One 60 x 120 rectified porcelain tile, medium neutral grey (~26 % linear albedo, was ~37 %): 512 x 1024 px, so
  // repeat (1, 0.5) on the 0.6 m floor UVs gives 0.60 m along u (x) and 1.20 m along v (z). Same rnd() draw count as
  // the old 60 x 60 tile, so every texture painted after it keeps its pattern.
  const [tileTex, tileNorm, tileRough] = (() => {
    const s = 512, h = 1024, [cc, gc] = sheet(s, h), [ch, gh] = sheet(s, h), [cr, gr] = sheet(s, h);
    gc.fillStyle = '#8c8c8c'; gc.fillRect(0, 0, s, h);
    gh.fillStyle = '#dcdcdc'; gh.fillRect(0, 0, s, h);
    gr.fillStyle = '#bcbcbc'; gr.fillRect(0, 0, s, h);
    mottle(gc, 1800, ['#969696', '#818181', '#909090', '#7a7a7a', '#9e9e9e'], [8, 34], [0.14, 0.28], true);
    // Subtle neutral mineral veining, running along the tile
    for (let v = 0; v < 14; v++) {
      gc.strokeStyle = v % 3 === 0 ? 'rgba(190,190,190,0.22)' : 'rgba(90,90,90,0.18)';
      gc.lineWidth = 1 + rnd() * 2.4;
      gc.beginPath();
      let vx = rnd() * s, vy = rnd() * h;
      gc.moveTo(vx, vy);
      for (let st = 0; st < 8; st++) { vx += (rnd() - 0.5) * 48; vy += (rnd() - 0.35) * 130; gc.lineTo(vx, vy); }
      gc.stroke();
    }
    mottle(gr, 750, ['#cbcbcb', '#a6a6a6', '#b8b8b8'], [8, 30], [0.05, 0.10], true);
    // ~2 mm rectified joint: 1 px of grout on each tile edge (8.5 px/cm), a slightly wider eased groove in the relief
    gc.strokeStyle = '#626262'; gc.lineWidth = 1; gc.strokeRect(0.5, 0.5, s - 1, h - 1);
    gh.strokeStyle = '#383838'; gh.lineWidth = 2; gh.strokeRect(1, 1, s - 2, h - 2);
    gr.strokeStyle = '#eeeeee'; gr.lineWidth = 2; gr.strokeRect(1, 1, s - 2, h - 2);
    const maps = [texture(cc, true, true), toNormal(ch, 1.35), texture(cr, true, false)];
    for (const t of maps) t.repeat.set(1, 0.5);
    return maps;
  })();
  const [doorWoodTex, doorWoodNorm] = (() => {             // dark smoked oak / charcoal woodgrain for interior doors
    const w = 256, h = 512, [cc, gc] = sheet(w, h), [ch, gh] = sheet(w, h);
    gc.fillStyle = '#262220'; gc.fillRect(0, 0, w, h);
    gh.fillStyle = '#808080'; gh.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * w, bw = 0.8 + rnd() * 3.2;
      gc.fillStyle = pick(['rgba(16,14,13,0.42)', 'rgba(54,48,44,0.34)', 'rgba(42,37,34,0.38)', 'rgba(22,19,17,0.45)']);
      gc.fillRect(x, 0, bw, h);
      gh.fillStyle = pick(['rgba(98,98,98,0.35)', 'rgba(155,155,155,0.28)']);
      gh.fillRect(x, 0, bw, h);
    }
    return [texture(cc, true, true), toNormal(ch, 1.3)];
  })();
  const barkTex = tile(128, '#b9b9b9', (g, s) => {         // vertical bark furrows
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = 0.25 + rnd() * 0.5;
      g.fillStyle = pick(['#6e6e6e', '#8a8a8a', '#e0e0e0', '#5a5a5a']);
      g.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 2.5, 12 + rnd() * 50);
    }
    g.globalAlpha = 1;
  });
  const detailTex = tile(512, '#969696', g => {            // fine grain multiplied over the whole ground
    mottle(g, 900, ['#b4b4b4', '#7c7c7c'], [8, 26], [0.12, 0.3], true);
    mottle(g, 22000, ['#c6c6c6', '#6c6c6c', '#aeaeae', '#808080', '#dcdcdc', '#585858'], [1, 3], [0.35, 0.8]);
    mottle(g, 7000, ['#e2e2e2', '#5c5c5c'], [0.8, 1.6], [0.5, 0.95]);
  }, false);
  const rockTex = tile(128, '#bdbdbd', g => mottle(g, 1800, ['#ffffff', '#8a8a8a', '#a3a3a3', '#d9d9d9'], [2, 7], [0.3, 0.7], true));
  const grey = (lo, hi) => { const v = Math.floor(lo + rnd() * (hi - lo)); return `rgb(${v},${v},${v})`; };
  function cutout(w, h, paint) {                           // transparent sheet for alpha-tested foliage; tinted per instance
    const [c, g] = sheet(w, h);
    paint(g, w, h);
    return texture(c);
  }
  const sprayTex = cutout(256, 256, (g, s) => {            // a round spray of leaves with ragged, see-through edges
    for (let i = 0; i < 1900; i++) {                        // leaves ~6 cm long on a 1.5 m spray
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * s * 0.47;
      g.fillStyle = grey(120, 255);
      g.beginPath(); g.ellipse(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, 2.6 + rnd() * 3, 1.3 + rnd() * 1.5, rnd() * 3.14, 0, 6.283); g.fill();
    }
  });
  const grassTex = cutout(128, 64, (g, w, h) => {          // a tuft of blades, tips up
    for (let i = 0; i < 46; i++) {
      const x = 6 + rnd() * (w - 12);
      g.fillStyle = grey(150, 255);
      g.beginPath(); g.moveTo(x - 2.2, h); g.lineTo(x + 2.2, h); g.lineTo(x + (rnd() - 0.5) * 26, h * rnd() * 0.55); g.closePath(); g.fill();
    }
  });

  const [woodTex, woodNorm, woodRough] = (() => {          // 512px lapacho/teak deck boards with grain, gaps & satin sheen
    const s = 512, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s), [cr, gr] = sheet(s, s);
    gc.fillStyle = '#9b7651'; gc.fillRect(0, 0, s, s);
    gh.fillStyle = '#c8c8c8'; gh.fillRect(0, 0, s, s);
    gr.fillStyle = '#8e8e8e'; gr.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) {
      const y = i * s / 4;
      gc.fillStyle = pick(['#a57d55', '#936e49', '#9d774f', '#896642']); gc.fillRect(0, y, s, s / 4);
      gr.fillStyle = pick(['#828282', '#949494', '#8a8a8a', '#7a7a7a']); gr.fillRect(0, y, s, s / 4);
      gc.fillStyle = '#483422'; gc.fillRect(0, y, s, 4);
      gh.fillStyle = '#181818'; gh.fillRect(0, y, s, 5);
      gr.fillStyle = '#f2f2f2'; gr.fillRect(0, y, s, 5);
    }
    for (let i = 0; i < 950; i++) {
      const gx = rnd() * s, gy = rnd() * s, gw = 35 + rnd() * 140;
      gc.globalAlpha = 0.10 + rnd() * 0.18; gc.fillStyle = pick(['#644830', '#bc956a', '#7a593d']); gc.fillRect(gx, gy, gw, 1.5);
      gh.globalAlpha = 0.12 + rnd() * 0.18; gh.fillStyle = pick(['#989898', '#ececec']); gh.fillRect(gx, gy, gw, 1.5);
    }
    gc.globalAlpha = gh.globalAlpha = 1;
    return [texture(cc, true, true), toNormal(ch, 2.0), texture(cr, true, false)];
  })();
  const marbleTex = tile(256, '#f2f0eb', (g, s) => {       // white marble with a few grey veins
    g.strokeStyle = '#8f9296';
    for (let i = 0; i < 9; i++) {
      g.globalAlpha = 0.25 + rnd() * 0.35; g.lineWidth = 0.6 + rnd() * 1.8;
      g.beginPath(); g.moveTo(rnd() * s, 0); g.bezierCurveTo(rnd() * s, s * 0.3, rnd() * s, s * 0.6, rnd() * s, s); g.stroke();
    }
    g.globalAlpha = 1;
  });
  // 512px Rustic irregular polygonal Córdoba sierra stone (Voronoi rubble masonry: Albedo + Sobel Normal + Roughness)
  const [stoneTex, stoneNorm, stoneRough] = (() => {
    const s = 512, [cc, gc] = sheet(s, s), [cb, gb] = sheet(s, s), [cr, gr] = sheet(s, s);
    // Generate seamless periodic Voronoi stone seeds (slightly wider horizontally for natural bedded sierra stone)
    const nx = 9, ny = 12, pts = [];
    const tones = [[186,158,122], [164,138,105], [142,126,108], [198,174,138], [128,114,98], [176,144,106], [154,142,126], [116,102,88], [190,166,134], [148,122,94]];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      pts.push({
        x: (i + 0.16 + rnd() * 0.68) / nx, y: (j + 0.16 + rnd() * 0.68) / ny,
        col: pick(tones), lum: 138 + rnd() * 98, rough: 158 + rnd() * 68, tiltX: (rnd() - 0.5) * 42, tiltY: (rnd() - 0.5) * 42
      });
    }
    const ic = gc.createImageData(s, s), ib = gb.createImageData(s, s), ir = gr.createImageData(s, s);
    const dc = ic.data, db = ib.data, dr = ir.data;
    for (let py = 0; py < s; py++) {
      const v = py / s;
      for (let px = 0; px < s; px++) {
        const u = px / s;
        let d1 = 9, d2 = 9, best = pts[0], bx = 0, by = 0;
        const gi = Math.floor(u * nx), gj = Math.floor(v * ny);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const p = pts[((gj + dj + ny) % ny) * nx + ((gi + di + nx) % nx)];
          let dx = p.x - u; if (dx > 0.5) dx -= 1; else if (dx < -0.5) dx += 1;
          let dy = p.y - v; if (dy > 0.5) dy -= 1; else if (dy < -0.5) dy += 1;
          const dist = Math.hypot(dx * 0.85, dy * 1.15);   // natural slightly horizontal stone aspect
          if (dist < d1) { d2 = d1; d1 = dist; best = p; bx = dx; by = dy; }
          else if (dist < d2) d2 = dist;
        }
        const edge = d2 - d1;                              // distance to mortar joint
        const mortar = edge < 0.0085;
        const bevel = Math.min(1, Math.max(0, (edge - 0.0085) / 0.015));
        const grain = (Math.sin(px * 0.37 + py * 0.23) * Math.cos(px * 0.19 - py * 0.41)) * 11;
        const o = (py * s + px) * 4;
        if (mortar) {
          const m = 48 + grain * 0.4;
          dc[o] = m + 4; dc[o + 1] = m; dc[o + 2] = m - 6; dc[o + 3] = 255;
          db[o] = db[o + 1] = db[o + 2] = 22; db[o + 3] = 255;
          dr[o] = dr[o + 1] = dr[o + 2] = 245; dr[o + 3] = 255;
        } else {
          const shade = 0.72 + 0.28 * bevel + (bx * best.tiltX + by * best.tiltY) * 0.06;
          dc[o]     = Math.min(255, Math.max(0, best.col[0] * shade + grain));
          dc[o + 1] = Math.min(255, Math.max(0, best.col[1] * shade + grain * 0.9));
          dc[o + 2] = Math.min(255, Math.max(0, best.col[2] * shade + grain * 0.8));
          dc[o + 3] = 255;
          const h = Math.min(255, Math.max(25, best.lum * (0.45 + 0.55 * bevel) + grain * 1.4));
          db[o] = db[o + 1] = db[o + 2] = h; db[o + 3] = 255;
          const rg = Math.min(255, Math.max(110, best.rough - bevel * 20));
          dr[o] = dr[o + 1] = dr[o + 2] = rg; dr[o + 3] = 255;
        }
      }
    }
    gc.putImageData(ic, 0, 0); gb.putImageData(ib, 0, 0); gr.putImageData(ir, 0, 0);
    return [texture(cc, true, true), toNormal(cb, 3.6), texture(cr, true, false)];
  })();
  const soilTex = tile(128, '#3a3128', g => {              // dark planter mulch + small river pebbles
    mottle(g, 1400, ['#2c241d', '#493e33', '#56493d', '#312922'], [1, 4], [0.35, 0.75], true);
    mottle(g, 90, ['#7f786e', '#666058', '#928a7d'], [2, 5], [0.45, 0.85], true);
  });
  const washTex = (() => {                                 // parabolic architectural light cone (pure white alpha, tinted warm/cool per tone)
    const [c, g] = sheet(128, 256);
    for (let y = 0; y < 256; y++) {
      const t = y / 255, half = 9 + Math.pow(t, 0.78) * 38, a = Math.pow(1 - t, 1.85) * 0.84;
      const grad = g.createLinearGradient(64 - half, y, 64 + half, y);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.28, `rgba(255,255,255,${(a * 0.62).toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(3)})`);
      grad.addColorStop(0.72, `rgba(255,255,255,${(a * 0.62).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad; g.fillRect(0, y, 128, 1);
    }
    return texture(c);
  })();
  const glowTex = (() => {                                 // soft radial light pool / halo (pure white alpha for warm/cool tinting)
    const [c, g] = sheet(128, 128);
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,.88)');
    grad.addColorStop(0.30, 'rgba(255,255,255,.44)');
    grad.addColorStop(0.64, 'rgba(255,255,255,.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    return texture(c);
  })();
  const bollardConeTex = (() => {                          // soft downward 360° volumetric light skirt emerging from bollard louvers
    const [c, g] = sheet(32, 128);
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,.68)');
    gr.addColorStop(0.22, 'rgba(255,255,255,.32)');
    gr.addColorStop(0.65, 'rgba(255,255,255,.08)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 128);
    return texture(c);
  })();

  const aoGradTex = (() => {                               // soft architectural crevice ambient occlusion gradient (dark at y=0, transparent at y=1)
    const [c, g] = sheet(32, 128);
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(12,14,18,.58)'); gr.addColorStop(0.38, 'rgba(12,14,18,.22)'); gr.addColorStop(1, 'rgba(12,14,18,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 128);
    return texture(c);
  })();
  const aoDiscTex = (() => {                               // soft under-furniture contact shadow disc
    const [c, g] = sheet(128, 128);
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    gr.addColorStop(0, 'rgba(8,10,14,.55)'); gr.addColorStop(0.58, 'rgba(8,10,14,.25)'); gr.addColorStop(1, 'rgba(8,10,14,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return texture(c);
  })();
  // Wall and floor porcelain of the wet rooms: two 120 x 60 tiles with ~3 mm joints and a few soft veins -> [albedo, normal]
  function wallTileTex(base, clouds, grout) {
    const s = 1024, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
    gc.fillStyle = base; gc.fillRect(0, 0, s, s);
    gh.fillStyle = '#dcdcdc'; gh.fillRect(0, 0, s, s);
    mottle(gc, 1400, clouds, [16, 72], [0.10, 0.20], true);
    for (let v = 0; v < 9; v++) {                          // fixed veins: rnd() keeps the sequence of the room's module
      const f = k => Math.abs(Math.sin(v * 12.9898 + k * 78.233) * 43758.5453) % 1, top = v % 2 ? s / 2 : 0;
      gc.save();
      gc.beginPath(); gc.rect(0, top, s, s / 2); gc.clip();
      gc.strokeStyle = clouds[0]; gc.globalAlpha = 0.25 + 0.4 * f(1); gc.lineWidth = 1 + 2 * f(2);
      let x = s * f(3), y = top;
      gc.beginPath(); gc.moveTo(x, y);
      for (let k = 4; k < 12; k++) { x += 70 * f(k) + 10; y += s * (0.03 + 0.07 * f(k + 9)); gc.lineTo(x, y); }
      gc.stroke();
      gc.restore();
    }
    gc.strokeStyle = grout; gc.lineWidth = 3; gh.strokeStyle = '#383838'; gh.lineWidth = 5;
    for (const g of [gc, gh]) for (const [x0, y0, x1, y1] of [[0, 1.5, s, 1.5], [0, s / 2 + 1.5, s, s / 2 + 1.5], [1.5, 0, 1.5, s]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    return [texture(cc, true, true), toNormal(ch, 1.6)];
  }
  const wallMat = new THREE.MeshStandardMaterial({ roughness: 0.92, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.55 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, normalMap: stoneNorm, normalScale: new THREE.Vector2(1.3, 1.3), roughnessMap: stoneRough, roughness: 0.95, envMapIntensity: 0.5 });
  const basamentoMat = stoneMat;                           // rustic Córdoba sierra stone basamento (as in the owner's reference)
  const deckMat = new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNorm, normalScale: new THREE.Vector2(0.7, 0.7), roughnessMap: woodRough, roughness: 0.9, envMapIntensity: 0.7 });
  const pergMat = new THREE.MeshStandardMaterial({ color: 0x4b3524, roughness: 0.72, envMapIntensity: 0.65 });
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1, envMapIntensity: 0.35 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x55524c, roughness: 0.25 });   // glowing warm at night
  const washMat = new THREE.MeshBasicMaterial({ map: washTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.48, side: THREE.DoubleSide });
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.30, side: THREE.DoubleSide });
  const cutMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });       // top face of the walls
  // Garden bollards light the ground, grass and stone around them for real (inverse square, Lambert) through a term added
  // to those materials only: as PointLights every material of the house would pay for each of them.
  const bollards = [], bollardU = { uBol: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) }, uBolN: { value: 0 }, uBolCol: { value: new THREE.Color() } };
  const bollardLit = sh => {
    Object.assign(sh.uniforms, bollardU);
    sh.fragmentShader = 'uniform vec4 uBol[ 24 ];\nuniform int uBolN;\nuniform vec3 uBolCol;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if ( uBolN > 0 ) {
        vec3 wp = cameraPosition - vViewPosition * mat3( viewMatrix ), wn = inverseTransformDirection( normal, viewMatrix );
        float lit = 0.0;
        for ( int i = 0; i < 24; i ++ ) {
          if ( i >= uBolN ) break;
          vec3 l = uBol[ i ].xyz - wp;
          float d2 = dot( l, l );
          if ( d2 < 36.0 ) lit += uBol[ i ].w * saturate( dot( wn, l ) * inversesqrt( d2 ) * 0.85 + 0.15 ) / ( d2 + 0.12 ) * ( 1.0 - d2 / 36.0 );
        }
        reflectedLight.directDiffuse += lit * uBolCol * RECIPROCAL_PI * material.diffuseColor;
      }`);
  };
  stoneMat.onBeforeCompile = bollardLit;
  stoneMat.userData.batch = true;
  // Clear glass: what is behind shows through and the sky's reflection is added on top at full strength, growing towards
  // grazing angles (Fresnel). With ordinary blending the opacity dims the reflection too and the pane turns to blue milk.
  const clearGlass = m => {
    m.premultipliedAlpha = true;
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        float fresnel = 0.04 + 0.96 * pow( 1.0 - saturate( dot( normalize( vViewPosition ), normal ) ), 5.0 );
        gl_FragColor = vec4( ( totalDiffuse + totalEmissiveRadiance ) * diffuseColor.a + totalSpecular, mix( diffuseColor.a, 1.0, fresnel ) );`).replace('#include <premultiplied_alpha_fragment>', '');
    };
    return m;
  };
  const glassMat = clearGlass(new THREE.MeshStandardMaterial({ color: 0x9cc3d8, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.38, depthWrite: false, envMapIntensity: 1.5 }));
  // Rooms have painted plaster, not the façade's render: where the wall faces a room (ROOM_BOUNDS, 05) its relief and
  // stains fade to a smooth matt finish. Same mesh and material, so the wall cuts and the batching stay as they are.
  wallMat.onBeforeCompile = sh => {
    const o = world.position, inside = ROOM_BOUNDS.filter(r => r.sec === 'Interior');
    sh.uniforms.uRooms = { value: inside.map(r => new THREE.Vector4(r.x0 + o.x - 0.05, r.z0 + o.z - 0.05, r.x1 + o.x + 0.05, r.z1 + o.z + 0.05)) };
    sh.vertexShader = 'varying vec3 vWallPos;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n\tvWallPos = ( inverse( viewMatrix ) * mvPosition ).xyz + inverseTransformDirection( transformedNormal, viewMatrix ) * 0.03;');
    sh.fragmentShader = `uniform vec4 uRooms[ ${inside.length} ];\nvarying vec3 vWallPos;\nfloat inRoom = 0.0;\n` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        for ( int i = 0; i < ${inside.length}; i ++ ) if ( vWallPos.x > uRooms[ i ].x && vWallPos.x < uRooms[ i ].z && vWallPos.z > uRooms[ i ].y && vWallPos.z < uRooms[ i ].w ) inRoom = 1.0;
        vec3 paint = diffuseColor.rgb * vec3( 0.86, 0.85, 0.82 );
        #include <map_fragment>
        #ifdef USE_MAP
          diffuseColor.rgb = mix( diffuseColor.rgb, paint, inRoom * 0.9 );
        #endif`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * ( 1.0 - 0.85 * inRoom );'));
  };
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.34, metalness: 0.76, envMapIntensity: 1.35 });  // dark anthracite aluminium & door frames
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x3a332e, map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.44, metalness: 0.04, envMapIntensity: 0.95 });
  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x68482f, map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.48, envMapIntensity: 0.9 });
  const doorMetalMat = new THREE.MeshStandardMaterial({ color: 0x1b1e22, map: doorWoodTex, normalMap: doorWoodNorm, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.42, metalness: 0.12, envMapIntensity: 0.6 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.24, metalness: 0.88, envMapIntensity: 1.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, map: ribTex, normalMap: ribNorm, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.42, metalness: 0.08, envMapIntensity: 1.1 });   // pre-painted sheet (paint, not bare metal): black, as the owner asked
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.95, envMapIntensity: 0.5 });
  const floorMat = new THREE.MeshStandardMaterial({ map: tileTex, normalMap: tileNorm, normalScale: new THREE.Vector2(0.50, 0.50), roughnessMap: tileRough, roughness: 0.78, envMapIntensity: 0.58 });
  // Porcelain: no two tiles are alike. Each 60 x 120 is turned one of four ways and is a touch lighter or darker, by its place.
  floorMat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec2 tileId = floor( vMapUv ), tileR = fract( sin( vec2( dot( tileId, vec2( 12.9898, 78.233 ) ), dot( tileId, vec2( 39.346, 11.135 ) ) ) ) * 43758.5453 );
        vec2 tileS = step( 0.5, tileR ) * 2.0 - 1.0;
        diffuseColor *= textureGrad( map, vMapUv * tileS, dFdx( vMapUv ) * tileS, dFdy( vMapUv ) * tileS );
        diffuseColor.rgb *= 0.94 + 0.12 * fract( tileR.x * 7.3 + tileR.y * 3.1 );
      #endif`);
  };
  floorMat.userData.batch = true;
  const concMat = new THREE.MeshStandardMaterial({ color: 0xbdb8ad, map: stuccoTex, roughness: 0.95, envMapIntensity: 0.55 });
  const plainMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });     // tinted per instance
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 1, envMapIntensity: 0.4 });
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.95, envMapIntensity: 0.5 });
  const sprayMat = new THREE.MeshStandardMaterial({ map: sprayTex, alphaTest: 0.4, roughness: 0.9, envMapIntensity: 0.45 });
  const sprayDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: sprayTex, alphaTest: 0.4 });   // leaf-shaped shadows
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.35, roughness: 1, envMapIntensity: 0.4 });
  // Botanical lavender flower spikes & arching sierra ornamental grasses (replaces blocky shrub spheres in planters/terraces)
  const lavTex = cutout(256, 256, (g, w, h) => {
    for (let i = 0; i < 42; i++) {                                          // silver-sage base foliage blades
      const a = (i / 41 - 0.5) * 1.45, len = h * (0.36 + rnd() * 0.24), x0 = w * 0.5 + (rnd() - 0.5) * 44;
      g.strokeStyle = pick(['#6f846b', '#5e735c', '#7c9078', '#526850']); g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0 + Math.sin(a) * len * 0.5, h - len * 0.6, x0 + Math.sin(a) * len, h - len); g.stroke();
    }
    for (let i = 0; i < 24; i++) {                                          // slender stems topped with violet-purple lavender spikes
      const a = (i / 23 - 0.5) * 1.15 + (rnd() - 0.5) * 0.14, len = h * (0.62 + rnd() * 0.30), x0 = w * 0.5 + (rnd() - 0.5) * 34;
      const ex = x0 + Math.sin(a) * len, ey = h - Math.cos(a * 0.7) * len;
      g.strokeStyle = '#6d8267'; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo((x0 + ex) * 0.5, h - len * 0.5, ex, ey); g.stroke();
      for (let b = 0; b < 7; b++) {
        const t = 0.68 + b * 0.048, bx = x0 + (ex - x0) * t, by = h + (ey - h) * t;
        g.fillStyle = pick(['#7b62b8', '#8d74cc', '#6a52a8', '#9c86d8', '#624b9c']);
        g.beginPath(); g.ellipse(bx + (rnd() - 0.5) * 4, by, 3.6 + rnd() * 1.8, 5.2 + rnd() * 2, a * 0.5, 0, 6.283); g.fill();
      }
    }
  });
  const ornGrassTex = cutout(256, 256, (g, w, h) => {                       // arching ornamental sierra grass fountain (stipa / pennisetum)
    for (let i = 0; i < 64; i++) {
      const a = (i / 63 - 0.5) * 1.75 + (rnd() - 0.5) * 0.15, len = h * (0.48 + rnd() * 0.44), x0 = w * 0.5 + (rnd() - 0.5) * 30;
      const mx = x0 + Math.sin(a) * len * 0.45, my = h - len * 0.78, ex = x0 + Math.sin(a) * len * 1.18, ey = h - len * (0.52 + rnd() * 0.38);
      g.strokeStyle = pick(['#56783d', '#688c4a', '#4a6b34', '#7e9a5c', '#9aa66b', '#415e2c']);
      g.lineWidth = 2.0 + rnd() * 1.4;
      g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
    }
  });
  const lavMat = new THREE.MeshStandardMaterial({ map: lavTex, alphaTest: 0.25, roughness: 0.92, envMapIntensity: 0.4 });
  const ornGrassMat = new THREE.MeshStandardMaterial({ map: ornGrassTex, alphaTest: 0.25, roughness: 0.92, envMapIntensity: 0.4 });
  // Formio borravino (Phormium tenax Purpureum): architectural burgundy-bronze sword-leaf rosette
  const phormiumTex = cutout(256, 256, (g, w, h) => {
    for (let i = 0; i < 22; i++) {
      const a = (i / 21 - 0.5) * 1.48 + (rnd() - 0.5) * 0.08, len = h * (0.64 + rnd() * 0.30), x0 = w * 0.5 + (rnd() - 0.5) * 18;
      const bw = 6.5 + rnd() * 4, ex = x0 + Math.sin(a) * len, ey = h - Math.cos(a * 0.65) * len;
      const mx = x0 + Math.sin(a) * len * 0.52, my = h - len * 0.62;
      g.fillStyle = pick(['#5c2632', '#6e2e3b', '#4d1f2a', '#7c3a44', '#522a34', '#3f3d2e']);
      g.beginPath(); g.moveTo(x0 - bw * 0.5, h); g.quadraticCurveTo(mx - bw * 0.35, my, ex, ey);
      g.quadraticCurveTo(mx + bw * 0.35, my, x0 + bw * 0.5, h); g.closePath(); g.fill();
    }
  });
  // Cortadera / Pennisetum serrano: arching green-silver fountain topped with feathery golden-cream plumes
  const cortaderaTex = cutout(256, 256, (g, w, h) => {
    for (let i = 0; i < 46; i++) {
      const a = (i / 45 - 0.5) * 1.72, len = h * (0.44 + rnd() * 0.28), x0 = w * 0.5 + (rnd() - 0.5) * 28;
      g.strokeStyle = pick(['#5b7c40', '#6d8d50', '#4d6c35', '#7f9960']); g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0 + Math.sin(a) * len * 0.45, h - len * 0.72, x0 + Math.sin(a) * len * 1.15, h - len * 0.58); g.stroke();
    }
    for (let i = 0; i < 11; i++) {
      const a = (i / 10 - 0.5) * 0.95 + (rnd() - 0.5) * 0.12, len = h * (0.72 + rnd() * 0.24), x0 = w * 0.5 + (rnd() - 0.5) * 22;
      const ex = x0 + Math.sin(a) * len, ey = h - Math.cos(a * 0.6) * len;
      g.strokeStyle = '#7b8c58'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo((x0 + ex) * 0.5, h - len * 0.55, ex, ey); g.stroke();
      for (let b = 0; b < 9; b++) {
        const t = 0.68 + b * 0.036, bx = x0 + (ex - x0) * t, by = h + (ey - h) * t;
        g.fillStyle = pick(['#efe5c8', '#e6d8b4', '#f7f0dc', '#d9c79f']);
        g.beginPath(); g.ellipse(bx + (rnd() - 0.5) * 5, by, 4.5 + rnd() * 3, 7 + rnd() * 3, a * 0.6, 0, 6.283); g.fill();
      }
    }
  });
  // Salvia azul / Dietes: delicate blue-violet & crisp white sierra flower accents
  const salviaTex = cutout(256, 256, (g, w, h) => {
    for (let i = 0; i < 34; i++) {
      const a = (i / 33 - 0.5) * 1.45, len = h * (0.38 + rnd() * 0.25), x0 = w * 0.5 + (rnd() - 0.5) * 40;
      g.strokeStyle = pick(['#446e38', '#385e2e', '#568048']); g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0 + Math.sin(a) * len * 0.5, h - len * 0.6, x0 + Math.sin(a) * len, h - len); g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 17 - 0.5) * 1.15, len = h * (0.60 + rnd() * 0.30), x0 = w * 0.5 + (rnd() - 0.5) * 32;
      const ex = x0 + Math.sin(a) * len, ey = h - Math.cos(a * 0.65) * len;
      g.strokeStyle = '#4c7540'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(x0, h); g.lineTo(ex, ey); g.stroke();
      for (let b = 0; b < 6; b++) {
        const t = 0.66 + b * 0.056, bx = x0 + (ex - x0) * t, by = h + (ey - h) * t;
        g.fillStyle = pick(['#4b7bd6', '#5e8ee6', '#3d69c2', '#e8eef8', '#7ba4f0']);
        g.beginPath(); g.ellipse(bx + (rnd() - 0.5) * 4, by, 3.8 + rnd() * 1.6, 4.8 + rnd() * 1.8, a * 0.4, 0, 6.283); g.fill();
      }
    }
  });
  const phormiumMat = new THREE.MeshStandardMaterial({ map: phormiumTex, alphaTest: 0.25, roughness: 0.78, envMapIntensity: 0.55 });
  const cortaderaMat = new THREE.MeshStandardMaterial({ map: cortaderaTex, alphaTest: 0.25, roughness: 0.92, envMapIntensity: 0.45 });
  const salviaMat = new THREE.MeshStandardMaterial({ map: salviaTex, alphaTest: 0.25, roughness: 0.90, envMapIntensity: 0.42 });
  // Procedural cobblestone fallback ("adoquines") upgraded to real Poly Haven cobblestone_pavement in "Calidad alta"
  const [cobbleTex, cobbleNorm] = (() => {
    const s = 256, [cc, gc] = sheet(s, s), [ch, gh] = sheet(s, s);
    gc.fillStyle = '#5c5852'; gc.fillRect(0, 0, s, s);
    gh.fillStyle = '#2a2a2a'; gh.fillRect(0, 0, s, s);
    const rows = 8, rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 6, cw = s / cols, off = (r % 2) * cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + off + 2, y = r * rh + 2;
        gc.fillStyle = pick(['#7e7971', '#706c66', '#898278', '#68645f', '#7a7268', '#837d75']);
        gc.fillRect(x, y, cw - 4, rh - 4);
        gh.fillStyle = pick(['#c4c4c4', '#b4b4b4', '#d2d2d2']);
        gh.fillRect(x, y, cw - 4, rh - 4);
      }
    }
    mottle(gc, 2400, ['#9a948a', '#55524c', '#867e74'], [1, 3], [0.15, 0.32]);
    return [texture(cc, true, true), toNormal(ch, 2.0)];
  })();
  const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTex, normalMap: cobbleNorm, normalScale: new THREE.Vector2(1.0, 1.0), roughness: 0.88, envMapIntensity: 0.55 });
  cobbleMat.onBeforeCompile = concMat.onBeforeCompile = bollardLit;
  concMat.userData.batch = wallMat.userData.batch = true;
  const capped = [wallMat, wallMat, cutMat, wallMat, wallMat, wallMat];

