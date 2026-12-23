  // ---- Per-Space Lighting UI Builder, State & Controller (ON/OFF per room + Cálido/Frío) ----
  (() => {
    const host = $('spaceList');
    let curSec = null, listEl = null;
    for (const def of SPACE_DEFS) {
      if (def.sec !== curSec) {
        curSec = def.sec;
        const hd = document.createElement('div');
        hd.className = 'zsec';
        hd.textContent = curSec;
        host.appendChild(hd);
        listEl = document.createElement('div');
        listEl.className = 'zlist';
        host.appendChild(listEl);
      }
      const Z = ZONES[def.key];
      const row = document.createElement('div');
      row.className = 'zitem';
      const lbl = document.createElement('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.id = `z_${def.key}`; cb.checked = true;
      lbl.appendChild(cb);
      lbl.appendChild(document.createTextNode(' ' + def.name));
      const meta = document.createElement('span');
      meta.className = 'zmeta';
      if (!def.house) {
        meta.textContent = 'Entorno';
      } else if (def.area) {
        const aTxt = (def.area % 1 === 0 ? def.area.toFixed(0) : def.area.toFixed(1).replace('.', ',')) + ' m²';
        meta.textContent = `${aTxt} · ${Z.watts} W`;
        row.title = `${def.name}: ${aTxt} · ${Z.watts} W LED (~${Math.round(Z.watts * 95)} lm)`;
      } else {
        meta.textContent = `${Z.watts} W`;
        row.title = `${def.name}: ${Z.watts} W LED`;
      }
      row.appendChild(lbl);
      row.appendChild(meta);
      listEl.appendChild(row);
    }
  })();

  const TONES = {
    warm: { label: 'Cálido 3000 K', col: new THREE.Color(1.00, 0.80, 0.54), lens: 0xffebb8, win: 0xf2c276 },
    cool: { label: 'Frío 5000 K',   col: new THREE.Color(0.86, 0.93, 1.00), lens: 0xeef6ff, win: 0xd4e8ff },
  };
  const STREET_COL = new THREE.Color(1.00, 0.76, 0.42);
  const totalHouseInstalledW = SPACE_DEFS.filter(s => s.house).reduce((sum, s) => sum + ZONES[s.key].watts, 0);
  const totalInteriorInstalledW = SPACE_DEFS.filter(s => s.interior).reduce((sum, s) => sum + ZONES[s.key].watts, 0);

  const defaultLightState = () => ({
    override: null,           // null = auto (night/twilight), true = force ON, false = force OFF
    tone: 'warm',             // 'warm' (3000 K) | 'cool' (5000 K)
    zones: Object.fromEntries(ZONE_KEYS.map(k => [k, true]))
  });
  let lightState = defaultLightState();

  function syncLightUI(masterActive, activeHouseW) {
    for (const k of ZONE_KEYS) {
      const cb = $(`z_${k}`);
      if (cb) cb.checked = !!lightState.zones[k];
    }
    const btn = $('btnAllLights');
    btn.textContent = masterActive ? 'Apagar todas' : 'Prender todas';
    btn.className = masterActive ? 'off' : 'primary';
    $('wattTxt').textContent = `${Math.round(activeHouseW)} W LED`;
    for (const b of document.querySelectorAll('.tones button')) {
      b.classList.toggle('on', b.dataset.tone === lightState.tone);
    }
    const toneInfo = TONES[lightState.tone] || TONES.warm;
    if (activeHouseW > 0) {
      const kwhMonth = (activeHouseW * 4 * 30 / 1000).toFixed(1).replace('.', ',');
      $('wattMeta').textContent = `Encendido: ${Math.round(activeHouseW)} W / ${totalHouseInstalledW} W (~${kwhMonth} kWh/mes a 4 h/noche) · ${toneInfo.label}`;
    } else {
      $('wattMeta').textContent = `Luces apagadas · Potencia LED instalada en casa: ${totalHouseInstalledW} W (~95 lm/W según m²).`;
    }
  }

  // ---- Natural Window-Portal & Open-Gallery Daylight per room (fed to the dayProbes irradiance grid below) ----
  // df: daylight strength; dirs: [outward x, outward z, weight] of the glazed / open sides (PV1, PV2, V1-V6, galleries).
  // Scales with real solar elevation & window orientation, and drops strictly to 0 at night.
  const DAYLIGHT_PROFILE = {
    cochera:    { df: 1.15, dirs: [[0.71, 0.71, 1.0]], open: true },   // Open South (6.0m) + East (5.68m)
    quincho:    { df: 1.08, dirs: [[1.0, 0.0, 1.0]],   open: true },   // Fully open East gallery (5.58m)
    comedor:    { df: 0.96, dirs: [[-1.0, 0.0, 0.85], [1.0, 0.0, 0.55]] }, // Dual 4.0x2.25m PV1 West & East
    estar:      { df: 0.82, dirs: [[-0.6, 0.0, 0.55], [1.0, 0.0, 0.45]] }, // Open to Comedor PV1 + 2xV3 East
    cocina:     { df: 0.74, dirs: [[-0.7, 0.0, 0.55], [0.7, 0.0, 0.40]] }, // Open L into Comedor PV1
    pasillo:    { df: 0.78, dirs: [[-1.0, 0.0, 0.70]] },               // Floor-to-ceiling PV2 (2.05x2.25m) -> Deck
    dormitorio: { df: 0.76, dirs: [[1.0, 0.0, 0.85]] },                // Wide V4 East (2.20x1.25m)
    oficina1:   { df: 0.74, dirs: [[1.0, 0.0, 0.85]] },                // Wide V4 East (2.20x1.25m)
    oficina2:   { df: 0.74, dirs: [[1.0, 0.0, 0.85]] },                // Wide V4 East (2.20x1.25m)
    lavadero:   { df: 0.60, dirs: [[0.0, -1.0, 0.75]] },               // V2 North (1.25x0.80m)
    bano_ppal:  { df: 0.58, dirs: [[0.0, -1.0, 0.65]] },               // V1 North clerestory (2.00x0.40m)
    bano_serv:  { df: 0.54, dirs: [[1.0, 0.0, 0.65]] },                // V6 East (0.85x0.65m)
    vestidor:   { df: 0.52, dirs: [[-1.0, 0.0, 0.65]] },               // V5 West (0.65x1.20m) + P2 bounce
  };
  const _daySkyCol = new THREE.Color(), _dayWarmCol = new THREE.Color(), _lampCol = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);

  // ---- Daylight irradiance volume (replaces the per-room daylight bounce PointLights) ----
  // An L2 spherical-harmonics probe grid over the house, filled on the CPU from DAYLIGHT_PROFILE: every probe inside a
  // room receives sky light from that room's glazed walls (falling off with distance from them), the warm bounce of the
  // sunlit floor patch and a soft interreflection fill; at night lit rooms add a warm fill from their own fixtures.
  // Light never leaks into the next room or outdoors, and each lit pixel pays 7 texture reads instead of 18 lights.
  const dayProbes = (() => {
    const GX0 = 8.2, GZ0 = 5.5, STEP = 0.35, GH = 2.8, ny = 3;
    const nx = Math.ceil((19.8 - GX0) / STEP), nz = Math.ceil((32.3 - GZ0) / STEP), slices = 7 * (nz + 2);
    const grid = new THREE.LightProbeGridWebGL(nx * STEP, GH, nz * STEP, nx, ny, nz);
    grid.position.set(world.position.x + GX0 + nx * STEP / 2, GH / 2, world.position.z + GZ0 + nz * STEP / 2);
    grid.updateBoundingBox();
    const data = new Uint16Array(nx * ny * slices * 4);
    const tex = new THREE.Data3DTexture(data, nx, ny, slices);
    tex.type = THREE.HalfFloatType;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    grid.texture = tex;
    grid.visible = false;
    scene.add(grid);
    // Probe -> room and per-window falloff, computed once
    const rooms = ROOM_BOUNDS.filter(r => DAYLIGHT_PROFILE[r.key]).map(r => ({ ...r, dp: DAYLIGHT_PROFILE[r.key], probes: [] }));
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const px = GX0 + (ix + 0.5) * STEP, pz = GZ0 + (iz + 0.5) * STEP;
      const r = rooms.find(q => px > q.x0 && px < q.x1 && pz > q.z0 && pz < q.z1);
      if (!r) continue;
      const fall = r.dp.dirs.map(([fx, fz]) => {
        const d = Math.min(fx > 0.5 ? r.x1 - px : fx < -0.5 ? px - r.x0 : 99, fz > 0.5 ? r.z1 - pz : fz < -0.5 ? pz - r.z0 : 99);
        return 1 / (1 + (d / 2.2) * (d / 2.2));                      // daylight factor drops with depth into the room
      });
      r.probes.push(ix, iz, ...fall);
    }
    const sh = new Float32Array(28), acc = new Float32Array(27), dir = new THREE.Vector3();
    const addDir = (out, x, y, z, col, k) => {                         // radiance k*col arriving from direction (x, y, z)
      const b = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
      for (let i = 0; i < 9; i++) { out[i * 3] += col.r * k * b[i]; out[i * 3 + 1] += col.g * k * b[i]; out[i * 3 + 2] += col.b * k * b[i]; }
    };
    const addFill = (out, col, k) => { out[0] += col.r * k * 0.282095; out[1] += col.g * k * 0.282095; out[2] += col.b * k * 0.282095; };   // band 0: same from every side
    const put = (ix, iy, iz, src) => {
      for (let t = 0; t < 7; t++) {
        const base = t * (nz + 2) + 1, o = ((base + iz) * ny + iy) * nx + ix;
        for (let c = 0; c < 4; c++) {
          const v = THREE.DataUtils.toHalfFloat(src[t * 4 + c]);
          data[o * 4 + c] = v;
          if (iz === 0) data[(((base - 1) * ny + iy) * nx + ix) * 4 + c] = v;            // padding slices repeat the edge
          if (iz === nz - 1) data[(((base + nz) * ny + iy) * nx + ix) * 4 + c] = v;
        }
      }
    };
    const col = new THREE.Color(), BOUNCE_TINT = new THREE.Color(1.0, 0.94, 0.84);
    let lastKey = '';
    return {
      grid,
      // light: room key -> { day, sunVec, sky, warm, gold, art (W-weighted strength), artCol }
      update(real, day, solar, isGold, sky, warm, art, artCol) {
        grid.visible = real;
        const key = real ? [day.toFixed(3), solar.vec.toArray().map(v => v.toFixed(2)), isGold, sky.getHexString(), warm.getHexString(), JSON.stringify(art), artCol.getHexString()].join() : '';
        if (!real || key === lastKey) return;
        lastKey = key;
        data.fill(0);
        for (const r of rooms) {
          const parts = [];                                              // per window: its SH, scaled per probe by falloff
          const shFill = new Float32Array(27), shArt = new Float32Array(27);
          let sunMax = 0;
          for (const [fx, fz, w] of r.dp.dirs) {
            const shW = new Float32Array(27);
            const align = Math.max(0, fx * solar.vec.x + fz * solar.vec.z) * Math.min(1, solar.vec.y * 4 + 0.2);
            sunMax = Math.max(sunMax, align * w);
            col.copy(sky).lerp(warm, Math.min(1, 0.2 + 0.7 * align + (isGold ? 0.25 : 0)));
            dir.set(fx, 0.35, fz).normalize();
            addDir(shW, dir.x, dir.y, dir.z, col, 6.2 * r.dp.df * day * w * (0.75 + 0.9 * align));
            parts.push(shW);
          }
          if (day > 0) {
            col.copy(warm).multiply(BOUNCE_TINT);
            addDir(shFill, 0, -1, 0, col, 2.5 * r.dp.df * day * sunMax);            // sunlit floor patch bouncing up
            col.copy(sky).lerp(warm, 0.6).multiply(BOUNCE_TINT);
            addFill(shFill, col, 2.3 * r.dp.df * day);                                // multi-bounce fill, tinted by the warm plaster
          }
          const a = art[r.key] || 0;
          if (a > 0) {
            addDir(shArt, 0, -1, 0, artCol, 0.55 * a);                                // lit floor/furniture bouncing to the ceiling
            addFill(shArt, artCol, 0.9 * a);
          }
          const pr = r.probes, n = 2 + parts.length;
          for (let i = 0; i < pr.length; i += n) {
            let fMax = 0;
            acc.set(shFill);
            for (let k = 0; k < parts.length; k++) {
              const f = pr[i + 2 + k], p = parts[k];
              fMax = Math.max(fMax, f);
              for (let j = 0; j < 27; j++) acc[j] += p[j] * f;
            }
            for (let j = 0; j < 27; j++) acc[j] = acc[j] * (0.55 + 0.45 * fMax) + shArt[j];
            for (let iy = 0; iy < ny; iy++) {
              sh.set(acc);
              sh[27] = r.dp.open ? 0.5 : 1;                                             // interior sky occlusion
              if (iy === 0) for (let j = 3; j < 27; j++) sh[j] *= 0.85;               // near the floor: a little less directional
              put(pr[i], iy, pr[i + 1], sh);
            }
          }
        }
        tex.needsUpdate = true;
      },
    };
  })();

  // ---- Point-light shadow budget (HQ): only the most relevant lit lamps cast cube shadows ----
  // The number of casters stays fixed while the regime (HQ + lamps on) holds, so swapping which lamps cast never
  // compiles a new program: spare slots go to unlit lamps whose shadow maps are never refreshed.
  const SHADOW_BUDGET = (window.CASA_QUALITY && window.CASA_QUALITY.pointShadowBudget) ?? 4;
  const shadowLamps = [];
  for (const k of ZONE_KEYS) for (const dl of ZONES[k].lights) if (dl.canShadow) shadowLamps.push({ dl, zone: k });
  // A ring or pendant would throw giant shadows from the point light that stands for it: the fixture itself casts none
  {
    const at = new THREE.Vector3(), ball = new THREE.Sphere();
    realView.updateMatrixWorld(true);
    realView.traverse(o => {
      if (!o.isMesh || !o.castShadow || o.isInstancedMesh) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (ball.radius < 0.75 && shadowLamps.some(s => { s.dl.light.getWorldPosition(at); return Math.hypot(at.x - ball.center.x, at.z - ball.center.z) < 0.7 && ball.center.y > at.y - 0.45; })) o.castShadow = false;
    });
  }
  let shadowKey = '', shadowSlots = 0;
  const _camLocal = new THREE.Vector3();
  const cameraRoom = () => {
    _camLocal.copy(camera.position).sub(world.position);
    return ROOM_BOUNDS.find(r => _camLocal.x > r.x0 && _camLocal.x < r.x1 && _camLocal.z > r.z0 && _camLocal.z < r.z1 && _camLocal.y < r.h + 0.4);
  };
  function updatePointShadows(force) {
    const slots = shadowSlots;
    const room = cameraRoom();
    const ref = room ? _camLocal : _camLocal.copy(controls.target).sub(world.position);
    const key = slots + '|' + (room ? room.key : Math.round(ref.x / 3) + ',' + Math.round(ref.z / 3));
    if (!force && key === shadowKey) return;
    shadowKey = key;
    const ranked = shadowLamps.map(s => {
      const p = s.dl.light.position, lit = s.dl.light.intensity > 0;
      return { s, lit, score: (lit ? 0 : 1e6) + (room && s.zone === room.key ? 0 : 1e3) + Math.hypot(p.x - ref.x, p.y - ref.y, p.z - ref.z) };
    }).sort((a, b) => a.score - b.score);
    ranked.forEach((e, i) => {
      const cast = i < slots, L = e.s.dl.light;
      if (L.castShadow !== cast) renderer.shadowMap.needsUpdate = true;
      if (cast && !L.shadow.map) L.shadow.needsUpdate = true;        // every caster gets a map once, lit or not
      L.castShadow = cast;
      L.shadow.autoUpdate = cast && e.lit;                            // unlit spare casters keep their first map
    });
  }
  // Eye adaptation: indoors by day the exposure opens up like a camera metering the room (windows then read bright,
  // as in interior photography); apply() sets the base exposure and how much an enclosed room may add.
  let exposureBase = 1, interiorBoost = 1;
  scene.onBeforeRender = () => {
    const room = interiorBoost !== 1 && cameraRoom();
    renderer.toneMappingExposure = exposureBase * (room ? (DAYLIGHT_PROFILE[room.key] && DAYLIGHT_PROFILE[room.key].open ? Math.sqrt(interiorBoost) : interiorBoost) : 1);
    if (shadowSlots) updatePointShadows(false);              // cheap: re-ranks only when the camera changes room / 3 m cell
  };

  let prevTone = null, wallMode = 'solid', compiledReal = false, compiledHq = false;
  function syncStudioModeUI() {
    const real = $('real').checked, hq = real && $('hq').checked, night = $('night').checked;
    const mode = hq ? 'hq' : (real ? 'real' : 'plan');
    for (const b of document.querySelectorAll('[data-vmode]')) {
      b.classList.toggle('on', b.dataset.vmode === mode);
    }
    const nb = $('btnNightQuick');
    if (nb) {
      nb.classList.toggle('on', night);
      nb.textContent = night ? '🌙' : '☀️';
      nb.title = night ? 'Modo noche activo (clic para pasar a día)' : 'Modo día activo (clic para pasar a noche)';
    }
  }
  function useEnv(h, painted, solar) {          // HDRI sky light when loaded, the painted sky otherwise
    scene.environment = h ? h.env : painted;
    scene.environmentIntensity = h ? h.scale : 1;
    scene.environmentRotation.y = h ? h.sunAz - Math.atan2(solar.vec.z, solar.vec.x) : 0;
  }
  let fxNoticeTimer = 0;
  function showFxNotice(text = 'Sin conexión: texturas en calidad básica') {
    const el = $('fxNotice');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(fxNoticeTimer);
    fxNoticeTimer = setTimeout(() => { el.hidden = true; }, 9000);
  }
  let sunKey = '';
  function apply(skipRender = false) {          // checkboxes + sun time/season + walls + per-space & natural daylight lighting
    const real = $('real').checked, roof = $('roof').checked, hq = real && $('hq').checked;
    const solar = lastSolar = solarPos(sunHour, season);
    const elDeg = solar.el * 180 / Math.PI;
    const isNight = elDeg < -2, isGold = !isNight && elDeg < 14;
    const autoLights = $('night').checked || elDeg < 3;
    const masterActive = real && (lightState.override !== null ? lightState.override : autoLights);
    $('hour').value = sunHour;
    $('hourTxt').textContent = fmtHour(sunHour);
    const azDeg = solar.az * 180 / Math.PI;
    const dir = DIRS[Math.round(azDeg / 45) % 8];
    $('sunInfo').textContent = isNight ? (masterActive ? 'Noche · luces ON' : 'Noche · luces OFF') : `Sol ${Math.round(elDeg)}° ${dir}${isGold ? (sunHour < 13 ? ' · amanecer' : ' · atardecer') : ''}`;
    for (const b of document.querySelectorAll('.seasons button')) b.classList.toggle('on', b.dataset.s === season);
    for (const b of document.querySelectorAll('.walls button')) b.classList.toggle('on', b.dataset.w === wallMode);
    syncStudioModeUI();

    // Apply wall visibility mode: solid | xray (semi-transparent) | hidden
    for (const m of wallBatch) m.visible = wallMode === 'solid';
    for (const wr of wallRecords) {
      if (wr.baked) wr.mesh.layers.set(wallMode === 'solid' ? PARKED : 0);
      if (wallMode === 'hidden') {
        wr.mesh.visible = false;
      } else if (wallMode === 'xray') {
        wr.mesh.visible = true;
        wr.mesh.material = wallXrayMat;
        wr.mesh.castShadow = false;
      } else {
        wr.mesh.visible = true;
        wr.mesh.material = wr.mat;
        wr.mesh.castShadow = true;
      }
    }
    for (const om of openingMeshes) om.visible = (wallMode !== 'hidden');

    planView.visible = !real;
    realView.visible = real;
    roofView.visible = roof;
    // Always keep invisible shadow-casting roof active in realistic mode when "Techo" is hidden so sun & interior lighting ALWAYS behave as if the roof is installed!
    shadowRoof.visible = real && !roof;
    roofFixtures.visible = roof;
    aoGroup.visible = real;
    physSky.visible = false;                     // real modes turn it on below
    tags.visible = $('tags').checked;
    for (const sp of tags.children) sp.position.y = (roof ? 3.3 : H) + 0.5;
    roomTags.visible = $('roomTags').checked;
    for (const sp of roomTags.children) sp.position.y = roof ? 3.55 : ((sp.userData.baseH || H) + 0.16);

    // Precompute natural daylight envelope for window-portal & open-gallery bounce (0 at night)
    const dayRaw = real && !isNight ? Math.max(0, Math.min(1, (elDeg + 2) / 22)) : 0;
    const dayCurve = dayRaw * dayRaw * (3 - 2 * dayRaw); // smoothstep -2°..20°
    const highDayT = Math.max(0, Math.min(1, (elDeg - 10) / 36));
    _daySkyCol.setRGB(
      0.74 + 0.21 * highDayT,
      0.83 + 0.14 * highDayT,
      0.95 + 0.05 * highDayT
    );
    _dayWarmCol.setRGB(
      1.0,
      0.79 + 0.16 * highDayT,
      0.56 + 0.30 * highDayT
    );

    // Apply per-space ON/OFF artificial state; natural daylight goes to the probe grid
    const toneSpec = TONES[lightState.tone] || TONES.warm;
    let activeHouseW = 0, activeInteriorW = 0, anyLightOn = false;
    const artFill = {};
    // Two shader regimes only: every lamp light in the shader while any lamp is on (unlit zones at intensity 0), none
    // otherwise. Toggling single zones never recompiles; both regimes are precompiled by transitionVisualMode().
    const lampsLive = masterActive && ZONE_KEYS.some(k => lightState.zones[k]);
    // Light cast by the lamps, white-balanced 40 % towards neutral like an interior photo (the tone stays visible
    // in the fixtures themselves); Neutral tone mapping no longer bleaches the warm cast the way ACES did.
    const lampCol = _lampCol.copy(toneSpec.col).lerp(WHITE, 0.4);
    for (const k of ZONE_KEYS) {
      const Z = ZONES[k];
      const on = masterActive && !!lightState.zones[k];
      const c = Z.tintable ? toneSpec.col : STREET_COL;
      if (on) anyLightOn = true;
      Z.group.visible = on;
      // Keep floor light pools of roof-bound fixtures active even when roof is hidden (only hide floating ceiling halos)
      Z.roofGroup.visible = on;
      for (const ch of Z.roofGroup.children) {
        if (ch.userData && ch.userData.ceilOnly) ch.visible = roof;
      }
      Z.washMat.color.copy(c);
      Z.poolMat.color.copy(c);
      Z.bolConeMat.color.copy(c);
      Z.cutWashMat.color.copy(c);
      Z.haloMat.color.copy(c);
      Z.haloMat.opacity = hq ? 0.22 : 0.5;                   // Realista has bloom of its own
      Z.ledMat.color.copy(c).multiplyScalar(1.08);
      Z.lensMat.color.set(on ? (Z.tintable ? toneSpec.lens : 0xffdf9e) : 0x55524c);
      Z.lensMat.emissive.copy(on ? c : new THREE.Color(0x000000));
      Z.lensMat.emissiveIntensity = on ? (hq ? 3.4 : 2.5) : 0;

      let artSum = 0;
      for (const dl of Z.lights) {
        dl.light.visible = lampsLive;
        dl.light.intensity = (on ? dl.power : 0) * LU;
        dl.light.color.copy(dl.tintable ? lampCol : STREET_COL);
        if (on) artSum += dl.power;
      }
      if (artSum > 0) artFill[k] = +artSum.toFixed(2);
      if (on && Z.house) activeHouseW += Z.watts;
      if (on && Z.interior) activeInteriorW += Z.watts;
    }
    bollards.forEach((b, i) => bollardU.uBol.value[i].set(...b.p, masterActive && lightState.zones[b.zone] ? 1 : 0));
    bollardU.uBolN.value = lampsLive ? bollards.length : 0;
    bollardU.uBolCol.value.copy(STREET_COL).multiplyScalar(isNight ? 5 : 1.5);
    syncLightUI(masterActive && anyLightOn, activeHouseW);
    dayProbes.update(real, dayCurve, solar, isGold, _daySkyCol, _dayWarmCol, artFill, lampCol);
    interiorBoost = isNight ? 0.74 : 1 + 0.7 * dayCurve;       // the eye (or the camera) adapts to the room: down at night, lamps on
    shadowSlots = hq && lampsLive ? Math.min(SHADOW_BUDGET, shadowLamps.length) : 0;
    updatePointShadows(true);

    if (hq) {
      Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 45, bottom: -45 });
    } else {
      Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 75, bottom: -75 });
    }
    sun.shadow.camera.updateProjectionMatrix();

    if (real) {
      loadNature();
      if (!hdri.loading.day && (hq || CASA_QUALITY.tier !== 'low')) loadHdriEnv();   // first 3D: its sky light (the low tier waits for Realista)
      // Day values follow a clear sky's real ratio: the sun gives about five times the light of the whole sky, so
      // shadows read as shadows. plan is what the still-camera refinement (25) samples: sky radiance x 2pi and bounce.
      const photo = isNight ? null : skyPhoto[isGold ? 'gold' : 'day'], sky = isNight ? null : isGold ? hdri.gold : hdri.day;
      const dome = physSky.material.uniforms;
      dome.uPhoto.value = photo ? 1 : 0;
      dome.tPhoto.value = photo;
      if (photo) dome.uTurn.value = sky ? sky.sunAz - Math.atan2(solar.vec.z, solar.vec.x) : 0;
      physSky.visible = hq || !!photo;
      dome.uSun.value.copy(solar.vec);
      dome.uSunEl.value = solar.el;
      if (isNight) {
        scene.background = skyNight; scene.fog = hazeNight;
        useEnv(null, envNight, solar);
        scene.environmentIntensity *= 0.55;
        sun.position.copy(MOON_DIR).multiplyScalar(120);
        sun.color.set(0xa4bfe8); sun.intensity = 0.20 * LU;
        if (masterActive && anyLightOn) {
          hemi.color.set(0x3a5680); hemi.groundColor.set(0x181c22); hemi.intensity = 0.24 * LU;
        } else {
          hemi.color.set(0x2c4670); hemi.groundColor.set(0x0f1520); hemi.intensity = 0.22 * LU;
        }
        exposureBase = 1.25;
        moonSprite.visible = !hq;
        starField.visible = !hq;
        hqParams = { on: hq, exposure: 1.00, bloom: 0.30, thresh: 0.95, ao: 0.85, plan: { day: false } };
      } else {
        const t = isGold ? Math.max(0, Math.min(1, (elDeg + 2) / 16)) : Math.min(1, (elDeg - 14) / 45);
        scene.background = isGold ? skyGold : skyDay; scene.fog = isGold ? hazeGold : hazeDay;
        if (isGold && !hdri.gold && hdri.loading.day) loadHdriEnv('gold');   // first golden hour, once the start-up load has begun
        useEnv(sky, isGold ? envGold : envDay, solar);
        sun.position.copy(solar.vec).setY(Math.max(solar.vec.y, 0.06)).multiplyScalar(120).add(sun.target.position);
        if (isGold) {
          sun.color.setRGB(1, 0.50 + 0.32 * t, 0.22 + 0.42 * t);
          sun.intensity = (0.25 + 1.05 * t) * LU;
          hemi.color.setRGB(0.80, 0.76, 0.86); hemi.groundColor.setRGB(0.42, 0.33, 0.26); hemi.intensity = (0.20 + 0.10 * t) * LU;
          scene.environmentIntensity *= 0.55 + 0.25 * t;
          exposureBase = 1.45 - 0.25 * t;
          dome.uGain.value.set(1.0, 0.86, 0.74).multiplyScalar(0.55 + 0.45 * t);
          dome.uHaze.value.setRGB(0.62, 0.46, 0.38).multiplyScalar(0.55 + 0.45 * t);
          hqParams = { on: hq, exposure: 1.0, bloom: 0.24, thresh: 1.6, ao: 0.85 };
        } else {
          sun.color.setRGB(1, 0.90 + 0.05 * t, 0.76 + 0.13 * t);
          sun.intensity = (1.25 + 0.40 * t) * LU;
          hemi.color.setRGB(0.72, 0.84, 1.0); hemi.groundColor.setRGB(0.52, 0.47, 0.38); hemi.intensity = 0.26 * LU;
          scene.environmentIntensity *= 0.80;
          exposureBase = 1.0;
          dome.uGain.value.set(1.05, 1.22, 1.5);
          dome.uHaze.value.setRGB(0.62, 0.74, 0.90);
          hqParams = { on: hq, exposure: 1.0, bloom: 0.12, thresh: 2.2, ao: 0.85 };
        }
        hqParams.plan = { day: true, sky: hemi.color.clone(), skyI: 3.3 * hemi.intensity, bounce: hemi.groundColor.clone().lerp(hemi.color, 0.35), bounceI: 0.70 * hemi.intensity };
        scene.fog.color.copy(dome.uHaze.value);
        sunSprite.visible = !photo && !hq && elDeg > -1;
        moonSprite.visible = false;
        starField.visible = false;
        sunSprite.position.copy(solar.vec).multiplyScalar(850);
        sunSprite.material.color.setRGB(1, isGold ? 0.68 + 0.28 * t : 1, isGold ? 0.38 + 0.48 * t : 1);
      }
      if (isNight) sunSprite.visible = false;
    } else {
      scene.background = flat; scene.environment = null; scene.fog = null;
      sun.position.set(solar.vec.x * 120, Math.max(solar.vec.y, 0.45) * 120, solar.vec.z * 120 - 8);
      sun.color.set(0xfff3df); sun.intensity = 0.5 * LU;
      hemi.color.set(0xffffff); hemi.groundColor.set(0xb8b0a2); hemi.intensity = 0.62 * LU;
      exposureBase = 0.84;
      sunSprite.visible = false;
      moonSprite.visible = false;
      starField.visible = false;
      hqParams = { on: false, exposure: 0.84, bloom: 0, thresh: 1, ao: 0 };
    }

    syncPbrMaterials(hq);
    const P = hq ? loadRealPbr() : null;
    const tone = real ? THREE.CustomToneMapping : THREE.NoToneMapping;   // the AgX grade of 01-core.js; exposures above are set for it
    renderer.toneMapping = tone;
    wallMat.color.set(real ? 0xe8e4dc : 0xf3f0e9);
    const wallMaps = `${!!wallMat.map}${!!wallMat.normalMap}${!!wallMat.roughnessMap}`;
    wallMat.map = real ? (hq && P && P.stucco && P.stucco.d ? P.stucco.d : stuccoTex) : null;
    wallMat.normalMap = real ? (hq && P && P.stucco && P.stucco.n ? P.stucco.n : stuccoNorm) : null;
    wallMat.roughnessMap = hq && P && P.stucco && P.stucco.r ? P.stucco.r : null;
    wallMat.normalScale.set(hq ? 0.45 : 0.55, hq ? 0.45 : 0.55);
    if (wallMaps !== `${!!wallMat.map}${!!wallMat.normalMap}${!!wallMat.roughnessMap}`) wallMat.needsUpdate = true;   // new program only when a map slot appears/disappears
    cutMat.color.set(real ? 0xc4b9a2 : 0x343a40);
    // Exterior window glow reacts to active interior rooms & warm/cool tone
    const winGlow = totalInteriorInstalledW > 0 ? activeInteriorW / totalInteriorInstalledW : 0;
    // In the real modes the glass is clear and the lit room shows through it; the plan's opaque panes glow instead.
    const paneGlow = !real && winGlow > 0.05;
    glassMat.color.set(real ? 0x2c3a38 : paneGlow ? toneSpec.win : 0x9cc3d8);
    glassMat.emissive.copy(paneGlow ? toneSpec.col : new THREE.Color(0x000000));
    glassMat.emissiveIntensity = paneGlow ? 0.25 * Math.min(1, winGlow * 1.15) : 0;
    glassMat.opacity = real ? 0.10 : paneGlow ? 0.42 + 0.14 * Math.min(1, winGlow) : 0.38;
    if (carDrlMat) carDrlMat.emissiveIntensity = anyLightOn ? (hq ? 2.4 : 1.8) : 0.75;
    if (carClawMat) carClawMat.emissiveIntensity = anyLightOn ? (hq ? 1.35 : 1.15) : 0.45;
    if (tone !== prevTone) {
      prevTone = tone;
      scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    }
    renderer.shadowMap.needsUpdate = true;       // sun, lights, walls or visibility may have changed
    updateCompass();
    if (sunKey !== `${sunHour}|${season}`) {      // slider, quick hours, night, «Un día de sol», tour, reset: the panels follow
      sunKey = `${sunHour}|${season}`;
      document.dispatchEvent(new Event('casa:sun'));
    }
    if (skipRender !== true) render();
    save();
  }

