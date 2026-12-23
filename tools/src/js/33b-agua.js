  // ---- Sanitary Installation Plan: cold/hot water, cistern + pump, sewer, vents & storm drainage ----
  // A proposal drawn over the house (every assumption is labelled in its card and in the HUD summary).
  // Plan metres as everywhere: x east, z south; y up from the finished floor (NPT ±0,00). Points are [x, z, y].
  // The pipes are an x-ray overlay (no depth test) so buried, under-slab and in-wall runs stay readable from above and
  // in the 3D view. Each layer is ONE merged vertex-coloured mesh + one badge mesh + one leader-line set; the clickable
  // badges are invisible boxes (material.visible = false: raycast, no draw call). Room filter / cistern option rebuild it.
  const aguaPlan = (() => {
    const btn = $('btnAguaPlan'), hud = $('aguaHud');
    const ox = world.position.x, oz = world.position.z;
    const NPT = S.floor;                                  // m a.s.l. of the floor: model.py derives it from corte a-a (estimate)
    const g = (x, z) => groundAt(x, z);
    const sg = v => (v >= 0 ? '+' : '−') + num(Math.abs(v));
    const abs = y => (NPT + y).toFixed(2).replace('.', ',');
    const root = new THREE.Group();
    root.visible = false;
    world.add(root);

    const LAYERS = {
      fria:   { label: 'Agua fría (PP-R 25/20)',      color: 0x1d6fe0, order: 24 },
      cal:    { label: 'Agua caliente (PP-R 25/20)',  color: 0xe4572e, order: 25 },
      tanque: { label: 'Cisterna / bomba / medidor',  color: 0x0891b2, order: 23 },
      clo:    { label: 'Cloaca (PP 110/63/50/40)',     color: 0x8b5e34, order: 20 },
      ven:    { label: 'Ventilaciones',               color: 0x8a8f98, order: 22 },
      plu:    { label: 'Pluvial (canaletas/bajadas)', color: 0x16a34a, order: 21 },
      art:    { label: 'Artefactos y canillas',       color: 0x7c3aed, order: 26 },
      rad:    { label: 'Losa radiante + caldera', color: 0xdb2777, order: 27 },
    };
    const NORM = {
      osn: 'Guía de Ejecución de Instalaciones Sanitarias Domiciliarias 2023 (actualiza las Normas OSN) · Código de Edificación VCP cap. 18',
      ppr: 'PP-R termofusión IRAM 13470/13471 (tubos) y 13472 (accesorios)',
      pp: 'PP sanitario con aro de goma IRAM 13476 (Awaduct o similar)',
    };

    // ---- Supply heights above NPT (typical rough-in values, confirm with the chosen fixtures' sheets) ----
    const FIX = [
      // id, room, code, name, marker [x, z], cold tap, hot tap, drain {d, pts (plan, from fixture to receiver), y: trap height, to}
      { id: 'bp_du',  room: 'bano_ppal', code: 'DU',  name: 'Ducha (Baño Principal)', at: [16.50, 6.10], c: [17.69, 6.21, 1.11], h: [17.69, 6.05, 1.11],
        dr: { d: 50, y: 0, pts: [[16.50, 5.83], [16.75, 5.83], [16.75, 7.30]], to: 'PPC Baño Principal' }, extra: 'Monocomando empotrado +1,11 m · flor lluvia 30×30 a +2,22 m · rejilla lineal con sifón' },
      { id: 'bp_lav', room: 'bano_ppal', code: 'LAV', name: 'Lavatorio (Baño Principal)', at: [17.39, 7.01], c: [17.69, 7.09, 0.55], h: [17.69, 6.93, 0.55],
        dr: { d: 40, y: 0.45, pts: [[17.62, 7.30], [16.75, 7.30]], to: 'PPC Baño Principal' } },
      { id: 'bp_ino', room: 'bano_ppal', code: 'INO', name: 'Inodoro con depósito (Baño Principal)', at: [16.29, 8.01], c: [16.52, 8.30, 0.20],
        dr: { d: 110, y: 0, pts: [[16.29, 8.07]], to: 'cañería principal Ø110' } },
      { id: 'bp_bid', room: 'bano_ppal', code: 'BID', name: 'Bidet (Baño Principal)', at: [15.69, 8.03], c: [15.77, 8.30, 0.30], h: [15.61, 8.30, 0.30],
        dr: { d: 40, y: 0, pts: [[15.69, 8.10], [15.69, 7.55], [16.75, 7.55], [16.75, 7.30]], to: 'PPC Baño Principal' } },
      { id: 'bs_lav', room: 'bano_serv', code: 'LAV', name: 'Lavatorio (Baño Servicio)', at: [13.945, 19.185], c: [14.02, 18.94, 0.55], h: [13.87, 18.94, 0.55],
        dr: { d: 40, y: 0.45, pts: [[13.945, 18.98], [13.945, 19.95], [14.95, 19.95]], to: 'PPC Baño Servicio' } },
      { id: 'bs_bid', room: 'bano_serv', code: 'BID', name: 'Bidet (Baño Servicio)', at: [14.62, 19.20], c: [14.70, 18.94, 0.30], h: [14.54, 18.94, 0.30],
        dr: { d: 40, y: 0, pts: [[14.62, 19.20], [14.62, 19.95]], to: 'PPC Baño Servicio' } },
      { id: 'bs_ino', room: 'bano_serv', code: 'INO', name: 'Inodoro con depósito (Baño Servicio)', at: [15.13, 19.22], c: [15.35, 18.94, 0.20],
        dr: { d: 110, y: 0, pts: [[15.13, 19.17]], to: 'ramal Ø110 al colector' } },
      { id: 'bs_du',  room: 'bano_serv', code: 'DU',  name: 'Ducha walk-in (Baño Servicio)', at: [15.78, 19.32], c: [15.86, 18.94, 1.11], h: [15.70, 18.94, 1.11],
        dr: { d: 50, y: 0, pts: [[16.065, 19.70], [16.065, 19.95], [14.95, 19.95]], to: 'PPC Baño Servicio' }, extra: 'Monocomando +1,11 m · flor 25×25 a +2,22 m · rejilla lineal con sifón' },
      { id: 'coc_pc', room: 'cocina', code: 'PC', name: 'Pileta de cocina (bacha XL)', at: [9.65, 20.78], c: [9.73, 20.47, 0.55], h: [9.57, 20.47, 0.55],
        dr: { d: 63, y: 0.45, pts: [[9.65, 20.62], [9.65, 21.55]], to: 'BA Cocina' }, extra: 'Sifón Ø 50 y desagüe Ø 63 (0,060) hasta la boca de acceso, a menos de 5 m (Guía 2023)' },
      { id: 'coc_lvv', room: 'cocina', code: 'LVV', name: 'Lavavajillas 60 cm', at: [10.35, 20.78], c: [9.98, 20.47, 0.42],
        extra: 'Canilla de servicio ½" bajo bacha · desagüe a la pileta (sifón con toma lateral)' },
      { id: 'lav_pl', room: 'lavadero', code: 'PL', name: 'Pileta de lavar', at: [8.935, 19.98], c: [9.01, 20.29, 0.55], h: [8.86, 20.29, 0.55],
        dr: { d: 50, y: 0.45, pts: [[8.935, 20.12], [8.935, 19.30], [9.75, 19.30]], to: 'PPA Lavadero' } },
      { id: 'lav_lr', room: 'lavadero', code: 'LR', name: 'Lavarropas carga frontal', at: [10.475, 19.99], c: [10.02, 20.29, 0.60],
        dr: { d: 50, y: 0.80, pts: [[10.45, 20.20], [10.45, 19.30], [9.75, 19.30]], to: 'PPA Lavadero' }, extra: 'Canilla de servicio ½" en módulo vecino · caño de descarga vertical con sifón (boca a +0,80 m)' },
      { id: 'qui_bq', room: 'quincho', code: 'BQ', name: 'Bacha wet bar (Quincho)', at: [14.13, 20.87], c: [14.21, 20.52, 0.55], h: [14.05, 20.52, 0.55],
        dr: { d: 63, y: 0.45, pts: [[14.13, 20.66], [14.13, 21.55]], to: 'BA Quincho' } },
      { id: 'cs_deck', room: 'deck', code: 'CS', name: 'Canilla de servicio Deck Oeste', at: [12.10, 17.10], c: [12.25, 17.10, 0.60], extra: 'Canilla ½" con pico para manguera · riego de canteros Oeste' },
      { id: 'cs_coch', room: 'cochera', code: 'CS', name: 'Canilla de servicio Cochera', at: [13.72, 28.62], c: [13.56, 28.88, 0.60], extra: 'Lavado de autos / hidrolavadora · llave de paso propia' },
    ];
    const ROOM_N = Object.assign(Object.fromEntries(ROOM_BOUNDS.map(r => [r.key, r.name])), { exterior: 'Exterior', '': 'Distribución general' });

    // ---- Water trunks: cold at +2,68 and hot at +2,74 (12 cm aside), just over the 2,60 ceiling, through the webs of the
    // roof trusses (builder's 3D model: 3° mono-pitch falling EAST, attic 0–0,56 m). Near the low east eave there is no
    // room, so the Baño Principal is fed from its south wall at +1,30 / +1,45 (horizontal runs through the punched PGC 100 webs).
    const YC = 2.68, YH = 2.74;
    const COLD = [
      { id: 'C_A', d: 25, pts: [[8.40, 20.40], [13.48, 20.40]], name: 'muro húmedo Lavadero/Cocina' },
      { id: 'C_B', d: 25, pts: [[13.48, 20.40], [13.48, 18.86], [15.90, 18.86]], name: 'Baño Servicio' },
      { id: 'C_Q', d: 20, pts: [[13.48, 20.40], [13.48, 20.56], [14.40, 20.56]], name: 'Quincho' },
      { id: 'C_S', d: 20, pts: [[13.48, 20.56], [13.48, 28.88]], name: 'Cochera' },          // riser 0,38 m south of V3
      { id: 'C_N', d: 25, pts: [[12.92, 20.40], [12.92, 8.52], [15.45, 8.52]], name: 'Pasillo → Baño Principal' },
      { id: 'C_BP', d: 20, room: 'bano_ppal', pts: [[15.45, 8.52, YC], [15.45, 8.36, YC], [15.45, 8.36, 1.30], [17.77, 8.36, 1.30], [17.77, 6.00, 1.30]], name: 'Baño Principal (por muro)' },
    ];
    const HOT = [
      // from the heater's outlet (underneath it) into the north wall behind, up to the attic and south to the wet wall
      { id: 'H_T', d: 25, pts: [[10.52, 18.00, 0.50], [10.52, 18.00, 0.40], [10.52, 17.86, 0.40], [10.52, 17.86, YH], [10.52, 20.28, YH]], name: 'salida termotanque', room: 'lavadero' },
      { id: 'H_A', d: 25, pts: [[8.70, 20.28], [13.36, 20.28]], name: 'muro húmedo Lavadero/Cocina' },
      { id: 'H_B', d: 20, pts: [[13.36, 20.28], [13.36, 18.74], [15.78, 18.74]], name: 'Baño Servicio' },
      { id: 'H_Q', d: 20, pts: [[13.36, 20.28], [13.36, 20.68], [14.30, 20.68]], name: 'Quincho' },
      { id: 'H_N', d: 25, pts: [[13.04, 20.28], [13.04, 8.64], [15.33, 8.64]], name: 'Pasillo → Baño Principal' },
      { id: 'H_BP', d: 20, room: 'bano_ppal', pts: [[15.33, 8.64, YH], [15.33, 8.36, YH], [15.33, 8.36, 1.45], [17.77, 8.36, 1.45], [17.77, 6.00, 1.45]], name: 'Baño Principal (por muro)' },
    ];
    // Quoted electric water heater (heatEquip() in 32-hvac.js: manufacturer's sizes), hung vertically on the back wall of the
    // technical module's left bay (x 10,10–10,72, 0,50 m deep, 21-lavadero.js), connections underneath. BAY: clear width between
    // the 18 mm sides, depth and height of that bay; `fits` and the side gap go to its card.
    const EQ = heatEquip(), WH = EQ.dhw, BAY = { x0: 10.10 + 0.018, x1: 10.72 - 0.018, d: 0.50, h: H - 0.08 };
    const TT = { x: (BAY.x0 + BAY.x1) / 2, z: 17.846 + 0.02 + WH.d / 2, y0: 0.50, y1: 0.50 + WH.h, cin: [10.30, 18.00, 0.50] };
    const TT_GAP = (BAY.x1 - BAY.x0 - WH.w) / 2, TT_FITS = TT_GAP >= 0 && WH.d + 0.02 <= BAY.d && TT.y1 <= BAY.h;
    const SHOWER_LMIN = 9;                                // L/min per shower (assumed, as in the pump check)

    // ---- Cistern options. The municipal meter box is already built at the front L.M., right beside the electricity pillar on
    // the lot's SW corner (site photos; the survey's "pilar" point is that corner): box ≈ 0,85 m east of it. ----
    const PIL = S.lot[S.lot.length - 1], lmDir = [S.streets[1][2] - PIL[0], S.streets[1][3] - PIL[1]], lmL = Math.hypot(...lmDir);
    const METER = [PIL[0] + 0.85 * lmDir[0] / lmL - 0.2 * S.streets[1][4], PIL[1] + 0.85 * lmDir[1] / lmL - 0.2 * S.streets[1][5]];
    const WEST = [6.25, 29.00], MAIN_W = [[6.25, 26.35], [6.25, 26.10], [7.10, 26.10], [7.10, 20.40], [8.40, 20.40]];
    const OPT = {
      A: { key: 'A', name: 'Cisterna enterrada · lateral Oeste (recomendada)', cis: [6.25, 27.75], r: 0.55, buried: true, pump: [6.25, 26.55],
           acom: [METER, [5.80, 32.00], WEST, [6.25, 28.30]], main: MAIN_W, by: [WEST, [6.95, 29.00], [6.95, 26.10]], csFr: true,
           pros: 'Entre el muro ciego del Estar y el lindero Oeste, a 1,5 m de ambos, a ~6 m del medidor y lejos de toda cañería cloacal · tapa a nivel del patio · agua fresca · llena por gravedad (la calle está ~2,5 m más alta que el piso).',
           cons: 'Aspiración negativa (~1,3 m): bomba periférica con válvula de pie y cebado; una presurizadora «bajo carga» no sirve acá · confirmar con Obras Privadas que se acepta una cisterna enterrada (la Guía nacional 2023 la prohíbe en el área AySA).' },
      B: { key: 'B', name: 'Cisterna bajo la casa · sótano técnico Norte', cis: [13.70, 7.20], r: 0.55, buried: false, pump: [14.60, 7.20],
           acom: [METER, [5.80, 32.00], [6.00, 29.00], [6.00, 7.20], [13.15, 7.20]], main: [[14.85, 7.20], [14.85, 8.39], [14.85, 8.39, YC], [14.85, 8.52, YC]],
           by: [[12.40, 7.20], [12.40, 6.70], [14.85, 6.70], [14.85, 7.20]], csFr: false,
           pros: 'Bajo la platea, donde el terreno natural está ~3,2 m más abajo: bomba siempre «bajo carga», protegida de sol y heladas, invisible.',
           cons: 'Exige un local técnico en el basamento (losa suspendida, más obra estructural), acometida de ~36 m (fuera de los 5 m del contrato) y acceso desde el jardín Norte.' },
      C: { key: 'C', name: 'Tanque tricapa sobre nivel · lateral Oeste', cis: [6.25, 27.75], r: 0.54, buried: false, pump: [6.25, 26.55],
           acom: [METER, [5.80, 32.00], WEST, [6.25, 28.30]], main: MAIN_W, by: [WEST, [6.95, 29.00], [6.95, 26.10]], csFr: true,
           pros: 'El más simple y sin dudas normativas: tanque a la vista sobre base, bomba siempre cebada (bajo carga), inspección directa.',
           cons: 'Tanque de 1,3 m de alto junto al frente: necesita cerramiento con sombra (el sol calienta el agua y degrada el plástico) · igual requiere presscontrol: sin altura no arranca una presurizadora por flujo.' },
    };

    // ---- Sewer (under the slab, PP with rubber ring). Trunk Ø110 at 2 %, 45° bend from the corridor ----
    const SLOPE = 0.02;                                   // 1:50 (between the OSN 1:60 minimum and 1:20 maximum)
    const TRUNK = [[12.70, 21.55], [12.70, 12.75], [16.29, 9.16], [16.29, 5.35]];
    const RECV = [                                        // receivers: pileta de patio cerrada/abierta, boca de acceso
      { id: 'ppc_bp', code: 'PPC', room: 'bano_ppal', at: [16.75, 7.30], out: [[16.75, 7.30], [16.29, 7.30]], name: 'Pileta de Patio Cerrada (Baño Principal)',
        note: 'Recibe lavatorio Ø40, bidet Ø40 y ducha Ø50 · rejilla de acero inoxidable 10×10 cm' },
      { id: 'ppc_bs', code: 'PPC', room: 'bano_serv', at: [14.95, 19.95], out: [[14.95, 19.95], [14.95, 19.17]], name: 'Pileta de Patio Cerrada (Baño Servicio)',
        note: 'Recibe lavatorio Ø40, bidet Ø40 y ducha Ø50 · descarga al ramal Ø110 del inodoro' },
      { id: 'ppa_lav', code: 'PPA', room: 'lavadero', at: [9.75, 19.30], out: [[9.75, 19.30], [9.75, 19.17], [12.70, 19.17]], name: 'Pileta de Patio Abierta (Lavadero)',
        note: 'Recibe pileta de lavar Ø50 y lavarropas Ø50 · rejilla al piso: también desagota el lavadero' },
      { id: 'ba_coc', code: 'BA', room: 'cocina', d: 110, at: [9.65, 21.55], out: [[9.65, 21.55], [12.70, 21.55]], name: 'Boca de Acceso (Cocina)',
        note: 'Recibe la pileta de cocina Ø63 (y el lavavajillas por su sifón) · tapa hermética · profundidad ≤ 0,45 m, salida Ø 110 (Guía 2023)' },
      { id: 'ba_qui', code: 'BA', room: 'quincho', d: 110, at: [14.13, 21.55], out: [[14.13, 21.55], [12.70, 21.55]], name: 'Boca de Acceso (Quincho)',
        note: 'Recibe la bacha del wet bar Ø63 · tapa hermética: nada de agua de lluvia a la cloaca' },
    ];
    const BRANCH = [{ id: 'wc_bs', room: 'bano_serv', d: 110, pts: [[15.13, 19.17], [12.70, 19.17]] }];
    // Stacks rise in the wall to the attic and leave through the sheet away from the box gutters (`roof` = attic offset).
    // A Ø110 does not fit a PGC 100 stud bay: the main stack needs a 15 cm furred wall or a shaft.
    const VENTS = [
      { id: 'vp', code: 'VP', room: 'cocina', d: 110, from: [12.70, 21.55], pts: [[12.35, 21.55], [12.35, 21.00]], roof: [11.70, 21.00], name: 'Ventilación principal (cabecera del colector)' },
      { id: 'vs_bs', code: 'VS', room: 'bano_serv', d: 63, from: [15.13, 19.17], pts: [[16.23, 19.17], [16.23, 19.05]], name: 'Ventilación subsidiaria (Baño Servicio)' },
      { id: 'vs_bp', code: 'VS', room: 'bano_ppal', d: 63, from: [16.29, 8.39], pts: [[16.62, 8.39]], name: 'Ventilación subsidiaria (Baño Principal)' },
    ];
    const VENT_TOP = 4.20;                                // ≥ 2 m over the +2,20 lintels within 4 m (Guía 2023 2.x) and ≥ 0,30 m over the sheet
    const CIS_OUT = [[16.29, 4.40], [16.29, -13.0], [16.29, -30.4]];    // cámaras de inspección towards the back (north) street
    const lmN = S.streets[0], lmNz = x => lmN[1] + (x - lmN[0]) * (lmN[3] - lmN[1]) / (lmN[2] - lmN[0]);

    // ---- Storm water. Builder's 3D model: every sheet falls 3° to the EAST, behind the parapets. The social wing's
    // low edge meets the higher north-wing sheet at x ≈ 12,25, so it needs a box (valley) gutter there. Gutter levels from it. ----
    const YN = 2.66, YV = 2.95, YE = 2.88, YQ = 2.62, YK = 2.58;
    const GUTTERS = [
      { y: YN, pts: [[17.72, 8.40], [17.72, 5.70], [17.95, 5.70]] },
      { y: YN, pts: [[17.08, 8.60], [17.08, 12.45], [17.30, 12.45]] },
      { y: YN, pts: [[16.62, 12.75], [16.62, 18.85]] }, { y: YN, pts: [[16.62, 15.90], [16.85, 15.90]] },
      { y: YV, pts: [[12.25, 26.40], [12.25, 17.75], [12.15, 17.55]] },
      { y: YE, pts: [[13.42, 26.15], [13.42, 28.95], [13.66, 29.05]] },
      { y: YQ, pts: [[17.60, 26.00], [17.60, 20.45], [17.78, 20.45]] },
      { y: YK, pts: [[19.55, 26.20], [19.55, 32.00]] },
    ];
    const BPS = [                                         // bajadas: gutter level, buried branch to the collector, roof served m²
      { id: 'bp1', at: [17.95, 5.70], y: YN, to: [21.30, 5.70], area: 15, roof: 'ala Norte (Baño Ppal. / Vestidor)' },
      { id: 'bp2', at: [17.30, 12.45], y: YN, to: [21.30, 12.45], area: 20, roof: 'ala Norte (Dormitorio)' },
      { id: 'bp3', at: [16.85, 15.90], y: YN, to: [21.30, 15.90], area: 34, roof: 'ala Norte (Oficinas / Pasillo / Baño Serv.)' },
      { id: 'bp4', at: [12.15, 17.55], y: YV, to: [11.70, 17.55], area: 35, roof: 'ala social (Lavadero / Cocina / Comedor) por canaleta de valle', room: 'deck',
        note: 'Baja en la esquina SE del Deck, contra el muro del Lavadero, y sigue bajo el deck hasta el terreno' },
      { id: 'bp6', at: [13.66, 29.05], y: YE, floor: 0, ramal: [[13.66, 29.05, -0.25], [13.66, 31.92, -0.30]], area: 16, roof: 'Estar (franja Sur)', room: 'cochera' },
      { id: 'bp7', at: [17.78, 20.45], y: YQ, to: [21.30, 20.45], area: 31, roof: 'Quincho + franja Este de Cocina/Comedor' },
      { id: 'bp9', at: [19.63, 26.17], y: YK, to: [21.30, 26.17], area: 19, roof: 'Cochera (mitad Norte)' },
      { id: 'bp10', at: [19.63, 32.00], y: YK, to: [19.80, 31.92], area: 19, roof: 'Cochera (mitad Sur) + rejilla rampa' },
    ];
    const DCx = 21.30, DC = [DCx + lmN[4] * 2, lmNz(DCx) + lmN[5] * 2];            // kerb of the back street (2 m sidewalk)
    const PLU_E = [[19.80, 31.92], [21.30, 31.92], [21.30, 3.00], [21.30, -30.6], [DCx, lmNz(DCx)], DC];
    const PLU_W = [[11.70, 17.55], [11.70, 3.00], [21.30, 3.00]];

    // ---- Geometry: one vertex-coloured buffer per layer (colour × baked shading, alpha for the room filter) ----
    const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), SOLID_CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
    const UNIT_OCT = new THREE.OctahedronGeometry(1);
    const LIGHT = new THREE.Vector3(0.35, 0.85, 0.4).normalize(), UP = new THREE.Vector3(0, 1, 0);
    const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _c = new THREE.Color();
    function addGeo(b, geo, m, hex, alpha) {
      const pos = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index, n = idx ? idx.count : pos.count;
      _nm.getNormalMatrix(m); _c.set(hex);
      for (let i = 0; i < n; i++) {
        const k = idx ? idx.getX(i) : i;
        _v.fromBufferAttribute(pos, k).applyMatrix4(m);
        b.p.push(_v.x, _v.y, _v.z);
        const s = 0.58 + 0.42 * Math.max(0, _w.fromBufferAttribute(nor, k).applyMatrix3(_nm).normalize().dot(LIGHT));
        b.c.push(_c.r * s, _c.g * s, _c.b * s, alpha);
      }
    }
    const rad = d => 0.034 + d * 0.0005;                  // display radius: thicker than real so a 20 mm line reads in plan
    function tube(b, pts, d, hex, alpha, dash = 0) {
      const r = rad(d);
      for (let i = 1; i < pts.length; i++) {
        const a = _v.set(pts[i - 1][0], pts[i - 1][2], pts[i - 1][1]).clone(), e = new THREE.Vector3(pts[i][0], pts[i][2], pts[i][1]);
        const L = a.distanceTo(e);
        if (L < 1e-3) continue;
        const dir = e.clone().sub(a).divideScalar(L);
        const pieces = dash ? Math.max(1, Math.floor(L / dash)) : 1;
        for (let k = 0; k < pieces; k++) {
          const t0 = k / pieces, t1 = dash ? t0 + 0.62 / pieces : 1;
          const p0 = a.clone().addScaledVector(dir, L * t0 - (dash ? 0 : r * 0.9)), len = L * (t1 - t0) + (dash ? 0 : r * 1.8);
          _q.setFromUnitVectors(UP, dir);
          _m.compose(p0.addScaledVector(dir, len / 2), _q, _s.set(r, len, r));
          addGeo(b, UNIT_CYL, _m, hex, alpha);
        }
      }
    }
    function solid(b, geo, x, y, z, sx, sy, sz, hex, alpha) {
      _m.compose(_w.set(x, y, z), _q.identity(), _s.set(sx, sy, sz));
      addGeo(b, geo, _m, hex, alpha);
    }
    const runLen = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) : 0, 0);
    const planLen = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
    const grade = (pts, y0, s) => { let acc = 0; return pts.map((p, i) => { if (i) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [p[0], p[1], y0 - s * acc]; }); };
    const flat = (pts, y) => pts.map(p => [p[0], p[1], p.length > 2 ? p[2] : y]);
    function buried(pts, depth, step = 3) {               // follows the ground at `depth`, resampled so it never pokes out
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        if (i) {
          const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / step);
          for (let k = 1; k < n; k++) out.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]);
        }
        out.push(pts[i]);
      }
      return out.map(([x, z]) => [x, z, g(x, z) - depth]);
    }
    function nearest(runs, x, z) {                        // closest point (plan) on horizontal pieces of graded runs
      let best = { d: Infinity, x, z, y: 0 };
      for (const r of runs) for (let i = 1; i < r.p.length; i++) {
        const a = r.p[i - 1], e = r.p[i], dx = e[0] - a[0], dz = e[1] - a[1], L2 = dx * dx + dz * dz;
        if (L2 < 1e-6) continue;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
        const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - x, pz - z);
        if (d < best.d) best = { d, x: px, z: pz, y: a[2] + (e[2] - a[2]) * t };
      }
      return best;
    }
    const inHouse = (x, z, m) => D.roof.some(([rx, rz, w, d]) => x >= rx - m && x <= rx + w + m && z >= rz - m && z <= rz + d + m);

    // ---- The whole network for one cistern option: runs [{L, d, room, p, dash}] + symbols. rd: the radiant floor design
    // (32-hvac.js radDesign: follows the Clima panel's EPS / quincho options), kept in the result as `rd` ----
    function network(opt, rd = hvacSim.radDesign ? hvacSim.radDesign(22) : null) {
      const runs = [], syms = [];
      const run = (L, d, room, p, extra) => { const r = Object.assign({ L, d, room, p }, extra); runs.push(r); return r; };
      const sym = (L, code, room, x, z, y0, y1, info, draw) => { const s = { L, code, room, x, z, y0, y1, info, draw }; syms.push(s); return s; };
      const card = (name, w, d, y0, y1, notes) => ({ name, w, d, y0, y1, notes });

      // Cistern, pump, meter, bypass (tanque layer)
      const [cx, cz] = opt.cis, gc = g(cx, cz), H_T = 1.30;
      const top = opt.buried ? gc + 0.05 : gc + 0.10 + H_T, bot = top - H_T;
      const [px, pz] = opt.pump, pumpY = g(px, pz) + 0.25;
      const mY = g(...METER) + 0.35;
      sym('tanque', 'M', 'exterior', METER[0], METER[1], mY - 0.15, mY + 0.15, card('Medidor de agua municipal (caja ya colocada en L.M.)', 0.35, 0.25, mY - 0.15, mY + 0.15, [
        'Caja plástica municipal amurada en mampostería sobre la L.M. del frente, pegada al pilar de luz de la esquina SO (fotos de obra) · todavía sin medidor',
        'Red → medidor: PEAD Ø 25 con llave maestra esférica, la colocan solo empleados municipales · tapa a ≥ 0,60 m sobre la vereda (instructivo municipal)',
        'Obligatorio antes de pedir la conexión: 2ª llave de paso esférica metálica con chicote de 1 m hacia la instalación interna · aviso a infoagua@villacarlospaz.gov.ar',
        `Nivel ≈ ${sg(mY)} m sobre NPT (${abs(mY)} m s.n.m.): la calle de frente está ~2,5–2,9 m más alta que el piso, la cisterna llena por gravedad aunque baje la presión de red`]),
        b => solid(b, unitBox, METER[0], mY, METER[1], 0.35, 0.30, 0.25, 0x0e7490, 1));
      const acom = run('tanque', 25, 'exterior', buried(opt.acom.slice(0, -1), 0.5).concat([[...opt.acom[opt.acom.length - 1], top - 0.12]]), { name: 'Acometida' });
      const LA = planLen(acom.p);
      sym('tanque', 'TK', 'exterior', cx, cz, bot, top, card(`Cisterna 1.000 L · opción ${opt.key}`, opt.r * 2, opt.r * 2, bot, top, [
        opt.name,
        opt.buried ? `Cisterna de polietileno tricapa apta para enterrar Ø ${num(opt.r * 2)} × ${num(H_T)} m · tapa a nivel del patio (${sg(top)} m), fondo ${sg(bot)} m (${abs(bot)} m s.n.m.)`
                   : `Tanque tricapa 1.000 L Ø ${num(opt.r * 2)} × ${num(H_T)} m sobre base de hormigón · fondo ${sg(bot)} m, borde ${sg(top)} m`,
        `Entrada por válvula flotante Ø 25 mm desde el medidor (acometida ${num(LA)} m) · ventilación con malla · desborde visible`,
        opt.pros, `Contras: ${opt.cons}`,
        'Tapa hermética 50×50 y ventilación de 1" (Código de Edificación de Villa Carlos Paz, 18.3) · lejos de cañerías y cámaras cloacales · limpieza y desinfección anual']),
        b => solid(b, SOLID_CYL, cx, (top + bot) / 2, cz, opt.r, H_T, opt.r, 0x22a5c4, 0.55));
      sym('tanque', 'B', 'exterior', px, pz, pumpY - 0.15, pumpY + 0.2, card('Equipo de bombeo 1/2 HP (0,37 kW) + presscontrol', 0.45, 0.30, pumpY - 0.15, pumpY + 0.2, [
        opt.key === 'A' ? 'Bomba periférica 1/2 HP con válvula de pie y filtro dentro de la cisterna (aspiración ~1,3 m, cebado inicial)'
                        : 'Bomba periférica 1/2 HP «bajo carga» (el agua del tanque queda por encima de la bomba, siempre cebada)',
        'Arranque por PRESIÓN: presscontrol o presostato + vaso de expansión 5–8 L y manómetro · una presurizadora por flujo (tipo Rowa Tango) necesita el tanque 0,60 m sobre el artefacto más alto y acá no sirve',
        `Válvula de retención, llaves esféricas de aislación y unión doble · presión máx. de la bomba ≈ 4 bar, por debajo de los ${WH.bar} bar de presión máxima del termotanque`,
        'Alimentación eléctrica: circuito propio con disyuntor 30 mA (tablero TP Lavadero) · gabinete ventilado y desagotable',
        PUMP.note]),
        b => solid(b, unitBox, px, pumpY, pz, 0.45, 0.32, 0.30, 0x075985, 1));
      const suction = opt.key === 'A' ? [[cx, cz - 0.35, bot + 0.15], [cx, cz - 0.35, top - 0.10], [px, pz + 0.20, top - 0.10], [px, pz + 0.20, pumpY]]
                                      : [[cx + (opt.key === 'B' ? opt.r : 0), cz - (opt.key === 'B' ? 0 : opt.r), bot + 0.12], [px, pz, pumpY]];
      run('tanque', 25, 'exterior', suction, { name: 'Succión' });
      const byP = buried(opt.by, opt.key === 'B' ? -0.2 : 0.45);
      run('tanque', 25, 'exterior', byP, { name: 'By-pass' });
      const bym = byP[Math.floor(byP.length / 2)];
      sym('tanque', 'BY', 'exterior', bym[0], bym[1], bym[2] - 0.05, bym[2] + 0.05, card('By-pass de red (llave normalmente cerrada)', 0.12, 0.12, bym[2] - 0.05, bym[2] + 0.05, [
        'Une la acometida con la cañería de impulsión salteando cisterna y bomba: si falla la bomba se abre y la casa toma agua directo de la red',
        'Llave esférica Ø 25 + válvula de retención (impide que la bomba empuje agua hacia la red) · consultar si la Municipalidad lo admite']),
        b => solid(b, UNIT_OCT, bym[0], bym[2], bym[1], 0.07, 0.07, 0.07, 0x0e7490, 1));

      // Cold main from the pump into the wet wall, then the attic trunks
      const mainPts = buried(opt.main.filter(p => p.length === 2), opt.key === 'B' ? -0.25 : 0.40).concat(opt.main.filter(p => p.length === 3));
      if (opt.key !== 'B') mainPts.push([8.40, 20.40, YC]);
      run('fria', 25, '', [[px, pz, pumpY], ...mainPts], { name: 'Cañería de impulsión Ø 25' });
      const lg = opt.key === 'B' ? [14.85, 8.39, 1.30] : [8.40, 20.40, 0.45];
      sym('fria', 'LG', opt.key === 'B' ? 'exterior' : 'lavadero', lg[0], lg[1], lg[2] - 0.05, lg[2] + 0.05, card('Llave de paso general (interior)', 0.10, 0.10, lg[2] - 0.05, lg[2] + 0.05, [
        `Llave esclusa de bronce Ø 25 (¾") a ${sg(lg[2])} m · corta toda el agua fría y la entrada al termotanque`,
        'Llave interna tipo esclusa: la exige el Código de Edificación de Villa Carlos Paz (18.3) para el final de obra', `${NORM.ppr} · PN 20`]),
        b => solid(b, UNIT_OCT, lg[0], lg[2], lg[1], 0.07, 0.07, 0.07, LAYERS.fria.color, 1));
      const cold = COLD.map(t => run('fria', t.d, t.room || '', flat(t.pts, YC), { name: t.name }));
      const hot = HOT.map(t => run('cal', t.d, t.room || '', flat(t.pts, YH), { name: t.name }));
      const fixtures = opt.csFr ? FIX.concat([{ id: 'cs_fr', room: 'exterior', code: 'CS', name: 'Canilla de servicio jardín de frente', at: [5.80, 26.35],
        c: [5.80, 26.10, g(5.80, 26.10) + 0.50], extra: 'En el gabinete de la bomba: riego del frente y limpieza de la cisterna' }]) : FIX;
      const drop = (L, list, tap, room) => {
        const n = nearest(list, tap[0], tap[1]);
        return run(L, 20, room, [[n.x, n.z, n.y], [tap[0], tap[1], n.y], tap], { drop: true });
      };
      drop('fria', cold, TT.cin, 'lavadero');

      // Electric water heater (cal layer): the quoted one, on its own circuit (C17); the boiler heats the floor only
      const dhw = dhwCheck();
      sym('cal', 'TT', 'lavadero', TT.x, TT.z, TT.y0, TT.y1, card(`Termotanque eléctrico ${WH.name} (presupuestado, a confirmar)`, WH.w, WH.d, TT.y0, TT.y1, [
        `Agua caliente de toda la casa, aparte de la caldera (que queda solo para la losa: a confirmar con el instalador si es solo calefacción) · ${WH.nominalL} L nominales, ${WH.usefulL} L útiles según el manual del fabricante · ${WH.watts.toLocaleString('es-AR')} W, ${WH.volts} V, IP X4, máx. ${WH.maxC} °C y ${WH.bar} bar, ${WH.kg.toFixed(1).replace('.', ',')} kg vacío, doble depósito`,
        `Colgado en vertical en el fondo del módulo Oeste del placard técnico del Lavadero, conexiones de ½" por abajo (multiposición: también admite horizontal) · mide ${num(WH.w)} × ${num(WH.d)} × ${num(WH.h)} m (la versión sin Wi-Fi figura con 1,07 m de alto) y el módulo tiene ${num(BAY.x1 - BAY.x0)} m libres de ancho y ${num(BAY.d)} m de fondo: ${TT_FITS ? `entra, con ${Math.round(TT_GAP * 100)} cm de cada lado (justo: confirmar el espacio de service que pide el manual)` : 'NO entra en el módulo dibujado'} · pared con refuerzo para ≈ ${Math.round(WH.kg + WH.usefulL)} kg lleno`,
        `Cuánto rinde (ficha y manual del fabricante): ${WH.v40L} L de agua mezclada a 40 °C con el tanque caliente → ≈ ${Math.round(dhw.showerMin)} min de ducha a ${SHOWER_LMIN} L/min, o ${Math.round(dhw.showerMinEach)} min cada una con las ${dhw.showers} duchas a la vez · después, ${WH.firstMin} min para otra ducha corta (≈ ${Math.round(dhw.firstShower)} min) y ${hm(WH.fullMin)} para recuperarse entero`,
        `Chequeo de la potencia: ${WH.usefulL} L × 45 °C × 1,163 Wh / ${WH.watts.toLocaleString('es-AR')} W = ${hm(dhw.heatMin)}, igual al tiempo de la ficha · uso supuesto de ${dhw.dayL} L por día a 45 °C (${dhw.people} personas × 50 L, agua fría a 15 °C, sin contar las pérdidas del tanque): ${num(dhw.dayKwh)} kWh, ${hm(dhw.dayMin)} de resistencia por día`,
        'Circuito eléctrico propio C17 (ver plano eléctrico) · válvula de seguridad y retención en la entrada de agua fría, con descarga visible · mezcladora termostática a la salida si se lo regula por encima de 50 °C (el manual avisa del riesgo de quemaduras)',
        `Recorrido de agua caliente hasta la ducha del Baño Principal ≈ ${num(HOT_BP_LEN)} m: ~${HOT_BP_L.toFixed(1).replace('.', ',')} L de agua fría (~${Math.round(HOT_BP_L / SHOWER_LMIN * 60)} s con una ducha de ${SHOWER_LMIN} L/min) antes de que llegue la caliente · considerar retorno con recirculadora`,
        'Fuente: ariston.com (página, ficha técnica y manual de instalación del producto)']),
        b => solid(b, unitBox, TT.x, (TT.y0 + TT.y1) / 2, TT.z, WH.w, WH.h, WH.d, 0xd9481e, 0.85));
      const radNet = rd ? radiant(rd, sym, card) : null;
      sym('fria', 'LP', 'lavadero', 9.90, 18.25, 0.50, 0.60, card('Llave de paso entrada termotanque', 0.10, 0.10, 0.50, 0.60, [`Llave esférica Ø 25 + válvula de retención + válvula de seguridad (el termotanque admite hasta ${WH.bar} bar)`, NORM.ppr]),
        b => solid(b, UNIT_OCT, TT.cin[0], 0.40, TT.cin[1], 0.06, 0.06, 0.06, LAYERS.fria.color, 1));

      // Fixtures: markers, supply drops (cold/hot), drains
      for (const f of fixtures) {
        const lines = [];
        if (f.c) { drop('fria', cold.concat(runs.filter(r => r.L === 'fria' && r.name === 'Cañería de impulsión Ø 25')), f.c, f.room); lines.push(`Agua fría Ø 20 mm: salida a ${sg(f.c[2])} m`); }
        if (f.h) { drop('cal', hot, f.h, f.room); lines.push(`Agua caliente Ø 20 mm: salida a ${sg(f.h[2])} m (izquierda)`); }
        if (f.dr) lines.push(`Desagüe Ø ${f.dr.d} mm${f.dr.y ? ` (sifón a ${sg(f.dr.y)} m)` : ' a piso'} → ${f.dr.to}`);
        if (f.extra) lines.push(f.extra);
        f.lines = lines;
        sym('art', f.code, f.room, f.at[0], f.at[1], 0, 0.04, card(f.name, 0.30, 0.30, 0, Math.max(f.c ? f.c[2] : 0, f.h ? f.h[2] : 0), lines),
          b => solid(b, SOLID_CYL, f.at[0], 0.02, f.at[1], 0.11, 0.03, 0.11, LAYERS.art.color, 1));
      }
      // Room shut-off valves (cold + hot) on the wet walls at +1,30; their badges sit a little apart so none overlaps,
      // and their leaders stay out of the doorways and door swings
      for (const [room, x, z, cb, hb, what] of [
        ['bano_ppal', 15.45, 8.29, [16.05, 7.55], [16.05, 7.10], 'inodoro, bidet, lavatorio y ducha'],
        ['bano_serv', 13.70, 18.94, [14.30, 19.66], [14.30, 20.10], 'lavatorio, bidet, inodoro y ducha'],
        ['cocina', 9.30, 20.47, [8.95, 20.80], [8.95, 21.22], 'pileta y lavavajillas'],
        ['lavadero', 9.30, 20.29, [9.45, 19.75], [9.85, 19.75], 'pileta y lavarropas'],
        ['quincho', 13.70, 20.52, [14.60, 20.87], [14.60, 21.55], 'bacha del wet bar']]) {
        const cy = 1.30;
        sym('fria', 'LP', room, cb[0], cb[1], cy - 0.05, cy + 0.05, card(`Llave de paso agua fría · ${ROOM_N[room]}`, 0.10, 0.10, cy - 0.05, cy + 0.05,
          [`Llave esférica PP-R Ø 20 mm para empotrar a ${sg(cy)} m`, `Corta: ${what}`, NORM.ppr]),
          b => solid(b, UNIT_OCT, x, cy, z, 0.06, 0.06, 0.06, LAYERS.fria.color, 1));
        sym('cal', 'LP', room, hb[0], hb[1], cy + 0.10, cy + 0.20, card(`Llave de paso agua caliente · ${ROOM_N[room]}`, 0.10, 0.10, cy + 0.10, cy + 0.20,
          [`Llave esférica PP-R Ø 20 mm para empotrar a ${sg(cy + 0.15)} m`, `Corta: ${what}`, NORM.ppr]),
          b => solid(b, UNIT_OCT, x, cy + 0.15, z, 0.06, 0.06, 0.06, LAYERS.cal.color, 1));
      }

      // Sewer: trunk → branches → receivers' outlets → fixture drains (each graded up from where it lands)
      const clo = [run('clo', 110, '', grade(TRUNK, -0.40, SLOPE), { name: 'Colector principal' })];
      // Graded up from where it lands on the pipe below; a receiver deeper than 0,45 m (BA limit, Guía 2023) stays at −0,40
      // and its outlet enters the pipe below from above (45° junction).
      const landing = (pts, s, maxDepth = Infinity) => {
        const e = pts[pts.length - 1], yT = nearest(clo, e[0], e[1]).y + 0.03;
        const p = grade(pts, Math.max(yT + s * planLen(pts.map(q => [q[0], q[1], 0])), -maxDepth), s);
        if (p[p.length - 1][2] - yT > 0.01) p.push([e[0], e[1], yT]);
        return p;
      };
      for (const br of BRANCH) clo.push(run('clo', br.d, br.room, landing(br.pts, SLOPE), { name: 'Ramal inodoro' }));
      for (const rc of RECV) {
        const p = landing(rc.out, SLOPE, 0.40);
        clo.push(run('clo', rc.d || 63, rc.room, p, { name: rc.name }));
        rc.y = p[0][2];
        rc.len = planLen(rc.out.map(q => [q[0], q[1], 0]));
        rc.inputs = fixtures.filter(f => f.dr && f.dr.to.endsWith(rc.name.match(/\(([^)]+)\)/)[1]) && f.dr.to.startsWith(rc.code)).map(f => `${f.name.split(' (')[0]} Ø${f.dr.d}`);
      }
      for (const f of fixtures) if (f.dr) {
        if (f.dr.pts.length === 1) {                      // toilet straight down onto the pipe below
          const [x, z] = f.dr.pts[0];
          run('clo', 110, f.room, [[x, z, 0], [x, z, nearest(clo, x, z).y + 0.05]], { name: f.name });
          continue;
        }
        const p = landing(f.dr.pts, SLOPE);
        run('clo', f.dr.d, f.room, [[p[0][0], p[0][1], f.dr.y], ...p], { name: f.name });
      }
      for (const rc of RECV) sym('clo', rc.code, rc.room, rc.at[0], rc.at[1], rc.y - 0.08, 0, card(rc.name, 0.20, 0.20, rc.y - 0.08, 0, [
        rc.note, `Entradas: ${rc.inputs.join(' · ') || '—'}`,
        `Salida Ø ${rc.d || 63} PP con aro de goma · ${num(rc.len)} m al pendiente ${Math.round(SLOPE * 100)} % (1:50) · fondo ${sg(rc.y)} m (${abs(rc.y)} m s.n.m.)`, NORM.osn]),
        b => solid(b, unitBox, rc.at[0], (rc.y - 0.08) / 2, rc.at[1], 0.22, -(rc.y - 0.08), 0.22, 0x6b4423, 1));
      const tr = clo[0].p, cc = tr[1];
      // badge 15 cm south of the pipe: its leader stays out of P2's doorway
      sym('clo', 'CC', '', cc[0], cc[1] + 0.15, cc[2] - 0.06, 0, card('Caño cámara (acceso de limpieza en el Pasillo)', 0.20, 0.20, cc[2] - 0.06, 0, [
        'Caño cámara Ø 110 con tapa a piso en el extremo Norte del Pasillo, antes de la curva a 45° bajo el Dormitorio',
        `Colector principal Ø 110 PP con aro de goma · pendiente ${Math.round(SLOPE * 100)} % · ${num(planLen(TRUNK.map(p => [...p, 0])))} m bajo platea, de ${sg(tr[0][2])} a ${sg(tr[tr.length - 1][2])} m`,
        NORM.osn]),
        b => solid(b, unitBox, cc[0], cc[2] / 2, cc[1], 0.2, -cc[2], 0.2, 0x6b4423, 1));

      // Exterior: drop to CI-1 at the foot of the basamento, then cámaras to the back street (gravity)
      const yE = tr[tr.length - 1][2], [ex, ez] = TRUNK[TRUNK.length - 1];
      const cis = [], MIN = 1 / 60, MAX = 1 / 20, COVER = 0.6;
      CIS_OUT.forEach(([x, z], i) => {
        const gr = g(x, z);
        if (!i) { const y = gr - 0.55; cis.push({ x, z, gr, yIn: y, yOut: y }); return; }
        const prev = cis[i - 1], L = Math.hypot(x - prev.x, z - prev.z);
        let yIn = gr - COVER;
        const fall = prev.yOut - yIn, e = fall - MAX * L;     // e > 0: the ground falls faster than 1:20
        if (e > COVER - 0.4) { prev.yOut -= Math.max(e, 0.5); yIn = prev.yOut - MAX * L; }   // drop (≥ 0,50 m, Guía 2023) in the upstream cámara
        else if (e > 0) yIn = prev.yOut - MAX * L;              // small excess: a little less cover, never under the 0,40 m minimum
        else if (fall < MIN * L) yIn = prev.yOut - MIN * L;
        cis.push({ x, z, gr, yIn, yOut: yIn });
      });
      run('clo', 110, 'exterior', [[ex, ez, yE], [ex, 4.75, yE - 0.012], [ex, 4.75, cis[0].yIn + 0.02], [cis[0].x, cis[0].z, cis[0].yIn]], { name: 'Bajada por el basamento' });
      for (let i = 1; i < cis.length; i++) run('clo', 110, 'exterior', [[cis[i - 1].x, cis[i - 1].z, cis[i - 1].yOut], [cis[i].x, cis[i].z, cis[i].yIn]], { name: 'Cloaca exterior' });
      const last = cis[cis.length - 1], lmz = lmNz(last.x);
      run('clo', 110, 'exterior', [[last.x, last.z, last.yOut], [last.x, lmz, last.yOut - MIN * (last.z - lmz)], [last.x + lmN[4] * 6, lmz + lmN[5] * 6, last.yOut - MIN * (last.z - lmz) - 0.1]], { name: 'Conexión externa', dash: 0.35 });
      cis.forEach((c, i) => {
        const depth = c.gr - Math.min(c.yIn, c.yOut), big = depth > 1.2;
        const next = cis[i + 1], s = next ? (c.yOut - next.yIn) / Math.hypot(next.x - c.x, next.z - c.z) : MIN;
        sym('clo', 'CI', 'exterior', c.x, c.z, Math.min(c.yIn, c.yOut), c.gr, card(`Cámara de inspección CI-${i + 1}`, big ? 1.06 : 0.6, 0.6, Math.min(c.yIn, c.yOut), c.gr, [
          `${big ? 'Cámara 1,06 × 0,60 m (profundidad > 1,20 m · medida típica OSN, confirmar)' : 'Cámara 0,60 × 0,60 m'} · tapa y contratapa a nivel de terreno ${sg(c.gr)} m (${abs(c.gr)} m s.n.m.)`,
          `Fondo/cojinete ${sg(Math.min(c.yIn, c.yOut))} m (${abs(Math.min(c.yIn, c.yOut))} m s.n.m.) · profundidad ${num(depth)} m` + (c.yIn - c.yOut > 0.05 ? ` · CON CAÍDA de ${num(c.yIn - c.yOut)} m (terreno más empinado que 1:20)` : ''),
          next ? `Sale Ø 110 al ${(s * 100).toFixed(1).replace('.', ',')} % hacia CI-${i + 2} (${num(Math.hypot(next.x - c.x, next.z - c.z))} m)` : `A ${num(c.z - lmz)} m de la L.M. de la calle Norte (fondo): conexión al colector a cargo de la Municipalidad (prestador cloacal desde 05/2025)`,
          i ? 'Recorrido por el jardín del fondo siguiendo la pendiente natural del lote' : 'Al pie del basamento Norte: recibe la bajada Ø 110 que sale de la platea',
          NORM.osn]),
          b => solid(b, unitBox, c.x, (c.gr + Math.min(c.yIn, c.yOut)) / 2, c.z, big ? 1.06 : 0.6, depth, 0.6, 0x7a5230, 0.8));
      });

      // Vents (dashed, up through the roof)
      for (const v of VENTS) {
        const y = nearest(clo, v.from[0], v.from[1]).y + 0.05, p = [[v.from[0], v.from[1], y], ...v.pts.map(q => [q[0], q[1], y])];
        let t = p[p.length - 1];
        if (v.roof) { p.push([t[0], t[1], 2.64], [v.roof[0], v.roof[1], 2.64]); t = p[p.length - 1]; }
        run('ven', v.d, v.room, p.concat([[t[0], t[1], VENT_TOP]]), { name: v.name, dash: 0.3 });
        sym('ven', v.code, v.room, t[0], t[1], VENT_TOP - 0.12, VENT_TOP + 0.08, card(v.name, 0.16, 0.16, y, VENT_TOP + 0.08, [
          v.d > 100 ? 'Caño de ventilación Ø 110 PP: no entra en un muro PGC 100, sube en un tabique de 15 cm o pleno y se desvía en el entretecho lejos de la canaleta de valle'
                    : `Caño de ventilación Ø ${v.d} PP · sube dentro del muro de steel frame (montantes cada 0,40 m) y atraviesa la chapa con babeta`,
          `Remate con sombrerete a ${sg(VENT_TOP)} m: ≥ 2 m sobre los dinteles (+2,20) de aberturas a menos de ${v.d > 100 ? 4 : 2} m y ≥ 0,30 m sobre la chapa (techo no accesible)`,
          NORM.osn]),
          b => solid(b, SOLID_CYL, t[0], VENT_TOP + 0.02, t[1], 0.10, 0.08, 0.10, 0x6b7280, 1));
      }

      // Storm water
      for (const gt of GUTTERS) run('plu', 120, '', flat(gt.pts, gt.y), { name: 'Canaleta', gutter: true });
      for (const bp of BPS) {
        const [x, z] = bp.at, gr = bp.floor ?? g(x, z), room = bp.room || 'exterior';
        run('plu', 100, room, [[x, z, bp.y], [x, z, gr - 0.30]], { name: 'Bajada pluvial' });
        run('plu', 110, room, bp.ramal || buried([bp.at, bp.to], 0.40), { name: 'Ramal pluvial' });
        sym('plu', 'BP', room, x, z, gr, bp.y, card(`Bajada pluvial ${bp.id.toUpperCase()} · ${bp.roof}`, 0.11, 0.11, gr, bp.y, [
          `Caño PVC Ø 110 (Ø interior ≥ 0,10 m) desde la canaleta (${sg(bp.y)} m) hasta una boca de desagüe al pie (${sg(gr)} m)`,
          `Cubierta servida ≈ ${bp.area} m² (reparto estimado a mano sobre el techo dibujado) de chapa con caída de 3° al Este (modelo del constructor) · regla usada: una bajada cada 80 m² (supuesto, a confirmar en el Código de Edificación)` + (bp.id === 'bp4' ? ' · canaleta de valle tipo cajón donde la chapa del ala social muere contra la del ala Norte' : ''),
          'La canaleta cajón queda detrás de la carga; si la bajada se tapa con hojas, el agua entra a la casa → desborde de emergencia al lado (símbolo DE, propuesta) · PENDIENTE: verificación de canaleta, bajada y desborde con la lluvia de diseño de Córdoba',
          'Nunca se conecta a la cloaca (Código de Edificación 18.5.1.4): va por cañería pluvial enterrada al cordón cuneta de la calle Norte (la de frente está ~2,9 m más alta)',
          ...(bp.note ? [bp.note] : [])]),
          b => solid(b, unitBox, x, gr + 0.10, z, 0.25, 0.2, 0.25, 0x15803d, 1));
        // Emergency overflow (PROPOSAL): a spout through the parapet at the gutter's outlet end, 0,30 m past the downpipe
        // along the gutter's last stretch. Symbol only: no run, so the pipe totals do not change. Its section is not sized.
        const gv = GUTTERS.flatMap(gt => gt.pts).filter(q => Math.hypot(q[0] - x, q[1] - z) > 0.01)
          .reduce((a, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? q : a));
        const gl = Math.hypot(x - gv[0], z - gv[1]), ex = x + 0.30 * (x - gv[0]) / gl, ez = z + 0.30 * (z - gv[1]) / gl;
        sym('plu', 'DE', room, ex, ez, bp.y - 0.05, bp.y + 0.05, card(`Desborde de emergencia ${bp.id.toUpperCase()} (propuesta) · ${bp.roof}`, 0.10, 0.30, bp.y - 0.05, bp.y + 0.05, [
          'Gárgola o caño corto que atraviesa la carga en el extremo de la canaleta cajón, con su boca más baja que el borde interior de la canaleta: si la bajada se tapa con hojas, el agua sale a la vista por la fachada en vez de entrar a la casa',
          'PROPUESTA sin dimensionar: la sección y la altura exacta salen del cálculo con la lluvia de diseño de Córdoba, todavía pendiente · ubicación a ajustar en obra con el zinguero',
          'Que descargue lejos de aberturas y de la vereda perimetral; que se vea desde abajo es a propósito: avisa que la bajada está tapada']),
          b => solid(b, unitBox, ex, bp.y, ez, 0.12, 0.10, 0.12, 0xf59e0b, 1));
      }
      run('plu', 110, 'cochera', [[13.66, 31.92, -0.15], [19.55, 31.92, -0.25], [19.80, 31.92, g(19.80, 31.92) - 0.40]], { name: 'Rejilla lineal' });
      sym('plu', 'RL', 'cochera', 16.6, 31.92, -0.15, 0, card('Rejilla lineal de la Cochera (agua de la rampa)', 5.9, 0.12, -0.15, 0, [
        'La rampa sube ~3 m hasta la calle de frente: toda su lluvia baja a la cochera y la recoge esta rejilla de 5,90 m',
        'Recibe también la bajada BP6 del Estar · desagua al Este hacia el colector pluvial enterrado (no a la cloaca) · limpiar hojas periódicamente']),
        b => solid(b, unitBox, 16.6, -0.05, 31.92, 5.9, 0.1, 0.12, 0x15803d, 1));
      const plE = run('plu', 110, 'exterior', buried(PLU_E, 0.40), { name: 'Colector pluvial Este' });
      run('plu', 110, 'exterior', buried(PLU_W, 0.40), { name: 'Colector pluvial Oeste' });
      const gCP = g(21.30, 3.0);
      sym('plu', 'CP', 'exterior', 21.30, 3.0, gCP - 0.55, gCP, card('Cámara pluvial de unión', 0.4, 0.4, gCP - 0.55, gCP, [
        'Une los colectores Este y Oeste (Ø 110 PVC, pendiente ≥ 1 %) · cámara 40×40 con reja', `Nivel de terreno ${sg(gCP)} m`]),
        b => solid(b, unitBox, 21.30, gCP - 0.25, 3.0, 0.4, 0.5, 0.4, 0x15803d, 0.8));
      const dc = plE.p[plE.p.length - 1];
      sym('plu', 'DC', 'exterior', DC[0], DC[1], dc[2], dc[2] + 0.4, card('Descarga pluvial a cordón cuneta (calle Norte)', 0.2, 0.2, dc[2], dc[2] + 0.4, [
        'Caño bajo vereda hasta el cordón cuneta de la calle del fondo (Norte), práctica habitual municipal (confirmar con Obras Privadas)',
        `Cordón ≈ ${sg(g(DC[0], DC[1]))} m respecto del piso: todo el pluvial del lote llega por gravedad`]),
        b => solid(b, unitBox, DC[0], dc[2] + 0.2, DC[1], 0.2, 0.4, 0.2, 0x15803d, 1));
      return { runs, syms, cis, yE, acomLen: LA, top, bot, pumpY, rad: radNet, rd };
    }

    // ---- Radiant floor (proposal): one loop per circuit from the Lavadero technical module, sized with 32-hvac.js radDesign
    // (EN 1264 output at 22 °C inside and −5,5 °C outside). Loops are schematic meanders at the real spacing; lengths, flows
    // and pressure drops are computed on the drawn path. All loops go out under door P2 (pipes cross walls only at doors). ----
    const RAD_SUP = new THREE.Color(0xef4444), RAD_RET = new THREE.Color(0x2563eb), DT_LOOP = 5, L_MAX = 100;
    const MAN = { M1: { y: 1.20, bx: 10.84, bz: 18.05, wing: 'Ala Norte: dormitorio, vestidor, baño principal y oficinas' },
                  M2: { y: 0.80, bx: 11.68, bz: 18.05, wing: 'Lavadero, pasillo, baño de servicio, cocina, comedor y estar' },
                  M3: { y: 0.40, bx: 11.26, bz: 18.50, wing: 'Quincho: zona aparte con su termostato, solo cuando se usa' } };
    const P2L = [[11.17, 18.70], [12.05, 18.70], [12.05, 19.96], [12.95, 19.96]];
    const DORM = P2L.concat([[12.95, 12.80], [12.77, 12.80], [12.77, 12.20]]);
    const RAD_PATH = {
      dormitorio: ['M1', DORM], vestidor: ['M1', DORM.concat([[12.77, 8.10]])], bano_ppal: ['M1', DORM.concat([[12.77, 7.24], [15.50, 7.24]])],
      oficina1: ['M1', P2L.concat([[12.95, 15.15], [13.75, 15.15]])], oficina2: ['M1', P2L.concat([[12.95, 18.34], [13.75, 18.34]])],
      lavadero: ['M2', [[11.17, 18.70]]], pasillo: ['M2', P2L.concat([[12.95, 19.40]])], bano_serv: ['M2', P2L.concat([[13.75, 19.96]])],
      cocina: ['M2', P2L.concat([[12.95, 20.90]])], comedor: ['M2', P2L.concat([[12.95, 22.45]])], estar: ['M2', P2L.concat([[12.95, 26.50]])],
      quincho: ['M3', P2L.concat([[12.95, 21.60], [13.75, 21.60]])],
    };
    const glazed = r => {                                 // glazed length on each side of a room (edge zone goes there)
      const e = { x0: 0, x1: 0, z0: 0, z1: 0 };
      for (const [x, z, w, d, , , gl] of D.openings) {
        if (!gl) continue;
        const cx = x + w / 2, cz = z + d / 2;
        if (w < d && cz > r.z0 && cz < r.z1) { if (Math.abs(cx - r.x0) < 0.25) e.x0 += d; if (Math.abs(cx - r.x1) < 0.25) e.x1 += d; }
        if (w > d && cx > r.x0 && cx < r.x1) { if (Math.abs(cz - r.z0) < 0.25) e.z0 += w; if (Math.abs(cz - r.z1) < 0.25) e.z1 += w; }
      }
      return e;
    };
    function dpLoop(lh, L) {                              // kPa: PE-RT 16×2 (Ø int 12 mm), water ~40 °C, +30 % fittings
      const v = lh / 3.6e6 / (Math.PI * 0.006 ** 2), re = v * 0.012 / 0.66e-6;
      const f = re < 2300 ? 64 / re : 0.3164 / Math.pow(re, 0.25);          // laminar (Hagen-Poiseuille) / turbulent (Blasius)
      return 1.3 * f * (L / 0.012) * 992 * v * v / 2 / 1000;
    }
    function radiant(rd, sym, card) {
      const circ = [];
      const rooms = Object.entries(rd.rooms).map(([k, v]) => [k, v, Math.min(v.Q, v.cap)]);
      if (rd.quincho) rooms.push(['quincho', rd.quincho, rd.quincho.up]);
      for (const [key, v, emit] of rooms) {
        const [man, path] = RAD_PATH[key], rb = ROOM_BOUNDS.find(b => b.key === key);
        const r = { x0: rb.x0 + 0.12, x1: rb.x1 - 0.12, z0: rb.z0 + 0.12, z1: rb.z1 - 0.12 }, gl = glazed(rb);
        const alongZ = gl.x0 + gl.x1 > 0 || gl.z0 + gl.z1 === 0 && r.z1 - r.z0 >= r.x1 - r.x0;   // pipes parallel to the glazed wall
        const [a0, a1] = alongZ ? [r.x0, r.x1] : [r.z0, r.z1], [b0, b1] = alongZ ? [r.z0, r.z1] : [r.x0, r.x1];
        const gLo = alongZ ? gl.x0 : gl.z0, gHi = alongZ ? gl.x1 : gl.z1, sp = v.sp / 100;
        const ext = (a1 - a0) * Math.min(1, v.Aa / ((a1 - a0) * (b1 - b0)));                       // only the floor with pipes
        const lo = gHi > 0 && !gLo ? a1 - ext : a0, hi = lo + ext;
        const pos = [];
        for (let a = lo + 0.05; a < hi; ) {               // 10 cm in the first 0,6 m from glazing (edge zone), room spacing elsewhere
          pos.push(a);
          const dEdge = Math.min(gLo ? a - a0 : 9, gHi ? a1 - a : 9);
          a += dEdge < 0.6 ? Math.min(sp, 0.10) : sp;
        }
        const feed = path.reduce((s, p, i) => i ? s + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : s, 0) + 1.5;
        const pipe = pos.length * (b1 - b0) + (b1 - b0), dt = key === 'quincho' ? rd.quincho.dt : DT_LOOP;   // open quincho: 10 K (radDesign)
        let n = 1;                                        // split until each loop is ≤ 100 m and ≤ ~25 kPa (10 % margin on both)
        while ((pipe / n + 2 * feed > 0.9 * L_MAX || dpLoop((emit + v.down) / n * 0.86 / dt, pipe / n + 2 * feed) > 22) && n < 6) n++;
        const per = Math.ceil(pos.length / n);
        for (let j = 0; j < n; j++) {
          const lines = pos.slice(j * per, (j + 1) * per);
          if (!lines.length) continue;
          circ.push({ key, man, path, lines, alongZ, b0, b1, j, n, dt, emit: emit / n, down: v.down / n, v });
        }
      }
      // Lanes: each circuit's supply/return run 1,6 cm apart in the shared trunk so the bundle reads as a bundle
      const pts3 = (p, y) => [p[0], p[1], y];
      const out = { circ, M1: [], M2: [], M3: [], pipe: 0, pipeShown: 0, maxL: 0, maxDp: 0 };
      circ.forEach((c, k) => {
        const m = MAN[c.man], o = 0.016 * (2 * k) - 0.25, xo = 10.86 + 0.04 * (k % 16);
        const lane = (p, d) => [p[0] + o + d, p[1] + o + d];
        const sup = [[xo, 17.95, m.y], [xo, 18.45, 0.02]].concat(c.path.map(p => pts3(lane(p, 0), 0.02)));
        const loop = [];
        c.lines.forEach((a, i) => {
          const [s0, s1] = i % 2 ? [c.b1, c.b0] : [c.b0, c.b1];
          loop.push(c.alongZ ? [a, s0, 0.02] : [s0, a, 0.02], c.alongZ ? [a, s1, 0.02] : [s1, a, 0.02]);
        });
        const ret = c.path.slice().reverse().map(p => pts3(lane(p, 0.016), 0.02)).concat([[xo + 0.02, 18.45, 0.02], [xo + 0.02, 17.95, m.y - 0.10]]);
        const poly = sup.concat(loop, ret);
        const L = runLen(poly), lh = (c.emit + c.down) * 0.86 / c.dt, dp = dpLoop(lh, L);
        Object.assign(c, { poly, L, lh, dp, id: `R${k + 1}` });
        out[c.man].push(c);
        out.pipe += L; out.pipeShown += Math.round(L); out.maxL = Math.max(out.maxL, L); out.maxDp = Math.max(out.maxDp, dp);
        const mid = c.lines[Math.floor(c.lines.length / 2)], cx = c.alongZ ? mid : (c.b0 + c.b1) / 2, cz = c.alongZ ? (c.b0 + c.b1) / 2 : mid;
        const v = c.v, Aa = v.Aa / c.n, nm = `${ROOM_N[c.key]}${c.n > 1 ? ` (${c.j + 1}/${c.n})` : ''}`;
        c.name = nm;
        sym('rad', c.id, c.key, cx, cz, 0, 0.05, card(`Circuito ${c.id} · ${nm}`, 0.6, 0.6, 0, 0.05, [
          `${Math.round(L)} m de PE-RT 16×2 con barrera de oxígeno (máx. ${L_MAX} m por circuito) · ${num(Aa)} m² con caños (estimado según los muebles dibujados) · paso ${v.sp} cm (10 cm a 0,6 m de los vidrios)`,
          `Diseño −5,5 °C: entrega ${Math.round(c.emit)} W (${Math.round(v.q)} W/m², piso ${v.tf.toFixed(1).replace('.', ',')} °C${v.limited ? `, limitado por la ida de ${rd.supply} °C` : ''}) + ${Math.round(c.down)} W hacia la tierra`,
          `Caudal ${Math.round(lh)} l/h (salto ${c.dt} K${c.dt > DT_LOOP ? ', zona de piso tibio' : ''}) · pérdida de carga ≈ ${dp.toFixed(1).replace('.', ',')} kPa${dp > 25 ? ' → SUPERA 25 kPa: partir el circuito o subir el salto' : ' (≤ 25 kPa)'}`,
          `Colector ${c.man} del Lavadero · cabezal termoeléctrico comandado por el termostato de ${c.key === 'quincho' ? 'la zona Quincho' : ROOM_N[c.key]}`
            + (c.key === 'quincho' ? ' · cruza bajo el umbral del PV1 corredizo (coordinar con Abest)' : '')]),
          b => {
            for (let i = 1; i < poly.length; i++) {
              const t0 = runLen(poly.slice(0, i)) / L, t1 = runLen(poly.slice(0, i + 1)) / L;
              const c0 = _c.copy(RAD_SUP).lerp(RAD_RET, t0), r0 = c0.r, g0 = c0.g, b0 = c0.b, c1 = _c.copy(RAD_SUP).lerp(RAD_RET, t1);
              b.ln.push(poly[i - 1][0], poly[i - 1][2], poly[i - 1][1], poly[i][0], poly[i][2], poly[i][1]);
              b.lc.push(r0, g0, b0, c1.r, c1.g, c1.b);
            }
          });
      });
      const tot = l => l.reduce((s, c) => s + Math.round(c.emit) + Math.round(c.down), 0);   // as the circuit cards show them
      for (const [id, m] of Object.entries(MAN)) {
        const list = out[id];
        if (!list.length) continue;
        sym('rad', id, 'lavadero', m.bx, m.bz, m.y - 0.15, m.y + 0.10, card(`Colector ${id} · ${list.length} vías · ${m.wing}`, 0.70, 0.10, m.y - 0.15, m.y + 0.10, [
          `En el módulo central del placard técnico del Lavadero, debajo de la caldera (M1 arriba, M2 al medio, M3 abajo) · ida y retorno con caudalímetros, purgadores, llaves y cabezales termoeléctricos`,
          ...(id === 'M3' ? ['Colector propio para el quincho: válvula de zona + termostato aparte, así la casa no paga calentar el quincho cuando no se usa', hvacSim.quinchoFit(rd)] : []),
          `${(tot(list) / 1000).toFixed(1).replace('.', ',')} kW de diseño · ${list.reduce((s, c) => s + Math.round(c.lh), 0)} l/h en total`,
          ...list.map(c => `${c.id} ${c.name}: ${Math.round(c.L)} m · ${c.v.sp} cm · ${Math.round(c.lh)} l/h · ${c.dp.toFixed(1).replace('.', ',')} kPa`)]),
          b => {
            solid(b, unitBox, 11.17, m.y, 17.95, 0.70, 0.05, 0.05, 0xef4444, 0.95);
            solid(b, unitBox, 11.17, m.y - 0.10, 17.95, 0.70, 0.05, 0.05, 0x2563eb, 0.95);
          });
      }
      // Quoted boiler (heatEquip(): manufacturer's sizes), hung at the top of the centre bay (x 10,72–11,62) over the manifolds
      const BL = EQ.boiler, by0 = 1.40, by1 = by0 + BL.h, sideGap = (0.90 - 0.018 - BL.w) / 2, nRooms = Object.keys(rd.rooms).length + (rd.quincho ? 1 : 0);
      const waterL = out.pipe * Math.PI * 0.006 ** 2 * 1000;                    // PE-RT 16×2: 12 mm bore
      out.waterL = waterL; out.zonesNeeded = nRooms;
      sym('rad', 'CE', 'lavadero', 11.17, 18.05, by0, by1, card(`Caldera eléctrica ${BL.name} trifásica (presupuestada, a confirmar)`, BL.w, BL.d, by0, by1, [
        `${BL.kw} kW / ${BL.kcal.toLocaleString('es-AR')} kcal/h · el presupuesto dice «s/cal.»: se dibuja como solo calefacción (losa radiante), a confirmar con el instalador si es solo calefacción · el agua caliente la da el termotanque eléctrico del módulo de al lado`,
        `Estimación de diseño (−5,5 °C afuera, 22 °C adentro): la casa pide ${hvacSim.kw2(rd.house)}. ${hvacSim.designParts(rd)}${rd.quincho ? ` ${hvacSim.quinchoFit(rd)}` : ''}`,
        `¿Alcanza la caldera? Con estos números, ${hvacSim.boilerFit(rd)}`,
        `Alimentación 3 × 380 V, ${(boilerAmps(BL)).toFixed(1).replace('.', ',')} A por fase (manual del fabricante: 30,4 A; sección mínima orientativa ${BL.cableMin} mm²) · circuito exclusivo C14 desde el TP (ver plano eléctrico)`,
        `Ida ≈ ${rd.supply} °C, salto ${DT_LOOP} K · según el folleto del fabricante trae bomba circuladora, tanque de expansión cerrado, purgador y válvula de seguridad de 3 bar · la instalación tiene ≈ ${Math.round(waterL)} L de agua en ${Math.round(out.pipe).toLocaleString('es-AR')} m de caño: verificar con el instalador que el tanque de expansión incorporado alcance, o sumar uno (dibujado al lado, a definir)`,
        `Control del presupuesto: central de ${EQ.zones} zonas (híbrida) y ${EQ.thermostats} termostatos de ambiente programables · este plano tiene ${nRooms} ambientes con losa y un cabezal por circuito: con ${EQ.thermostats} termostatos, varios ambientes comparten uno (definir cuáles con el instalador)`,
        `Mide ${num(BL.w)} × ${num(BL.d)} × ${num(BL.h)} m (manual del fabricante) · colgada arriba del módulo central, de ${sg(by0)} a ${sg(by1)} m: quedan ${Math.round(sideGap * 100)} cm a cada lado y ${Math.round((H - by1) * 100)} cm hasta el techo del placard (confirmar las distancias de service) · sin combustión: no necesita conducto, las puertas de celosía alcanzan · no apta para intemperie ni lugares húmedos (manual)`,
        'Fuente: flowing.com.ar (manual de instalación y folleto de la línea)']),
        b => {
          solid(b, unitBox, 11.17, (by0 + by1) / 2, 17.846 + 0.02 + BL.d / 2, BL.w, BL.h, BL.d, 0xf3f4f6, 0.95);
          solid(b, SOLID_CYL, 10.30, 2.05, 17.99, 0.14, 0.32, 0.14, 0xdc2626, 0.9);      // extra heating expansion vessel (to be defined)
          tube(b, [[11.05, 17.95, by0], [11.05, 17.95, 0.40]], 25, 0xef4444, 0.95);
          tube(b, [[11.30, 17.95, by0], [11.30, 17.95, 0.30]], 25, 0x2563eb, 0.95);
        });
      return out;
    }

    // ---- Hydraulics (pump check) and gravity check: numbers shown in the summary ----
    const PUMP = {                                        // reference curve: Pedrollo PKm 60 datasheet (0,50 HP / 0,37 kW): ASSUMED, not the purchased pump
      curve: [[0, 40], [5, 38], [10, 33.5], [15, 29], [20, 24], [25, 19.5], [30, 15], [35, 10], [40, 5]],   // L/min, m
      note: 'Curva de referencia (supuesto): Pedrollo PKm 60, ficha del fabricante: 0,50 HP (0,37 kW), máx. 40 L/min y 40 m · no es la bomba comprada: verificar con la curva del modelo que se elija',
    };
    const headAt = q => { const c = PUMP.curve; for (let i = 1; i < c.length; i++) if (q <= c[i][0]) return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * (q - c[i - 1][0]) / (c[i][0] - c[i - 1][0]); return 0; };
    const QF = { DU: 0.30, LAV: 0.20, INO: 0.20, BID: 0.20, PC: 0.20, LVV: 0.20, PL: 0.20, LR: 0.20, BQ: 0.20 };   // L/s per fixture (Guía 2023, 2.9)
    const simul = list => { const sum = list.reduce((s, f) => s + QF[f.code], 0), n = list.length; return n > 1 ? sum / Math.sqrt(n - 1) : sum; };   // Kc = 1/√(n−1)
    const Q_REAL = 0.15 + 0.15 + 0.10;                    // L/s: two 9 L/min showers + one kitchen tap at once (assumed everyday peak)
    const hw = (qls, dmm, L) => 10.67 * Math.pow(qls / 1000, 1.852) / (Math.pow(150, 1.852) * Math.pow(dmm / 1000, 4.87)) * L;   // Hazen-Williams, C 150
    const DI = { 32: 21.2, 25: 16.6, 20: 13.2 };          // PP-R PN 20 (SDR 6) inner diameters, mm (Acqua System catalogue)
    const vel = (qls, d) => qls / 1000 / (Math.PI * (DI[d] / 2000) ** 2);
    const runOf = id => flat((COLD.find(t => t.id === id) || HOT.find(t => t.id === id)).pts, 0);
    const HOT_BP_LEN = runLen(flat(HOT[0].pts, 0)) + (13.04 - 10.52) + planLen(runOf('H_N')) + runLen(flat(HOT[5].pts, YH));
    // litres standing in the pipe before hot water arrives: Ø25 (0,216 L/m) up to the bathroom, its wall run in Ø20 (0,137 L/m), + 0,2 L in the mixer (estimate)
    const HOT_BP_20 = runLen(flat(HOT[5].pts, YH)), lpm = d => Math.PI * (DI[d] / 2000) ** 2 * 1000;
    const HOT_BP_L = (HOT_BP_LEN - HOT_BP_20) * lpm(25) + HOT_BP_20 * lpm(20) + 0.2;
    // Hot water against use. Showers at SHOWER_LMIN of 40 °C water out of the maker's V40; a day's use ASSUMED as in the
    // solar model: 2 people × 50 L at 45 °C from 15 °C mains (the maker's own cold-water figure), tank losses not counted.
    function dhwCheck() {
      const showers = FIX.filter(f => f.code === 'DU').length, people = 2, dayL = people * 50, dayKwh = dayL * (45 - 15) * 1.163 / 1000;
      return { showers, people, dayL, dayKwh, dayMin: dayKwh * 1000 / WH.watts * 60, heatMin: dhwHeatMin(WH),
        firstShower: WH.firstMin / 60 * WH.watts / 1.163 / (40 - 15) / SHOWER_LMIN,   // what the element heats in that time, from 15 to 40 °C
        showerMin: WH.v40L / SHOWER_LMIN, showerMinEach: WH.v40L / SHOWER_LMIN / Math.max(1, showers),
        waitL: HOT_BP_L, waitS: HOT_BP_L / SHOWER_LMIN * 60, waitM: HOT_BP_LEN };
    }

    // Pump check along the critical path (cistern → Baño Principal shower head +2,22), whole flow on the whole path (safe side),
    // fittings as +30 % length. The suction run (cistern → pump, Ø25, as drawn) is part of the path: its lift is in the static
    // term (measured from the water level) and its friction in the Ø25 length. Everyday peak vs the norm's design flow.
    function pumpCheck(net, key) {
      const runs = net.runs, main = runs.find(r => r.name === 'Cañería de impulsión Ø 25'), byName = n => runs.find(r => r.name === n);
      const suc = runLen(byName('Succión').p);
      // A and C: the main ends at the wet wall, then the attic trunk to the Pasillo and north; B: it rises next to the
      // Baño Principal, a short piece of that trunk away from its wall run
      const L25 = suc + runLen(main.p) + (key === 'B' ? runLen([main.p[main.p.length - 1], COLD[5].pts[0]]) : 12.92 - 8.40 + runLen(byName(COLD[4].name).p));
      const L20 = runLen(byName(COLD[5].name).p) + 1.4;
      const qNorm = simul(FIX.filter(f => QF[f.code])), nFix = FIX.filter(f => QF[f.code]).length;
      const wl = net.bot + 0.15, stat = 2.22 - wl, need = 6;                  // 0,60 kg/cm² at shower / basin (Guía 2023, 2.9.1.4)
      const qBpN = simul(FIX.filter(f => f.room === 'bano_ppal'));             // the Ø20 wall run only carries its own bathroom
      const reqAt = (q, qLast) => stat + need + 1.3 * (hw(q, DI[25], L25) + hw(qLast, DI[20], L20));
      const req = reqAt(Q_REAL, 0.15), hAv = headAt(Q_REAL * 60), reqN = reqAt(qNorm, qBpN), hN = headAt(qNorm * 60);
      return { qNorm, nFix, stat, need, suc, qBpN, req, hAv, okPump: hAv >= req, tight: hAv - req < 2, reqN, hN, okNorm: hN >= reqN, vN: vel(qNorm, 25) };
    }

    // ---- Badge atlas (one texture for every code/colour pair) ----
    const CELL = 128, COLS = 8;
    const atlasKeys = [];
    const atlasKey = (L, code) => { const k = `${L}|${code}`; let i = atlasKeys.indexOf(k); if (i < 0) { atlasKeys.push(k); i = atlasKeys.length - 1; } return i; };
    for (const opt of Object.values(OPT)) for (const s of network(opt).syms) atlasKey(s.L, s.code);
    for (let i = 1; i <= 24; i++) atlasKey('rad', 'R' + i);
    const ROWS = Math.ceil(atlasKeys.length / COLS);
    const [atlasC, ag] = sheet(CELL * COLS, CELL * ROWS);
    atlasKeys.forEach((k, i) => {
      const [L, code] = k.split('|'), x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL, c = CELL / 2;
      ag.save();
      ag.translate(x, y);
      ag.shadowColor = 'rgba(10,18,26,.45)'; ag.shadowBlur = 8; ag.shadowOffsetY = 2;
      ag.fillStyle = '#' + LAYERS[L].color.toString(16).padStart(6, '0');
      ag.strokeStyle = '#fff'; ag.lineWidth = 7;
      ag.beginPath();
      if (L === 'art' || code === 'LP' || code === 'LG') ag.arc(c, c, 52, 0, Math.PI * 2);
      else if (ag.roundRect) ag.roundRect(12, 12, CELL - 24, CELL - 24, 18); else ag.rect(12, 12, CELL - 24, CELL - 24);
      ag.fill(); ag.shadowColor = 'transparent'; ag.stroke();
      ag.fillStyle = '#fff'; ag.textAlign = 'center'; ag.textBaseline = 'middle';
      ag.font = `800 ${code.length >= 3 ? 36 : 46}px system-ui, "Segoe UI", Arial, sans-serif`;
      ag.fillText(code, c, c + 2, 96);
      ag.restore();
    });
    const atlasTex = texture(atlasC, false, true);

    const solidMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    const badgeMat = new THREE.MeshBasicMaterial({ map: atlasTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    const stemMats = Object.fromEntries(Object.entries(LAYERS).map(([k, l]) => [k, new THREE.LineBasicMaterial({ color: l.color, transparent: true, opacity: 0.7, depthTest: false, toneMapped: false })]));
    const loopMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false });
    const pickHidden = new THREE.MeshBasicMaterial({ visible: false });
    const layerGroups = {};
    for (const k of Object.keys(LAYERS)) { layerGroups[k] = new THREE.Group(); root.add(layerGroups[k]); }

    let net = null, filter = '', optKey = 'A';
    function build() {
      for (const grp of Object.values(layerGroups)) {
        for (const ch of grp.children.slice()) { grp.remove(ch); if (ch.geometry && ch.geometry !== unitBox) ch.geometry.dispose(); }
      }
      net = network(OPT[optKey]);
      const B = Object.fromEntries(Object.keys(LAYERS).map(k => [k, { p: [], c: [], uv: [], bp: [], st: [], ln: [], lc: [] }]));
      const keep = room => !filter || room === filter;
      for (const r of net.runs) {
        const alpha = keep(r.room) ? 0.97 : 0.16;
        if (alpha < 0.5 && filter && r.room) continue;    // other rooms' own pipes vanish, shared trunks stay faint
        tube(B[r.L], r.p, r.d, r.L === 'ven' ? 0xa8adb5 : LAYERS[r.L].color, alpha, r.dash || 0);
      }
      const kept = net.syms.filter(s => keep(s.room)), sz = 0.42;
      // Badges are pushed apart in plan (visible shape ~0.87 of the quad) so no two touch from above; the stem leans to it
      const spots = kept.map(s => ({ x: s.x, z: s.z, s: 0.87 * sz }));
      spreadBadges(spots);
      badgeItems = [];
      kept.forEach((s, i) => {
        const b = B[s.L], { x: bx, z: bz } = spots[i];
        s.draw(b);
        // Badges float over the symbol; near the house they clear its parapets (+3,30) so a click reaches them first.
        const by = inHouse(s.x, s.z, 0) ? Math.max(2.90, s.y1 + 0.12) : inHouse(s.x, s.z, 2.5) ? Math.max(3.40, s.y1 + 0.9) : s.y1 + 0.9;
        const cell = atlasKey(s.L, s.code), u0 = (cell % COLS) / COLS, v1 = 1 - Math.floor(cell / COLS) / ROWS, u1 = u0 + 1 / COLS, v0 = v1 - 1 / ROWS;
        const x0 = bx - sz / 2, x1 = bx + sz / 2, z0 = bz - sz / 2, z1 = bz + sz / 2;
        const it = { L: s.L, v: b.bp.length, sv: -1, x: bx, y: by, z: bz };
        b.bp.push(x0, by, z1, x1, by, z1, x1, by, z0, x0, by, z1, x1, by, z0, x0, by, z0);
        b.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
        if (by - s.y1 > 0.05) { it.sv = b.st.length; b.st.push(s.x, s.y1, s.z, bx, by - 0.01, bz); }
        const pm = new THREE.Mesh(unitBox, pickHidden);
        pm.scale.set(sz, 0.05, sz);
        pm.position.set(bx, by, bz);
        tagInfo(pm, Object.assign({ isAgua: true, cat: `Plano Sanitario · ${LAYERS[s.L].label} · ${ROOM_N[s.room] || s.room}`, h: s.info.y1 - s.info.y0 }, s.info));
        layerGroups[s.L].add(pm);
        it.pm = pm;
        badgeItems.push(it);
      });
      for (const [k, b] of Object.entries(B)) {
        const grp = layerGroups[k], ord = LAYERS[k].order;
        if (b.p.length) {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
          geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 4));
          const m = new THREE.Mesh(geo, solidMat);
          m.renderOrder = ord; m.frustumCulled = false;
          grp.add(noPick(m));
        }
        if (b.bp.length) {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(b.bp, 3));
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
          const m = new THREE.Mesh(geo, badgeMat);
          m.renderOrder = 40 + ord; m.frustumCulled = false;
          grp.add(noPick(m));
          b.bGeo = geo;
        }
        if (b.st.length) {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(b.st, 3));
          const m = new THREE.LineSegments(geo, stemMats[k]);
          m.renderOrder = 35; m.frustumCulled = false;
          grp.add(noPick(m));
          b.sGeo = geo;
        }
        if (b.ln.length) {                                // radiant loops: one vertex-coloured line set (supply red → return blue)
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(b.ln, 3));
          geo.setAttribute('color', new THREE.Float32BufferAttribute(b.lc, 3));
          const m = new THREE.LineSegments(geo, loopMat);
          m.renderOrder = ord; m.frustumCulled = false;
          grp.add(noPick(m));
        }
      }
      // Screen declutter (05-rooms-tags.js): a hidden badge collapses its quad and stem in the merged geometry
      const fold = (geo, at, n, on) => {
        if (!geo || at < 0) return;
        const a = geo.attributes.position.array;
        if (!geo.userData.orig) geo.userData.orig = a.slice();
        for (let i = 0; i < n; i++) a[at + i] = on ? geo.userData.orig[at + i] : geo.userData.orig[at + i % 3];
        geo.attributes.position.needsUpdate = true;
      };
      badgeItems = badgeItems.map(it => flatLabel(layerGroups[it.L], it.x, it.y, it.z, 0.87 * sz, 0.87 * sz, 20 + LAYERS[it.L].order, on => {
        fold(B[it.L].bGeo, it.v, 18, on);
        fold(B[it.L].sGeo, it.sv, 6, on);
        it.pm.visible = on;
      }));
      refreshHud();
      render();
    }
    let badgeItems = [];
    labelSources.push(() => badgeItems);

    // ---- HUD: layer rows, counts, summary ----
    const layerList = $('aguaLayers');
    for (const [k, l] of Object.entries(LAYERS)) {
      const row = document.createElement('div');
      row.className = 'eh-layer';
      row.innerHTML = `<label><input type="checkbox" data-alayer="${k}" checked><span class="eh-swatch" style="background:#${l.color.toString(16).padStart(6, '0')}"></span> ${l.label}</label><span class="eh-cnt" id="ac_${k}">0</span>`;
      layerList.appendChild(row);
    }
    // Sewer metres of a network by diameter; the total adds them as shown
    const cloD = (net, d) => Math.round(net.runs.filter(r => r.L === 'clo' && r.d === d).reduce((s, r) => s + runLen(r.p), 0));
    const cloTotal = net => [110, 63, 50, 40].reduce((s, d) => s + cloD(net, d), 0);
    // The summary table's rows for a network (the open one, or option A for the checks): also read by facts()
    function summaryRows(net, optKey, filter = '') {
      const runs = net.runs, syms = net.syms;
      const m = L => runs.filter(r => r.L === L && !r.gutter).reduce((s, r) => s + runLen(r.p), 0);
      const cnt = (L, code) => syms.filter(s => s.L === L && (!code || s.code === code) && (!filter || s.room === filter)).length;
      const opt = OPT[optKey], { qNorm, nFix, stat, need, suc, qBpN, req, hAv, okPump, tight, reqN, hN, okNorm, vN } = pumpCheck(net, optKey);
      // Gravity: front street (south) vs back street (north)
      const fx0 = 8.31, fz0 = 29.0, axis = S.survey && S.survey['eje calle'] ? S.survey['eje calle'].filter(p => p[1] > 0) : [];
      const ax = axis.reduce((b, p) => Math.hypot(p[0] - fx0, p[1] - fz0) < Math.hypot(b[0] - fx0, b[1] - fz0) ? p : b, axis[0] || [8, 42]);
      const gAx = g(ax[0], ax[1]), dist = Math.hypot(ax[0] - fx0, ax[1] - fz0) + 12, needInv = net.yE - dist / 60, needDepth = gAx - needInv;
      const lastCi = net.cis[net.cis.length - 1], gN = g(lastCi.x, lmNz(lastCi.x) - 4);
      const r2 = v => Math.round(v * 100) / 100;          // the pump row adds and subtracts the figures as shown (2 decimals)
      const nCI = net.cis.length, nRecv = c => syms.filter(s => s.code === c).length;
      const rd = net.rad && hvacSim.radDesign(22);
      const rows = [
        ['Reserva', `1.000 L (opción ${opt.key}) · SIN DECIDIR: el Código de VCP pide 800 L por dormitorio: alcanza con 1; si las 2 oficinas cuentan como dormitorios, 2.400 L (confirmar con Obras Privadas) · sin tanque elevado y con la bomba fuera de un circuito de respaldo, en un corte de luz no hay agua a presión: solo la de red por el by-pass, si la Municipalidad lo admite`],
        ['Bomba 1/2 HP', `Uso real (2 duchas + pileta ≈ ${Math.round(Q_REAL * 60)} L/min): pide ${num(req)} m (desnivel ${num(stat)} + ${need} m en la ducha + ${num(r2(req) - r2(stat) - need)} m de pérdidas en la cañería, con los ${num(suc)} m de aspiración dibujados) y da ≈ ${num(hAv)} m → ${okPump ? (tight ? `OK pero justa (sobran ${num(r2(hAv) - r2(req))} m)` : 'OK') : `NO alcanza (faltan ${num(r2(req) - r2(hAv))} m)`} · supuestos: el caudal de uso real (2 duchas de 9 L/min + una canilla de 6 L/min), ${need} m en la ducha es el mínimo de norma (una flor tipo lluvia puede pedir más: ver su ficha) y la curva es de una bomba de referencia, no la comprada`],
        ['Caudal de norma', `${nFix} artefactos a 0,20 L/s (ducha 0,30: caudales supuestos según la Guía 2023, sin las fichas de los artefactos), Kc = 1/√(n−1): ${Math.round(qNorm * 60)} L/min · pide ${num(reqN)} m, la bomba ${hN > 0 ? `da ${num(hN)} m` : 'no llega a ese caudal (máx. 40 L/min)'} · ${num(vN)} m/s en Ø 25 (máx. 3) y ${num(vel(qBpN, 20))} m/s en el Ø 20 del Baño Principal → para cumplir: impulsión Ø 32 (${num(vel(qNorm, 32))} m/s) y bomba de 3/4–1 HP`],
        ['Diámetros agua', 'Contrato: impulsión y troncales Ø 25 · ramales Ø 20 · PP-R termofusión PN 20 (Ø int. 16,6 / 13,2 mm)'],
        ['Agua fría / caliente', `${Math.round(m('fria'))} m / ${Math.round(m('cal'))} m (incl. bajadas en muros) · acometida ${num(net.acomLen)} m`],
        ['Cloaca', `${cloTotal(net)} m: Ø110 ${cloD(net, 110)} m · Ø63 ${cloD(net, 63)} m · Ø50 ${cloD(net, 50)} m · Ø40 ${cloD(net, 40)} m · pendiente interior 2 %`],
        ['Cámaras y piletas', `${nCI} CI · ${nRecv('PPC')} PPC · ${nRecv('PPA')} PPA · ${nRecv('BA')} BA · ${nRecv('CC')} caño cámara · ${cnt('ven')} ventilaciones`],
        ['Pluvial', `${cnt('plu', 'BP')} bajadas Ø110 · canaletas ${Math.round(runs.filter(r => r.gutter).reduce((s, r) => s + runLen(r.p), 0))} m · ${Math.round(m('plu'))} m de caños a cordón Norte · ${cnt('plu', 'DE')} desbordes de emergencia propuestos (DE: gárgola a través de la carga junto a cada bajada) · PENDIENTE: dimensionado solo con la regla supuesta de una bajada cada 80 m² y superficies de techo estimadas; falta el cálculo de canaletas, bajadas y desbordes con la lluvia de diseño de Córdoba`],
        ['Gravedad cloaca', `Calle de frente: NO (el colector necesitaría ${num(needDepth)} m de tapada; lo usual es 1,2–2,5 m) → cámara de bombeo · Calle Norte (fondo): SÍ, salida ${sg(net.yE)} m vs cordón ≈ ${sg(gN)} m, si hay colector ahí`],
        ...(net.rad ? [['Losa radiante', `${net.rad.circ.length} circuitos · ${net.rad.pipeShown.toLocaleString('es-AR')} m de PE-RT 16×2 · colectores M1 (${net.rad.M1.length} vías)${net.rad.M3.length ? `, M2 (${net.rad.M2.length}) y M3 quincho (${net.rad.M3.length})` : ` y M2 (${net.rad.M2.length})`} en el placard técnico del Lavadero · circuito más largo ${Math.round(net.rad.maxL)} m · máx. ${net.rad.maxDp.toFixed(1).replace('.', ',')} kPa${net.rad.maxDp > 25 ? ' (revisar: > 25 kPa)' : ''} · ${rd.ins ? 'EPS 50 mm' : 'sin EPS (no cumple EN 1264-4)'} + film + contrapiso ≥ 45 mm sobre caño`],
          ['Caldera', `${EQ.boiler.name} trifásica, solo calefacción (presupuestada, a confirmar) en el Lavadero · estimación: la casa pide ${hvacSim.kw2(rd.house)} a ${hvacSim.tDesign.toFixed(1).replace('.', ',').replace('-', '−')} °C y ${hvacSim.boilerFit(rd)} · ida ${rd.supply} °C · central de ${EQ.zones} zonas y ${EQ.thermostats} termostatos para ${net.rad.zonesNeeded} ambientes con losa · PENDIENTE: verificar la bomba circuladora y el tanque de expansión incorporados con la ficha de la caldera (circuito más exigente ${net.rad.maxDp.toFixed(1).replace('.', ',')} kPa + colector y válvulas; ≈ ${Math.round(net.rad.waterL)} L de agua en la instalación)`]] : []),
        ['Agua caliente', (d => `Termotanque eléctrico ${WH.name} (presupuestado, a confirmar): ${WH.usefulL} L útiles, ${WH.watts.toLocaleString('es-AR')} W · rinde ${WH.v40L} L a 40 °C: ≈ ${Math.round(d.showerMin)} min de ducha a ${SHOWER_LMIN} L/min (${Math.round(d.showerMinEach)} min cada una con ${d.showers} a la vez) · se recupera entero en ${hm(d.heatMin)} · espera en la ducha más lejana: ${d.waitL.toFixed(1).replace('.', ',')} L, ~${Math.round(d.waitS)} s`)(dhwCheck())],
        ['Supuestos', 'Losa radiante: superficie con caños por ambiente, emisión por paso de caño son valores típicos supuestos, sin cálculo EN 1264 del fabricante · Medidor: caja municipal junto al pilar de luz (fotos) · chapa 3° al Este (modelo del constructor) · caldera y termotanque: los del presupuesto del instalador, con los datos de sus fabricantes; uso de agua caliente supuesto (2 personas × 50 L/día, duchas de 9 L/min) · colector cloacal en la calle Norte, a confirmar con la Municipalidad · NPT = ' + abs(0) + ' m s.n.m. (estimado del corte a-a)'],
        ['Normas', 'Guía de Instalaciones Sanitarias 2023 (actualiza OSN) · Código de Edificación VCP cap. 18 · IRAM 13470/71/72 (PP-R) · IRAM 13476 (PP cloacal)'],
      ];
      return { rows, okPump, tight, okNorm };
    }
    function refreshHud() {
      const runs = net.runs, syms = net.syms;
      const m = L => runs.filter(r => r.L === L && !r.gutter).reduce((s, r) => s + runLen(r.p), 0);
      const cnt = (L, code) => syms.filter(s => s.L === L && (!code || s.code === code) && (!filter || s.room === filter)).length;
      const txt = { fria: `${Math.round(m('fria'))} m`, cal: `${Math.round(m('cal'))} m`, tanque: `${cnt('tanque')}`, clo: `${cloTotal(net)} m`,
        ven: `${cnt('ven')}`, plu: `${cnt('plu', 'BP')} baj.`, art: `${cnt('art')}`, rad: net.rad ? `${net.rad.circ.length} circ.` : '—' };
      for (const k of Object.keys(LAYERS)) $(`ac_${k}`).textContent = txt[k];
      const fx = syms.filter(s => s.L === 'art'), interior = fx.filter(s => s.code !== 'CS');
      $('aguaTotalBadge').textContent = `${interior.length} artefactos · ${fx.length - interior.length} canillas`;

      const { rows, okPump, tight, okNorm } = summaryRows(net, optKey, filter);
      $('aguaSumBody').innerHTML = rows.map(([a, b]) => `<tr><td><strong>${a}</strong></td><td>${b}</td></tr>`).join('');
      $('aguaSumBadge').textContent = `${okPump ? (tight ? 'uso real justo' : 'uso real OK') : 'uso real NO'} · ${okNorm ? 'norma OK' : 'no cumple norma'}`;
    }

    // ---- Cameras (same framing as the electrical plan) ----
    function centerPlanView() {
      if (filter === 'exterior') { flyTo(new THREE.Vector3(14 + ox, 92, 0 + oz), new THREE.Vector3(14 + ox, 0, -0.5 + oz), 'orbit', 420); return; }
      const r = ROOM_BOUNDS.find(b => b.key === filter);
      if (r) {
        const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, dist = Math.max(7.2, Math.max(r.x1 - r.x0, r.z1 - r.z0) * 2.1);
        flyTo(new THREE.Vector3(cx + ox, dist, cz + 0.25 + oz), new THREE.Vector3(cx + ox, 0.2, cz + oz), 'orbit', 380);
        return;
      }
      flyTo(new THREE.Vector3(13.0 + ox, 39.5, 20.5 + oz), new THREE.Vector3(13.0 + ox, 0, 20.0 + oz), 'orbit', 420);
    }
    function view3dHeights() {
      const r = ROOM_BOUNDS.find(b => b.key === filter);
      if (r) {
        const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
        flyTo(new THREE.Vector3(cx - 4.2 + ox, 6.2, cz + 5.6 + oz), new THREE.Vector3(cx + ox, 0.6, cz + oz), 'orbit', 420);
        return;
      }
      flyTo(new THREE.Vector3(1.5 + ox, 16.5, 36.0 + oz), new THREE.Vector3(13.5 + ox, -0.8, 17.5 + oz), 'orbit', 420);
    }

    // ---- Activation (only one plan overlay at a time; the view toggles it changed are restored on exit) ----
    let active = false, saved = null;
    function setActive(on) {
      on = !!on;
      if (active === on) return;
      if (on) closeOverlays(aguaPlan);
      active = on;
      root.visible = on;
      hud.hidden = !on;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on);
      if (on) {
        saved = { roof: $('roof').checked, tags: $('tags').checked, roomTags: $('roomTags').checked };
        $('roof').checked = $('tags').checked = $('roomTags').checked = false;
        apply();
        build();
        centerPlanView();
      } else {
        if (selTarget && selTarget.userData.info && selTarget.userData.info.isAgua) clearSelection();
        if (saved) { for (const k in saved) $(k).checked = saved[k]; saved = null; }
        apply();
      }
    }
    btn.addEventListener('click', () => setActive(!active));
    // Capture phase: runs before the other overlay's own handler, so it saves the user's view and not ours.
    for (const id of ['btnElecPlan', 'btnRedPlan', 'btnHvacSim', 'reset']) { const b = $(id); if (b) b.addEventListener('click', () => setActive(false), true); }
    $('aguaClose').addEventListener('click', () => setActive(false));
    $('aguaCenter').addEventListener('click', () => { if ($('roof').checked) { $('roof').checked = false; apply(); } centerPlanView(); });
    $('agua3d').addEventListener('click', () => { if ($('roof').checked) { $('roof').checked = false; apply(); } view3dHeights(); });
    $('aguaRoomFilter').addEventListener('change', e => { filter = e.target.value; if (active) { build(); centerPlanView(); } e.target.blur(); });
    $('aguaTank').addEventListener('change', e => { optKey = e.target.value; if (active) build(); e.target.blur(); });
    for (const cb of hud.querySelectorAll('input[data-alayer]')) cb.addEventListener('change', () => { layerGroups[cb.dataset.alayer].visible = cb.checked; render(); });

    // Deterministic numbers for window.__casaSummary (33e-fan.js): cistern option A, on the floor design the page opens
    // with (the Clima panel's options as they start, RD0), whatever those options are now
    // Values for the "Recomendaciones" panel (33g-recs.js), for the reserve option chosen in the HUD, on the current design:
    // the network drawn last is rebuilt when the Clima options changed since (radDesign gives one object per set of options).
    // `pending`: the summary rows that say PENDIENTE / SIN DECIDIR, each cut to the stretch that says so.
    const RD0 = hvacSim.radDesign ? hvacSim.radDesign(22) : null;
    const facts = () => {
      const rd = hvacSim.radDesign ? hvacSim.radDesign(22) : null;
      const n = net && net.rd === rd ? net : network(OPT[optKey], rd), rows = summaryRows(n, optKey).rows;
      return { pump: pumpCheck(n, optKey), dhw: dhwCheck(), heater: WH, heaterFits: TT_FITS, rad: n.rad, equip: EQ,
        pending: rows.filter(([, t]) => PENDING_RE.test(t)).map(([title, t]) => ({ title, text: t.split(' · ').filter(x => PENDING_RE.test(x)).join(' · ') })) };
    };
    const summary = () => {
      const n = network(OPT.A, RD0), c = pumpCheck(n, 'A');
      return { aguaPumpHeadReqM: c.req, aguaPumpHeadAvailM: c.hAv, aguaPumpOkReal: c.okPump, aguaNormFlowLmin: c.qNorm * 60, aguaNormHeadReqM: c.reqN,
        aguaNormHeadAvailM: c.hN, aguaPumpOkNorm: c.okNorm, aguaRadCircuits: n.rad ? n.rad.circ.length : 0, aguaRadPipeM: n.rad ? n.rad.pipe : 0 };
    };
    // The pipes as drawn, for the front view of a wall (33g-pared.js)
    const pipes = () => (net || network(OPT[optKey])).runs;
    return { setActive, isActive: () => active, centerPlanView, view3dHeights, summary, facts, pipes };
  })();

