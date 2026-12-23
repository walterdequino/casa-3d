  // ---- Site photo of a wall, laid on its front view (33g-pared.js) at the wall's own scale ----
  // Before the boards go up: one photo of the open wall with the phone. The user drags four dots to four known corners (the
  // whole wall's, or a window's or door's, whose size the plan knows) and the photo is straightened with the homography those
  // four pairs give, so any pipe, stud or box in it can be read in metres from the corner and from the floor for ever.
  // The straightened photo stays in this browser (IndexedDB: photos do not fit in localStorage) and leaves it only as a file the
  // user downloads; the panel says so, how much they take, and what to do when there is no room.
  // ponytail: a plane only (what sits out of the wall's face is shifted by parallax) and no lens correction: a few cm
  // near the edges of a very wide photo. Two or three photos per long wall are the way out.
  (() => {
    const DB = storeKey('fotos'), PPM = 260, SRC_MAX = 2200, FULL_MB = 100, MEM = new Map();   // MEM: photos the browser would not keep
    const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt) e.textContent = txt; return e; };
    const db = () => new Promise((ok, no) => {
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => q.result.createObjectStore('f', { keyPath: 'k' });
      q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
    });
    const tx = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('f', mode), r = f(t.objectStore('f')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
    // Every photo of the house, newest first: the kept ones and those that only live in memory
    async function all() {
      let a = [];
      try { a = await tx('readonly', s => s.getAll()); } catch (e) { /* storage blocked: memory only */ }
      return [...a.filter(p => p && typeof p.k === 'string' && p.blob instanceof Blob && !MEM.has(p.k)), ...MEM.values()].sort((p, q) => q.at - p.at);
    }
    const weigh = a => a.reduce((s, p) => s + p.blob.size, 0) / 1e6;

    // Homography that takes four points a[i] to b[i] (8 unknowns, Gauss with pivoting); null when they do not make a quad
    function homography(a, b) {
      const m = [];
      a.forEach(([x, y], i) => { const [u, v] = b[i]; m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
      for (let c = 0; c < 8; c++) {
        let p = c;
        for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
        if (Math.abs(m[p][c]) < 1e-9) return null;
        [m[c], m[p]] = [m[p], m[c]];
        for (let r = 0; r < 8; r++) if (r !== c) { const k = m[r][c] / m[c][c]; for (let j = c; j < 9; j++) m[r][j] -= k * m[c][j]; }
      }
      const h = m.map((r, i) => r[8] / r[i]);
      return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w, w]; };
    }
    // The wall W × H metres drawn from the photo: every output pixel looks up its place in the source (bilinear)
    function straighten(src, quad, ref, W, H) {
      const k = Math.min(PPM, 1800 / W), w = Math.round(W * k), h = Math.round(H * k);
      const map = homography([[ref.a, H - ref.head], [ref.b, H - ref.head], [ref.b, H - ref.sill], [ref.a, H - ref.sill]], quad);
      if (!map) return null;
      const out = document.createElement('canvas'), g = out.getContext('2d'), sg = src.getContext('2d', { willReadFrequently: true });
      out.width = w; out.height = h;
      const S = sg.getImageData(0, 0, src.width, src.height).data, sw = src.width, sh = src.height, I = g.createImageData(w, h), O = I.data;
      for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
        const [px, py, q] = map((x + 0.5) / k, (y + 0.5) / k), x0 = Math.floor(px - 0.5), y0 = Math.floor(py - 0.5);
        O[o + 3] = 255;
        if (q <= 0 || x0 < 0 || y0 < 0 || x0 >= sw - 1 || y0 >= sh - 1) { O[o] = O[o + 1] = O[o + 2] = 226; continue; }
        const fx = px - 0.5 - x0, fy = py - 0.5 - y0, i = (y0 * sw + x0) * 4, j = i + sw * 4;
        for (let c = 0; c < 3; c++) O[o + c] = (S[i + c] * (1 - fx) + S[i + 4 + c] * fx) * (1 - fy) + (S[j + c] * (1 - fx) + S[j + 4 + c] * fx) * fy;
      }
      g.putImageData(I, 0, 0);
      return out;
    }

    const host = $('wpPhoto'), file = $('wpFile');
    let wall = null, mix = 0.8, url = '', turn = 0;
    const say = t => { $('wpSay').textContent = t; };
    const day = t => new Date(t).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
    async function refresh(pick) {
      const mine = ++turn, { w, id, X, Y } = wall, every = await all(), photos = every.filter(p => p.k.startsWith(`${id}|`));
      if (mine !== turn) return;                   // another wall was opened meanwhile
      const row = el('div', 'pf-row'), add = el('button', '', photos.length ? '📷 Otra foto' : '📷 Poner la foto de esta pared');
      add.type = 'button'; add.id = 'pfAdd';
      add.addEventListener('click', () => file.click());
      row.append(add);
      if (url) { URL.revokeObjectURL(url); url = ''; }
      const tip = el('p', '', (photos.length ? '' : 'Sacala antes de cerrarla: después vas a ver acá, a escala, dónde quedó cada caño y cada caja. ') + 'Cómo sacarla: de frente, desde lo más lejos que puedas, con la cámara en 1× (sin gran angular) y las 4 esquinas a la vista.');
      if (photos.length) {
        const cur = photos.find(p => p.k === pick) || photos[0], sel = el('select'), lab = el('label', 'pf-mix', 'Plano'), r = el('input'), del = el('button', '', '🗑 Borrar'), dl = el('button', '', '⬇ Bajar');
        for (const p of photos) sel.add(new Option(`Foto del ${day(p.at)}`, p.k, false, p === cur));
        sel.setAttribute('aria-label', 'Qué foto'); sel.addEventListener('change', () => refresh(sel.value));
        Object.assign(r, { type: 'range', min: 0, max: 1, step: 0.05, value: mix, id: 'pfMix' }); r.setAttribute('aria-label', 'Cuánto se ve la foto');
        lab.append(r, 'Foto');
        url = URL.createObjectURL(cur.blob);
        const g = $('wpStage').querySelector('.wp-photo'), im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        for (const [k, v] of Object.entries({ href: url, x: X, y: Y, width: w.W * 100, height: w.H * 100, preserveAspectRatio: 'none', opacity: mix })) im.setAttribute(k, v);
        g.replaceChildren(im);
        r.addEventListener('input', () => { mix = +r.value; im.setAttribute('opacity', mix); });
        del.type = dl.type = 'button';
        let sure = 0;
        del.addEventListener('click', async () => {
          if (!sure) { sure = 1; del.textContent = '¿Borrar? Tocá de nuevo'; setTimeout(() => { sure = 0; del.textContent = '🗑 Borrar'; }, 4000); return; }
          MEM.delete(cur.k);
          try { await tx('readwrite', s => s.delete(cur.k)); } catch (e) { /* memory only */ }
          g.replaceChildren();
          await refresh();
          $('pfAdd').focus();
        });
        dl.addEventListener('click', () => { const a = el('a'); a.href = url; a.download = `pared-${id.replace('|', '-')}-${new Date(cur.at).toISOString().slice(0, 10)}.jpg`; a.click(); });
        row.append(sel, lab, dl, del);
      }
      const box = el('div', 'pf-box0');
      box.append(row, tip);
      if (every.length) box.append(el('p', MEM.size ? 'wp-alert' : '', `${every.length} ${every.length > 1 ? 'fotos' : 'foto'} en total · ${num(weigh(every))} MB. ` + (MEM.size
        ? 'Hay fotos que este navegador no pudo guardar: bajalas antes de cerrar la página.'
        : 'Quedan solo en este navegador: no viajan en el link, y si borrás sus datos se pierden. Bajá una copia.')));
      host.replaceChildren(box);
    }
    wallSheet.dlg.addEventListener('casa:pared', e => { wall = e.detail; host.replaceChildren(); refresh(); });

    // ---- The four dots ----
    file.addEventListener('change', async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      let bmp;
      try { bmp = await createImageBitmap(f); } catch (e) { say('Ese archivo no es una foto que se pueda abrir'); return; }
      const k = Math.min(1, SRC_MAX / Math.max(bmp.width, bmp.height)), src = document.createElement('canvas');
      src.width = Math.round(bmp.width * k); src.height = Math.round(bmp.height * k);
      src.getContext('2d').drawImage(bmp, 0, 0, src.width, src.height);
      bmp.close();
      edit(src, f.lastModified && f.lastModified < Date.now() ? f.lastModified : Date.now());
    });
    function edit(src, at) {
      const { w, d, id } = wall, box = el('div', 'pf-edit'), stage = el('div', 'pf-box'), lens = el('canvas', 'pf-lens'), ref = el('select', 'eh-filter');
      const refs = [{ name: 'las 4 esquinas de la pared entera', a: 0, b: w.W, sill: 0, head: w.H }, ...d.openings.map(o => ({ name: `las 4 esquinas de la ${o.word} ${o.type}`.replace('la ventanal', 'el ventanal'), ...o }))];
      refs.forEach((q, i) => ref.add(new Option(`Marco ${q.name}`, i)));
      ref.setAttribute('aria-label', 'Qué esquinas marcás'); ref.id = 'pfRef';
      const quad = [[0.12, 0.12], [0.88, 0.12], [0.88, 0.88], [0.12, 0.88]].map(([x, y]) => [x * src.width, y * src.height]);
      const NAMES = ['arriba a la izquierda', 'arriba a la derecha', 'abajo a la derecha', 'abajo a la izquierda'];
      lens.width = lens.height = 240; lens.hidden = true;
      stage.append(src);
      stage.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${src.width} ${src.height}" preserveAspectRatio="none"><polygon/></svg>`);
      const poly = stage.querySelector('polygon'), dots = NAMES.map((n, i) => {
        const b = el('button', 'pf-c', String(i + 1));
        b.type = 'button'; b.setAttribute('aria-label', `Esquina ${n}: arrastrala o usá las flechas`);
        const put = (x, y) => { quad[i] = [Math.max(0, Math.min(src.width, x)), Math.max(0, Math.min(src.height, y))]; place(); };
        b.addEventListener('pointerdown', e => {
          e.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId);
          const r = stage.getBoundingClientRect(), k = src.width / r.width, dx = quad[i][0] - (e.clientX - r.left) * k, dy = quad[i][1] - (e.clientY - r.top) * k;
          const move = q => { put((q.clientX - r.left) * k + dx, (q.clientY - r.top) * k + dy); zoom(i, k); };
          const end = () => { b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', end); b.removeEventListener('pointercancel', end); lens.hidden = true; };
          b.addEventListener('pointermove', move); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
          zoom(i, k);
        });
        b.addEventListener('keydown', e => {
          const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (m) { e.preventDefault(); const s = e.shiftKey ? 10 : 1; put(quad[i][0] + m[0] * s, quad[i][1] + m[1] * s); }
        });
        stage.append(b);
        return b;
      });
      // A finger hides the corner it moves: a magnifier shows it, on the side away from the finger
      function zoom(i, k) {
        const g = lens.getContext('2d'), [x, y] = quad[i], r = 24 * k;
        lens.hidden = false;
        lens.style.left = x < src.width / 2 ? 'auto' : '6px'; lens.style.right = x < src.width / 2 ? '6px' : 'auto';
        g.fillStyle = '#222'; g.fillRect(0, 0, 240, 240);
        g.drawImage(src, x - r, y - r, 2 * r, 2 * r, 0, 0, 240, 240);
        g.strokeStyle = '#ff2d2d'; g.lineWidth = 2; g.beginPath(); g.moveTo(120, 84); g.lineTo(120, 156); g.moveTo(84, 120); g.lineTo(156, 120); g.stroke();
      }
      function place() {
        poly.setAttribute('points', quad.map(p => p.join(',')).join(' '));
        dots.forEach((b, i) => { b.style.left = `${quad[i][0] / src.width * 100}%`; b.style.top = `${quad[i][1] / src.height * 100}%`; });
      }
      stage.append(lens);
      const row = el('div', 'eh-actions'), ok = el('button', 'primary', '✔ Calzar la foto'), no = el('button', '', 'Cancelar');
      ok.type = no.type = 'button'; ok.id = 'pfOk';
      no.addEventListener('click', async () => { await refresh(); $('pfAdd').focus(); });
      ok.addEventListener('click', async () => {
        const out = straighten(src, quad, refs[ref.value], w.W, w.H);
        if (!out) { say('Esos cuatro puntos no forman un cuadro: revisalos'); return; }
        const blob = await new Promise(r => out.toBlob(r, 'image/jpeg', 0.86)), rec = { k: `${id}|${at}`, at, blob };
        let kept = weigh(await all()) + blob.size / 1e6 <= FULL_MB;
        try { if (kept) await tx('readwrite', s => s.put(rec)); } catch (e) { kept = false; }   // full (QuotaExceededError) or blocked
        MEM.delete(rec.k);                           // the same photo again: its first try may have found no room
        if (!kept) MEM.set(rec.k, rec);
        else if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        await refresh(rec.k);
        say(kept ? 'Foto calzada y guardada. Tocá la pared para medir sobre la foto.' : 'Foto calzada, pero no hay lugar para guardarla en este navegador: bajala ahora, o bajá y borrá otras.');
        $('pfAdd').focus();
      });
      row.append(no, ok);
      box.append(el('p', '', 'Llevá cada punto a su esquina, en orden: 1 arriba a la izquierda, 2 arriba a la derecha, 3 abajo a la derecha, 4 abajo a la izquierda.'), ref, stage, row);
      stage.style.marginTop = row.style.marginTop = '8px';
      host.replaceChildren(box);
      place();
      box.scrollIntoView({ block: 'nearest' });
      dots[0].focus({ preventScroll: true });
    }
  })();
