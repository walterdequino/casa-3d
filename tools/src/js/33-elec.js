  // ---- Interactive Electrical, Outlets, Cat6A & Wi-Fi Floorplan ----
// ============================================================================
  // INTERACTIVE ELECTRICAL, OUTLETS, ETHERNET CAT6A & WI-FI FLOORPLAN OVERLAY
  // Runs inside the main (() => { ... })() scope of the app, right
  // after apply(), view(), flyTo(), tagInfo(), clearSelection() & render().
  // ============================================================================
  const elecPlan = (() => {
    const btnToggle = $('btnElecPlan');
    const hud = $('elecHud');
    if (!btnToggle || !hud) return { setActive() {}, isActive: () => false };

    const ox = world.position.x, oz = world.position.z;
    const elecGroup = new THREE.Group();
    elecGroup.visible = false;
    world.add(elecGroup);

    // Layer sub-groups inside elecGroup (plan coordinates directly)
    const LAYERS = {
      tablero: new THREE.Group(),
      toma10:  new THREE.Group(),
      toma20:  new THREE.Group(),
      ac:      new THREE.Group(),
      llave:   new THREE.Group(),
      net:     new THREE.Group(),
      cables:  new THREE.Group(),
      wifi:    new THREE.Group(),
    };
    const floorMarksGroup = new THREE.Group();
    elecGroup.add(LAYERS.wifi, floorMarksGroup, LAYERS.cables, LAYERS.tablero, LAYERS.toma10, LAYERS.toma20, LAYERS.ac, LAYERS.llave, LAYERS.net);

    const CAT_STYLE = {
      tablero: { color: '#e11d48', hex: 0xe11d48, shape: 'square',  label: 'Tablero Principal' },
      toma10:  { color: '#2563eb', hex: 0x2563eb, shape: 'circle',  label: 'Toma 10A / USB-C' },
      toma20:  { color: '#ea580c', hex: 0xea580c, shape: 'oct',     label: 'Toma 20A / Especial' },
      ac:      { color: '#0891b2', hex: 0x0891b2, shape: 'diamond', label: 'Split AC 20A' },
      llave:   { color: '#10b981', hex: 0x10b981, shape: 'pill',    label: 'Llave de Luz' },
      net:     { color: '#9333ea', hex: 0x9333ea, shape: 'hex',     label: 'Red Cat6A / Wi-Fi' },
    };

    const ROOM_NAMES = Object.fromEntries(ROOM_BOUNDS.map(r => [r.key, r.name]));
    ROOM_NAMES.oficina1 = 'Oficina 1 (Daniela)';

    // Circuit directory for the TP 36-module panelboard summary table
    const CIRCUITS = [
      { id: 'C1',  name: 'Iluminación Privada',     spec: '1,5 mm² · C10A' },
      { id: 'C2',  name: 'Iluminación Social',      spec: '1,5 mm² · C10A' },
      { id: 'C3',  name: 'Ilum. Quincho/Cochera',   spec: '1,5 mm² · C10A' },
      { id: 'C4',  name: 'Tomas Uso Gral Privada',  spec: '2,5 mm² · C16A' },
      { id: 'C5',  name: 'Tomas Uso Gral Social',   spec: '2,5 mm² · C16A' },
      { id: 'C6',  name: 'Heladera Exclusivo',      spec: '2,5 mm² · C16A' },
      { id: 'C7',  name: 'Cocina Mesada / Lavavaj.',spec: '4,0 mm² · C20A' },
      { id: 'C8',  name: 'Anafe Inducción 4Z',      spec: '6,0 mm² · C32A' },
      { id: 'C9',  name: 'Torre Horno + Microondas',spec: '4,0 mm² · C20A' },
      { id: 'C10', name: 'Lavadero + Baños GFCI',   spec: '2,5 mm² · C20A' },
      { id: 'C11', name: 'Quincho + Deck IP55',     spec: '2,5 mm² · C20A' },
      { id: 'C12', name: 'Aires Split AC (×4)',     spec: '4× 2,5–4 · C20A' },
      { id: 'C13', name: 'Cochera Taller IP55',     spec: '2,5 mm² · C20A' },
      { id: 'C14', name: 'Wallbox EV 7,4 kW',       spec: '6,0 mm² · C32A' },
      { id: 'NET', name: 'Red Cat6A + Fibra + PoE', spec: 'Cat6A F/UTP' },
    ];

    // ---- Exhaustive, zero-collision electrical, switch, AC & Cat6A inventory ----
    // Coordinates verified against ROOM_BOUNDS, D.openings & 3D furniture in tools/src/js/.
    // Optional dx/dz shifts ONLY the top-down 2D CAD badge so stacked outlets at different
    // heights never overlap on the blueprint while the 3D wall plate stays at exact (x, y, z).
    const ELEC_POINTS = [
      // === TABLERO PRINCIPAL (TP) ===
      {
        id: 'tp_main', room: 'lavadero', cat: 'tablero', code: 'TP', circ: 'C1',
        x: 12.26, z: 19.02, y: 1.55, face: 'west', dx: -0.22, dz: -0.05, size: 0.56,
        box: [0.42, 0.54, 0.14],
        title: 'Tablero Principal (TP) · 36 Módulos DIN',
        spec: 'IGA 2×40A · 2× ID 40A/30mA Clase A · SPD Tipo 2 · 14 Térmicas · Acometida 10 mm² + PAT < 5 Ω',
        use: 'Centro de distribución en muro Este de Lavadero (eje geométrico de cargas: Cocina, Oficinas, Dormitorio, Living y Cochera, oculto de zona social).'
      },

      // === OFICINA 1 (DANIELA) — HUB PRINCIPAL DE FIBRA, RED CAT6A Y WI-FI ===
      {
        id: 'of1_hub', room: 'oficina1', cat: 'net', code: 'HUB', circ: 'NET',
        x: 13.60, z: 13.20, y: 1.85, face: 'east', dx: 0.34, dz: 0.05, size: 0.58,
        box: [0.50, 0.34, 0.32],
        title: 'Rack Red 6U + ONT Fibra + Router Wi-Fi 6/7 Principal',
        spec: 'Entrada Fibra Óptica + Switch PoE+ 8p 2,5G + Patch Panel 12p Cat6A + Router Wi-Fi Principal',
        use: 'Núcleo central de Internet y Wi-Fi de toda la vivienda en muro Oeste sólido de Oficina 1 (libre de puerta P3 y ventana V4).'
      },
      {
        id: 'of1_ups', room: 'oficina1', cat: 'toma10', code: 'UPS', circ: 'C4',
        x: 13.60, z: 12.82, y: 1.85, face: 'east', dx: 0.25, dz: -0.06,
        title: 'Toma Doble 10A + UPS Rack/Router',
        spec: 'Circuito C4 · 2,5 mm² · 10A · Protección sobretensión',
        use: 'Alimentación ininterrumpida dedicada para ONT Fibra, Router Wi-Fi Principal y Switch PoE.'
      },
      {
        id: 'of1_desk_w', room: 'oficina1', cat: 'toma10', code: 'T3', circ: 'C4',
        x: 14.55, z: 12.60, y: 0.45, face: 'south', dx: -0.08, dz: 0.28,
        title: 'Toma Triple 10A Bajo Escritorio (Oficina Daniela)',
        spec: 'Circuito C4 · 2,5 mm² · 10A (3 módulos)',
        use: 'Computadora / notebook dock, monitores e impresora.'
      },
      {
        id: 'of1_rj45', room: 'oficina1', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 15.08, z: 12.60, y: 0.45, face: 'south', dx: 0.04, dz: 0.28,
        title: 'Doble Boca Red Cat6A Escritorio Daniela',
        spec: '2× RJ45 Cat6A F/UTP · 2,5/10 Gbps directo al Rack Of. 1',
        use: 'Conexión cableada estable para puesto de trabajo y dock/impresora de red.'
      },
      {
        id: 'of1_desk_e', room: 'oficina1', cat: 'toma10', code: 'T2+U', circ: 'C4',
        x: 15.72, z: 12.60, y: 0.90, face: 'south', dx: 0.10, dz: 0.28,
        title: 'Toma Doble 10A + USB-C 45W (Oficina Daniela)',
        spec: 'Circuito C4 · 2,5 mm² · 10A + cargador USB-C PD integrado',
        use: 'Sobre/junto a escritorio para carga rápida de notebook, celular y lámpara.'
      },
      {
        id: 'of1_aux_s', room: 'oficina1', cat: 'toma10', code: 'T2', circ: 'C4',
        x: 15.30, z: 15.57, y: 0.35, face: 'north', dx: 0, dz: -0.24,
        title: 'Toma Doble 10A Auxiliar Sur (Oficina Daniela)',
        spec: 'Circuito C4 · 2,5 mm² · 10A',
        use: 'Zona sillón de lectura / lámpara de pie / TV o monitor auxiliar.'
      },
      {
        id: 'of1_ac', room: 'oficina1', cat: 'ac', code: 'AC', circ: 'C12',
        x: 13.60, z: 15.14, y: 2.30, face: 'east', dx: 0.30, dz: 0.02,
        title: 'Circuito Split Inverter 3000–3500 fg (Oficina Daniela)',
        spec: 'Circuito dedicado C12 · 2,5 mm² · Térmica C20A · Preinstalación sobre P3',
        use: 'Alimentación superior oculta para Split Inverter sobre puerta P3 (cañería a azotea).'
      },
      {
        id: 'of1_sw', room: 'oficina1', cat: 'llave', code: 'L2', circ: 'C1',
        x: 13.60, z: 14.48, y: 1.15, face: 'east', dx: 0.24, dz: -0.05,
        title: 'Llave 2 Puntos Ingreso Oficina Daniela (junto a P3)',
        spec: 'Circuito C1 · 1,5 mm² · +1,15 m NPT',
        use: 'Colgante lineal sobre escritorio + 2 spots trimless de cielorraso.'
      },

      // === OFICINA WALTER (OFICINA 2) ===
      {
        id: 'of2_pc1', room: 'oficina2', cat: 'toma10', code: 'T3', circ: 'C4',
        x: 14.12, z: 15.75, y: 0.45, face: 'south', dx: -0.05, dz: 0.28,
        title: 'Toma Triple 10A Torre PC Izquierda (Oficina Walter)',
        spec: 'Circuito C4 · 2,5 mm² · 10A (3 módulos · apto UPS)',
        use: 'Torre PC 1, fuente y UPS bajo pedestal izquierdo del escritorio 2,55 m.'
      },
      {
        id: 'of2_mid', room: 'oficina2', cat: 'toma10', code: 'T3', circ: 'C4',
        x: 14.92, z: 15.75, y: 0.45, face: 'south', dx: -0.10, dz: 0.28,
        title: 'Toma Triple 10A + USB-C Monitores 3×24" (Oficina Walter)',
        spec: 'Circuito C4 · 2,5 mm² · 10A (3 módulos)',
        use: 'Alimentación de 3 monitores 24", hub USB, parlantes de estudio e iluminación escritorio.'
      },
      {
        id: 'of2_rj45_desk', room: 'oficina2', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 15.22, z: 15.75, y: 0.65, face: 'south', dx: 0.14, dz: 0.46,
        title: 'Doble Boca Cat6A Escritorio Walter (2× PC)',
        spec: '2× RJ45 Cat6A F/UTP · 10 Gbps directo a Hub Oficina 1',
        use: 'Baja latencia cableada para ambas torres PC (tramo corto ~4 m desde Oficina 1).'
      },
      {
        id: 'of2_pc2', room: 'oficina2', cat: 'toma10', code: 'T3', circ: 'C4',
        x: 16.05, z: 15.75, y: 0.45, face: 'south', dx: 0.05, dz: 0.28,
        title: 'Toma Triple 10A Torre PC Derecha (Oficina Walter)',
        spec: 'Circuito C4 · 2,5 mm² · 10A (3 módulos)',
        use: 'Torre PC 2 y periféricos bajo pedestal derecho del escritorio.'
      },
      {
        id: 'of2_tv', room: 'oficina2', cat: 'toma10', code: 'T3', circ: 'C4',
        x: 15.10, z: 18.77, y: 1.15, face: 'north', dx: -0.10, dz: -0.26,
        title: 'Toma Triple 10A TV 65" OLED + PS5 + Soundbar',
        spec: 'Circuito C4 · 2,5 mm² · +1,15 m tras TV + caño pasacables Ø 50 mm a rack (+0,42 m)',
        use: 'TV 65" OLED, PlayStation 5, soundbar y tira LED rack flotante sin cables a la vista.'
      },
      {
        id: 'of2_rj45_tv', room: 'oficina2', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 15.72, z: 18.77, y: 1.15, face: 'north', dx: 0.12, dz: -0.26,
        title: 'Boca Cat6A TV 65" OLED / PlayStation 5',
        spec: 'RJ45 Cat6A F/UTP · Cableado directo a Hub Oficina 1',
        use: 'Gaming online sin lag y streaming 4K HDR directo por cable.'
      },
      {
        id: 'of2_shelf', room: 'oficina2', cat: 'toma10', code: 'T2', circ: 'C4',
        x: 13.59, z: 16.92, y: 0.35, face: 'east', dx: 0.24, dz: 0,
        title: 'Toma Doble 10A Estantería / Puff Oeste',
        spec: 'Circuito C4 · 2,5 mm² · 10A',
        use: 'Carga en zona lectura/puff + alimentación LED estantería flotante Oeste.'
      },
      {
        id: 'of2_ac', room: 'oficina2', cat: 'ac', code: 'AC', circ: 'C12',
        x: 13.59, z: 18.30, y: 2.30, face: 'east', dx: 0.30, dz: 0.02,
        title: 'Circuito Split Inverter Grafito 3500 fg (Oficina Walter)',
        spec: 'Circuito dedicado C12 · 2,5 mm² · Térmica C20A · Sobre P3',
        use: 'Unidad interior Split Grafito 3500 fg a +2,20..2,49 m (condensadora en azotea).'
      },
      {
        id: 'of2_sw', room: 'oficina2', cat: 'llave', code: 'L2', circ: 'C1',
        x: 13.59, z: 17.66, y: 1.15, face: 'east', dx: 0.24, dz: -0.05,
        title: 'Llave 2 Puntos Ingreso Oficina Walter (junto a P3)',
        spec: 'Circuito C1 · 1,5 mm² · +1,15 m NPT',
        use: 'Colgante lineal Up/Down UGR<19 + spots techo + LED indirecto TV/estantería.'
      },

      // === DORMITORIO PRINCIPAL ===
      {
        id: 'dor_ml_o', room: 'dormitorio', cat: 'toma10', code: 'T2+U', circ: 'C4',
        x: 13.77, z: 8.49, y: 0.55, face: 'south', dx: -0.05, dz: 0.26,
        title: 'Toma Doble + USB-C Mesa de Luz Oeste (Dormitorio)',
        spec: 'Circuito C4 · 2,5 mm² · 10A + USB-C 30W + llave combinada cabecera',
        use: 'Carga de dispositivos, velador ámbar y corte de luz central sin levantarse.'
      },
      {
        id: 'dor_ml_e', room: 'dormitorio', cat: 'toma10', code: 'T2+U', circ: 'C4',
        x: 16.43, z: 8.49, y: 0.55, face: 'south', dx: 0.05, dz: 0.26,
        title: 'Toma Doble + USB-C Mesa de Luz Este (Dormitorio)',
        spec: 'Circuito C4 · 2,5 mm² · 10A + USB-C 30W + llave combinada cabecera',
        use: 'Carga de dispositivos, velador ámbar y corte de luz central desde cabecera Este.'
      },
      {
        id: 'dor_tv', room: 'dormitorio', cat: 'toma10', code: 'T3', circ: 'C4',
        x: 14.84, z: 12.42, y: 1.15, face: 'north', dx: -0.10, dz: -0.26,
        title: 'Toma Triple 10A Detrás TV OLED 55" (Dormitorio)',
        spec: 'Circuito C4 · 2,5 mm² · +1,15 m tras TV + pasacables oculto a rack (+0,45 m)',
        use: 'TV OLED 55" LG C4, Apple TV/deco y barra de sonido ocultos.'
      },
      {
        id: 'dor_rj45', room: 'dormitorio', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 15.38, z: 12.42, y: 1.15, face: 'north', dx: 0.14, dz: -0.26,
        title: 'Boca Cat6A Detrás TV OLED 55" (Dormitorio)',
        spec: 'RJ45 Cat6A F/UTP · Cableado directo a Hub Oficina 1',
        use: 'Streaming 4K estable en Smart TV (justo del otro lado del muro de Oficina 1).'
      },
      {
        id: 'dor_aux_w', room: 'dormitorio', cat: 'toma10', code: 'T2', circ: 'C4',
        x: 12.44, z: 10.12, y: 0.35, face: 'east', dx: 0.24, dz: 0,
        title: 'Toma Doble 10A Cortesía Oeste (Dormitorio)',
        spec: 'Circuito C4 · 2,5 mm² · 10A',
        use: 'Aspiradora, humidificador o cargador auxiliar en circulación Oeste.'
      },
      {
        id: 'dor_ac', room: 'dormitorio', cat: 'ac', code: 'AC', circ: 'C12',
        x: 12.44, z: 11.06, y: 2.30, face: 'east', dx: 0.28, dz: 0.05,
        title: 'Circuito Split Inverter 3500 fg (Dormitorio Principal)',
        spec: 'Circuito dedicado C12 · 2,5 mm² · Térmica C20A · Pared Oeste pie de cama',
        use: 'Alimentación Split 3500 fg ultra silencioso (+2,18..2,48 m · condensadora en azotea).'
      },
      {
        id: 'dor_sw_s', room: 'dormitorio', cat: 'llave', code: 'L3', circ: 'C1',
        x: 13.34, z: 12.42, y: 1.15, face: 'north', dx: 0.02, dz: -0.26,
        title: 'Llave 3 Puntos Ingreso Dormitorio (junto a P2 Pasillo)',
        spec: 'Circuito C1 · 1,5 mm² · Combinada con ambas cabeceras',
        use: 'Colgante doble aro LED + veladores + tira LED respaldo/cortinero.'
      },
      {
        id: 'dor_sw_n', room: 'dormitorio', cat: 'llave', code: 'L1', circ: 'C1',
        x: 13.26, z: 8.49, y: 1.15, face: 'south', dx: -0.02, dz: 0.26,
        title: 'Llave Acceso Vestidor (junto a P2 Norte)',
        spec: 'Circuito C1 · 1,5 mm² · +1,15 m NPT',
        use: 'Prendido rápido de luz general del Vestidor al ingresar.'
      },

      // === VESTIDOR ===
      {
        id: 'ves_t2', room: 'vestidor', cat: 'toma10', code: 'T2', circ: 'C4',
        x: 12.44, z: 7.20, y: 0.35, face: 'east', dx: 0.26, dz: 0,
        title: 'Toma Doble 10A Bajo Ventana V5 (Vestidor)',
        spec: 'Circuito C4 · 2,5 mm² · 10A (libre bajo antepecho V5 +1,05 m)',
        use: 'Plancha a vapor vertical, aspiradora o cargador junto a banqueta.'
      },
      {
        id: 'ves_sw', room: 'vestidor', cat: 'llave', code: 'L2', circ: 'C1',
        x: 15.13, z: 7.82, y: 1.15, face: 'west', dx: -0.24, dz: 0.02,
        title: 'Llave 2 Puntos Vestidor (junto a P2 Baño)',
        spec: 'Circuito C1 · 1,5 mm² · +1,15 m NPT',
        use: 'Spots CRI 95 pasillo + tiras LED interiores placares y espejo.'
      },

      // === BAÑO PRINCIPAL ===
      {
        id: 'bp_gfci', room: 'bano_ppal', cat: 'toma20', code: 'GFCI', circ: 'C10',
        x: 17.67, z: 7.86, y: 1.15, face: 'west', dx: -0.26, dz: 0.08,
        title: 'Toma Doble IP44 GFCI Vanitory (Baño Principal)',
        spec: 'Circuito C10 · 2,5 mm² · Protección diferencial 30 mA · Tapa IP44 (Zona 3)',
        use: 'Secador de pelo, planchita o cepillo eléctrico junto a vanitory Este (>60 cm de ducha).'
      },
      {
        id: 'bp_led', room: 'bano_ppal', cat: 'toma10', code: 'LED', circ: 'C1',
        x: 17.67, z: 7.36, y: 1.65, face: 'west', dx: -0.26, dz: -0.04,
        title: 'Caja Oculta Espejo LED IP44 (Baño Principal)',
        spec: 'Circuito C1 · 1,5 mm² · Punto oculto tras espejo + driver bajo vanitory',
        use: 'Alimentación 220V/12V para espejo retroiluminado LED y desempañador.'
      },
      {
        id: 'bp_sw', room: 'bano_ppal', cat: 'llave', code: 'L2', circ: 'C1',
        x: 15.34, z: 7.82, y: 1.15, face: 'east', dx: 0.24, dz: 0.04,
        title: 'Llave 2 Puntos Ingreso Baño Principal (junto a P2)',
        spec: 'Circuito C1 · 1,5 mm² · +1,15 m NPT',
        use: 'Spots techo IP44 + espejo LED / LED bajo vanitory.'
      },

      // === BAÑO SERVICIO ===
      {
        id: 'bs_gfci', room: 'bano_serv', cat: 'toma20', code: 'GFCI', circ: 'C10',
        x: 14.52, z: 18.95, y: 1.15, face: 'south', dx: 0.14, dz: 0.28,
        title: 'Toma IP44 GFCI Vanitory (Baño Servicio)',
        spec: 'Circuito C10 · 2,5 mm² · Protección diferencial 30 mA · Tapa IP44',
        use: 'Secador de pelo / afeitadora junto a vanitory Norte.'
      },
      {
        id: 'bs_led', room: 'bano_serv', cat: 'toma10', code: 'LED', circ: 'C1',
        x: 13.95, z: 18.95, y: 1.68, face: 'south', dx: 0.04, dz: 0.24,
        title: 'Caja Oculta Espejo Circular LED (Baño Servicio)',
        spec: 'Circuito C1 · 1,5 mm² · Punto oculto tras espejo Ø 70 cm',
        use: 'Retroiluminación LED cálida del espejo circular y tira inferior vanitory.'
      },
      {
        id: 'bs_sw', room: 'bano_serv', cat: 'llave', code: 'L2', circ: 'C1',
        x: 13.58, z: 19.48, y: 1.15, face: 'east', dx: 0.24, dz: 0.22,
        title: 'Llave 2 Puntos Ingreso Baño Servicio (junto a P2)',
        spec: 'Circuito C1 · 1,5 mm² · +1,15 m NPT',
        use: 'Spots techo IP44 + espejo LED.'
      },

      // === PASILLO ===
      {
        id: 'pas_t2', room: 'pasillo', cat: 'toma10', code: 'T2', circ: 'C4',
        x: 13.38, z: 16.55, y: 0.35, face: 'west', dx: -0.24, dz: 0,
        title: 'Toma Cortesía 10A Pasillo',
        spec: 'Circuito C4 · 2,5 mm² · 10A · +0,35 m NPT',
        use: 'Base de aspiradora robot o limpieza a mitad del pasillo de 7,77 m.'
      },
      {
        id: 'pas_sw_n', room: 'pasillo', cat: 'llave', code: 'L2', circ: 'C1',
        x: 12.44, z: 13.55, y: 1.15, face: 'east', dx: 0.24, dz: 0,
        title: 'Llave Combinada Pasillo Norte',
        spec: 'Circuito C1 · 1,5 mm² · Combinada 2 vías + balizas',
        use: 'Control de 4 spots trimless y balizas de zócalo desde extremo Dormitorio/Oficina 1.'
      },
      {
        id: 'pas_sw_s', room: 'pasillo', cat: 'llave', code: 'L2', circ: 'C1',
        x: 13.38, z: 19.35, y: 1.15, face: 'west', dx: -0.24, dz: 0,
        title: 'Llave Combinada Pasillo Sur + Deck Oeste',
        spec: 'Circuito C1 · 1,5 mm² · Combinada 2 vías + salida Deck PV2',
        use: 'Control de pasillo desde acceso Cocina/Comedor (muro sólido Norte de P2 Baño Servicio) y apliques Deck Oeste.'
      },

      // === LAVADERO ===
      {
        id: 'lav_wash', room: 'lavadero', cat: 'toma20', code: '20A', circ: 'C10',
        x: 10.48, z: 20.28, y: 0.55, face: 'north', dx: 0.05, dz: -0.28,
        title: 'Toma 20A Lavarropas Inverter 10 kg (Lavadero)',
        spec: 'Circuito C10 · 2,5 mm² · 20A · Con tecla de corte sobre mesada',
        use: 'Lavarropas carga frontal Inverter bajo mesada Calacatta (x 10,18..10,78).'
      },
      {
        id: 'lav_iron', room: 'lavadero', cat: 'toma20', code: '20A', circ: 'C10',
        x: 9.65, z: 20.28, y: 1.15, face: 'north', dx: -0.05, dz: -0.28,
        title: 'Toma Doble 20A Sobre Mesada (Lavadero)',
        spec: 'Circuito C10 · 2,5 mm² · 10A/20A · +1,15 m NPT',
        use: 'Plancha de ropa, vaporizador y pequeños electrodomésticos en sector doblado.'
      },
      {
        id: 'lav_rad', room: 'lavadero', cat: 'toma20', code: '20A', circ: 'C10',
        x: 8.50, z: 19.16, y: 0.65, face: 'east', dx: 0.28, dz: 0,
        title: 'Alimentación Radiador Secarropa Eléctrico 120W',
        spec: 'Circuito C10 · 2,5 mm² · Caja directa con tecla bipolar',
        use: 'Radiador secarropa slim vertical negro mate en pared Oeste.'
      },
      {
        id: 'lav_sw', room: 'lavadero', cat: 'llave', code: 'L2', circ: 'C2',
        x: 12.25, z: 19.48, y: 1.15, face: 'west', dx: -0.24, dz: 0.14,
        title: 'Llave 2 Puntos Ingreso Lavadero (junto a P2)',
        spec: 'Circuito C2 · 1,5 mm² · +1,15 m NPT',
        use: 'Plafón/spots techo + tira LED bajo alacena y placard Norte.'
      },

      // === COCINA ===
      {
        id: 'coc_fridge', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C6',
        x: 8.50, z: 21.75, y: 0.45, face: 'east', dx: 0.30, dz: 0,
        title: 'Toma Exclusiva 20A — Heladera Inverter Combi 1 Puerta',
        spec: 'Circuito EXCLUSIVO C6 · 2,5 mm² · Térmica C16A independiente (no corta en vacaciones)',
        use: 'Detrás de heladera Combi 70×70×185 cm en mocheta Oeste.'
      },
      {
        id: 'coc_coffee', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C7',
        x: 8.95, z: 20.47, y: 1.15, face: 'south', dx: -0.06, dz: 0.28,
        title: 'Toma Doble 20A Estación Café Espresso + Air Fryer',
        spec: 'Circuito C7 · 4,0 mm² · Térmica C20A · +1,15 m sobre mesada Calacatta',
        use: 'Rincón L continuo para cafetera espresso, molinillo y air fryer.'
      },
      {
        id: 'coc_dw', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C7',
        x: 10.35, z: 20.47, y: 0.45, face: 'south', dx: -0.10, dz: 0.28,
        title: 'Toma 20A Lavavajillas 60 cm (Cocina)',
        spec: 'Circuito C7 · 4,0 mm² · 20A · Accesible desde bajomesada bacha adyacente',
        use: 'Lavavajillas empotrable 60 cm bajo mesada Norte.'
      },
      {
        id: 'coc_aux', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C7',
        x: 10.68, z: 20.47, y: 1.15, face: 'south', dx: 0.04, dz: 0.56,
        title: 'Toma Doble 10A/20A Mesada Auxiliar (Cocina)',
        spec: 'Circuito C7 · 4,0 mm² · +1,15 m sobre salpicadero Calacatta',
        use: 'Procesadora, batidora, licuadora o pava eléctrica.'
      },
      {
        id: 'coc_induc', room: 'cocina', cat: 'toma20', code: '25A', circ: 'C8',
        x: 11.14, z: 20.47, y: 0.55, face: 'south', dx: -0.04, dz: 0.28, size: 0.44,
        title: 'Circuito Exclusivo Anafe Inducción 4 Zonas (7,2 kW)',
        spec: 'Circuito EXCLUSIVO C8 · Cable 6,0 mm² · Térmica C32A · Bornera directa 32A',
        use: 'Alimentación dedicada bajo mesada para anafe vitrocerámico/inducción 4 zonas.'
      },
      {
        id: 'coc_hood', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C7',
        x: 11.14, z: 20.47, y: 2.18, face: 'south', dx: 0.26, dz: 0.62,
        title: 'Toma Oculta Campana Extractora 90 cm (Cocina)',
        spec: 'Circuito C7 · 2,5 mm² · +2,18 m oculto dentro de alacena extractora',
        use: 'Motor campana 600 m³/h y sus 2 focos LED de trabajo.'
      },
      {
        id: 'coc_tower', room: 'cocina', cat: 'toma20', code: '20A', circ: 'C9',
        x: 11.96, z: 20.47, y: 1.15, face: 'south', dx: 0.04, dz: 0.28, size: 0.44,
        title: 'Doble Toma 20A Torre Horno Eléctrico + Microondas',
        spec: 'Circuito EXCLUSIVO C9 · Cable 4,0 mm² · Térmica C20A (2 tomas independientes)',
        use: 'Horno eléctrico chico de apoyo (45–50 L · +0,95 m) + microondas común de apoyo (+1,55 m).'
      },
      {
        id: 'coc_sw', room: 'cocina', cat: 'llave', code: 'L3', circ: 'C2',
        x: 12.40, z: 21.08, y: 1.15, face: 'east', dx: 0.28, dz: 0.08,
        title: 'Llave 3 Puntos Cocina (mocheta paso Este)',
        spec: 'Circuito C2 · 1,5 mm² · +1,15 m NPT',
        use: 'Riel magnético 48V + LED bajo alacena/vitrina vidrio acanalado + LED zócalo flotante.'
      },

      // === COMEDOR ===
      {
        id: 'com_t2_w', room: 'comedor', cat: 'toma10', code: 'T2', circ: 'C5',
        x: 8.92, z: 22.34, y: 0.35, face: 'south', dx: 0.04, dz: 0.26,
        title: 'Toma Doble 10A Cortesía Comedor Oeste (mocheta)',
        spec: 'Circuito C5 · 2,5 mm² · 10A · +0,35 m NPT (libre de ventanal PV1)',
        use: 'Aspiradora, cargadores en cabecera Oeste de mesa o equipo de audio.'
      },
      {
        id: 'com_t2_e', room: 'comedor', cat: 'toma10', code: 'T2', circ: 'C5',
        x: 13.37, z: 25.45, y: 0.35, face: 'west', dx: -0.28, dz: -0.28,
        title: 'Toma Doble 10A Cortesía Comedor Este',
        spec: 'Circuito C5 · 2,5 mm² · 10A · +0,35 m NPT (pilar Sur de PV1 Este)',
        use: 'Toma auxiliar en zona Comedor / transición Quincho.'
      },
      {
        id: 'com_sw', room: 'comedor', cat: 'llave', code: 'L2', circ: 'C2',
        x: 13.37, z: 25.45, y: 1.15, face: 'west', dx: -0.28, dz: 0.18,
        title: 'Llave 2 Puntos Comedor / Apertura Quincho (junto a PV1)',
        spec: 'Circuito C2 · 1,5 mm² · +1,15 m NPT',
        use: 'Colgante lineal LED 1,60 m sobre mesa 8 personas + 4 spots Comedor.'
      },
      {
        id: 'com_ap2', room: 'comedor', cat: 'net', code: 'AP2', circ: 'NET',
        x: 12.90, z: 24.00, y: 2.60, face: 'ceil', dx: 0, dz: 0, size: 0.56,
        box: [0.22, 0.045, 0.22], isAp2: true,
        title: 'Punto de Acceso Wi-Fi 6/7 PoE Secundario (AP2 Mesh)',
        spec: 'Cat6A PoE+ desde Hub Oficina 1 · Montaje cielorraso +2,60 m (cero enchufe 220V)',
        use: 'Cobertura 5 GHz al 100 % para Living, Comedor, Cocina, Quincho y Cochera (roaming automático Mesh).'
      },

      // === ESTAR / LIVING ===
      {
        id: 'est_tv', room: 'estar', cat: 'toma10', code: 'T3', circ: 'C5',
        x: 10.22, z: 28.83, y: 1.18, face: 'north', dx: -0.14, dz: -0.28,
        title: 'Toma Triple 10A Detrás Smart TV 65" OLED (Estar)',
        spec: 'Circuito C5 · 2,5 mm² · +1,18 m tras placa Calacatta + pasacables Ø 50 mm a rack',
        use: 'Smart TV 65" OLED + bias LED trasero 3000K.'
      },
      {
        id: 'est_rj45', room: 'estar', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 10.62, z: 28.83, y: 1.15, face: 'north', dx: 0.02, dz: -0.58,
        title: 'Doble Boca Cat6A Estar (TV 65" OLED + Rack)',
        spec: '2× RJ45 Cat6A F/UTP · Cableado directo desde Hub Oficina 1',
        use: 'Smart TV 4K + consola / Apple TV / deco en rack flotante.'
      },
      {
        id: 'est_rack', room: 'estar', cat: 'toma10', code: 'T3', circ: 'C5',
        x: 11.02, z: 28.83, y: 0.40, face: 'north', dx: 0.14, dz: -0.28,
        title: 'Toma Triple 10A Rack Flotante Estar',
        spec: 'Circuito C5 · 2,5 mm² · +0,40 m oculto dentro del rack flotante',
        use: 'Soundbar, consola, deco y fuente de tira LED inferior del rack.'
      },
      {
        id: 'est_sofa', room: 'estar', cat: 'toma10', code: 'T2+U', circ: 'C5',
        x: 8.50, z: 26.95, y: 0.35, face: 'east', dx: 0.28, dz: -0.06,
        title: 'Toma Doble 10A + USB-C Zona Sofá / Lámpara de Pie',
        spec: 'Circuito C5 · 2,5 mm² · 10A + USB-C · Muro Oeste',
        use: 'Lámpara de pie esquina SO y carga cómoda desde el sofá 3 cuerpos.'
      },
      {
        id: 'est_hall', room: 'estar', cat: 'toma10', code: 'T2', circ: 'C5',
        x: 13.37, z: 26.02, y: 0.45, face: 'west', dx: -0.28, dz: 0.14,
        title: 'Toma 10A Consola Hall Ingreso + Espejo Cápsula LED',
        spec: 'Circuito C5 · 2,5 mm² · Toma +0,45 m + punto espejo LED +1,70 m',
        use: 'Consola recibidor, difusor/cargador y retroiluminación del espejo vertical cápsula.'
      },
      {
        id: 'est_ac', room: 'estar', cat: 'ac', code: 'AC', circ: 'C12',
        x: 10.66, z: 28.81, y: 2.30, face: 'north', dx: 0.10, dz: -0.30, size: 0.44,
        title: 'Circuito Split Inverter 5500–6000 fg (Living-Comedor)',
        spec: 'Circuito dedicado C12 · Cable 4,0 mm² · Térmica C25A · Sobre muro TV Sur',
        use: 'Split Inverter 5500–6000 fg (+2,18..2,50 m) cubriendo todo el Estar y Comedor.'
      },
      {
        id: 'est_sw', room: 'estar', cat: 'llave', code: 'L3', circ: 'C2',
        x: 12.02, z: 28.83, y: 1.15, face: 'north', dx: -0.05, dz: -0.28,
        title: 'Llave 3 Puntos Ingreso Principal (junto a P1)',
        spec: 'Circuito C2 · 1,5 mm² · +1,15 m NPT',
        use: 'Colgante doble aro Estar + garganta LED cielorraso + luces exteriores frente/ingreso.'
      },
      {
        id: 'est_cam', room: 'estar', cat: 'net', code: 'CAM', circ: 'NET',
        x: 12.12, z: 28.98, y: 1.45, face: 'south', dx: -0.06, dz: 0.30,
        title: 'Portero Visor IP / Cámara Ingreso Puerta P1',
        spec: 'Cat6A PoE exterior IP65 · Cableado directo a Switch PoE Oficina 1',
        use: 'Videoportero inteligente con apertura remota y monitoreo de acceso principal.'
      },

      // === QUINCHO ===
      {
        id: 'qui_bar', room: 'quincho', cat: 'toma20', code: 'IP55', circ: 'C11',
        x: 13.95, z: 20.54, y: 1.15, face: 'south', dx: -0.04, dz: 0.28,
        title: 'Toma Doble 20A IP55 Mesada Wet Bar (Quincho)',
        spec: 'Circuito C11 · 2,5 mm² · Tapa estanca IP55 negro mate · +1,15 m NPT',
        use: 'Cafetera, pava eléctrica, licuadora o parlante sobre mesada de granito.'
      },
      {
        id: 'qui_cava', room: 'quincho', cat: 'toma20', code: '20A', circ: 'C11',
        x: 14.84, z: 20.54, y: 0.40, face: 'south', dx: 0.04, dz: 0.28,
        title: 'Toma 20A Cava / Enfriador de Bebidas 60 cm (Quincho)',
        spec: 'Circuito C11 · 2,5 mm² · 20A · Bajo mesada tras cava',
        use: 'Alimentación continua para enfriador de bebidas y vinos empotrable.'
      },
      {
        id: 'qui_isl', room: 'quincho', cat: 'toma20', code: 'IP55', circ: 'C11',
        x: 15.55, z: 22.65, y: 0.72, face: 'island', dx: 0, dz: 0,
        title: 'Toma Embutida IP55 Isla Waterfall Calacatta (Quincho)',
        spec: 'Circuito C11 · Caño rígido Ø 25 mm bajo contrapiso · Lateral/bajo tapa',
        use: 'Plancheta eléctrica, fondue, notebooks o carga de celulares en la isla.'
      },
      {
        id: 'qui_sur', room: 'quincho', cat: 'toma20', code: 'IP55', circ: 'C11',
        x: 14.42, z: 26.06, y: 0.40, face: 'north', dx: 0.02, dz: -0.28,
        title: 'Toma Doble IP55 Muro Sur / Carro Bar (Quincho)',
        spec: 'Circuito C11 · 2,5 mm² · Estanco IP55 negro mate · +0,40 m NPT',
        use: 'Ventilador exterior, calefactor portátil o equipo de música junto al carro bar.'
      },
      {
        id: 'qui_sw', room: 'quincho', cat: 'llave', code: 'L3', circ: 'C3',
        x: 13.58, z: 25.48, y: 1.15, face: 'east', dx: 0.28, dz: 0,
        title: 'Llaves 3 Puntos IP55 Quincho (junto a PV1)',
        spec: 'Circuito C3 · 1,5 mm² · Caja estanca IP55 · +1,15 m NPT',
        use: 'Colgantes isla + luz asador + colgante lineal comedor + apliques/LED muro Sur.'
      },

      // === COCHERA DOBLE ===
      {
        id: 'coc_ev', room: 'cochera', cat: 'toma20', code: 'EV', circ: 'C14',
        x: 18.30, z: 26.28, y: 1.25, face: 'south', dx: -0.10, dz: 0.34, size: 0.54,
        box: [0.34, 0.44, 0.14],
        title: 'Cargador Wallbox EV 7,4 kW · Circuito Dedicado 32A',
        spec: 'Circuito EXCLUSIVO C14 · Cable 6,0 mm² · Térmica C32A + Diferencial Clase A/B dedicado',
        use: 'Carga inteligente Modo 3 (32A monofásico) en bahía Este de Cochera Doble.'
      },
      {
        id: 'coc_ev_net', room: 'cochera', cat: 'net', code: 'RJ45', circ: 'NET',
        x: 18.72, z: 26.28, y: 1.25, face: 'south', dx: 0.22, dz: 0.34,
        title: 'Boca Cat6A Wallbox EV Smart / Cámara IP Cochera',
        spec: 'RJ45 Cat6A exterior · Cableado directo desde Hub Oficina 1',
        use: 'Balanceo dinámico de carga del Wallbox y cámara IP de seguridad en cochera.'
      },
      {
        id: 'coc_bench', room: 'cochera', cat: 'toma20', code: 'IP55', circ: 'C13',
        x: 14.38, z: 26.28, y: 1.05, face: 'south', dx: 0, dz: 0.32,
        title: 'Toma Doble 20A IP55 Banco Taller (Cochera Oeste)',
        spec: 'Circuito C13 · 2,5 mm² · Térmica C20A · Estanco IP55 sobre granito',
        use: 'Hidrolavadora, aspiradora vehicular, compresor y herramientas de taller.'
      },
      {
        id: 'coc_sw_g', room: 'cochera', cat: 'llave', code: 'L2', circ: 'C3',
        x: 13.59, z: 28.60, y: 1.15, face: 'east', dx: 0.28, dz: 0,
        title: 'Llave 2 Puntos IP55 Cochera + Bolardos Rampa',
        spec: 'Circuito C3 · 1,5 mm² · Estanco IP55 + sensor crepuscular/movimiento',
        use: 'Líneas LED cielorraso lapacho + cenefa frontal + apliques + placa dirección LED "283".'
      },

      // === DECK OESTE ===
      {
        id: 'dck_ip55', room: 'deck', cat: 'toma20', code: 'IP55', circ: 'C11',
        x: 12.22, z: 16.85, y: 0.45, face: 'west', dx: -0.28, dz: 0,
        title: 'Toma Doble Exterior IP55 Deck Oeste (junto a PV2)',
        spec: 'Circuito C11 · 2,5 mm² · Caja estanca IP55 negro mate · +0,45 m NPT',
        use: 'Notebook, parlante bluetooth o iluminación decorativa exterior en Deck.'
      },
    ];

    // ---- Cat6A Structured Cabling Routes from Hub Oficina 1 (y = 2.655 m ceiling plenum) ----
    const CAT6_ROUTES = [
      { id: 'c_of1',   name: 'Oficina 1 Escritorio (2× Cat6A)',    pts: [[13.60, 13.20], [13.60, 12.64], [15.08, 12.64]], dropY: 0.45 },
      { id: 'c_dorm',  name: 'Dormitorio TV 55" (Cat6A)',          pts: [[13.60, 13.20], [13.60, 12.44], [15.38, 12.44]], dropY: 1.15 },
      { id: 'c_of2d',  name: 'Oficina Walter Escritorio (2× Cat6A)',pts: [[13.60, 13.20], [13.48, 13.20], [13.48, 15.78], [15.22, 15.78]], dropY: 0.65 },
      { id: 'c_of2t',  name: 'Oficina Walter TV/PS5 (Cat6A)',      pts: [[13.48, 15.78], [13.48, 18.75], [15.72, 18.75]], dropY: 1.15 },
      { id: 'c_ap2',   name: 'AP2 Wi-Fi PoE Comedor/Quincho',      pts: [[13.48, 18.75], [13.48, 24.00], [12.90, 24.00]], dropY: 2.60, isAp2: true },
      { id: 'c_estar', name: 'Estar TV 65" + Rack (2× Cat6A)',     pts: [[13.48, 24.00], [13.48, 28.80], [10.62, 28.80]], dropY: 1.15 },
      { id: 'c_cam',   name: 'Portero / Cámara IP P1 (PoE)',       pts: [[13.48, 28.80], [12.12, 28.80], [12.12, 28.98]], dropY: 1.45 },
      { id: 'c_ev',    name: 'Cochera Wallbox Smart / Cámara',     pts: [[13.48, 24.00], [13.48, 26.28], [18.72, 26.28]], dropY: 1.25 },
    ];

    // ---- Crisp high-DPI 2D architectural CAD symbol textures (cached by key) ----
    const badgeTexCache = new Map();
    function makeBadgeTex(cat, code, isHighlight = false) {
      const key = `${cat}|${code}|${isHighlight ? 1 : 0}`;
      if (badgeTexCache.has(key)) return badgeTexCache.get(key);
      const st = CAT_STYLE[cat] || CAT_STYLE.toma10;
      const S = 256, [c, g] = sheet(S, S);
      g.clearRect(0, 0, S, S);
      const cx = S / 2, cy = S / 2;

      // Soft outer halo for legibility against both light floors and dark wood
      g.save();
      g.shadowColor = 'rgba(10, 18, 26, 0.42)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 3;

      g.fillStyle = st.color;
      g.strokeStyle = '#ffffff';
      g.lineWidth = isHighlight ? 16 : 13;

      const drawShape = () => {
        g.beginPath();
        if (st.shape === 'square') {
          const r = 34, p = 26, w = S - p * 2;
          if (g.roundRect) g.roundRect(p, p, w, w, r); else g.rect(p, p, w, w);
        } else if (st.shape === 'diamond') {
          g.moveTo(cx, 18); g.lineTo(S - 18, cy); g.lineTo(cx, S - 18); g.lineTo(18, cy); g.closePath();
        } else if (st.shape === 'hex') {
          const rad = 108;
          for (let i = 0; i < 6; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 3;
            const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
        } else if (st.shape === 'oct') {
          const rad = 104;
          for (let i = 0; i < 8; i++) {
            const a = Math.PI / 8 + i * Math.PI / 4;
            const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
        } else if (st.shape === 'pill') {
          const r = 56, p = 26, w = S - p * 2;
          if (g.roundRect) g.roundRect(p, p + 12, w, w - 24, r); else g.rect(p, p + 12, w, w - 24);
        } else {
          g.arc(cx, cy, 100, 0, Math.PI * 2);
        }
      };

      drawShape();
      g.fill();
      g.restore();
      drawShape();
      g.stroke();

      // Subtle inner ring for high-power or HUB/AP2 icons
      if (code === 'HUB' || code === 'AP2' || code === 'TP' || code === 'EV') {
        g.strokeStyle = 'rgba(255,255,255,0.45)';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(cx, cy, 80, 0, Math.PI * 2);
        g.stroke();
      }

      // Draw tiny Wi-Fi waves above HUB / AP2 label
      if (code === 'HUB' || code === 'AP2') {
        g.strokeStyle = '#ffffff';
        g.lineCap = 'round';
        g.lineWidth = 7;
        for (const r of [22, 40]) {
          g.beginPath();
          g.arc(cx, cy - 10, r, -Math.PI * 0.78, -Math.PI * 0.22);
          g.stroke();
        }
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '800 58px system-ui, "Segoe UI", Arial, sans-serif';
        g.fillText(code, cx, cy + 34, 175);
      } else {
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const fontSize = code.length >= 4 ? 62 : (code.length === 3 ? 72 : 84);
        g.font = `800 ${fontSize}px system-ui, "Segoe UI", Arial, sans-serif`;
        g.fillText(code, cx, cy + 3, 180);
      }

      const tex = texture(c, false, true);
      tex.needsUpdate = true;
      badgeTexCache.set(key, tex);
      return tex;
    }

    // ---- Build 3D wall outlet plates + vertical CAD leader stems + clickable 2D plan symbols ----
    const pointEntries = []; // { pt, group, badgeMat, stemMat }
    const faceOffset = {
      north: [0, -0.022], south: [0, 0.022],
      east:  [0.022, 0],  west:  [-0.022, 0],
      ceil:  [0, 0],      island:[0, 0]
    };

    const stemGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 8);
    const dotGeo  = new THREE.SphereGeometry(0.028, 10, 8);
    const plateMatDark = new THREE.MeshStandardMaterial({ color: 0x1d232a, roughness: 0.4, metalness: 0.3 });

    ELEC_POINTS.forEach((pt, idx) => {
      const st = CAT_STYLE[pt.cat] || CAT_STYLE.toma10;
      const g = new THREE.Group();
      const [bw, bh, bd] = pt.box || [0.12, 0.08, 0.04];
      const faceName = {
        north: 'muro Sur (mirando al Norte)', south: 'muro Norte (mirando al Sur)',
        east: 'muro Oeste (mirando al Este)', west: 'muro Este (mirando al Oeste)',
        ceil: 'cielorraso', island: 'isla central'
      }[pt.face] || pt.face;
      const nptTxt = `+${pt.y.toFixed(2).replace('.', ',')} m`;

      tagInfo(g, {
        isElec: true,
        elecId: pt.id,
        name: pt.title,
        cat: `Plano Eléctrico · ${st.label} (${pt.circ})`,
        w: bw, h: bh, d: bd,
        y0: Math.max(0, pt.y - bh / 2),
        y1: pt.y + bh / 2,
        notes: [
          `Ambiente: ${ROOM_NAMES[pt.room] || pt.room}`,
          `Circuito y Especificación: ${pt.spec}`,
          `Altura de montaje NPT: ${nptTxt} (${faceName}) · Código plano: [${pt.code}]`,
          `Uso: ${pt.use}`
        ]
      });

      // 1) Physical 3D wall outlet / box / AP at its EXACT real wall mounting height
      const [oxf, ozf] = faceOffset[pt.face] || [0, 0];
      const px = pt.x + oxf, pz = pt.z + ozf;
      const accentMat = new THREE.MeshStandardMaterial({
        color: st.hex, emissive: st.hex, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.2
      });
      let boxGeo;
      if (pt.face === 'ceil') {
        boxGeo = new THREE.CylinderGeometry(bw / 2, bw / 2, bh, 18);
      } else if (pt.face === 'east' || pt.face === 'west') {
        boxGeo = new THREE.BoxGeometry(bd, bh, bw);
      } else {
        boxGeo = new THREE.BoxGeometry(bw, bh, bd);
      }
      const wallBox = new THREE.Mesh(boxGeo, accentMat);
      wallBox.position.set(px, pt.y, pz);
      g.add(wallBox);

      // Slim dark faceplate detail on standard wall outlets/switches
      if (!pt.box && pt.face !== 'ceil') {
        const trimGeo = (pt.face === 'east' || pt.face === 'west')
          ? new THREE.BoxGeometry(0.014, bh * 0.65, bw * 0.72)
          : new THREE.BoxGeometry(bw * 0.72, bh * 0.65, 0.014);
        const trim = new THREE.Mesh(trimGeo, plateMatDark);
        trim.position.set(px + oxf * 0.85, pt.y, pz + ozf * 0.85);
        g.add(trim);
      }

      // 2) Architectural CAD 2D plan badge floating cleanly at y = 2.685 m (clickable mesh, NOT sprite!)
      const badgeY = 2.685 + (idx % 9) * 0.0022;
      const bx = pt.x + (pt.dx || 0);
      const bz = pt.z + (pt.dz || 0);
      const badgeSize = pt.size || 0.40;
      const badgeMat = new THREE.MeshBasicMaterial({
        map: makeBadgeTex(pt.cat, pt.code, pt.size > 0.45),
        transparent: true, alphaTest: 0.12, side: THREE.DoubleSide, toneMapped: false
      });
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(badgeSize, badgeSize), badgeMat);
      badge.rotation.x = -Math.PI / 2;
      badge.position.set(bx, badgeY, bz);
      badge.renderOrder = 14;
      g.add(badge);

      // 3) Crisp leader stem connecting exact 3D wall plate (px, pt.y, pz) up to 2D CAD badge (bx, badgeY - 0.01, bz)
      const p0 = new THREE.Vector3(px, pt.y, pz);
      const p1 = new THREE.Vector3(bx, badgeY - 0.01, bz);
      const seg = p1.clone().sub(p0);
      const len = seg.length();
      const stemMat = new THREE.MeshBasicMaterial({ color: st.hex, transparent: true, opacity: 0.78, toneMapped: false });
      if (len > 0.04) {
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.scale.set(1, len, 1);
        stem.position.copy(p0).addScaledVector(seg, 0.5);
        stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), seg.clone().normalize());
        stem.renderOrder = 10;
        g.add(stem);
      }
      const anchorDot = new THREE.Mesh(dotGeo, stemMat);
      anchorDot.position.copy(p0);
      g.add(anchorDot);

      LAYERS[pt.cat].add(g);
      pointEntries.push({ pt, group: g, badgeMat, stemMat });
    });

    // ---- Build Cat6A Structured Cabling Conduits (elevated crisp 3D pipes at y = 2.655 m) ----
    const cableY = 2.655;
    const cableMatMain = new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.92, toneMapped: false });
    const cableMatAp2  = new THREE.MeshBasicMaterial({ color: 0x0d9488, transparent: true, opacity: 0.92, toneMapped: false });
    const pipeGeoUnit  = new THREE.CylinderGeometry(0.022, 0.022, 1, 8);
    const dropGeoUnit  = new THREE.CylinderGeometry(0.014, 0.014, 1, 8);
    const jointGeo     = new THREE.SphereGeometry(0.032, 10, 8);
    let ap2CableGroup = null;

    function addPipeSegment(parent, a, b, geo, mat) {
      const dir = b.clone().sub(a);
      const len = dir.length();
      if (len < 0.01) return;
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(1, len, 1);
      m.position.copy(a).addScaledVector(dir, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      m.renderOrder = 9;
      parent.add(m);
    }

    for (const r of CAT6_ROUTES) {
      const rg = new THREE.Group();
      const mat = r.isAp2 ? cableMatAp2 : cableMatMain;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1];
        addPipeSegment(rg, new THREE.Vector3(x0, cableY, z0), new THREE.Vector3(x1, cableY, z1), pipeGeoUnit, mat);
        const j = new THREE.Mesh(jointGeo, mat);
        j.position.set(x1, cableY, z1);
        j.renderOrder = 9;
        rg.add(j);
      }
      // Vertical drop into endpoint
      const [ex, ez] = r.pts[r.pts.length - 1];
      if (Number.isFinite(r.dropY) && r.dropY < cableY - 0.06) {
        addPipeSegment(rg, new THREE.Vector3(ex, cableY, ez), new THREE.Vector3(ex, r.dropY, ez), dropGeoUnit, mat);
      }
      noPick(rg);
      LAYERS.cables.add(rg);
      if (r.isAp2) ap2CableGroup = rg;
    }
    // Hub vertical riser from Rack (y 1.85) up to ceiling plenum (y 2.655)
    {
      const riserG = new THREE.Group();
      addPipeSegment(riserG, new THREE.Vector3(13.60, 1.85, 13.20), new THREE.Vector3(13.60, cableY, 13.20), pipeGeoUnit, cableMatMain);
      const hubNode = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), cableMatMain);
      hubNode.position.set(13.60, cableY, 13.20);
      riserG.add(hubNode);
      LAYERS.cables.add(noPick(riserG));
    }

    // ---- Subtle Blueprint Room Watermarks on Floor (y = 0.068 m, non-pickable) ----
    for (const r of ROOM_BOUNDS) {
      const rw = r.x1 - r.x0, rd = r.z1 - r.z0;
      const lbl = (r.key === 'oficina1') ? 'OFICINA 1 (DANIELA)' : r.name.toUpperCase();
      const [c, g] = sheet(512, 128);
      g.fillStyle = 'rgba(255, 255, 255, 0.72)';
      if (g.roundRect) { g.beginPath(); g.roundRect(14, 18, 484, 92, 18); g.fill(); }
      else g.fillRect(14, 18, 484, 92);
      g.strokeStyle = 'rgba(30, 58, 78, 0.35)';
      g.lineWidth = 4;
      g.stroke();
      g.fillStyle = '#142b3b';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 36px system-ui, "Segoe UI", Arial, sans-serif';
      g.fillText(lbl, 256, 65, 456);
      const sw = Math.min(rw * 0.86, 2.55);
      const sh = sw * (128 / 512);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(sw, sh),
        new THREE.MeshBasicMaterial({ map: texture(c, false, true), transparent: true, depthWrite: false, toneMapped: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set((r.x0 + r.x1) / 2, 0.068, (r.z0 + r.z1) / 2);
      m.renderOrder = 4;
      floorMarksGroup.add(noPick(m));
    }

    // ---- Real Wall-Crossing Wi-Fi 5 GHz Signal Coverage Heatmap (y = 0.055 m) ----
    // Extract centerline masonry segments from D.walls + Quincho/Cochera solid wall
    const wifiWalls = [];
    for (const [wx, wz, ww, wd] of D.walls) {
      if (Math.max(ww, wd) < 0.25) continue; // ignore tiny corner stub pillars
      if (ww >= wd) wifiWalls.push([wx, wz + wd / 2, wx + ww, wz + wd / 2]);
      else          wifiWalls.push([wx + ww / 2, wz, wx + ww / 2, wz + wd]);
    }
    // Quincho / Cochera dividing solid wall (z = 26.15)
    wifiWalls.push([13.55, 26.16, 19.55, 26.16]);

    // Footprint mask rectangles (D.roof + Deck Oeste) so heatmap clips neatly to architecture
    const maskRects = D.roof.map(([x, z, w, d]) => [x - 0.08, z - 0.08, x + w + 0.08, z + d + 0.08]);
    maskRects.push([10.18, 13.52, 12.32, 17.75]); // Deck Oeste

    function inFootprint(x, z) {
      for (let i = 0; i < maskRects.length; i++) {
        const r = maskRects[i];
        if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return true;
      }
      return false;
    }

    function segsIntersect(ax, az, bx, bz, cx, cz, dx, dz) {
      const r1x = bx - ax, r1z = bz - az;
      const r2x = dx - cx, r2z = dz - cz;
      const denom = r1x * r2z - r1z * r2x;
      if (Math.abs(denom) < 1e-7) return false;
      const qpx = cx - ax, qpz = cz - az;
      const t = (qpx * r2z - qpz * r2x) / denom;
      if (t <= 0.02 || t >= 0.98) return false;
      const u = (qpx * r1z - qpz * r1x) / denom;
      return u >= 0 && u <= 1;
    }

    const AP1 = { x: 13.85, z: 13.35, tx: -36 }; // Oficina 1 (Daniela) Principal Router Wi-Fi 6/7
    const AP2 = { x: 12.90, z: 24.00, tx: -37 }; // Comedor / Quincho Recommended PoE Mesh AP2

    function rssiFromAp(ap, x, z) {
      const dist = Math.hypot(x - ap.x, z - ap.z);
      const pathLoss = 22.5 * Math.log10(Math.max(0.65, dist));
      let wallsCrossed = 0;
      for (let i = 0; i < wifiWalls.length; i++) {
        const w = wifiWalls[i];
        if (segsIntersect(ap.x, ap.z, x, z, w[0], w[1], w[2], w[3])) wallsCrossed++;
      }
      return ap.tx - pathLoss - wallsCrossed * 6.0;
    }

    function rssiAt(x, z, useAp2) {
      const s1 = rssiFromAp(AP1, x, z);
      return useAp2 ? Math.max(s1, rssiFromAp(AP2, x, z)) : s1;
    }

    function rssiToRgba(dbm) {
      // Smooth RF color ramp: Emerald (-42) -> Lime (-58) -> Amber (-67) -> Orange (-75) -> Crimson (-84)
      const stops = [
        [-42,  16, 185, 129, 148],
        [-58, 132, 204,  22, 138],
        [-67, 245, 158,  11, 142],
        [-75, 249, 115,  22, 150],
        [-84, 239,  68,  68, 156],
      ];
      if (dbm >= stops[0][0]) return stops[0].slice(1);
      const last = stops[stops.length - 1];
      if (dbm <= last[0]) return last.slice(1);
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i], b = stops[i + 1];
        if (dbm <= a[0] && dbm >= b[0]) {
          const t = (a[0] - dbm) / (a[0] - b[0]);
          return [
            Math.round(a[1] + (b[1] - a[1]) * t),
            Math.round(a[2] + (b[2] - a[2]) * t),
            Math.round(a[3] + (b[3] - a[3]) * t),
            Math.round(a[4] + (b[4] - a[4]) * t),
          ];
        }
      }
      return last.slice(1);
    }

    const hmX0 = 8.15, hmX1 = 19.75, hmZ0 = 5.45, hmZ1 = 32.15;
    const hmW = 148, hmH = 340;
    const [hmCanvas, hmCtx] = sheet(hmW, hmH);
    const hmTex = new THREE.CanvasTexture(hmCanvas);
    hmTex.colorSpace = THREE.SRGBColorSpace;
    hmTex.minFilter = THREE.LinearFilter;
    hmTex.magFilter = THREE.LinearFilter;

    const hmMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(hmX1 - hmX0, hmZ1 - hmZ0),
      new THREE.MeshBasicMaterial({ map: hmTex, transparent: true, depthWrite: false, toneMapped: false })
    );
    hmMesh.rotation.x = -Math.PI / 2;
    hmMesh.position.set((hmX0 + hmX1) / 2, 0.055, (hmZ0 + hmZ1) / 2);
    hmMesh.renderOrder = 2;
    LAYERS.wifi.add(noPick(hmMesh));

    // Concentric emission rings around AP1 and AP2 (flat at y = 0.064 m)
    function makeApRings(cx, cz, hexCol) {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: hexCol, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
      for (const [r0, r1] of [[0.45, 0.52], [1.15, 1.21], [2.05, 2.10]]) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 36), mat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(cx, 0.064, cz);
        ring.renderOrder = 3;
        g.add(ring);
      }
      return noPick(g);
    }
    const ap1Rings = makeApRings(AP1.x, AP1.z, 0x9333ea);
    const ap2Rings = makeApRings(AP2.x, AP2.z, 0x0d9488);
    LAYERS.wifi.add(ap1Rings, ap2Rings);

    function updateWifiHeatmap() {
      const useAp2 = $('elecAp2').checked;
      const img = hmCtx.createImageData(hmW, hmH);
      const data = img.data;
      for (let py = 0; py < hmH; py++) {
        const z = hmZ0 + (py + 0.5) / hmH * (hmZ1 - hmZ0);
        for (let px = 0; px < hmW; px++) {
          const x = hmX0 + (px + 0.5) / hmW * (hmX1 - hmX0);
          const off = (py * hmW + px) * 4;
          if (!inFootprint(x, z)) { data[off + 3] = 0; continue; }
          const [r, g, b, a] = rssiToRgba(rssiAt(x, z, useAp2));
          data[off] = r; data[off + 1] = g; data[off + 2] = b; data[off + 3] = a;
        }
      }
      hmCtx.putImageData(img, 0, 0);
      hmTex.needsUpdate = true;

      // Toggle AP2 rings, cable, and badge visibility
      ap2Rings.visible = useAp2;
      if (ap2CableGroup) ap2CableGroup.visible = useAp2;
      for (const e of pointEntries) {
        if (e.pt.isAp2) {
          e.badgeMat.opacity = useAp2 ? 1.0 : 0.30;
          e.stemMat.opacity  = useAp2 ? 0.78 : 0.22;
        }
      }

      // Compute real live average dBm in 3 key zones to show inside #elecHud
      const avgZone = pts => Math.round(pts.reduce((s, [x, z]) => s + rssiAt(x, z, useAp2), 0) / pts.length);
      const dbPriv = avgZone([[15.0, 13.8], [15.0, 17.2], [15.0, 10.4]]);
      const dbSoc  = avgZone([[10.5, 21.4], [10.8, 24.2], [10.5, 27.6]]);
      const dbExt  = avgZone([[15.5, 23.2], [16.5, 28.5]]);
      const grade = v => v >= -58 ? 'Óptimo' : (v >= -67 ? 'Bueno' : (v >= -74 ? 'Regular' : 'Débil'));

      $('elecWifiStats').innerHTML =
        `<div><strong>Privada (Of.1/2 · Dorm.):</strong> ${dbPriv} dBm (${grade(dbPriv)})</div>` +
        `<div><strong>Social (Coc. · Com. · Estar):</strong> ${dbSoc} dBm (${grade(dbSoc)})</div>` +
        `<div><strong>Quincho &amp; Cochera:</strong> ${dbExt} dBm (${grade(dbExt)})</div>`;
      render();
    }

    // ---- HUD Counts, Circuit Table & Room Filter ----
    function refreshCountsAndVisibility() {
      const roomFilter = $('elecRoomFilter').value;
      const counts = { tablero: 0, toma10: 0, toma20: 0, ac: 0, llave: 0, net: 0 };
      const circCounts = {};
      let visibleTotal = 0;

      for (const e of pointEntries) {
        const match = !roomFilter || e.pt.room === roomFilter;
        e.group.visible = match;
        if (match) {
          counts[e.pt.cat] = (counts[e.pt.cat] || 0) + 1;
          circCounts[e.pt.circ] = (circCounts[e.pt.circ] || 0) + 1;
          visibleTotal++;
        }
      }
      for (const k of Object.keys(counts)) {
        const el = $(`ec_${k}`);
        if (el) el.textContent = counts[k];
      }
      const cEl = $('ec_cables');
      if (cEl) cEl.textContent = `${CAT6_ROUTES.length} tr.`;
      $('elecTotalBadge').textContent = `${visibleTotal} bocas`;

      const tbody = $('elecCircBody');
      tbody.innerHTML = '';
      for (const c of CIRCUITS) {
        const n = circCounts[c.id] || 0;
        if (roomFilter && n === 0) continue;
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><strong>${c.id}</strong> ${c.name}</td><td>${c.spec}</td><td>${n || '—'}</td>`;
        tbody.appendChild(tr);
      }
      render();
    }

    // ---- Camera Views: Crisp Top-Down Plan View (North UP) & Angled 3D Height View ----
    function centerPlanView(roomKey = '') {
      if (roomKey) {
        const r = ROOM_BOUNDS.find(b => b.key === roomKey);
        if (r) {
          const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
          const spanR = Math.max(r.x1 - r.x0, r.z1 - r.z0);
          const dist = Math.max(7.2, spanR * 2.1);
          flyTo(
            new THREE.Vector3(cx + ox, dist, cz + 0.25 + oz),
            new THREE.Vector3(cx + ox, 0.2, cz + oz),
            'orbit', 380
          );
          return;
        }
      }
      // Full house cenital CAD blueprint view (North UP, centered cleanly between #panel & #elecHud)
      flyTo(
        new THREE.Vector3(14.0 + ox, 38.0, 19.3 + oz),
        new THREE.Vector3(14.0 + ox, 0, 18.8 + oz),
        'orbit', 420
      );
    }

    function view3dHeights() {
      const roomKey = $('elecRoomFilter').value;
      if (roomKey) {
        const r = ROOM_BOUNDS.find(b => b.key === roomKey);
        if (r) {
          const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
          flyTo(
            new THREE.Vector3(cx - 4.2 + ox, 6.2, cz + 5.6 + oz),
            new THREE.Vector3(cx + ox, 1.1, cz + oz),
            'orbit', 420
          );
          return;
        }
      }
      flyTo(
        new THREE.Vector3(4.5 + ox, 18.5, 34.0 + oz),
        new THREE.Vector3(13.8 + ox, 1.0, 18.5 + oz),
        'orbit', 420
      );
    }

    // ---- Activation / Deactivation Lifecycle (clean state save & restore) ----
    let active = false;
    let savedViewState = null;

    function setActive(on) {
      on = !!on;
      if (active === on) return;
      active = on;
      elecGroup.visible = active;
      hud.hidden = !active;
      btnToggle.classList.toggle('on', active);
      btnToggle.textContent = active ? '⚡ Plano Eléctrico / Red (ACTIVO)' : '⚡ Plano Eléctrico / Red / Wi-Fi';

      if (active) {
        if (typeof hvacSim !== 'undefined' && hvacSim && hvacSim.isActive()) hvacSim.setActive(false);
        savedViewState = {
          roof: $('roof').checked,
          tags: $('tags').checked,
          roomTags: $('roomTags').checked,
        };
        $('roof').checked = false;
        $('tags').checked = false;
        $('roomTags').checked = false;
        apply();
        updateWifiHeatmap();
        refreshCountsAndVisibility();
        centerPlanView($('elecRoomFilter').value);
      } else {
        if (selTarget && selTarget.userData && selTarget.userData.info && selTarget.userData.info.isElec) {
          clearSelection();
        }
        if (savedViewState) {
          $('roof').checked = savedViewState.roof;
          $('tags').checked = savedViewState.tags;
          $('roomTags').checked = savedViewState.roomTags;
          savedViewState = null;
        }
        apply();
      }
    }

    // ---- Wire UI Events ----
    btnToggle.addEventListener('click', () => setActive(!active));
    $('elecClose').addEventListener('click', () => setActive(false));
    $('elecCenter').addEventListener('click', () => {
      if ($('roof').checked) { $('roof').checked = false; apply(); }
      centerPlanView($('elecRoomFilter').value);
    });
    $('elec3d').addEventListener('click', () => {
      if ($('roof').checked) { $('roof').checked = false; apply(); }
      view3dHeights();
    });
    $('elecRoomFilter').addEventListener('change', e => {
      refreshCountsAndVisibility();
      centerPlanView(e.target.value);
      e.target.blur();
    });
    $('elecAp2').addEventListener('change', updateWifiHeatmap);
    for (const cb of hud.querySelectorAll('input[data-elayer]')) {
      cb.addEventListener('change', () => {
        const k = cb.dataset.elayer;
        if (LAYERS[k]) LAYERS[k].visible = cb.checked;
        render();
      });
    }
    // Reset button cleanly exits electrical plan mode
    const resetBtn = $('reset');
    if (resetBtn) resetBtn.addEventListener('click', () => { if (active) setActive(false); });

    // Initial counts population
    refreshCountsAndVisibility();

    return { setActive, isActive: () => active, centerPlanView, updateWifiHeatmap, points: ELEC_POINTS };
  })();

