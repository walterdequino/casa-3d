  // ---- "Recomendaciones": what the model suggests reviewing, in plain words, computed live from the other panels ----
  // Every rule reads values the modules expose through facts() (32-hvac, 33-elec, 33b-agua, 33c-solar, 33d-red) and compares
  // them with a limit; no verdict is typed here and no rule names a room, so another house gives another list. Thresholds
  // that are this viewer's own criterion (not a norm) are in LIM and are said as such in the text. No money anywhere.
  // Each item: area, severity (ya / rev / dato), what was detected with its number, why it matters, what to consider and
  // a button that opens the panel it comes from. window.__casaRecs() returns the list for automatic checks, and summary()
  // its counts for window.__casaSummary (33e-fan.js).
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
      pumpM: 2,           // m of head a pump may fall short by and still be "rev", not "ya" (the sanitary plan's band for "justa")
      loopKpa: 25,        // kPa per radiant loop (the sanitary plan's limit)
      lostPct: 5,         // % of the solar generation curtailed by zero export
      segCover: 90,       // % of the strip 1 m around the house the cameras should see (criterion of this viewer)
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
      const out = [], r2 = v => Math.round(v * 100) / 100, PEND = 'Pendientes de definir';
      const add = (area, sev, text, why, todo, label, go) => out.push({ area, sev, text, why, todo, label, go });
      // One layer's rules: an exception in its facts() or in a rule leaves a line in the list instead of stopping the viewer
      const layer = (area, rules) => {
        try { rules(); } catch (e) {
          console.warn(`Recomendaciones: no se pudo calcular «${area}»`, e);
          add(area, 'err', 'No se pudo calcular esta sección.');
        }
      };

      // ---- Clima, verano: design day, every split on ----
      layer('Clima y calefacción', () => {
        const HV = hvacSim.facts(), ext = `${n1(HV.cool.ext)} °C afuera`, tDes = `${n1(HV.tDesign).replace('-', '−')} °C`;
        for (const r of HV.cool.rooms) {
          if (!r.unit || r.temp <= r.set + LIM.overSet) continue;
          const what = `${r.name}: con ${ext} y todos los aires prendidos queda en ${n1(r.temp)} °C, y el equipo pide ${n1(r.set, 0)} °C. El split de ${n0(r.unit.fg)} frigorías ${r.unit.full ? 'trabaja al máximo y no llega' : 'no alcanza a bajarlo'}`;
          // Over its setpoint but under the comfort ceiling: worth knowing, not a reason for more equipment
          if (r.temp <= LIM.hot) add('Clima · verano', 'dato',
            `${what} a ese valor, pero el ambiente sigue por debajo de los ${n1(LIM.hot)} °C que este visor toma como techo de confort (criterio propio, no una norma).`,
            'El día más caluroso de diseño el equipo trabaja sin parar y no llega a la temperatura pedida, aunque el ambiente queda confortable.',
            'No hace falta otro equipo por esto. Para acercarse a la temperatura pedida ayuda la sombra por fuera en sus ventanas (cortina exterior, parasol).',
            'Ver en Clima', openHvac('cool'));
          else add('Clima · verano', r.temp > LIM.hot + 2 ? 'ya' : 'rev', `${what}.`,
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
          'El calor que baja al terreno se pierde y no calienta la casa.', 'Poner EPS de 50 mm y banda perimetral bajo el contrapiso (EN 1264-4 pide R ≥ 1,25 m²K/W).', 'Ver en Clima', openHvac('heat'));
        const short = Object.entries(d.rooms).map(([k, v]) => ({ name: HV.roomName[k], lack: v.Q - v.cap, Q: v.Q })).filter(r => r.lack > LIM.floorShort).sort((a, b) => b.lack - a.lack);
        if (short.length) add('Calefacción', 'rev',
          `La losa radiante sola no alcanza en ${join(short.map(r => `${r.name} (le faltan ${n0(r.lack)} W de ${n0(r.Q)})`))} el día más frío de diseño (${tDes}): en total ${kw(d.short)}.`,
          'El piso no puede pasar de 29 °C (33 en baños): con mucho vidrio o poca superficie con caños, el ambiente pide más de lo que el piso puede dar.',
          `Prever un apoyo en ${short.length > 1 ? 'esos ambientes' : 'ese ambiente'} (el split en calor), más superficie con caños o vidrios de baja emisividad. No se arregla con una caldera más grande.`,
          'Ver en Clima', openHvac('heat'));
        if (d.quincho && d.quincho.limited) add('Calefacción', 'rev',
          `El quincho pediría agua a ${d.quincho.supplyNeed} °C y la caldera manda ${d.supply} °C (la que necesita la casa): recibe ${kw(d.quincho.up + d.quincho.down)} de los ${kw(d.quincho.upNeed + d.quincho.downNeed)} que harían falta, y su piso queda en ${n1(d.quincho.tf)} °C.`,
          'Con una sola temperatura de ida para toda la casa, la zona que más pide queda corta.',
          'Considerar una ida más alta para la zona del quincho (grupo de mezcla aparte), cerrarlo con vidrio, o aceptar que ahí es un piso tibio.',
          'Ver en Clima', openHvac('heat'));
        if (r2(d.house) > d.boiler) add('Calefacción', 'ya', `La caldera de ${d.boiler} kW no alcanza: la casa pide ${n1(d.house, 2)} kW a ${tDes}.`,
          'Los días más fríos la casa no llegaría a la temperatura pedida.', 'Revisar la potencia de la caldera con el instalador.', 'Ver en Clima', openHvac('heat'));
        else if (r2(d.margin) > d.boiler) add('Calefacción', 'rev', `La caldera de ${d.boiler} kW cubre la demanda (${n1(d.house, 2)} kW) pero sin el margen del 10 % (${n1(d.margin, 2)} kW).`,
          'Sin margen, cualquier pérdida que la estimación no vio deja corta la calefacción.', 'Verificar la potencia con el balance térmico del instalador.', 'Ver en Clima', openHvac('heat'));
        else if (d.boiler / d.margin > LIM.boilerOver) add('Calefacción', 'dato',
          `La caldera que propone el instalador es de ${d.boiler} kW y la estimación da ${n1(d.margin, 2)} kW con margen (${n1(HV.both, 2)} kW sumando el quincho): es ${n1(d.boiler / d.margin)} veces lo estimado.`,
          `Una caldera más grande no calienta mejor, pero pide más corriente cada vez que enciende (${n1(boilerAmps(eq.boiler))} A por fase) y eso agranda la instalación eléctrica.`,
          'Pedirle al instalador su balance térmico y preguntar si un modelo menor alcanza, o qué otra cosa contempla esa potencia.',
          'Ver en Clima', openHvac('heat'));
        const floorRooms = Object.keys(d.rooms).length + (d.quincho ? 1 : 0);
        if (eq.thermostats < floorRooms) add('Calefacción', 'dato',
          `La propuesta del instalador trae ${eq.thermostats} termostatos de ambiente (central de ${eq.zones} zonas) y hay ${floorRooms} ambientes con losa.`,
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
      });

      // ---- Eléctrico ----
      layer('Electricidad', () => {
        const EL = elecPlan.facts(), ph = a => a.map(v => Math.round(v)).join(' · ');
        if (Math.max(...EL.dFree) > EL.iga) add('Electricidad', Math.max(...EL.dShed) > EL.iga ? 'ya' : 'rev',
          `La demanda de cálculo da ${ph(EL.dFree)} A por fase (${ph(EL.dShed)} A con relé de prioridad) y el interruptor general supuesto (sin definir) es de ${EL.iga} A: hasta ${n1(Math.max(...EL.dFree) / EL.iga)} veces ese valor.`,
          'Si la instalación queda chica, la térmica general salta al prender varias cosas juntas; y la potencia que se pide a la distribuidora define la acometida y el medidor.',
          'Lo tienen que resolver el electricista matriculado y la distribuidora: pedir más potencia, redefinir el interruptor general y la acometida, o poner un gestor de cargas que no deje sumar caldera, anafe y aires.',
          'Ver el tablero', openElec('tp_main'));
        const rcd = EL.rcdAmps.map((v, i) => [i + 1, v]).filter(([, v]) => Math.round(v * 10) / 10 > EL.rcdRating);
        if (rcd.length) add('Electricidad', 'rev',
          `Por ${rcd.length > 1 ? 'los diferenciales de las fases' : 'el diferencial de la fase'} ${join(rcd.map(([i, v]) => `L${i} (${n1(v)} A)`))} pasa más corriente que los ${EL.rcdRating} A supuestos.`,
          'Un diferencial de calibre menor que su carga se recalienta y dura poco.', 'Que el electricista defina su calibre o reparta los circuitos en más diferenciales.',
          'Ver el tablero', openElec('tp_main'));
        const luzOver = EL.luz ? EL.luz.circuits.filter(c => c.bocas > EL.luz.max) : [];
        if (luzOver.length || (EL.luz && EL.luz.unassigned)) add('Electricidad', 'rev',
          [luzOver.length ? `${join(luzOver.map(c => `${c.id} tiene ${c.bocas} bocas de luz`))} y el máximo por circuito de iluminación es ${EL.luz.max}` : '',
            EL.luz.unassigned ? `${EL.luz.unassigned} bocas de luz no tienen circuito asignado` : ''].filter(Boolean).join('; ') + '.',
          'Un circuito con más bocas de las que admite la norma no se puede certificar.', 'Que el electricista reparta las bocas en más circuitos de iluminación.', 'Ver el tablero', openElec('tp_main'));
        if (EL.tp && EL.tp.modules > EL.tp.prev) add('Electricidad', 'dato',
          `Con ${EL.tp.circuits} circuitos el tablero principal ocupa ${EL.tp.used} módulos y, con el 20 % de reserva que pide la norma, necesita un gabinete de ${EL.tp.modules}: uno de ${EL.tp.prev} ya no alcanza.`,
          'El tamaño del gabinete define el hueco en el muro del lavadero.', 'Confirmar el gabinete con el electricista, o si la iluminación pasa a un tablero seccional.', 'Ver el tablero', openElec('tp_main'));
        for (const p of EL.pending) add(PEND, 'rev', `${p.title}. ${p.text}.`,
          'Figura sin definir en el plano eléctrico: mientras no se decida, el plano solo reserva el lugar.', 'Definirlo con el electricista antes de cerrar el tablero.', 'Ver su ficha', openElec(p.id));
      });

      // ---- Agua ----
      layer('Agua', () => {
        const AG = aguaPlan.facts(), P = AG.pump, W = AG.dhw;
        if (!P.okPump) add('Agua', P.req - P.hAv > LIM.pumpM ? 'ya' : 'rev', `La bomba no alcanza en el uso de todos los días (2 duchas y una canilla): hacen falta ${n1(P.req, 2)} m de presión y da ${n1(P.hAv, 2)} m (faltan ${n1(r2(P.req) - r2(P.hAv), 2)} m).`,
          'Con dos duchas abiertas el agua sale con poca presión en la más lejana.', 'Elegir la bomba con su curva real: un escalón más de potencia o cañería de impulsión más gruesa.', 'Ver en Sanitaria', openAgua(''));
        else if (P.tight) add('Agua', 'rev', `La bomba alcanza justo en el uso de todos los días: sobran ${n1(r2(P.hAv) - r2(P.req), 2)} m de presión.`,
          'Con tan poco resto, una flor de ducha más exigente o un filtro sucio ya se notan.', 'Verificar con la curva de la bomba que se elija.', 'Ver en Sanitaria', openAgua(''));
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
        if (!AG.heaterFits) add('Agua caliente', 'ya', `El termotanque que propone el instalador (${n1(AG.heater.w, 2)} × ${n1(AG.heater.d, 2)} × ${n1(AG.heater.h, 2)} m) no entra en el módulo técnico dibujado.`,
          'Si no entra, cambia el mueble o cambia el lugar del equipo.', 'Revisar medidas con el instalador y el carpintero.', 'Ver en Sanitaria', openAgua('lavadero'));
        if (AG.rad && AG.rad.maxDp > LIM.loopKpa) add('Calefacción', 'rev', `Un circuito de la losa pierde ${n1(AG.rad.maxDp)} kPa, más de los ${LIM.loopKpa} kPa que se toman como tope.`,
          'Un circuito muy largo no recibe el caudal que necesita y ese ambiente calienta menos.', 'Partir ese circuito en dos.', 'Ver en Sanitaria', openAgua(''));
        for (const p of AG.pending) add(PEND, 'rev', `${p.title}: ${p.text.replace(/\.$/, '')}.`,
          'Figura como pendiente en el plano sanitario: sin eso, esa parte no está definida.', 'Resolverlo con el profesional que firme la instalación o con la Municipalidad, según el caso.', 'Ver en Sanitaria', openAgua(''));
      });

      // ---- Wi-Fi ----
      layer('Wi-Fi', () => {
        const RD = redPlan.facts();
        for (const z of RD.zones) if (z.grade === 'Regular' || z.grade === 'Débil') add('Wi-Fi', 'rev',
          `${z.name.replace('&amp;', 'y')}: la señal que recibe el 90 % del piso es de ${String(z.p10).replace('-', '−')} dBm (${z.grade})${RD.ap2 ? '' : ', con el segundo punto de acceso apagado'}.`,
          'Con señal floja las videollamadas y el streaming se cortan aunque el plan de internet sea bueno.',
          `Considerar sumar un punto de acceso por cable en ${z.name.replace('&amp;', 'y')}, o mover el que hay más cerca.`, 'Ver en Red / Wi-Fi', openRed);
      });

      // ---- Solar ----
      layer('Energía solar', () => {
        const SO = solarPlan.facts();
        if (SO.lost > 0) add('Energía solar', 100 * SO.lost / SO.G > LIM.lostPct ? 'rev' : 'dato',
          `Con inyección cero se pierden ${n0(SO.lost)} kWh por año: el ${n1(100 * SO.lost / SO.G, 0)} % de los ${n0(SO.G)} que podrían generar los ${SO.panels} paneles.`,
          'Es energía que los paneles podrían dar y el inversor recorta porque no tiene a dónde mandarla.',
          'Considerar el trámite de Usuario-Generador con medidor bidireccional, o llevar consumos al mediodía (termotanque, lavarropas, lavavajillas).', 'Ver en Solar', openSolar);
        add('Energía solar', 'dato', `Los paneles cubren el ${n1(100 * SO.cover, 0)} % del consumo del año; los otros ${n0(SO.I)} kWh se toman de la red.`,
          'Da la medida de cuánta energía se sigue tomando de la red cada año.', 'Comparar con 8, 9 o 10 paneles en el panel Solar.', 'Ver en Solar', openSolar);
        if (SO.stale) add('Energía solar', 'rev', `Las tablas solares de esta opción están ${SO.staleTxt}.`,
          'Los números del año no reflejan todavía la caldera y el termotanque que propone el instalador.', 'Tomarlos como orden de magnitud hasta que se recalcule el modelo horario.', 'Ver en Solar', openSolar);
      });

      // ---- Puertas: what each leaf meets on its way to 90° (29b-doors.js), with the walls and furniture as modelled ----
      layer('Puertas', () => {
        const DO = doorFacts(), seen = new Set(), openDoor = idx => () => showInspector(OPENING_PICK[idx], OPENING_PICK[idx].userData.info, true);
        const guess = c => (c.assumed ? ' Su sentido de apertura es supuesto: el plano no lo dibuja.' : '');
        const rough = 'Es un chequeo orientativo con el volumen de cada mueble del modelo: no cuenta picaportes ni zócalos.';
        for (const c of DO.clashes) {
          if (c.kind !== 'puerta') add('Puertas', 'rev', c.text + guess(c),
            'Una puerta que no abre del todo deja menos paso y termina golpeando lo que tiene al lado.',
            `Considerar mover o achicar eso con lo que choca, o cambiar la bisagra de lado o el sentido de apertura: se prueba desde la ficha de la puerta. ${rough}`,
            'Ver la puerta', openDoor(c.idx));
          else if (!seen.has(`${c.withIdx}-${c.idx}`)) {            // each pair once
            seen.add(`${c.idx}-${c.withIdx}`);
            add('Puertas', 'dato', c.text + guess(c),
              'Si una queda abierta, la otra pega contra ella: molesta en los lugares de mucho paso.',
              `Si molesta, considerar cambiar la bisagra de lado o el sentido de una de las dos: se prueba desde la ficha de la puerta. ${rough}`,
              'Ver la puerta', openDoor(c.idx));
          }
        }
        if (!DO.clashes.length) add('Puertas', 'dato',
          `No se detectó ningún choque: las ${DO.hinged} puertas de abrir llegan a abrirse del todo sin tocar muros, muebles ni otra puerta.${DO.assumed ? ` En ${DO.assumed} de ellas el sentido de apertura es supuesto (el plano no lo dibuja).` : ''}`,
          'Una puerta que pega contra un mueble o contra otra puerta suele descubrirse recién en la obra, cuando ya es difícil cambiarla.',
          `${rough} Si cambia un mueble o el lado de una bisagra, conviene volver a mirarlo.`,
          'Ver los barridos', () => { if (!$('doorSweeps').checked) $('doorSweeps').click(); });
      });

      // ---- Seguridad: the proposal's cameras, sensors and panel (33h-seguridad.js), with the cameras of its current choice
      // (outside, inside or both). segPlan is declared after this file, with var: while the page loads it is still
      // undefined, the layer is skipped and the 'casa:seg-change' 33h fires once built refreshes the list ----
      layer('Seguridad', () => {
        if (!segPlan) return;
        const SG = segPlan.facts(), openSeg = id => () => segPlan.open(id), S = 'Seguridad';
        const from = SG.ext && SG.int ? ' ni desde afuera ni desde adentro' : SG.ext ? ' desde afuera' : ' desde adentro';
        const doors = SG.openings.filter(o => o.door && !o.cams.length), wins = SG.openings.filter(o => !o.door && !o.cams.length);
        if (doors.length) add(S, 'rev',
          `${join(doors.map(o => o.label))}: ${doors.length > 1 ? 'son puertas exteriores que ninguna cámara de la propuesta ve' : 'es una puerta exterior que ninguna cámara de la propuesta ve'}${from}.`,
          'Por las puertas se entra y se sale: sin cámara no queda imagen de quién lo hizo, aunque la alarma avise.',
          'Considerar girar o sumar una cámara que la vea, o aceptar que la vigila solo su contacto magnético.',
          'Ver en Seguridad', openSeg(doors[0].id));
        if (!SG.ext) add(S, 'dato',
          `Sin cámaras exteriores (elegido «Solo interiores»): ninguna cámara ve la franja a 1 m alrededor de la casa (${n0(SG.ringM)} m)${wins.length ? ` ni ${wins.length > 1 ? `${wins.length} ventanas exteriores` : 'una ventana exterior'} (${join(wins.map(o => o.label))})` : ''}.`,
          'Las cámaras interiores graban a quien ya entró; de quien se acerca o fuerza una abertura no queda imagen, aunque la alarma avise al abrirla o romper el vidrio.',
          'Si se quiere imagen de afuera, elegir «Ambas» o «Solo exteriores» en Seguridad.',
          'Ver en Seguridad', openSeg());
        else if (SG.blind.length || wins.length) {
          const tot = SG.blind.reduce((s, b) => s + b.len, 0), big = SG.blind[0], low = SG.cover.det < LIM.segCover;
          add(S, low ? 'rev' : 'dato',
            `Las cámaras ven el ${n1(SG.cover.det, 0)} % de una franja a 1 m alrededor de la casa (${n0(SG.ringM)} m)${low ? `, menos del ${LIM.segCover} % que este visor toma como meta (criterio propio, no una norma)` : ''}.`
            + (big ? ` Quedan ${SG.blind.length} ${SG.blind.length > 1 ? 'tramos ciegos' : 'tramo ciego'} que suman ${n1(tot)} m; el mayor, de ${n1(big.len)} m, junto a ${big.near}.` : '')
            + (wins.length ? ` ${wins.length > 1 ? `${wins.length} ventanas exteriores no las ve` : 'Una ventana exterior no la ve'} ninguna cámara: ${join(wins.map(o => o.label))}.` : ''),
            'Por donde ninguna cámara mira, alguien puede llegar a una ventana sin quedar grabado; la alarma igual avisa si la abre o rompe el vidrio.',
            'Mirar los tramos en rojo del plano: a veces alcanza con girar una cámara; si no, sumar una. Árboles, autos y muebles, que el cálculo no cuenta, pueden tapar más.',
            'Ver en Seguridad', openSeg());
        }
        const R = SG.rack;
        if (!R.ok) add(S, 'rev',
          `Red y Seguridad, bocas y puertos: con ${R.cams} cámaras llegan ${R.jacks} cables Cat6A al rack y hay ${R.poePorts} equipos PoE (cámaras, AP y videoportero) que piden hasta ${n0(R.poeW)} W. `
            + `Lo previsto, un switch de ${R.have.sw} puertos PoE+ y un patch panel de ${R.have.patch}, no alcanza: con ${R.spare} libres de reserva hacen falta un patch panel de ${R.patch} bocas y un switch de ${R.sw} puertos con ${R.poeNeed} PoE o más.`,
          'Un cable sin boca en el patch panel queda suelto, y una cámara sin puerto PoE necesita su propia fuente y un enchufe al lado.',
          'Elegir el switch y el patch panel con esta cuenta, o un grabador (NVR) con puertos PoE propios para las cámaras. Con las fichas de los equipos, confirmar la potencia PoE total.',
          'Ver en Red / Wi-Fi', openRed);
        const B = SG.backup;
        add(S, B.ups ? 'dato' : 'rev',
          `Con un corte de luz la central de alarma sigue ~${n0(B.hours)} h con su batería (cálculo con consumos y batería supuestos), pero las cámaras, el grabador y el switch dependen de la UPS del rack, cuya capacidad no está definida${B.tcc ? '; el Tablero de Cargas Críticas del plano eléctrico también es una propuesta sin definir' : ''}.`,
          'Si se corta la luz, las cámaras sin respaldo dejan de grabar justo cuando más hacen falta.',
          'Elegir la UPS sumando el consumo del grabador, el switch y las cámaras según sus fichas, o llevarlos a la salida de respaldo del inversor si se arma ese tablero.',
          'Ver en Seguridad', openSeg('seg_central'));
        if (SG.privacy.length) add(S, 'dato',
          `${SG.privacyTxt[0].toUpperCase()}${SG.privacyTxt.slice(1)}. En el plano su cobertura se corta en ese límite.`,
          'Grabar la propiedad vecina o la vía pública más de lo que permiten las normas locales puede traer reclamos.',
          'Al instalarlas, configurar máscaras de privacidad en cada cámara o en el grabador y ajustar su ángulo.',
          'Ver en Seguridad', openSeg(SG.privacy[0].id));
        if (SG.int) add(S, 'dato',
          `Las ${SG.inCams} cámaras interiores (propuesta) ven del piso ${join(SG.inRooms.map(r => `${r.name} (${n0(r.pct)} %)`))}, con las puertas cerradas; ninguna está en dormitorios, baños, vestidor ni oficinas.`,
          'Graban la vida diaria de la casa: a quienes viven, trabajan o la visitan.',
          'Avisarles que están y, si el equipo lo permite, que graben solo con la alarma armada. Con una puerta abierta, revisar que no se vea hacia adentro de otro ambiente.',
          'Ver en Seguridad', openSeg(SG.inIds[0]));
      });

      // Grouped by area in the order the areas first appear; inside an area, the most urgent first
      const order = { ya: 0, rev: 1, dato: 2, err: 3 }, areas = [...new Set(out.map(r => r.area))];
      return out.map((r, i) => [areas.indexOf(r.area), order[r.sev], i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(x => x[3]);
    }

    // ---- Panel ----
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    let recs = [];
    function refresh() {
      recs = build();
      const cnt = k => recs.filter(r => r.sev === k).length, ya = cnt('ya');
      $('recsYa').textContent = ya || '';             // the red badge: only what is "Revisar ya"; the rest in the neutral one
      $('recsCount').textContent = recs.length - ya || '';
      btn.setAttribute('aria-label', `Recomendaciones: ${recs.length} puntos${ya ? `, ${ya} para revisar ya` : ''}`);
      if (hud.hidden) return;
      $('recsTally').textContent = `${recs.length} puntos · ${ya} para revisar ya · ${cnt('rev')} conviene revisar · ${cnt('dato')} datos`;
      list.textContent = '';
      for (const area of [...new Set(recs.map(r => r.area))]) {
        const items = recs.filter(r => r.area === area), sec = el('section', 'rc-area'), ul = el('ul');
        sec.append(el('h4', '', `${area} · ${items.length}`), ul);
        for (const r of items) {
          if (r.sev === 'err') { ul.append(el('li', 'rc-item', r.text)); continue; }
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
    $('reset').addEventListener('click', () => setActive(false), true);   // capture, like the plan layers: before reset() (31)
    // A change in any panel (panels count, EPS, access point, reserve option...) moves the list: recount once things settle
    let timer = 0;
    addEventListener('casa:seg-change', refresh);   // the camera choice in Seguridad (33h): also once when it is built
    for (const type of ['change', 'click']) document.addEventListener(type, e => {
      if (!e.target.closest || !e.target.closest('#hvacHud, #elecHud, #redHud, #aguaHud, #solarHud')) return;
      clearTimeout(timer);
      timer = setTimeout(refresh, 600);
    });
    // Printed sheet: only the list (styles.css, @media print), under the full disclaimer, the date and the page's own title
    $('recsPrint').addEventListener('click', () => {
      const head = $('recsPrintHead'), root = document.documentElement;
      head.textContent = '';
      head.append(el('h1', '', `Recomendaciones · ${document.title}`),
        el('p', '', `${new Date().toLocaleDateString('es-AR', { dateStyle: 'long' })} · ${$('recsTally').textContent}`), el('p', '', AVISO.full), el('p', '', hud.dataset.aviso));
      root.classList.add('rc-printing');
      addEventListener('afterprint', () => root.classList.remove('rc-printing'), { once: true });
      window.print();
    });
    // Counts by severity and by area, for window.__casaSummary: a list that changes shows up in the automatic check
    const summary = () => {
      const all = build(), cnt = k => all.filter(r => r.sev === k).length, recsArea = {};
      for (const r of all) recsArea[r.area] = (recsArea[r.area] || 0) + 1;
      return { recsTotal: all.length, recsYa: cnt('ya'), recsRev: cnt('rev'), recsDato: cnt('dato'), recsErr: cnt('err'), recsArea };
    };
    const api = { setActive, isActive: () => active, refresh, summary };
    window.__casaRecs = () => build().map(({ area, sev, text, why, todo }) => ({ area, sev, text, why, todo }));
    return api;
  })();
  try { recsPanel.refresh(); }                      // the dock button shows the count from the start
  catch (e) { console.warn('Recomendaciones: no se pudo calcular la lista', e); }
