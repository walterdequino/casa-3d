  // ---- «Guardar»: the whole configuration, kept in the owner's Google sheet to open the same from any computer ----
  // The page starts from the project's own values; what the visitor changes stays in this browser until «Guardar» (34b)
  // sends one snapshot: { casa3d: 1, casa: <casa-id>, at: <ISO time>, set: { <PARTS key>: value | null (as in the project) } }.
  // Meta casa-nube = "<form> <form field> <sheet> <tab gid>": a public Google form adds each snapshot as one more row of a
  // sheet anyone can read. No login and no secret, so anyone who digs the address out of the page can ADD rows (never change
  // or delete one): last() takes the newest valid row and every module checks what it reads, as with a shared link. Empty
  // meta (the demo, another house): the snapshot stays in this browser.
  // A snapshot is put in localStorage before the modules below read it, here at the start: applying one is a reload.
  const nube = (() => {
    const [FORM, FIELD, SHEET, GID] = pageMeta('nube').split(' '), DOCS = 'https://docs.google.com';
    const PARTS = ['layout', 'view', 'solar', 'red-banda', 'ajustes'], MINE = storeKey('guardado'), NEXT = storeKey('aplicar');
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
    const parse = t => { try { return JSON.parse(t); } catch (e) { return t; } };         // red-banda is a bare word
    const read = k => parse(localStorage.getItem(storeKey(k))), text = v => (typeof v === 'string' ? v : JSON.stringify(v));
    const valid = v => (obj(v) && v.casa3d === 1 && v.casa === CASA.id && Number.isFinite(Date.parse(v.at)) && obj(v.set) ? v : null);
    const mine = () => { try { return valid(parse(localStorage.getItem(MINE))); } catch (e) { return null; } };   // the last snapshot this browser saved or took
    const when = at => new Date(at).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    async function last(ms = 8000) {
      if (!SHEET) return mine();
      const tq = encodeURIComponent('select B where B is not null order by A desc limit 20');
      const r = await fetch(`${DOCS}/spreadsheets/d/${SHEET}/gviz/tq?tqx=out:json&headers=1&gid=${GID}&tq=${tq}`, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(ms) });
      const t = await r.text(), rows = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)).table.rows;
      for (const row of rows) { const v = valid(parse(row.c[0] && row.c[0].v)); if (v) return v; }
      return null;
    }
    async function send(set) {
      const one = { casa3d: 1, casa: CASA.id, at: new Date().toISOString(), set }, body = JSON.stringify(one);
      if (SHEET) {
        if (body.length > 45000) throw new Error('snapshot over the 50.000 characters of a cell');
        await fetch(`${DOCS}/forms/d/e/${FORM}/formResponse`, { method: 'POST', mode: 'no-cors', credentials: 'omit', body: new URLSearchParams({ [`entry.${FIELD}`]: body }), signal: AbortSignal.timeout(8000) });
        let back = null;                           // the form's answer cannot be read from here: saved is when the sheet gives it back
        for (let i = 0; i < 5 && !(back && back.at === one.at); i++) {
          await new Promise(ok => setTimeout(ok, i ? 1200 : 400));
          back = await last();
        }
        if (!back || back.at !== one.at) throw new Error('the sheet did not give the snapshot back');
      }
      localStorage.setItem(MINE, body);
      localStorage.setItem(storeKey('ajustes'), text(set.ajustes));      // the other parts are saved as they change
      return one;
    }
    function put({ set, at, casa }) {              // no `at`: the project's own values, and the last snapshot stays known
      const now = read('layout'), was = mine(), same = v => JSON.stringify(v || {}) === JSON.stringify(now || {});
      if (!same(null) && !same(set.layout) && !(was && same(was.set.layout))) {            // changes never saved: kept among the versions (01b)
        localStorage.setItem(storeKey('layout-saves'), text({ ...obj(read('layout-saves')), [`Sin guardar · ${when(Date.now())}`]: now }));
      }
      for (const k of PARTS) if (set[k] === null || set[k] === undefined) localStorage.removeItem(storeKey(k)); else localStorage.setItem(storeKey(k), text(set[k]));
      if (at) localStorage.setItem(MINE, text({ casa3d: 1, casa, at, set }));
    }
    function later(one) { sessionStorage.setItem(NEXT, text(one)); location.reload(); }
    let news = '';                                 // what sync() did, said once the page is up (34b)
    async function sync() {
      const next = parse(sessionStorage.getItem(NEXT));
      sessionStorage.removeItem(NEXT);
      if (obj(next) && obj(next.set)) {
        put(next);
        news = next.at ? `Se abrió lo guardado el ${when(next.at)}.` : 'Configuración original restaurada.';
        return;
      }
      if (!SHEET || new URLSearchParams(location.search).has('view')) return;              // a shared link brings its own
      const one = await last(2500), had = mine();
      if (!one || (had && had.at === one.at)) return;                  // nothing new: this browser goes on where it was
      put(one);
      news = `Se abrió la configuración guardada el ${when(one.at)}.`;
    }
    return { cloud: !!SHEET, mine, last, send, later, when, news: () => news,
      sync: () => sync().catch(e => console.warn('Configuración guardada: no se pudo leer', e)), read: k => { try { return read(k); } catch (e) { return null; } } };
  })();
  if (!AUTOMATED) await nube.sync();
