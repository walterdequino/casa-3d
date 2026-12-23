  // ---- "Preguntale a la casa" (btnAsk): everyday questions answered with this house's own numbers -------------------------
  // For someone who does not know which panel to open. Each question is a <details>: opening it works the answer out right
  // then, from the facts() of the panel that owns the number (32, 33b-33h), so an answer can never say something else than the
  // panel does. One that fails says so and leaves the others alone.
  const askPanel = (() => {
    const hud = $('askHud'), btn = $('btnAsk'), list = $('askList');
    const n1 = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−'), n0 = v => Math.round(v).toLocaleString('es-AR').replace('-', '−');
    const join = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a[0] || '');
    const many = (n, one, more) => `${n0(n)} ${n === 1 ? one : more}`;
    const open = panel => () => panel.setActive(true), hvac = mode => () => { hvacSim.setActive(true); hvacSim.setMode(mode); };

    function showSweep() {
      setActive(false);
      if (!$('doorSweeps').checked) $('doorSweeps').click();
      $('vTop').click();
    }
    function showNight() {
      setActive(false);
      if (!$('night').checked || !$('real').checked) { $('night').checked = false; $('btnNightQuick').click(); }
    }

    // [question, () => [answer, its button, what the button does]]
    const ASK = [
      ['¿Qué tengo que revisar antes de construir?', () => {
        const s = recsPanel.summary();
        return [`${many(s.recsYa, 'punto para revisar ya', 'puntos para revisar ya')} y ${many(s.recsRev, 'que conviene revisar', 'que conviene revisar')}. En la lista, cada uno dice por qué importa y qué preguntar.`, 'Ver la lista', open(recsPanel)];
      }],
      ['¿Cuál es el ambiente más caluroso en verano?', () => {
        const c = hvacSim.facts().cool, r = c.rooms.reduce((a, b) => (b.temp > a.temp ? b : a));
        return [`${r.name}: quedaría en ${n1(r.temp)} °C con ${n1(c.ext, 0)} °C afuera y todos los aires en ${n1(r.set, 0)} °C.${r.served ? '' : ' Ahí no llega el aire de ningún equipo.'}`, 'Ver el verano', hvac('cool')];
      }],
      ['¿Voy a pasar frío en invierno?', () => {
        const f = hvacSim.facts(), d = f.design, low = Object.entries(d.rooms).filter(([, v]) => v.Q - v.cap > 50).map(([k]) => f.roomName[k]), day = `El día más frío de diseño (${n1(f.tDesign)} °C afuera)`;
        return [low.length ? `${day} el piso radiante solo no llega a ${n1(d.set, 0)} °C en ${join(low)}: ahí hay que sumar el aire en calor. En el resto alcanza.`
          : `No: ${day[0].toLowerCase()}${day.slice(1)} el piso radiante llega a ${n1(d.set, 0)} °C en toda la casa.`, 'Ver el invierno', hvac('heat')];
      }],
      ['¿Abren bien todas las puertas?', () => {
        const d = doorFacts(), bad = [...new Set(d.clashes.map(c => c.label))];
        return [bad.length ? `No: ${many(bad.length, 'puerta choca', 'puertas chocan')} con algo al abrir (${join(bad)}).` : `Sí: las ${n0(d.hinged)} puertas batientes abren enteras sin chocar con muebles ni entre ellas.`, 'Ver los barridos', showSweep];
      }],
      ['¿Cuánto tarda en salir el agua caliente?', () => {
        const w = aguaPlan.facts().dhw;
        return [`Unos ${n0(w.waitS)} segundos en la ducha más lejana: hay ${n1(w.waitM)} m de caño, y antes salen ${n1(w.waitL)} litros de agua fría.`, 'Ver el agua', open(aguaPlan)];
      }],
      ['¿Se pueden bañar dos personas seguidas?', () => {
        const f = aguaPlan.facts(), w = f.dhw, ok = w.showerMin >= 20;
        return [`${ok ? 'Sí' : 'Justo'}: el termotanque alcanza para unos ${n0(w.showerMin)} minutos de ducha en total, o sea ${n0(w.showerMin / 2)} cada una. Después tarda ${n0(f.heater.firstMin)} minutos en dar otra ducha.`, 'Ver el agua', open(aguaPlan)];
      }],
      ['¿Llega bien el Wi-Fi a todos lados?', () => {
        const z = redPlan.facts().zones, bad = z.filter(r => r.grade === 'Débil').map(r => r.name), low = z.reduce((a, b) => (b.p10 < a.p10 ? b : a));
        return [bad.length ? `No: llega débil a ${join(bad)}. El peor es ${low.name}, con ${n0(low.p10)} dBm.` : `Sí. Donde llega más flojo es ${low.name}, con ${n0(low.p10)} dBm: «${low.grade}».`, 'Ver el Wi-Fi', open(redPlan)];
      }],
      ['¿Cuánta de mi luz sale de los paneles?', () => {
        const s = solarPlan.facts();
        if (!s.panels) return ['Nada: en el panel Solar no hay ningún panel puesto.', 'Ver Solar', open(solarPlan)];
        return [`Cerca del ${n0(100 * s.cover)} % de lo que la casa usa en un año, con ${many(s.panels, 'panel', 'paneles')}: ${n0(s.G)} kWh generados y ${n0(s.L)} kWh usados.${s.stale ? ` Esas cuentas están ${s.staleTxt}.` : ''}`, 'Ver Solar', open(solarPlan)];
      }],
      ['¿Las cámaras ven a quien llega?', () => {
        const s = segPlan.facts(), doors = s.openings.filter(o => o.door), blind = doors.filter(o => !o.cams.length).map(o => o.label);
        if (!s.extCams) return ['Hoy la propuesta no tiene cámaras afuera.', 'Ver Seguridad', open(segPlan)];
        return [`${blind.length ? `No en todas las entradas: ninguna cámara ve ${join(blind)}` : `Sí: ${many(doors.length, 'entrada', 'entradas')} desde afuera y todas a la vista de una cámara`}. Alrededor de la casa ven el ${n0(s.cover.det)} % de la franja de 1 m${s.blind.length ? `, con ${many(s.blind.length, 'tramo ciego', 'tramos ciegos')}` : ''}.`, 'Ver Seguridad', open(segPlan)];
      }],
      ['¿Qué pasa si se corta la luz?', () => {
        const b = segPlan.facts().backup;
        return [`${b.hours > 0 ? `La alarma seguiría unas ${n0(b.hours)} h con su batería (consumos supuestos). ` : ''}${elecPlan.facts().pending.some(p => p.id === 'tcc')
          ? 'El resto se apaga, aunque haya sol: el tablero de respaldo es una propuesta sin definir.' : 'Lo que cuelga del tablero de respaldo sigue; el resto se apaga.'}`, 'Ver Eléctrico', open(elecPlan)];
      }],
      ['¿Qué hay adentro de esta pared?', () => {
        const { w, box, pipes } = wallSheet.here(), what = `${many(box, 'caja', 'cajas')} de este lado y ${many(pipes, 'tramo de caño', 'tramos de caño')}`;
        return [navMode === 'fp' ? `La que tenés enfrente es la pared ${w.sideName} de ${w.room.name}: ${what}. Se ve de frente, con las medidas para no perforarlos.`
          : `Depende de cuál. La más cargada es la pared ${w.sideName} de ${w.room.name}: ${what}. Entrá a un ambiente en 1ª Persona y preguntá de nuevo para ver la que tenés enfrente.`, 'Ver la pared', () => wallSheet.open(w.room.key, w.side)];
      }],
      ['¿Cómo se ve de noche?', () => {
        const s = elecPlan.summary();
        return [`Con ${n0(s.elecLuces)} luces previstas entre adentro y afuera. Todas prendidas juntas gastan ${n0(s.elecLucesW)} W.`, 'Verla de noche', showNight];
      }],
    ];
    const answer = d => {
      const out = d.lastElementChild;
      let a;
      try { a = ASK[d.dataset.i][1](); } catch (e) { console.warn('Preguntas: sin respuesta', ASK[d.dataset.i][0], e); a = ['No se pudo calcular ahora. Probá abrir el panel de ese tema abajo.']; }
      const p = Object.assign(document.createElement('p'), { textContent: a[0] });
      out.replaceChildren(p);
      if (!a[1]) return;
      const go = Object.assign(document.createElement('button'), { type: 'button', textContent: `${a[1]} ›` });
      go.addEventListener('click', a[2]);
      out.append(go);
    };
    ASK.forEach(([q], i) => {
      const d = document.createElement('details');
      d.name = 'ask'; d.dataset.i = i;             // one open at a time
      d.append(Object.assign(document.createElement('summary'), { textContent: q }), Object.assign(document.createElement('div'), { className: 'ask-a' }));
      d.lastElementChild.setAttribute('aria-live', 'polite');
      d.addEventListener('toggle', () => { if (d.open) { answer(d); d.scrollIntoView({ block: 'nearest' }); } });
      list.append(d);
    });
    const again = () => setTimeout(() => { const d = active && list.querySelector('details[open]'); if (d) answer(d); }, 300);   // something was moved: once its layer has rebuilt
    document.addEventListener('casa:layout', again);
    addEventListener('casa:seg-change', again);

    let active = false;
    function setActive(on) {
      on = !!on;
      if (active === on) return;
      if (on) closeOverlays(askPanel);
      active = on;
      hud.hidden = !on;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on);
      if (!on) return;
      if (matchMedia('(max-width: 720px)').matches && !$('panel').classList.contains('collapsed')) $('btnPanelCollapse').click();
      const d = list.querySelector('details[open]');
      if (d) answer(d);                            // back from its panel: the number of now
      else hud.scrollTop = 0;
      $('askTitle').focus();
    }
    btn.addEventListener('click', () => setActive(!active));
    $('askClose').addEventListener('click', () => setActive(false));   // Esc and the focus back to the dock: 30, like every plan HUD
    $('reset').addEventListener('click', () => setActive(false), true);
    $('fhAsk').addEventListener('click', () => { $('fhSkip').click(); btn.click(); });   // from the first-visit guide
    return { setActive, isActive: () => active, ask: () => ASK.map(([q, f]) => [q, f()[0]]) };
  })();
