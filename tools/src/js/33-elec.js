  // ============================================================================
  // POINT PLANS: the electrical plan (power: boards, circuits, outlets, switches) and the network plan (33d-red.js:
  // fibre, rack, Cat6A, PoE and Wi-Fi coverage) are two independent overlays built by pointPlan(). Each point is a plate
  // at its real mounting height, a leader stem and a flat CAD badge at y 2.685 m (clickable; badges are spread apart in
  // plan when built and decluttered on screen, 05-rooms-tags.js). Runs inside the main IIFE after apply(), flyTo(),
  // tagInfo(), clearSelection() and render().
  // ============================================================================
  const PLAN_CAT = {
    tablero: { color: '#e11d48', hex: 0xe11d48, shape: 'square',  label: 'Tablero' },
    toma10:  { color: '#2563eb', hex: 0x2563eb, shape: 'circle',  label: 'Toma 10A / USB-C' },
    toma20:  { color: '#ea580c', hex: 0xea580c, shape: 'oct',     label: 'Toma 20A / Especial' },
    ac:      { color: '#0891b2', hex: 0x0891b2, shape: 'diamond', label: 'Split AC 20A' },
    llave:   { color: '#10b981', hex: 0x10b981, shape: 'pill',    label: 'Llave de Luz' },
    luz:     { color: '#ca8a04', hex: 0xca8a04, shape: 'burst',   label: 'Boca de Iluminación' },
    techo:   { color: '#64748b', hex: 0x64748b, shape: 'circle',  label: 'Caja de techo' },
    net:     { color: '#9333ea', hex: 0x9333ea, shape: 'hex',     label: 'Red Cat6A / Wi-Fi' },
  };
  const PLAN_ROOM_NAMES = { ...Object.fromEntries(ROOM_BOUNDS.map(r => [r.key, r.name])), oficina1: 'Oficina 1 (Daniela)', exterior: 'Exterior' };

  // One plan overlay at a time: opening one closes the others (each puts back the view it saved).
  // redPlan, aguaPlan, solarPlan, recsPanel, segPlan and askPanel are declared in the files after this one (33b-33j): this only runs from a click,
  // once the whole bundle has been evaluated. Never call it while the modules are still being built.
  // What the plans themselves flag as not settled (their cards and summary rows): the "Recomendaciones" panel lists those texts
  const PENDING_RE = /PENDIENTE|SIN DECIDIR|sin definir/;
  function closeOverlays(keep) {
    for (const p of [hvacSim, elecPlan, redPlan, aguaPlan, solarPlan, recsPanel, segPlan, askPanel]) if (p !== keep && p.isActive()) p.setActive(false);
  }

  // ---- Crisp high-DPI 2D architectural CAD symbol textures (cached by key) ----
  const badgeTexCache = new Map();
  function makeBadgeTex(cat, code, isHighlight = false) {
    const key = `${cat}|${code}|${isHighlight ? 1 : 0}`;
    if (badgeTexCache.has(key)) return badgeTexCache.get(key);
    const st = PLAN_CAT[cat] || PLAN_CAT.toma10;
    const S = 256, [c, g] = sheet(S, S);
    g.clearRect(0, 0, S, S);
    const cx = S / 2, cy = S / 2;

    // Soft outer halo for legibility against both light floors and dark wood
    g.save();
    g.shadowColor = 'rgba(10, 18, 26, 0.42)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 3;

    g.fillStyle = st.color;
    g.strokeStyle = '#ffffff';
    g.lineWidth = isHighlight ? 16 : 13;

    const drawShape = () => {
      g.beginPath();
      if (st.shape === 'square') {
        const r = 34, p = 26, w = S - p * 2;
        if (g.roundRect) g.roundRect(p, p, w, w, r); else g.rect(p, p, w, w);
      } else if (st.shape === 'diamond') {
        g.moveTo(cx, 18); g.lineTo(S - 18, cy); g.lineTo(cx, S - 18); g.lineTo(18, cy); g.closePath();
      } else if (st.shape === 'hex') {
        const rad = 108;
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 3;
          const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
      } else if (st.shape === 'oct') {
        const rad = 104;
        for (let i = 0; i < 8; i++) {
          const a = Math.PI / 8 + i * Math.PI / 4;
          const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
      } else if (st.shape === 'burst') {
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8, rad = i % 2 ? 86 : 112;
          const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
      } else if (st.shape === 'pill') {
        const r = 56, p = 26, w = S - p * 2;
        if (g.roundRect) g.roundRect(p, p + 12, w, w - 24, r); else g.rect(p, p + 12, w, w - 24);
      } else {
        g.arc(cx, cy, 100, 0, Math.PI * 2);
      }
    };

    drawShape();
    g.fill();
    g.restore();
    drawShape();
    g.stroke();

    // Subtle inner ring for boards, the boiler and the network core / AP
    if (['HUB', 'TP', 'TS', 'CAL', 'PL'].includes(code) || /^AP\d$/.test(code)) {
      g.strokeStyle = 'rgba(255,255,255,0.45)';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(cx, cy, 80, 0, Math.PI * 2);
      g.stroke();
    }

    // Draw tiny Wi-Fi waves above an access point's label
    if (/^AP\d$/.test(code)) {
      g.strokeStyle = '#ffffff';
      g.lineCap = 'round';
      g.lineWidth = 7;
      for (const r of [22, 40]) {
        g.beginPath();
        g.arc(cx, cy - 10, r, -Math.PI * 0.78, -Math.PI * 0.22);
        g.stroke();
      }
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 58px system-ui, "Segoe UI", Arial, sans-serif';
      g.fillText(code, cx, cy + 34, 175);
    } else {
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const fontSize = code.length >= 4 ? 62 : (code.length === 3 ? 72 : 84);
      g.font = `800 ${fontSize}px system-ui, "Segoe UI", Arial, sans-serif`;
      g.fillText(code, cx, cy + 3, 180);
    }

    const tex = texture(c, false, true);
    tex.needsUpdate = true;
    badgeTexCache.set(key, tex);
    return tex;
  }


  // ---- Room names on the floor (y 0.068 m, non-pickable): one set, moved into whichever plan is open ----
  const planFloorMarks = new THREE.Group(), planMarkItems = [];
  for (const r of ROOM_BOUNDS) {
    const rw = r.x1 - r.x0;
    const lbl = (r.key === 'oficina1') ? 'OFICINA 1 (DANIELA)' : r.name.toUpperCase();
    const [c, g] = sheet(512, 128);
    g.fillStyle = 'rgba(255, 255, 255, 0.72)';
    if (g.roundRect) { g.beginPath(); g.roundRect(14, 18, 484, 92, 18); g.fill(); }
    else g.fillRect(14, 18, 484, 92);
    g.strokeStyle = 'rgba(30, 58, 78, 0.35)';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#142b3b';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const font = px => `800 ${px}px system-ui, "Segoe UI", Arial, sans-serif`;
    g.font = font(36);
    g.font = font(Math.min(62, Math.floor(36 * 456 / g.measureText(lbl).width)));   // as big as the plate allows: a small window shows the whole house
    g.fillText(lbl, 256, 65, 456);
    const sw = Math.min(rw * 0.86, 2.55), sh = sw * (128 / 512);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sw, sh),
      new THREE.MeshBasicMaterial({ map: texture(c, false, true), transparent: true, depthWrite: false, toneMapped: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set((r.x0 + r.x1) / 2, 0.068, (r.z0 + r.z1) / 2);
    m.renderOrder = 4;
    planFloorMarks.add(noPick(m));
    // lowest priority: a point badge over it wins (the visible card is ~92 of its 128 px tall)
    planMarkItems.push(flatLabel(planFloorMarks, m.position.x, 0.068, m.position.z, sw * 0.95, sh * 0.72, 1, on => { m.visible = on; }));
  }
  labelSources.push(() => planMarkItems);

  // ---- One plan overlay: points, layers, HUD (filter, views, counts, layer toggles) and its open / close lifecycle ----
  // cfg: btn, hud, id (HUD ids: <id>RoomFilter, <id>Close, <id>Center, <id>3d, <id>TotalBadge), cnt (layer counters
  // <cnt>_<cat>), flag (tagInfo flag), plan (card title), unit, points, cats (point layers), extra (other layers, drawn
  // first), onOpen(), onRefresh(perCircuit, room).
  function pointPlan({ btn, hud, id, cnt, flag, plan, unit, points, cats, extra = [], onOpen, onRefresh }) {
    const group = new THREE.Group();
    group.visible = false;
    world.add(group);
    const LAYERS = {};
    for (const k of [...extra, ...cats]) group.add(LAYERS[k] = new THREE.Group());

    // ---- 3D wall plates + vertical CAD leader stems + clickable 2D plan symbols ----
    const entries = [], labels = [];               // entries: { pt, group, badgeMat, stemMat }
    const faceOffset = {
      north: [0, -0.022], south: [0, 0.022],
      east:  [0.022, 0],  west:  [-0.022, 0],
      ceil:  [0, 0],      island:[0, 0]
    };
    const faceNames = {
      north: 'muro Sur (mirando al Norte)', south: 'muro Norte (mirando al Sur)',
      east: 'muro Oeste (mirando al Este)', west: 'muro Este (mirando al Oeste)',
      ceil: 'cielorraso', island: 'isla central'
    };
    const stemGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 8);
    const dotGeo  = new THREE.SphereGeometry(0.028, 10, 8);
    const plateMatDark = new THREE.MeshStandardMaterial({ color: 0x1d232a, roughness: 0.4, metalness: 0.3 });
    // Badge spots (dx/dz shift only the plan symbol), pushed apart so no two symbols touch (visible shape ~0.86 of the quad)
    function build() {
    const spots = points.map(pt => ({ x: pt.x + (pt.dx || 0), z: pt.z + (pt.dz || 0), s: 0.86 * (pt.size || 0.40) }));
    spreadBadges(spots);
    points.forEach((pt, idx) => {
      const st = PLAN_CAT[pt.cat] || PLAN_CAT.toma10;
      const g = new THREE.Group();
      const [bw, bh, bd] = pt.box || [0.12, 0.08, 0.04];
      tagInfo(g, {
        [flag]: true,
        elecId: pt.id,
        name: pt.title,
        cat: `${plan} · ${st.label} (${pt.circ})`,
        w: bw, h: bh, d: bd,
        y0: Math.max(0, pt.y - bh / 2),
        y1: pt.y + bh / 2,
        notes: [
          `Ambiente: ${PLAN_ROOM_NAMES[pt.room] || pt.room}`,
          `${pt.circ === 'NET' ? 'Especificación' : 'Circuito y Especificación'}: ${pt.spec}`,
          `Altura de montaje NPT: ${pt.y < 0 ? '' : '+'}${num(pt.y)} m (${faceNames[pt.face] || pt.face}) · Código plano: [${pt.code}]`,
          `Uso: ${pt.use}`
        ]
      });

      // 1) Physical 3D wall outlet / box / AP at its EXACT real wall mounting height
      // (`bare` points are objects the 3D model already has, the luminaires: badge and stem only)
      const [oxf, ozf] = faceOffset[pt.face] || [0, 0];
      const px = pt.x + oxf, pz = pt.z + ozf;
      if (!pt.bare) {
        const accentMat = new THREE.MeshStandardMaterial({
          color: st.hex, emissive: st.hex, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.2
        });
        let boxGeo;
        if (pt.face === 'ceil') boxGeo = new THREE.CylinderGeometry(bw / 2, bw / 2, bh, 18);
        else if (pt.face === 'east' || pt.face === 'west') boxGeo = new THREE.BoxGeometry(bd, bh, bw);
        else boxGeo = new THREE.BoxGeometry(bw, bh, bd);
        const wallPlate = new THREE.Mesh(boxGeo, accentMat);
        wallPlate.position.set(px, pt.y, pz);
        g.add(wallPlate);
      }

      // Slim dark faceplate detail on standard wall outlets/switches
      if (!pt.box && pt.face !== 'ceil') {
        const trimGeo = (pt.face === 'east' || pt.face === 'west')
          ? new THREE.BoxGeometry(0.014, bh * 0.65, bw * 0.72)
          : new THREE.BoxGeometry(bw * 0.72, bh * 0.65, 0.014);
        const trim = new THREE.Mesh(trimGeo, plateMatDark);
        trim.position.set(px + oxf * 0.85, pt.y, pz + ozf * 0.85);
        g.add(trim);
      }

      // 2) Architectural CAD 2D plan badge floating at y = 2.685 m (clickable mesh, NOT sprite)
      const badgeY = 2.685 + (idx % 9) * 0.0022;
      const { x: bx, z: bz, s: bs } = spots[idx];
      const badgeSize = pt.size || 0.40;
      const badgeMat = new THREE.MeshBasicMaterial({
        map: makeBadgeTex(pt.cat, pt.code, pt.size > 0.45),
        transparent: true, alphaTest: 0.12, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false   // a flat quad: one draw, not back + front
      });
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(badgeSize, badgeSize), badgeMat);
      badge.rotation.x = -Math.PI / 2;
      badge.position.set(bx, badgeY, bz);
      badge.renderOrder = 14;
      g.add(badge);

      // 3) Leader stem from the exact 3D plate (px, pt.y, pz) up to the badge (bx, badgeY - 0.01, bz).
      // `elbow` points (under a window) run level into the room first, then straight up, clear of the sash swing.
      const p0 = new THREE.Vector3(px, pt.y, pz);
      const p1 = new THREE.Vector3(bx, badgeY - 0.01, bz);
      const pe = new THREE.Vector3(bx, pt.y, bz);
      const stemMat = new THREE.MeshBasicMaterial({ color: st.hex, transparent: true, opacity: 0.78, toneMapped: false });
      const stems = [];
      for (const [a, b] of pt.elbow ? [[p0, pe], [pe, p1]] : [[p0, p1]]) {
        const seg = b.clone().sub(a), len = seg.length();
        if (len <= 0.04) continue;
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.scale.set(1, len, 1);
        stem.position.copy(a).addScaledVector(seg, 0.5);
        stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), seg.normalize());
        stem.renderOrder = 10;
        g.add(stem);
        stems.push(stem);
      }
      const anchorDot = new THREE.Mesh(dotGeo, stemMat);
      anchorDot.position.copy(p0);
      if (!pt.bare) g.add(anchorDot);

      LAYERS[pt.cat].add(g);
      entries.push({ pt, group: g, badgeMat, stemMat });
      // bigger symbols (boards, rack, AP) win over plain outlets; a hidden symbol takes its stem with it
      labels.push(flatLabel(g, bx, badgeY, bz, bs, bs, 12 + badgeSize, on => { badge.visible = on; for (const s of stems) s.visible = on; }));
    });
    }
    build();
    labelSources.push(() => labels);
    // The same plan with other points (something was moved, added or removed): `points`, `entries` and `labels` stay the same
    // arrays, refilled. Whoever wrote on the cards or the groups of the entries writes again after this.
    function setPoints(next) {
      const sel = selTarget && entries.find(e => e.group === selTarget);
      if (sel) clearSelection();
      for (const e of entries) {
        e.group.removeFromParent();
        e.group.traverse(o => { if (o.isMesh && o.geometry !== stemGeo && o.geometry !== dotGeo) o.geometry.dispose(); });
        e.badgeMat.dispose(); e.stemMat.dispose();
      }
      entries.length = labels.length = 0;
      points.splice(0, points.length, ...next);
      build();
      refresh();
    }

    // ---- HUD counts and room filter ----
    const filter = $(`${id}RoomFilter`);
    function refresh() {
      const room = filter.value, counts = {}, perCirc = {};
      let total = 0;
      for (const e of entries) {
        const match = !room || e.pt.room === room;
        e.group.visible = match;
        if (!match) continue;
        counts[e.pt.cat] = (counts[e.pt.cat] || 0) + 1;
        perCirc[e.pt.circ] = (perCirc[e.pt.circ] || 0) + 1;
        total++;
      }
      for (const k of cats) { const el = $(`${cnt}_${k}`); if (el) el.textContent = counts[k] || 0; }
      $(`${id}TotalBadge`).textContent = `${total} ${unit}`;
      if (onRefresh) onRefresh(perCirc, room);
      render();
    }

    // ---- Camera views: top-down plan (North up) and angled 3D heights ----
    function centerPlanView(roomKey = '') {
      const r = roomKey && ROOM_BOUNDS.find(b => b.key === roomKey);
      if (r) {
        const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
        const dist = Math.max(7.2, Math.max(r.x1 - r.x0, r.z1 - r.z0) * 2.1);
        flyTo(new THREE.Vector3(cx + world.position.x, dist, cz + 0.25 + world.position.z),
          new THREE.Vector3(cx + world.position.x, 0.2, cz + world.position.z), 'orbit', 380);
        return;
      }
      // Full house plan, centred between #panel and the HUD
      flyTo(new THREE.Vector3(14.0 + world.position.x, 38.0, 19.3 + world.position.z),
        new THREE.Vector3(14.0 + world.position.x, 0, 18.8 + world.position.z), 'orbit', 420);
    }
    function view3dHeights() {
      const r = filter.value && ROOM_BOUNDS.find(b => b.key === filter.value);
      if (r) {
        const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
        flyTo(new THREE.Vector3(cx - 4.2 + world.position.x, 6.2, cz + 5.6 + world.position.z),
          new THREE.Vector3(cx + world.position.x, 1.1, cz + world.position.z), 'orbit', 420);
        return;
      }
      flyTo(new THREE.Vector3(4.5 + world.position.x, 18.5, 34.0 + world.position.z),
        new THREE.Vector3(13.8 + world.position.x, 1.0, 18.5 + world.position.z), 'orbit', 420);
    }

    // ---- Open / close (saves and restores roof and tags) ----
    let active = false, saved = null;
    const api = { setActive, isActive: () => active, centerPlanView, view3dHeights, refresh, setPoints, LAYERS, entries, points };
    function setActive(on) {
      on = !!on;
      if (active === on) return;
      if (on) closeOverlays(api);
      active = on;
      group.visible = on;
      hud.hidden = !on;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on);
      if (on) {
        group.add(planFloorMarks);
        saved = { roof: $('roof').checked, tags: $('tags').checked, roomTags: $('roomTags').checked };
        $('roof').checked = $('tags').checked = $('roomTags').checked = false;
        apply();
        if (onOpen) onOpen();
        refresh();
        centerPlanView(filter.value);
      } else {
        const info = selTarget && selTarget.userData && selTarget.userData.info;
        if (info && info[flag]) clearSelection();
        if (saved) {
          $('roof').checked = saved.roof; $('tags').checked = saved.tags; $('roomTags').checked = saved.roomTags;
          saved = null;
        }
        apply();
      }
    }

    btn.addEventListener('click', () => setActive(!active));
    $(`${id}Close`).addEventListener('click', () => setActive(false));
    $(`${id}Center`).addEventListener('click', () => {
      if ($('roof').checked) { $('roof').checked = false; apply(); }
      centerPlanView(filter.value);
    });
    $(`${id}3d`).addEventListener('click', () => {
      if ($('roof').checked) { $('roof').checked = false; apply(); }
      view3dHeights();
    });
    filter.addEventListener('change', () => {
      refresh();
      centerPlanView(filter.value);
      filter.blur();
    });
    for (const cb of hud.querySelectorAll('input[data-elayer]')) {
      cb.addEventListener('change', () => {
        if (LAYERS[cb.dataset.elayer]) LAYERS[cb.dataset.elayer].visible = cb.checked;
        render();
      });
    }
    // Capture phase: closes (putting back roof and labels) before reset() sets the opening view, not after it
    $('reset').addEventListener('click', () => { if (active) setActive(false); }, true);
    refresh();
    return api;
  }

  // ============================================================================
  // ELECTRICAL PLAN (power only): TP, TS, TCC (proposal), pilar, circuits C1a-C18d + CFV, outlets, split feeds, switches, ceiling
  // boxes and one lighting outlet per luminaire of the 3D model
  // ============================================================================
  const elecPlan = (() => {
    const btn = $('btnElecPlan'), hud = $('elecHud');

    // Circuit directory for the TP panelboard summary table. ph: phase, assigned to balance the three (demand with and
    // without the priority relay, and the phase RCDs) and to keep the daytime loads on L1, the single-phase solar
    // inverter's phase. va: design demand. General circuits (gen) by AEA 90364-7-771: IUG (luz) at most 15 outlets each
    // (771.7.6; 770.6.6 a) I in the 2017 edition), 150 VA per outlet × 0,66 (771.9.1) on the outlets counted below, or the
    // model's LED watts if higher; TUG 2.200 VA, TUE 3.300 VA; dedicated loads at rated power (splits: frigorías × 1,163 /
    // COP 3,3 as in 32-hvac.js; pump input: ESTIMATE). fix: always-on load counted in full on top of a general circuit
    // (C16: the network rack; C10: the alarm panel, in the Lavadero; set by calc()). mod: DIN modules when not a bipolar breaker (2); the boiler and
    // the hob carry a 4P breaker + 4P RCD, the pump and the solar feed a 2P + 2P.
    // C14 and C17 take the quoted boiler and water heater (heatEquip() in 32-hvac.js, manufacturer data). Boiler: Ib =
    // P / (√3 · 380 V) per phase. Cable: the first section of BOILER_CABLE whose admissible current (AEA 90364-7-771,
    // embedded conduit, 3 loaded conductors, the same table as the ~25 A of 4 mm²: APPROXIMATE, to be verified) covers the
    // first standard breaker ≥ Ib; a boiler runs for hours, so no credit is taken for diversity.
    const splitVa = fg => Math.round(fg * 1.163 / 3.3);
    const EQ = heatEquip(), BOILER_A = boilerAmps(EQ.boiler), DHW_A = EQ.dhw.watts / EQ.dhw.volts;
    const BOILER_BRK = [16, 20, 25, 32, 40, 50, 63].find(a => a >= BOILER_A);
    const BOILER_CABLE = [[4, 25], [6, 32], [10, 44], [16, 59]].find(([mm, iz]) => iz > BOILER_BRK && mm >= EQ.boiler.cableMin);
    const IUG_MAX = 15;
    const CIRCUITS = [
      { id: 'C1a',  ph: 'L2', gen: 1, luz: 1, name: 'Ilum. Dormitorio, Vestidor y Baño Ppal.', spec: '1,5 mm² · C10A' },
      { id: 'C1b',  ph: 'L2', gen: 1, luz: 1, name: 'Ilum. Pasillo y Baño Servicio', spec: '1,5 mm² · C10A' },
      { id: 'C1c',  ph: 'L3', gen: 1, luz: 1, name: 'Ilum. Oficinas',           spec: '1,5 mm² · C10A' },
      { id: 'C2a',  ph: 'L2', gen: 1, luz: 1, name: 'Ilum. Lavadero y Cocina',  spec: '1,5 mm² · C10A' },
      { id: 'C2b',  ph: 'L2', gen: 1, luz: 1, name: 'Ilum. Comedor y Estar',    spec: '1,5 mm² · C10A' },
      { id: 'C3a',  ph: 'L1', gen: 1, luz: 1, name: 'Ilum. Quincho',            spec: '1,5 mm² · C10A' },
      { id: 'C3b',  ph: 'L2', gen: 1, luz: 1, name: 'Ilum. Cochera',            spec: '1,5 mm² · C10A' },
      { id: 'C4',   ph: 'L2', gen: 1, va: 2200, name: 'Tomas Uso Gral Privada',   spec: '2,5 mm² · C16A' },
      { id: 'C5',   ph: 'L3', gen: 1, va: 2200, name: 'Tomas Uso Gral Social',    spec: '2,5 mm² · C16A' },
      { id: 'C6',   ph: 'L1', gen: 1, va: 2200, name: 'Heladera Exclusivo',       spec: '2,5 mm² · C16A' },
      { id: 'C7',   ph: 'L2', gen: 1, va: 3300, name: 'Cocina Mesada / Lavavaj.', spec: '4,0 mm² · C20A' },
      { id: 'C8',   ph: 'L2+L3', va: 7200, mod: 8, name: 'Anafe Inducción 4Z 7,2 kW (2 fases)', spec: '4×4 mm² · 4P C20A + ID' },
      { id: 'C9',   ph: 'L2', gen: 1, va: 3300, name: 'Torre Horno + Microondas', spec: '4,0 mm² · C20A' },
      { id: 'C10',  ph: 'L3', gen: 1, va: 3300, fix: 0, name: 'Lavadero + Baños GFCI + alarma', spec: '2,5 mm² · C20A' },
      { id: 'C11',  ph: 'L3', gen: 1, va: 3300, name: 'Quincho + Deck IP55',      spec: '2,5 mm² · C20A' },
      { id: 'C12a', ph: 'L1', va: splitVa(6000), name: 'Split Living 6000 fg',             spec: '4,0 mm² · C20A' },
      { id: 'C12b', ph: 'L1', va: splitVa(3500), name: 'Split Dormitorio 3500 fg',         spec: '2,5 mm² · C20A' },
      { id: 'C12c', ph: 'L1', va: splitVa(3500), name: 'Split Oficina Daniela 3500 fg',    spec: '2,5 mm² · C20A' },
      { id: 'C12d', ph: 'L1', va: splitVa(3500), name: 'Split Oficina Walter 3500 fg',     spec: '2,5 mm² · C20A' },
      { id: 'C13',  ph: 'L3', gen: 1, va: 3300, name: 'Tomas Cochera IP55',       spec: '2,5 mm² · C20A' },
      { id: 'C14',  ph: '3F', va: EQ.boiler.kw * 1000, mod: 8, name: `Caldera Eléctrica ${EQ.boiler.kw} kW`, spec: `4×${BOILER_CABLE[0]} mm² · 4P C${BOILER_BRK}A + ID` },
      { id: 'C15',  ph: 'L2', va: 550, mod: 4, name: 'Bomba ½ HP Cisterna',       spec: '2,5 mm² · C10A + ID' },
      { id: 'C16',  ph: 'L1', gen: 1, va: 2200, fix: 0, name: 'Tomas Oficinas + rack de red', spec: '2,5 mm² · C16A' },
      { id: 'C17',  ph: 'L1', va: EQ.dhw.watts, name: `Termotanque Eléctrico ${EQ.dhw.nominalL} L`, spec: '2,5 mm² · C16A' },
      // Outdoor lighting on circuits of its own, as AEA 90364-7-770 (770.6.6 a)) recommends for outdoor places
      { id: 'C18a', ph: 'L3', gen: 1, luz: 1, name: 'Ilum. Ext. Frente, Acceso y Rampa', spec: '1,5 mm² · C10A' },
      { id: 'C18b', ph: 'L3', gen: 1, luz: 1, name: 'Ilum. Ext. Columnas Cochera y Sendero Este', spec: '1,5 mm² · C10A' },
      { id: 'C18c', ph: 'L2', gen: 1, luz: 1, name: 'Ilum. Ext. Fachadas Este y Norte', spec: '1,5 mm² · C10A' },
      { id: 'C18d', ph: 'L3', gen: 1, luz: 1, name: 'Ilum. Ext. Fachada Oeste, Deck y Sendero Oeste', spec: '1,5 mm² · C10A' },
      { id: 'CFV',  ph: 'L1', va: 0, mod: 4, name: 'Tablero Solar TS',            spec: '2×6 mm² · 2P C32A + ID' },
    ];
    const LUZ_CIRCS = CIRCUITS.filter(c => c.luz), C16 = CIRCUITS.find(c => c.id === 'C16'), C10 = CIRCUITS.find(c => c.id === 'C10');
    // Design current per phase, A at 220 V: general circuits × 0,7 (AEA simultaneity for the top electrification grade),
    // dedicated and always-on (fix) loads in full. shed: with the proposed priority relay the boiler waits while the hob
    // draws, so a phase sees the larger of the two and not their sum.
    const IGA = 40;                                       // A: the rating foreseen so far for the IGA and for each phase's RCD; NOT settled
    const demand = shed => ['L1', 'L2', 'L3'].map(p => {
      let gen = 0, ded = 0, hob = 0, boil = 0;
      for (const c of CIRCUITS) {
        if (c.ph !== '3F' && !c.ph.includes(p)) continue;
        const n = c.ph === '3F' ? 3 : c.ph.split('+').length, va = c.va / n;
        ded += (c.fix || 0) / n;
        if (c.id === 'C8') hob = va; else if (c.id === 'C14') boil = va; else if (c.gen) gen += va; else ded += va;
      }
      return (0.7 * gen + ded + (shed ? Math.max(hob, boil) : hob + boil)) / 220;
    });
    const a1 = v => v.toFixed(1).replace('.', ','), range = a => `${Math.round(Math.min(...a))}–${Math.round(Math.max(...a))} A`;
    // Always-on loads of C16 (the UPS outlet of the rack, of2_ups), W ≈ VA: ONT,
    // router, switch and recorder without PoE (RACK_W, ASSUMED until there are datasheets), the PoE of the network plan's
    // devices (AP, door camera) and the security plan's camera PoE. The alarm panel hangs in the Lavadero: C10. redPlan and segPlan (33d, 33h) are
    // evaluated after this file and may lack these fields: read lazily, 0 when missing.
    const RACK_W = 60;
    const segLoad = () => {
      let f = {}, net = 0;
      try {
        net = ((typeof redPlan !== 'undefined' && redPlan && redPlan.points) || []).reduce((s, p) => s + (+p.poeW || 0), 0);
        f = (typeof segPlan !== 'undefined' && segPlan && segPlan.facts && segPlan.facts()) || {};
      } catch (e) { /* still building */ }
      return { net, poe: +f.poeW || 0, alarm: +f.alarmW || 0, room: f.alarmRoom || '', known: f.alarmRoom !== undefined, cams: Array.isArray(f.cams) ? f.cams.length : +f.cams || 0 };
    };
    // Phase demand, the phase RCDs (that phase's single-phase circuits without an RCD of their own, "+ ID" in spec, same
    // criterion as demand()) and the texts quoting them; calc() reruns when the security plan changes
    let seg, dFree, dShed, rcdAmps, rcdTxt, igaTxt;
    function calc() {
      seg = segLoad();
      C16.fix = RACK_W + seg.net + seg.poe;
      C10.fix = seg.alarm;
      dFree = demand(false); dShed = demand(true);
      rcdAmps = ['L1', 'L2', 'L3'].map(p => CIRCUITS.filter(c => c.ph === p && !c.spec.includes('+ ID'))
        .reduce((s, c) => s + (c.gen ? 0.7 : 1) * c.va + (c.fix || 0), 0) / 220);
      const rcdOver = rcdAmps.map((v, i) => (Math.round(v * 10) / 10 > IGA ? `L${i + 1}` : '')).filter(Boolean);
      rcdTxt = `por los diferenciales de fase pasan ${rcdAmps.map(a1).join(' · ')} A (L1 · L2 · L3, demanda de cálculo)`
        + (rcdOver.length ? `: el de ${IGA} A supuesto queda chico en ${rcdOver.join(', ').replace(/, (L\d)$/, ' y $1')}` : `: entran en ${IGA} A`);
      igaTxt = Math.max(...dShed) > IGA
        ? `a definir por el instalador: la demanda de cálculo da ${range(dFree)} por fase (${range(dShed)} con relé de prioridad) y supera los ${IGA} A / 4×10 mm² supuestos (sin definir)`
        : `${IGA} A / 4×10 mm² supuestos, sin definir (demanda de cálculo ${range(dShed)} por fase con relé de prioridad), a confirmar por el instalador`;
    }
    // Board size: IGA 4P (4) + SPD 3F+N (4) + one 2P RCD per phase (6) + priority relay and its contactor (3) + the
    // circuits, with at least 20 % of the enclosure free (AEA 90364-7-770, 770.16.4), rounded up to a standard enclosure.
    // TP_PREV: the enclosure the drawn box is sized for (5 rows of 24 modules).
    const TP_USED = 17 + CIRCUITS.reduce((s, c) => s + (c.mod || 2), 0), TP_PREV = 120;
    const TP_MODS = [36, 48, 54, 72, 96, 120, 144].find(m => m >= TP_USED / 0.8);

    // ---- Electrical inventory (power) ----
    // Coordinates verified against ROOM_BOUNDS, D.openings & 3D furniture in tools/src/js/.
    // Optional dx/dz shifts ONLY the top-down 2D CAD badge so stacked outlets at different
    // heights never overlap on the blueprint while the 3D wall plate stays at exact (x, y, z).
    const ELEC_POINTS = [
      // === TABLERO PRINCIPAL (TP) ===
      {
        id: 'tp_main', room: 'lavadero', cat: 'tablero', code: 'TP', circ: 'TP',
        x: 12.26, z: 19.02, y: 1.55, face: 'west', dx: -0.22, dz: -0.05, size: 0.56,
        box: [0.55, 0.95, 0.14],
        title: `Tablero Principal (TP) · ${TP_MODS} Módulos DIN`,
        get spec() { return `IGA 4P (trifásico 3×380/220 V) y acometida: ${igaTxt} · 3× ID 2P 30mA Clase A (uno por fase), calibre a definir por el instalador: ${rcdTxt} · además ID 4P ${BOILER_BRK >= 40 ? 63 : 40}A/30mA caldera + ID 4P 25A/30mA anafe + ID 2P 25A/30mA bomba + ID 2P 40A/30mA solar · SPD Tipo 2 · ${CIRCUITS.length} circuitos, ${LUZ_CIRCS.length} de ellos de iluminación (térmicas bipolares; tetrapolares en caldera y anafe) · relé de prioridad caldera/anafe (propuesta) · ${TP_USED} módulos ocupados + al menos 20 % de reserva (AEA 770.16.4) = gabinete de ${TP_MODS} módulos${TP_MODS > TP_PREV ? `: no entra en uno de ${TP_PREV}, el que alcanzaba con 3 circuitos de iluminación (o se pasa la iluminación a un tablero seccional: lo define el instalador)` : ''} · PAT < 5 Ω`; },
        use: 'Centro de distribución en muro Este de Lavadero (eje geométrico de cargas: Cocina, Oficinas, Dormitorio, Living y Cochera, oculto de zona social).'
      },

      // === TABLERO DE CARGAS CRÍTICAS (TCC): PROPOSAL only. Fed from the inverter's backup output (LOAD); no circuit is
      // moved to it yet, so CIRCUITS, the phase demand and TP_USED stay as they are. Free stretch of the Lavadero's east
      // wall between the north cupboard (z 18,40) and the TP (z 18,745). ===
      {
        id: 'tcc', room: 'lavadero', cat: 'tablero', code: 'TCC', circ: 'TCC',
        x: 12.26, z: 18.57, y: 1.55, face: 'west', dx: -0.22, dz: -0.50, size: 0.50,
        box: [0.25, 0.35, 0.12],
        title: 'Tablero de Cargas Críticas (TCC) · PROPUESTA sin definir',
        spec: 'Se alimenta de la salida de respaldo (LOAD) del inversor híbrido · candidatos a pasar del TP al TCC: C6 heladera, C16 tomas de oficinas (rack y router), un circuito de iluminación y C15 bomba de agua · el inversor es monofásico de 5 kW: lo que se conecte no puede superarlo, y ni la caldera trifásica ni el anafe pueden ir acá · cable, térmicas, diferencial y by-pass para mantenimiento del inversor: los define el instalador',
        use: 'Hoy no existe: todos los circuitos cuelgan del TP y en un corte de luz la casa queda sin energía aunque haya sol y batería · ubicación sugerida junto al TP, en el tramo libre del muro Este del Lavadero · el cuadro de circuitos, la demanda por fase y los módulos del TP no cambian hasta que se decida: esta ficha solo reserva el lugar.'
      },

      // === CALDERA ELÉCTRICA (losa radiante) Y TERMOTANQUE ELÉCTRICO (agua caliente) — módulo técnico del placard Norte del Lavadero ===
      {
        id: 'lav_cal', room: 'lavadero', cat: 'toma20', code: 'CAL', circ: 'C14',
        x: 11.50, z: 17.86, y: 1.60, face: 'south', dx: 0.12, dz: 0.34, size: 0.54,
        box: [0.20, 0.30, 0.12],
        title: `Caldera Eléctrica ${EQ.boiler.name} · Seccionador 4P + Bornera (Circuito Exclusivo C14 Trifásico)`,
        spec: `Presupuestada, a confirmar · circuito EXCLUSIVO C14 · ${EQ.boiler.kw} kW en 3 × 380 V = ${a1(BOILER_A)} A por fase (P / √3 · 380 V; el manual del fabricante da 30,4 A) · potencia fija, sin regulación: toma esa corriente cada vez que enciende · cable: el manual pide ${EQ.boiler.cableMin} mm² como mínimo orientativo; con una térmica 4P C${BOILER_BRK}A (la primera normalizada sobre ${a1(BOILER_A)} A) hace falta un cable que admita más de ${BOILER_BRK} A: 4×${BOILER_CABLE[0]} mm² + PE (~${BOILER_CABLE[1]} A en cañería embutida con 3 conductores cargados, AEA 90364-7-771: valor aproximado, a verificar por el electricista) · diferencial 4P 30 mA Clase A de calibre no menor que la térmica · propuesta: relé de prioridad (contactor en C14 comandado por un relé de corriente en C8) para que la caldera espere mientras el anafe consume; la losa tiene horas de inercia y no se nota`,
        use: 'Dentro del módulo técnico del placard Norte del Lavadero, al lado de la caldera (fondo del módulo, libre de V2 y del TP) · ≈ 3 m de cable por cielorraso desde el TP · el manual exige instalación dedicada, cable de una sola pieza (sin empalmes), diferencial, térmica y puesta a tierra · termostatos de ambiente y central de zonas por cable de baja tensión.'
      },
      {
        id: 'lav_tt', room: 'lavadero', cat: 'toma20', code: 'TT', circ: 'C17',
        x: 10.60, z: 17.86, y: 1.85, face: 'south', dx: -0.14, dz: 0.34, size: 0.50,
        box: [0.12, 0.12, 0.06],
        title: `Termotanque Eléctrico ${EQ.dhw.name} · Toma con llave bipolar (Circuito Exclusivo C17)`,
        spec: `Presupuestado, a confirmar · circuito exclusivo C17 en la fase L1 (la del inversor solar: el sobrante del mediodía solo compensa esa fase) · ${EQ.dhw.watts.toLocaleString('es-AR')} W a ${EQ.dhw.volts} V = ${a1(DHW_A)} A (ficha del fabricante: 1.500/1.500 W, dos resistencias blindadas) · 3×2,5 mm² (L1 + N + PE) con térmica 2P C16A, bajo el diferencial de la fase L1 · el manual pide un interruptor bipolar con 3 mm de apertura de contactos y puesta a tierra · índice de protección IP X4`,
        use: 'Dentro del módulo técnico, arriba del termotanque (módulo Oeste del placard) · ≈ 4 m de cable por cielorraso desde el TP · para aprovechar el sobrante solar hace falta que algo lo habilite al mediodía (puerto GEN del inversor o un contactor con reloj): a definir con el instalador.'
      },
      // === PILAR DE LUZ (esquina SO del lote sobre la L.M., ya construido según las fotos) ===
      {
        id: 'pilar', room: 'exterior', cat: 'tablero', code: 'PL', circ: 'ACO',
        x: 4.74, z: 33.52, y: groundAt(4.74, 33.52) + 1.30, face: 'south', dx: 0, dz: 0.40, size: 0.56,
        box: [0.40, 0.55, 0.20],
        title: 'Pilar de Luz EPEC · Medidor Trifásico + Tablero de Acometida',
        get spec() { return `Caja de medidor trifásico 3×380/220 V + caja de toma + IGA 4P + jabalina · acometida subterránea (≈ 25 m, estimado) hasta el TP del Lavadero · calibre del IGA y sección de la acometida: ${igaTxt}`; },
        use: 'Trifásico porque la caldera eléctrica supera los 5 kW que EPEC da en monofásico (Reglamento de Comercialización §1.3) · verificar que el pilar ya construido admita el medidor trifásico · sin medidor bidireccional: el inversor solar trabaja con inyección cero.'
      },

      // === TABLERO SOLAR (casilla técnica del muro Oeste del Lavadero, 33c-solar.js: TS centre = cabinet floor + 0,99 m) ===
      {
        id: 'ts_solar', room: 'exterior', cat: 'tablero', code: 'TS', circ: 'CFV',
        x: 8.21, z: 18.90, y: -0.02, face: 'west', dx: -0.34, dz: 0, size: 0.50,
        box: [0.28, 0.38, 0.12],
        title: 'Tablero Solar (TS) · Casilla técnica muro Oeste Lavadero',
        spec: 'Circuito exclusivo FV: 2×6 mm² + PE 6 mm² ~8 m estimados (sube embutido por el muro Oeste del Lavadero, cielorraso, baja al TP) · en el TP: térmica 2P C32A + ID 2P 40A/30mA clase A, en una fase (L1) · pinza CT del inversor en esa fase de la acometida, cable por la misma cañería',
        use: 'Protecciones CC y CA del inversor híbrido y la batería, al costado de la batería dentro de la casilla · el puerto GEN del inversor puede habilitar el termotanque eléctrico con el sobrante solar (a definir con el instalador): saldría del TS, no del TP.'
      },
      // === BOMBA DE LA CISTERNA (opción A, recomendada: gabinete junto a la cisterna enterrada del lateral Oeste) ===
      {
        id: 'bomba', room: 'exterior', cat: 'toma20', code: 'BOM', circ: 'C15',
        x: 6.25, z: 26.40, y: groundAt(6.25, 26.40) + 0.40, face: 'north', dx: 0, dz: -0.36,
        box: [0.16, 0.20, 0.10],
        title: 'Alimentación Bomba ½ HP + Presscontrol (caja estanca junto a la bomba)',
        spec: 'Circuito exclusivo C15 · 3×2,5 mm² (L2 + N + PE) ≈ 16 m: cielorraso, baja por el muro Oeste del Lavadero y sigue enterrado en caño · térmica 2P C10A + ID 2P 25A/30mA en el TP, en la fase L2 (la caldera reparte en las tres) · caja estanca IP65 con seccionador',
        use: 'Bomba periférica ½ HP (0,37 kW) con presscontrol (ver plano sanitario) · no está en un circuito de respaldo: en un corte de luz no hay bombeo · con la reserva B la bomba va al sótano técnico Norte y el circuito la sigue.'
      },
      // === OFICINA 1 (DANIELA) ===
      {
        id: 'of1_desk_w', room: 'oficina1', cat: 'toma10', code: 'T3', circ: 'C16',
        x: 14.55, z: 12.60, y: 0.45, face: 'south', dx: -0.08, dz: 0.28,
        title: 'Toma Triple 10A Bajo Escritorio (Oficina Daniela)',
        spec: 'Circuito C16 · 2,5 mm² · 10A (3 módulos)',
        use: 'Computadora / notebook dock, monitores e impresora.'
      },
      {
        id: 'of1_desk_e', room: 'oficina1', cat: 'toma10', code: 'T2+U', circ: 'C16',
        x: 15.72, z: 12.60, y: 0.90, face: 'south', dx: 0.10, dz: 0.28,
        title: 'Toma Doble 10A + USB-C 45W (Oficina Daniela)',
        spec: 'Circuito C16 · 2,5 mm² · 10A + cargador USB-C PD integrado',
        use: 'Sobre/junto a escritorio para carga rápida de notebook, celular y lámpara.'
      },
      {
        id: 'of1_aux_s', room: 'oficina1', cat: 'toma10', code: 'T2', circ: 'C16',
        x: 15.30, z: 15.57, y: 0.35, face: 'north', dx: 0, dz: -0.24,
        title: 'Toma Doble 10A Auxiliar Sur (Oficina Daniela)',
        spec: 'Circuito C16 · 2,5 mm² · 10A',
        use: 'Zona sillón de lectura / lámpara de pie / TV o monitor auxiliar.'
      },
      {
        id: 'of1_ac', room: 'oficina1', cat: 'ac', code: 'AC', circ: 'C12c',
        x: 13.60, z: 15.14, y: 2.30, face: 'east', dx: 0.30, dz: 0.02,
        title: 'Circuito Split Inverter 3500 fg (Oficina Daniela)',
        spec: 'Circuito dedicado C12c · 2,5 mm² · Térmica C20A · Preinstalación sobre P3',
        use: 'Alimentación superior oculta para Split Inverter 3500 fg sobre puerta P3 (cañería a azotea).'
      },
      {
        id: 'of1_sw', room: 'oficina1', cat: 'llave', code: 'L2', circ: 'C1c',
        x: 13.60, z: 14.48, y: 1.15, face: 'east', dx: 0.24, dz: -0.05,
        title: 'Llave 2 Puntos Ingreso Oficina Daniela (junto a P3)',
        spec: 'Circuito C1c · 1,5 mm² · +1,15 m NPT',
        use: 'Colgante lineal sobre escritorio + 2 spots trimless de cielorraso.'
      },

      // === OFICINA WALTER (OFICINA 2) ===
      {
        id: 'of2_ups', room: 'oficina2', cat: 'toma10', code: 'UPS', circ: 'C16',
        x: 13.60, z: 15.84, y: 1.85, face: 'east', dx: 0.26, dz: -0.02,
        title: 'Toma Doble 10A + UPS del Rack de Red (Oficina Walter)',
        spec: 'Circuito C16 · 2,5 mm² · 10A · Protección sobretensión',
        use: 'Al lado del rack de red del muro Oeste (+1,85 m): UPS para ONT de fibra, router y switch PoE (ver plano de Red / Wi-Fi).'
      },
      {
        id: 'of2_pc1', room: 'oficina2', cat: 'toma10', code: 'T3', circ: 'C16',
        x: 14.12, z: 15.75, y: 0.45, face: 'south', dx: -0.05, dz: 0.28,
        title: 'Toma Triple 10A Torre PC Izquierda (Oficina Walter)',
        spec: 'Circuito C16 · 2,5 mm² · 10A (3 módulos · apto UPS)',
        use: 'Torre PC 1, fuente y UPS bajo pedestal izquierdo del escritorio 2,55 m.'
      },
      {
        id: 'of2_mid', room: 'oficina2', cat: 'toma10', code: 'T3', circ: 'C16',
        x: 14.92, z: 15.75, y: 0.45, face: 'south', dx: -0.10, dz: 0.28,
        title: 'Toma Triple 10A + USB-C Monitores 3×24" (Oficina Walter)',
        spec: 'Circuito C16 · 2,5 mm² · 10A (3 módulos)',
        use: 'Alimentación de 3 monitores 24", hub USB, parlantes de estudio e iluminación escritorio.'
      },
      {
        id: 'of2_pc2', room: 'oficina2', cat: 'toma10', code: 'T3', circ: 'C16',
        x: 16.05, z: 15.75, y: 0.45, face: 'south', dx: 0.05, dz: 0.28,
        title: 'Toma Triple 10A Torre PC Derecha (Oficina Walter)',
        spec: 'Circuito C16 · 2,5 mm² · 10A (3 módulos)',
        use: 'Torre PC 2 y periféricos bajo pedestal derecho del escritorio.'
      },
      {
        id: 'of2_tv', room: 'oficina2', cat: 'toma10', code: 'T3', circ: 'C16',
        x: 15.10, z: 18.77, y: 1.15, face: 'north', dx: -0.10, dz: -0.26,
        title: 'Toma Triple 10A TV 65" OLED + PS5 + Soundbar',
        spec: 'Circuito C16 · 2,5 mm² · +1,15 m tras TV + caño pasacables Ø 50 mm a rack (+0,42 m)',
        use: 'TV 65" OLED, PlayStation 5, soundbar y tira LED rack flotante sin cables a la vista.'
      },
      {
        id: 'of2_shelf', room: 'oficina2', cat: 'toma10', code: 'T2', circ: 'C16',
        x: 13.59, z: 16.92, y: 0.35, face: 'east', dx: 0.24, dz: 0,
        title: 'Toma Doble 10A Estantería / Puff Oeste',
        spec: 'Circuito C16 · 2,5 mm² · 10A',
        use: 'Carga en zona lectura/puff + alimentación LED estantería flotante Oeste.'
      },
      {
        id: 'of2_ac', room: 'oficina2', cat: 'ac', code: 'AC', circ: 'C12d',
        x: 13.59, z: 18.30, y: 2.30, face: 'east', dx: 0.30, dz: 0.02,
        title: 'Circuito Split Inverter Grafito 3500 fg (Oficina Walter)',
        spec: 'Circuito dedicado C12d · 2,5 mm² · Térmica C20A · Sobre P3',
        use: 'Unidad interior Split Grafito 3500 fg a +2,20..2,49 m (condensadora en azotea).'
      },
      {
        id: 'of2_sw', room: 'oficina2', cat: 'llave', code: 'L2', circ: 'C1c',
        x: 13.59, z: 17.66, y: 1.15, face: 'east', dx: 0.24, dz: -0.05,
        title: 'Llave 2 Puntos Ingreso Oficina Walter (junto a P3)',
        spec: 'Circuito C1c · 1,5 mm² · +1,15 m NPT',
        use: 'Colgante lineal Up/Down UGR<19 + spots techo + LED indirecto TV/estantería.'
      },

      // === DORMITORIO PRINCIPAL ===
      {
        id: 'dor_ml_o', room: 'dormitorio', cat: 'toma10', code: 'T2+U', circ: 'C4',
        x: 13.77, z: 8.49, y: 0.55, face: 'south', dx: -0.05, dz: 0.26,
        title: 'Toma Doble + USB-C Mesa de Luz Oeste (Dormitorio)',
        spec: 'Circuito C4 · 2,5 mm² · 10A + USB-C 30W + llave combinada cabecera',
        use: 'Carga de dispositivos, velador ámbar y corte de luz central sin levantarse.'
      },
      {
        id: 'dor_ml_e', room: 'dormitorio', cat: 'toma10', code: 'T2+U', circ: 'C4',
        x: 16.43, z: 8.49, y: 0.55, face: 'south', dx: 0.05, dz: 0.26,
        title: 'Toma Doble + USB-C Mesa de Luz Este (Dormitorio)',
        spec: 'Circuito C4 · 2,5 mm² · 10A + USB-C 30W + llave combinada cabecera',
        use: 'Carga de dispositivos, velador ámbar y corte de luz central desde cabecera Este.'
      },
      {
        id: 'dor_tv', room: 'dormitorio', cat: 'toma10', code: 'T3', circ: 'C4',
        x: 14.84, z: 12.42, y: 1.15, face: 'north', dx: -0.10, dz: -0.26,
        title: 'Toma Triple 10A Detrás TV OLED 55" (Dormitorio)',
        spec: 'Circuito C4 · 2,5 mm² · +1,15 m tras TV + pasacables oculto a rack (+0,45 m)',
        use: 'TV OLED 55" LG C4, Apple TV/deco y barra de sonido ocultos.'
      },
      {
        id: 'dor_aux_w', room: 'dormitorio', cat: 'toma10', code: 'T2', circ: 'C4',
        x: 12.44, z: 10.12, y: 0.35, face: 'east', dx: 0.24, dz: 0,
        title: 'Toma Doble 10A Cortesía Oeste (Dormitorio)',
        spec: 'Circuito C4 · 2,5 mm² · 10A',
        use: 'Aspiradora, humidificador o cargador auxiliar en circulación Oeste.'
      },
      {
        id: 'dor_ac', room: 'dormitorio', cat: 'ac', code: 'AC', circ: 'C12b',
        x: 12.44, z: 11.06, y: 2.30, face: 'east', dx: 0.28, dz: 0.05,
        title: 'Circuito Split Inverter 3500 fg (Dormitorio Principal)',
        spec: 'Circuito dedicado C12b · 2,5 mm² · Térmica C20A · Pared Oeste pie de cama',
        use: 'Alimentación Split 3500 fg ultra silencioso (+2,18..2,48 m · condensadora en azotea).'
      },
      {
        id: 'dor_sw_s', room: 'dormitorio', cat: 'llave', code: 'L3', circ: 'C1a',
        x: 13.34, z: 12.42, y: 1.15, face: 'north', dx: 0.02, dz: -0.26,
        title: 'Llave 3 Puntos Ingreso Dormitorio (junto a P2 Pasillo)',
        spec: 'Circuito C1a · 1,5 mm² · Combinada con ambas cabeceras',
        use: 'Colgante doble aro LED + veladores + tira LED respaldo/cortinero.'
      },
      {
        id: 'dor_sw_n', room: 'dormitorio', cat: 'llave', code: 'L1', circ: 'C1a',
        x: 13.26, z: 8.49, y: 1.15, face: 'south', dx: -0.02, dz: 0.26,
        title: 'Llave Acceso Vestidor (junto a P2 Norte)',
        spec: 'Circuito C1a · 1,5 mm² · +1,15 m NPT',
        use: 'Prendido rápido de luz general del Vestidor al ingresar.'
      },

      // === VESTIDOR ===
      {
        id: 'ves_t2', room: 'vestidor', cat: 'toma10', code: 'T2', circ: 'C4',
        x: 12.44, z: 7.20, y: 0.35, face: 'east', dx: 0.70, dz: 0, elbow: true,
        title: 'Toma Doble 10A Bajo Ventana V5 (Vestidor)',
        spec: 'Circuito C4 · 2,5 mm² · 10A (libre bajo antepecho V5 +1,05 m)',
        use: 'Plancha a vapor vertical, aspiradora o cargador junto a banqueta.'
      },
      {
        id: 'ves_sw', room: 'vestidor', cat: 'llave', code: 'L2', circ: 'C1a',
        x: 15.13, z: 6.80, y: 1.15, face: 'west', dx: -0.24, dz: -0.10,
        box: [0.08, 0.12, 0.04],
        title: 'Llave 2 Puntos Vestidor (junto a P2 Baño)',
        spec: 'Circuito C1a · 1,5 mm² · +1,15 m NPT · caja vertical, del lado de la manija: entre el placard Norte y el marco hay 16 cm, confirmar el ancho del contramarco',
        use: 'Spots CRI 95 pasillo + tiras LED interiores placares y espejo.'
      },

      // === BAÑO PRINCIPAL ===
      {
        id: 'bp_gfci', room: 'bano_ppal', cat: 'toma20', code: 'GFCI', circ: 'C10',
        x: 17.67, z: 8.21, y: 1.15, face: 'west', dx: -0.26, dz: 0.02,
        title: 'Toma Doble IP44 GFCI Vanitory (Baño Principal)',
        spec: 'Circuito C10 · 2,5 mm² · Protección diferencial 30 mA · Tapa IP44 (Zona 3)',
        use: 'Secador de pelo, planchita o cepillo eléctrico junto a vanitory Este, al costado del espejo (>60 cm de ducha).'
      },
      {
        id: 'bp_led', room: 'bano_ppal', cat: 'toma10', code: 'LED', circ: 'C1a',
        x: 17.67, z: 7.36, y: 1.65, face: 'west', dx: -0.26, dz: -0.04,
        title: 'Caja Oculta Espejo LED IP44 (Baño Principal)',
        spec: 'Circuito C1a · 1,5 mm² · Punto oculto tras espejo + driver bajo vanitory',
        use: 'Alimentación 220V/12V para espejo retroiluminado LED y desempañador.'
      },
      {
        id: 'bp_sw', room: 'bano_ppal', cat: 'llave', code: 'L2', circ: 'C1a',
        x: 15.13, z: 6.80, y: 1.28, face: 'west', dx: -0.24, dz: 0.32,
        box: [0.08, 0.12, 0.04],
        title: 'Llave 2 Puntos Baño Principal (afuera, junto a P2)',
        spec: 'Circuito C1a · 1,5 mm² · +1,28 m NPT · caja vertical arriba de la del Vestidor',
        use: 'Spots techo IP44 + espejo LED / LED bajo vanitory. Va afuera porque adentro la puerta abierta la tapa, y del lado de la manija la pared queda a menos de 0,60 m de la ducha (zona 2 de AEA 90364-7-701, sin llaves).'
      },

      // === BAÑO SERVICIO ===
      {
        id: 'bs_gfci', room: 'bano_serv', cat: 'toma20', code: 'GFCI', circ: 'C10',
        x: 14.40, z: 18.95, y: 1.15, face: 'south', dx: 0.26, dz: 0.28,
        title: 'Toma IP44 GFCI Vanitory (Baño Servicio)',
        spec: 'Circuito C10 · 2,5 mm² · Protección diferencial 30 mA · Tapa IP44',
        use: 'Secador de pelo / afeitadora junto a vanitory Norte.'
      },
      {
        id: 'bs_led', room: 'bano_serv', cat: 'toma10', code: 'LED', circ: 'C1b',
        x: 13.95, z: 18.95, y: 1.68, face: 'south', dx: 0.04, dz: 0.14,
        title: 'Caja Oculta Espejo Circular LED (Baño Servicio)',
        spec: 'Circuito C1b · 1,5 mm² · Punto oculto tras espejo Ø 70 cm',
        use: 'Retroiluminación LED cálida del espejo circular y tira inferior vanitory.'
      },
      {
        id: 'bs_sw', room: 'bano_serv', cat: 'llave', code: 'L2', circ: 'C1b',
        x: 13.38, z: 19.48, y: 1.15, face: 'west', dx: -0.24, dz: 0.16,
        title: 'Llave 2 Puntos Baño Servicio (afuera, junto a P2)',
        spec: 'Circuito C1b · 1,5 mm² · +1,15 m NPT · al lado de la llave del Pasillo Sur',
        use: 'Spots techo IP44 + espejo LED. Va afuera porque adentro la puerta abierta la tapa y del lado de la manija no hay pared.'
      },

      // === PASILLO ===
      {
        id: 'pas_t2', room: 'pasillo', cat: 'toma10', code: 'T2', circ: 'C4',
        x: 13.38, z: 16.55, y: 0.35, face: 'west', dx: -0.24, dz: 0,
        title: 'Toma Cortesía 10A Pasillo',
        spec: 'Circuito C4 · 2,5 mm² · 10A · +0,35 m NPT',
        use: 'Base de aspiradora robot o limpieza a mitad del pasillo de 7,77 m.'
      },
      {
        id: 'pas_sw_n', room: 'pasillo', cat: 'llave', code: 'L2', circ: 'C1b',
        x: 12.44, z: 13.55, y: 1.15, face: 'east', dx: 0.24, dz: 0,
        title: 'Llave Combinada Pasillo Norte',
        spec: 'Circuito C1b · 1,5 mm² · Combinada 2 vías + balizas',
        use: 'Control de 4 spots trimless y balizas de zócalo desde extremo Dormitorio/Oficina 1.'
      },
      {
        id: 'pas_sw_s', room: 'pasillo', cat: 'llave', code: 'L2', circ: 'C1b',
        x: 13.38, z: 19.35, y: 1.15, face: 'west', dx: -0.24, dz: 0,
        title: 'Llave Combinada Pasillo Sur + Deck Oeste',
        spec: 'Circuito C1b · 1,5 mm² · Combinada 2 vías + salida Deck PV2',
        use: 'Control de pasillo desde acceso Cocina/Comedor (muro sólido Norte de P2 Baño Servicio) y apliques Deck Oeste.'
      },

      // === LAVADERO ===
      {
        id: 'lav_wash', room: 'lavadero', cat: 'toma20', code: '20A', circ: 'C10',
        x: 10.48, z: 20.28, y: 0.55, face: 'north', dx: 0.05, dz: -0.28,
        title: 'Toma 20A Lavarropas Inverter 10 kg (Lavadero)',
        spec: 'Circuito C10 · 2,5 mm² · 20A · Con tecla de corte sobre mesada',
        use: 'Lavarropas carga frontal Inverter bajo mesada Calacatta (x 10,18..10,78).'
      },
      {
        id: 'lav_iron', room: 'lavadero', cat: 'toma20', code: '20A', circ: 'C10',
        x: 9.65, z: 20.28, y: 1.15, face: 'north', dx: -0.05, dz: -0.28,
        title: 'Toma Doble 20A Sobre Mesada (Lavadero)',
        spec: 'Circuito C10 · 2,5 mm² · 10A/20A · +1,15 m NPT',
        use: 'Plancha de ropa, vaporizador y pequeños electrodomésticos en sector doblado.'
      },
      {
        id: 'lav_rad', room: 'lavadero', cat: 'toma20', code: '20A', circ: 'C10',
        x: 8.50, z: 19.16, y: 0.65, face: 'east', dx: 0.28, dz: 0,
        title: 'Alimentación Radiador Secarropa Eléctrico 120W',
        spec: 'Circuito C10 · 2,5 mm² · Caja directa con tecla bipolar',
        use: 'Radiador secarropa slim vertical negro mate en pared Oeste.'
      },
      {
        id: 'lav_sw', room: 'lavadero', cat: 'llave', code: 'L2', circ: 'C2a',
        x: 12.25, z: 19.39, y: 1.15, face: 'west', dx: -0.24, dz: 0.14,
        title: 'Llave 2 Puntos Ingreso Lavadero (junto a P2)',
        spec: 'Circuito C2a · 1,5 mm² · +1,15 m NPT',
        use: 'Plafón/spots techo + tira LED bajo alacena.'
      },

      // === COCINA ===
      {
        id: 'coc_fridge', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C6',
        x: 8.50, z: 21.75, y: 0.45, face: 'east', dx: 0.30, dz: 0,
        title: 'Toma Exclusiva 20A — Heladera Inverter Combi 1 Puerta',
        spec: 'Circuito EXCLUSIVO C6 · 2,5 mm² · Térmica C16A independiente (no corta en vacaciones)',
        use: 'Detrás de heladera Combi 70×70×185 cm en mocheta Oeste.'
      },
      {
        id: 'coc_coffee', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C7',
        x: 8.95, z: 20.47, y: 1.15, face: 'south', dx: -0.06, dz: 0.28,
        title: 'Toma Doble 20A Estación Café Espresso + Air Fryer',
        spec: 'Circuito C7 · 4,0 mm² · Térmica C20A · +1,15 m sobre mesada Calacatta',
        use: 'Rincón L continuo para cafetera espresso, molinillo y air fryer.'
      },
      {
        id: 'coc_dw', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C7',
        x: 10.35, z: 20.47, y: 0.45, face: 'south', dx: -0.10, dz: 0.28,
        title: 'Toma 20A Lavavajillas 60 cm (Cocina)',
        spec: 'Circuito C7 · 4,0 mm² · 20A · Accesible desde bajomesada bacha adyacente',
        use: 'Lavavajillas empotrable 60 cm bajo mesada Norte.'
      },
      {
        id: 'coc_aux', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C7',
        x: 10.68, z: 20.47, y: 1.15, face: 'south', dx: 0.04, dz: 0.56,
        title: 'Toma Doble 10A/20A Mesada Auxiliar (Cocina)',
        spec: 'Circuito C7 · 4,0 mm² · +1,15 m sobre salpicadero Calacatta',
        use: 'Procesadora, batidora, licuadora o pava eléctrica.'
      },
      {
        id: 'coc_induc', room: 'cocina', cat: 'toma20', code: '2F', circ: 'C8',
        x: 11.14, z: 20.47, y: 0.55, face: 'south', dx: -0.04, dz: 0.28, size: 0.44,
        title: 'Circuito Exclusivo Anafe Inducción 4 Zonas (7,2 kW)',
        spec: 'Circuito EXCLUSIVO C8 · en una sola fase 7,2 kW serían 32,7 A, el límite de una C32A: conexión en 2 fases (L2 + L3 + N), 16,4 A por fase · 4×4 mm² (2F + N + PE) · Térmica tetrapolar C20A + ID 4P 25A/30mA · Bornera directa · confirmar en la ficha del anafe que admite 2 fases; si es solo monofásico, limitar su potencia desde el menú al calibre del circuito',
        use: 'Alimentación dedicada bajo mesada para anafe vitrocerámico/inducción 4 zonas.'
      },
      {
        id: 'coc_hood', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C7',
        x: 11.14, z: 20.47, y: 2.18, face: 'south', dx: 0.26, dz: 0.62,
        title: 'Toma Oculta Campana Extractora 90 cm (Cocina)',
        spec: 'Circuito C7 · 4,0 mm² · +2,18 m oculto dentro de alacena extractora',
        use: 'Motor campana 600 m³/h y sus 2 focos LED de trabajo.'
      },
      {
        id: 'coc_tower', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C9',
        x: 11.96, z: 20.47, y: 1.15, face: 'south', dx: 0.04, dz: 0.28, size: 0.44,
        title: 'Doble Toma 20A Torre Horno Eléctrico + Microondas',
        spec: 'Circuito EXCLUSIVO C9 · Cable 4,0 mm² · Térmica C20A (2 tomas independientes)',
        use: 'Horno eléctrico chico de apoyo (45–50 L · +0,95 m) + microondas común de apoyo (+1,55 m).'
      },
      {
        id: 'coc_sw', room: 'cocina', cat: 'llave', code: 'L3', circ: 'C2a',
        x: 12.40, z: 21.08, y: 1.15, face: 'east', dx: 0.28, dz: 0.08,
        title: 'Llave 3 Puntos Cocina (mocheta paso Este)',
        spec: 'Circuito C2a · 1,5 mm² · +1,15 m NPT',
        use: 'Riel magnético 48V + LED bajo alacena/vitrina vidrio acanalado + LED zócalo flotante.'
      },

      // === COMEDOR ===
      {
        id: 'com_t2_w', room: 'comedor', cat: 'toma10', code: 'T2', circ: 'C5',
        x: 8.92, z: 22.34, y: 0.35, face: 'south', dx: 0.04, dz: 0.26,
        title: 'Toma Doble 10A Cortesía Comedor Oeste (mocheta)',
        spec: 'Circuito C5 · 2,5 mm² · 10A · +0,35 m NPT (libre de ventanal PV1)',
        use: 'Aspiradora, cargadores en cabecera Oeste de mesa o equipo de audio.'
      },
      {
        id: 'com_t2_e', room: 'comedor', cat: 'toma10', code: 'T2', circ: 'C5',
        x: 13.37, z: 25.45, y: 0.35, face: 'west', dx: -0.70, dz: 0,
        title: 'Toma Doble 10A Cortesía Comedor Este',
        spec: 'Circuito C5 · 2,5 mm² · 10A · +0,35 m NPT (pilar Sur de PV1 Este)',
        use: 'Toma auxiliar en zona Comedor / transición Quincho.'
      },
      {
        id: 'com_sw', room: 'comedor', cat: 'llave', code: 'L2', circ: 'C2b',
        x: 13.37, z: 25.45, y: 1.15, face: 'west', dx: -0.28, dz: 0.18,
        title: 'Llave 2 Puntos Comedor / Apertura Quincho (junto a PV1)',
        spec: 'Circuito C2b · 1,5 mm² · +1,15 m NPT',
        use: 'Colgante lineal LED 1,60 m sobre mesa 8 personas + 4 spots Comedor.'
      },

      // === ESTAR / LIVING ===
      {
        id: 'est_tv', room: 'estar', cat: 'toma10', code: 'T3', circ: 'C5',
        x: 10.22, z: 28.83, y: 1.18, face: 'north', dx: -0.14, dz: -0.28,
        title: 'Toma Triple 10A Detrás Smart TV 65" OLED (Estar)',
        spec: 'Circuito C5 · 2,5 mm² · +1,18 m tras placa Calacatta + pasacables Ø 50 mm a rack',
        use: 'Smart TV 65" OLED + bias LED trasero 3000K.'
      },
      {
        id: 'est_rack', room: 'estar', cat: 'toma10', code: 'T3', circ: 'C5',
        x: 11.02, z: 28.83, y: 0.40, face: 'north', dx: 0.14, dz: -0.28,
        title: 'Toma Triple 10A Rack Flotante Estar',
        spec: 'Circuito C5 · 2,5 mm² · +0,40 m oculto dentro del rack flotante',
        use: 'Soundbar, consola, deco y fuente de tira LED inferior del rack.'
      },
      {
        id: 'est_sofa', room: 'estar', cat: 'toma10', code: 'T2+U', circ: 'C5',
        x: 8.50, z: 26.95, y: 0.35, face: 'east', dx: 0.28, dz: -0.06,
        title: 'Toma Doble 10A + USB-C Zona Sofá / Lámpara de Pie',
        spec: 'Circuito C5 · 2,5 mm² · 10A + USB-C · Muro Oeste',
        use: 'Lámpara de pie esquina SO y carga cómoda desde el sofá 3 cuerpos.'
      },
      {
        id: 'est_hall', room: 'estar', cat: 'toma10', code: 'T2', circ: 'C5',
        x: 13.37, z: 26.02, y: 0.45, face: 'west', dx: -0.28, dz: 0.14,
        title: 'Toma 10A Consola Hall Ingreso + Espejo Cápsula LED',
        spec: 'Circuito C5 · 2,5 mm² · Toma +0,45 m + punto espejo LED +1,70 m',
        use: 'Consola recibidor, difusor/cargador y retroiluminación del espejo vertical cápsula.'
      },
      {
        id: 'est_ac', room: 'estar', cat: 'ac', code: 'AC', circ: 'C12a',
        x: 10.66, z: 28.81, y: 2.30, face: 'north', dx: 0.10, dz: -0.30, size: 0.44,
        title: 'Circuito Split Inverter 6000 fg (Living-Comedor)',
        spec: 'Circuito dedicado C12a · Cable 4,0 mm² · Térmica C20A · Sobre muro TV Sur',
        use: 'Split Inverter 6000 fg (+2,18..2,50 m) cubriendo todo el Estar y Comedor.'
      },
      {
        id: 'est_sw', room: 'estar', cat: 'llave', code: 'L3', circ: 'C2b',
        x: 12.02, z: 28.83, y: 1.15, face: 'north', dx: -0.05, dz: -0.28,
        title: 'Llave 3 Puntos Ingreso Principal (junto a P1)',
        spec: 'Circuito C2b · 1,5 mm² · +1,15 m NPT',
        use: 'Colgante doble aro Estar + garganta LED cielorraso + luces exteriores frente/ingreso.'
      },

      // === QUINCHO ===
      {
        id: 'qui_bar', room: 'quincho', cat: 'toma20', code: 'IP55', circ: 'C11',
        x: 13.95, z: 20.54, y: 1.15, face: 'south', dx: -0.04, dz: 0.28,
        title: 'Toma Doble 20A IP55 Mesada Wet Bar (Quincho)',
        spec: 'Circuito C11 · 2,5 mm² · Tapa estanca IP55 negro mate · +1,15 m NPT',
        use: 'Cafetera, pava eléctrica, licuadora o parlante sobre mesada de granito.'
      },
      {
        id: 'qui_cava', room: 'quincho', cat: 'toma20', code: '20A', circ: 'C11',
        x: 14.84, z: 20.54, y: 0.40, face: 'south', dx: 0.04, dz: 0.28,
        title: 'Toma 20A Cava / Enfriador de Bebidas 60 cm (Quincho)',
        spec: 'Circuito C11 · 2,5 mm² · 20A · Bajo mesada tras cava',
        use: 'Alimentación continua para enfriador de bebidas y vinos empotrable.'
      },
      {
        id: 'qui_isl', room: 'quincho', cat: 'toma20', code: 'IP55', circ: 'C11',
        x: 15.55, z: 22.65, y: 0.72, face: 'island', dx: 0, dz: 0,
        title: 'Toma Embutida IP55 Isla Waterfall Calacatta (Quincho)',
        spec: 'Circuito C11 · Caño rígido Ø 25 mm bajo contrapiso · Lateral/bajo tapa',
        use: 'Plancheta eléctrica, fondue, notebooks o carga de celulares en la isla.'
      },
      {
        id: 'qui_sur', room: 'quincho', cat: 'toma20', code: 'IP55', circ: 'C11',
        x: 14.42, z: 26.06, y: 0.40, face: 'north', dx: 0.02, dz: -0.28,
        title: 'Toma Doble IP55 Muro Sur / Carro Bar (Quincho)',
        spec: 'Circuito C11 · 2,5 mm² · Estanco IP55 negro mate · +0,40 m NPT',
        use: 'Ventilador exterior, calefactor portátil o equipo de música junto al carro bar.'
      },
      {
        id: 'qui_sw', room: 'quincho', cat: 'llave', code: 'L4', circ: 'C3a',
        x: 13.58, z: 25.48, y: 1.15, face: 'east', dx: 0.28, dz: 0,
        title: 'Llaves 4 Puntos IP55 Quincho (junto a PV1)',
        spec: 'Circuito C3a · 1,5 mm² · Caja estanca IP55 · +1,15 m NPT',
        use: 'Colgantes isla + luz asador + colgante lineal comedor + apliques/LED muro Sur + corte del ventilador de techo (su control remoto va en el soporte de pared al lado, z 25,70).'
      },

      {
        id: 'qui_fan', room: 'quincho', cat: 'techo', code: 'VT', circ: 'C3a',
        x: 15.55, z: 23.66, y: 2.56, face: 'ceil', dx: 0, dz: 0,
        box: [0.10, 0.04, 0.10],
        title: 'Boca de Techo Ventilador DC 52" · Caja Octogonal con Gancho (Quincho)',
        spec: 'Circuito C3a · 1,5 mm² · Caja octogonal reforzada para ventilador con gancho (apta ≥ 15 kg) · Cielorraso +2,56 m',
        use: 'Ventilador de techo entre isla y mesa (x 15,55 · z 23,66) · fase cortada por el 4º módulo de la llave del Quincho · velocidad, giro y temporizador por control remoto.'
      },

      // === COCHERA DOBLE ===
      {
        id: 'coc_bench', room: 'cochera', cat: 'toma20', code: 'IP55', circ: 'C13',
        x: 14.38, z: 26.28, y: 1.05, face: 'south', dx: 0, dz: 0.32,
        title: 'Toma Doble 20A IP55 Uso General (Cochera Oeste)',
        spec: 'Circuito C13 · 2,5 mm² · Térmica C20A · Estanco IP55 · +1,05 m NPT',
        use: 'Hidrolavadora, aspiradora vehicular, compresor y herramientas eléctricas.'
      },
      {
        id: 'coc_sw_g', room: 'cochera', cat: 'llave', code: 'L2', circ: 'C3b',
        x: 13.59, z: 28.72, y: 1.15, face: 'east', dx: 0.28, dz: 0,
        title: 'Llave 2 Puntos IP55 Cochera + Bolardos Rampa',
        spec: 'Circuito C3b · 1,5 mm² · Estanco IP55 + sensor crepuscular/movimiento',
        use: 'Líneas LED cielorraso lapacho + cenefa frontal + apliques + placa dirección LED "283".'
      },

      // === DECK OESTE ===
      {
        id: 'dck_ip55', room: 'deck', cat: 'toma20', code: 'IP55', circ: 'C11',
        x: 12.22, z: 16.85, y: 0.45, face: 'west', dx: -0.28, dz: 0,
        title: 'Toma Doble Exterior IP55 Deck Oeste (junto a PV2)',
        spec: 'Circuito C11 · 2,5 mm² · Caja estanca IP55 negro mate · +0,45 m NPT',
        use: 'Notebook, parlante bluetooth o iluminación decorativa exterior en Deck.'
      },
    ];

    // ---- Lighting outlets: one per luminaire of the 3D model, read from the scene (no coordinate is retyped here) ----
    // Fixtures: the tagged objects of realView filed under "Iluminación · <zona>", plus the backlit / LED-line pieces filed
    // under other categories. LED strips: LED_STRIPS (08-zones-fixtures.js). Zone: the ZONES entry whose lens material the
    // fixture carries. Power: the fixture's own card when it gives a single W figure; the W of the zone total
    // (ZONES[zone].watts) that no card gives go to the zone's fixtures without a figure (ASSUMED), or are spread over all of
    // them. Circuit: by zone (LUZ_CIRC), contiguous groups of at most IUG_MAX outlets; the façade and the garden paths split
    // by side (plan x 13: the house's long axis; z 28,5: the street front). Switch: the room's, outdoors the one whose `use`
    // names the lights (SW_EXT). The floor lamp is plugged into an outlet (est_sofa): not a lighting outlet.
    const LUZ_TYPES = [   // [name pattern, type, plan code, mounting (a faceNames key or its text)]
      [/^Spot/, 'Spot embutido', 'SP', 'ceil'],
      [/^Aplique/, 'Aplique de pared', 'AP', 'en pared'],
      [/^Bolardo/, 'Bolardo exterior', 'BO', 'en piso exterior'],
      [/^Baliza/, 'Baliza de zócalo', 'BZ', 'en pared, sobre el zócalo'],
      [/^Colgante/, 'Colgante', 'CO', 'suspendido del cielorraso'],
      [/Espejo|Placa/, 'Halo LED integrado', 'HL', 'en pared'],
      [/Riel/, 'Riel con spots', 'RI', 'ceil'],
      [/Bajo Campana/, 'Perfil lineal LED', 'LL', 'bajo la campana'],
      [/./, 'Perfil lineal LED', 'LL', 'ceil'],
    ];
    const SW_EXT = [      // [zone, name pattern, switch whose `use` (or title) names those lights]
      ['deck', /^Aplique/, 'pas_sw_s'], ['rampa', /^Bolardo/, 'coc_sw_g'], ['fachada', /^Placa/, 'coc_sw_g'],
      ['fachada', /Fachada Sur|Acceso Principal/, 'est_sw'],
    ];
    const LUZ_CIRC = { dormitorio: 'C1a', vestidor: 'C1a', bano_ppal: 'C1a', pasillo: 'C1b', bano_serv: 'C1b', oficina1: 'C1c', oficina2: 'C1c',
      lavadero: 'C2a', cocina: 'C2a', comedor: 'C2b', estar: 'C2b', quincho: 'C3a', cochera: 'C3b', rampa: 'C18a', deck: 'C18d',
      jardin: L => (L.x < 13 ? 'C18d' : 'C18b'),
      fachada: L => (/Columna|Muro Piedra Cochera/.test(L.name) ? 'C18b' : L.z > 28.5 ? 'C18a' : L.x < 13 ? 'C18d' : 'C18c') };
    const zoneOfMat = new Map(Object.values(ZONES).flatMap(Z => [[Z.lensMat, Z], [Z.ledMat, Z]]));
    const lamps = [];
    world.updateMatrixWorld(true);
    realView.traverse(o => {
      const i = o.userData.info;
      if (!i || !(/^Iluminación ·/.test(i.cat) || /Líneas LED|Retroiluminad/.test(i.name))) return;
      let Z = null;
      o.traverse(m => { Z = Z || zoneOfMat.get(m.material); });
      if (!Z) return;
      const c = world.worldToLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
      const [, type, code, face] = LUZ_TYPES.find(([re]) => re.test(i.name));
      const w = [...new Set(i.notes.join(' ').match(/\d+ W\b/g))];
      lamps.push({ Z, type, code, face, name: i.name, x: c.x, y: (i.y0 + i.y1) / 2, z: c.z, box: [i.w, i.h, i.d],
        own: w.length === 1 ? parseInt(w[0], 10) : 0, watts: w.length === 1 ? `${w[0]} LED (ficha del modelo 3D)` : '', plug: /Lámpara de Pie/.test(i.name) });
    });
    for (const s of LED_STRIPS) {
      const Z = ZONES[s.zoneKey];
      lamps.push({ Z, type: 'Tira LED', code: 'TL', face: 'tira embutida', name: `Tira LED ${num(s.len)} m (${Z.name})`,
        x: s.x, y: s.y, z: s.z, box: [s.len, 0.018, 0.018], own: s.watts, watts: `${s.watts} W LED (largo × W/m del modelo 3D)` });
    }
    // per zone: [W given by the fixtures' own cards, fixtures without a figure, fixtures]; the floor lamp's W are in the
    // zone's total but it is not a fixture of the plan: counted as given, so they are not spread over the circuit's fixtures
    const zoneW = {};
    for (const L of lamps) { const z = zoneW[L.Z.key] = zoneW[L.Z.key] || [0, 0, 0]; z[0] += L.own; if (!L.plug) { z[1] += !L.own; z[2]++; } }
    for (const L of lamps) {
      const [known, unk, n] = zoneW[L.Z.key], rest = Math.max(0, L.Z.watts - known);
      L.w = L.own ? L.own + (unk ? 0 : rest / n) : rest / unk;
    }
    const LUZ_POINTS = lamps.filter(L => !L.plug).map((L, n) => {
      const own = ELEC_POINTS.filter(p => p.cat === 'llave' && p.room === L.Z.key);
      const sw = own.length ? own : SW_EXT.filter(([z, re]) => z === L.Z.key && re.test(L.name)).map(([, , id]) => ELEC_POINTS.find(p => p.id === id));
      const k = LUZ_CIRC[L.Z.key], c = CIRCUITS.find(q => q.id === (typeof k === 'function' ? k(L) : k));
      return {
        id: `luz_${n}`, room: PLAN_ROOM_NAMES[L.Z.key] ? L.Z.key : 'exterior', cat: 'luz', code: c ? c.id : L.code, circ: c ? c.id : 'a definir', w: L.w,
        x: L.x, z: L.z, y: L.y, face: L.face, box: L.box, size: 0.30, bare: true,
        title: L.name,
        spec: `${c ? `Circuito ${c.id} ${c.name} · ${c.spec}` : 'Circuito a definir por el instalador'} · ${L.type} · ${L.watts || (L.w ? `${Math.round(L.w)} W LED supuestos (lo que falta para el total de la zona en el modelo 3D)` : 'potencia propia no informada en el modelo 3D')}`,
        use: `${sw.length ? `Llave${sw.length > 1 ? 's' : ''} de luz en este plano: ${sw.map(p => `[${p.code}] ${p.title} (${p.use.replace(/\.$/, '')})`).join(' / ')}` : 'Ninguna llave de este plano la nombra: comando a definir por el instalador'}`
          + ` · ${L.Z.name}: ${L.Z.watts} W LED instalados en total según el modelo 3D (${zoneW[L.Z.key][2]} bocas de iluminación en este plano)`
          + ' · la boca, la fuente o driver y la cañería los define el instalador.'
      };
    });
    ELEC_POINTS.push(...LUZ_POINTS);
    // Outlets per circuit: switches and boards are not outlets (AEA 90364-7-770, 770.6.6 note 1). Lighting circuits: their
    // luminaires plus the mirror boxes and the fan box they feed; demand 150 VA × 0,66 per outlet, or the LED W if higher.
    const NOT_BOCA = new Set(['llave', 'tablero']);
    const bocasOf = (id, pts = ELEC_POINTS) => pts.filter(p => p.circ === id && !NOT_BOCA.has(p.cat)).length;
    const luzIn = circ => LUZ_POINTS.filter(p => p.circ === circ).length;
    for (const c of LUZ_CIRCS) {
      c.bocas = bocasOf(c.id);
      c.w = Math.round(LUZ_POINTS.reduce((s, p) => s + (p.circ === c.id ? p.w : 0), 0));
      c.va = Math.max(Math.round(0.66 * 150 * c.bocas), c.w);
    }
    const luzMax = Math.max(...LUZ_CIRCS.map(c => c.bocas)), luzW = LUZ_CIRCS.reduce((s, c) => s + c.w, 0);
    const luzBoxes = LUZ_CIRCS.reduce((s, c) => s + c.bocas, 0) - LUZ_POINTS.length + luzIn('a definir');

    $('elecCircBadge').textContent = `${CIRCUITS.length} circ.`;
    $('elecTpMods').textContent = TP_MODS;
    const amps = a => a.map(v => Math.round(v)).join(' · ');
    // Recomputes demand and its texts (panel note, cards of the TP and the pilar) for the security plan's current loads
    function update(entries = []) {
      calc();
      for (const e of entries) if (e.pt.id === 'tp_main' || e.pt.id === 'pilar') e.group.userData.info.notes[1] = `Circuito y Especificación: ${e.pt.spec}`;
      $('elecDemand').textContent = `Demanda de cálculo por fase L1 · L2 · L3 (estimación con el criterio de AEA 90364-7-771: usos generales × 0,7 + cargas fijas a potencia nominal; supuesto: 550 VA para la bomba): ${amps(dFree)} A. `
        + `De eso, la caldera de ${EQ.boiler.kw} kW sola pone ${Math.round(EQ.boiler.kw * 1000 / 3 / 220)} A en cada fase y el termotanque ${Math.round(EQ.dhw.watts / 220)} A en L1. `
        + `Con relé de prioridad (propuesta: la caldera espera mientras el anafe consume): ${amps(dShed)} A. `
        + (Math.max(...dShed) > IGA ? `Supera el IGA 4P ${IGA}A supuesto (sin definir): da hasta ${a1(Math.max(...dFree) / IGA)} veces ese valor (${a1(Math.max(...dShed) / IGA)} con el relé). Con estos equipos el IGA de ${IGA} A y la acometida de 4×10 mm² no alcanzan: lo tienen que resolver el instalador electricista y la distribuidora (potencia a contratar, IGA, acometida, o un gestor de cargas que no deje sumar caldera, anafe y splits).` : `Entra en el IGA 4P ${IGA}A supuesto (sin definir).`)
        + ` Diferenciales: ${rcdTxt}; su calibre lo define el instalador.`
        + ` Iluminación: ${LUZ_POINTS.length} bocas, una por luminaria o tira LED del modelo 3D, más ${luzBoxes} cajas que alimentan espejos LED y el ventilador, repartidas por zona en ${LUZ_CIRCS.length} circuitos de hasta ${luzMax} bocas; la norma admite ${IUG_MAX} por circuito de iluminación de uso general (AEA 90364-7-771, 771.7.6; lo mismo dice 770.6.6 a) I en la edición 2017).`
        + ` Las exteriores van en circuitos propios (C18), como recomienda la norma para lugares a la intemperie (770.6.6 a)); la sección y el cable de los tramos enterrados los define el instalador.`
        + ` Cada circuito de iluminación se calcula con 150 VA por boca × 0,66 (AEA 771.9.1): las luminarias del modelo suman ${luzW} W LED, menos que ese mínimo, así que no cambian la demanda.`
        + ` C16 suma completos, además de las tomas de las oficinas, los equipos que quedan siempre prendidos en la toma con UPS del rack: ${Math.round(C16.fix)} W = ${RACK_W} W supuestos de ONT, router, switch y grabador`
        + (seg.net ? ` + ${Math.round(seg.net)} W de PoE de los puntos de acceso y el videoportero (plano de Red)` : '')
        + (seg.known ? `${seg.poe ? ` + ${Math.round(seg.poe)} W de PoE de ${seg.cams === 1 ? 'la cámara' : `las ${seg.cams} cámaras`} (plano de Seguridad)` : ' (el plano de Seguridad quedó sin cámaras)'}. ${seg.alarm ? `La central de alarma, en ${seg.room === PLAN_ROOM_NAMES.lavadero || !seg.room ? 'el lavadero' : seg.room}, suma ${Math.round(seg.alarm)} W a C10.` : 'Sin central de alarma, C10 no suma nada por ella.'}` : '; las cámaras y la alarma no se suman porque el plano de Seguridad no informa su consumo.');
    }
    update();
    const plan = pointPlan({
      btn, hud, id: 'elec', cnt: 'ec', flag: 'isElec', plan: 'Plano Eléctrico', unit: 'puntos', points: ELEC_POINTS,
      cats: ['tablero', 'toma10', 'toma20', 'ac', 'llave', 'luz', 'techo'],
      onOpen() { update(plan.entries); },
      onRefresh(_, room) {
        const pts = ELEC_POINTS.filter(p => !room || p.room === room), tbody = $('elecCircBody');
        const row = (a, b, n) => tbody.insertAdjacentHTML('beforeend', `<tr><td>${a}</td><td>${b}</td><td>${n || '—'}</td></tr>`);
        tbody.innerHTML = '';
        for (const c of CIRCUITS) {
          const n = bocasOf(c.id, pts);
          if (room && n === 0) continue;
          row(`<strong>${c.id}</strong> ${c.name}${c.luz ? ` · ${c.w} W LED` : c.fix ? ` · ${Math.round(c.fix)} W siempre prendidos` : ''}`, `${c.ph} · ${c.spec}`, n);
        }
        row('Llaves y tableros (no son bocas)', '', pts.filter(p => NOT_BOCA.has(p.cat)).length);
      }
    });
    // The splits can hang somewhere else or have another size (32-hvac.js): their feeds C12a-d and the demand follow them. A
    // split as in the project keeps the texts typed above.
    const SPLIT_OF = { C12a: 'estar', C12b: 'dormitorio', C12c: 'oficina1', C12d: 'oficina2' };
    const feeds = ELEC_POINTS.filter(p => p.cat === 'ac'), feedNames = Object.fromEntries(CIRCUITS.map(c => [c.id, c.name])), feedVa = Object.fromEntries(CIRCUITS.map(c => [c.id, c.va]));
    const inFg = (t, u) => t.replace(/\d{4} fg/, `${u.fg} fg`);
    let splitsAt = '[]';
    function moveSplits() {
      const changed = hvacSim.units().filter(u => u.moved || u.resized), key = JSON.stringify(changed), of = circ => changed.find(u => u.id === SPLIT_OF[circ]);
      if (key === splitsAt) return;
      splitsAt = key;
      for (const c of CIRCUITS) if (SPLIT_OF[c.id]) {
        const u = of(c.id);
        c.va = u ? splitVa(u.fg) : feedVa[c.id];
        c.name = !u ? feedNames[c.id] : u.moved ? `Split ${u.fg} fg en ${u.label}` : inFg(feedNames[c.id], u);
      }
      plan.setPoints(ELEC_POINTS.map(p => {
        if (p.cat !== 'ac') return p;
        const f = feeds.find(q => q.id === p.id), u = of(p.circ);
        if (!u) return f;
        const sized = u.resized ? ` · tamaño elegido en «Aires AC»: ≈ ${a1(splitVa(u.fg) / 220)} A a plena carga, el cable y la térmica los confirma el instalador` : '';
        if (!u.moved) return { ...f, title: inFg(f.title, u), spec: f.spec + sized, use: inFg(f.use, u) };
        const [nx, nz] = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[u.face], room = PLAN_ROOM_NAMES[u.room];
        return { ...f, room: u.room, x: u.x + nx * 0.03, z: u.z + nz * 0.03, face: u.face, dx: nx * 0.30, dz: nz * 0.30,
          title: `Circuito Split Inverter ${u.fg} fg (${room})`,
          spec: `${f.spec.split(' · ').slice(0, 3).join(' · ')} · lugar elegido con «Editar ubicaciones»${sized}`,
          use: `Alimentación del split de ${u.fg} fg (+${num(u.y0)}..${num(u.y0 + u.h)} m · condensadora en azotea). Al cambiar de lugar cambia el largo del cable: la caída de tensión la verifica el instalador.` };
      }));
      update(plan.entries);
    }
    document.addEventListener('casa:layout', moveSplits);     // after 32-hvac.js's own listener
    moveSplits();
    // The security plan announces changes of its cameras (33h-seguridad.js)
    addEventListener('casa:seg-change', () => { update(plan.entries); if (plan.isActive()) plan.refresh(); });
    plan.summary = () => {
      calc();
      const [a1, a2, a3] = dFree, [s1, s2, s3] = dShed;
      return { elecBocas: ELEC_POINTS.length, elecLuces: LUZ_POINTS.length, elecLucesW: totalHouseInstalledW, elecCircuits: CIRCUITS.length, elecTpModules: TP_MODS, elecIgaA: IGA,
        elecDemandL1A: a1, elecDemandL2A: a2, elecDemandL3A: a3, elecDemandShedL1A: s1, elecDemandShedL2A: s2, elecDemandShedL3A: s3,
        elecLuzCircuits: LUZ_CIRCS.length, elecLuzBocasMax: luzMax, elecLuzSinCircuito: luzIn('a definir'), elecRackW: Math.round(C16.fix * 10) / 10 };
    };
    // Values for the "Recomendaciones" panel (33g-recs.js); `pending`: the plan's own points whose title says they are not settled
    plan.facts = () => (calc(), { iga: IGA, dFree, dShed, rcdAmps, rcdRating: IGA, boilerA: BOILER_A, boilerKw: EQ.boiler.kw,
      luz: { max: IUG_MAX, unassigned: luzIn('a definir'), circuits: LUZ_CIRCS.map(c => ({ id: c.id, name: c.name, ph: c.ph, bocas: c.bocas, w: c.w, va: c.va })) },
      tp: { modules: TP_MODS, used: TP_USED, prev: TP_PREV, circuits: CIRCUITS.length }, rackW: C16.fix,
      pending: ELEC_POINTS.filter(p => PENDING_RE.test(p.title)).map(p => ({ id: p.id, title: p.title, text: p.use.split(' · ')[0] })) });
    return plan;
  })();
