  // ---- Quincho ceiling fan (52" DC) between the island and the table + its airflow + felt cooling in the AC panel ----
  // Product: Luz Desing LDV34400-N "Alisio" negro (Argentina): Ø 132 cm, DC motor 40 W, 6 speeds (~240 rpm), wall-mountable
  // remote, timer 1/2/4 h, summer/winter mode, ~50 dB, 220-240 V, 6 kg, motor IP20 for covered galleries; ~7000-9000 m³/h at
  // full speed (the maker's answer in its store): https://www.luzdesing.com.ar/productos/ventilador-de-techo-alisio-negro-control-remoto-diseno-1321-m-negro-3/50436
  // Felt cooling: ASHRAE 55-2020 elevated air speed, cooling effect = drop of air + radiant temperature that gives the same SET
  // in still air (two-node model as in the CBE Thermal Comfort Tool / pythermalcomfort cooling_effect), 31 °C, 45 % RH,
  // 1.1 met, 0.5 clo: 0.8 m/s -> 3.4 °C, 1.0 m/s -> 3.7 °C, 1.2 m/s -> 4.0 °C. A fan never lowers the air temperature.
  // Draw calls: static fan body 1 (batched), remote holder 1, rotor 1 (instanced, spins), airflow 1 (Points, only while shown).
  const quinchoFan = (() => {
    const FX = 15.55, FZ = 23.66, CEIL = 2.56, BLADE_Y = 2.305, R = 0.66;   // between island pendants and table pendant
    const fanMat = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.5, metalness: 0.45 });
    const fanG = new THREE.Group();
    tagInfo(fanG, {
      name: 'Ventilador de Techo DC 52" (Quincho)', cat: 'Climatización · Quincho', w: 2 * R, h: CEIL - 2.265, d: 2 * R, y0: 2.265, y1: CEIL,
      notes: [
        'Luz Desing LDV34400-N «Alisio» negro: Ø 132 cm (52") · motor DC 40 W · 220–240 V · 6 kg · apto galería semicubierta',
        '6 velocidades (≈ 240 rpm máx.) · control remoto con soporte amurado junto a la llave del Quincho · temporizador 1/2/4 h · ≈ 50 dB',
        'Instalación: boca de techo con caja octogonal reforzada y gancho (circuito C3) · corte de fase en el 4º módulo de la llave IP55 del Quincho (junto a PV1)',
        'Caudal ≈ 7.000–9.000 m³/h en velocidad máxima (dato del vendedor, respuesta de Luz Desing en su tienda: sin ensayo, tomado como supuesto)',
        'Modo invierno: invierte el giro a baja velocidad y baja el aire tibio del cielorraso sin corriente directa',
        'Aspas a +2,31 m (25 cm bajo el cielorraso) · centrado entre isla y mesa (x 15,55 · z 23,66) · libre de colgantes, spots y faja de madera',
        'No enfría el aire: baja la temperatura que se siente. Con 31 °C y 45 % HR, sentado y con ropa de verano (estimación con el método SET de ASHRAE 55, sacada de la herramienta CBE y no recalculada en el visor): −3,4 °C a 0,8 m/s · −3,7 °C a 1,0 m/s · −4,0 °C a 1,2 m/s · cerca de 35 °C el efecto cae: el aire ya casi no le saca calor a la piel',
        'Más de 0,8 m/s pide control a mano de los ocupantes (ASHRAE 55): el remoto lo cumple',
        'Flujo 3D (ilustrativo, velocidades supuestas): columna que baja y se abre a ras del piso; color según velocidad (verde agua < 0,5 m/s · celeste ≈ 1 m/s · azul/violeta > 1,5 m/s)',
        'Fuentes: luzdesing.com.ar (LDV34400-N) · ASHRAE 55-2020 §5.3.3 · CBE Thermal Comfort Tool (comfort.cbe.berkeley.edu)'
      ]
    });
    const part = (geo, y) => { const m = new THREE.Mesh(geo, fanMat); m.position.set(FX, y, FZ); fanG.add(m); };
    part(new THREE.CylinderGeometry(0.075, 0.085, 0.07, 24), CEIL - 0.035);   // canopy on the slab
    part(new THREE.CylinderGeometry(0.013, 0.013, 0.12, 10), 2.43);           // short downrod
    part(new THREE.CylinderGeometry(0.115, 0.13, 0.075, 32), 2.335);          // flat DC motor housing
    part(new THREE.CylinderGeometry(0.07, 0.115, 0.035, 24), 2.28);           // bottom cap (+2,265 m)
    // 3 pitched blades with a narrow integrated root, tapering wider to the tip: one InstancedMesh, so the static
    // batching leaves it alone and the rotor group can spin
    const L = R - 0.10, bladeGeo = new THREE.BoxGeometry(L, 0.008, 1, 6, 1, 1), bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const r = bp.getX(i) + L / 2 + 0.10;
      bp.setZ(i, bp.getZ(i) * (r < 0.101 ? 0.045 : 0.12 + 0.045 * (r - 0.193) / (R - 0.193)));
    }
    bladeGeo.rotateX(0.15).translate(L / 2 + 0.10, 0, 0);
    bladeGeo.computeVertexNormals();
    const blades = new THREE.InstancedMesh(bladeGeo, fanMat, 3);
    for (let k = 0; k < 3; k++) blades.setMatrixAt(k, new THREE.Matrix4().makeRotationY(k * Math.PI * 2 / 3));
    const rotor = new THREE.Group();
    rotor.position.set(FX, BLADE_Y, FZ);
    rotor.add(blades);
    fanG.add(rotor);
    realView.add(fanG);
    // Remote's wall holder on the quincho switch wall (east face x 13,554), beside the switch box at z 25,48
    const holderG = new THREE.Group();
    tagInfo(holderG, {
      name: 'Soporte de Pared del Control Remoto (Ventilador Quincho)', cat: 'Climatización · Quincho', w: 0.07, h: 0.15, d: 0.022, y0: 1.075, y1: 1.225,
      notes: ['Junto a la llave IP55 del Quincho (su 4º módulo corta el ventilador) · centro a +1,15 m NPT', 'El remoto se saca del soporte para usarlo desde la mesa o la isla']
    });
    const holder = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.15, 0.07), fanMat);
    holder.position.set(13.565, 1.15, 25.70);
    holderG.add(holder);
    realView.add(holderG);

    // ---- Airflow: particles down a column under the blades that turns into a radial wall jet on the floor ----
    // Analytic field for full summer speed: ~2.1 m/s under the blades easing to ~1.1 m/s at 0.6 m, slower at the column
    // edge; the floor jet slows as 1/r^0.8. Paths end where they meet the island, the table top, the counter or the room edge.
    // ponytail: no recirculation and no obstacle wakes; a CFD-like field would need a solver, this only shows the pattern.
    const N = 420, Y0 = 2.25, Y1 = 0.60, RT = 0.40, LC = Y0 - Y1, LT = RT * Math.PI / 2, TIME = 0.55;
    const blocked = (x, y, z) => x < 13.62 || x > 17.64 || z < 20.57 || z > 26.03 || z < 21.32 && y < 0.92 ||
      x > 14.75 && x < 16.35 && z > 22.29 && z < 23.00 && y < 0.93 ||                 // island
      x > 14.65 && x < 16.65 && z > 24.22 && z < 25.14 && y > 0.69 && y < 0.78;       // table top (air passes under it)
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 4), meta = [];
    const at = (m, d, out) => {                    // point at distance d along particle m's path (plan coordinates)
      let r, y;
      if (d < LC) { const k = d / LC; r = m.r0 * (0.92 + 0.28 * k * k); y = Y0 - LC * k; }
      else if (d < LC + LT) { const a = (d - LC) / RT; r = m.r0 * 1.2 + RT * (1 - Math.cos(a)); y = Y1 - RT * Math.sin(a); }
      else { const f = d - LC - LT; r = m.r0 * 1.2 + RT + f; y = Y1 - RT + 0.03 * f; }
      out[0] = FX + m.c * r; out[1] = y; out[2] = FZ + m.s * r;
      return out;
    };
    const speed = (m, d) => {                      // m/s at full speed
      const edge = 1 - 0.3 * (m.r0 / 0.62) ** 2;
      if (d < LC) return (2.1 - 1.0 * d / LC) * edge;
      if (d < LC + LT) return 1.1 * edge;
      return Math.max(0.15, 1.1 * edge * ((m.r0 * 1.2 + RT) / (m.r0 * 1.2 + RT + d - LC - LT)) ** 0.8);
    };
    {
      let sd = 52;                                 // fixed seed: same pattern on every load
      const fr = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
      const p = [0, 0, 0];
      for (let i = 0; i < N; i++) {
        const th = fr() * Math.PI * 2, m = { c: Math.cos(th), s: Math.sin(th), r0: 0.62 * Math.sqrt(0.04 + 0.96 * fr()), end: 0 };
        while (m.end < LC + LT + 3.2 && !blocked(...at(m, m.end, p))) m.end += 0.04;
        m.d = fr() * m.end;
        meta.push(m);
      }
    }
    // speed colour ramp (m/s): sea green -> sky blue -> blue -> violet
    const RAMP = [[0.2, 0x9fe3cf], [0.5, 0x3cc3a6], [1.0, 0x22a6e0], [1.5, 0x2f5fd0], [2.1, 0x6a2fc2]].map(([v, h]) => [v, new THREE.Color(h)]);
    const tint = new THREE.Color();
    const ramp = v => {
      if (v <= RAMP[0][0]) return tint.copy(RAMP[0][1]);
      for (let i = 1; i < RAMP.length; i++) if (v <= RAMP[i][0]) return tint.copy(RAMP[i - 1][1]).lerp(RAMP[i][1], (v - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0]));
      return tint.copy(RAMP[RAMP.length - 1][1]);
    };
    const flowGeo = new THREE.BufferGeometry();
    flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 4));   // rgba: paths fade in and out
    const flow = new THREE.Points(flowGeo, new THREE.PointsMaterial({ size: 0.11, map: glowTex, vertexColors: true, transparent: true, depthWrite: false }));
    flow.frustumCulled = false;
    flow.renderOrder = 10;
    const flowG = noPick(new THREE.Group());
    flowG.visible = false;
    flowG.add(flow);
    world.add(flowG);                              // like the AC jets: shown in plan and realistic modes
    let reverse = false;                           // winter: slow updraft in the middle
    const tmp = [0, 0, 0];
    function advance(dt) {
      for (let i = 0; i < N; i++) {
        const m = meta[i];
        let v = speed(m, m.d);
        if (reverse) v *= 0.3;
        m.d += (reverse ? -1 : 1) * v * dt * TIME;
        if (m.d >= m.end) m.d -= m.end; else if (m.d < 0) m.d += m.end;
        at(m, m.d, tmp);
        pos.set(tmp, i * 3);
        const c = ramp(reverse ? v : speed(m, m.d)), a = Math.min(1, m.d / 0.15, (m.end - m.d) / 0.35);
        col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b; col[i * 4 + 3] = a;
      }
      flowGeo.attributes.position.needsUpdate = flowGeo.attributes.color.needsUpdate = true;
    }

    // ---- Spin + flow loop: while the flow is shown, the fan's card is open, or the fan is close and in view and the user
    // touched something in the last 20 s (an idle viewer stops drawing); never with reduced motion ----
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const fanW = new THREE.Vector3(FX, BLADE_Y, FZ).add(world.position);   // world is only translated
    const sphere = new THREE.Sphere(fanW, R + 0.2), frustum = new THREE.Frustum(), pv = new THREE.Matrix4();
    const near = () => {
      if (!realView.visible || camera.position.distanceTo(fanW) > 10) return false;
      camera.updateMatrixWorld();
      return frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(sphere);
    };
    let lastInput = performance.now();
    for (const ev of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart']) addEventListener(ev, () => { lastInput = performance.now(); kick(); }, { passive: true });
    const live = () => !reduceMotion.matches && !document.hidden
      && (flowG.visible || selTarget === fanG || (performance.now() - lastInput < 20000 && near()));
    let raf = 0, last = 0, lastDraw = 0;
    function step(now) {
      raf = 0;
      if (!live()) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      rotor.rotation.y += (reverse ? 1 : -1) * dt * Math.PI * 2 * (flowG.visible && !reverse ? 1.0 : 0.45);
      if (flowG.visible) advance(dt);
      if (flowG.visible || now - lastDraw > 33) { lastDraw = now; render(); }    // spinning alone: ~30 fps is enough
      raf = requestAnimationFrame(step);
    }
    const kick = () => { if (!raf && live()) { last = 0; raf = requestAnimationFrame(step); } };
    // Any frame (the camera moved, a toggle changed) may bring the fan into view: check right before it is drawn
    const fanPrevHook = scene.onBeforeRender;
    scene.onBeforeRender = (...a) => { fanPrevHook.apply(scene, a); kick(); };

    // ---- Toggles: AC panel (summer mode shows it on open) and the fan / quincho cards ----
    function setFlow(on) {
      flowG.visible = on;
      for (const cb of document.querySelectorAll('.fan-flow-cb')) cb.checked = on;
      if (on) advance(0);                          // also the still picture with reduced motion
      kick();
      render();
    }
    const hud = $('hvacHud'), diag = $('hvacDiag'), layers = $('hvacShowFlow') && $('hvacShowFlow').closest('.hv-layers');
    const flowToggle = () => {
      const lbl = document.createElement('label'), cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'fan-flow-cb';
      cb.checked = flowG.visible;
      cb.addEventListener('change', () => setFlow(cb.checked));
      lbl.append(cb, ' Ventilador quincho');
      return lbl;
    };
    if (hud && diag && layers) {
      layers.append(flowToggle());
      const box = document.createElement('div');
      box.className = 'hv-diag';
      box.innerHTML = '<div class="hv-diag-item"><span class="hv-dot ok"></span><span></span></div>';
      const txt = box.querySelector('span:last-child');
      diag.after(box);
      let was = null;
      const sync = () => {
        const b = hud.querySelector('[data-hvmode].on'), key = hud.hidden ? '' : (b ? b.dataset.hvmode : 'cool');
        // The −3,4 to −4,0 °C figure holds at 31 °C and 45 % RH (header): say so against the panel's outdoor temperature
        const ext = hvacSim.extTemp ? hvacSim.extTemp() : 31, c = ext.toFixed(0);
        const t = key === 'heat'
          ? 'Quincho · ventilador de techo en modo invierno: giro inverso a baja velocidad, mezcla el aire tibio del cielorraso sin corriente.'
          : 'Quincho (sin aire acondicionado) · ventilador de techo DC 52": no enfría el aire, baja lo que se siente. '
            + (ext >= 35 ? `Con ${c} °C afuera refresca poco: el aire está cerca de la temperatura de la piel y casi no le saca calor (los −3,4 a −4,0 °C de ASHRAE 55 valen a 31 °C).`
              : ext < 26 ? `Con ${c} °C afuera no hace falta para refrescar.`
              : `Sensación −3,4 a −4,0 °C bajo el ventilador (0,8–1,2 m/s · ASHRAE 55, SET), calculada a 31 °C y 45 % HR; ahora hay ${c} °C afuera${Math.abs(ext - 31) > 2 ? ': tomalo como orden de magnitud' : ''}.`);
        if (txt.textContent !== t) txt.textContent = t;   // this node is inside the observed HUD: write only on change
        if (key === was) return;
        was = key;
        reverse = key === 'heat';
        setFlow(key === 'cool');                   // opening in summer (or switching to it) shows the flow; closing or winter hides it
      };
      new MutationObserver(sync).observe(hud, { attributes: true, attributeFilter: ['hidden', 'class'], childList: true, subtree: true });
    }
    // The inspector rebuilds #insMeta on every card: add the switch under the fan's and the quincho's notes
    new MutationObserver(() => {
      const meta = $('insMeta');
      if ((selTarget !== fanG && selTarget !== roomPickMeshes.quincho) || meta.querySelector('.fan-flow-cb')) return;
      const row = document.createElement('div');
      row.className = 'hv-layers';
      const lbl = flowToggle();
      lbl.lastChild.textContent = ' Mostrar flujo de aire del ventilador de techo';
      row.append(lbl);
      meta.append(row);
    }).observe($('insMeta'), { childList: true });

    return { setFlow, group: fanG };
  })();

  // Key numbers of the engineering panels in their design state (no dependence on the hour or on what is open), as one flat
  // object: read by automatic checks to catch a number that changed without anyone noticing
  window.__casaSummary = () => Object.assign({}, ...[hvacSim, elecPlan, redPlan, aguaPlan, solarPlan, recsPanel, segPlan].map(p => (p.summary ? p.summary() : {})));   // segPlan: 33h, declared with var
