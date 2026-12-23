  // ---- What the owner moved, added or removed: air conditioners ('ac'), Wi-Fi ('net') and security ('seg') ----
  // layout.get(key) is the plain JSON its layer saved, or null: the project's own arrangement. layout.set(key, value) saves
  // it in this browser and fires 'casa:layout' on document (detail.key; null when everything may have changed: undo, a
  // saved version, an imported file). Each layer rebuilds from get() on that event, and checks what it reads: a file or a
  // link can bring anything. The link of "Compartir vista" carries it too (30-persistence-ui.js, ?view=).
  // Automated captures start from the project's arrangement and save nothing.
  const layout = (() => {
    const KEY = storeKey('layout'), SAVES = storeKey('layout-saves'), MAX_UNDO = 50;
    const plain = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
    const copy = v => JSON.parse(JSON.stringify(v));
    const read = k => { try { return plain(JSON.parse(localStorage.getItem(k))) || {}; } catch (e) { return {}; } };
    const write = (k, v) => { if (!AUTOMATED) try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { /* storage blocked */ } return false; };
    let data = AUTOMATED ? {} : read(KEY), saves = AUTOMATED ? {} : read(SAVES);
    const undo = [], redo = [];
    // A shared link wins over what this browser had, which stays among the saved versions, one for each link opened. A link
    // from someone who moved nothing changes nothing here.
    const stamp = () => new Date().toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    let link = null;
    try { link = plain(JSON.parse(atob(new URLSearchParams(location.search).get('view') || ''))); } catch (e) { /* no link, or not ours */ }
    const shared = link && plain(link.layout);
    if (shared && Object.keys(shared).length && JSON.stringify(shared) !== JSON.stringify(data)) {
      if (Object.keys(data).length) { saves[`Antes de abrir el link · ${stamp()}`] = data; write(SAVES, saves); }
      data = shared;
      write(KEY, data);
    }
    // The camera choice of Seguridad had its own key, and went in a link's `keep`, before it was part of 'seg': taken in once
    if (!AUTOMATED) try {
      const mode = link ? link.keep && link.keep.segCamMode : (plain(JSON.parse(localStorage.getItem(storeKey('seg')))) || {}).mode;
      if (!data.seg && (mode === 'int' || mode === 'both')) { data.seg = { mode }; write(KEY, data); }
      localStorage.removeItem(storeKey('seg'));
    } catch (e) { /* storage blocked, or not ours */ }
    const fire = key => document.dispatchEvent(new CustomEvent('casa:layout', { detail: { key } }));
    let warned = AUTOMATED;
    function replace(next, key = null) {
      data = next;
      if (!write(KEY, data) && !warned) {
        warned = true;
        notice('Este navegador no deja guardar: al cerrar se pierden los cambios. Bajalos con «Exportar».', '', null, 12000);
      }
      fire(key);
    }
    function remember(key) {
      undo.push({ key, data: copy(data) });
      if (undo.length > MAX_UNDO) undo.shift();
      redo.length = 0;
    }
    // Each layer undoes its own changes, not the ones of another. A version or a file changed them all (key null): it is
    // undone as a whole, and only while nothing came after it
    function last(list, key) {
      for (let i = list.length - 1; i >= 0; i--) {
        if (!key || list[i].key === key) return i;
        if (!list[i].key) return i === list.length - 1 ? i : -1;
      }
      return -1;
    }
    function step(from, to, key) {
      const i = last(from, key);
      if (i < 0) return;
      const [e] = from.splice(i, 1);
      to.push({ key: e.key, data: copy(data) });
      if (!e.key) { replace(e.data); return; }
      const next = copy(data);
      if (e.data[e.key] === undefined) delete next[e.key]; else next[e.key] = e.data[e.key];
      replace(next, e.key);
    }
    return {
      get: key => (data[key] === undefined ? null : copy(data[key])),
      set(key, value) {
        if (JSON.stringify(value) === JSON.stringify(data[key] === undefined ? null : data[key])) return;
        remember(key);
        const next = copy(data);
        if (value === null) delete next[key]; else next[key] = copy(value);
        replace(next, key);
      },
      all: () => copy(data),
      load(next) { if (!plain(next)) return false; remember(null); replace(copy(next)); return true; },
      undo: key => step(undo, redo, key), redo: key => step(redo, undo, key),   // the last change of that layer; without key, the last one of all
      canUndo: key => last(undo, key) >= 0, canRedo: key => last(redo, key) >= 0,
      saves: () => Object.keys(saves),
      stamp,
      saved: name => (saves[name] ? copy(saves[name]) : null),
      saveAs(name) { saves[name] = copy(data); return write(SAVES, saves); },
      open(name) { return this.load(saves[name]); },
      drop(name) { delete saves[name]; write(SAVES, saves); },
    };
  })();
