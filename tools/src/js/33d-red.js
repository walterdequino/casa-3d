  // ============================================================================
  // NETWORK PLAN (its own dock button and HUD, independent of the electrical plan): fibre drop from the box on the
  // pilar (L.M.) to the rack in Oficina Walter (ONT + router + PoE switch), Cat6A runs in the ceiling plenum, the PoE access
  // points (the owner moves, adds and removes them: layout key 'net', 01b / 29c), the door phone, the security cameras' runs
  // (setCams(), from 33h-seguridad.js) and an estimated Wi-Fi coverage map in 5 GHz or 2.4 GHz. Points are built by
  // pointPlan() (33-elec.js). jacks: Cat6A runs a point takes in the rack's patch panel; poeW: the PoE class budget per
  // port, IEEE 802.3af 15,4 W / 802.3at 30 W at the switch (ASSUMED until the equipment is chosen).
  // ============================================================================
  const redPlan = (() => {
    const btn = $('btnRedPlan'), hud = $('redHud');

    // Rack on the west wall of Oficina Walter at +1,85 m: between the desk (north wall) and the shelf (z 16,58), clear of
    // door P3 (z 17,89-18,79) and window V4 (east wall); the UPS outlet is beside it (electrical plan, of2_ups)
    const RACK = { x: 13.70, z: 16.20, y: 1.85, top: 2.02 };
    const RACK_EQ = { sw: 24, patch: 24 };         // what the rack spec below plans: 24-port PoE+ switch, 24-port patch panel

    // ---- Wi-Fi coverage (y 0.055 m), an ESTIMATE from the COST 231 multi-wall (Motley-Keenan) indoor model, in two bands:
    // free-space loss from 1 m (20·log10(MHz) − 27.55: 47.3 dB at 5.5 GHz, 40.2 dB at 2.442 GHz) + 20·log10(d) + a fixed loss
    // per wall crossed. d is the straight line from the device to a phone at 1 m; the walls are counted in plan.
    // The distance term stays free-space because the walls are counted one by one (a site-general exponent, ITU-R P.1238,
    // already includes typical walls and would count them twice); measured at 5 GHz in offices with plaster walls, that same
    // form fits with an exponent of 2.06 and 5.25 dB per wall (Adame et al., arXiv 1812.00667). Wall losses are ASSUMED (no
    // site survey), 5 GHz / 2.4 GHz:
    //  - envelope wall (heated room on ONE side only): steel frame with foil-faced glass wool, 25 / 24 dB. ITU-R P.2109-1 gives
    //    a median building entry loss of 16.5 / 15.2 dB for "traditional" buildings and 31.8 / 30.6 dB for "thermally-efficient"
    //    ones (foil-backed panels); this house has foil in the walls but clear, uncoated glazing: between the two. Foil stops
    //    both bands alike, so the band changes little here.
    //  - any other wall, 8 / 5 dB: partitions (metal studs + plasterboard) and the walls with no heated side at all (the
    //    Cochera / Quincho divider, the asador side wall, the entry wing), which have no reason to carry foil insulation. The
    //    IEEE 802.11ax residential model takes 5 dB per wall; trade tables give drywall 5-10 dB at 5 GHz and 3-6 dB at 2.4 GHz.
    //  - the same steel frame where it carries the thin stone veneer (08: east end of the Cochera / Quincho divider and
    //    the asador's east wall; no masonry anywhere, the whole house is steel frame), 13 / 8 dB: + 5 / 3 for the 4 cm veneer
    //    taken as concrete, ITU-R P.2040 Table 3 (εr 5.24, σ = 0.0462·f^0.7822 S/m → ≈ 125 dB/m at 5.5 GHz, 66 at 2.4).
    //    Conservative: stone alone loses less (marble in the same table, ≈ 16 dB/m); the adhesive bed is closer to concrete.
    //  - clear double glazing (no low-e), 4 / 2 dB: P.2040 slabs of 4 mm glass with a 9-12 mm gap give 4.5-5.8 / 0.8-1.3 dB
    //    averaged over the angle, trade tables 0-7 / 2-4 dB. Open doorways are free (a closed wooden door takes 3-6 dB more).
    // Every device: 20 dBm EIRP in both bands (ASSUMED until the equipment is known), below the Argentine limit (Res. 581/2018,
    // annex: 23 dBm in 5150-5250 MHz, 30 in 5250-5350, 36 in 5725-5850 and in 2400-2483.5), outside any closed metal cabinet.
    // Downlink only: a phone transmits with less power, so its uplink is weaker than the map. Furniture and people are not
    // modelled. ch / tones / sens: channel width (MHz), its 802.11ax data tones and the dB its sensitivity loses against 20 MHz.
    // blur: ± pixels, crest: metres between the drawn rings.
    const EIRP = 20, RX_Y = 1.0, STREAMS = 2;
    const RADIO = {
      5: { name: '5 GHz', mhz: 5500, db: { ext: 25, part: 8, stone: 13, glass: 4 }, ch: 80, tones: 980, sens: 6, blur: 3, crest: 1.8 },
      2.4: { name: '2,4 GHz', mhz: 2442, db: { ext: 24, part: 5, stone: 8, glass: 2 }, ch: 20, tones: 234, sens: 0, blur: 5, crest: 2.7 },
    };
    const BAND_KEYS = Object.keys(RADIO);
    for (const R of Object.values(RADIO)) R.l1m = 20 * Math.log10(R.mhz) - 27.55;
    // Top link rate at a level: IEEE 802.11ax minimum sensitivity at 20 MHz (dBm) and bits per tone, MCS 0 to 11; two streams,
    // 13.6 µs symbol. The level is a floor every device must meet: real ones do a few dB better
    const MCS = [[-82, 0.5], [-79, 1], [-77, 1.5], [-74, 2], [-70, 3], [-66, 4], [-65, 4.5], [-64, 5], [-59, 6], [-57, 20 / 3], [-54, 7.5], [-52, 25 / 3]];
    const linkRate = (dbm, R) => MCS.reduce((r, [min, bits]) => (dbm >= min + R.sens ? STREAMS * R.tones * bits / 13.6 : r), 0);
    const STONE = [[17.65, 26.0, 19.6, 26.3], [17.5, 20.3, 17.8, 21.35]];   // stone-clad wall stretches [x0, z0, x1, z1] (08)
    const stoneAt = (x, z) => STONE.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
    // Wall centrelines from the plan + the Quincho / Cochera steel frame divider (z 26.15, closed full width in the 3D model, 04)
    const wifiWalls = [];
    for (const [wx, wz, ww, wd] of D.walls) {
      if (Math.max(ww, wd) < 0.25) continue;      // ignore tiny corner stubs
      if (ww >= wd) wifiWalls.push([wx, wz + wd / 2, wx + ww, wz + wd / 2]);
      else          wifiWalls.push([wx + ww / 2, wz, wx + ww / 2, wz + wd]);
    }
    wifiWalls.push([13.55, 26.16, 19.55, 26.16]);
    for (const [ox, oz, ow, od, , , glazed] of D.openings) {   // glazing: its centreline, flagged (5th value)
      if (glazed) wifiWalls.push(ow >= od ? [ox, oz + od / 2, ox + ow, oz + od / 2, 1] : [ox + ow / 2, oz, ox + ow / 2, oz + od, 1]);
    }
    // Heated rooms decide the wall type: one heated side = envelope, two or none = no foil
    const heated = ROOM_BOUNDS.filter(r => r.sec === 'Interior');
    const indoors = (x, z) => heated.some(r => x > r.x0 - 0.2 && x < r.x1 + 0.2 && z > r.z0 - 0.2 && z < r.z1 + 0.2);
    // Footprint (roof outlines + Deck Oeste) clips the map to the house
    const maskRects = D.roof.map(([x, z, w, d]) => [x - 0.08, z - 0.08, x + w + 0.08, z + d + 0.08]);
    maskRects.push([10.18, 13.52, 12.32, 17.75]);
    const inFootprint = (x, z) => maskRects.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
    function segsIntersect(ax, az, bx, bz, cx, cz, dx, dz) {   // 0, or where along a→b the segments cross
      const r1x = bx - ax, r1z = bz - az, r2x = dx - cx, r2z = dz - cz;
      const denom = r1x * r2z - r1z * r2x;
      if (Math.abs(denom) < 1e-7) return 0;
      const qpx = cx - ax, qpz = cz - az;
      const t = (qpx * r2z - qpz * r2x) / denom;
      if (t <= 0.02 || t >= 0.98) return 0;
      const u = (qpx * r1z - qpz * r1x) / denom;
      return u >= 0 && u < 1 ? t : 0;             // half-open: a ray through the joint of two wall pieces counts once
    }
    const newTally = () => ({ ext: 0, part: 0, stone: 0, glass: 0 });
    // The walls, by type, between a device and plan point (x, z)
    function crossed(ap, x, z, n) {
      n.ext = n.part = n.stone = n.glass = 0;
      for (const w of wifiWalls) {
        const t = segsIntersect(ap.x, ap.z, x, z, w[0], w[1], w[2], w[3]);
        if (!t) continue;
        if (w[4]) { n.glass++; continue; }
        const px = ap.x + t * (x - ap.x), pz = ap.z + t * (z - ap.z), ox = w[1] === w[3] ? 0 : 0.35, oz = 0.35 - ox;
        n[indoors(px + ox, pz + oz) + indoors(px - ox, pz - oz) === 1 ? 'ext' : stoneAt(px, pz) ? 'stone' : 'part']++;
      }
      return n;
    }
    // dBm at (x, z) from a device, with the walls crossed() found
    const level = (ap, x, z, n, R) => EIRP - R.l1m - 20 * Math.log10(Math.max(1, Math.hypot(x - ap.x, z - ap.z, ap.y - RX_Y)))
      - n.ext * R.db.ext - n.part * R.db.part - n.stone * R.db.stone - n.glass * R.db.glass;

    // ---- One map per device and band, computed when first asked for and kept by position: moving one access point costs one
    // map, changing the band costs nothing. Straight rays give knife-sharp shadows and window "beams"; a real edge blurs over
    // about one Fresnel zone (√(λ·d) ≈ 0.5 m at 5 m in 5 GHz, 0.8 m in 2.4 GHz), so each map is box-averaged in power over
    // about ± half of that. ponytail: the blur stands in for diffraction; a ray-tracing / UTD model would replace it. ----
    const hmX0 = 8.15, hmX1 = 19.75, hmZ0 = 5.45, hmZ1 = 32.15, hmW = 148, hmH = 340, NPX = hmW * hmH;
    const pxX = px => hmX0 + (px + 0.5) / hmW * (hmX1 - hmX0), pxZ = py => hmZ0 + (py + 0.5) / hmH * (hmZ1 - hmZ0);
    function boxSum(src, horiz, BLUR) {            // ± BLUR px running sum along rows or columns
      const out = new Float32Array(NPX), [len, lines, step, jump] = horiz ? [hmW, hmH, 1, hmW] : [hmH, hmW, hmW, 1];
      for (let l = 0; l < lines; l++) for (let i = 0; i < len; i++) {
        let s = 0;
        for (let j = Math.max(0, i - BLUR); j <= Math.min(len - 1, i + BLUR); j++) s += src[l * jump + j * step];
        out[l * jump + i * step] = s;
      }
      return out;
    }
    const blurred = (src, px) => boxSum(boxSum(src, true, px), false, px);
    let inside = null;                             // footprint pixels, on first use
    const weight = {}, fields = new Map();
    function fieldOf(ap) {                         // { 5: dBm per pixel, 2.4: ... }
      const id = [ap.x, ap.y, ap.z].join();
      if (fields.has(id)) return fields.get(id);
      if (!inside) {
        inside = new Uint8Array(NPX);
        for (let py = 0, i = 0; py < hmH; py++) for (let px = 0; px < hmW; px++, i++) inside[i] = inFootprint(pxX(px), pxZ(py)) ? 1 : 0;
        for (const b of BAND_KEYS) weight[b] = blurred(inside, RADIO[b].blur);
      }
      const mw = BAND_KEYS.map(() => new Float32Array(NPX)), n = newTally();   // mW, footprint pixels only: the average never leaks in from outside
      for (let py = 0, i = 0; py < hmH; py++) for (let px = 0; px < hmW; px++, i++) {
        if (!inside[i]) continue;
        const x = pxX(px), z = pxZ(py);
        crossed(ap, x, z, n);
        BAND_KEYS.forEach((b, k) => { mw[k][i] = 10 ** (level(ap, x, z, n, RADIO[b]) / 10); });
      }
      const out = {};
      BAND_KEYS.forEach((b, k) => {
        const num = blurred(mw[k], RADIO[b].blur);
        out[b] = num.map((v, i) => (inside[i] ? 10 * Math.log10(v / weight[b][i]) : -200));
      });
      if (fields.size > 24) fields.delete(fields.keys().next().value);
      fields.set(id, out);
      return out;
    }

    // ---- The access points: AP_DEF is this project's arrangement, layout 'net' what the owner changed. n: its number, 1 to
    // MAX_AP; face: 'ceil' or the side a wall looks at; on: off leaves it drawn faint and out of every count.
    // AP 1 sits where the model gives the North end (bathroom, dressing room) its best level without losing Oficina Walter,
    // the laundry or the deck: 0,6 m from that office's South wall and in line with its door, 0,5 m off the metal of the split
    // over that door. The rack's router keeps its Wi-Fi off, unless the owner turns it on or no access point is left. ----
    const MAX_AP = 4, WALL_AP_Y = 2.20, CEIL = { mount: 'ceil', size: [0.22, 0.045, 0.22] }, WALL = { mount: 'wall', size: [0.22, 0.22, 0.06] };
    const AP_DEF = { router: false, aps: [{ n: 1, x: 14.40, z: 14.95, face: 'ceil', on: true }, { n: 2, x: 12.90, z: 24.00, face: 'ceil', on: true }] };
    const ceilY = room => (ROOM_BOUNDS.find(r => r.key === room) || { h: H }).h - 0.03;
    const r3 = v => Math.round(v * 1000) / 1000, asPlaced = (n, s, on = true) => ({ n, x: r3(s.x), z: r3(s.z), face: s.face, on });
    // A saved or shared arrangement can bring anything: only access points on a real ceiling or wall come through, each with
    // its height and room worked out here
    function readNet() {
      const v = layout.get('net'), list = v && Array.isArray(v.aps) ? v.aps : AP_DEF.aps, aps = [];
      for (const a of list.slice(0, 50)) {
        if (!a || aps.length >= MAX_AP || !Number.isInteger(a.n) || a.n < 1 || a.n > MAX_AP || aps.some(o => o.n === a.n) || !Number.isFinite(a.x) || !Number.isFinite(a.z)) continue;
        const ceil = a.face === 'ceil', s = placeTool.nearest({ ...(ceil ? CEIL : WALL), y: ceil ? H - 0.03 : WALL_AP_Y, allow: q => q.face === a.face && !(ceil && q.room === 'deck') }, a.x, a.z, 0.12);
        if (s) aps.push({ ...asPlaced(a.n, s, a.on !== false), y: ceil ? ceilY(s.room) : WALL_AP_Y, room: s.room });
      }
      if (list !== AP_DEF.aps && list.length && !aps.length) return readDefault();
      return { router: !!(v && v.router === true), aps: aps.sort((a, b) => a.n - b.n) };
    }
    const readDefault = () => ({ router: false, aps: AP_DEF.aps.map(a => { const room = roomAtPlan(a.x, a.z).key; return { ...a, y: ceilY(room), room }; }) });
    function saveNet(aps, router = net.router) {
      const next = { router, aps: aps.map(({ n, x, z, face, on }) => ({ n, x, z, face, on })) };
      layout.set('net', JSON.stringify(next) === JSON.stringify(AP_DEF) ? null : next);
    }
    let net = readNet(), live = [];                // live: the devices giving Wi-Fi now, [{ k (0 the router, n an access point), x, y, z, label, from }]
    const routerOn = () => net.router || !net.aps.some(a => a.on);
    const sources = () => [...(routerOn() ? [{ k: 0, x: RACK.x + 0.05, z: RACK.z, y: RACK.y, label: 'Router', from: 'del router' }] : []),
      ...net.aps.filter(a => a.on).map(a => ({ k: a.n, x: a.x, z: a.z, y: a.y, label: `AP ${a.n}`, from: `del AP ${a.n}` }))];

    // ---- What each level allows: usual rules of thumb (−67 dBm for video calls, −70 for browsing, −80 for a bare
    // connection that drops), not a standard; the grade names are what the Recomendaciones panel reads ----
    const BANDS = [[-67, 'Óptimo', 'videollamadas y streaming'], [-70, 'Bueno', 'navegar y mensajes'],
      [-80, 'Regular', 'lento, puede cortarse'], [-Infinity, 'Débil', 'sin servicio confiable']];
    const grade = v => BANDS.find(b => v >= b[0])[1];
    const RAMP = [[-50, 16, 185, 129], [-66, 34, 197, 94], [-69, 190, 200, 20], [-75, 245, 158, 11], [-80, 239, 96, 46], [-88, 220, 38, 38]];
    function rampRgb(dbm) {
      if (dbm >= RAMP[0][0]) return RAMP[0].slice(1);
      for (let i = 0; i < RAMP.length - 1; i++) {
        const a = RAMP[i], b = RAMP[i + 1];
        if (dbm >= b[0]) { const t = (a[0] - dbm) / (a[0] - b[0]); return [1, 2, 3].map(k => Math.round(a[k] + (b[k] - a[k]) * t)); }
      }
      return RAMP[RAMP.length - 1].slice(1);
    }
    const dbmTxt = v => String(Math.round(v)).replace('-', '−');
    const num0 = v => Math.round(v).toLocaleString('es-AR'), w1 = v => String(v).replace('.', ',');

    // ---- Each room is graded by the signal that 90 % of its floor gets (the 10th percentile of its map pixels), not by
    // its worst corner: one shadowed strip should not paint a whole room red. by: the device that serves most of it ----
    const statsCache = new Map();
    function roomStats(b) {
      const id = `${b}|${live.map(s => [s.k, s.x, s.y, s.z].join()).join('|')}`;
      if (statsCache.has(id)) return statsCache.get(id);
      const maps = live.map(s => fieldOf(s)[b]);
      const out = ROOM_BOUNDS.map(r => {
        const px0 = Math.ceil((r.x0 - hmX0) / (hmX1 - hmX0) * hmW - 0.5), px1 = Math.floor((r.x1 - hmX0) / (hmX1 - hmX0) * hmW - 0.5);
        const py0 = Math.ceil((r.z0 - hmZ0) / (hmZ1 - hmZ0) * hmH - 0.5), py1 = Math.floor((r.z1 - hmZ0) / (hmZ1 - hmZ0) * hmH - 0.5);
        const pts = [], wins = live.map(() => 0);
        for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) {
          const i = py * hmW + px;
          if (!inside[i]) continue;
          let top = 0;
          for (let k = 1; k < maps.length; k++) if (maps[k][i] > maps[top][i]) top = k;
          wins[top]++;
          pts.push([maps[top][i], px, py]);
        }
        pts.sort((a, c) => a[0] - c[0]);
        const [v, px, py] = pts[Math.floor(0.1 * (pts.length - 1))], p10 = Math.round(v);
        const nWeak = pts.findIndex(p => p[0] >= BANDS[1][0]), [, wx, wy] = pts[Math.floor(Math.max(0, nWeak) / 2)];   // below −70: share and middle spot
        return { key: r.key, name: r.name, r, p10, grade: grade(p10), rate: linkRate(p10, RADIO[b]), by: live[wins.indexOf(Math.max(...wins))].k,
          x: pxX(px), z: pxZ(py), weak: nWeak < 0 ? 1 : nWeak / pts.length, wx: pxX(wx), wz: pxZ(wy) };
      });
      if (statsCache.size > 24) statsCache.clear();
      statsCache.set(id, out);
      return out;
    }
    // Why a room (or a strip of it) is weak: the walls between the AP that serves that spot best and the spot itself
    const showWhy = s => s.p10 < BANDS[1][0] || s.weak >= 0.05;
    const WALL_WORDS = { ext: ['muro exterior con foil', 'muros exteriores con foil'], part: ['tabique o muro sin foil', 'tabiques o muros sin foil'],
      stone: ['muro con revestimiento de piedra', 'muros con revestimiento de piedra'], glass: ['vidrio', 'vidrios'] };
    function whyWeak(s, R) {
      const all = s.p10 < BANDS[1][0], x = all ? s.x : s.wx, z = all ? s.z : s.wz, tally = newTally();
      const best = live.map(ap => [level(ap, x, z, crossed(ap, x, z, tally), R), ap]).sort((a, b) => b[0] - a[0])[0][1];
      crossed(best, x, z, tally);
      const walls = Object.keys(tally).filter(t => tally[t]).map(t => `${tally[t]} ${WALL_WORDS[t][tally[t] > 1 ? 1 : 0]} (−${tally[t] * R.db[t]} dB)`);
      return `<b>${s.name}</b>: ${all ? 'su parte más floja' : `el ${Math.round(100 * s.weak)} % del piso baja de ${dbmTxt(BANDS[1][0])} dBm; esa zona`} queda a `
        + `${Math.hypot(x - best.x, z - best.z).toFixed(1).replace('.', ',')} m ${best.from}, ${walls.length ? `con ${walls.join(' + ')} en el medio` : 'sin muros en el medio: pesa la distancia'}.`;
    }
    // Rooms where a basic link is enough (the car, a phone passing by): the Recomendaciones panel flags them only
    // when even that fails
    const BASIC = new Set(['vestidor', 'bano_ppal', 'bano_serv', 'pasillo', 'lavadero', 'cochera', 'deck']);

    // ---- Metal near an access point (a split, a mirror, metal furniture) shadows and reflects its signal. Tagged objects near
    // the ceiling, as boxes in plan coordinates, read when first needed and again after another layer moved its own ----
    let bodies = null;
    function bodiesNow() {                         // [{ box, name, metal }]
      if (bodies) return bodies;
      bodies = [];
      world.updateMatrixWorld(true);
      (function walk(o, name) {
        for (const c of o.children) {
          const info = c.userData.info;
          if (info && (info.isRed || info.isRoom || /^Techos/.test(info.cat || ''))) continue;   // this plan's own symbols, floors, roofs
          const n = info ? info.name : name;
          if (c.isMesh && n && !c.userData.noPick) {
            const box = new THREE.Box3().setFromObject(c).translate(world.position.clone().negate());
            if (box.max.y > WALL_AP_Y - 0.15 && box.min.y < H) {
              const s = box.getSize(new THREE.Vector3()), m = [].concat(c.material)[0];
              bodies.push({ box, name: n, metal: Math.max(s.x, s.y, s.z) >= 0.3 && (m.metalness >= 0.6 || /split/i.test(n)) });
            }
          }
          walk(c, n);
        }
      })(world, '');
      return bodies;
    }
    const METAL_M = 0.3;
    function metalBy(a) {                          // name of the metal thing within METAL_M of an access point, or ''
      const p = new THREE.Vector3(a.x, a.y, a.z), b = bodiesNow().find(o => o.metal && o.box.distanceToPoint(p) < METAL_M);
      return b ? b.name.replace(/\s*\(.*$/, '') : '';
    }
    // Can an access point go there? Not on the deck's ceiling (there is none), a lamp or a cupboard, nor on top of a wall or
    // within 1 m of another one
    const doorHeads = D.openings.filter(o => o[7] && !o[6]).map(([x, z, w, d]) => (w >= d ? [x, z + d / 2, x + w, z + d / 2] : [x + w / 2, z, x + w / 2, z + d]));
    const wallGap = (x, z) => Math.min(...[...wifiWalls, ...doorHeads].map(([ax, az, bx, bz]) => {
      const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      return Math.hypot(x - ax - u * (bx - ax), z - az - u * (bz - az));
    }));
    function canTake(s, n) {
      const ceil = s.face === 'ceil';
      if (ceil && (s.room === 'deck' || wallGap(s.x, s.z) < 0.2)) return false;
      if (net.aps.some(a => a.n !== n && Math.hypot(a.x - s.x, a.z - s.z) < 1)) return false;
      const y = ceil ? ceilY(s.room) : WALL_AP_Y, [nx, nz] = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0], ceil: [0, 0] }[s.face];
      const c = new THREE.Vector3(s.x + nx * 0.035, y, s.z + nz * 0.035), body = new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(nx ? 0.05 : 0.22, ceil ? 0.04 : 0.22, nz ? 0.05 : 0.22));
      return !bodiesNow().some(o => o.box.intersectsBox(body));
    }

    // ---- Points: the rack, the outlets and the access points as they are now ----
    const roomTxt = k => PLAN_ROOM_NAMES[k] || k, mount = a => (a.face === 'ceil' ? 'cielorraso' : 'pared'), join = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a[0] || '');
    const outdoor = k => ['exterior', 'quincho', 'cochera', 'deck'].includes(k);
    const hubPoint = () => ({
      id: 'of2_hub', room: 'oficina2', cat: 'net', code: 'HUB', circ: 'NET',
      x: RACK.x, z: RACK.z, y: RACK.y, face: 'east', dx: 0.34, dz: 0.05, size: 0.58,
      box: [0.50, 0.34, 0.32],
      title: 'Rack de Red 6U · ONT de Fibra + Router + Switch PoE+',
      spec: `ONT de fibra óptica + router ${routerOn() ? 'con su Wi-Fi prendido (fuera de gabinete metálico cerrado: dentro de uno pierde señal)' : 'con su Wi-Fi apagado: la señal la dan los puntos de acceso'} + switch PoE+ ${RACK_EQ.sw}p 2,5G + patch panel ${RACK_EQ.patch}p Cat6A · UPS en la toma de al lado · supuesto hasta elegir los equipos`,
      use: 'Núcleo de Internet de la casa, en el muro Oeste de la Oficina Walter a +1,85 m (entre el escritorio y la estantería, libre de la puerta P3 y la ventana V4) · la fibra llega desde la caja del pilar.'
    });
    const FIXED = [
      {
        id: 'of1_rj45', room: 'oficina1', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 2,
        x: 15.08, z: 12.60, y: 0.45, face: 'south', dx: 0.04, dz: 0.28,
        title: 'Doble Boca Red Cat6A Escritorio Daniela',
        spec: '2× RJ45 Cat6A F/UTP · 2,5/10 Gbps directo al rack de la Oficina Walter',
        use: 'Conexión cableada estable para puesto de trabajo y dock/impresora de red.'
      },
      {
        id: 'of2_rj45_desk', room: 'oficina2', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 2,
        x: 15.22, z: 15.75, y: 0.65, face: 'south', dx: 0.14, dz: 0.46,
        title: 'Doble Boca Cat6A Escritorio Walter (2× PC)',
        spec: '2× RJ45 Cat6A F/UTP · 10 Gbps al rack de la misma oficina',
        use: 'Baja latencia cableada para ambas torres PC (tramo de ~2 m hasta el rack).'
      },
      {
        id: 'of2_rj45_tv', room: 'oficina2', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 1,
        x: 15.72, z: 18.77, y: 1.15, face: 'north', dx: 0.12, dz: -0.26,
        title: 'Boca Cat6A TV 65" OLED / PlayStation 5',
        spec: 'RJ45 Cat6A F/UTP · cableado directo al rack de la oficina',
        use: 'Gaming online sin lag y streaming 4K HDR directo por cable.'
      },
      {
        id: 'dor_rj45', room: 'dormitorio', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 1,
        x: 15.38, z: 12.42, y: 1.15, face: 'north', dx: 0.14, dz: -0.26,
        title: 'Boca Cat6A Detrás TV OLED 55" (Dormitorio)',
        spec: 'RJ45 Cat6A F/UTP · cableado directo al rack de la Oficina Walter',
        use: 'Streaming 4K estable en Smart TV.'
      },
      {
        id: 'est_rj45', room: 'estar', cat: 'net', code: 'RJ45', circ: 'NET', jacks: 2,
        x: 10.62, z: 28.83, y: 1.15, face: 'north', dx: 0.02, dz: -0.58,
        title: 'Doble Boca Cat6A Estar (TV 65" OLED + Rack)',
        spec: '2× RJ45 Cat6A F/UTP · cableado directo desde el rack de la Oficina Walter',
        use: 'Smart TV 4K + consola / Apple TV / deco en rack flotante.'
      },
      {
        id: 'est_cam', room: 'estar', cat: 'net', code: 'CAM', circ: 'NET', jacks: 1, poeW: 15.4,
        x: 12.223, z: 29.35, y: 1.45, face: 'east', dx: 0.28, dz: 0.10,
        title: 'Portero Visor IP / Cámara Ingreso Puerta P1',
        spec: 'Cat6A PoE exterior IP65 · directo al switch PoE del rack (Oficina Walter)',
        use: 'Videoportero inteligente con apertura remota y monitoreo de acceso principal · en la cara Este del muro ala del ingreso, 35 cm al Sur del marco de P1 (frente al visitante).'
      },
      {
        id: 'fo_lm', room: 'exterior', cat: 'net', code: 'FO', circ: 'NET',
        x: 4.74, z: 33.52, y: groundAt(4.74, 33.52) + 0.62, face: 'south', dx: 0, dz: 0.40,
        box: [0.22, 0.28, 0.10],
        title: 'Caja de Acometida de Fibra Óptica (pilar sobre la L.M.)',
        spec: 'Caja estanca IP65 para la bajada del proveedor, debajo del medidor de luz · caño PEAD 32 mm enterrado a −0,50 m hasta la casa',
        use: 'Punto de entrega del proveedor: desde acá la fibra va enterrada hasta la esquina SO del Estar, sube por el muro al cielorraso y sigue hasta el ONT del rack de la Oficina Walter. '
          + 'Nota: si el servicio es internet satelital, la antena va en el techo con vista libre del cielo y su cable baja hasta el equipo central del rack.'
      },
    ];
    function apPoint(a) {
      const rooms = a.on ? roomStats('5').filter(s => s.by === a.n).map(s => s.name) : [], metal = metalBy(a);
      return {
        id: `ap${a.n}`, room: a.room, cat: 'net', code: `AP${a.n}`, circ: 'NET', ap: a, jacks: a.on ? 1 : 0, poeW: a.on ? 30 : 0,
        x: a.x, z: a.z, y: a.y, face: a.face, dx: 0, dz: 0, size: 0.56, box: a.face === 'ceil' ? [0.22, 0.045, 0.22] : [0.22, 0.22, 0.045],
        title: `Punto de Acceso Wi-Fi 6/7 PoE · AP ${a.n}`,
        spec: `Cat6A PoE+ desde el rack de la Oficina Walter (≈ ${num0(runLength(apRoute(a), a.y))} m) · sin enchufe de 220 V${outdoor(a.room) ? ' · afuera o semicubierto: equipo apto para exterior' : ''} · modelo sin elegir (supuesto)`,
        use: `${a.on ? `Wi-Fi en 5 y 2,4 GHz, sobre todo para ${join(rooms) || 'reforzar lo que ya cubren los otros'}` : 'Apagado en el panel: no cuenta en el mapa ni en el rack'} · el celular pasa solo de un punto de acceso a otro.`
          + (metal ? ` Ojo: queda a menos de ${Math.round(METAL_M * 100)} cm de «${metal}»; el metal tapa y refleja la señal, conviene separarlo.` : '')
      };
    }

    // ---- Cat6A runs from the rack (ceiling plenum, y 2.655 m): [x, z] plan polylines + drop height at the end. The access
    // points follow a trunk of their own 6 cm West of the main one (x 13,48), the cameras 6 cm East of it ----
    const CAT6_ROUTES = [
      { pt: 'of1_rj45',      pts: [[13.70, 16.20], [13.48, 16.20], [13.48, 12.64], [15.08, 12.64]], dropY: 0.45 },
      { pt: 'dor_rj45',      pts: [[13.70, 16.20], [13.48, 16.20], [13.48, 12.44], [15.38, 12.44]], dropY: 1.15 },
      { pt: 'of2_rj45_desk', pts: [[13.70, 16.20], [13.70, 15.78], [15.22, 15.78]], dropY: 0.65 },
      { pt: 'of2_rj45_tv',   pts: [[13.70, 16.20], [13.70, 18.75], [15.72, 18.75]], dropY: 1.15 },
      { pt: 'est_rj45',      pts: [[13.70, 16.20], [13.48, 16.20], [13.48, 28.80], [10.62, 28.80]], dropY: 1.15 },
      { pt: 'est_cam',       pts: [[13.70, 16.20], [13.48, 16.20], [13.48, 28.80], [12.13, 28.80], [12.13, 29.35]], dropY: 1.45 },   // drops inside the entry wing wall, clear of P1
    ];
    const AP_TRUNK = 13.42, CAM_TRUNK = 13.54, cableY = 2.655;
    const trunkRoute = (trunk, x, z) => [[RACK.x, RACK.z], [trunk, RACK.z], [trunk, z], [x, z]], apRoute = a => trunkRoute(AP_TRUNK, a.x, a.z);
    const runLength = (pts, dropY) => cableY - RACK.top + pts.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - pts[i][0], z - pts[i][1]), 0) + Math.max(0, cableY - dropY);   // m, as drawn
    // ---- Fibre drop [x, y, z]: down the pilar, buried 0,50 m along the West lot line and the front, up inside the Estar's
    // SW wall corner to the plenum (just above the Cat6A), then along the spine to the rack ----
    const FY = 2.715, bur = (x, z) => [x, groundAt(x, z) - 0.50, z];
    const FIBRE = [
      [4.74, groundAt(4.74, 33.52) + 0.48, 33.47], bur(4.74, 33.40), bur(4.74, 29.10), bur(8.40, 29.10), bur(8.40, 28.93),
      [8.40, FY, 28.93], [8.40, FY, 28.70], [13.48, FY, 28.70], [13.48, FY, 16.26], [RACK.x, FY, 16.26], [RACK.x, RACK.top, 16.26],
    ];
    // What the room filter says each room holds
    const HOLDS = { oficina2: 'rack, fibra y router', estar: 'TV y portero', exterior: 'caja de fibra en la L.M.' };
    function fillFilter(points) {
      const f = $('redRoomFilter'), was = f.value, rooms = [...new Set(points.map(p => p.room))];
      f.replaceChildren(f.options[0], ...rooms.map(k => {
        const has = [HOLDS[k], ...points.filter(p => p.room === k && p.ap).map(p => `AP ${p.ap.n}`)].filter(Boolean);
        return new Option(roomTxt(k) + (has.length ? ` (${has.join(' · ')})` : ''), k);
      }));
      f.value = rooms.includes(was) ? was : '';
    }

    const NET_POINTS = [];                         // filled by rebuild()
    const plan = pointPlan({
      btn, hud, id: 'red', cnt: 'rc', flag: 'isRed', plan: 'Red y Wi-Fi', unit: 'puntos', points: NET_POINTS,
      cats: ['net'], extra: ['wifi', 'cables', 'camaras', 'fibra'], onOpen: updateWifiHeatmap
    });
    const { LAYERS } = plan;

    // ---- Conduits: thin 3D pipes ----
    const pipeGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 8);
    const dropGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 8);
    const jointGeo = new THREE.SphereGeometry(0.032, 10, 8);
    const pipe = (parent, a, b, geo, mat) => {
      const dir = b.clone().sub(a), len = dir.length();
      if (len < 0.01) return;
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(1, len, 1);
      m.position.copy(a).addScaledVector(dir, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      m.renderOrder = 9;
      parent.add(m);
    };
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.92, toneMapped: false });
    const apMat = new THREE.MeshBasicMaterial({ color: 0x0d9488, transparent: true, opacity: 0.92, toneMapped: false });
    const camMat = new THREE.MeshBasicMaterial({ color: 0xbe123c, transparent: true, opacity: 0.92, toneMapped: false });   // Seguridad's camera red
    function run(layer, pts, dropY, mat) {         // one Cat6A run: plenum polyline, a joint at each corner, the drop at its end
      const rg = new THREE.Group();
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        pipe(rg, new THREE.Vector3(x0, cableY, z0), new THREE.Vector3(x1, cableY, z1), pipeGeo, mat);
        const j = new THREE.Mesh(jointGeo, mat);
        j.position.set(x1, cableY, z1);
        j.renderOrder = 9;
        rg.add(j);
      }
      const [ex, ez] = pts[pts.length - 1];
      if (dropY < cableY - 0.06) pipe(rg, new THREE.Vector3(ex, cableY, ez), new THREE.Vector3(ex, dropY, ez), dropGeo, mat);
      layer.add(noPick(rg));
      return rg;
    }
    for (const r of CAT6_ROUTES) run(LAYERS.cables, r.pts, r.dropY, cableMat);
    const apCables = new Map();                    // n -> its run
    {                                              // rack riser to the plenum
      const rg = new THREE.Group();
      pipe(rg, new THREE.Vector3(RACK.x, RACK.top, RACK.z), new THREE.Vector3(RACK.x, cableY, RACK.z), pipeGeo, cableMat);
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), cableMat);
      node.position.set(RACK.x, cableY, RACK.z);
      rg.add(node);
      LAYERS.cables.add(noPick(rg));
    }
    {                                              // fibre: amber; the buried part shows through the ground, fainter
      const rg = new THREE.Group();
      const air = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.95, toneMapped: false });
      const ground = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.55, depthTest: false, toneMapped: false });
      let len = 0;
      for (let i = 0; i < FIBRE.length - 1; i++) {
        const a = new THREE.Vector3(...FIBRE[i]), b = new THREE.Vector3(...FIBRE[i + 1]);
        len += a.distanceTo(b);
        pipe(rg, a, b, dropGeo, i < 4 ? ground : air);
      }
      LAYERS.fibra.add(noPick(rg));
      $('rc_fibra').textContent = `≈ ${Math.round(len)} m`;
    }

    // ---- Map texture: the per-pixel colours, scaled ×4 with smoothing, plus the AP markers and each room's value ----
    const [loCanvas, loCtx] = sheet(hmW, hmH), SC = 4, [hmCanvas, hmCtx] = sheet(hmW * SC, hmH * SC);
    const PPM = hmW * SC / (hmX1 - hmX0), cx = x => (x - hmX0) * PPM, cz = z => (z - hmZ0) / (hmZ1 - hmZ0) * hmH * SC;   // ≈ 51 px per metre
    const hmTex = new THREE.CanvasTexture(hmCanvas);
    hmTex.colorSpace = THREE.SRGBColorSpace;
    hmTex.minFilter = hmTex.magFilter = THREE.LinearFilter;
    const hmGeo = new THREE.PlaneGeometry(hmX1 - hmX0, hmZ1 - hmZ0);
    const hmMesh = new THREE.Mesh(hmGeo, new THREE.MeshBasicMaterial({ map: hmTex, transparent: true, depthWrite: false, toneMapped: false }));
    hmMesh.rotation.x = -Math.PI / 2;
    hmMesh.position.set((hmX0 + hmX1) / 2, 0.055, (hmZ0 + hmZ1) / 2);
    hmMesh.renderOrder = 2;
    LAYERS.wifi.add(noPick(hmMesh));
    // The tags have their own sheet, drawn over everything from the air so no table or bed covers a value; on foot they lie on the floor
    const [lbCanvas, lbCtx] = sheet(hmW * SC, hmH * SC), lbTex = new THREE.CanvasTexture(lbCanvas);
    lbTex.colorSpace = THREE.SRGBColorSpace;
    lbTex.minFilter = lbTex.magFilter = THREE.LinearFilter;
    const lbMesh = new THREE.Mesh(hmGeo, new THREE.MeshBasicMaterial({ map: lbTex, transparent: true, depthWrite: false, toneMapped: false }));
    lbMesh.rotation.x = -Math.PI / 2;
    lbMesh.position.set(hmMesh.position.x, 0.06, hmMesh.position.z);
    lbMesh.renderOrder = 6;
    lbMesh.onBeforeRender = () => { lbMesh.material.depthTest = navMode === 'fp'; };
    LAYERS.wifi.add(noPick(lbMesh));
    function pill(text, x, z, align, dot, maxW = 0) {   // rounded white tag on the floor, text 0.28 m tall; with maxW (m), up to 1.6 times that while it fits
      const g = lbCtx, font = px => `750 ${Math.round(px)}px system-ui, "Segoe UI", Arial, sans-serif`;
      g.font = font(0.28 * PPM);
      const k = maxW ? Math.max(1, Math.min(1.6, maxW * PPM / (g.measureText(text).width + 0.42 * PPM))) : 1, U = k * PPM, h = 0.40 * U;
      g.font = font(0.28 * U);
      const w = g.measureText(text).width + (dot ? 0.42 : 0.2) * U, x0 = align === 'left' ? cx(x) : align === 'right' ? cx(x) - w : cx(x) - w / 2;
      g.fillStyle = 'rgba(255,255,255,0.88)';
      g.strokeStyle = 'rgba(20,43,59,0.45)';
      g.lineWidth = 2;
      g.beginPath();
      if (g.roundRect) g.roundRect(x0, cz(z) - h / 2, w, h, h / 2); else g.rect(x0, cz(z) - h / 2, w, h);
      g.fill();
      g.stroke();
      if (dot) { g.fillStyle = dot; g.beginPath(); g.arc(x0 + 0.2 * U, cz(z), 0.1 * U, 0, 7); g.fill(); }
      g.fillStyle = '#142b3b';
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.fillText(text, x0 + (dot ? 0.34 : 0.1) * U, cz(z) + 1);
    }

    // ---- Signal waves: rings run out from each device across the map and dim as they cross walls, because each ring is weighted
    // by that device's own estimated signal at every point (one channel each: the router and access points 1 to 3 in the lower
    // half of the texture, 4 in the upper half). One shader plane (one draw call) over the heat map, redrawn at
    // ≤ 30 fps while the layer is open and the page was touched in the last 20 s; with reduced motion and in automated
    // captures it is a fixed frame, so the screenshot checks stay stable ----
    const sigData = new Uint8Array(NPX * 8), sigTex = new THREE.DataTexture(sigData, hmW, hmH * 2);
    sigTex.minFilter = sigTex.magFilter = THREE.LinearFilter;
    const STILL = AUTOMATED || REDUCED_MOTION;
    const waveMat = new THREE.ShaderMaterial({
      uniforms: { uSig: { value: sigTex }, uTime: { value: STILL ? 2.2 : 0 }, uCrest: { value: 1.8 },
        uAp: { value: Array.from({ length: MAX_AP + 1 }, () => new THREE.Vector2()) } },
      vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uSig; uniform float uTime, uCrest; uniform vec2 uAp[${MAX_AP + 1}]; varying vec2 vUv;
        float ring(vec2 p, vec2 ap, float s) {             // crests uCrest metres apart moving out at 1.4 m/s
          float d = distance(p, ap);
          return pow(0.5 + 0.5 * cos(6.2832 * (d - 1.4 * uTime) / uCrest), 10.0) * s * smoothstep(0.15, 0.6, d);
        }
        void main() {
          vec4 sig = texture2D(uSig, vec2(vUv.x, 0.5 * vUv.y)), sig2 = texture2D(uSig, vec2(vUv.x, 0.5 + 0.5 * vUv.y));
          vec2 p = vec2(${hmX0.toFixed(2)} + vUv.x * ${(hmX1 - hmX0).toFixed(2)}, ${hmZ1.toFixed(2)} - vUv.y * ${(hmZ1 - hmZ0).toFixed(2)});
          float a = max(max(ring(p, uAp[0], sig.r), ring(p, uAp[1], sig.g)), max(ring(p, uAp[2], sig.b), ring(p, uAp[3], sig.a)));
          a = max(a, ring(p, uAp[4], sig2.r));
          if (a < 0.01) discard;
          gl_FragColor = vec4(1.0, 1.0, 1.0, 0.62 * a);
        }`,
      transparent: true, depthWrite: false,
    });
    // ---- Data pulses on the Cat6A runs, out from the rack to every outlet, AP and camera, on the rings' clock: the cable
    // materials brighten a crest every 2 m moving at 1.2 m/s (no extra meshes, no extra draw calls). Distance from the
    // rack = up the riser, then plan (Manhattan) distance + the drop; the runs are square and head away from the rack, so
    // it follows each cable except for a 16-28 cm jog back where a run leaves its trunk (x 13,42 to 13,54) ----
    cableMat.onBeforeCompile = apMat.onBeforeCompile = camMat.onBeforeCompile = sh => {
      sh.uniforms.uTime = waveMat.uniforms.uTime;
      sh.vertexShader = 'varying vec3 vNetW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvNetW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vNetW;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float netM = abs(vNetW.x - ${RACK.x.toFixed(2)}) + abs(vNetW.z - ${RACK.z.toFixed(2)});
        float netS = netM < 0.04 ? vNetW.y - ${RACK.top.toFixed(3)} : ${(cableY - RACK.top).toFixed(3)} + netM + abs(vNetW.y - ${cableY.toFixed(3)});
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.85 * pow(0.5 + 0.5 * cos(6.2832 * (netS - 1.2 * uTime) / 2.0), 8.0));`);
    };
    const waveMesh = new THREE.Mesh(hmGeo, waveMat);
    waveMesh.rotation.x = -Math.PI / 2;
    waveMesh.position.set((hmX0 + hmX1) / 2, 0.06, (hmZ0 + hmZ1) / 2);
    waveMesh.renderOrder = 3;
    LAYERS.wifi.add(noPick(waveMesh));
    let waveRaf = 0, waveT0 = 0, waveLast = 0, lastInput = 0;
    function waveStep(now) {
      waveRaf = 0;
      if (!plan.isActive() || !(LAYERS.wifi.visible || LAYERS.cables.visible) || document.hidden || now - lastInput > 20000) return;   // closed, both layers off or idle: stop
      if (now - waveLast > 33) { waveLast = now; waveMat.uniforms.uTime.value = (now - waveT0) / 1000; render(); }
      waveRaf = requestAnimationFrame(waveStep);
    }
    const kickWaves = () => {
      lastInput = performance.now();
      if (!STILL && !waveRaf && plan.isActive()) waveRaf = requestAnimationFrame(waveStep);
    };
    for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart', 'change']) addEventListener(ev, kickWaves, { passive: true });   // change: a layer switched back on

    // ---- The band of the map: a way of looking, not part of the arrangement (it is kept apart from layout 'net') ----
    const BKEY = storeKey('red-banda');
    let band = '5';
    if (!AUTOMATED) try { const b = localStorage.getItem(BKEY); if (BAND_KEYS.includes(b)) band = b; } catch (e) { /* storage blocked */ }
    const top5 = linkRate(0, RADIO['5']), top24 = linkRate(0, RADIO['2.4']), reach = (R, lost) => Math.min(30, 10 ** ((EIRP - R.l1m - lost - BANDS[0][0]) / 20));
    const even = [...MCS].find(([, bits]) => STREAMS * RADIO['5'].tones * bits / 13.6 >= top24)[0] + RADIO['5'].sens;   // the 5 GHz level that already matches the best of 2.4 GHz
    function paintBand() {
      const R = RADIO[band], m = v => `${v >= 30 ? 'más de 30' : `≈ ${num0(v)}`} m`;
      for (const b of $('redBand').children) b.setAttribute('aria-pressed', b.dataset.band === band);
      $('redBandTag').textContent = R.name;
      const far = `Alcance con buena señal: ${m(reach(R, R.db.ext))} detrás de un muro exterior, ${m(reach(R, 3 * R.db.part))} detrás de tres tabiques. `;
      $('redBandTxt').textContent = band === '5'
        ? `Más rápida: hasta ${num0(top5)} Mb/s de enlace, pero cada muro la frena más. Conviene cerca de un AP: tele, videollamadas, computadoras. ${far}Con ${dbmTxt(even)} dBm o más rinde igual o mejor que 2,4 GHz.`
        : `Llega más lejos, pero es más lenta: hasta ${num0(top24)} Mb/s de enlace, y la comparte con vecinos, Bluetooth y microondas. Conviene para enchufes y sensores, la cochera y el patio. ${far}Donde 5 GHz llega con ${dbmTxt(even)} dBm o más, conviene 5 GHz.`;
      $('redWifiNote').textContent = `Cómo se calcula: modelo de interiores de varios muros (COST 231) en ${R.name}, solo de bajada (del punto de acceso al equipo: `
        + 'el celular transmite con menos potencia, así que su subida es más débil que lo pintado). Supuestos, sin medición en obra: '
        + `${EIRP} dBm por equipo en las dos bandas (falta el modelo; el máximo argentino va de 23 a 36 dBm según la banda, Res. 581/2018) y puertas interiores abiertas (cerradas restan de 3 a 6 dB). `
        + `En ${R.name}, el aire resta ${num0(R.l1m)} dB en el primer metro y después 6 dB cada vez que se duplica la distancia. `
        + `Toda la casa es steel frame: muro exterior con lana y foil ${R.db.ext} dB; tabique o muro sin foil ${R.db.part} dB, también el de la cochera `
        + `y el quincho, que no separa ambientes calefaccionados; donde ese muro y el lateral del asador llevan revestimiento fino de piedra (4 cm), `
        + `${R.db.stone} dB: a la piedra con su pegamento se le da la atenuación del hormigón (ITU-R P.2040), y la piedra sola resta menos; vidrio DVH claro ${R.db.glass} dB. `
        + 'Cada ambiente se califica por la señal que recibe el 90 % de su piso, no por su peor rincón. Los cortes de color son referencias habituales, '
        + `no una norma. La velocidad es la máxima de enlace que pide IEEE 802.11ax (Wi-Fi 6) para esa señal con ${STREAMS} antenas y un canal de ${R.ch} MHz; la de uso real suele ser cerca de la mitad, y menos con redes vecinas. `
        + 'El modelo va en línea recta y no suma rebotes: la sombra de un tramo de muro angosto (una franja) sale más marcada que en la realidad. Muebles, espejos y personas restan unos dB más.';
    }
    $('redBand').addEventListener('click', e => {
      const b = e.target.dataset.band;
      if (!b || b === band) return;
      band = b;
      if (!AUTOMATED) try { localStorage.setItem(BKEY, band); } catch (err) { /* storage blocked */ }
      paintBand();
      updateWifiHeatmap();
    });
    $('redWifiLegend').innerHTML = BANDS.map(([lo, , words], i) => {
      const hi = i ? BANDS[i - 1][0] : 0, mid = i ? (lo === -Infinity ? hi - 6 : (hi + lo) / 2) : lo + 8;
      const range = !i ? `${dbmTxt(lo)} dBm o más` : lo === -Infinity ? `menos de ${dbmTxt(hi)}` : `${dbmTxt(hi)} a ${dbmTxt(lo)}`;
      return `<li><i style="background:rgb(${rampRgb(mid)})"></i><b>${range}</b> ${words}</li>`;
    }).join('');

    function updateWifiHeatmap() {
      const R = RADIO[band], maps = live.map(s => fieldOf(s)[band]), img = loCtx.createImageData(hmW, hmH), data = img.data;
      sigData.fill(0);
      for (let py = 0, i = 0; py < hmH; py++) for (let px = 0; px < hmW; px++, i++) {
        if (!inside[i]) continue;
        const o = i * 4, s = ((hmH - 1 - py) * hmW + px) * 4;   // the data texture runs bottom-up
        let best = -200;
        maps.forEach((m, j) => {
          const v = m[i], k = live[j].k;
          if (v > best) best = v;
          sigData[k < 4 ? s + k : s + k - 4 + NPX * 4] = Math.max(0, Math.min(255, (v + 85) / 40 * 255));   // −85 → 0, −45 → 1
        });
        const [r, g, b] = rampRgb(best);
        data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = 150;
      }
      loCtx.putImageData(img, 0, 0);
      hmCtx.clearRect(0, 0, hmCanvas.width, hmCanvas.height);
      hmCtx.imageSmoothingEnabled = true;
      hmCtx.imageSmoothingQuality = 'high';
      hmCtx.drawImage(loCanvas, 0, 0, hmCanvas.width, hmCanvas.height);
      lbCtx.clearRect(0, 0, lbCanvas.width, lbCanvas.height);
      const stats = roomStats(band);
      // each room's value under its name tag (05/33: names at the room centre, ~0.25 m each side); skipped where it won't fit
      for (const s of stats) if (s.r.x1 - s.r.x0 >= 1.4 && s.r.z1 - s.r.z0 >= 1.2) pill(`${dbmTxt(s.p10)} dBm`, (s.r.x0 + s.r.x1) / 2, (s.r.z0 + s.r.z1) / 2 - 0.55, 'center', `rgb(${rampRgb(s.p10)})`, s.r.x1 - s.r.x0 - 0.3);
      for (const ap of live) {
        const right = ap.x < 13.6 ? ap.k === 0 : true;     // the tag goes to the side with more room
        lbCtx.fillStyle = '#ffffff'; lbCtx.strokeStyle = '#0f3d3a'; lbCtx.lineWidth = 0.05 * PPM;
        lbCtx.beginPath(); lbCtx.arc(cx(ap.x), cz(ap.z), 0.13 * PPM, 0, 7); lbCtx.fill(); lbCtx.stroke();
        const near = stats.some(s => ap.x > s.r.x0 && ap.x < s.r.x1 && Math.abs(ap.z - (s.r.z0 + s.r.z1) / 2 - 0.62) < 0.42);   // clear of the room's own value
        pill(ap.label, ap.x + (right ? 0.24 : -0.24), ap.z + (near ? 0.36 : 0), right ? 'left' : 'right');
        waveMat.uniforms.uAp.value[ap.k].set(ap.x, ap.z);
      }
      hmTex.needsUpdate = lbTex.needsUpdate = sigTex.needsUpdate = true;
      waveMat.uniforms.uCrest.value = R.crest;
      const weak = stats.filter(showWhy), coch = stats.find(s => s.key === 'cochera');
      $('redWifiStats').innerHTML = `<p class="eh-wifi-h">Por ambiente en ${R.name}: señal que recibe el 90 % del piso y velocidad de enlace máxima</p><div class="eh-wifi-rooms"><span></span><b>dBm</b><b>Mb/s</b>`
        + stats.map(s => `<span><i style="background:rgb(${rampRgb(s.p10)})"></i>${s.name}</span><b>${dbmTxt(s.p10)}</b><b>${s.rate ? num0(s.rate) : '—'}</b>`).join('') + '</div>'
        + weak.map(s => `<p class="eh-wifi-why">${whyWeak(s, R)}</p>`).join('')
        + (band === '5' && coch && showWhy(coch) ? `<p class="eh-wifi-why">En la cochera, para el auto o un celular suele alcanzar: en 2,4 GHz recibe ${dbmTxt(roomStats('2.4').find(s => s.key === 'cochera').p10)} dBm. La cámara de la cochera va por cable.</p>` : '');
      waveT0 = performance.now();                  // the waves start from the devices
      kickWaves();
      render();
    }

    // ---- Security cameras (33h-seguridad.js, built after this file, calls setCams() once built and on each change of its
    // camera choice): each active one gets its own run from the rack, up the riser, along the camera trunk to its row, across
    // to its wall and down to it; a port in the patch panel and a PoE port. The rack count follows: one patch panel port per
    // run, one switch port per patch port plus the router, the recorder and the alarm panel's communicator, SPARE free ports
    // of each (ASSUMED) and the usual commercial sizes ----
    const SPARE = 2, SIZES = { patch: [12, 24, 48], sw: [8, 16, 24, 48] };
    const camRuns = new Map();
    let camsOn = [];
    function rackCount() {
      const poe = NET_POINTS.filter(p => p.poeW), size = (k, n) => SIZES[k].find(s => s >= n) || n;
      const jacks = NET_POINTS.reduce((s, p) => s + (p.jacks || 0), 0) + camsOn.length, ports = jacks + 3;
      const poePorts = poe.length + camsOn.length, poeW = poe.reduce((s, p) => s + p.poeW, 0) + camsOn.reduce((s, c) => s + c.w, 0);
      return { cams: camsOn.length, jacks, ports, poePorts, poeW, have: RACK_EQ, spare: SPARE, patch: size('patch', jacks + SPARE), sw: size('sw', ports + SPARE),
        poeNeed: poePorts + SPARE, ok: jacks + SPARE <= RACK_EQ.patch && ports + SPARE <= RACK_EQ.sw && poePorts + SPARE <= RACK_EQ.sw };
    }
    const camRoute = c => trunkRoute(CAM_TRUNK, c.x, c.z);
    plan.setCams = cams => {                        // [{ id, x, z, y, w (PoE W), on }]
      const wanted = new Map(cams.map(c => [[RACK.x, RACK.z, c.x, c.z, c.y].join(), c]));   // a run per place: a camera that moved or went away takes its own with it
      for (const [at, rg] of camRuns) if (!wanted.has(at)) { rg.removeFromParent(); camRuns.delete(at); }   // the geometries are shared
      for (const [at, c] of wanted) {
        if (!camRuns.has(at)) camRuns.set(at, run(LAYERS.camaras, camRoute(c), c.y, camMat));
        camRuns.get(at).visible = c.on;
      }
      camsOn = cams.filter(c => c.on);
      showRack();
      render();
    };
    function showRack() {
      const r = plan.rack = rackCount(), camW = camsOn.length ? camsOn[0].w : 0, aps = net.aps.filter(a => a.on);
      const jacksOf = id => NET_POINTS.find(p => p.id === id).jacks;
      const mNet = CAT6_ROUTES.reduce((s, q) => s + jacksOf(q.pt) * runLength(q.pts, q.dropY), 0), mAp = aps.reduce((s, a) => s + runLength(apRoute(a), a.y), 0), mCam = camsOn.reduce((s, c) => s + runLength(camRoute(c), c.y), 0);
      const txt = `Rack, con las cámaras elegidas en Seguridad: llegan ${r.jacks} cables Cat6A al patch panel (${r.jacks - r.cams} de bocas de pared, `
        + `AP y videoportero, y ${r.cams} de cámaras) y hay ${r.poePorts} equipos PoE, que piden hasta ${num0(r.poeW)} W. Con ${SPARE} libres de reserva `
        + `(supuesto) hacen falta un patch panel de ${r.patch} bocas y un switch de ${r.sw} puertos (uno por boca más el router, el grabador y la `
        + `central de alarma: ${r.ports}) con ${r.poeNeed} PoE o más y ${num0(r.poeW)} W de PoE. Lo previsto, switch de ${RACK_EQ.sw} puertos PoE+ y `
        + `patch panel de ${RACK_EQ.patch}, ${r.ok ? 'alcanza' : 'no alcanza'}. Potencia por puerto según su clase PoE (supuesto hasta elegir los equipos): `
        + `${camW ? `cámaras ${w1(camW)} W y ` : ''}videoportero 15,4 W (IEEE 802.3af), cada AP 30 W (IEEE 802.3at). `
        + `Cable Cat6A por el recorrido dibujado, sin reserva: ≈ ${num0(mNet + mAp)} m en bocas, videoportero y AP (los AP, ${num0(mAp)} m)${r.cams ? ` y ≈ ${num0(mCam)} m en cámaras` : ''}.`;
      $('redRack').textContent = txt;
      const hub = plan.entries.find(e => e.pt.code === 'HUB').group.userData.info;
      hub.notes = [...hub.notes.slice(0, 4), txt];
      $('rc_cables').textContent = `${CAT6_ROUTES.length + aps.length} tr.`;
      $('rc_camaras').textContent = `${r.cams} tr.`;
    }

    // ---- The list of devices in the HUD and «Editar ubicaciones» (29c-place.js) ----
    let picked = null;                             // number of the access point selected while editing
    const apName = a => `AP ${a.n} · ${roomTxt(a.room)}`;
    function paintList() {
      const row = (n, on, label, sub, locked) => {
        const l = document.createElement('label'), cb = document.createElement('input'), t = document.createElement('span'), s = document.createElement('small');
        cb.type = 'checkbox'; cb.checked = on; cb.disabled = !!locked; cb.dataset.ap = n;
        s.textContent = sub;
        t.append(label, s);
        l.append(cb, t);
        return l;
      };
      const none = !net.aps.some(a => a.on), had = document.activeElement && document.activeElement.dataset.ap;
      $('redAps').replaceChildren(...net.aps.map(a => {
        const metal = metalBy(a);
        return row(a.n, a.on, apName(a), `${mount(a)} · ≈ ${num0(runLength(apRoute(a), a.y))} m de Cat6A${metal ? ` · pegado a «${metal}»: separalo ${Math.round(METAL_M * 100)} cm o más` : ''}`);
      }), row(0, routerOn(), `Wi-Fi del router · ${roomTxt('oficina2')}`, none ? 'en el rack · prendido porque no hay otro' : net.router ? 'en el rack · prendido además de los AP' : 'en el rack · apagado', none));
      const back = had && $('redAps').querySelector(`[data-ap="${had}"]`);
      if (back) back.focus({ preventScroll: true });
      const editing = placeTool.isOpen('net'), a = net.aps.find(o => o.n === picked), full = net.aps.length >= MAX_AP;
      $('redEdit').setAttribute('aria-pressed', editing);
      $('redEditTools').hidden = !editing;
      for (const id of ['redAddCeil', 'redAddWall']) { $(id).disabled = full; $(id).title = full ? `Hasta ${MAX_AP} puntos de acceso` : ''; }
      $('redMount').disabled = !a;
      $('redMount').textContent = a && a.face !== 'ceil' ? 'Pasar a cielorraso' : 'Pasar a pared';
    }
    $('redAps').addEventListener('change', e => {
      const n = +e.target.dataset.ap, on = e.target.checked;
      if (n) saveNet(net.aps.map(a => (a.n === n ? { ...a, on } : a))); else saveNet(net.aps, on);
    });
    const NUM_ICON = ['', '1', '2', '3', '4'], idOf = n => `ap${n}`, nOf = id => (id ? +id.slice(2) : null);
    const spec = {
      key: 'net', title: 'Puntos de acceso Wi-Fi', hint: 'Arrastrá un AP a otro lugar: el mapa se recalcula al soltar',
      items: () => net.aps.map(a => ({ ...(a.face === 'ceil' ? CEIL : WALL), id: idOf(a.n), label: `AP ${a.n}`, icon: NUM_ICON[a.n], color: a.on ? '#0f766e' : '#64748b', x: a.x, y: a.y, z: a.z, face: a.face, removable: true, allow: s => canTake(s, a.n) })),
      onMove(id, s, final) {
        const a = net.aps.find(o => o.n === nOf(id)), e = plan.entries.find(o => o.pt.id === id);
        if (final) saveNet(net.aps.map(o => (o === a ? asPlaced(a.n, s, a.on) : o)));
        else e.group.position.set(s.x - a.x, 0, s.z - a.z);
      },
      onRemove(id) { saveNet(net.aps.filter(a => a.n !== nOf(id))); },
      onSelect(id) { picked = nOf(id); paintList(); },
      onClose() { picked = null; queueMicrotask(paintList); },          // after the tool has let go of this layer
    };
    $('redEdit').addEventListener('click', () => {
      if (placeTool.isOpen('net')) { placeTool.close(); return; }
      if ($('redRoomFilter').value) { $('redRoomFilter').value = ''; plan.refresh(); }                   // every access point in sight
      bodies = null;                               // whatever was built or moved since
      placeTool.open({ ...spec, keepPanel: true });
      paintList();
      $('redEditTools').scrollIntoView({ block: 'nearest' });
    });
    const addAp = kind => () => {
      const n = [1, 2, 3, 4].find(k => !net.aps.some(a => a.n === k));
      if (!n) return;
      placeTool.add({ ...kind, y: kind === CEIL ? H - 0.03 : WALL_AP_Y, label: `AP ${n}, ${kind === CEIL ? 'de cielorraso' : 'de pared'}`, allow: s => canTake(s, n) }, s => {
        if (!s) return;
        saveNet([...net.aps, asPlaced(n, s)].sort((a, b) => a.n - b.n));
        placeTool.refresh();
        placeTool.select(idOf(n));
      });
    };
    $('redAddCeil').addEventListener('click', addAp(CEIL));
    $('redAddWall').addEventListener('click', addAp(WALL));
    $('redMount').addEventListener('click', () => {  // the nearest free wall, or the ceiling a step into the room
      const a = net.aps.find(o => o.n === picked), allow = s => canTake(s, a.n);
      if (!a) return;
      let s = null;
      if (a.face === 'ceil') s = placeTool.nearest({ ...WALL, y: WALL_AP_Y, allow: q => q.room === a.room && allow(q) }, a.x, a.z, 4);
      else {
        const [nx, nz] = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[a.face];
        for (const d of [0.5, 0.8, 1.2, 1.6]) if (!s) s = placeTool.nearest({ ...CEIL, y: H - 0.03, allow }, a.x + nx * d, a.z + nz * d);
      }
      if (s) saveNet(net.aps.map(o => (o === a ? asPlaced(a.n, s, a.on) : o))); else $('placeMsg').textContent = 'Cerca no hay lugar libre: movelo primero';
    });

    // ---- Everything that depends on the access points, from layout 'net' ----
    function rebuild() {
      net = readNet();
      live = sources();
      const next = [hubPoint(), ...FIXED, ...net.aps.map(apPoint)];
      fillFilter(next);
      plan.setPoints(next);
      for (const rg of apCables.values()) rg.removeFromParent();
      apCables.clear();
      for (const a of net.aps) if (a.on) apCables.set(a.n, run(LAYERS.cables, apRoute(a), a.y, apMat));
      for (const e of plan.entries) if (e.pt.ap && !e.pt.ap.on) { e.badgeMat.opacity = 0.30; e.stemMat.opacity = 0.22; }
      showRack();
      paintList();
      if (plan.isActive()) updateWifiHeatmap();
    }
    document.addEventListener('casa:layout', e => {
      const key = e.detail.key;
      if (key !== 'net') bodies = null;            // another layer moved something: the metal near the access points may have changed
      if (key && key !== 'net' && key !== 'ac') return;
      rebuild();
      for (const ev of ['casa:net-change', 'casa:seg-change']) dispatchEvent(new CustomEvent(ev));   // Seguridad's totals (33h); the electrical plan and Recomendaciones (33, 33g)
    });
    paintBand();
    rebuild();

    // Deterministic numbers for window.__casaSummary (33e-fan.js): each room's 90 % value in both bands
    const p10s = b => Object.fromEntries(roomStats(b).map(s => [s.key, s.p10]));
    plan.summary = () => ({ redPoints: NET_POINTS.length, redCat6Runs: CAT6_ROUTES.length + apCables.size + camsOn.length, redPatchBocas: plan.rack.jacks,
      redWifiP10Dbm: p10s('5'), redWifi24P10Dbm: p10s('2.4') });
    // Values for the "Recomendaciones" panel (33g-recs.js), with the devices switched on in the HUD: every room where
    // video calls are expected, and the basic-use rooms only when even a basic link fails in 5 GHz
    plan.facts = () => {
      const s24 = roomStats('2.4');
      return { rack: plan.rack, metal: net.aps.filter(a => a.on && metalBy(a)).map(a => ({ label: apName(a), by: metalBy(a) })),
        zones: roomStats('5').map(({ key, name, p10, grade }, i) => ({ key, name, p10, grade, p24: s24[i].p10, grade24: s24[i].grade })).filter(s => !BASIC.has(s.key) || s.grade === 'Débil') };
    };
    return plan;
  })();
