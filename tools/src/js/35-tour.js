  // ---- Tour mode: scripted camera tour for the promo video (#tour, #tour=vertical, #tour=feed, #tour=horizontal:short) ----------
  // Plays once in real time in a normal browser (record it with OBS) and exposes window.__tour = { duration, captions,
  // ready, seek(t) } so tools/tour.py can render any time t exactly. Menu, dock and panels are hidden; captions, the
  // render photos, the solar chart card and the closing card are drawn here. Copy and timings live in TOUR.
  (() => {
    const TOUR = {
      cta: 'Probá la demo',                        // closing card, under its title: no brand and no contact data
      // shots: [from s, to s, shot from SHOTS below]; each shot's camera path stretches to its span. A gap before a shot
      //   (a photo block covers it) holds that shot's first frame.
      // photos: [from s, to s, [[top, bottom], ...]] realistic renders of the gallery ('room key:variant'), full frame with
      //   a slow zoom and crossfades (XF). Portrait stacks each pair, landscape shows the same list one by one. A block
      //   fades in over the shot that ends XF after its start and out over the shot that starts XF before its end.
      // captions: [from s, to s, text], faded in and out inside the span; over the 'end' shot it is the card's title.
      //   No figures of this house in them: they say what the viewer does. tools/tour.py takes its covers from the
      //   middle of captions 1, 0 and the one before last: keep those moments clear of a crossfade.
      short: {                                     // ~40 s reel: #tour=vertical or #tour=feed (or #tour=horizontal:short)
        shots: [[0, 2.4, 'hook'], [15.5, 21, 'walk'], [21, 24.5, 'sun'], [24.5, 27, 'elec'], [27, 29.5, 'agua'],
                [29.5, 32, 'thermal'], [32, 36, 'solar'], [36, 40, 'end']],
        photos: [[1.9, 16, [['estar:1', 'comedor:1'], ['cocina:1', 'dormitorio:1'], ['quincho:2', 'comedor:3'], ['quincho:3', 'dormitorio:3']]]],
        captions: [
          [0, 2.3, 'Tu casa, antes de construirla'],
          [2.3, 9.7, 'Imágenes realistas de cada ambiente'],
          [9.7, 16, 'De día y de noche'],
          [16, 21, 'Entrá y caminá cada ambiente'],
          [21, 24.5, 'Sol real según fecha y hora'],
          [24.5, 29.5, 'Eléctrica, sanitaria y losa radiante'],
          [29.5, 36, 'Confort térmico y energía solar'],
          [36, 40, 'Tu casa, antes de construirla'],
        ],
      },
      long: {                                      // ~75 s: #tour or #tour=horizontal (or #tour=vertical:long)
        shots: [[0, 3, 'hook'], [23.5, 27.5, 'plan'], [27.5, 30.5, 'approach'], [30.5, 38, 'walk'], [38, 41.5, 'sunWinter'], [41.5, 45.5, 'sun'],
                [45.5, 49, 'elec'], [49, 52.5, 'agua'], [52.5, 54.7, 'thermalWinter'], [54.7, 56.9, 'thermal'], [56.9, 59.5, 'fan'],
                [59.5, 64, 'solar'], [71, 75, 'end']],
        photos: [
          [2.5, 24, [['estar:1', 'comedor:1'], ['cocina:1', 'dormitorio:1'], ['quincho:2', 'estar:2'], ['comedor:2', 'cocina:2'], ['vestidor:1', 'bano_ppal:2']]],
          [63.5, 71.5, [['comedor:3', 'quincho:3'], ['cocina:3', 'dormitorio:3']]],
        ],
        captions: [
          [0, 3, 'Tu casa, antes de construirla'],
          [3, 13, 'Imágenes realistas de cada ambiente'],
          [13, 24, 'Compará estilos y materiales'],
          [24, 27.5, 'A partir de tus planos y tu terreno'],
          [27.5, 30.5, 'Desde el celu, sin instalar nada'],
          [30.5, 38, 'Recorrela en primera persona'],
          [38, 41.5, 'Cómo entra el sol todo el año'],
          [41.5, 45.5, 'Día y noche, según fecha y hora'],
          [45.5, 49, 'Eléctrica: bocas y circuitos'],
          [49, 52.5, 'Agua, cloaca, pluvial y losa radiante'],
          [52.5, 56.9, 'Confort térmico en invierno y verano'],
          [56.9, 59.5, 'Flujo de aire del ventilador de techo'],
          [59.5, 64, 'Paneles solares: generación y consumo'],
          [64, 70, 'Y de noche, con cada luz encendida'],
          [71, 75, 'Tu casa, antes de construirla'],
        ],
      },
    };
    const m = /^#tour(?:=(horizontal|vertical|feed))?(?::(short|long))?$/.exec(location.hash);
    if (!m) return;
    const V = TOUR[m[2] || (m[1] === 'vertical' || m[1] === 'feed' ? 'short' : 'long')];
    const duration = V.shots[V.shots.length - 1][1];

    // ---- Shots: plan coordinates (x east, z south, y up from the floor) as in ROOM_PRESETS -------------------------
    // cam: [[eye, look], ...] keyframes spread evenly over the shot; v: the same for a portrait frame (else the
    // landscape path is widened automatically). real false = Plano mode; hud: overlay shown; sun / fov: [[u, value], ...];
    // fp: eye-level lens; badges: AC °C badges shown until that u.
    const eye = (x, z, h = 1.65) => [x, groundAt(x, z) + h, z];
    const arc = (c, r, h, a0, a1, n = 5) => Array.from({ length: n }, (_, i) => {    // a = 0 looks from the street (south)
      const a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180;
      return [[c[0] + r * Math.sin(a), h, c[2] + r * Math.cos(a)], c];
    });
    const SHOTS = {
      plan: { real: false, cam: [[[14.3, 29, 18.8], [14, 0, 18.8]], [[27, 28, 19], [14, 0, 19]], [[37, 15, 19.5], [14, 0, 19]]],
              v: [[[13.2, 35, 15.0], [13.2, 0, 14.6]], [[14, 36, 33], [14, 0, 19]], [[14, 19, 44], [14, 0, 19.5]]] },
      hook: { season: 'summer', hour: 19.0, cam: arc([14, 0.5, 20], 27, 20, -28, -6, 3) },   // short opening: a slow slice of the orbit
      approach: { season: 'summer', hour: 17.5, fp: true, door: true, cam: [[eye(12.9, 40), [12.8, 1.5, 30]], [eye(12.8, 33.2), [12.78, 1.45, 28.9]]] },
      walk: { hour: 14.5, fp: true, door: true, cam: [
        [[13.0, 1.62, 30.4], [12.95, 1.45, 27.0]], [[13.0, 1.6, 28.2], [12.0, 1.35, 25.6]], [[12.0, 1.6, 27.3], [9.2, 1.2, 27.5]],
        [[11.6, 1.58, 25.0], [9.8, 1.3, 22.5]], [[11.3, 1.52, 23.0], [10.3, 1.25, 20.8]]] },
      sunWinter: { season: 'winter', sun: [[0, 9.5], [1, 14.5]], cam: [[[27, 16, 37.5], [14, 0, 20]], [[24.5, 14.5, 39.5], [13.5, 0.3, 20]]] },
      sun: { season: 'summer', sun: [[0, 16.5], [0.72, 20.6], [1, 21.2]], cam: [[[27, 16, 37.5], [14, 0, 20]], [[24.5, 14.5, 39.5], [13.5, 0.3, 20]]] },
      elec: { hud: 'elec', cam: [[[14.3, 24, 18.8], [14, 0, 18.8]], [[14.25, 20, 18.8], [14, 0, 18.8]]],
              v: [[[14, 33, 19.3], [14, 0, 18.8]], [[14, 29, 19.25], [14, 0, 18.8]]] },
      agua: { hud: 'agua', cam: [[[13.2, 30, 20.8], [13.5, 0, 20.3]], [[2, 17, 36], [13.5, -0.8, 17.5]]] },
      thermalWinter: { hud: 'hvac', hvac: 'heat', season: 'winter', hour: 10, badges: 1, cam: [[[6.8, 17.5, 29], [13.5, 0.5, 17.8]], [[5.5, 19, 24], [13.5, 0.5, 17.8]]] },
      thermal: { hud: 'hvac', hvac: 'cool', season: 'summer', hour: 15.5, badges: 1, cam: [[[5.5, 19, 24], [13.5, 0.5, 17.8]], [[6.8, 17.5, 29], [13.5, 0.5, 17.8]]] },
      fan: { hud: 'hvac', hvac: 'cool', season: 'summer', hour: 15.5, fov: [[0, 60], [1, 60]], cam: [                // inside the quincho
        [[17.35, 2.15, 25.75], [15.55, 1.8, 23.66]], [[17.0, 1.95, 25.35], [15.5, 1.6, 23.5]]] },
      solar: { hud: 'solar', season: 'summer', hour: 13, card: true, cam: [[[23.5, 12, -0.5], [14.5, 3.4, 12.5]], [[19.5, 14.5, 2.5], [14.5, 3.4, 12.5]]],
              v: [[[14.6, 15, -4], [14.4, 7, 13]], [[14.5, 17, -1.5], [14.4, 7.5, 13]]] },
      end: { season: 'summer', hour: 21.6, end: true, cam: arc([14, 1, 19], 36, 17, 15, 45) },
    };
    const HUDS = { elec: elecPlan, agua: aguaPlan, hvac: hvacSim, solar: solarPlan };
    const ox = world.position.x, oz = world.position.z;
    const curve = keys => new THREE.CatmullRomCurve3(keys.map(p => new THREE.Vector3(p[0] + ox, p[1], p[2] + oz)), false, 'centripetal');
    for (const s of Object.values(SHOTS)) {
      for (const [k, keys] of [['land', s.cam], ['port', s.v]]) if (keys) s[k] = { pos: curve(keys.map(c => c[0])), look: curve(keys.map(c => c[1])) };
    }

    // ---- Overlay UI (captions, dip to black between shots, solar chart card, closing card) --------------------------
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
      #tourChart .sl-kpis { grid-template-columns: repeat(3, 1fr); gap: .8vh; margin-top: 1.2vh; }
      #tourChart .sl-kpi { padding: .7vh .8vw; border-radius: 1vh; }
      #tourChart .sl-kpi small { font-size: 1.35vh; }
      #tourChart .sl-kpi strong { font-size: 2.3vh; }
      #tourEnd { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 3vh; padding: 0 6vw;
        text-align: center; background: radial-gradient(ellipse at 50% 45%, rgb(5 9 14 / .5), rgb(5 9 14 / .88)); opacity: 0; }
      #tourEnd h2 { margin: 0; max-width: 78vw; font-size: 8vh; font-weight: 800; line-height: 1.06; letter-spacing: -.02em; text-wrap: balance; }
      #tourEnd .cta { margin: 1vh 0 0; padding: .35em 1.1em; border-radius: 999px; background: rgb(255 255 255 / .16);
        border: 1px solid rgb(255 255 255 / .55); font-size: 3.8vh; font-weight: 700; }
      #tourCap small { display: block; margin-top: .7em; font-size: 2.3vh; font-weight: 650; text-shadow: 0 0 .5em #000, 0 0 .2em #000; }
      #tourCap small:empty { display: none; }
      #tourPhotos, .tp-slide { position: absolute; inset: 0; }
      .tp-slide { display: flex; flex-direction: column; gap: .5vw; background: #05080c; visibility: hidden; }
      .tp-slide div { flex: 1; min-height: 0; overflow: hidden; }
      .tp-slide img { display: block; width: 100%; height: 100%; object-fit: cover; }
      @media (orientation: portrait) {
        #tourCap { bottom: 35vh; }           /* 9:16: the text sits at 55-65 % of the height, clear of the apps' own UI */
        #tourCap span { font-size: 6.4vw; }
        #tourChart { left: 6vw; right: 6vw; top: 9vh; width: auto; transform: none; padding: 2.2vw 3vw 2vw; border-radius: 2.4vw; }
        #tourChart h3 { font-size: 4.2vw; }
        #tourChart .sl-legend { font-size: 2.8vw; }
        #tourChart .sl-legend i { width: 2.4vw; height: 2.4vw; }
        #tourChart .sl-kpis { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 1.2vw; }
        #tourChart .sl-kpi { padding: 1vw 1.2vw; }
        #tourChart .sl-kpi small { font-size: 2.1vw; }
        #tourChart .sl-kpi strong { font-size: 3vw; }
        #tourEnd { gap: 3.4vw; }
        #tourEnd h2 { font-size: 10.5vw; max-width: 86vw; }
        #tourEnd .cta { font-size: 5.6vw; }
        #tourCap small { font-size: 3.1vw; }
      }
      @media (orientation: portrait) and (min-aspect-ratio: 3/4) { #tourCap { bottom: 12vh; } }   /* 4:5 feed: nothing covers it */`;
    document.head.append(css);
    const ui = document.createElement('div');
    ui.id = 'tourUi';
    ui.innerHTML = '<div id="tourDip"></div><div id="tourChart"></div><div id="tourPhotos"></div><div id="tourEnd"><h2></h2><p class="cta"></p></div>'
      + '<div id="tourCap" role="status"><span></span><small></small></div>';
    document.body.append(ui);
    const strays = () => { for (const e of [...document.documentElement.children]) if (e !== document.head && e !== document.body) e.remove(); };
    new MutationObserver(strays).observe(document.documentElement, { childList: true });   // widgets injected by filtering software
    strays();
    const capEl = $('tourCap'), capTxt = capEl.firstChild, dipEl = $('tourDip'), chartEl = $('tourChart'), endEl = $('tourEnd');
    // Scene labels (°C badges, plan marks) keep clear of the caption and the chart card: the declutter pass (05) takes
    // their screen boxes as labels already placed, so a label under them is hidden
    const keepOut = new THREE.Object3D();
    scene.add(keepOut);
    const boxLabel = (el, prio) => ({ obj: keepOut, prio, show() {}, corners: q => {
      const r = el.getBoundingClientRect(), W = canvas.clientWidth, H = canvas.clientHeight;
      for (let i = 0; i < 4; i++) q[i].set((i & 1 ? r.right : r.left) / W * 2 - 1, 1 - (i & 2 ? r.top : r.bottom) / H * 2, 0.5).unproject(camera);
    } });
    const capBox = boxLabel(capTxt, 1e9), chartBox = boxLabel(chartEl, 1e9 - 1);
    labelSources.push(() => [+capEl.style.opacity > 0 && capTxt.textContent && capBox, +chartEl.style.opacity > 0 && chartBox].filter(Boolean));
    endEl.querySelector('.cta').textContent = TOUR.cta;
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
        s.imgs.forEach((img, j) => {
          const d = (i + j) % 2 ? 1 : -1;
          img.style.transform = `scale(${(1.05 + d * 0.06 * u).toFixed(4)}) translateX(${(d * 1.6 * u).toFixed(3)}%)`;
        });
      });
    }
    const dipAt = V.shots.map(s => s[0]).filter(a => !(V.photos || []).some(([p0, p1]) => a >= p0 && a <= p1));   // under a photo: no dip
    function fillChart() {                         // the solar HUD's monthly chart and key figures, restyled for video
      const hud = $('solarHud'), pick = el => { const c = el.cloneNode(true); c.removeAttribute('id'); for (const e of c.querySelectorAll('[id]')) e.removeAttribute('id'); return c; };
      chartEl.replaceChildren(Object.assign(document.createElement('h3'), { textContent: 'Generación y consumo por mes' }));
      const legend = hud.querySelector('.sl-legend'), chart = $('solarChart'), kpis = $('solarKpis');
      if (legend) chartEl.append(pick(legend));
      if (chart) chartEl.append(pick(chart));
      if (kpis) {
        const k = pick(kpis);
        for (const c of [...k.children]) if (!/^(Genera|Consume|Ahorro|Repago)$/.test((c.querySelector('small') || c).textContent.trim())) c.remove();
        for (const v of k.querySelectorAll('strong')) v.textContent = v.textContent.replace('$ ', '$\u00a0');
        chartEl.append(k);
      }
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
      $('hq').checked = real && CASA_QUALITY.hqAllowed;
      $('roof').checked = real && (!s.hud || s.hud === 'solar');
      $('tags').checked = $('roomTags').checked = false;                   // 3D labels clutter a moving shot
      $('pvShow').checked = true;
      $('night').checked = elev() < 3;
    };
    let cur = null;
    function enter(s) {
      cur = s;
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
      if (s.card) fillChart();
    }
    const ease = u => 0.5 - 0.5 * Math.cos(Math.PI * u);
    const lerpKeys = (keys, u) => {                // piecewise linear [[u, value], ...]
      let i = 0;
      while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
      const [u0, a] = keys[i], [u1, b] = keys[i + 1];
      return a + (b - a) * Math.min(1, Math.max(0, (u - u0) / (u1 - u0)));
    };
    const setBadges = on => {                      // AC °C badges: on over the map, off for close-ups that they would clutter
      const b = $('hvacShowBadges');
      if (b && b.checked !== on) { b.checked = on; b.dispatchEvent(new Event('change')); }
    };
    const pos = new THREE.Vector3(), look = new THREE.Vector3();
    function pose(s, u) {
      if (s.hud === 'hvac') setBadges(u < (s.badges || 0));
      if (s.sun) {
        const h = Math.round(lerpKeys(s.sun, u) * 600) / 600;               // 6 s steps: no relight for sub-pixel changes
        if (h !== sunHour) { sunHour = h; $('night').checked = elev() < 3; lightState.override = null; apply(true); }
      }
      const portrait = camera.aspect < 1, path = portrait && s.port || s.land, k = ease(u);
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
    }
    const FADE = 0.35, DIP = 0.25;
    function show(t) {
      const shot = V.shots.find(([a, b]) => t < b) || V.shots[V.shots.length - 1], s = SHOTS[shot[2]];
      if (s !== cur) enter(s);
      pose(s, Math.min(1, Math.max(0, (t - shot[0]) / (shot[1] - shot[0]))));
      const cap = V.captions.find(([a, b]) => t >= a && t < b) || (t >= duration ? V.captions[V.captions.length - 1] : null);
      const capO = cap ? Math.max(0, Math.min(1, (t - cap[0]) / FADE, cap[1] >= duration ? 1 : (cap[1] - t) / FADE)) : 0;
      const txt = cap ? cap[2] : '';
      capEl.lastChild.textContent = s.hud && t >= shot[0] ? AVISO.mini : '';
      if (s.end && t >= shot[0]) {
        endEl.firstChild.textContent = txt;
        endEl.firstChild.style.opacity = capO;
        endEl.style.opacity = Math.min(1, (t - shot[0]) / 0.6);
        capEl.style.opacity = 0;
      } else {
        endEl.style.opacity = 0;
        if (capTxt.textContent !== txt) capTxt.textContent = txt;
        capEl.style.opacity = capO;
        capEl.style.transform = `translate(-50%, ${((1 - capO) * 0.6).toFixed(3)}em)`;
      }
      chartEl.style.opacity = s.card ? Math.max(0, Math.min(1, (t - shot[0] - (camera.aspect < 1 ? 1.6 : 0.6)) / 0.5)) : 0;   // portrait: panels first
      dipEl.style.opacity = Math.max(0, ...dipAt.map(a => 1 - Math.abs(t - a) / DIP));
      showPhotos(t);
      render();
    }

    // ---- Clock: real time when playing on its own; tools/tour.py drives __tour.seek(t) frame by frame ---------------
    // rAF timestamps follow the tour clock once seek() is used, so the fan and AC airflow animate the same in every run.
    let manual = false, tNow = 0, ready = false, error = '';
    const rawRaf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => rawRaf(now => cb(manual ? tNow * 1000 : now));
    const frame = () => new Promise(r => rawRaf(() => rawRaf(r)));
    let last = 0;
    function play(now) {
      if (manual) return;
      if (last) tNow = Math.min(duration, tNow + Math.min(0.1, (now - last) / 1000));   // a stall (shader compile) pauses
      last = now;
      show(tNow);
      if (tNow < duration) rawRaf(play);
    }
    window.__tour = {
      duration,
      captions: V.captions.map(c => c.slice()),
      get ready() { return ready; },
      get error() { return error; },               // set when the setup failed (the recorder stops with it)
      seek(t) {
        manual = true;
        tNow = Math.min(duration, Math.max(0, t));
        show(tNow);
        return frame().then(() => tNow);
      },
    };

    // ---- Setup: tour framing, no saving to this browser, HD + both lamp regimes compiled, every shot visited once and
    // every photo decoded before `ready` ---
    CASA_QUALITY.motionScale = 1;                   // full resolution while the camera moves
    controls.enabled = false;
    save = () => {};                                // the tour must not overwrite the visitor's saved view
    addEventListener('keydown', e => e.stopImmediatePropagation(), true);   // keys would walk or pan the camera
    (async () => {
      await transitionVisualMode(true, true);
      await loadHdriEnv();
      const keys = [...new Set(V.shots.map(s => s[2]))];
      for (let i = 0; i < keys.length; i++) {      // overlays build their meshes and shaders compile now, not mid-tour
        setLoadingUI(true, 'Preparando recorrido', `Toma ${i + 1} de ${keys.length}…`, 100 * i / keys.length);
        enter(SHOTS[keys[i]]);
        pose(SHOTS[keys[i]], 0.5);
        render();
        await frame();
      }
      await Promise.all(slides.flatMap(s => s.imgs).map(img => img.decode()));   // a missing render stops the recorder (error)
      show(0);
      await frame();
      setLoadingUI(false);
      await new Promise(r => setTimeout(r, 300));  // the loading card fades out first
      ready = true;
      if (!manual) rawRaf(play);
    })().catch(e => { error = String(e && e.stack || e); setLoadingUI(false); throw e; });
  })();
