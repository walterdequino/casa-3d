  // ---- Finishes to compare live: kitchen fronts, worktop, TV wall and floor ------------------------------------------
  // The selects live in the element card (shell.html, #insFin) with data-keep, so 30-persistence-ui.js remembers them and
  // sends them in the shared link. The first option of each is the house as designed. Cards show the ones that concern them:
  // the kitchen's furniture, the TV panel, and the room cards (a tap on the floor).
  {
    const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b), kWood = linMean(doorWoodTex.image), kMarble = linMean(marbleTex.image);
    // Colours as linear albedo. On the procedural textures (3D) they are divided by the texture's own mean; in Realista the
    // photo carries the colour and the tint only trims it.
    const onWood = c => lin(c[0] / kWood[0], c[1] / kWood[1], c[2] / kWood[2]), onMarble = c => lin(c[0] / kMarble[0], c[1] / kMarble[1], c[2] / kMarble[2]);
    const keep = m => ({ map: m.map, normalMap: m.normalMap, roughness: m.roughness, color: m.color.clone(), set: m.map === marbleTex ? 'marble' : 'walnut' });
    const ash = dark => ({ map: doorWoodTex, normalMap: doorWoodNorm, roughness: 0.52, color: onWood([0.40 * dark, 0.295 * dark, 0.205 * dark]), set: 'ash', tint: lin(0.93 * dark, dark, 0.96 * dark) });
    const lacquer = dark => ({ map: null, normalMap: null, roughness: 0.5, color: lin(0.205 * dark, 0.190 * dark, 0.172 * dark), set: 'lacquer' });      // no photo: a plain matt coat
    const travertine = { map: marbleTex, normalMap: null, roughness: 0.42, color: onMarble([0.70, 0.575, 0.42]), set: 'travertine', tint: lin(0.93, 0.95, 1.0) };
    const { fronts, worktop, tvWall, skirting } = FINISHES;
    const base = new Map([...fronts, ...worktop, ...tvWall].map(m => [m, keep(m)]));      // taken now, with the drawn textures on: in Realista they hold the photos
    const use = (mats, f) => Promise.all(mats.map((m, i) => refinish(m, f ? f(i) : base.get(m))));
    const skirtColor = skirting.color.clone();
    const APPLY = {
      finFrente: v => use(fronts, v === 'fresno' ? i => ash(i ? 0.80 : 1) : v === 'laca' ? i => lacquer(i ? 0.80 : 1) : null),      // fronts first, carcasses a step darker
      finMesada: v => use(worktop, v === 'travertino' ? () => travertine : null),
      finTv: v => use(tvWall, v === 'travertino' ? () => travertine : null),
      finPiso: v => {
        const k = v === 'arena' ? [1.42, 1.20, 0.90] : v === 'grafito' ? [0.42, 0.42, 0.43] : [1, 1, 1], was = floorTint.clone();
        floorTint.setRGB(...k);
        floorMat.color.multiply(lin(k[0] / was.r, k[1] / was.g, k[2] / was.b));
        skirting.color.copy(skirtColor).multiply(floorTint);
      },
    };
    for (const [id, fn] of Object.entries(APPLY)) $(id).addEventListener('change', async e => { const done = fn(e.target.value); render(); await done; render(); });
  }
  const FLOOR_ROOMS = /^(vestidor|dormitorio|oficina[12]|pasillo|cocina|comedor|estar)$/, ROOM_FINISHES = { cocina: ['finFrente', 'finMesada'], estar: ['finTv'] };
  function finishCard(info) {                      // which selects this card shows (called by showInspector, 29)
    const show = !info ? [] : info.isRoom ? (FLOOR_ROOMS.test(info.roomKey) ? ['finPiso', ...(ROOM_FINISHES[info.roomKey] || [])] : []) : info.finishes || [];
    $('insFin').hidden = !show.length;
    for (const l of $('insFin').querySelectorAll('label')) l.hidden = !show.includes(l.htmlFor);
  }
