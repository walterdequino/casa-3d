  // ---- "Recomendaciones": what the model suggests reviewing, in plain words, computed live from the other panels ----
  // Every rule reads values the modules expose through facts() (32-hvac, 33-elec, 33b-agua, 33c-solar, 33d-red) and compares
  // them with a limit; no verdict is typed here and no rule names a room, so another house gives another list. Thresholds
  // that are this viewer's own criterion (not a norm) are in LIM and are said as such in the text. No money anywhere.
  // Each item: area, severity (ya / rev / dato), what was detected with its number, why it matters, what to consider and
  // a button that opens the panel it comes from. window.__casaRecs() returns the list for automatic checks.
  const recsPanel = (() => {
    const btn = $('btnRecs'), hud = $('recsHud'), list = $('recsList');
    const SEV = { ya: 'Revisar ya', rev: 'Conviene revisar', dato: 'Dato' };
    const LIM = {
      hot: 26.5,          // °C: comfort ceiling the climate panel's own diagnosis uses in summer
      overSet: 1,         // K over its setpoint with the unit at full load
      floorShort: 50,     // W the radiant floor may fall short in a room before it is listed
      boilerOver: 1.5,    // boiler rating / design demand with margin
      waitS: [11, 30],    // s of cold water before the hot arrives: acceptable up to 10, marginal to 30 (criterion of this viewer)
      showerMin: 10,      // minutes a shower is assumed to last
      pumpM: 2,           // m of head: a pump within this of what is needed is "tight", not short (the sanitary plan's band)
      loopKpa: 25,        // kPa per radiant loop (the sanitary plan's limit)
      lostPct: 5,         // % of the solar generation curtailed by zero export
    };
    const n1 = (v, d = 1) => v.toFixed(d).replace('.', ','), n0 = v => Math.round(v).toLocaleString('es-AR');
    const kw = w => `${n1(w / 1000, 2)} kW`, join = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}` : a[0] || '');

    // Where each item sends the user
    const openHvac = mode => () => { hvacSim.setActive(true); hvacSim.setMode(mode); };
    const openElec = id => () => {
      elecPlan.setActive(true);
      const e = id && elecPlan.entries.find(x => x.pt.id === id);
      if (e) showInspector(e.group, e.group.userData.info, true);
      else $('elecHud').querySelector('details.eh-summary').open = true;
    };
    const openAgua = room => () => {
      aguaPlan.setActive(true);
      const f = $('aguaRoomFilter');
      if (f.value !== room) { f.value = room; f.dispatchEvent(new Event('change')); }
      $('aguaHud').querySelector('details.eh-summary').open = true;
    };
    const openRed = () => redPlan.setActive(true), openSolar = () => solarPlan.setActive(true);

    function build() {
      const out = [];
      const add = (area, sev, text, why, todo, label, go) => out.push({ area, sev, text, why, todo, label, go });

      // ---- Clima, verano: design day, every split on ----
      const HV = hvacSim.facts(), ext = `${n1(HV.cool.ext)} °C afuera`;
      for (const r of HV.cool.rooms) {
        if (r.unit && r.temp > r.set + LIM.overSet) add('Clima · verano', r.temp > r.set + 3 ? 'ya' : 'rev',
          `${r.name}: con ${ext} y todos los aires prendidos queda en ${n1(r.temp)} °C, y el equipo pide ${n1(r.set, 0)} °C. El split de ${n0(r.unit.fg)} frigorías ${r.unit.full ? 'trabaja al máximo y no llega' : 'no alcanza a bajarlo'}.`,
          'Si el equipo no llega con todo prendido, los días más calurosos ese ambiente no se refresca aunque el aire no pare.',
          `Considerar un aire más o uno de mayor capacidad en ${r.name}, o sombra por fuera en sus ventanas (cortina exterior, parasol).`,
          'Ver en Clima', openHvac('cool'));
      }
      const far = HV.cool.rooms.filter(r => !r.unit && r.served && r.temp > LIM.hot);
      if (far.length) add('Clima · verano', far.some(r => r.temp > LIM.hot + 2) ? 'rev' : 'dato',
        `${join(far.map(r => `${r.name} (${n1(r.temp)} °C)`))}: ${far.length > 1 ? 'se refrescan' : 'se refresca'} con el aire de otro ambiente y ${far.length > 1 ? 'quedan' : 'queda'} por encima de ${n1(LIM.hot)} °C con ${ext}.`,
        'El aire frío llega mezclado y con menos fuerza a los ambientes que están lejos del equipo.',
        `Considerar un equipo propio en ${join(far.map(r => r.name))}, subir la velocidad del que ${far.length > 1 ? 'los' : 'lo'} atiende o dar sombra a sus ventanas.`,
        'Ver en Clima', openHvac('cool'));
      const noAc = HV.cool.rooms.filter(r => !r.served && r.temp > LIM.hot);
      if (noAc.length) add('Clima · verano', 'dato',
        `Sin aire acondicionado: ${join(noAc.map(r => `${r.name} (${n1(r.temp)} °C)`))} con ${ext}.`,
        'Son ambientes a los que no llega el aire de ningún equipo: siguen a los de al lado y al exterior.',
        'Si alguno se usa mucho tiempo, considerar un equipo ahí o dejar su puerta abierta hacia un ambiente con aire.',
        'Ver en Clima', openHvac('cool'));

      // ---- Clima, invierno: radiant floor and boiler at the design temperature ----
      const d = HV.design, eq = HV.equip;
      if (!d.ins) add('Calefacción', 'ya', `La losa radiante está sin aislación bajo los caños: ${kw(d.down)} de los ${kw(d.house * 1000)} de diseño se van a la tierra.`,
        'El calor que baja al terreno se paga y no calienta la casa.', 'Poner EPS de 50 mm y banda perimetral bajo el contrapiso (EN 1264-4 pide R ≥ 1,25 m²K/W).', 'Ver en Clima', openHvac('heat'));
      const short = Object.entries(d.rooms).map(([k, v]) => ({ name: HV.roomName[k], lack: v.Q - v.cap, Q: v.Q })).filter(r => r.lack > LIM.floorShort).sort((a, b) => b.lack - a.lack);
      if (short.length) add('Calefacción', 'rev',
        `La losa radiante sola no alcanza en ${join(short.map(r => `${r.name} (le faltan ${n0(r.lack)} W de ${n0(r.Q)})`))} el día más frío de diseño (−5,5 °C): en total ${kw(d.short)}.`,
        'El piso no puede pasar de 29 °C (33 en baños): con mucho vidrio o poca superficie con caños, el ambiente pide más de lo que el piso puede dar.',
        `Prever un apoyo en ${short.length > 1 ? 'esos ambientes' : 'ese ambiente'} (el split en calor), más superficie con caños o vidrios de baja emisividad. No se arregla con una caldera más grande.`,
        'Ver en Clima', openHvac('heat'));
      if (d.quincho && d.quincho.limited) add('Calefacción', 'rev',
        `El quincho pediría agua a ${d.quincho.supplyNeed} °C y la caldera manda ${d.supply} °C (la que necesita la casa): recibe ${kw(d.quincho.up + d.quincho.down)} de los ${kw(d.quincho.upNeed + d.quincho.downNeed)} que harían falta, y su piso queda en ${n1(d.quincho.tf)} °C.`,
        'Con una sola temperatura de ida para toda la casa, la zona que más pide queda corta.',
        'Considerar una ida más alta para la zona del quincho (grupo de mezcla aparte), cerrarlo con vidrio, o aceptar que ahí es un piso tibio.',
        'Ver en Clima', openHvac('heat'));
      const r2 = v => Math.round(v * 100) / 100;
      if (r2(d.house) > d.boiler) add('Calefacción', 'ya', `La caldera de ${d.boiler} kW no alcanza: la casa pide ${n1(d.house, 2)} kW a −5,5 °C.`,
        'Los días más fríos la casa no llegaría a la temperatura pedida.', 'Revisar la potencia de la caldera con el instalador.', 'Ver en Clima', openHvac('heat'));
      else if (r2(d.margin) > d.boiler) add('Calefacción', 'rev', `La caldera de ${d.boiler} kW cubre la demanda (${n1(d.house, 2)} kW) pero sin el margen del 10 % (${n1(d.margin, 2)} kW).`,
        'Sin margen, cualquier pérdida que la estimación no vio deja corta la calefacción.', 'Verificar la potencia con el balance térmico del instalador.', 'Ver en Clima', openHvac('heat'));
      else if (d.boiler / d.margin > LIM.boilerOver) add('Calefacción', 'dato',
        `La caldera presupuestada es de ${d.boiler} kW y la estimación da ${n1(d.margin, 2)} kW con margen (${n1(HV.both, 2)} kW sumando el quincho): es ${n1(d.boiler / d.margin)} veces lo estimado.`,
        `Una caldera más grande no calienta mejor, pero pide más corriente cada vez que enciende (${n1(boilerAmps(eq.boiler))} A por fase) y eso agranda la instalación eléctrica.`,
        'Pedirle al instalador su balance térmico y preguntar si un modelo menor alcanza, o qué otra cosa contempla esa potencia.',
        'Ver en Clima', openHvac('heat'));
      const floorRooms = Object.keys(d.rooms).length + (d.quincho ? 1 : 0);
      if (eq.thermostats < floorRooms) add('Calefacción', 'dato',
        `El presupuesto trae ${eq.thermostats} termostatos de ambiente (central de ${eq.zones} zonas) y hay ${floorRooms} ambientes con losa.`,
        'Los ambientes que comparten termostato no se regulan por separado: uno puede quedar más caliente o más frío que el otro.',
        'Definir con el instalador qué ambientes agrupa cada termostato (por ejemplo, los que tienen sol y uso parecidos).',
        'Ver en Clima', openHvac('heat'));
      const env = HV.envelope;
      if (env.uRoofSummer > env.roofCSummerDark) add('Aislación', 'rev',
        `El techo (U ${n1(env.uRoofSummer, 2)} W/m²K) no llega al nivel C de IRAM 11605 para el verano bajo chapa oscura, que pide ${n1(env.roofCSummerDark, 2)} o menos${env.uRoofSummer <= env.roofCSummer ? ` (sin la corrección por color, ${n1(env.roofCSummer, 2)})` : ''}.`,
        'Por el techo entra buena parte del calor del verano: es lo que más hace trabajar a los aires.',
        'Considerar más aislación sobre el cielorraso o una chapa de color claro.', 'Ver en Clima', openHvac('cool'));
      if (env.uWall > env.wallASummer) add('Aislación', 'dato',
        `Los muros (U ${n1(env.uWall, 2)} W/m²K) quedan en nivel B de IRAM 11605 en verano; el nivel A pide ${n1(env.wallASummer, 2)} o menos.`,
        'Es un nivel intermedio: cumple, sin ser el mejor.', 'Con algo más de aislación exterior se llega al nivel A: consultarlo con el constructor si todavía se está a tiempo.', 'Ver en Clima', openHvac('cool'));

      // ---- Eléctrico ----
      const EL = elecPlan.facts(), ph = a => a.map(v => Math.round(v)).join(' · ');
      if (Math.max(...EL.dFree) > EL.iga) add('Electricidad', Math.max(...EL.dShed) > EL.iga ? 'ya' : 'rev',
        `La demanda de cálculo da ${ph(EL.dFree)} A por fase (${ph(EL.dShed)} A con relé de prioridad) y el interruptor general previsto es de ${EL.iga} A: hasta ${n1(Math.max(...EL.dFree) / EL.iga)} veces más.`,
        'Si la instalación queda chica, la térmica general salta al prender varias cosas juntas; y la potencia que se contrata define la acometida y el medidor.',
        'Lo tienen que resolver el electricista matriculado y la distribuidora: pedir más potencia, redefinir el interruptor general y la acometida, o poner un gestor de cargas que no deje sumar caldera, anafe y aires.',
        'Ver el tablero', openElec('tp_main'));
      const rcd = EL.rcdAmps.map((v, i) => [i + 1, v]).filter(([, v]) => Math.round(v * 10) / 10 > EL.rcdRating);
      if (rcd.length) add('Electricidad', 'rev',
        `Por ${rcd.length > 1 ? 'los diferenciales de las fases' : 'el diferencial de la fase'} ${join(rcd.map(([i, v]) => `L${i} (${n1(v)} A)`))} pasa más corriente que los ${EL.rcdRating} A previstos.`,
        'Un diferencial de calibre menor que su carga se recalienta y dura poco.', 'Que el electricista defina su calibre o reparta los circuitos en más diferenciales.',
        'Ver el tablero', openElec('tp_main'));
      const PEND = 'Pendientes de definir';
      for (const p of EL.pending) add(PEND, 'rev', `${p.title}. ${p.text}.`,
        'Figura sin definir en el plano eléctrico: mientras no se decida, el plano solo reserva el lugar.', 'Definirlo con el electricista antes de cerrar el tablero.', 'Ver su ficha', openElec(p.id));

      // ---- Agua ----
      const AG = aguaPlan.facts(), P = AG.pump, W = AG.dhw;
      if (!P.okPump) add('Agua', P.req - P.hAv > LIM.pumpM ? 'ya' : 'rev', `La bomba ${P.req - P.hAv > LIM.pumpM ? 'no alcanza' : 'queda justa'} en el uso de todos los días (2 duchas y una canilla): hacen falta ${n1(P.req)} m de presión y da ${n1(P.hAv)} m (faltan ${n1(P.req - P.hAv, 2)} m).`,
        'Con dos duchas abiertas el agua sale con poca presión en la más lejana.', 'Elegir la bomba con su curva real: un escalón más de potencia o cañería de impulsión más gruesa.', 'Ver en Sanitaria', openAgua(''));
      else if (P.tight) add('Agua', 'rev', `La bomba alcanza justo en el uso de todos los días: sobran ${n1(P.hAv - P.req)} m de presión.`,
        'Con tan poco resto, una flor de ducha más exigente o un filtro sucio ya se notan.', 'Verificar con la curva de la bomba que se compre.', 'Ver en Sanitaria', openAgua(''));
      if (!P.okNorm) add('Agua', 'rev',
        `Con el caudal que pide la norma (${n0(P.qNorm * 60)} L/min) hacen falta ${n1(P.reqN)} m de presión y la bomba ${P.hN > 0 ? `da ${n1(P.hN)} m` : 'no llega a ese caudal'}.`,
        'La norma supone varios artefactos abiertos a la vez; es lo que revisa quien firma la instalación.', 'Para cumplir: impulsión de mayor diámetro y una bomba más grande; lo define el sanitarista.',
        'Ver en Sanitaria', openAgua(''));
      if (W.waitS >= LIM.waitS[0]) add('Agua caliente', W.waitS > LIM.waitS[1] ? 'rev' : 'dato',
        `En la ducha más lejana hay que dejar correr ${n1(W.waitL)} L (unos ${n0(W.waitS)} s) hasta que llega el agua caliente: el caño tiene ${n1(W.waitM)} m.`,
        'Es agua y tiempo que se pierden cada vez que se abre la canilla.', 'Considerar un retorno con recirculadora, o acercar el termotanque a ese baño.', 'Ver en Sanitaria', openAgua('lavadero'));
      if (W.showerMinEach < LIM.showerMin) add('Agua caliente', W.showerMin < LIM.showerMin ? 'ya' : 'rev',
        `El termotanque de ${AG.heater.nominalL} L rinde ${AG.heater.v40L} L de agua tibia: unos ${n0(W.showerMin)} min de ducha, o ${n0(W.showerMinEach)} min cada una si se usan ${W.showers} a la vez. Después tarda ${AG.heater.firstMin} min para otra ducha y ${hm(W.heatMin)} en recuperarse entero.`,
        'Si se termina el agua caliente hay que esperar: con visitas o duchas seguidas se nota.', 'Ver con el instalador si conviene un termotanque de más litros o más potencia, o escalonar las duchas.',
        'Ver en Sanitaria', openAgua('lavadero'));
      if (!AG.heaterFits) add('Agua caliente', 'ya', `El termotanque presupuestado (${n1(AG.heater.w, 2)} × ${n1(AG.heater.d, 2)} × ${n1(AG.heater.h, 2)} m) no entra en el módulo técnico dibujado.`,
        'Si no entra, cambia el mueble o cambia el lugar del equipo.', 'Revisar medidas con el instalador y el carpintero.', 'Ver en Sanitaria', openAgua('lavadero'));
      if (AG.rad && AG.rad.maxDp > LIM.loopKpa) add('Calefacción', 'rev', `Un circuito de la losa pierde ${n1(AG.rad.maxDp)} kPa, más de los ${LIM.loopKpa} kPa que se toman como tope.`,
        'Un circuito muy largo no recibe el caudal que necesita y ese ambiente calienta menos.', 'Partir ese circuito en dos.', 'Ver en Sanitaria', openAgua(''));
      for (const p of AG.pending) add(PEND, 'rev', `${p.title}: ${p.text.replace(/\.$/, '')}.`,
        'Figura como pendiente en el plano sanitario: sin eso, esa parte no está definida.', 'Resolverlo con el profesional que firme la instalación o con la Municipalidad, según el caso.', 'Ver en Sanitaria', openAgua(''));

      // ---- Wi-Fi ----
      const RD = redPlan.facts();
      for (const z of RD.zones) if (z.grade === 'Regular' || z.grade === 'Débil') add('Wi-Fi', 'rev',
        `${z.name.replace('&amp;', 'y')}: la señal en su punto más flojo es ${String(z.dbm).replace('-', '−')} dBm (${z.grade})${RD.ap2 ? '' : ', con el segundo punto de acceso apagado'}.`,
        'Con señal floja las videollamadas y el streaming se cortan aunque el plan de internet sea bueno.',
        `Considerar sumar un punto de acceso por cable en ${z.name.replace('&amp;', 'y')}, o mover el que hay más cerca.`, 'Ver en Red / Wi-Fi', openRed);

      // ---- Solar ----
      const SO = solarPlan.facts();
      if (SO.lost > 0) add('Energía solar', 100 * SO.lost / SO.G > LIM.lostPct ? 'rev' : 'dato',
        `Con inyección cero se pierden ${n0(SO.lost)} kWh por año: el ${n1(100 * SO.lost / SO.G, 0)} % de los ${n0(SO.G)} que podrían generar los ${SO.panels} paneles.`,
        'Es energía que los paneles podrían dar y el inversor recorta porque no tiene a dónde mandarla.',
        'Considerar el trámite de Usuario-Generador con medidor bidireccional, o llevar consumos al mediodía (termotanque, lavarropas, lavavajillas).', 'Ver en Solar', openSolar);
      add('Energía solar', 'dato', `Los paneles cubren el ${n1(100 * SO.cover, 0)} % del consumo del año; los otros ${n0(SO.I)} kWh se toman de la red.`,
        'Da la medida de cuánto baja lo que se le compra a la distribuidora.', 'Comparar con 8, 9 o 10 paneles en el panel Solar.', 'Ver en Solar', openSolar);
      if (SO.stale) add('Energía solar', 'rev', `Las tablas solares de esta opción están ${SO.staleTxt}.`,
        'Los números del año no reflejan todavía la caldera y el termotanque del presupuesto.', 'Tomarlos como orden de magnitud hasta que se recalcule el modelo horario.', 'Ver en Solar', openSolar);

      // Grouped by area in the order the areas first appear; inside an area, the most urgent first
      const order = { ya: 0, rev: 1, dato: 2 }, areas = [...new Set(out.map(r => r.area))];
      return out.map((r, i) => [areas.indexOf(r.area), order[r.sev], i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(x => x[3]);
    }

    // ---- Panel ----
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    let recs = [];
    function refresh() {
      recs = build();
      const cnt = k => recs.filter(r => r.sev === k).length, ya = cnt('ya');
      $('recsCount').textContent = recs.length;
      $('recsCount').classList.toggle('ya', ya > 0);
      btn.setAttribute('aria-label', `Recomendaciones: ${recs.length} puntos para revisar${ya ? `, ${ya} para revisar ya` : ''}`);
      if (hud.hidden) return;
      $('recsSub').textContent = `${recs.length} puntos · ${cnt('ya')} para revisar ya · ${cnt('rev')} conviene revisar · ${cnt('dato')} datos`;
      list.textContent = '';
      for (const area of [...new Set(recs.map(r => r.area))]) {
        const items = recs.filter(r => r.area === area), sec = el('section', 'rc-area'), ul = el('ul');
        sec.append(el('h4', '', `${area} · ${items.length}`), ul);
        for (const r of items) {
          const li = el('li', `rc-item rc-${r.sev}`), go = el('button', '', `${r.label} ›`);
          const line = (b, t) => { const p = el('p'); p.append(el('b', '', b), ` ${t}`); return p; };
          go.type = 'button';
          go.addEventListener('click', r.go);
          li.append(el('span', 'rc-sev', SEV[r.sev]), el('p', 'rc-what', r.text), line('Por qué importa:', r.why), line('Qué considerar:', r.todo), go);
          ul.append(li);
        }
        list.append(sec);
      }
    }

    let active = false;
    function setActive(on) {
      on = !!on;
      if (active === on) return;
      if (on) closeOverlays(recsPanel);
      active = on;
      hud.hidden = !on;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on);
      if (!on) return;
      if (matchMedia('(max-width: 720px)').matches && !$('panel').classList.contains('collapsed')) $('btnPanelCollapse').click();   // the sheet's header stays in view
      refresh();
      hud.scrollTop = 0;
      $('recsTitle').focus();
    }
    btn.addEventListener('click', () => setActive(!active));
    $('recsClose').addEventListener('click', () => { setActive(false); btn.focus(); });
    hud.addEventListener('keydown', e => { if (e.key === 'Escape') { setActive(false); btn.focus(); } });
    $('reset').addEventListener('click', () => setActive(false));
    // A change in any panel (panels count, EPS, access point, reserve option...) moves the list: recount once things settle
    let timer = 0;
    for (const type of ['change', 'click']) document.addEventListener(type, e => {
      if (!e.target.closest || !e.target.closest('#hvacHud, #elecHud, #redHud, #aguaHud, #solarHud')) return;
      clearTimeout(timer);
      timer = setTimeout(refresh, 600);
    });
    const api = { setActive, isActive: () => active, refresh };
    window.__casaRecs = () => build().map(({ area, sev, text, why, todo }) => ({ area, sev, text, why, todo }));
    return api;
  })();
  recsPanel.refresh();                              // the dock button shows the count from the start
