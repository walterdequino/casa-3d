  // ---- Tour mode: scripted camera tour for the promo video (#tour, #tour=vertical, #tour=feed, #tour=horizontal:short) ----------
  // Plays once in real time in a normal browser (record it with OBS) and exposes window.__tour = { duration, captions,
  // ready, seek(t) } so tools/tour.py can render any time t exactly. Menu, dock and panels are hidden; captions, the
  // render photos, the solar chart and recommendations card and the closing card are drawn here. Copy and timings live in TOUR.
  // live: the same tour played inside the viewer («▶ Recorrido guiado»): it keeps the visitor's quality mode, shows no
  // sales line and ends at the first touch, click, key or Back, giving back the view it started from (stop()).
  let stopTour = null;                             // the running live tour's stop()
  backLayers.unshift([() => !!stopTour, () => stopTour()]);   // the phone's Back button leaves it (30)
  const tourMode = (m, live = false) => {
    const TOUR = {
      cta: 'Probá la demo',                        // closing card, under its title: no brand and no contact data
      // shots: [from s, to s, shot from SHOTS below]; each shot's camera path stretches to its span. A gap before a shot
      //   (a photo block covers it) holds that shot's first frame.
      // photos: [from s, to s, [[top, bottom], ...]] realistic renders of the gallery ('room key:variant'), full frame with
      //   a slow zoom and crossfades (XF). Portrait stacks each pair, landscape shows the same list one by one. A block
      //   fades in over the shot that ends XF after its start and out over the shot that starts XF before its end.
      //   The video opens on the photos: the first block starts at -XF, so its first photo is fully there at t = 0.
      // captions: [from s, to s, text], faded in and out inside the span; over the 'end' shot it is the card's title.
      //   No figures of this house in them: they say what the viewer does. tools/tour.py takes its covers from the
      //   middle of captions 1, 0 and the one before last: keep those moments clear of a crossfade.
      short: {                                     // ~50 s reel: #tour=vertical or #tour=feed (or #tour=horizontal:short)
        shots: [[15.5, 21, 'walk'], [21, 25, 'sun'], [25, 27.5, 'elec'], [27.5, 30, 'agua'], [30, 32.5, 'red'], [32.5, 35.5, 'seg'],
                [35.5, 38, 'thermal'], [38, 42, 'solar'], [42, 46, 'recs'], [46, 50, 'end']],
        photos: [[-0.5, 16, [['estar:1', 'comedor:1'], ['cocina:1', 'dormitorio:1'], ['quincho:2', 'comedor:3'], ['quincho:3', 'dormitorio:3']]]],
        captions: [
          [0, 2.3, 'Tu casa, antes de construirla'],
          [2.3, 8, 'Imágenes realistas de cada ambiente'],
          [8, 16, 'De día y de noche'],
          [16, 21, 'Entrá y caminá cada ambiente'],
          [21, 25, 'Un día de sol, con sus sombras'],
          [25, 30, 'Eléctrica, sanitaria y losa radiante'],
          [30, 32.5, 'Red y Wi-Fi en cada ambiente'],
          [32.5, 35.5, 'Seguridad: qué ve cada cámara'],
          [35.5, 42, 'Confort térmico y energía solar'],
          [42, 46, 'Y qué conviene revisar antes de construir'],
          [46, 50, 'Tu casa, antes de construirla'],
        ],
      },
      long: {                                      // ~91 s: #tour or #tour=horizontal (or #tour=vertical:long)
        shots: [[23.5, 27.5, 'plan'], [27.5, 30.5, 'approach'], [30.5, 38, 'walk'], [38, 41.5, 'sunWinter'], [41.5, 46, 'sun'],
                [46, 49.5, 'elec'], [49.5, 53, 'agua'], [53, 56.5, 'red'], [56.5, 60, 'seg'], [60, 62.2, 'thermalWinter'],
                [62.2, 64.4, 'thermal'], [64.4, 67, 'fan'], [67, 71.5, 'solar'], [71.5, 75.5, 'recs'], [75.5, 79.5, 'wall'], [86.5, 90.5, 'end']],
        photos: [
          [-0.5, 24, [['estar:1', 'comedor:1'], ['cocina:1', 'dormitorio:1'], ['quincho:2', 'estar:2'], ['comedor:2', 'cocina:2'], ['vestidor:1', 'bano_ppal:2']]],
          [79, 87, [['comedor:3', 'quincho:3'], ['cocina:3', 'dormitorio:3']]],
        ],
        captions: [
          [0, 3, 'Tu casa, antes de construirla'],
          [3, 12, 'Imágenes realistas de cada ambiente'],
          [12, 24, 'Compará estilos y materiales'],
          [24, 27.5, 'A partir de tus planos y tu terreno'],
          [27.5, 30.5, 'Desde el celu, sin instalar nada'],
          [30.5, 38, 'Recorrela en primera persona'],
          [38, 41.5, 'Cómo entra el sol todo el año'],
          [41.5, 46, 'Un día de sol, de la mañana a la noche'],
          [46, 49.5, 'Eléctrica: bocas y circuitos'],
          [49.5, 53, 'Agua, cloaca, pluvial y losa radiante'],
          [53, 56.5, 'Red y Wi-Fi: probá dónde va cada punto'],
          [56.5, 60, 'Cámaras y alarma: movelas y mirá qué ven'],
          [60, 64.4, 'Confort térmico en invierno y verano'],
          [64.4, 67, 'Flujo de aire del ventilador de techo'],
          [67, 71.5, 'Paneles solares: generación y consumo'],
          [71.5, 75.5, 'Y qué conviene revisar antes de construir'],
          [75.5, 79.5, 'Cada pared de frente, con cajas y caños'],
          [79.5, 85.5, 'Y de noche, con cada luz encendida'],
          [86.5, 90.5, 'Tu casa, antes de construirla'],
        ],
      },
      clima: {                                     // 20 s: drag AC splits to another wall and watch airflow + thermal map react
        shots: [[0, 9.5, 'acDrag'], [9.5, 16.5, 'acRoom'], [16.5, 20, 'end']],
        captions: [
          [0, 4.5, 'Mové el aire a otra pared'],
          [4.5, 9.5, 'El flujo y el mapa cambian'],
          [9.5, 16.5, 'Probalo en cada ambiente'],
          [16.5, 20, 'Tu casa, antes de construirla'],
        ],
      },
      wifi: {                                      // 22 s: move Wi-Fi access points and compare 5 GHz vs 2.4 GHz
        shots: [[0, 11, 'wifiDrag'], [11, 18.5, 'wifiBand'], [18.5, 22, 'end']],
        captions: [
          [0, 5.5, 'Mové cada punto de acceso Wi-Fi'],
          [5.5, 11, 'Mirá cómo cambia la cobertura'],
          [11, 14.3, 'Mapa estimado en 5 GHz'],
          [14.3, 18.5, 'Y comparalo en 2,4 GHz'],
          [18.5, 22, 'Tu casa, antes de construirla'],
        ],
      },
      seguridad: {                                 // 25 s: add, turn, move and remove cameras and motion sensors
        shots: [[0, 8.5, 'segAddTurn'], [8.5, 15, 'segRemove'], [15, 21.5, 'segSensor'], [21.5, 25, 'end']],
        captions: [
          [0, 4, 'Agregá cámaras donde necesites'],
          [4, 8.5, 'Giralas y mirá qué cubren'],
          [8.5, 15, 'Quitá o mové cada cámara'],
          [15, 21.5, 'Sumá y girá sensores interiores'],
          [21.5, 25, 'Tu casa, antes de construirla'],
        ],
      },
      pared: {                                     // 22 s: «Pared por pared» across kitchen, laundry and main bathroom
        shots: [[0, 6.5, 'wallCocina'], [6.5, 12.5, 'wallLavadero'], [12.5, 18.5, 'wallBano'], [18.5, 22, 'end']],
        captions: [
          [0, 6.5, 'Cada pared vista de frente'],
          [6.5, 12.5, 'Cajas, caños y bajadas juntos'],
          [12.5, 18.5, 'Antes de cerrar la pared'],
          [18.5, 22, 'Tu casa, antes de construirla'],
        ],
      },
      preguntas: {                                 // 25 s: «Preguntale a la casa» with live typing and real computed answers
        shots: [[0, 7.5, 'askWifi'], [7.5, 14.5, 'askHeat'], [14.5, 21.5, 'askDoors'], [21.5, 25, 'end']],
        captions: [
          [0, 7.5, 'Preguntale directo a tu casa'],
          [7.5, 14.5, 'Responde con tu modelo 3D'],
          [14.5, 21.5, 'Sin perderte entre tantos planos'],
          [21.5, 25, 'Tu casa, antes de construirla'],
        ],
      },
      terminaciones: {                             // 20 s: live comparison of kitchen fronts, worktop, TV wall and floor
        shots: [[0, 9.5, 'finKitchen'], [9.5, 16.5, 'finLiving'], [16.5, 20, 'end']],
        captions: [
          [0, 3.2, 'Compará terminaciones en vivo'],
          [3.2, 6.4, 'Frentes de fresno y travertino'],
          [6.4, 9.5, 'Laca mate y piso grafito'],
          [9.5, 16.5, 'Muro de TV y pisos'],
          [16.5, 20, 'Tu casa, antes de construirla'],
        ],
      },
      novedades: {                                 // 50 s: all six interactive features in one horizontal showcase
        shots: [[0, 7.5, 'finKitchen'], [7.5, 15.5, 'acDrag'], [15.5, 22.5, 'wifiDrag'], [22.5, 26.5, 'wifiBand'],
                [26.5, 33.5, 'segAddTurn'], [33.5, 39.5, 'wallCocina'], [39.5, 46, 'askDoors'], [46, 50, 'end']],
        captions: [
          [0, 3.5, 'Probá cambios en tu casa'],
          [3.5, 7.5, 'Compará frentes, mesada y piso'],
          [7.5, 15.5, 'Arrastrá los aires a otra pared'],
          [15.5, 22.5, 'Mové los puntos de acceso Wi-Fi'],
          [22.5, 26.5, 'Mapa en 5 GHz y 2,4 GHz'],
          [26.5, 33.5, 'Agregá y girá cada cámara'],
          [33.5, 39.5, 'Cada pared de frente, con caños'],
          [39.5, 46, 'Preguntale directo a tu casa'],
          [46, 50, 'Tu casa, antes de construirla'],
        ],
      },
    };
    const V = TOUR[m[2] || (m[1] === 'vertical' || m[1] === 'feed' ? 'short' : 'long')];
    const duration = V.shots[V.shots.length - 1][1];
    const hq0 = live ? $('hq').checked : CASA_QUALITY.hqAllowed;          // live: no Realista download nobody asked for
    // "Reduce motion", live only (the recording never asks): one still camera per shot, straight cuts, photos without
    // zoom, the sun in hourly steps as in «Un día de sol» (30)
    const still = live && REDUCED_MOTION;
    const before = live && { view: viewState(), fov: camera.fov, near: camera.near, badges: $('hvacShowBadges').checked, save,
      menu: $('panel').classList.contains('collapsed') };   // phones: opening Seguridad folds the menu (33h)

    // ---- Interactive helpers for act(u): pure functions of u so seek(t) always gives the same frame -----------------
    const clamp01 = v => Math.min(1, Math.max(0, v));
    const ease = u => 0.5 - 0.5 * Math.cos(Math.PI * u);
    const lerpKeys = (keys, u) => {                // piecewise linear [[u, value], ...]
      let i = 0;
      while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
      const [u0, a] = keys[i], [u1, b] = keys[i + 1];
      return a + (b - a) * clamp01((u - u0) / (u1 - u0));
    };
    const pathAt = (pts, u) => {
      const f = clamp01(u) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), t = f - i;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
    };
    const r3 = v => Math.round(v * 1000) / 1000;
    const INT_KEYS = new Set(ROOM_BOUNDS.filter(r => r.sec === 'Interior').map(r => r.key));
    const YAW_FACE = { north: 0, east: 90, south: 180, west: 270 };
    const FIN_IDS = ['finFrente', 'finMesada', 'finTv', 'finPiso'];
    const setFinish = (id, val) => {
      const el = $(id);
      if (!el || el.value === val) return;
      el.value = val;
      el.dispatchEvent(new Event('change'));
    };
    const setBand = b => {
      const btn = $('redBand').querySelector(`[data-band="${b}"]`);
      if (btn && btn.getAttribute('aria-pressed') !== 'true') btn.click();
    };
    const setSweeps = on => {
      const b = $('doorSweeps');
      if (b && b.checked !== !!on) { b.checked = !!on; b.dispatchEvent(new Event('change')); }
    };
    const lastLayout = {};
    const setLayout = (key, val) => {              // save only when the snapped arrangement actually changes
      const sig = JSON.stringify(val);
      if (lastLayout[key] === sig) return;
      lastLayout[key] = sig;
      layout.set(key, val);
    };
    function resetProject() {
      for (const k of ['ac', 'net', 'seg']) {
        lastLayout[k] = 'null';
        if (layout.get(k) !== null) layout.set(k, null);
      }
      setBand('5');
      setSweeps(false);
      for (const id of FIN_IDS) setFinish(id, $(id).options[0].value);
    }
    // Drag specs matching 32-hvac.js, 33d-red.js and 33h-seguridad.js
    const AC_ESTAR = { mount: 'wall', y: 2.34, size: [1.08, 0.32, 0.23], allow: s => s.room === 'estar' };
    const AC_DORM = { mount: 'wall', y: 2.33, size: [0.92, 0.30, 0.21], allow: s => s.room === 'dormitorio' };
    const AC_ESTAR_PATH = [[10.58, 28.86], [9.10, 28.86], [8.48, 28.20], [8.48, 27.45]];
    const AC_DORM_PATH = [[12.42, 11.06], [12.42, 11.80], [14.20, 12.44], [15.20, 12.44]];
    const AP_CEIL = { mount: 'ceil', y: H - 0.03, size: [0.22, 0.045, 0.22], allow: q => q.room !== 'deck' };
    const AP1_DEF = { n: 1, x: 14.40, z: 14.95, face: 'ceil', on: true };
    const AP2_PATH = [[12.90, 24.00], [10.00, 27.30], [15.60, 23.40]];
    const CAM_SOUTH = { mount: 'wall', y: 2.40, size: [0.10, 0.10, 0.30], allow: s => !INT_KEYS.has(s.room) && s.face === 'south' };
    const CAM_WEST = { mount: 'wall', y: 2.40, size: [0.10, 0.10, 0.30], allow: s => !INT_KEYS.has(s.room) && s.face === 'west' };
    const CAM_SO_PATH = [[8.314, 28.70], [8.314, 26.85]];
    const PIR_DORM = { mount: 'wall', y: 2.30, size: [0.08, 0.12, 0.10], allow: s => s.room === 'dormitorio' };
    const ceilOn = (pts, p, steps = 10) => {       // quantized steps keep redPlan's field cache warm and stay pure on walls
      const k = Math.round(clamp01(p) * steps);
      for (let i = k; i >= 0; i--) {
        const [x, z] = pathAt(pts, i / steps), s = placeTool.nearest(AP_CEIL, x, z);
        if (s) return s;
      }
      return null;
    };
    const turnPt = (s, yaw) => {
      const a = yaw * Math.PI / 180;
      return [s.x + Math.sin(a) * 1.5, s.y, s.z - Math.cos(a) * 1.5];
    };
    const dragAc = (id, spec, pts) => u => {
      if (u < 0.14) {
        const t = ease(u / 0.14), [x, z] = pts[0];
        setHand([x + (1 - t) * 1.4, spec.y, z - (1 - t) * 0.8], false);
        setLayout('ac', null);
      } else if (u < 0.22) {
        setHand([pts[0][0], spec.y, pts[0][1]], true);
        setLayout('ac', null);
      } else {
        const p = ease(clamp01((u - 0.22) / 0.54)), [px, pz] = pathAt(pts, p), s = placeTool.nearest(spec, px, pz, 2.5);
        setHand(u < 0.82 ? [px, spec.y, pz] : null, u < 0.76);
        if (s) setLayout('ac', { [id]: { x: r3(s.x), z: r3(s.z), face: s.face } });
      }
    };

    // ---- Shots: plan coordinates (x east, z south, y up from the floor) as in ROOM_PRESETS -------------------------
    // cam: [[eye, look], ...] keyframes spread evenly over the shot; v: the same for a portrait frame (else the
    // landscape path is widened automatically). real false = Plano mode; hud: overlay shown; sun / fov: [[u, value], ...];
    // fp: eye-level lens; badges: AC °C badges shown until that u; card: the solar chart, the recommendations, a wall sheet
    // or an ask card over the shot; act(u): pure per-frame interaction; fin: preloads finish PBR textures before ready.
    const eye = (x, z, h = 1.65) => [x, groundAt(x, z) + h, z];
    const arc = (c, r, h, a0, a1, n = 5) => Array.from({ length: n }, (_, i) => {    // a = 0 looks from the street (south)
      const a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180;
      return [[c[0] + r * Math.sin(a), h, c[2] + r * Math.cos(a)], c];
    });
    const SHOTS = {
      plan: { real: false, cam: [[[14.3, 29, 18.8], [14, 0, 18.8]], [[27, 28, 19], [14, 0, 19]], [[37, 15, 19.5], [14, 0, 19]]],
              v: [[[13.2, 35, 15.0], [13.2, 0, 14.6]], [[14, 36, 33], [14, 0, 19]], [[14, 19, 44], [14, 0, 19.5]]] },
      approach: { season: 'summer', hour: 17.5, fp: true, door: true, cam: [[eye(12.9, 40), [12.8, 1.5, 30]], [eye(12.8, 33.2), [12.78, 1.45, 28.9]]] },
      walk: { hour: 14.5, fp: true, door: true, cam: [
        [[13.0, 1.62, 30.4], [12.95, 1.45, 27.0]], [[13.0, 1.6, 28.2], [12.0, 1.35, 25.6]], [[12.0, 1.6, 27.3], [9.2, 1.2, 27.5]],
        [[11.6, 1.58, 25.0], [9.8, 1.3, 22.5]], [[11.3, 1.52, 23.0], [10.3, 1.25, 20.8]]] },
      sunWinter: { season: 'winter', sun: [[0, 9.5], [1, 14.5]], cam: [[[27, 16, 37.5], [14, 0, 20]], [[24.5, 14.5, 39.5], [13.5, 0.3, 20]]] },
      // «Un día de sol» (30): sunrise to dusk, the shadows sweeping round, then the lamps come on
      sun: { season: 'summer', sun: [[0, 7.2], [0.78, 19.9], [1, 21.2]], cam: [[[27, 16, 37.5], [14, 0, 20]], [[24.5, 14.5, 39.5], [13.5, 0.3, 20]]] },
      elec: { hud: 'elec', cam: [[[14.3, 24, 18.8], [14, 0, 18.8]], [[14.25, 20, 18.8], [14, 0, 18.8]]],
              v: [[[14, 33, 19.3], [14, 0, 18.8]], [[14, 29, 19.25], [14, 0, 18.8]]] },
      red: { hud: 'red', cam: [[[14.3, 24, 18.8], [14, 0, 18.8]], [[14.25, 20, 18.8], [14, 0, 18.8]]],     // the electrical plan's camera
             v: [[[14, 33, 19.3], [14, 0, 18.8]], [[14, 29, 19.25], [14, 0, 18.8]]] },
      agua: { hud: 'agua', cam: [[[13.2, 30, 20.8], [13.5, 0, 20.3]], [[2, 17, 36], [13.5, -0.8, 17.5]]] },
      thermalWinter: { hud: 'hvac', hvac: 'heat', season: 'winter', hour: 10, badges: 1, cam: [[[6.8, 17.5, 29], [13.5, 0.5, 17.8]], [[5.5, 19, 24], [13.5, 0.5, 17.8]]] },
      thermal: { hud: 'hvac', hvac: 'cool', season: 'summer', hour: 15.5, badges: 1, cam: [[[5.5, 19, 24], [13.5, 0.5, 17.8]], [[6.8, 17.5, 29], [13.5, 0.5, 17.8]]] },
      fan: { hud: 'hvac', hvac: 'cool', season: 'summer', hour: 15.5, fov: [[0, 60], [1, 60]], cam: [                // inside the quincho
        [[17.35, 2.15, 25.75], [15.55, 1.8, 23.66]], [[17.0, 1.95, 25.35], [15.5, 1.6, 23.5]]] },
      seg: { hud: 'seg', season: 'summer', hour: 11, cam: [[[-4, 30, 40], [14, 0, 18]], [[-9, 27, 28], [14, 0, 18]]],
             v: [[[14, 40, 19.6], [14, 0, 18.8]], [[14, 36, 19.5], [14, 0, 18.8]]] },
      recs: { season: 'summer', hour: 10.5, card: 'recs', cam: [[[4, 20, 44], [20, 1, 18]], [[-2, 19, 38], [20, 1, 18]]],
              v: [[[12.5, 26, 50], [13.5, 0, -2]], [[15.5, 25, 49], [13.5, 0, -2]]] },
      wall: { hour: 14.5, fp: true, card: 'wall', cam: [[[12.0, 1.58, 24.6], [11.0, 1.3, 20.6]], [[11.4, 1.54, 23.6], [10.8, 1.25, 20.6]]] },      // the kitchen wall the sheet shows
      solar: { hud: 'solar', season: 'summer', hour: 13, card: 'solar', cam: [[[23.5, 12, -0.5], [14.5, 3.4, 12.5]], [[19.5, 14.5, 2.5], [14.5, 3.4, 12.5]]],
              v: [[[14.6, 15, -4], [14.4, 7, 13]], [[14.5, 17, -1.5], [14.4, 7.5, 13]]] },
      // ---- Feature shots for the 7 new videos ----
      acDrag: { hud: 'hvac', hvac: 'cool', season: 'summer', hour: 15.5, badges: 0,   // NE looking SW into the front face of both South and West walls
        cam: [[[13.2, 6.8, 21.0], [9.8, 1.3, 28.1]], [[12.6, 6.5, 21.6], [9.5, 1.3, 28.0]]],
        v: [[[13.4, 7.6, 20.2], [9.8, 1.2, 28.1]], [[12.8, 7.2, 20.8], [9.5, 1.2, 28.0]]],
        act: dragAc('estar', AC_ESTAR, AC_ESTAR_PATH) },
      acRoom: { hud: 'hvac', hvac: 'cool', season: 'summer', hour: 15.5, badges: 0,   // NE looking SW over the bedroom into West and South walls
        cam: [[[17.4, 6.8, 6.0], [13.8, 1.3, 11.7]], [[16.8, 6.5, 6.4], [14.0, 1.3, 11.8]]],
        v: [[[17.8, 7.6, 5.2], [13.8, 1.2, 11.7]], [[17.2, 7.2, 5.8], [14.0, 1.2, 11.8]]],
        act: dragAc('dormitorio', AC_DORM, AC_DORM_PATH) },
      wifiDrag: { hud: 'red',                                                          // horizontal matches 'red' (same z on eye & look); portrait zoomed on social/quincho
        cam: [[[13.65, 19.5, 22.8], [13.3, 0, 22.8]], [[13.65, 17.5, 22.8], [13.3, 0, 22.8]]],
        v: [[[13.0, 19.5, 27.2], [13.0, 0, 26.8]], [[13.0, 17.5, 27.2], [13.0, 0, 26.8]]],
        act(u) {
          setBand('5');
          if (u < 0.14) {
            const t = ease(u / 0.14), [x, z] = AP2_PATH[0];
            setHand([x + (1 - t) * 1.6, AP_CEIL.y, z + (1 - t) * 1.0], false);
            setLayout('net', null);
          } else if (u < 0.22) {
            setHand([AP2_PATH[0][0], AP_CEIL.y, AP2_PATH[0][1]], true);
            setLayout('net', null);
          } else {
            const p = ease(clamp01((u - 0.22) / 0.58)), [px, pz] = pathAt(AP2_PATH, p), s = ceilOn(AP2_PATH, p);
            setHand(u < 0.86 ? [px, AP_CEIL.y, pz] : null, u < 0.80);
            if (s) setLayout('net', { router: false, aps: [AP1_DEF, { n: 2, x: r3(s.x), z: r3(s.z), face: 'ceil', on: true }] });
          }
        } },
      wifiBand: { hud: 'red',
        cam: [[[14.3, 21.5, 19.2], [14.0, 0, 19.2]], [[14.3, 19.5, 19.2], [14.0, 0, 19.2]]],
        v: [[[14.0, 24.5, 23.6], [14.0, 0, 23.2]], [[14.0, 23.0, 23.6], [14.0, 0, 23.2]]],
        act(u) {
          const b = u < 0.44 ? '5' : '2.4';
          setBand(b);
          setTag(b === '5' ? '5 GHz' : '2,4 GHz');
          setHand(null);
        } },
      segAddTurn: { hud: 'seg', season: 'summer', hour: 11,
        cam: [[[4.5, 14.5, 36.5], [11.2, 0.5, 28.5]], [[3.0, 13.5, 35.0], [11.2, 0.5, 28.5]]],
        v: [[[11.2, 18.5, 34.5], [11.2, 0, 31.5]], [[11.2, 17.0, 34.0], [11.2, 0, 31.5]]],
        act(u) {
          const s = placeTool.nearest(CAM_SOUTH, 10.60, 29.01, 2.5);
          if (!s) return;
          const baseYaw = YAW_FACE[s.face];
          if (u < 0.22) {
            const t = ease(clamp01(u / 0.16));
            setHand([s.x - (1 - t) * 2.0, s.y, s.z + (1 - t) * 2.0], u > 0.16);
            setLayout('seg', null);
          } else if (u < 0.34) {
            setHand([s.x, s.y, s.z], false);
            setLayout('seg', { dev: { cam_9: { x: r3(s.x), z: r3(s.z), face: s.face, yaw: baseYaw } } });
          } else {
            const p = ease(clamp01((u - 0.34) / 0.52)), raw = baseYaw + lerpKeys([[0, 0], [0.45, 55], [1, -55]], p);
            const yaw = (Math.round(raw / 5) * 5 + 360) % 360;
            setHand(u < 0.90 ? turnPt(s, raw) : null, u < 0.86);
            setLayout('seg', { dev: { cam_9: { x: r3(s.x), z: r3(s.z), face: s.face, yaw } } });
          }
        } },
      segRemove: { hud: 'seg', season: 'summer', hour: 11,
        cam: [[[3.5, 14.5, 35.5], [10.8, 0.5, 28.0]], [[4.8, 13.5, 34.5], [10.8, 0.5, 27.8]]],
        v: [[[11.0, 18.0, 32.0], [11.0, 0, 29.5]], [[11.0, 16.8, 31.6], [11.0, 0, 29.5]]],
        act(u) {
          const porch = [12.24, 2.40, 29.30];
          if (u < 0.25) {
            const t = ease(clamp01(u / 0.18));
            setHand([porch[0] + (1 - t) * 1.8, porch[1], porch[2] + (1 - t) * 1.5], u > 0.18);
            setLayout('seg', null);
          } else if (u < 0.52) {
            const t = ease(clamp01((u - 0.34) / 0.18));
            setHand([porch[0] + (CAM_SO_PATH[0][0] - porch[0]) * t, 2.40, porch[2] + (CAM_SO_PATH[0][1] - porch[2]) * t], false);
            setLayout('seg', { dev: { cam_porche: null } });
          } else {
            const p = ease(clamp01((u - 0.52) / 0.36)), [px, pz] = pathAt(CAM_SO_PATH, p), s = placeTool.nearest(CAM_WEST, px, pz, 2.5);
            setHand(u < 0.92 ? [px, 2.40, pz] : null, u < 0.88);
            setLayout('seg', { dev: { cam_porche: null, ...(s ? { cam_so: { x: r3(s.x), z: r3(s.z), face: s.face, yaw: 310 } } : {}) } });
          }
        } },
      segSensor: { hud: 'seg', season: 'summer', hour: 11,
        cam: [[[10.8, 12.0, 17.5], [14.6, 0.5, 11.2]], [[11.6, 11.2, 16.8], [14.6, 0.5, 11.2]]],
        v: [[[14.6, 14.5, 15.0], [14.6, 0, 12.6]], [[14.6, 13.5, 14.6], [14.6, 0, 12.6]]],
        act(u) {
          const s = placeTool.nearest(PIR_DORM, 14.80, 12.44, 2.5);
          if (!s) return;
          const baseYaw = YAW_FACE[s.face];
          if (u < 0.22) {
            const t = ease(clamp01(u / 0.16));
            setHand([s.x - (1 - t) * 1.6, s.y, s.z - (1 - t) * 1.6], u > 0.16);
            setLayout('seg', null);
          } else if (u < 0.35) {
            setHand([s.x, s.y, s.z], false);
            setLayout('seg', { dev: { pir_3: { x: r3(s.x), z: r3(s.z), face: s.face, yaw: (baseYaw - 30 + 360) % 360 } } });
          } else {
            const p = ease(clamp01((u - 0.35) / 0.50)), raw = baseYaw + lerpKeys([[0, -30], [1, 35]], p);
            const yaw = (Math.round(raw / 5) * 5 + 360) % 360;
            setHand(u < 0.89 ? turnPt(s, raw) : null, u < 0.85);
            setLayout('seg', { dev: { pir_3: { x: r3(s.x), z: r3(s.z), face: s.face, yaw } } });
          }
        } },
      wallCocina: { hour: 14.5, fp: true, card: 'wall', wall: ['cocina', 'north', 'Cocina'],
        cam: [[[12.2, 1.58, 24.4], [10.6, 1.25, 20.6]], [[11.4, 1.54, 23.4], [10.5, 1.25, 20.6]]] },
      wallLavadero: { hour: 14.5, fp: true, card: 'wall', wall: ['lavadero', 'south', 'Lavadero'],
        cam: [[[10.6, 1.58, 18.35], [10.3, 1.20, 20.30]], [[9.9, 1.56, 18.45], [10.4, 1.20, 20.30]]] },
      wallBano: { hour: 14.5, fp: true, card: 'wall', wall: ['bano_ppal', 'east', 'Baño principal'],
        cam: [[[15.85, 1.58, 7.65], [17.65, 1.20, 6.80]], [[15.85, 1.56, 7.10], [17.65, 1.20, 7.00]]] },
      askWifi: { hud: 'red', card: 'ask',
        cam: [[[14.3, 24.5, 19.0], [14.0, 0, 18.8]], [[14.2, 22.5, 19.0], [14.0, 0, 18.8]]],
        v: [[[14.0, 35.0, 19.5], [14.0, 0, 19.0]], [[14.0, 33.0, 19.5], [14.0, 0, 19.0]]],
        act(u) { renderAsk('¿Llega bien el Wi-Fi a todos lados?', 'Ver el Wi-Fi ›', u); } },
      askHeat: { hud: 'hvac', hvac: 'cool', season: 'summer', hour: 15.5, badges: 0, card: 'ask',
        cam: [[[5.5, 19, 24], [13.5, 0.5, 17.8]], [[6.8, 18, 28], [13.5, 0.5, 17.8]]],
        v: [[[12.5, 28, 28], [13.5, 0.5, 18.0]], [[12.0, 26, 29], [13.5, 0.5, 18.0]]],
        act(u) { renderAsk('¿Cuál es el ambiente más caluroso en verano?', 'Ver el verano ›', u); } },
      askDoors: { season: 'summer', hour: 14.5, sweeps: true, card: 'ask',
        cam: [[[14.15, 25.5, 13.0], [13.8, 0, 13.0]], [[14.15, 23.5, 13.0], [13.8, 0, 13.0]]],
        v: [[[13.8, 24.0, 16.9], [13.8, 0, 16.5]], [[13.8, 22.5, 16.9], [13.8, 0, 16.5]]],
        act(u) { renderAsk('¿Abren bien todas las puertas?', 'Ver los barridos ›', u); } },
      finKitchen: { hour: 14.5, fp: true, fin: true,
        cam: [[[12.7, 1.62, 24.9], [10.1, 1.05, 20.6]], [[12.1, 1.56, 24.0], [10.3, 1.02, 20.6]]],
        v: [[[12.9, 1.60, 25.4], [10.1, 1.05, 20.6]], [[12.3, 1.56, 24.5], [10.2, 1.02, 20.6]]],
        act(u) {
          const s = u < 0.28 ? ['nogal', 'calacatta', 'gris'] : u < 0.62 ? ['fresno', 'travertino', 'arena'] : ['laca', 'calacatta', 'grafito'];
          setFinish('finFrente', s[0]); setFinish('finMesada', s[1]); setFinish('finPiso', s[2]);
        } },
      finLiving: { hour: 15.0, fp: true, fin: true,
        cam: [[[11.9, 1.58, 24.9], [10.6, 1.05, 28.8]], [[11.2, 1.55, 25.5], [10.6, 1.05, 28.8]]],
        v: [[[12.2, 1.58, 24.4], [10.6, 1.05, 28.8]], [[11.4, 1.55, 25.1], [10.6, 1.05, 28.8]]],
        act(u) {
          const s = u < 0.35 ? ['calacatta', 'gris'] : u < 0.70 ? ['travertino', 'arena'] : ['travertino', 'grafito'];
          setFinish('finTv', s[0]); setFinish('finPiso', s[1]);
        } },
      end: { season: 'summer', hour: 21.6, end: true, cam: arc([14, 1, 19], 36, 17, 15, 45) },
    };
    const HUDS = { elec: elecPlan, red: redPlan, agua: aguaPlan, hvac: hvacSim, solar: solarPlan, seg: segPlan };
    const ox = world.position.x, oz = world.position.z;
    const curve = keys => new THREE.CatmullRomCurve3(keys.map(p => new THREE.Vector3(p[0] + ox, p[1], p[2] + oz)), false, 'centripetal');
    for (const s of Object.values(SHOTS)) {
      for (const [k, keys] of [['land', s.cam], ['port', s.v]]) if (keys) s[k] = { pos: curve(keys.map(c => c[0])), look: curve(keys.map(c => c[1])) };
    }

    // ---- Overlay UI (captions, dip to black between shots, solar chart or recommendations card, closing card) ---------
    document.documentElement.classList.add('tour');
    const css = document.createElement('style');
    css.textContent = `
      html.tour body > :not(#view, #loadingOverlay, #tourUi, script, style) { display: none !important; }
      html.tour #view { pointer-events: none; }
      #tourUi { position: fixed; inset: 0; z-index: 70; pointer-events: none; overflow: hidden; color: #fff;
        font-family: system-ui, 'Segoe UI', Roboto, sans-serif; -webkit-font-smoothing: antialiased; }
      #tourDip { position: absolute; inset: 0; background: #05080c; opacity: 0; }
      #tourCap { position: absolute; left: 50%; bottom: 8.5vh; width: 86vw; transform: translateX(-50%); text-align: center; }
      #tourCap span { display: inline-block; padding: .28em .75em .34em; border-radius: .42em; background: rgb(8 13 19 / .62);
        font-size: 5.4vh; font-weight: 760; line-height: 1.16; letter-spacing: -.01em; text-wrap: balance;
        box-shadow: 0 .3em 1.4em rgb(0 0 0 / .28); backdrop-filter: blur(6px); }
      #tourChart { position: absolute; right: 3.2vw; top: 50%; width: 31vw; transform: translateY(-58%); box-sizing: border-box;
        padding: 2vh 1.5vw 1.6vh; border-radius: 1.6vh; background: rgb(255 255 255 / .95); color: #12222d;
        box-shadow: 0 1.2vh 4vh rgb(10 20 30 / .3); opacity: 0; }
      #tourChart h3 { margin: 0 0 .5em; font-size: 2.7vh; font-weight: 760; }
      #tourChart .sl-legend { font-size: 1.7vh; gap: 1.4vw; margin: 0 0 .4vh; }
      #tourChart .sl-legend i { width: 1.4vh; height: 1.4vh; }
      #tourChart .rc-item { margin-top: 1.1vh; padding: 1vh .9vw 1.2vh; border-radius: 1vh; border-left-width: .55vh; }
      #tourChart .rc-sev { padding: .2vh .6vw; font-size: 1.45vh; }
      #tourChart .rc-item b { display: block; margin-top: .6vh; font-size: 2.2vh; }
      #tourChart .rc-item p { margin: .3vh 0 0; font-size: 1.9vh; line-height: 1.3; }
      #tourChart .wp-stage { margin: 0; border: 0; overflow: hidden; }
      #tourChart .wp-stage { padding: 0; }
      #tourChart .wp-stage svg { display: block; width: 100%; max-height: 36vh; min-width: 0 !important; }
      #tourChart.wide { width: 48vw; top: 44%; padding: 2.2vh 1.8vw 2vh; }
      #tourChart.wide .wp-stage svg { max-height: 52vh; }
      #tourChart .wp-pt { r: 12px; }
      #tourChart .wp-stage line { stroke-width: 4; }
      #tourChart .tk-leg { display: flex; flex-wrap: wrap; gap: .5vh 1vw; margin: 0 0 .8vh; font-size: 1.55vh; font-weight: 650; color: #334a59; }
      #tourChart.wide .tk-leg { gap: .8vh 1.6vw; font-size: 2.4vh; }
      #tourChart .tk-leg i { display: inline-block; width: 1.15vh; height: 1.15vh; border-radius: 50%; margin-right: .35vw; vertical-align: -.12vh; box-sizing: border-box; }
      #tourChart .tk-leg i.tk-bar { width: 1.8vh; height: .45vh; border-radius: 99px; vertical-align: .28vh; }
      #tourChart .tk-leg i.tk-hol { background: #fff; border: .22vh solid #334a59; }
      #tourChart .tk-q { padding: 1.1vh 1vw; border-radius: 1vh; background: #eef5f9; border: 1px solid #c9dce7; font-size: 2.25vh; font-weight: 740; line-height: 1.25; color: #122938; min-height: 2.8em; }
      #tourChart .tk-cur { display: inline-block; width: .14em; height: 1em; margin-left: .12em; vertical-align: -.12em; background: #1e5c7a; }
      #tourChart .tk-a { margin-top: 1.2vh; font-size: 2vh; line-height: 1.35; color: #1c313f; }
      #tourChart .tk-btn { display: inline-block; margin-top: 1.1vh; padding: .45em .95em; border-radius: .65em; background: #1e5c7a; color: #fff; font-size: 1.75vh; font-weight: 700; }
      #tourTag { position: absolute; top: 4.5vh; left: 50%; transform: translateX(-50%); padding: .26em .85em; border-radius: 999px;
        background: rgb(15 118 110 / .92); border: 1px solid rgb(255 255 255 / .45); font-size: 3.4vh; font-weight: 800; letter-spacing: .01em;
        box-shadow: 0 .4em 1.4em rgb(0 0 0 / .3); opacity: 0; }
      #tourHand { position: absolute; left: 0; top: 0; opacity: 0; pointer-events: none; will-change: transform; filter: drop-shadow(0 .5vmin 1.2vmin rgb(0 0 0 / .55)); }
      #tourHand .th-ring { position: absolute; left: -3.4vmin; top: -3.4vmin; width: 6.8vmin; height: 6.8vmin; border-radius: 50%;
        border: .55vmin solid #fff; background: rgb(14 165 233 / .24); box-sizing: border-box; transition: transform .08s; }
      #tourHand.down .th-ring { transform: scale(.74); background: rgb(245 158 11 / .45); border-color: #fde68a; }
      #tourHand svg { position: absolute; left: -2.6vmin; top: -.6vmin; width: 8vmin; height: 8.8vmin; display: block; }
      #tourEnd { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 3vh; padding: 0 6vw;
        text-align: center; background: radial-gradient(ellipse at 50% 45%, rgb(5 9 14 / .5), rgb(5 9 14 / .88)); opacity: 0; }
      #tourEnd h2 { margin: 0; max-width: 78vw; font-size: 8vh; font-weight: 800; line-height: 1.06; letter-spacing: -.02em; text-wrap: balance; }
      #tourEnd .cta { margin: 1vh 0 0; padding: .35em 1.1em; border-radius: 999px; background: rgb(255 255 255 / .16);
        border: 1px solid rgb(255 255 255 / .55); font-size: 3.8vh; font-weight: 700; }
      #tourCap small { display: block; margin-top: .7em; font-size: 2.3vh; font-weight: 650; text-shadow: 0 0 .5em #000, 0 0 .2em #000; }
      #tourCap small:empty, #tourEnd .cta:empty { display: none; }
      #tourSkip { position: absolute; top: 2.2vh; left: 50%; transform: translateX(-50%); max-width: 92vw; padding: .4em 1em; border-radius: 999px;
        background: rgb(8 13 19 / .58); font-size: max(12px, 1.9vh); font-weight: 600; text-align: center; }
      #tourPhotos, .tp-slide { position: absolute; inset: 0; }
      .tp-slide { display: flex; flex-direction: column; gap: .5vw; background: #05080c; visibility: hidden; }
      .tp-slide div { flex: 1; min-height: 0; overflow: hidden; }
      .tp-slide img { display: block; width: 100%; height: 100%; object-fit: cover; }
      @media (orientation: portrait) {
        #tourCap { bottom: 35vh; }           /* 9:16: the text sits at 55-65 % of the height, clear of the apps' own UI */
        #tourCap span { font-size: 6.4vw; }
        #tourChart, #tourChart.wide { left: 6vw; right: 6vw; top: 9vh; width: auto; transform: none; padding: 2.2vw 3vw 2vw; border-radius: 2.4vw; }
        #tourChart h3 { font-size: 4.2vw; }
        #tourChart .sl-legend { font-size: 2.8vw; }
        #tourChart .sl-legend i { width: 2.4vw; height: 2.4vw; }
        #tourChart .rc-item { margin-top: 1.6vw; padding: 1.4vw 2vw 1.7vw; border-radius: 1.6vw; border-left-width: .9vw; }
        #tourChart .rc-sev { padding: .3vw 1.2vw; font-size: 2.3vw; }
        #tourChart .rc-item b { margin-top: .8vw; font-size: 3.4vw; }
        #tourChart .rc-item p { margin-top: .4vw; font-size: 3vw; }
        #tourChart .wp-stage svg, #tourChart.wide .wp-stage svg { max-height: 28vh; }
        #tourChart .tk-leg, #tourChart.wide .tk-leg { gap: 1vw 2.4vw; margin-bottom: 1.4vw; font-size: 2.5vw; }
        #tourChart .tk-leg i { width: 2vw; height: 2vw; margin-right: .9vw; }
        #tourChart .tk-leg i.tk-bar { width: 3.2vw; height: .8vw; vertical-align: .5vw; }
        #tourChart .tk-leg i.tk-hol { border-width: .4vw; }
        #tourChart .tk-q { padding: 1.8vw 2.4vw; border-radius: 1.6vw; font-size: 3.8vw; }
        #tourChart .tk-a { margin-top: 1.8vw; font-size: 3.3vw; }
        #tourChart .tk-btn { margin-top: 1.6vw; font-size: 2.9vw; }
        #tourTag { top: 5.5vh; font-size: 5vw; }
        #tourEnd { gap: 3.4vw; }
        #tourEnd h2 { font-size: 10.5vw; max-width: 86vw; }
        #tourEnd .cta { font-size: 5.6vw; }
        #tourCap small { font-size: 3.1vw; }
      }
      @media (orientation: portrait) and (min-aspect-ratio: 3/4) { #tourCap { bottom: 12vh; } }   /* 4:5 feed: nothing covers it */`;
    document.head.append(css);
    const ui = document.createElement('div');
    ui.id = 'tourUi';
    ui.innerHTML = '<div id="tourDip"></div><div id="tourChart"></div><div id="tourPhotos"></div>'
      + '<div id="tourTag" aria-hidden="true"></div>'
      + '<div id="tourHand" aria-hidden="true"><span class="th-ring"></span><svg viewBox="0 0 36 40"><path d="M9 4v18l-3.6-3.2a2.6 2.6 0 0 0-3.7 3.6l9.1 11.4A5 5 0 0 0 14.7 36h9.6a6 6 0 0 0 6-6V18.5a2.7 2.7 0 0 0-5.4 0V16a2.7 2.7 0 0 0-5.4 0v-1.2a2.7 2.7 0 0 0-5.1 0V4a2.7 2.7 0 0 0-5.4 0z" fill="#fff" stroke="#0f172a" stroke-width="2.4" stroke-linejoin="round"/></svg></div>'
      + '<div id="tourEnd"><h2></h2><p class="cta"></p></div>'
      + '<div id="tourCap" role="status"><span></span><small></small></div>'
      + (live ? '<div id="tourSkip">Tocá la pantalla o una tecla para seguir por tu cuenta</div>' : '');
    document.body.append(ui);
    const strays = () => { for (const e of [...document.documentElement.children]) if (e !== document.head && e !== document.body) e.remove(); };
    if (!live) {                                   // the recording only
      new MutationObserver(strays).observe(document.documentElement, { childList: true });   // widgets injected by filtering software
      strays();
    }
    const capEl = $('tourCap'), capTxt = capEl.firstChild, dipEl = $('tourDip'), chartEl = $('tourChart'), endEl = $('tourEnd');
    const handEl = $('tourHand'), tagEl = $('tourTag'), _hp = new THREE.Vector3();
    function setHand(p, down = false) {
      if (!p) { handEl.style.opacity = 0; return; }
      _hp.set(p[0] + ox, p[1], p[2] + oz).project(camera);
      const vis = _hp.z <= 1 && Math.abs(_hp.x) <= 1.05 && Math.abs(_hp.y) <= 1.05;
      handEl.style.opacity = vis ? 1 : 0;
      if (!vis) return;
      handEl.style.transform = `translate(${((_hp.x + 1) / 2 * canvas.clientWidth).toFixed(1)}px, ${((1 - _hp.y) / 2 * canvas.clientHeight).toFixed(1)}px)`;
      handEl.classList.toggle('down', !!down);
    }
    function setTag(txt) {
      if (tagEl.textContent !== txt) tagEl.textContent = txt;
      tagEl.style.opacity = txt ? 1 : 0;
    }
    // Scene labels (°C badges, plan marks) keep clear of the caption and the chart card: the declutter pass (05) takes
    // their screen boxes as labels already placed, so a label under them is hidden
    const keepOut = new THREE.Object3D();
    scene.add(keepOut);
    const boxLabel = (el, prio) => ({ obj: keepOut, prio, show() {}, corners: q => {
      const r = el.getBoundingClientRect(), W = canvas.clientWidth, H = canvas.clientHeight;
      for (let i = 0; i < 4; i++) q[i].set((i & 1 ? r.right : r.left) / W * 2 - 1, 1 - (i & 2 ? r.top : r.bottom) / H * 2, 0.5).unproject(camera);
    } });
    const capBox = boxLabel(capTxt, 1e9), chartBox = boxLabel(chartEl, 1e9 - 1);
    const keepClear = () => [+capEl.style.opacity > 0 && capTxt.textContent && capBox, +chartEl.style.opacity > 0 && chartBox].filter(Boolean);
    labelSources.push(keepClear);
    endEl.querySelector('.cta').textContent = live ? '' : TOUR.cta;
    // Render photos: the gallery's own files (31-gallery.js), so the demo build shows its neutral copies. One slide per
    // pair (portrait) or per photo (landscape), laid out for the frame the page opened with.
    // ponytail: no relayout when the window turns; reload the page (the recorder never resizes).
    const XF = 0.5, slides = [];
    for (const [p0, p1, pairs] of V.photos || []) {
      const groups = innerWidth < innerHeight ? pairs : pairs.flat().map(id => [id]), D = (p1 - p0 - XF) / groups.length;
      groups.forEach((ids, i) => {
        const el = document.createElement('div');
        el.className = 'tp-slide';
        const imgs = ids.map(id => {
          const [key, variant] = id.split(':'), img = new Image();
          img.decoding = 'sync';                   // painted with its frame: a captured frame never misses its photo
          img.alt = '';
          img.src = renderSrc(RENDER_GALLERY.find(r => r.key === key && r.variant === +variant).file, 1200);
          el.appendChild(document.createElement('div')).append(img);
          return img;
        });
        $('tourPhotos').append(el);
        slides.push({ el, imgs, a: p0 + i * D, z: p0 + (i + 1) * D + XF, last: i === groups.length - 1 });   // a slide stays until the next one covers it
      });
    }
    function showPhotos(t) {
      slides.forEach((s, i) => {
        const o = t >= s.z ? 0 : Math.max(0, Math.min(1, (t - s.a) / XF, s.last ? (s.z - t) / XF : 1));
        s.el.style.visibility = o > 0 ? 'visible' : 'hidden';
        if (!(o > 0)) return;
        s.el.style.opacity = o;
        const u = (t - s.a) / (s.z - s.a) - 0.5;   // slow zoom and drift, the other way on every other photo
        if (!still) s.imgs.forEach((img, j) => {
          const d = (i + j) % 2 ? 1 : -1;
          img.style.transform = `scale(${(1.05 + d * 0.06 * u).toFixed(4)}) translateX(${(d * 1.6 * u).toFixed(3)}%)`;
        });
      });
    }
    const dipAt = still ? [] : V.shots.map(s => s[0]).filter(a => a > 0 && !(V.photos || []).some(([p0, p1]) => a >= p0 && a <= p1));   // under a photo or at t = 0: no dip
    // The solar HUD's monthly chart, restyled for video: the bars' shape without this house's figures (no key figures, no
    // axis values: the video ends up on the sales page)
    function fillChart() {
      const hud = $('solarHud'), pick = el => { const c = el.cloneNode(true); c.removeAttribute('id'); for (const e of c.querySelectorAll('[id]')) e.removeAttribute('id'); return c; };
      chartEl.replaceChildren(Object.assign(document.createElement('h3'), { textContent: 'Generación y consumo por mes' }));
      const legend = hud.querySelector('.sl-legend'), chart = $('solarChart');
      if (legend) chartEl.append(pick(legend));
      if (chart) {
        const c = pick(chart);
        for (const t of c.querySelectorAll('text[text-anchor="end"]')) t.remove();   // the axis values (33c: months are centred)
        chartEl.append(c);
      }
    }
    // The "Recomendaciones" list (33g-recs.js) in the panel's colours: per area its most urgent point, the most urgent areas
    // first. Only "why it matters", and only where it has no figure: the video shows what the panel does, not this house's numbers.
    const SEV = { ya: 'Revisar ya', rev: 'Conviene revisar', dato: 'Dato' }, sevRank = r => Object.keys(SEV).indexOf(r.sev);
    function fillRecs() {
      const areas = new Set(), el = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
      const picks = window.__casaRecs().filter(r => SEV[r.sev] && !/\d/.test(r.why) && !areas.has(r.area) && areas.add(r.area));
      chartEl.replaceChildren(el('h3', 'Recomendaciones'), ...picks.sort((a, b) => sevRank(a) - sevRank(b)).slice(0, innerWidth < innerHeight ? 2 : 3).map(r => {   // portrait: clear of the caption
        const item = el('div', '', `rc-item rc-${r.sev}`);
        item.append(el('span', SEV[r.sev], 'rc-sev'), el('b', r.area), el('p', r.why));
        return item;
      }));
    }

    // One wall from the front (33g-pared.js), without any text or running dimensions: no figures of this house here.
    // Legend items come from what is actually drawn in this wall's SVG (box trades, pipe colours, hollow = other face).
    const WALL_PT = [['#2563eb', 'Eléctrico'], ['#9333ea', 'Red'], ['#be123c', 'Seguridad']];
    const WALL_PIPE = [['#1d6fe0', 'Agua fría'], ['#e4572e', 'Agua caliente'], ['#8b5e34', 'Desagüe'], ['#6b7280', 'Ventilación']];
    function fillWall(room = 'cocina', side = 'north', label = '') {
      const stage = Object.assign(document.createElement('div'), { className: 'wp-stage', innerHTML: wallSheet.svg(room, side) });
      for (const e of stage.querySelectorAll('text, .wp-dim')) e.remove();
      const svg = stage.firstElementChild, box = svg.querySelector('.wp-void').getAttribute.bind(svg.querySelector('.wp-void'));
      svg.setAttribute('viewBox', [+box('x') - 8, +box('y') - 8, +box('width') + 16, +box('height') + 16].join(' '));   // the margins held the dimensions
      const head = Object.assign(document.createElement('h3'), { textContent: label ? `Pared por pared · ${label}` : 'Pared por pared' });
      const leg = Object.assign(document.createElement('div'), { className: 'tk-leg' });
      if (label) {
        const ptCols = new Set(), pipeCols = new Set();
        let hasOther = false;
        for (const p of svg.querySelectorAll('.wp-pt')) {
          const f = p.getAttribute('fill'), st = p.getAttribute('stroke');
          if (f === '#fff') hasOther = true;
          if (f) ptCols.add(f);
          if (st) ptCols.add(st);
        }
        for (const l of svg.querySelectorAll('.wp-pipe')) {
          const st = l.getAttribute('stroke');
          if (st) pipeCols.add(st);
        }
        const addKey = (name, cls, bg) => {
          const s = document.createElement('span'), dot = Object.assign(document.createElement('i'), { className: cls });
          if (bg) dot.style.background = bg;
          s.append(dot, name);
          leg.append(s);
        };
        for (const [c, name] of WALL_PT) if (ptCols.has(c)) addKey(name, '', c);
        for (const [c, name] of WALL_PIPE) if (pipeCols.has(c)) addKey(name, 'tk-bar', c);
        if (hasOther) addKey('Otra cara', 'tk-hol', '');
      }
      chartEl.replaceChildren(head, ...(leg.children.length ? [leg] : []), stage);
    }
    // "Preguntale a la casa" (33j-preguntas.js): real computed answers trimmed so no figure of this house appears
    let askCache = null, askKey = '', askNodes = null;
    function cleanAsk(q, raw) {
      let out = '';
      if (q.includes('Wi-Fi')) {
        const t = raw.startsWith('No:') ? `${raw.split('. ')[0]}.` : raw.replace(/, con [−-]?\d+ dBm/g, '');
        if (!/\d/.test(t)) out = t;
      } else if (q.includes('caluroso')) {
        const parts = raw.split(/(?<=[.!?])\s+/).filter(s => !/\d/.test(s)), name = raw.split(':')[0];
        if (!/\d/.test(name)) out = [name + '.', ...parts].join(' ');
      } else if (q.includes('puertas')) {
        const t = raw.replace(/^Sí: las \d+ /, 'Sí: todas las ').replace(/^No: \d+ puertas? chocan?/, 'No: hay puertas que chocan');
        if (!/\d/.test(t)) out = t;
      }
      out = out.trim();
      if (!out || /\d/.test(out)) throw new Error(`Preguntale: sin respuesta sin cifras para "${q}"`);
      return out;
    }
    function askText(q) {
      if (!askCache) askCache = new Map(askPanel.ask());
      return cleanAsk(q, askCache.get(q) || '');
    }
    function renderAsk(q, cta, u) {
      if (askKey !== q) {
        askKey = q;
        const h = Object.assign(document.createElement('h3'), { textContent: 'Preguntale a la casa' });
        const qBox = Object.assign(document.createElement('div'), { className: 'tk-q' });
        const qTxt = document.createElement('span'), curBar = Object.assign(document.createElement('span'), { className: 'tk-cur' });
        qBox.append(qTxt, curBar);
        const aWrap = Object.assign(document.createElement('div'), { className: 'tk-a' });
        const aTxt = Object.assign(document.createElement('div'), { textContent: askText(q) });
        const btn = Object.assign(document.createElement('span'), { className: 'tk-btn', textContent: cta });
        aWrap.append(aTxt, btn);
        chartEl.replaceChildren(h, qBox, aWrap);
        askNodes = { qTxt, curBar, aWrap };
      }
      const typed = clamp01((u - 0.08) / 0.36), n = Math.round(q.length * typed);
      askNodes.qTxt.textContent = q.slice(0, n);
      askNodes.curBar.style.opacity = typed > 0 && typed < 1 ? 1 : 0;
      askNodes.aWrap.style.opacity = clamp01((u - 0.50) / 0.14);
    }

    // ---- Driving the viewer --------------------------------------------------------------------------------------
    const p1 = DOOR_LEAVES.find(d => D.openings[d.idx][7] === 'P1');      // main door: taken off for the walk (swung
    const setDoor = open => {                                              // open, its dark leaf filled the frame's left)
      if (p1 && p1.pivot.visible === !!open) { p1.pivot.visible = !open; renderer.shadowMap.needsUpdate = true; }
    };
    const elev = () => solarPos(sunHour, season).el * 180 / Math.PI;
    const boxes = s => {
      const real = s.real !== false;
      $('real').checked = real;
      $('hq').checked = real && hq0;
      $('roof').checked = real && (!s.hud || s.hud === 'solar') && !s.sweeps;
      $('tags').checked = $('roomTags').checked = false;                   // 3D labels clutter a moving shot
      $('pvShow').checked = true;
      $('night').checked = elev() < 3;
    };
    let cur = null;
    function enter(s) {
      cur = s;
      if (!live) resetProject();
      setHand(null);
      setTag('');
      askKey = '';
      closeOverlays(HUDS[s.hud]);                   // every plan overlay but this shot's
      season = s.season || 'equinox';
      sunHour = s.sun ? s.sun[0][1] : (s.hour ?? 15.5);
      lightState = defaultLightState();
      wallMode = 'solid';
      setDoor(s.door);
      boxes(s);
      apply(true);
      if (s.hud) {
        if (!HUDS[s.hud].isActive()) HUDS[s.hud].setActive(true);
        cancelFocusAnim();                          // the overlays fly the camera to their own view
        if (s.hud === 'hvac') hvacSim.setMode(s.hvac);
        boxes(s);                                   // overlays switch roof and labels on activation
        apply(true);
      }
      if (s.sweeps) setSweeps(true);
      chartEl.classList.toggle('wide', !!(s.card === 'wall' && s.wall));
      if (s.card === 'wall') fillWall(...(s.wall || []));
      else if (s.card === 'recs') fillRecs();
      else if (s.card === 'solar') fillChart();
    }
    const setBadges = on => {                      // AC °C badges: on over the map, off for close-ups that they would clutter
      const b = $('hvacShowBadges');
      if (b && b.checked !== on) { b.checked = on; b.dispatchEvent(new Event('change')); }
    };
    const pos = new THREE.Vector3(), look = new THREE.Vector3();
    function pose(s, u) {
      if (s.hud === 'hvac') setBadges(u < (s.badges || 0));
      if (s.sun) {
        const q = still ? 1 : 600, h = Math.round(lerpKeys(s.sun, u) * q) / q;   // 6 s steps: no relight for sub-pixel changes
        if (h !== sunHour) { sunHour = h; $('night').checked = elev() < 3; lightState.override = null; apply(true); }
      }
      const portrait = camera.aspect < 1, path = portrait && s.port || s.land, k = still ? 0.5 : ease(u);
      path.pos.getPoint(k, pos);
      path.look.getPoint(k, look);
      let fov = s.fov ? lerpKeys(s.fov, k) : s.fp ? 64 : 45;
      if (portrait) {                               // narrow frame: widen the lens and, from the air, step back
        if (!s.port) pos.sub(look).multiplyScalar(1 + 0.35 * Math.min(1, Math.max(0, (pos.y - 3) / 5))).add(look);
        fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * (s.fp ? 1.45 : 1.35)) * 180 / Math.PI;
      }
      camera.position.copy(pos);
      controls.target.copy(look);
      camera.lookAt(look);
      camera.fov = fov;
      camera.near = s.fp ? 0.08 : 0.12;
      const w = canvas.clientWidth, h = canvas.clientHeight;          // lens shift: aerials sit above the captions
      const lift = !portrait ? 0.05 : camera.aspect < 0.7 && !s.card ? 0.16 : 0.08;   // 9:16: captions sit higher, so does the house
      if (s.fp) camera.clearViewOffset(); else camera.setViewOffset(w, h, 0, h * lift, w, h);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (s.act) s.act(u);
    }
    const FADE = 0.35, DIP = 0.25;
    function show(t) {
      const shot = V.shots.find(([a, b]) => t < b) || V.shots[V.shots.length - 1], s = SHOTS[shot[2]];
      if (s !== cur) enter(s);
      pose(s, Math.min(1, Math.max(0, (t - shot[0]) / (shot[1] - shot[0]))));
      const cap = V.captions.find(([a, b]) => t >= a && t < b) || (t >= duration ? V.captions[V.captions.length - 1] : null);
      const capO = cap ? Math.max(0, Math.min(1, cap[0] > 0 ? (t - cap[0]) / FADE : 1, cap[1] >= duration ? 1 : (cap[1] - t) / FADE)) : 0;
      const txt = cap ? cap[2] : '';
      capEl.lastChild.textContent = (s.hud || s.card) && t >= shot[0] ? AVISO.mini : '';
      if (s.end && t >= shot[0]) {
        endEl.firstChild.textContent = txt;
        endEl.firstChild.style.opacity = capO;
        endEl.style.opacity = Math.min(1, (t - shot[0]) / 0.6);
        capEl.style.opacity = 0;
      } else {
        endEl.style.opacity = 0;
        if (capTxt.textContent !== txt) capTxt.textContent = txt;
        capEl.style.opacity = capO;
        capEl.style.transform = `translate(-50%, ${still ? 0 : ((1 - capO) * 0.6).toFixed(3)}em)`;
      }
      const cardAt = s.card !== 'solar' ? 0.3 : camera.aspect < 1 ? 1.6 : 0.6;                                     // portrait: solar panels first
      chartEl.style.opacity = s.card ? Math.max(0, Math.min(1, (t - shot[0] - cardAt) / 0.5)) : 0;
      dipEl.style.opacity = Math.max(0, ...dipAt.map(a => 1 - Math.abs(t - a) / DIP));
      showPhotos(t);
      render();
    }

    // ---- Clock: real time when playing on its own; tools/tour.py drives __tour.seek(t) frame by frame ---------------
    // rAF timestamps follow the tour clock once seek() is used, so the fan and AC airflow animate the same in every run.
    let manual = false, tNow = 0, ready = false, error = '';
    const rawRaf = window.requestAnimationFrame.bind(window);
    if (!live) window.requestAnimationFrame = cb => rawRaf(now => cb(manual ? tNow * 1000 : now));
    const frame = () => new Promise(r => rawRaf(() => rawRaf(r)));
    let last = 0;
    function play(now) {
      if (manual || stopped) return;
      if (last) tNow = Math.min(duration, tNow + Math.min(0.1, (now - last) / 1000));   // a stall (shader compile) pauses
      last = now;
      show(tNow);
      if (tNow < duration) rawRaf(play);
      else if (live) stop();
    }
    if (!live) window.__tour = {
      duration,
      captions: V.captions.map(c => c.slice()),
      get ready() { return ready; },
      get error() { return error; },               // set when the setup failed (the recorder stops with it)
      seek(t) {
        manual = true;
        tNow = Math.min(duration, Math.max(0, t));
        show(tNow);
        return frame().then(async () => {
          if (!$('loadingOverlay').hidden) {       // a lamp regime compiled under the card (28): wait, then draw this frame
            do await frame(); while (!$('loadingOverlay').hidden);
            show(tNow);
            await frame();
          }
          return tNow;
        });
      },
    };

    // ---- Live: back to the visitor's own view at the first touch, click or key ----------------------------------------
    let stopped = false;
    const onStop = e => { e.stopImmediatePropagation(); stop(); };
    function stop() {
      if (stopped) return;
      stopped = true;
      stopTour = null;
      for (const type of ['pointerdown', 'keydown', 'wheel']) removeEventListener(type, onStop, true);
      modeTransitionId++;                          // a mode switch of the set-up may still be on its way (28)
      loadBusy = false;
      setLoadingUI(false);
      closeOverlays();
      setDoor(false);
      setBadges(before.badges);
      setPanelCollapsed(before.menu);
      css.remove();
      ui.remove();
      scene.remove(keepOut);
      labelSources.splice(labelSources.indexOf(keepClear), 1);
      document.documentElement.classList.remove('tour');
      const v = before.view;
      for (const id of BOXES) $(id).checked = v[id];
      sunHour = v.hour; season = v.season; wallMode = v.wallMode; lightState = v.lightState;
      camera.clearViewOffset();
      camera.fov = before.fov; camera.near = before.near;
      camera.updateProjectionMatrix();
      reopen(v);                                    // the camera and the plan layer that was open (30)
      setNavMode(v.navMode, false);                 // the shots' overlays fly in Orbital: back to 1ª Persona if that was it
      controls.enabled = navMode === 'orbit';
      save = before.save;
      apply(true);
      if (navMode === 'fp') { syncFpAnglesFromLook(); applyFpCamera(); } else { controls.update(); updateCompass(); render(); }
      syncBack();
    }

    // ---- Setup: tour framing, no saving to this browser, Realista + both lamp regimes compiled, every shot visited once and
    // every photo decoded before `ready` ---
    controls.enabled = false;
    clearTimeout(saving);
    save = () => {};                                // the tour must not overwrite the visitor's saved view
    if (live) {
      stopTour = stop;
      cancelFocusAnim();
      clearSelection();
      for (const type of ['pointerdown', 'keydown', 'wheel']) addEventListener(type, onStop, true);
      syncBack();
    } else {
      CASA_QUALITY.motionScale = 1;                 // full resolution while the camera moves
      addEventListener('keydown', e => e.stopImmediatePropagation(), true);   // keys would walk or pan the camera
    }
    (async () => {
      await transitionVisualMode(true, hq0);
      if (!live) await Promise.all([loadHdriEnv('day'), loadHdriEnv('gold')]);
      const keys = [...new Set(V.shots.map(s => s[2]))];
      if (!live && keys.some(k => SHOTS[k].fin)) {   // preload every finish texture and shader before ready
        setLoadingUI(true, 'Preparando recorrido', 'Cargando terminaciones…', 5);
        if (pbrReal) await Promise.all(Object.keys(EXTRA_REPEAT).map(needPbr));
        for (const id of FIN_IDS) {
          const el = $(id);
          for (const o of el.options) { setFinish(id, o.value); render(); await frame(); }
          setFinish(id, el.options[0].value);
        }
        render();
        await frame();
      }
      for (let i = 0; i < keys.length && !stopped; i++) {      // overlays build their meshes and shaders compile now, not mid-tour
        setLoadingUI(true, 'Preparando recorrido', `Toma ${i + 1} de ${keys.length}…`, 100 * i / keys.length);
        enter(SHOTS[keys[i]]);
        pose(SHOTS[keys[i]], 0.5);
        render();
        await frame();
        if (regimeBusy) {                           // this shot's lamp regime compiled under the card (28): now draw it
          while (regimeBusy) await frame();
          render();
          await frame();
        }
      }
      // a missing render stops the recorder (error); live, the first slide is enough to start and a missing one stays black
      await Promise.all((live ? slides.slice(0, 1) : slides).flatMap(s => s.imgs).map(img => live ? img.decode().catch(() => {}) : img.decode()));
      if (stopped) return;
      cur = null;
      show(0);
      await frame();
      setLoadingUI(false);
      await new Promise(r => setTimeout(r, 300));  // the loading card fades out first
      ready = true;
      if (!manual) rawRaf(play);
    })().catch(e => { error = String(e && e.stack || e); setLoadingUI(false); if (live) stop(); throw e; });
  };
  {
    const m = /^#tour(?:=(horizontal|vertical|feed))?(?::(short|long|clima|wifi|seguridad|pared|preguntas|terminaciones|novedades))?$/.exec(location.hash);
    if (m) tourMode(m);
    else $('btnTour').addEventListener('click', () => { if (!stopTour) tourMode([0, innerWidth < innerHeight ? 'vertical' : 'horizontal'], true); });
  }
