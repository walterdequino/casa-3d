  // ---- «Guardar», «Restaurar original» and «Volver a lo guardado» (01a-nube.js), in the menu over every tab ----
  // Saved: everything but the camera and the open panel. What the plan layers keep on their own goes as it is; the state of
  // the air conditioning panel and of the doors only exists here ('ajustes'), and is given back once restore() (34) is done.
  if (AUTOMATED) $('saveBar').remove();            // the captures and the tour keep their picture
  else {
    const kept = nube.read('ajustes');
    if (kept && typeof kept === 'object') { useDoors(kept.puertas); hvacSim.useSettings(kept.aires); }
    const configNow = () => {
      const { pos, target, navMode: nav, layer, layout: all, ...view } = viewState();
      return { layout: Object.keys(all).length ? all : null, view, solar: nube.read('solar'), 'red-banda': nube.read('red-banda'),
        ajustes: { aires: hvacSim.settings(), puertas: doorState() } };
    };
    const show = () => {
      const m = nube.mine();
      $('saveInfo').hidden = !m;
      if (m) $('saveTxt').textContent = `Guardado el ${nube.when(m.at)}${nube.cloud ? ' en Google' : ''}`;
    };
    const busy = on => { for (const b of $('saveBar').querySelectorAll('button')) b.disabled = on; $('btnSave').textContent = on ? '⏳ Un momento…' : '💾 Guardar'; };
    const failed = again => e => { console.warn('Configuración guardada', e); notice(nube.cloud ? 'No se pudo hablar con Google. Tus cambios siguen en este navegador.' : 'Este navegador no deja guardar.', 'Reintentar', again, 12000); };
    async function saveAll(force) {
      busy(true);
      try {
        const other = force === true ? null : await nube.last(), m = nube.mine();
        if (other && (!m || m.at !== other.at)) {  // saved from another computer since this page opened
          notice(`Hay algo guardado desde otra PC el ${nube.when(other.at)}. ¿Guardar lo de acá encima?`, 'Guardar igual', () => saveAll(true), 15000);
          return;
        }
        await nube.send(configNow());
        show();
        notice(nube.cloud ? 'Guardado en tu planilla de Google: se abre así desde cualquier PC.' : 'Guardado en este navegador.');
      } catch (e) { failed(() => saveAll(force))(e); } finally { busy(false); }
    }
    async function openSaved() {
      busy(true);
      try {
        const one = await nube.last();
        if (one) nube.later(one); else notice('Todavía no hay nada guardado.');
      } catch (e) { failed(openSaved)(e); } finally { busy(false); }
    }
    $('btnSave').addEventListener('click', () => saveAll());
    $('btnOpenSaved').addEventListener('click', openSaved);
    $('btnOriginal').addEventListener('click', () => notice(`Todo vuelve a los valores del proyecto en esta PC.${nube.mine() ? ' Lo guardado no se borra.' : ''}`, 'Restaurar', () => {
      try { nube.later({ set: {} }); } catch (e) { failed(() => $('btnOriginal').click())(e); }
    }, 12000));
    show();
    if (nube.news()) notice(nube.news());
  }
