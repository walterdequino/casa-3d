  // ---- "Paredes": one wall seen from the front, with everything that goes in it, whatever its trade ----
  // The plans show one trade at a time from above; whoever sets a box or closes a wall works on one wall, from inside the
  // room, and needs the distance from the corner and the height. Nothing is typed here: the wall comes from ROOM_BOUNDS, the
  // built walls and D.openings, the points from the plans of the other panels (elecPlan, redPlan, segPlan) and the
  // pipes from aguaPlan.pipes(). They are read again every time a wall is shown (things can be moved, 01b-layout.js); nothing
  // is kept. What sits on the other face of the same wall is drawn too, hollow or pale.
  // A wall is { room, side, W, behind(x, z) metres into the wall, u(x, z) metres from the left corner }.
  // checks() goes over every wall of the house and gives what gets in the way of a box: "Recomendaciones" lists it (33g-recs.js).
  const wallSheet = (() => {
    const cat = (key, name, icon, color) => ({ key, name, icon, color });
    const TRADES = [cat('elec', 'Eléctrico', '⚡', '#2563eb'), cat('agua', 'Agua', '💧', '#0e7490'), cat('red', 'Red', '📶', '#9333ea'), cat('seg', 'Seguridad', '🛡️', '#be123c')];
    const SIDES = {                                // seen from inside: `left` is the plan direction that grows to the right
      north: { name: 'Norte', face: 'south', turn: ['west', 'east'] }, east: { name: 'Este', face: 'west', turn: ['north', 'south'] },
      south: { name: 'Sur', face: 'north', turn: ['east', 'west'] }, west: { name: 'Oeste', face: 'east', turn: ['south', 'north'] },
    };
    const OPPOSITE = { north: 'south', south: 'north', east: 'west', west: 'east' };
    const PIPE = { fria: ['Agua fría', '#1d6fe0'], cal: ['Agua caliente', '#e4572e'], clo: ['Desagüe', '#8b5e34'], ven: ['Ventilación', '#6b7280'] };
    const NEAR_PIPE = 0.10;                        // m from a box to a water pipe on its own face: criterion of this viewer, not a norm
    const FRAME = 0.30;                            // m from a corridor's switch to the opening: AEA's 0,15 from box to frame, plus both
    const THICK = 0.26, HB = 2.60;
    const OWN_WATER = /termotanque|caldera|lavavajillas|lavarropas|bomba/i;   // their outlet goes by their own taps on purpose
    const cm = v => num(Math.abs(v) < 0.005 ? 0 : v);
    const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt !== undefined) e.textContent = txt; return e; };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    function wallOf(roomKey, side) {
      const r = ROOM_BOUNDS.find(b => b.key === roomKey), ax = side === 'north' || side === 'south';
      return {
        room: r, side, W: ax ? r.x1 - r.x0 : r.z1 - r.z0, H: Math.min(r.h || HB, HB),
        u: { north: (x, z) => x - r.x0, south: (x, z) => r.x1 - x, east: (x, z) => z - r.z0, west: (x, z) => r.z1 - z }[side],
        behind: { north: (x, z) => r.z0 - z, south: (x, z) => z - r.z1, east: (x, z) => x - r.x1, west: (x, z) => r.x0 - x }[side],
      };
    }
    // The two ends of a plan box along the wall, cut to it; null when the box is not in the wall's thickness
    function span(w, x0, z0, x1, z1) {
      const b = [w.behind(x0, z0), w.behind(x1, z1)], u = [w.u(x0, z0), w.u(x1, z1)];
      if (Math.max(...b) < 0.03 || Math.min(...b) > 0.10) return null;
      const a = Math.max(0, Math.min(...u)), c = Math.min(w.W, Math.max(...u));
      return c - a > 0.02 ? [a, c] : null;
    }
    const NORMAL = { south: [0, 1], north: [0, -1], east: [1, 0], west: [-1, 0] };
    // A switch on the hinge side of a door that opens over it: you come in and the leaf covers it
    function behindDoor(p) {
      const n = NORMAL[p.face], room = roomAtPlan(p.x + n[0] * 0.2, p.z + n[1] * 0.2);
      return houseDoors.find(dr => {
        if (dr.kind !== 'hinged' || dr.sides[dr.cfg.side > 0 ? 1 : 0] !== room) return false;
        const g = doorGeom(dr), dx = p.x - g.px, dz = p.z - g.pz, along = dx * g.ux + dz * g.uz;
        return g.nx * n[0] + g.nz * n[1] > 0.9 && Math.abs(dx * g.nx + dz * g.nz) < 0.12 && along < 0 && -along < g.arms[0][1] * 0.6;
      });
    }
    // What stands between a box and the room, 1 cm to 1 m in front of it: only the pieces whose boxes (29b-doors.js) cross
    // that line are ray-tested. '' when it is free or when what covers it is what the box feeds.
    const ray = new THREE.Raycaster();
    ray.layers.enableAll();                        // the fixed meshes wait on a layer of their own once batched (34)
    function covered(p) {
      const n = NORMAL[p.face], o = world.position, x1 = p.x + n[0], z1 = p.z + n[1], y = p.y;
      const near = new Set(obstacles().filter(b => b[0] < Math.max(p.x, x1) + 0.01 && b[2] > Math.min(p.x, x1) - 0.01 && b[1] < Math.max(p.z, z1) + 0.01 && b[3] > Math.min(p.z, z1) - 0.01).map(b => b[4]));
      ray.near = 0; ray.far = 0.99; ray.camera = camera;
      ray.set(new THREE.Vector3(x1 + o.x, y + o.y, z1 + o.z), new THREE.Vector3(-n[0], 0, -n[1]));
      for (const q of near) {
        const { cat, name } = q.userData.info;
        if (!/^(Mobiliario|Electrodom|Equipamiento|Iluminaci)|Espejo/.test(`${cat} ${name}`) || !ray.intersectObject(q, true).length) continue;
        if (p.cat === 'llave' || /Espejo/.test(name) && !/espejo/i.test(p.title)) return name.split(' (')[0];   // the furniture in front of an outlet is what plugs into it
      }
      return '';
    }
    // A corridor (over 3 m long, under 1,5 m wide): metres from its switch to the nearest door or door-window, when it is far
    function farFromDoor(p) {
      const n = NORMAL[p.face], r = roomAtPlan(p.x + n[0] * 0.2, p.z + n[1] * 0.2);
      if (!r || r.sec !== 'Interior' || Math.max(r.x1 - r.x0, r.z1 - r.z0) < 3 || Math.min(r.x1 - r.x0, r.z1 - r.z0) > 1.5) return 0;
      const d = Math.min(...D.openings.filter(o => o[7] && o[4] < 0.01).map(([x, z, w, l]) => Math.hypot(Math.max(x - p.x, 0, p.x - x - w), Math.max(z - p.z, 0, p.z - z - l))));
      return d > FRAME ? d : 0;
    }

    // Everything in one wall: { solids, openings, items, pipes }
    function read(w) {
      const o = world.position, inside = (u, y) => u > -0.01 && u < w.W + 0.01 && y > -0.05 && y < w.H + 0.01;
      const solids = placeTool.walls().flatMap(([x0, y0, z0, x1, y1, z1]) => { const s = span(w, x0, z0, x1, z1); return s ? [[...s, Math.max(0, y0), Math.min(w.H, y1), Math.max(w.behind(x0, z0), w.behind(x1, z1))]] : []; });
      const depth = u => { const q = solids.find(([a, b]) => u >= a - 0.01 && u <= b + 0.01); return q ? Math.min(q[4], THICK) : 0.15; };   // the wall's thickness there
      const openings = D.openings.flatMap(([x, z, dx, dz, sill, head, glazed, type]) => {
        const s = type ? span(w, x, z, x + dx, z + dz) : null;
        return s ? [{ a: s[0], b: s[1], w: Math.max(dx, dz), sill, head: Math.min(head, w.H), glazed, type, word: !glazed ? 'puerta' : sill > 0.01 ? 'ventana' : 'ventanal' }] : [];
      });
      const pipes = [];
      for (const r of aguaPlan.pipes()) {
        if (!PIPE[r.L]) continue;
        for (let i = 1; i < r.p.length; i++) {
          const [p, q] = [r.p[i - 1], r.p[i]], b = [w.behind(p[0], p[1]), w.behind(q[0], q[1])];
          if (Math.min(...b) < -0.04 || Math.max(...b) > THICK) continue;
          let [u0, y0, u1, y1] = [w.u(p[0], p[1]), p[2], w.u(q[0], q[1]), q[2]];
          if (Math.max(u0, u1) < 0 || Math.min(u0, u1) > w.W || Math.min(y0, y1) > w.H || Math.max(y0, y1) < 0) continue;
          const lim = v => Math.max(0, Math.min(w.W, v)), top = v => Math.max(0, Math.min(w.H, v));
          u0 = lim(u0); u1 = lim(u1); y0 = top(y0); y1 = top(y1);
          if (Math.hypot(u1 - u0, y1 - y0) > 0.03) pipes.push({ L: r.L, d: r.d, u0, y0, u1, y1, back: (b[0] + b[1]) / 2 > depth((u0 + u1) / 2) / 2 });
        }
      }
      const items = [], seg = segPlan.facts();
      // Out: the luminaires (`bare` in the electrical plan), the ceiling, and the cameras the choice in Seguridad leaves out
      const out = (trade, p) => (p.bare && trade === 'elec') || p.face === 'ceil' || p.face === 'island' || (p.cat === 'cam' && !(seg.inIds.includes(p.id) ? seg.int : seg.ext));
      for (const [trade, plan] of [['elec', elecPlan], ['red', redPlan], ['seg', segPlan]]) {
        for (const p of plan.points) {
          if (out(trade, p)) continue;
          const b = w.behind(p.x, p.z), u = w.u(p.x, p.z), mine = p.face === SIDES[w.side].face, other = p.face === SIDES[OPPOSITE[w.side]].face;
          if (!inside(u, p.y) || !(mine ? Math.abs(b) < 0.10 : other && b > 0.05 && b < THICK)) continue;
          const it = { key: `${trade}:${p.id}`, trade, u, y: p.y, code: p.code, title: p.title, other: !mine, circ: p.circ, kind: '', warn: '', note: '' };
          // Pipes on the box's own face are in its way; on the other face they share the cavity: said, not counted
          for (const s of pipes) {
            const water = s.L === 'fria' || s.L === 'cal', gap = dist(s, u, p.y), lim = water ? NEAR_PIPE : s.d / 2000 + 0.05;
            if (gap >= lim || OWN_WATER.test(p.title)) continue;
            if (s.back !== it.other) it.note = it.note || `Por la otra cara de la pared pasa un caño de ${PIPE[s.L][0].toLowerCase()}, a ${Math.round(gap * 100)} cm visto de frente: no choca, ojo al perforar`;
            else if (!it.warn || gap < it.gap) Object.assign(it, { kind: 'pipe', gap, warn: `Queda a ${Math.round(gap * 100)} cm de un caño de ${PIPE[s.L][0].toLowerCase()}, en la misma cara de la pared` });
          }
          if (mine && /^(llave|toma)/.test(p.cat)) {
            const dr = p.cat === 'llave' && behindDoor(p), f = dr ? '' : covered(p), far = p.cat === 'llave' && farFromDoor(p);
            if (dr) Object.assign(it, { kind: 'door', warn: `Queda atrás de la puerta ${dr.type} cuando está abierta` });
            else if (f) Object.assign(it, { kind: 'covered', warn: `Queda tapada por «${f}»` });
            else if (far) Object.assign(it, { kind: 'far', warn: `Queda a ${cm(far)} m de la puerta más cercana del pasillo` });
          }
          items.push(it);
        }
      }
      items.sort((a, b) => a.u - b.u || b.y - a.y).forEach((it, i) => { it.n = i + 1; });
      return { solids, openings, items, pipes };
    }
    function dist(s, u, y) {
      const dx = s.u1 - s.u0, dy = s.y1 - s.y0, t = Math.max(0, Math.min(1, ((u - s.u0) * dx + (y - s.y0) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(u - s.u0 - t * dx, y - s.y0 - t * dy);
    }
    const mark = (w, d) => { const o = [...d.openings].sort((a, b) => (b.b - b.a) - (a.b - a.a))[0]; return o ? `${o.word} ${o.type}` : 'sin aberturas'; };

    // ---- The drawing: 1 unit = 1 cm of wall ----
    const ML = 34, MT = 26, MB = 64;
    function draw(w, d, on) {
      const X = u => ML + u * 100, Y = y => MT + (w.H - y) * 100, W = w.W * 100, H = w.H * 100, s = [], put = t => s.push(t);
      const txt = (x, y, t, a = '') => put(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${a}>${esc(t)}</text>`);
      put(`<rect class="wp-void" x="${ML}" y="${MT}" width="${W}" height="${H}"/>`);
      for (const [a, b, y0, y1] of d.solids) put(`<rect class="wp-solid" x="${X(a)}" y="${Y(y1)}" width="${(b - a) * 100}" height="${(y1 - y0) * 100}"/>`);
      put('<g class="wp-photo"></g>');
      for (const o of d.openings) {
        put(`<rect class="wp-open" x="${X(o.a)}" y="${Y(o.head)}" width="${(o.b - o.a) * 100}" height="${(o.head - o.sill) * 100}"/>`);
        const cx = X((o.a + o.b) / 2), cy = Y((o.sill + o.head) / 2);
        txt(cx, cy - 7, `${o.word} ${o.type}`, 'class="wp-b" text-anchor="middle"');
        txt(cx, cy + 6, `${cm(o.w)} × ${cm(o.head - o.sill)}`, 'text-anchor="middle"');
        txt(cx, cy + 18, o.sill > 0.01 ? `antepecho +${cm(o.sill)}` : `a ${cm(o.a)} del rincón`, 'text-anchor="middle"');
      }
      put(`<rect class="wp-edge" x="${ML}" y="${MT}" width="${W}" height="${H}"/><line class="wp-floor" x1="${ML - 14}" x2="${ML + W + 14}" y1="${Y(0)}" y2="${Y(0)}"/>`);
      if (on.has('agua')) for (const p of d.pipes) put(`<line class="wp-pipe${p.back ? ' wp-back' : ''}" x1="${X(p.u0)}" y1="${Y(p.y0)}" x2="${X(p.u1)}" y2="${Y(p.y1)}" stroke="${PIPE[p.L][1]}" stroke-width="${Math.max(2.6, p.d / 10)}"/>`);
      const items = d.items.filter(i => on.has(i.trade)).sort((a, b) => a.other - b.other || a.y - b.y);   // this side's first, from the floor up: they keep their exact place
      const placed = [], dims = [];
      for (const it of items) {
        const x = X(it.u), y = Y(it.y), col = TRADES.find(t => t.key === it.trade).color;
        let bx = x, by = y;
        while (placed.some(([px, py]) => Math.hypot(px - bx, py - by) < 17)) by -= 17;
        placed.push([bx, by]);
        // ponytail: conduits are not modelled; the usual straight run from the box up to the ceiling is drawn and labelled as assumed
        if (it.trade === 'elec') put(`<line class="wp-wire" x1="${x}" x2="${x}" y1="${MT}" y2="${y}"/>`);
        if (by !== y) put(`<line stroke="${col}" x1="${x}" y1="${y}" x2="${bx}" y2="${by}"/><circle cx="${x}" cy="${y}" r="2.6" fill="${col}"/>`);
        if (it.key === hot) put(`<circle class="wp-hot" cx="${bx}" cy="${by}" r="15"/>`);
        put(`<circle class="wp-pt${it.warn ? ' wp-warn' : ''}" cx="${bx}" cy="${by}" r="8" fill="${it.other ? '#fff' : col}" stroke="${it.warn ? '#dc2626' : col}"/>`);
        txt(bx, by + 3.4, it.n, `class="wp-n" text-anchor="middle" style="fill:${it.other ? col : '#fff'}"`);
        const tight = items.some(q => X(q.u) - x > 8 && X(q.u) - x < 48 && Math.abs(Y(q.y) - by) < 12) || d.openings.some(q => X(q.a) - x > -4 && X(q.a) - x < 44 && it.y < q.head && it.y > q.sill) || x > ML + W - 40;
        const boxed = tight && (x < ML + 40 || d.openings.some(q => x - X(q.b) > -4 && x - X(q.b) < 44 && it.y < q.head && it.y > q.sill));   // no room on either side: under it
        if (!it.other) { txt(boxed ? bx : bx + (tight ? -11 : 11), boxed ? by + 19 : by + 3.4, `+${cm(it.y)}`, `class="wp-h"${boxed ? ' text-anchor="middle"' : tight ? ' text-anchor="end"' : ''}`); if (!dims.some(q => Math.abs(q.u - it.u) < 0.006)) dims.push({ u: it.u }); }
      }
      // running dimensions from the left corner, pushed apart so they can be read
      dims.sort((a, b) => a.u - b.u);
      let last = -Infinity;
      for (const q of dims) { q.x = Math.max(X(q.u), last + 11); last = q.x; }
      for (let i = dims.length - 1, lim = ML + W + 20; i >= 0; i--) { dims[i].x = Math.min(dims[i].x, lim); lim = dims[i].x - 11; }
      for (const q of dims) {
        put(`<polyline class="wp-dim" points="${X(q.u)},${Y(0)} ${X(q.u)},${Y(0) + 7} ${q.x},${Y(0) + 16}"/>`);
        put(`<text class="wp-b" transform="translate(${q.x + 3.4} ${Y(0) + 40}) rotate(-90)">${cm(q.u)}</text>`);
      }
      txt(ML - 6, Y(0) + 56, '0 = rincón izquierdo', 'class="wp-s"');
      txt(ML + W + 6, Y(0) + 56, `largo ${cm(w.W)} m`, 'class="wp-s" text-anchor="end"');
      txt(ML - 4, Y(0) - 4, '0', 'class="wp-s" text-anchor="end"'); txt(ML - 4, MT + 6, cm(w.H), 'class="wp-s" text-anchor="end"');
      put('<g class="wp-tap"></g>');
      const vb = [W + ML + 34, H + MT + MB];
      return `<svg viewBox="0 0 ${vb[0].toFixed(0)} ${vb[1].toFixed(0)}" style="min-width:${Math.round(vb[0] * 0.86)}px" role="img" aria-label="Pared ${SIDES[w.side].name} de ${esc(w.room.name)}, vista de frente: ${items.length} puntos y ${on.has('agua') ? d.pipes.length : 0} caños, detallados en la tabla">${s.join('')}</svg>`;
    }
    function table(w, d, on) {
      const t = el('table', 'eh-table wp-table'), body = el('tbody');
      t.innerHTML = '<thead><tr><th scope="col">Nº</th><th scope="col">Qué va</th><th scope="col">Del rincón izq.</th><th scope="col">Del piso</th></tr></thead>';
      const row = (n, color, what, sub, a, b, warn, note, other) => {
        const tr = el('tr'), c0 = el('td'), dot = el('span', 'wp-dot', n), c1 = el('td');
        Object.assign(dot.style, other ? { boxShadow: `inset 0 0 0 2px ${color}`, color } : { background: color });
        c0.append(dot);
        c1.append(el('b', '', what));
        if (sub) c1.append(el('small', '', sub));
        if (warn) c1.append(el('small', 'wp-alert', `⚠️ ${warn}`));
        if (note) c1.append(el('small', '', note));
        tr.append(c0, c1, el('td', 'wp-num', a), el('td', 'wp-num', b));
        body.append(tr);
      };
      for (const i of d.items.filter(q => on.has(q.trade))) row(i.n, TRADES.find(t => t.key === i.trade).color, i.title.split(' (')[0], [i.other ? 'del otro lado de la pared' : '', i.circ === 'NET' ? '' : i.circ].filter(Boolean).join(' · '), cm(i.u), `+${cm(i.y)}`, i.warn, i.note, i.other);
      if (on.has('agua')) for (const p of d.pipes) {
        const flat = Math.abs(p.y0 - p.y1) < 0.02, up = Math.abs(p.u0 - p.u1) < 0.02;
        row('', PIPE[p.L][1], `${PIPE[p.L][0]} Ø ${p.d}`, `${flat ? 'caño horizontal' : up ? 'caño vertical' : 'caño'}${p.back ? ' · por la otra cara' : ''}`, up ? cm(p.u0) : `${cm(Math.min(p.u0, p.u1))} a ${cm(Math.max(p.u0, p.u1))}`, flat ? `+${cm(p.y0)}` : `${cm(Math.min(p.y0, p.y1))} a ${cm(Math.max(p.y0, p.y1))}`, '', '', p.back);
      }
      if (!body.children.length) { const tr = el('tr'), td = el('td', '', 'En esta pared no va nada de lo que está prendido.'); td.colSpan = 4; tr.append(td); body.append(tr); }
      t.append(body);
      return t;
    }

    // ---- The window ----
    const btn = $('btnPared'), dlg = $('paredDlg'), paper = $('paredPrint');
    for (const r of ROOM_BOUNDS) if (r.sec === 'Interior' || r.key === 'quincho') $('wpRoom').add(new Option(r.name, r.key));
    const on = new Set(TRADES.map(t => t.key));
    for (const t of TRADES) {
      const b = el('button', 'on', `${t.icon} ${t.name}`);
      b.type = 'button'; b.setAttribute('aria-pressed', true);
      b.addEventListener('click', () => { on[on.has(t.key) ? 'delete' : 'add'](t.key); b.classList.toggle('on', on.has(t.key)); b.setAttribute('aria-pressed', on.has(t.key)); show(); });
      $('wpChips').append(b);
    }
    let roomKey = ROOM_BOUNDS[0].key, side = 'north', cur = null, hot = '', cross = null;   // hot: the item a recommendation points at; cross: the measured point
    const HINT = 'Tocá cualquier punto de la pared para saber a cuánto está y qué hay cerca.';
    function show() {
      const w = wallOf(roomKey, side), d = read(w);
      cur = { w, d };
      $('wpRoom').value = roomKey;
      $('wpSides').replaceChildren(...Object.keys(SIDES).map(k => {
        const b = el('button', k === side ? 'on' : '', SIDES[k].name);
        b.type = 'button'; b.setAttribute('aria-pressed', k === side);
        b.append(el('small', '', mark(null, k === side ? d : read(wallOf(roomKey, k)))));
        b.addEventListener('click', () => { side = k; hot = ''; show(); $('wpSides').querySelector('.on').focus(); });
        return b;
      }));
      $('wpStage').innerHTML = draw(w, d, on);
      $('wpTable').replaceChildren(table(w, d, on));
      const it = d.items.find(q => q.key === hot && q.warn);
      cross = null;
      $('wpSay').textContent = it ? `${it.n} · ${it.title.split(' (')[0]}: ${it.warn[0].toLowerCase()}${it.warn.slice(1)}.` : HINT;
      dlg.dispatchEvent(new CustomEvent('casa:pared', { detail: { w, d, id: `${roomKey}|${side}`, X: ML, Y: MT } }));
    }
    // The wall the walker is looking at
    // On foot: the wall at the centre of the picture. The line of sight goes on through rooms with no wall between them (from the
    // dining room, the kitchen's wall) and stops at the first gap, which is a wall's thickness.
    function here() {
      const o = world.position, v = camera.getWorldDirection(new THREE.Vector3()), l = Math.hypot(v.x, v.z) || 1, dx = v.x / l, dz = v.z / l;
      let x = camera.position.x - o.x, z = camera.position.z - o.z, r = null;
      for (let q; (q = roomAtPlan(x, z)) && [...$('wpRoom').options].some(e => e.value === q.key); x += dx * 0.05, z += dz * 0.05) r = q;
      if (r) roomKey = r.key; else r = ROOM_BOUNDS.find(q => q.key === roomKey);
      const tx = (dx > 0 ? r.x1 - x : x - r.x0) / Math.abs(dx || 1e-9), tz = (dz > 0 ? r.z1 - z : z - r.z0) / Math.abs(dz || 1e-9);
      side = tx < tz ? (dx > 0 ? 'east' : 'west') : dz > 0 ? 'south' : 'north';
    }
    // open() on the wall you are looking at (from the air: the last one seen, or the fullest); open(room, side, key) on that one, with the item of that key marked
    function open(rk, sd, key = '') {
      if (rk) { roomKey = rk; side = sd || 'north'; } else if (navMode === 'fp') here(); else if (!cur) { const f = front(); roomKey = f.rk; side = f.k; }
      hot = key;
      if (!dlg.open) dlg.showModal();
      show();
      dlg.scrollTop = 0;
      const ring = $('wpStage').querySelector('.wp-hot');
      if (ring) $('wpStage').scrollLeft = ring.getBoundingClientRect().left - $('wpStage').getBoundingClientRect().left - $('wpStage').clientWidth / 2;   // a phone shows part of a long wall
      $('wpTitle').focus();
    }
    btn.addEventListener('click', () => open());
    $('wpClose').addEventListener('click', () => dlg.close());
    $('wpRoom').addEventListener('change', e => { roomKey = e.target.value; hot = ''; show(); });
    dlg.addEventListener('keydown', e => e.stopPropagation());   // the arrows and WASD also walk the camera behind (26)
    const turn = k => { side = SIDES[side].turn[k]; hot = ''; show(); };
    $('wpLeft').addEventListener('click', () => turn(0));
    $('wpRight').addEventListener('click', () => turn(1));
    $('wpGo').addEventListener('click', () => {
      const { w } = cur, r = w.room, o = world.position, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, k = 0.42;
      const dx = { east: 1, west: -1 }[side] || 0, dz = { south: 1, north: -1 }[side] || 0, hx = (r.x1 - r.x0) / 2, hz = (r.z1 - r.z0) / 2;
      dlg.close();
      flyTo(new THREE.Vector3(cx - dx * hx * 2 * k + o.x, 1.5, cz - dz * hz * 2 * k + o.z), new THREE.Vector3(cx + dx * hx + o.x, 1.3, cz + dz * hz + o.z), 'fp', 420);
    });
    // One touch on the wall (or the arrows, 5 cm a step, 1 with Shift): how far from the corner and the floor, and what is close
    function measure(u, y) {
      const { w, d } = cur, svg = $('wpStage').firstChild, x = ML + u * 100, py = MT + (w.H - y) * 100;
      cross = [u, y];
      svg.querySelector('.wp-tap').innerHTML = `<path d="M${x - 9} ${py}h18M${x} ${py - 9}v18"/>`;
      const back = q => (q ? ', por la otra cara' : '');
      const near = [...d.pipes.map(q => [dist(q, u, y), `${PIPE[q.L][0].toLowerCase()} Ø ${q.d}${back(q.back)}`]), ...d.items.map(q => [Math.hypot(q.u - u, q.y - y), q.title.split(' (')[0] + back(q.other)]),
        ...d.items.filter(q => q.trade === 'elec' && y > q.y).map(q => [Math.abs(q.u - u), `la bajada supuesta de «${q.title.split(' (')[0]}»${back(q.other)}`])].sort((a, b) => a[0] - b[0])[0];
      $('wpSay').textContent = `Ahí: ${cm(u)} m del rincón izquierdo y ${cm(y)} m del piso. ` + (near ? `${near[0] < 0.1 ? '⚠️ Muy cerca' : 'Lo más cercano'}: ${near[1]}, a ${Math.round(near[0] * 100)} cm.` : 'No hay nada previsto en esta pared.');
    }
    $('wpStage').addEventListener('click', e => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('wpStage').firstChild.getScreenCTM().inverse()), u = (p.x - ML) / 100, y = cur.w.H - (p.y - MT) / 100;
      if (u >= 0 && u <= cur.w.W && y >= 0 && y <= cur.w.H) measure(u, y);
    });
    $('wpStage').addEventListener('keydown', e => {
      const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], k = e.shiftKey ? 0.01 : 0.05;
      if (!m) return;
      e.preventDefault();
      const [u, y] = cross || [cur.w.W / 2, 1.2];
      measure(Math.max(0, Math.min(cur.w.W, u + m[0] * k)), Math.max(0, Math.min(cur.w.H, y + m[1] * k)));
    });
    // Paper: one sheet per wall of the room, with its own table
    $('wpPrint').addEventListener('click', () => {
      paper.replaceChildren(...Object.keys(SIDES).map(k => {
        const w = wallOf(roomKey, k), d = read(w), sec = el('section'), fig = el('div', 'wp-fig');
        sec.append(el('h1', '', `${w.room.name} · pared ${SIDES[k].name} (${mark(w, d)})`), el('p', '', `${document.title} · ${new Date().toLocaleDateString('es-AR', { dateStyle: 'long' })} · Distancias desde el rincón izquierdo, mirando la pared desde adentro, y alturas desde el piso terminado · Propuesta: la confirma cada instalador.`));
        fig.innerHTML = draw(w, d, on);
        sec.append(fig, table(w, d, on));
        return sec;
      }));
      document.documentElement.classList.add('wp-printing');
      addEventListener('afterprint', () => document.documentElement.classList.remove('wp-printing'), { once: true });
      window.print();
    });
    // Something moved elsewhere (undo, another tab's file): the wall on screen is read again once its layer has rebuilt its points
    const again = () => { if (dlg.open) setTimeout(show, 0); };
    document.addEventListener('casa:layout', again);
    addEventListener('casa:seg-change', again);
    // #pared=<ambiente>:<lado>, the address of a printed code or of a message to a trade
    const link = /^#pared=(\w+)(?::(north|south|east|west))?$/.exec(location.hash);
    if (link && ROOM_BOUNDS.some(r => r.key === link[1])) {
      const go = () => setTimeout(() => open(link[1], link[2]), 300);
      if (document.readyState === 'complete') go(); else addEventListener('load', go);      // it may have waited for what was saved (01a)
    }
    const checks = () => [...$('wpRoom').options].flatMap(o => Object.keys(SIDES).flatMap(k => {
      const w = wallOf(o.value, k);
      return read(w).items.filter(i => i.warn && !i.other).map(i => ({ ...i, room: o.value, roomName: w.room.name, side: k, sideName: SIDES[k].name }));
    }));
    // For "Preguntale a la casa" (33j): the wall in front of a walker, or from the air the fullest one of the house
    const count = (rk, k) => { const w = { ...wallOf(rk, k), sideName: SIDES[k].name }, d = read(w); return { w, rk, k, box: d.items.filter(i => !i.other).length, pipes: d.pipes.length }; };
    function front() {
      if (navMode === 'fp') { here(); return count(roomKey, side); }
      return [...$('wpRoom').options].flatMap(o => Object.keys(SIDES).map(k => count(o.value, k))).reduce((a, b) => (b.box + b.pipes > a.box + a.pipes ? b : a));
    }
    const svg = (rk, k) => { const w = wallOf(rk, k); return draw(w, read(w), new Set(TRADES.map(t => t.key))); };      // for the tour (35)
    return { open, dlg, checks, read, svg, current: () => cur, here: front };
  })();
