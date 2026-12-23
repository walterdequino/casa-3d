  // ---- Live Dynamic AC Airflow & Thermal Heatmap Simulation ----
// ============================================================================
  // LIVE HVAC AIRFLOW & 2D THERMAL DIFFUSION SIMULATION (4 Split Inverter Units)
  // Self-contained module inside the app IIFE (runs after apply() / render())
  // ============================================================================
  // Heating and hot-water equipment as QUOTED by the installer (nothing bought yet: "presupuestado, a confirmar").
  // A hoisted function: 21-lavadero.js runs before this file and reads the same figures. Sources (read 2026-12-05):
  //  - Boiler: Flowing "Manual de instalación ADVANCE SC / DS", flowing.com.ar/descargas/manuales/MANUAL-ADVANCE-SC-DS.pdf
  //    (§2.1 models: 20 kW / 17.200 kcal/h, no power regulator; §2.3 efficiency > 98 %; §2.6 A 410 × B 320 × C 790 mm;
  //    §4.2 3×380 V 30,40 A per phase, 6 mm² minimum, orientative) and its brochure FOLLETO-CALDERA-ELECTRICA-ADVANCE.pdf
  //    (SC = heating only, DS = heating + hot water, BT = with a storage tank; Grundfos UPS 15-60 pump, closed expansion
  //    tank and 3 bar safety valve built in). The quote says "s/cal.": read as the SC (heating only) model, TO CONFIRM.
  //  - Water heater: Ariston VELIS PRO 80, ariston.com/es-es/productos/termos-y-calentadores/electrico/velis-pro-es
  //    (1.500/1.500 W, 230 V, IP X4, 1st shower 46 min, 2 h 16 min for ΔT 45 °C, 80 °C, 8 bar, 28,3 kg, a = 1087 mm),
  //    its data sheet ficha-técnica-velis-pro (511 × 275 mm front × depth, ½" connections, two shielded elements) and its
  //    installation manual, Tabla 1 (range 80: 65 L of useful volume, V40 = 110 L). Check: 65 L × 45 K × 1,163 Wh/L·K
  //    / 1.500 W = 2 h 16 min, the sheet's own figure, so 1.500 W is the heating power (not 3.000 W).
  function heatEquip() {
    return {
      boiler: { name: 'Flowing Advance 20 kW', kw: 20, kcal: 17200, volts: 380, w: 0.41, d: 0.32, h: 0.79, cableMin: 6 },
      dhw: { name: 'Ariston VELIS PRO 80', nominalL: 80, usefulL: 65, v40L: 110, watts: 1500, volts: 230, w: 0.511, d: 0.275, h: 1.087,
        kg: 28.3, maxC: 80, bar: 8, firstMin: 46, fullMin: 136 },
      zones: 8, thermostats: 5,                    // zone controller (8 zones, "híbrida") and programmable room thermostats
    };
  }
  const boilerAmps = b => b.kw * 1000 / (Math.sqrt(3) * b.volts);          // A per phase, three-phase resistive
  const dhwHeatMin = (d, dT = 45) => d.usefulL * dT * 1.163 / d.watts * 60;  // minutes to heat the useful volume by dT
  const hm = min => `${Math.floor(Math.round(min) / 60)} h ${String(Math.round(min) % 60).padStart(2, '0')} min`;

  const hvacSim = (() => {
    const btnToggle = $('btnHvacSim');
    const hud = $('hvacHud');

    // ---- 1. Exact 4 Split Inverter Wall Units & Interior Room Metadata ----
    const INT_ROOMS = ROOM_BOUNDS.filter(r => r.sec === 'Interior');
    const SHORT_NAME = {
      vestidor:   'Vestidor',
      bano_ppal:  'Baño Ppal.',
      dormitorio: 'Dormitorio',
      oficina1:   'Of. Daniela',
      oficina2:   'Of. Walter',
      bano_serv:  'Baño Serv.',
      pasillo:    'Pasillo',
      lavadero:   'Lavadero',
      cocina:     'Cocina',
      comedor:    'Comedor',
      estar:      'Estar',
      quincho:    'Quincho',
    };
    const ROOM_MAP = Object.fromEntries(INT_ROOMS.map(r => [r.key, r]));

    // Each unit's wall and throw are in its own entry: three on West walls blowing East (+X), the Estar one on the South wall
    const FAN_SPECS = {
      low:   { label: 'Bajo',  flow: 0.72, speed: 0.72 },
      med:   { label: 'Med',   flow: 1.00, speed: 1.00 },
      high:  { label: 'Alto',  flow: 1.24, speed: 1.28 },
      turbo: { label: 'Turbo', flow: 1.48, speed: 1.58 },
    };
    const VANE_ORDER = ['auto', 'high', 'direct'];
    const VANE_LABELS = { auto: '↕ Auto', high: '→ Alto', direct: '↘ Directo' };

    const AC_UNITS = [
      {
        id: 'estar', label: 'Living / Estar', roomKey: 'estar', fg: 6000, cmh: 1100,
        x: 10.58, z: 28.812, y0: 2.18, w: 1.08, h: 0.32, d: 0.23,
        dx: 10.58, dy: 2.22, dz: 28.56, dir: [0, -1], reach: 8.5, maxThrow: 8.0,
        xMin: 8.56, xMax: 13.30, zMin: 20.50, zMax: 28.74, curlsNorth: false, on: true,
        targetTemp: 23.0, fan: 'med', vane: 'auto',
      },
      {
        id: 'dormitorio', label: 'Dormitorio Ppal.', roomKey: 'dormitorio', fg: 3500, cmh: 650,
        x: 12.418, z: 11.06, y0: 2.18, w: 0.92, h: 0.30, d: 0.21,
        dx: 12.62, dy: 2.22, dz: 11.06, reach: 4.8, maxX: 16.92,
        zMin: 8.60, zMax: 12.32, curlsNorth: false, on: true,
        targetTemp: 23.0, fan: 'med', vane: 'auto',
      },
      {
        id: 'oficina2', label: 'Oficina Walter', roomKey: 'oficina2', fg: 3500, cmh: 650,
        x: 13.562, z: 18.30, y0: 2.20, w: 0.88, h: 0.29, d: 0.21,
        dx: 13.76, dy: 2.24, dz: 18.30, reach: 3.5, maxX: 16.48,
        zMin: 15.84, zMax: 18.68, curlsNorth: false, on: true,
        targetTemp: 23.0, fan: 'med', vane: 'auto',
      },
      {
        id: 'oficina1', label: 'Oficina Daniela', roomKey: 'oficina1', fg: 3500, cmh: 650,
        x: 13.559, z: 15.14, y0: 2.20, w: 0.88, h: 0.29, d: 0.21,
        dx: 13.76, dy: 2.24, dz: 15.14, reach: 3.5, maxX: 16.48,
        zMin: 12.69, zMax: 15.48, curlsNorth: false, on: true,
        targetTemp: 23.0, fan: 'med', vane: 'auto',
      },
    ];
    // Throw bounds: legacy East-blowing units only give maxX; units with `dir` give an explicit box and throw length.
    const unitXMin = u => u.xMin ?? u.dx - 0.04;
    const unitXMax = u => u.xMax ?? u.maxX;
    const unitThrowMax = u => u.maxThrow ?? (u.maxX - u.dx);

    // ---- 1b. Where each split hangs ----
    // The project's place (the entries above) or the wall the owner dragged it to, kept as layout 'ac' (01b-layout.js):
    // { <unit id>: { x, z, face, fg } }: the place only of the moved ones, fg only of those with another size. Everything that depends on the place is in the unit's own fields
    // (PLACE), so the solver, the jets and the panel ask for nothing else. u.spot: the wall spot of a moved unit, or null.
    const OPEN_PLAN = ['estar', 'comedor', 'cocina'];          // one space for a split: its jet crosses the three
    const servedBy = u => (OPEN_PLAN.includes(u.roomKey) ? OPEN_PLAN : [u.roomKey]);
    const NORMAL = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
    const faceOf = u => { const [nx, nz] = u.dir || [1, 0]; return nx ? (nx > 0 ? 'east' : 'west') : (nz > 0 ? 'south' : 'north'); };
    const PLACE = ['label', 'roomKey', 'x', 'z', 'dx', 'dz', 'dir', 'reach', 'maxThrow', 'xMin', 'xMax', 'zMin', 'zMax'];
    const HOME = AC_UNITS.map(u => ({ ...u }));
    // Capacity: the project's, or the size picked on the unit's card. Airflow and throw follow it on the line through the
    // project's two sizes (3500 fg: 650 m³/h and 4,8 m; 6000 fg: 1100 m³/h and 8,5 m): ESTIMATE, not a maker's data.
    // ponytail: the drawn body keeps the project's measurements whatever the size; scale it once a real model is chosen.
    const FG_SIZES = [2250, 3000, 3500, 4500, 5500, 6000, 7500, 9000];
    const reachOf = fg => Math.max(4, 4.8 + (fg - 3500) * 0.00148);
    const homeFg = u => HOME[AC_UNITS.indexOf(u)].fg, resized = u => u.fg !== homeFg(u);
    function setSize(u, i, fg) {
      u.fg = fg;
      u.cmh = 650 + (fg - 3500) * 0.18;
      u.reach = u.spot || fg !== HOME[i].fg ? reachOf(fg) : HOME[i].reach;
    }
    const goHome = (u, i) => { for (const k of PLACE) u[k] = HOME[i][k]; u.spot = null; setSize(u, i, u.fg); };
    AC_UNITS.forEach(goHome);
    const airBox = u => {                          // the space its air moves in: the room, or the whole open plan
      const r = servedBy(u).map(k => ROOM_MAP[k]);
      return { x0: Math.min(...r.map(q => q.x0)), x1: Math.max(...r.map(q => q.x1)), z0: Math.min(...r.map(q => q.z0)), z1: Math.max(...r.map(q => q.z1)) };
    };
    function hang(u, spot) {                       // spot: { x, z, face, room } from placeTool, on the wall itself
      const [nx, nz] = NORMAL[spot.face], off = cladding(u, spot), out = u.d - 0.01;
      Object.assign(u, { spot, roomKey: spot.room, x: spot.x + nx * off, z: spot.z + nz * off, dir: [nx, nz] });
      const q = airBox(u);
      u.dx = u.x + nx * out; u.dz = u.z + nz * out;
      u.xMin = q.x0 + 0.12; u.xMax = q.x1 - 0.12; u.zMin = q.z0 + 0.12; u.zMax = q.z1 - 0.12;
      u.maxThrow = nx ? (nx > 0 ? u.xMax - u.dx : u.dx - u.xMin) : (nz > 0 ? u.zMax - u.dz : u.dz - u.zMin);
      u.reach = reachOf(u.fg);
    }

    // ---- 2. Simulation State ----
    const state = {
      active: false,
      mode: 'cool',         // 'cool' (Verano) | 'heat' (Invierno)
      setpoint: 23.0,
      preset: 'all',
      showMap: true,
      showFlow: true,
      showBadges: true,
      prevRoof: null,
      roomTemps: Object.fromEntries(INT_ROOMS.map(r => [r.key, 23.0])),
      extTemp: 36.0,
      estKw: 0,
      dayKwh: [0, 0, 0],     // design-day energy, kWh: low / central / high (see SENS)
      activeFg: 16500,
      // Winter heat source: radiant floor fed by the electric boiler (the splits only as an optional backup)
      rad: { on: true, ins: true, quincho: true, closed: false, backup: false },
      floorOn: true,        // the floor thermostats (preset "Off" stops them)
      floor: null,          // last solve: boiler, floor and quincho numbers (heat mode with the radiant floor)
    };

    // ---- 3. 2D Thermal Diffusion Grid (Interior Footprint) ----
    const GX0 = 8.30, GX1 = 17.85;
    const GZ0 = 5.55, GZ1 = 29.00;
    const NX = 76, NZ = 188;
    const N = NX * NZ;
    const DX = (GX1 - GX0) / NX;
    const DZ = (GZ1 - GZ0) / NZ;

    const cellRoom  = new Int8Array(N).fill(-1);   // 0..10 interior room idx, -1 outside
    const cellType  = new Uint8Array(N);           // 0=ext, 1=air, 2=openSpan, 3=door, 4=intWall
    const isPerim   = new Uint8Array(N);           // 1 if touches exterior cell
    const T         = new Float32Array(N);         // temperature field (°C)
    const devT      = new Float32Array(N);         // local deviation from the room's mixed air (°C)
    const tmpT      = new Float32Array(N);         // smoothing buffer
    const jetPull   = new Float32Array(N);         // jet plume strength (heatmap shimmer)
    const glassU    = new Float32Array(N);         // conductive glass exposure to T_ext
    const isQ       = new Uint8Array(N);           // quincho floor (outside the interior grid; painted in heat mode)
    const DOORS = [];                              // { idx, type, cells, ext, open } built while carving the grid
    const SPANS = [];                              // always-open interior spans: { cells, w, h }

    // Helper: world (x, z) -> grid index
    const cellX = i => GX0 + (i + 0.5) * DX;
    const cellZ = j => GZ0 + (j + 0.5) * DZ;
    const idxAt = (x, z) => {
      const ix = Math.floor((x - GX0) / DX);
      const iz = Math.floor((z - GZ0) / DZ);
      if (ix < 0 || ix >= NX || iz < 0 || iz >= NZ) return -1;
      return iz * NX + ix;
    };

    // Classify cells once from ROOM_BOUNDS, D.walls & D.openings
    const glazedOpenings = [];
    {
      // 3a) Tag interior rooms
      for (let j = 0; j < NZ; j++) {
        const wz = cellZ(j);
        for (let i = 0; i < NX; i++) {
          const wx = cellX(i);
          const k = j * NX + i;
          for (let r = 0; r < INT_ROOMS.length; r++) {
            const rm = INT_ROOMS[r];
            if (wx >= rm.x0 && wx <= rm.x1 && wz >= rm.z0 && wz <= rm.z1) {
              cellRoom[k] = r;
              cellType[k] = 1;
              break;
            }
          }
        }
      }

      for (let k = 0; k < N; k++) {
        const wx = cellX(k % NX), wz = cellZ((k / NX) | 0);
        if (cellType[k] === 0 && wx > 13.56 && wx < 17.70 && wz > 20.51 && wz < 26.08) isQ[k] = 1;
      }

      // 3b) Rasterize interior partition walls (low thermal conductivity barriers)
      for (const [wx0, wz0, ww, wd] of D.walls) {
        if (wz0 > 25.9 && ww < 0.45 && wd < 0.45) continue;  // skip carport columns
        const i0 = Math.max(0, Math.floor((wx0 - GX0) / DX));
        const i1 = Math.min(NX - 1, Math.floor((wx0 + ww - GX0) / DX));
        const j0 = Math.max(0, Math.floor((wz0 - GZ0) / DZ));
        const j1 = Math.min(NZ - 1, Math.floor((wz0 + wd - GZ0) / DZ));
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const k = j * NX + i;
            if (cellType[k] === 1) cellType[k] = 4;          // e.g. mocheta Cocina/Comedor
            else if (cellType[k] === 0) {
              // Mark as interior partition bridge ONLY if it separates two DIFFERENT interior rooms
              let firstRoom = -1, sepRooms = false;
              for (const [di, dj] of [[2,0],[-2,0],[0,2],[0,-2],[1,0],[-1,0],[0,1],[0,-1]]) {
                const ni = i + di, nj = j + dj;
                if (ni < 0 || ni >= NX || nj < 0 || nj >= NZ) continue;
                const r = cellRoom[nj * NX + ni];
                if (r >= 0) {
                  if (firstRoom < 0) firstRoom = r;
                  else if (r !== firstRoom) { sepRooms = true; break; }
                }
              }
              if (sepRooms) cellType[k] = 4;
            }
          }
        }
      }

      // 3c) Carve interior doors (P2, P3) & open span Cocina<->Pasillo (type === '') + collect glazed openings
      for (const o of D.openings) {
        const [ox, oz, ow, od, sill, head, glazed, type] = o;
        if (glazed) {
          // Determine outward normal & shading factor
          let fnx = 0, fnz = 0, shade = 1.0;
          if (ow < od) {
            if (ox < 9.0 || type === 'V5' || type === 'PV2') {
              fnx = -1;
              if (type === 'PV2') shade = 0.45;              // shaded by Deck pergola
            } else {
              fnx = 1;
              if (type === 'PV1') shade = 0.32;              // shaded by Quincho roof
              if (type === 'V3')  shade = 0.25;              // shaded by Cochera roof
            }
          } else {
            fnz = oz < 20.0 ? -1 : 1;
            if (type === 'V2') shade = 0.55;
          }
          glazedOpenings.push({
            x: ox, z: oz, w: ow, d: od, sill, head, type, fnx, fnz, shade,
            area: Math.max(ow, od) * (head - sill),
          });
          continue;
        }
        // Interior doors (P2, P3) or interior open span (Cocina <-> Pasillo at z ~ 20.4)
        const isIntDoor = type === 'P2' || type === 'P3';
        const isIntSpan = type === '' && ox >= 12.2 && ox <= 13.6 && oz >= 20.1 && oz <= 20.7;
        if (type && !isIntDoor) {
          // Exterior door: when open, the interior cells just inside it exchange air with outdoors
          const cells = [];
          const alongX = ow > od, pad = 0.45;
          const i0 = Math.max(1, Math.floor((ox - (alongX ? 0 : pad) - GX0) / DX));
          const i1 = Math.min(NX - 2, Math.floor((ox + ow + (alongX ? 0 : pad) - GX0) / DX));
          const j0 = Math.max(1, Math.floor((oz - (alongX ? pad : 0) - GZ0) / DZ));
          const j1 = Math.min(NZ - 2, Math.floor((oz + od + (alongX ? pad : 0) - GZ0) / DZ));
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (cellType[j * NX + i] === 1) cells.push(j * NX + i);
          if (cells.length) DOORS.push({ idx: D.openings.indexOf(o), type, cells, ext: true, open: false });
          continue;
        }
        if (!isIntDoor && !isIntSpan) continue;
        // Pad perpendicular to leaf so doorway cleanly connects rooms on both sides of the wall
        const padX = ow < od ? 0.14 : -0.02;
        const padZ = od < ow ? 0.14 : -0.02;
        const i0 = Math.max(0, Math.floor((ox - padX - GX0) / DX));
        const i1 = Math.min(NX - 1, Math.floor((ox + ow + padX - GX0) / DX));
        const j0 = Math.max(0, Math.floor((oz - padZ - GZ0) / DZ));
        const j1 = Math.min(NZ - 1, Math.floor((oz + od + padZ - GZ0) / DZ));
        const cells = [];
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            cellType[j * NX + i] = isIntSpan ? 2 : 3;
            cells.push(j * NX + i);
          }
        }
        if (isIntDoor) DOORS.push({ idx: D.openings.indexOf(o), type, cells, ext: false, open: true });
        else SPANS.push({ cells, w: Math.max(ow, od), h: head - sill });
      }

      // 3d) Mark exterior perimeter cells & map glass conduction
      for (let j = 1; j < NZ - 1; j++) {
        for (let i = 1; i < NX - 1; i++) {
          const k = j * NX + i;
          if (cellType[k] === 0) continue;
          if (cellType[k - 1] === 0 || cellType[k + 1] === 0 || cellType[k - NX] === 0 || cellType[k + NX] === 0) {
            isPerim[k] = 1;
          }
        }
      }
      for (const gl of glazedOpenings) {
        // Project 2 cells inward from the glazed opening
        const pad = 0.26;
        const i0 = Math.max(1, Math.floor((gl.x - pad - GX0) / DX));
        const i1 = Math.min(NX - 2, Math.floor((gl.x + gl.w + pad - GX0) / DX));
        const j0 = Math.max(1, Math.floor((gl.z - pad - GZ0) / DZ));
        const j1 = Math.min(NZ - 2, Math.floor((gl.z + gl.d + pad - GZ0) / DZ));
        const hFrac = Math.min(1, (gl.head - gl.sill) / 2.3);
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const k = j * NX + i;
            if (cellType[k] === 1) glassU[k] = Math.max(glassU[k], 0.055 * hFrac);
          }
        }
      }
    }

    // ---- 4. Architectural Thermal Colormap (18°C .. 31°C) ----
    const COLOR_STOPS = [
      [18.0,  30, 108, 255],   // #1e6cff deep cold blue
      [21.0,   0, 194, 255],   // #00c2ff crisp cyan
      [23.0,  34, 211, 138],   // #22d38a comfort teal-green
      [25.5, 250, 204,  21],   // #facc15 warm yellow
      [28.0, 251, 146,  60],   // #fb923c hot orange
      [31.0, 239,  68,  68],   // #ef4444 hot red
    ];
    function tempToRGB(temp, out) {
      if (temp <= COLOR_STOPS[0][0]) {
        out[0] = COLOR_STOPS[0][1]; out[1] = COLOR_STOPS[0][2]; out[2] = COLOR_STOPS[0][3];
        return out;
      }
      const last = COLOR_STOPS[COLOR_STOPS.length - 1];
      if (temp >= last[0]) {
        out[0] = last[1]; out[1] = last[2]; out[2] = last[3];
        return out;
      }
      for (let s = 0; s < COLOR_STOPS.length - 1; s++) {
        const a = COLOR_STOPS[s], b = COLOR_STOPS[s + 1];
        if (temp >= a[0] && temp <= b[0]) {
          const f = (temp - a[0]) / (b[0] - a[0]);
          out[0] = (a[1] + (b[1] - a[1]) * f) | 0;
          out[1] = (a[2] + (b[2] - a[2]) * f) | 0;
          out[2] = (a[3] + (b[3] - a[3]) * f) | 0;
          return out;
        }
      }
      out[0] = 34; out[1] = 211; out[2] = 138;
      return out;
    }
    const rgbCss = temp => {
      const c = tempToRGB(temp, [0, 0, 0]);
      // Slightly darken bright yellow/cyan for crisp white text contrast in badges
      const r = Math.round(c[0] * 0.80), g = Math.round(c[1] * 0.78), b = Math.round(c[2] * 0.82);
      return `rgb(${r},${g},${b})`;
    };

    // ---- 5. Thermal Solver: per-room heat balance in watts (multizone nodal model) + floor-level detail ----
    function computeOutdoorTemp() {
      // Realistic diurnal curve for Villa Carlos Paz anchored at ~36°C (Verano 15:30) / ~5°C (Invierno)
      const diurnal = Math.sin((sunHour - 9.5) * Math.PI / 12); // peaks at 15:30 (+1), min at 03:30 (-1)
      if (state.mode === 'cool') {
        return Math.max(23.0, Math.min(37.5, 30.0 + 6.0 * diurnal));   // hot day: 24..36 °C (January range ≈ 11 K)
      }
      return Math.max(1.5, Math.min(11.5, 5.2 + 3.8 * diurnal));
    }

    // Every room is one well-mixed air node: a split recirculates its room's air several times an hour, so
    // horizontal differences inside a space stay around 1-2 °C (field studies of split-cooled rooms). Rooms
    // exchange heat through partitions, open plan boundaries and doorways (two-way buoyancy flow, Lidwell);
    // the envelope through walls, glass, roof (sol-air), floor slab and infiltration. Each inverter modulates its
    // sensible output, up to its capacity, until the return air at the indoor unit reaches its setpoint.
    // Thermal mass (CIBSE admittance method): a first balance with daily mean conditions gives the temperature of
    // the building's mass; the balance at the chosen hour adds the swing around it, damped by the admittance of
    // the inner surfaces. Steel frame walls and roof are light and insulated: they pass the outdoor swing
    // through undamped, and almost all the mass is the concrete slab.
    // W/K per m³/h of air: ρ·cp / 3600 with ρ = 1,2·exp(−661 m / 8434 m) = 1,11 kg/m³ at the site's altitude (sea level: 0,335)
    const RHO_CP = 0.310;
    const FG_W = 1.163;                            // 1 frigoría/h = 1.163 W
    // Envelope as contracted (Marcsuar steel frame "obra gris"; Abest quote S-1157), W/m²K. Layers by the IRAM 11601
    // method: Rse 0.04, Rsi 0.13 horizontal / 0.10 up / 0.17 down (Tabla 2); λ from Tabla A.1: EPS 25 kg/m³ 0.033,
    // gypsum board 0.37, OSB 0.11 (not listed: plywood / particle board of its density); glass wool 0.043 (Isover
    // Rolac Plata, EPD S-P-00736). IRAM 11601 has no rule for steel studs: their bridge comes from INTI test
    // 101-21405 (INCOSE: PGC 100 × 0.9 at 400 mm, 70 mm wool), its stud share applied to these layers. No credit for
    // the wool's aluminium foil: the contracted layers leave no air gap next to it.
    //  - Wall: EIFS + EPS 30 mm + OSB 11.5 + wool 80 mm between PGC 100 studs at 0.40 m (as in the builder's 3D
    //    model) + gypsum 12.5. Between studs 0.32, with studs 0.51 (INTI: 0.56 with 25 mm EPS). IRAM 11605: summer level B (A ≤ 0.50 in zones III-IV, 0.45 in I-II), A if
    //    the finish is light (§5.3.2, +20 %); winter level B (t_ed ≈ -5.5 °C: B ≤ 0.81).
    //  - Roof (framing from the builder's 3D model WALTER.skp): steel lattice trusses every 0.60 m, mono-pitch 3°;
    //    gypsum ceiling under the 35 mm bottom chords; OSB 11.5 + membrane + black trapezoidal sheet on the top
    //    chords. Parapets hide it and no vents are drawn: unventilated attic, 0.07-0.55 m deep over the rooms.
    //    ESTIMATE, most probable build-up: wool laid on the ceiling, half rolls covering the chords, foil down
    //    against the gypsum (vapour barrier: no air gap, no credit). IRAM 11601 Anexo B.1 attic, RT = 0.85·(Rf + Rc):
    //    0.46 down (summer) / 0.50 up (winter), plus the steel bridge (estimated: chords screwed to the gypsum, 0.9 mm
    //    diagonals as fins in the attic air) +0.28 / +0.33. Other cases: foil facing the attic (low-e cavity, Tabla 3,
    //    only if kept dust-free) 0.69 / 0.82; wool only between the chords 0.93 / 1.17. IRAM 11605: winter level C
    //    (≤ 1.00); summer C only in zones III-IV (≤ 0.76), none once corrected for the black roof (§5.3.3: ≤ 0.58-0.61).
    //    Owner's list of the layers (2026-12): engineered lattice trusses, vapour and wind barrier, OSB, foil-faced glass
    //    wool, omega (furring) profile, sheet, gypsum board. He does not know where the omega and the wool go, so the omega
    //    gets no credit: an air gap at it, above the OSB or above the gypsum, could only lower U. The unfavourable reading
    //    is the list's literal order, wool over the OSB crushed by the omegas under the sheet: not modelled, to be confirmed.
    //  - Partitions: NOT in the contract; gypsum board + 50 mm glass wool assumed (≈ 0.7), pending. Hollow-core doors.
    //  - Floor: slab on grade, no insulation. ISO 13370 eq. 3 (uGround below) with the interior area and the exposed
    //    perimeter of the room boxes (≈ 111 m² and 64 m, walls to quincho and garage included), walls 0.16 m, unknown soil
    //    λ 2.0: U ≈ 1.04, relative to the annual mean outdoor air. IRAM 11604 Tabla 2 (1.28 W/mK of perimeter, zones I-II) gives 0.7.
    const U_WALL = 0.51, U_ROOF = { cool: 0.74, heat: 0.83 }, U_PART = 0.7, U_DOOR = 2.5;
    // Exposed perimeter, m: every stretch of a room side with no other heated room within 0,5 m behind it
    const PERIM_EXP = INT_ROOMS.reduce((P, r) => {
      for (const [v, a0, a1, sgn, alongX] of [[r.x0, r.z0, r.z1, -1, 0], [r.x1, r.z0, r.z1, 1, 0], [r.z0, r.x0, r.x1, -1, 1], [r.z1, r.x0, r.x1, 1, 1]]) {
        const cov = INT_ROOMS.filter(o => o !== r).map(o => (alongX ? [o.z0, o.z1, o.x0, o.x1] : [o.x0, o.x1, o.z0, o.z1]))
          .filter(([p0, p1]) => (sgn > 0 ? p0 <= v + 0.5 && p1 > v : p1 >= v - 0.5 && p0 < v)).sort((a, b) => a[2] - b[2]);
        let at = a0;
        P += a1 - a0;
        for (const [, , b0, b1] of cov) if (Math.min(b1, a1) > Math.max(b0, at)) { P -= Math.min(b1, a1) - Math.max(b0, at); at = Math.min(b1, a1); }
      }
      return P;
    }, 0);
    // ISO 13370 eq. 3, slab on grade: U for the resistance R (m²K/W, surface films included) between the two temperatures.
    // B' = A / (0,5·P); equivalent thickness dt = wall 0,16 + λ·(R + Rse 0,04), soil λ 2,0.
    const uGround = R => {
      const pb = Math.PI * INT_ROOMS.reduce((s, r) => s + r.area, 0) / (0.5 * PERIM_EXP), dt = 0.16 + 2.0 * (R + 0.04);
      return 2 * 2.0 / (pb + dt) * Math.log(pb / dt + 1);
    };
    const U_FLOOR = uGround(0.17);                 // bare slab, room air to ground (Rsi 0,17 downwards)
    // Black prepainted sheet: IRAM 11605 Anexo B Tabla 8, "negro" 0.95 (IRAM 11601 has no absorptance table)
    const ALPHA_ROOF = 0.95;
    // Abest windows by plan label (same sizes, different numbering): [window solar factor, Uw W/m²K].
    // Uw = (Ag·Ug + Af·Uf + lg·Ψ) / Aw (ISO 10077-1). Clear DVH 4/12/4 (5/12/5 tempered in PV1, PV2; 6/12/6 in PF1),
    // no low-e: Ug 2.8 (EN 673: Saint-Gobain Climalit, VASA); chamber width not stated, 12 mm assumed (9 mm: 3.0).
    // Glass g 0.78 (4/12/4, Climalit) / 0.70 (6/12/6, VASA) / 0.74 (5/12/5, interpolated); window g = g × Ag/Aw.
    // The window maker publishes no Uf: TYPICAL values, not manufacturer data: casement/fixed 1.8 (3-chamber PVC, IDAE per
    // ISO 10077-1), sliding 2.4 (REHAU Euro-Design Slide; Tecnoperfiles Jumbo, INTI: 2.38). Ψ 0.06: aluminium spacer,
    // PVC frame (ISO 10077-1 Annex E). Frame+sash sight lines ESTIMATED (REHAU): 116 mm casement, 114/131 mm
    // sliding window/door, 100 mm interlock, 70 mm fixed frame, 90 mm mullion. Black frames (α 0.95) add
    // α·Uf·Rse × Af/Aw ≈ 0.02 to the window g: ignored. Plan PV1 (×2) are the quote's PV2 (3-leaf sliding) and PF1
    // (fixed with mullion), which is which is not drawn: averaged.
    const WINDOWS = {
      PV1: [0.60, 2.81], PV2: [0.53, 2.84], V1: [0.29, 2.46], V2: [0.46, 2.58], V3: [0.42, 2.55],
      V4: [0.54, 2.85], V5: [0.40, 2.53], V6: [0.36, 2.49],
    };
    const Y_SLAB = 5.0, Y_LIGHT = 0.8;             // admittance: tiled concrete slab / gypsum board walls and ceiling
    // Ground-coupled temperature that goes with ISO 13370's U: annual mean outdoor air plus the seasonal swing the
    // ground passes on (periodic coefficient Hpe/Hg ≈ 0.75, about a month late). ESTIMATE: Córdoba Aero SMN 1991-2020
    // (annual mean 17.3 °C, Jan 23.5 / Jul 9.8) moved to Villa Carlos Paz's 661 m at -0.65 °C/100 m (IRAM 11603 A.1.2).
    const T_GROUND = { cool: 20.5, heat: 11.5 };
    const DIVERSITY = 0.6;                         // share of the internal gains that is present on average over a day
    const SOLAR_ALT = 0.55;                        // alternating solar gain factor (CIBSE): sun on the slab is partly stored
    // Infiltration, air changes/h. ESTIMATE, kept: IRAM 11507-1 classes give ≤ 2-6 m³/h per m of joint at 100 Pa,
    // well under 0.2 ACH from the windows at normal pressures; the rest leaks through the envelope's joints.
    const ACH_INF = 0.5;
    // Sensitivity band shown next to the main figures: U ±10 % (ASSUMED spread), infiltration 0.3-0.8 ACH, and linear
    // thermal bridges (jambs, lintels, slab edge, corners), which the central value leaves out, as EN 12831-1 Annex B's
    // blanket surcharge ΔU_TB up to 0.10 W/m²K on the envelope area.
    const SENS = { lo: { u: 0.9, ach: 0.3, tb: 0 }, mid: { u: 1, ach: ACH_INF, tb: 0 }, hi: { u: 1.1, ach: 0.8, tb: 0.10 } };
    const SHR = 0.75;                              // sensible share of a split's cooling capacity (the rest dries the air)
    const FAN_CAP = { low: 0.72, med: 0.88, high: 1.0, turbo: 1.1 };   // capacity and airflow relative to high fan
    // Sensible internal gains, W (Manual J: 67 W per person, 350 W of kitchen appliances; office PCs as specified)
    const INTERNAL_W = { cocina: 350, estar: 250, comedor: 70, oficina2: 770, oficina1: 200, dormitorio: 70, lavadero: 120 };

    // ---- Radiant floor (losa radiante) + electric boiler: the heat source in heat mode, every room and the quincho;
    // the splits stay for cooling and are only an optional backup in winter ----
    // EN 1264-2 basic characteristic curve, the same for every covering: q = 8.92·(θF − θi)^1.1 W/m² (θF mean floor
    // surface, θi room air). EN 1264 limit surface temperatures: 29 °C occupied zone, 33 °C bathrooms, 35 °C peripheral
    // strip (≤ 1 m wide along outer glazing). A floor colder than the air takes heat back at ~7 W/m²K (EN 1264-5 cooling).
    // Proposed build-up over the contract's platea + carpeta (ESTIMATE, to agree with the builder): PE film, EPS 30 kg/m³
    // 50 mm (λ 0.035: R 1.43, meets EN 1264-4's R ≥ 1.25 m²K/W over the ground; 30 mm, R 0.86, is the usual local practice),
    // 8-10 mm perimeter strip, PE-RT 16 × 2 every 10-20 cm, cement screed 45 mm over the pipes (EN 1264-4 minimum),
    // porcelain on adhesive: ≈ +8 cm over the contract's floor (the radiant screed takes the leveling screed's place).
    const RAD_Q = dT => (dT > 0 ? 8.92 * Math.pow(dT, 1.1) : 7 * dT);          // W/m², floor surface minus room air
    const RAD_DT = q => (q > 0 ? Math.pow(q / 8.92, 1 / 1.1) : q / 7);         // inverse: ΔT for a flux
    // Per room: share of the floor with pipes (no pipes under placards, counters, fixtures: ESTIMATE from the furniture
    // drawn), peripheral strip m² at 35 °C (1 m along the big glazing), surface limit of the rest
    const R_UP = 0.05;            // pipe plane → floor surface: 45 mm screed (λ 1.2, EN 1264) + porcelain and adhesive
    const RAD_ROOMS = {
      vestidor: [0.45, 0, 29], bano_ppal: [0.70, 0, 33], dormitorio: [0.92, 2.2, 29], oficina1: [0.92, 2.2, 29],
      oficina2: [0.92, 2.2, 29], bano_serv: [0.60, 0, 33], pasillo: [0.95, 2.0, 29], lavadero: [0.67, 0, 29],
      cocina: [0.55, 0, 29], comedor: [0.95, 8.0, 29], estar: [0.92, 0, 29],
    };
    // Below the pipes: ISO 13370 eq. 3 as for U_FLOOR (uGround) with the platea + carpeta (R 0,12) and the EPS (0,05 / 0,035
    // = R 1,43), no inner surface film: the downward loss from the pipe plane. uRoom: room air to ground through
    // the same floor where it has no pipes (and in summer). k: share of the daily swing of the floor temperature the
    // thermostat can impose (first order, amplitude at 24 h): screed + tile on EPS ≈ 150 kJ/m²K over ~9,5 W/m²K, τ ≈ 4,4 h;
    // without EPS the pipes also heat the platea and the soil, τ ≈ 9 h (ESTIMATES; phase lag not modelled).
    const RAD_BUILD = {
      ins:  { uDown: uGround(0.12 + 0.05 / 0.035), uRoom: uGround(0.12 + 0.05 / 0.035 + R_UP + 0.17), k: 0.66 },   // ≈ 0,41 / 0,37
      bare: { uDown: uGround(0.12), uRoom: U_FLOOR, k: 0.40 },                                                     // ≈ 1,11 / 1,04
    };
    const T_DESIGN = -5.5;        // winter design outdoor temperature (t_ed, see the wall notes)
    const BOILER_EFF = 0.99, PUMP_W = 45;          // electric boiler (resistive; its manual says > 98 %), circulator pump (ASSUMED)
    const BOILER_STEPS = [10, 20, 30, 40];         // the quoted boiler's range (Flowing Advance), kW
    // The quoted boiler: 20 kW three-phase, fixed power (circuit C14 in the electrical plan). See heatEquip().
    const EQUIP = heatEquip(), BOILER_KW = EQUIP.boiler.kw;
    // EN 1264-2 Type A, 45 mm screed, tile R 0.01: heat output per K of mean water-to-room difference by pipe spacing
    // (ESTIMATE in line with manufacturers' tables); loops run 5 K between flow and return
    const K_H = { 10: 6.9, 15: 6.0, 20: 5.2 };
    const spacingFor = q => (q > 80 ? 10 : q > 55 ? 15 : 20);
    // Quincho: its own zone (manifold branch + thermostat), one air node outside the interior grid. Roof 23,1 m² (U as the
    // house's: ASSUMED, not in the contract), steel frame walls to the Cochera and behind the asador (14,6 m²), PV1 and walls
    // to Comedor/Cocina and Baño Serv. (one-way: the house model keeps them as envelope). East side open above a 0,78 m
    // glass railing (22-exterior-lights.js): 3,67 m² of 10 mm laminated glass (U 5,7) + 4,7 × 1,78 m open. Open: two-way
    // buoyancy flow (doorwayFlow) combined with single-sided wind ventilation 0,025·A·v (BS 5925), v 1,5 m/s (ESTIMATE).
    // Closed (proposal): sliding DVH 4,7 × 2,56 m (Uw 2,84 like PV2) and 1 air change/h.
    const QN = { x0: 13.554, x1: 17.700, z0: 20.509, z1: 26.087, A: ROOM_BOUNDS.find(r => r.key === 'quincho').area, act: 0.80, wall: 14.6, gCom: 27.3, gBs: 3.4,
      rail: 5.7 * 3.67, ow: 4.7, oh: 1.78, wind: 0.025 * 4.7 * 1.78 * 1.5 * 3600, glass: 2.84 * 4.7 * 2.56, ach: 1.0 };
    const radRunning = () => state.mode === 'heat' && state.rad.on;
    const unitOn = u => u.on && (!radRunning() || state.rad.backup);
    // Floor with pipes, m²: the room's share, never more than what the loops reach (they stay 0,12 m off every wall, as
    // 33b-agua.js draws them): matters in the Pasillo, 0,99 m wide
    const radArea = key => { const r = ROOM_MAP[key]; return Math.min(RAD_ROOMS[key][0] * r.area, (r.x1 - r.x0 - 0.24) * (r.z1 - r.z0 - 0.24)); };
    function floorMax(key, set) {                  // effective limit temperature of the whole piped area
      const [, per, lim] = RAD_ROOMS[key], A = radArea(key);
      return set + RAD_DT(((A - per) * RAD_Q(lim - set) + per * RAD_Q(35 - set)) / A);
    }

    // Two-way buoyancy flow through a vertical opening (orifice model, neutral plane at mid-height), m³/h
    const doorwayFlow = (w, h, dT) => 720 * w * h * Math.sqrt(9.81 * h * Math.max(0.2, Math.abs(dT)) / 296);

    let net = null;                                // room network, built on first solve (doors are labelled by then) and per mode
    const netKey = (mode = state.mode) => `${mode}|${mode === 'heat' && state.rad.on}|${state.rad.ins}`;
    function buildNetwork(mode = state.mode, radOn = state.rad.on, sens = SENS.mid) {
      const R = INT_ROOMS.length;
      // The floor build-up is the same all year: with EPS the ground cools the rooms less in summer too. With the radiant
      // floor running, the piped area is an emitter (below), not passive slab mass or a loss to the ground.
      const rb = RAD_BUILD[state.rad.ins ? 'ins' : 'bare'], rad = mode === 'heat' && radOn;
      const rooms = INT_ROOMS.map(rm => {
        const aRad = rad ? radArea(rm.key) : 0;
        return { gEnv: 0, gRoof: (U_ROOF[mode] * sens.u + sens.tb) * rm.area, gFloor: rb.uRoom * (rm.area - aRad), aRad,
          gMass: Y_SLAB * (rm.area - aRad) + Y_LIGHT * 2 * rm.area, links: [], extDoors: [] };
      });
      const links = new Map();
      const link = (a, b) => {
        const key = Math.min(a, b) * 64 + Math.max(a, b);
        let L = links.get(key);
        if (!L) {
          L = { a, b, openW: 0, openH: Math.min(INT_ROOMS[a].h, INT_ROOMS[b].h), wallA: 0, doors: [], spans: [] };
          links.set(key, L);
          rooms[a].links.push(L);
          rooms[b].links.push(L);
        }
        return L;
      };
      const perim = new Float64Array(R), glassA = new Float64Array(R), glassUA = new Float64Array(R);
      for (let j = 1; j < NZ - 1; j++) {
        for (let i = 1; i < NX - 1; i++) {
          const k = j * NX + i, ra = cellRoom[k];
          if (cellType[k] !== 1 || ra < 0) continue;
          // Walk each side through the wall (≤ 4 cells): another room means a partition (counted from one side),
          // outside means envelope; a boundary with no wall at all is open plan
          for (const [step, len, pos, lim] of [[1, DZ, i, NX - 1], [-1, DZ, i, 0], [NX, DX, j, NZ - 1], [-NX, DX, j, 0]]) {
            const nb = k + step, dir = Math.sign(step);
            if (cellType[nb] === 1) { if (step > 0 && cellRoom[nb] !== ra) link(ra, cellRoom[nb]).openW += len; continue; }
            if (cellType[nb] !== 0 && cellType[nb] !== 4) continue;          // doorways and spans: DOORS / SPANS
            let m = nb, n = pos + dir;
            while (cellType[m] === 4 && n !== lim && Math.abs(n - pos) < 5) { m += step; n += dir; }
            const rb = cellRoom[m];
            if (cellType[m] === 1) { if (step > 0 && rb !== ra) link(ra, rb).wallA += len * Math.min(INT_ROOMS[ra].h, INT_ROOMS[rb].h); }
            else if (cellType[m] === 0 || n === lim) perim[ra] += len;
          }
        }
      }
      const roomsOf = cells => [...new Set(cells.map(k => cellRoom[k]).filter(r => r >= 0))];
      for (const dr of DOORS) {
        const [, , ow, od, sill, head] = D.openings[dr.idx];
        const d = { dr, w: Math.max(ow, od), h: head - sill };
        const rs = roomsOf(dr.cells);
        if (dr.ext) {                              // its leaf loses like a pane, not like the wall around it
          if (rs.length) { rooms[rs[0]].extDoors.push(d); glassA[rs[0]] += d.w * d.h; glassUA[rs[0]] += U_DOOR * d.w * d.h; }
        }
        else if (rs.length === 2) link(rs[0], rs[1]).doors.push(d);
      }
      for (const sp of SPANS) {
        const rs = roomsOf(sp.cells);
        if (rs.length === 2) link(rs[0], rs[1]).spans.push(sp);
      }
      for (const gl of glazedOpenings) {
        // A wide one can span two rooms of the open plan (PV1: Cocina and Comedor): each gets the length in front of it
        gl.rooms = new Map();
        for (let s = 0.5; s < 40; s++) {
          const x = gl.x + gl.w * (gl.fnx ? 0.5 : s / 40), z = gl.z + gl.d * (gl.fnx ? s / 40 : 0.5);
          let k = idxAt(x - gl.fnx * 0.35, z - gl.fnz * 0.35);
          if (k < 0 || cellRoom[k] < 0) k = idxAt(x - gl.fnx * 0.6, z - gl.fnz * 0.6);
          if (k >= 0 && cellRoom[k] >= 0) gl.rooms.set(cellRoom[k], (gl.rooms.get(cellRoom[k]) || 0) + 1);
        }
        const hits = [...gl.rooms.values()].reduce((a, b) => a + b, 0);
        for (const [r, n] of gl.rooms) { gl.rooms.set(r, n / hits); glassA[r] += gl.area * n / hits; glassUA[r] += WINDOWS[gl.type][1] * gl.area * n / hits; }
      }
      INT_ROOMS.forEach((rm, r) => {
        const wallA = Math.max(0, perim[r] * rm.h - glassA[r]);
        rooms[r].gEnv = (U_WALL * sens.u + sens.tb) * wallA + glassUA[r] * sens.u + sens.tb * glassA[r] + RHO_CP * sens.ach * rm.area * rm.h;
      });
      return { rooms, key: netKey(mode) };
    }
    // Conductance (W/K) between two linked rooms at temperature difference dT
    function linkG(L, dT) {
      let flow = L.openW > 0 ? doorwayFlow(L.openW, L.openH, dT) : 0;
      let g = U_PART * L.wallA;
      for (const sp of L.spans) flow += Math.max(100, doorwayFlow(sp.w, sp.h, dT));
      for (const d of L.doors) {
        if (d.dr.open) flow += Math.max(100, doorwayFlow(d.w, d.h, dT));   // ≥100 m³/h: open doors mix even without ΔT
        else { flow += 12; g += U_DOOR * d.w * d.h; }                     // closed: undercut leakage + leaf conduction
      }
      return g + RHO_CP * flow;
    }

    function solveThermalField() {
      const cool = state.mode === 'cool';
      const Text = state.extTemp = computeOutdoorTemp();
      if (!net || net.key !== netKey()) net = buildNetwork();   // the roof's U depends on the heat flow direction
      const R = INT_ROOMS.length;

      // 5a) Heat gains (W): sun through glass at the chosen hour and averaged over the day; internal loads.
      //     Only the glazed part of each opening lets sun in (WINDOWS). The roof sees the sol-air temperature:
      //     ALPHA_ROOF × 900 W/m² (clear-sky horizontal peak) / 20 W/m²K outside film = ALPHA_ROOF × 45 K at full sun.
      const season = cool ? 'summer' : 'winter';
      const sunGains = (hour, out, patches) => {
        const sp = solarPos(hour, season);
        if (sp.el <= 0.01) return 0;
        const sinEl = Math.sin(sp.el), sunElev = Math.min(1, sp.el * 2.6);
        for (const gl of glazedOpenings) {
          const direct = Math.max(0, gl.fnx * sp.vec.x + gl.fnz * sp.vec.z) * sunElev * gl.shade;
          for (const [r, share] of gl.rooms) out[r] += share * WINDOWS[gl.type][0] * gl.area * (850 * direct + 110 * sinEl * gl.shade);
          if (patches && direct > 0.02) patches.push([gl, direct]);
        }
        return sinEl;
      };
      const gain = new Float64Array(R), meanGain = new Float64Array(R), sunPatches = [];
      const sinEl = sunGains(sunHour, gain, sunPatches);
      let meanSin = 0;
      for (let h = 0.5; h < 24; h++) meanSin += sunGains(h, meanGain) / 24;
      const noSun = INT_ROOMS.map(rm => DIVERSITY * (INTERNAL_W[rm.key] || 0));   // internal gains only (overcast day)
      INT_ROOMS.forEach((rm, r) => {
        meanGain[r] /= 24;
        gain[r] = meanGain[r] + SOLAR_ALT * (gain[r] - meanGain[r]) + (INTERNAL_W[rm.key] || 0);
        meanGain[r] += DIVERSITY * (INTERNAL_W[rm.key] || 0);
      });
      const TeMean = cool ? 30.0 : 5.2;                         // daily mean of computeOutdoorTemp's curve
      const Tsa = Text + 45 * ALPHA_ROOF * sinEl - (sinEl > 0 ? 0 : 3);   // clear night sky cools the roof ~3 K below air
      const TsaMean = TeMean + 45 * ALPHA_ROOF * meanSin - 1.5;
      const Tg = T_GROUND[state.mode];

      // 5b) Each unit's supply air is shared among the rooms its jet sweeps
      jetPull.fill(0);
      const units = [];
      for (const u of AC_UNITS) {
        const fanSpec = FAN_SPECS[u.fan] || FAN_SPECS.med;
        const fc = FAN_CAP[u.fan] || FAN_CAP.med;
        const [ux, uz] = u.dir || [1, 0];
        const throwLen = Math.min(u.reach * (0.82 + 0.22 * fanSpec.flow), unitThrowMax(u));
        const i0 = Math.max(0, Math.floor((unitXMin(u) - 0.25 - GX0) / DX));
        const i1 = Math.min(NX - 1, Math.floor((unitXMax(u) + 0.15 - GX0) / DX));
        const j0 = Math.max(0, Math.floor((u.zMin - GZ0) / DZ));
        const j1 = Math.min(NZ - 1, Math.floor((u.zMax - GZ0) / DZ));
        const share = new Float64Array(R), cells = [], served = servedBy(u);
        let tot = 0;
        for (let j = j0; j <= j1; j++) {
          const wz = cellZ(j);
          for (let i = i0; i <= i1; i++) {
            const k = j * NX + i, r = cellRoom[k];
            if (cellType[k] !== 1 || r < 0) continue;
            // A unit in the open plan serves Estar + Comedor + Cocina; the others only their own room
            if (!served.includes(INT_ROOMS[r].key)) continue;
            const wx = cellX(i);
            const along = (wx - u.dx) * ux + (wz - u.dz) * uz, across = (wz - u.dz) * ux - (wx - u.dx) * uz;
            if (along < -0.25) continue;
            const spread = 0.60 + Math.max(0, along) * 0.48;
            const w = Math.exp(-0.5 * (across / spread) ** 2) * Math.exp(-Math.max(0, along) / (throwLen * 0.95));
            if (w < 0.02) continue;
            share[r] += w; tot += w;
            cells.push(k, w);
            if (unitOn(u)) jetPull[k] = Math.max(jetPull[k], 0.3 * w);
          }
        }
        for (let r = 0; r < R; r++) share[r] /= tot || 1;
        const room = INT_ROOMS.findIndex(rm => rm.key === u.roomKey);
        const capW = u.fg * FG_W * fc * (cool ? SHR : 1.1);
        // n: splits that close their loops on the same air (moved there); they share the correction, or it would overshoot
        const n = AC_UNITS.filter(o => servedBy(o)[0] === served[0]).length;
        units.push({ u, room, share, cells, capW, flow: u.cmh * fc, n, Q: 0 });
      }

      // Electric power of a split at its current output (inverters are most efficient at part load). COP at full load
      // 3.3 cooling / 3.7 heating: ESTIMATE, not the real units' IRAM 62406 label; no derating with outdoor temperature.
      const unitKw = un => {
        const cop = (cool ? 3.3 : 3.7) + 1.1 * (1 - Math.abs(un.Q) / un.capW);
        return Math.abs(un.Q) / (cool ? SHR : 1) / cop / 1000 + 0.04 * (FAN_CAP[un.u.fan] || FAN_CAP.med);
      };

      // 5c) Heat balance per room (Gauss-Seidel) with every inverter closing its loop on the return air, and in heat mode
      //     each room's floor loop on its own thermostat (fl)
      const gSum = new Float64Array(R);
      const balance = (Te, Troof, gains, Tmass, units, fl) => {
        const Tr = new Float64Array(R).fill(cool ? state.setpoint + 2 : state.setpoint - 3);
        for (const un of units) un.Q = 0;
        for (let it = 0; it < 400; it++) {
          for (let r = 0; r < R; r++) {
            const n = net.rooms[r];
            let G = n.gEnv + n.gRoof + n.gFloor;
            // Ceiling under the solar panels: the shaded sheet's sol-air excess over the air shrinks (pvShade from 33c-solar.js)
            let S = n.gEnv * Te + n.gRoof * (Troof - (INT_ROOMS[r].pvShade || 0) * (Troof - Te)) + n.gFloor * Tg + gains[r];
            if (Tmass) { G += n.gMass; S += n.gMass * Tmass[r]; }
            for (const d of n.extDoors) {
              if (!d.dr.open) continue;
              const g = RHO_CP * doorwayFlow(d.w, d.h, Te - Tr[r]);
              G += g; S += g * Te;
            }
            for (const L of n.links) {
              const o = L.a === r ? L.b : L.a, g = linkG(L, Tr[r] - Tr[o]);
              G += g; S += g * Tr[o];
            }
            for (const un of units) S += un.share[r] * un.Q;
            const A = n.aRad;
            if (fl && A > 0) {
              // The surface temperature that would hold the setpoint right now; the screed follows it only in part (fl.k)
              // around its daily mean (fl.mean). The floor then gives q(θF − θi): it self-regulates as the room warms.
              const hold = fl.off ? Tr[r] : Math.min(fl.max[r], fl.set + RAD_DT(Math.max(0, G * fl.set - S) / A));
              const tf = fl.mean ? Math.min(fl.max[r], fl.mean[r] + fl.k * (hold - fl.mean[r])) : hold;
              const d = tf - Tr[r], h = d > 0.05 ? RAD_Q(d) / d : (d > 0 ? RAD_Q(0.05) / 0.05 : 7);
              fl.tf[r] = tf; fl.call[r] = !fl.off && hold > fl.set + 0.02 ? 1 : 0;   // stopped thermostats never call (as quinchoSolve)
              G += A * h; S += A * h * tf;
            }
            gSum[r] = G;
            Tr[r] = S / G;
          }
          for (const un of units) {
            const err = Tr[un.room] - un.u.targetTemp;
            const Q = un.Q - err * 0.5 / un.n * gSum[un.room] / Math.max(0.2, un.share[un.room]);
            un.Q = cool ? Math.max(-un.capW, Math.min(0, Q)) : Math.min(un.capW, Math.max(0, Q));
          }
        }
        return Tr;
      };
      // Daily mean (the units run all day at the same settings), then the chosen hour around it
      // The house is normally conditioned at these settings, so the mass sits at that daily mean; units switched
      // off now show the room drifting away from it over the next hours (air and furniture, not the slab)
      // With the radiant floor the mass sits at the floor-heated daily mean and the splits are a backup that does not run
      // all day; preset "Off" stops the floor now (hold = room air), the warm screed keeps giving heat for hours.
      const rad = radRunning(), set = state.setpoint, fMax = new Float64Array(R);
      if (rad) INT_ROOMS.forEach((rm, r) => { fMax[r] = floorMax(rm.key, set); });
      const flo = k => ({ set, max: fMax, k, off: false, mean: null, tf: new Float64Array(R), call: new Uint8Array(R) });
      const flMean = rad ? flo(1) : null;
      const Tmass = balance(TeMean, TsaMean, meanGain, null, rad ? [] : units, flMean);
      const onUnits = units.filter(un => unitOn(un.u));
      // Energy of this design day, kWh: balance at the day's mean conditions with the units as they are now (house only:
      // the quincho zone runs just when used). [low, central, high] over SENS; heating's high end is an overcast day.
      const rbd = RAD_BUILD[state.rad.ins ? 'ins' : 'bare'];
      state.dayKwh = ['lo', 'mid', 'hi'].map(sk => {
        const keep = net, dull = sk === 'hi' && !cool;
        if (sk !== 'mid') net = buildNetwork(state.mode, state.rad.on, SENS[sk]);
        const g = dull ? noSun : meanGain, tRoof = dull ? TeMean : TsaMean;
        let w = 0;
        if (rad) {
          if (state.floorOn) {
            const fl = flo(1), Tm = balance(TeMean, tRoof, g, null, [], fl);
            INT_ROOMS.forEach((rm, r) => {
              const A = net.rooms[r].aRad, q = Math.max(0, RAD_Q(fl.tf[r] - Tm[r]));
              w += A * (q + rbd.uDown * (fl.tf[r] + q * R_UP - Tg));
            });
            w = Math.min(w, 1000 * BOILER_KW) / BOILER_EFF + PUMP_W;
          }
        } else {
          balance(TeMean, tRoof, g, null, onUnits, null);
          for (const un of onUnits) w += 1000 * unitKw(un);
        }
        net = keep;
        return w * 24 / 1000;
      });
      const flHour = rad ? Object.assign(flo(RAD_BUILD[state.rad.ins ? 'ins' : 'bare'].k), { mean: flMean.tf, off: !state.floorOn }) : null;
      const Tr = balance(Text, Tsa, gain, Tmass, onUnits, flHour);
      // For designCool(): sensible load of each running unit against its capacity, and the rooms a unit's air reaches
      state.unitLoad = onUnits.map(un => ({ id: un.u.id, room: un.u.roomKey, label: un.u.label, fg: un.u.fg, q: Math.abs(un.Q), cap: un.capW, kw: unitKw(un) }));
      state.acShare = INT_ROOMS.map((rm, r) => units.reduce((s, un) => s + un.share[r], 0));

      // 5c') Radiant floor results: emission per room, loss to the ground below the pipes, boiler output (a loop draws on
      //      the boiler only while its thermostat calls; otherwise the screed gives back stored heat), and the quincho zone
      state.floor = null;
      if (rad) {
        const rb = RAD_BUILD[state.rad.ins ? 'ins' : 'bare'], q = {}, tf = {};
        let up = 0, down = 0, boil = 0;
        INT_ROOMS.forEach((rm, r) => {
          const A = net.rooms[r].aRad, t = flHour.tf[r], Q = A * RAD_Q(t - Tr[r]);
          const Dn = rb.uDown * A * (t + Math.max(0, Q / A) * R_UP - Tg);
          q[rm.key] = Q; tf[rm.key] = t;
          up += Math.max(0, Q); down += Dn;
          if (flHour.call[r]) boil += Q + Dn;
        });
        const ci = INT_ROOMS.findIndex(rm => rm.key === 'comedor'), bi = INT_ROOMS.findIndex(rm => rm.key === 'bano_serv');
        const design = radDesign();
        let qn = null;
        if (state.rad.quincho) {
          const m = quinchoSolve(TeMean, TsaMean, Tmass[ci], Tmass[bi], Tg, null, 1, false, set, design.quincho.water);
          qn = quinchoSolve(Text, Tsa, Tr[ci], Tr[bi], Tg, m.tf, rb.k, !state.floorOn, set, design.quincho.water);
          if (qn.call) boil += qn.up + qn.down;
        }
        // House priority: the quincho takes the boiler only in the house loops' gaps, so over the hour the boiler never
        // gives more than its rating
        boil = Math.min(boil, 1000 * design.boiler);
        state.floor = { up, down, boil, el: boil > 0 ? (boil / BOILER_EFF + PUMP_W) / 1000 : 0, q, tf, quincho: qn, design };
      }

      // 5d) Floor-level field: room air plus local detail (cold jet, sunlit floor, glass, outer walls, appliances)
      devT.fill(0);
      for (let k = 0; k < N; k++) {
        const r = cellRoom[k];
        if (cellType[k] !== 1 || r < 0) continue;
        const dTo = Text - Tr[r];
        if (isPerim[k]) devT[k] += 0.025 * dTo;
        if (glassU[k] > 0) devT[k] += glassU[k] / 0.055 * 0.05 * dTo;
        const rk = INT_ROOMS[r].key, wx = cellX(k % NX), wz = cellZ((k / NX) | 0);
        if (rk === 'cocina') devT[k] += (wx < 12.2 && wz < 21.6) ? 0.9 : 0.25;       // cooktop, oven tower, fridge
        else if (rk === 'oficina2') devT[k] += (wz < 16.9 || wz > 17.9) ? 1.0 : 0.4; // PC towers, monitors, PS5
        else if (rk === 'lavadero') devT[k] += 0.3;
      }
      for (const [gl, direct] of sunPatches) {
        const cx = gl.x + gl.w * 0.5, cz = gl.z + gl.d * 0.5, reach = 1.65;
        const i0 = Math.max(0, Math.floor((Math.min(gl.x, gl.x - gl.fnx * reach) - 0.12 - GX0) / DX));
        const i1 = Math.min(NX - 1, Math.floor((Math.max(gl.x + gl.w, gl.x + gl.w - gl.fnx * reach) + 0.12 - GX0) / DX));
        const j0 = Math.max(0, Math.floor((Math.min(gl.z, gl.z - gl.fnz * reach) - 0.12 - GZ0) / DZ));
        const j1 = Math.min(NZ - 1, Math.floor((Math.max(gl.z + gl.d, gl.z + gl.d - gl.fnz * reach) + 0.12 - GZ0) / DZ));
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const k = j * NX + i;
            if (cellType[k] !== 1) continue;
            const distIn = (cx - cellX(i)) * gl.fnx + (cz - cellZ(j)) * gl.fnz;
            if (distIn < -0.1 || distIn > reach) continue;
            devT[k] += 2.2 * direct * Math.exp(-Math.max(0, distIn) * 1.1);
          }
        }
      }
      for (const un of onUnits) {
        // Supply air leaves the coil ΔT = Q / (ρ·cp·V̇) away from the return air; cold air sinks into the occupied
        // zone, warm air stays under the ceiling. The vane aims the jet higher or lower.
        const dSup = un.Q / (RHO_CP * un.flow);
        const vane = un.u.vane === 'high' ? 0.6 : (un.u.vane === 'direct' ? 1.4 : 1);
        const att = (cool ? 0.3 : 0.15) * vane;
        for (let c = 0; c < un.cells.length; c += 2) devT[un.cells[c]] += un.cells[c + 1] * dSup * att;
      }
      // Zero-mean detail per room, so each room's map averages to its balance temperature
      const dSum = new Float64Array(R), dCnt = new Float64Array(R);
      for (let k = 0; k < N; k++) { const r = cellRoom[k]; if (cellType[k] === 1 && r >= 0) { dSum[r] += devT[k]; dCnt[r]++; } }
      for (let k = 0; k < N; k++) {
        const r = cellRoom[k], ct = cellType[k];
        if (ct === 0) T[k] = Text;
        else if (r >= 0) T[k] = Tr[r] + (ct === 1 ? devT[k] - dSum[r] / (dCnt[r] || 1) : 0);
        else T[k] = NaN;                                 // wall or doorway cell outside any room: filled below
      }
      // Air mixes across open boundaries and doorways, never through walls or closed doors
      const passes = (t, nb) => t === 1 || t === 2 || t === 3 || (nb && (t === 4 || t === 5));
      for (let pass = 0; pass < 5; pass++) {
        tmpT.set(T);
        for (let j = 1; j < NZ - 1; j++) {
          for (let i = 1; i < NX - 1; i++) {
            const k = j * NX + i, ct = cellType[k];
            if (ct === 0) continue;
            const open = passes(ct, false);
            let s = open && !Number.isNaN(T[k]) ? T[k] : 0, c = open && !Number.isNaN(T[k]) ? 1 : 0;
            for (const nk of [k - 1, k + 1, k - NX, k + NX]) {
              if ((open ? passes(cellType[nk], false) : cellType[nk] !== 0) && !Number.isNaN(T[nk])) { s += T[nk]; c++; }
            }
            if (c) tmpT[k] = s / c;
          }
        }
        T.set(tmpT);
      }
      for (let k = 0; k < N; k++) if (Number.isNaN(T[k])) T[k] = Text;
      const qn = state.floor && state.floor.quincho;
      if (qn) for (let k = 0; k < N; k++) if (isQ[k]) T[k] = qn.T;

      // 5e) Room temperatures, average and electric power
      let areaSum = 0, tempAreaSum = 0;
      INT_ROOMS.forEach((rm, r) => {
        state.roomTemps[rm.key] = Tr[r];
        areaSum += rm.area;
        tempAreaSum += Tr[r] * rm.area;
      });
      let kw = 0, activeFg = 0;
      for (const un of onUnits) {
        activeFg += un.u.fg;
        kw += unitKw(un);
      }
      state.estKw = kw + (state.floor ? state.floor.el : 0);
      state.activeFg = activeFg;
      state.avgTemp = areaSum > 0 ? tempAreaSum / areaSum : state.setpoint;
    }

    // Quincho zone: one air node, its own floor loop and thermostat (QN). Returns air and floor temperatures, emission,
    // loss below the pipes and whether its thermostat calls for heat. water: { tm, kH } limits the emission to what the
    // loop gives with that mean water temperature (the boiler's supply is set by the house), kH W/m²K as in K_H.
    function quinchoSolve(Te, Troof, Tcom, Tbs, Tg, tfMean, k, off, set = state.setpoint, water = null) {
      const rb = RAD_BUILD[state.rad.ins ? 'ins' : 'bare'], A = QN.A * QN.act, closed = state.rad.closed;
      const gFix = U_WALL * QN.wall + (closed ? QN.glass : QN.rail), gRoof = U_ROOF.heat * QN.A, gGnd = rb.uRoom * QN.A * (1 - QN.act);
      let T = (Te + set) / 2, tf = set, hold = set;
      for (let it = 0; it < 80; it++) {
        const air = RHO_CP * (closed ? QN.ach * QN.A * 2.56 : Math.hypot(doorwayFlow(QN.ow, QN.oh, T - Te), QN.wind));
        const G = gFix + gRoof + gGnd + air + QN.gCom + QN.gBs;
        const S = (gFix + air) * Te + gRoof * Troof + gGnd * Tg + QN.gCom * Tcom + QN.gBs * Tbs;
        hold = off ? T : Math.min(29, set + RAD_DT(Math.max(0, G * set - S) / A));
        tf = tfMean == null ? hold : Math.min(29, tfMean + k * (hold - tfMean));
        if (water && !off) tf = Math.min(tf, T + RAD_DT(Math.max(0, water.kH * (water.tm - T))));
        const d = tf - T, h = d > 0.05 ? RAD_Q(d) / d : (d > 0 ? RAD_Q(0.05) / 0.05 : 7);
        T = 0.5 * T + 0.5 * (S + A * h * tf) / (G + A * h);      // relaxed: the open side's flow depends on T
      }
      const up = A * RAD_Q(tf - T), down = rb.uDown * A * (tf + Math.max(0, up / A) * R_UP - Tg);
      // Operative temperature (what a person feels): air and mean radiant temperature, the warm floor ~35 % of the view,
      // the open side ~20 % (ESTIMATE)
      const mrt = 0.35 * tf + (closed ? 0.65 * T : 0.45 * T + 0.2 * Te);
      return { T, tf, up, down, top: (T + mrt) / 2, call: !off && hold > set + 0.02 };
    }

    // Design heat load (EN 12831 style): steady state at T_DESIGN, no sun, no internal gains, every room at `set`. Gives
    // each room's floor flux, surface and water temperatures, pipe spacing, the loss below the pipes and the boiler size.
    // Also read by the hydraulic plan (33b-agua.js) for the loops.
    const designCache = new Map();
    function radDesign(set = 22, sk = 'mid') {
      const key = `${state.rad.ins}|${state.rad.quincho}|${state.rad.closed}|${set}|${sk}`;
      if (designCache.has(key)) return designCache.get(key);
      const nd = buildNetwork('heat', true, SENS[sk]), rb = RAD_BUILD[state.rad.ins ? 'ins' : 'bare'], Tg = T_GROUND.heat;
      const rooms = {};
      let up = 0, down = 0, short = 0, tw = 0;
      INT_ROOMS.forEach((rm, r) => {
        const n = nd.rooms[r], A = n.aRad;
        const Q = (n.gEnv + n.gRoof) * (set - T_DESIGN) + n.gFloor * (set - Tg);
        const cap = A * RAD_Q(floorMax(rm.key, set) - set), give = Math.min(Q, cap), q = give / A;
        const tf = set + RAD_DT(q), dn = rb.uDown * A * (tf + q * R_UP - Tg), sp = spacingFor(q);
        const tm = set + q / K_H[sp];                              // mean water temperature of the loop
        rooms[rm.key] = { A: rm.area, Aa: A, Q, cap, q, tf, down: dn, sp, tm };
        up += give; down += dn; short += Math.max(0, Q - cap); tw = Math.max(tw, tm);
      });
      const supply = Math.ceil(tw + 2.5);                              // the house loops set the boiler's supply (5 K drop)
      let quincho = null;
      if (state.rad.quincho) {
        // First with the floor at its 29 °C limit: what the zone would need (pipe spacing, mean water temperature). The open
        // quincho runs a 10 K drop. Then with the water the boiler really sends: mean = supply − drop / 2.
        const solve = water => quinchoSolve(T_DESIGN, T_DESIGN, set, set, Tg, null, 1, false, set, water);
        const A = QN.A * QN.act, full = solve(null), sp = spacingFor(full.up / A), dt = full.T < 12 ? 10 : 5;
        const tmNeed = full.T + full.up / A / K_H[sp], water = { tm: supply - dt / 2, kH: K_H[sp] }, limited = tmNeed > water.tm;
        const r = limited ? solve(water) : full, q = r.up / A;
        quincho = Object.assign(r, { A: QN.A, Aa: A, q, sp, dt, water, limited, tm: limited ? water.tm : tmNeed,
          upNeed: full.up, downNeed: full.down, supplyNeed: Math.ceil(tmNeed + dt / 2) });
      }
      // Design demand: what the rooms lose (floor emission + what the floor cannot give, `short`) + the loss below the pipes
      // (kW). The boiler is checked against it with a 10 % margin, at the 0,01 kW the texts show.
      const house = (up + short + down) / 1000, margin = house * 1.1;
      const need = BOILER_STEPS.find(s => s >= Math.round(margin * 100) / 100) || BOILER_STEPS[BOILER_STEPS.length - 1];
      // ua: envelope above ground (walls, glass, roof, infiltration), W/K
      const d = { key, set, ins: state.rad.ins, rooms, up, down, short, quincho, house, margin, boiler: BOILER_KW, need,
        supply, ua: nd.rooms.reduce((s, n) => s + n.gEnv + n.gRoof, 0) };
      designCache.set(key, d);
      return d;
    }

    // ---- 6. 3D Visuals inside hvacGroup (attached to world -> visible in Plan & Real modes!) ----
    const hvacGroup = new THREE.Group();
    hvacGroup.visible = false;
    world.add(hvacGroup);

    // 6a) Floor Heatmap Plane + Dynamic RGBA Canvas Texture
    const [hmCanvas, hmCtx] = sheet(NX, NZ);
    const hmImg = hmCtx.createImageData(NX, NZ);
    const hmTex = new THREE.CanvasTexture(hmCanvas);
    hmTex.colorSpace = THREE.SRGBColorSpace;
    hmTex.minFilter = THREE.LinearFilter;
    hmTex.magFilter = THREE.LinearFilter;
    hmTex.generateMipmaps = false;

    const hmMat = new THREE.MeshBasicMaterial({
      map: hmTex,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const hmMesh = new THREE.Mesh(new THREE.PlaneGeometry(GX1 - GX0, GZ1 - GZ0), hmMat);
    hmMesh.rotation.x = -Math.PI / 2;
    hmMesh.position.set((GX0 + GX1) * 0.5, 0.052, (GZ0 + GZ1) * 0.5);
    hmMesh.renderOrder = 6;
    hvacGroup.add(hmMesh);

    const tmpRGB = [0, 0, 0];
    function paintHeatmap(shimmerPhase = 0) {
      const dst = hmImg.data;
      const hasShimmer = shimmerPhase !== 0, qShow = !!(state.floor && state.floor.quincho);
      for (let j = 0; j < NZ; j++) {
        const row = j * NX;
        for (let i = 0; i < NX; i++) {
          const k = row + i;
          const ct = cellType[k];
          const o = k * 4;
          // Draw interior air & doorway bridges (and the heated quincho); mask exterior strictly transparent
          if ((ct === 0 && !(qShow && isQ[k])) || (ct === 4 && cellRoom[k] < 0)) {
            dst[o] = dst[o + 1] = dst[o + 2] = dst[o + 3] = 0;
            continue;
          }
          let temp = T[k];
          if (hasShimmer && jetPull[k] > 0.04) {
            temp += Math.sin(shimmerPhase * 2.4 - i * 0.42 + j * 0.18) * 0.28 * Math.min(1, jetPull[k] * 2.5);
          }
          tempToRGB(temp, tmpRGB);
          // Subtle 2°C architectural isotherm contour lines
          const frac = ((temp % 2) + 2) % 2;
          const iso = (frac < 0.06 || frac > 1.94) ? 0.88 : 1.0;
          dst[o]     = (tmpRGB[0] * iso) | 0;
          dst[o + 1] = (tmpRGB[1] * iso) | 0;
          dst[o + 2] = (tmpRGB[2] * iso) | 0;
          dst[o + 3] = (ct === 4 || ct === 5) ? 120 : (ct === 3 ? 195 : 235);
        }
      }
      hmCtx.putImageData(hmImg, 0, 0);
      hmTex.needsUpdate = true;
    }

    // 6b) Live 3D Animated Airflow Particles (165 per Split = 660 total, single draw call!)
    const flowGroup = new THREE.Group();
    hvacGroup.add(flowGroup);

    const PART_PER_UNIT = 165;
    const TOTAL_PARTS = PART_PER_UNIT * AC_UNITS.length;
    const pPos = new Float32Array(TOTAL_PARTS * 3);
    const pCol = new Float32Array(TOTAL_PARTS * 3);
    const pMeta = [];
    {
      let s = 918273;
      const fr = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
      for (let uIdx = 0; uIdx < AC_UNITS.length; uIdx++) {
        for (let p = 0; p < PART_PER_UNIT; p++) {
          pMeta.push({
            uIdx,
            phase: fr(),
            spread: (fr() * 2 - 1),
            laneY: (fr() * 2 - 1),
            speed: 0.24 + fr() * 0.14,
            wobble: fr() * Math.PI * 2,
          });
        }
      }
    }

    // Soft glowing circular air-particle sprite
    const puffTex = (() => {
      const [c, g] = sheet(64, 64);
      const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      gr.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      gr.addColorStop(0.35, 'rgba(255,255,255,0.78)');
      gr.addColorStop(0.72, 'rgba(255,255,255,0.22)');
      gr.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return texture(c, false, true);
    })();

    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    partGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const partMat = new THREE.PointsMaterial({
      size: 0.23,
      map: puffTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const partPoints = new THREE.Points(partGeo, partMat);
    partPoints.frustumCulled = false;
    partPoints.renderOrder = 10;
    flowGroup.add(partPoints);

    // Trajectory evaluator shared by both particles & 3D chevron streamlines (responds to per-unit vane angle & fan)
    function evalJet(u, t, spread, laneY, cool, out) {
      const fanSpec = FAN_SPECS[u.fan] || FAN_SPECS.med;
      const L = Math.min(u.reach * (0.85 + 0.18 * fanSpec.flow), unitThrowMax(u));
      const vaneDropScale = u.vane === 'high' ? 0.55 : (u.vane === 'direct' ? 1.52 : 1.0);
      let x, y, z;
      if (cool) {
        if (t <= 0.68) {
          const f = t / 0.68;
          const ease = 1 - Math.pow(1 - f, 1.55);
          x = u.dx + L * ease;
          // Coanda curve modulated by vane mode (Alto / Auto / Directo)
          const drop = (0.18 * L * Math.pow(f, 1.35) + 0.32 * f * f) * vaneDropScale;
          y = Math.max(0.55, u.dy - drop + laneY * (0.07 + 0.16 * f));
          const fan = spread * (0.14 + 0.34 * L * ease);
          z = u.dz + fan;
          // Living 6000 fg sweeps smoothly northward into Comedor
          if (u.curlsNorth && spread < 0.28 && f > 0.35) {
            const nf = (f - 0.35) / 0.65;
            z -= nf * nf * (1.85 + Math.abs(Math.min(0, spread)) * 1.95);
          }
        } else {
          // Gentle recirculation curl upward toward upper zone
          const r = (t - 0.68) / 0.32;
          const baseEndY = Math.max(0.60, u.dy - (0.18 * L + 0.32) * vaneDropScale + laneY * 0.22);
          x = u.dx + L * (1 - 0.36 * r * r);
          y = baseEndY + (2.38 - baseEndY) * Math.sin(r * Math.PI * 0.5);
          z = u.dz + spread * (0.14 + 0.34 * L) * (1 - 0.22 * r);
          if (u.curlsNorth && spread < 0.28) {
            z -= (1.85 + Math.abs(Math.min(0, spread)) * 1.95) * (1 + 0.38 * r);
          }
        }
      } else {
        // Heating mode: steeper downward jet toward floor, then rises by thermal buoyancy
        if (t <= 0.54) {
          const f = t / 0.54;
          const ease = 1 - Math.pow(1 - f, 1.45);
          x = u.dx + L * 0.84 * ease;
          const drop = Math.min(1.75, (0.42 * L * Math.pow(f, 1.15) + 0.45 * f) * vaneDropScale);
          y = Math.max(0.35, u.dy - drop + laneY * (0.06 + 0.14 * f));
          z = u.dz + spread * (0.12 + 0.28 * L * ease);
          if (u.curlsNorth && spread < 0.28 && f > 0.35) {
            const nf = (f - 0.35) / 0.65;
            z -= nf * nf * 1.5;
          }
        } else {
          const r = (t - 0.54) / 0.46;
          x = u.dx + L * (0.84 + 0.14 * Math.sin(r * Math.PI) - 0.24 * r * r);
          y = 0.45 + 1.98 * Math.pow(r, 0.78) + laneY * 0.12;
          z = u.dz + spread * (0.12 + 0.32 * L) * (1 + 0.12 * r);
          if (u.curlsNorth && spread < 0.28) {
            z -= 1.5 + 1.8 * r;
          }
        }
      }
      // x/z above are in jet space (x along the throw from u.dx, z across it around u.dz): rotate into the plan
      const [ux, uz] = u.dir || [1, 0];
      const a = x - u.dx, c = z - u.dz;
      x = u.dx + a * ux - c * uz;
      z = u.dz + a * uz + c * ux;
      // Strictly clamp inside room walls so particles never clip into Quincho / exterior
      out[0] = Math.max(unitXMin(u), Math.min(unitXMax(u), x));
      out[1] = Math.max(0.22, Math.min(2.55, y));
      out[2] = Math.max(u.zMin, Math.min(u.zMax, z));
      return out;
    }

    // 6c) Animated 3D Directional Chevron Streamlines (legible even in Top-Down Planta view!)
    const chevronTex = (() => {
      const [c, g] = sheet(128, 32);
      g.clearRect(0, 0, 128, 32);
      g.strokeStyle = 'rgba(255,255,255,0.92)';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const ox of [24, 88]) {
        g.beginPath();
        g.moveTo(ox - 12, 5);
        g.lineTo(ox + 8, 16);
        g.lineTo(ox - 12, 27);
        g.stroke();
      }
      const t = texture(c, true, true);
      t.repeat.set(3.2, 1);
      return t;
    })();
    const streamMatCool = new THREE.MeshBasicMaterial({
      map: chevronTex, color: 0x00d8ff, transparent: true, opacity: 0.72,
      side: THREE.DoubleSide, depthWrite: false,
    });
    const streamMatHeat = new THREE.MeshBasicMaterial({
      map: chevronTex, color: 0xff7838, transparent: true, opacity: 0.76,
      side: THREE.DoubleSide, depthWrite: false,
    });

    function buildRibbonGeo(u, spread, cool) {
      const segs = 22, halfW = 0.085;
      const pos = [], uvs = [], idx = [];
      const pts = [];
      for (let s = 0; s <= segs; s++) pts.push(evalJet(u, s / segs * (cool ? 0.66 : 0.56), spread, 0, cool, [0, 0, 0]));
      // East-blowing units: squeeze the ribbon along the throw so it ends ~0.2 m before the window wall instead of touching the glass
      const xEnd = u.dir ? Infinity : unitXMax(u) - 0.12, xFar = Math.max(...pts.map(p => p[0]));
      const k = xFar > xEnd ? (xEnd - u.dx) / (xFar - u.dx) : 1;
      for (let s = 0; s <= segs; s++) {
        const f = s / segs, pt = pts[s];
        pt[0] = u.dx + (pt[0] - u.dx) * k;
        const w = halfW * (0.55 + 0.9 * Math.sin(f * Math.PI));
        const [ax, az] = u.spot ? [-u.dir[1] * w, u.dir[0] * w] : [0, w];      // across the throw
        pos.push(pt[0] - ax, pt[1], pt[2] - az, pt[0] + ax, pt[1], pt[2] + az);
        uvs.push(f * 1.4, 0, f * 1.4, 1);
        if (s < segs) {
          const a = s * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      return geo;
    }

    const unitRibbons = AC_UNITS.map(u => {
      const gCool = new THREE.Group();
      const gHeat = new THREE.Group();
      const spreads = u.curlsNorth ? [-0.72, -0.18, 0.48] : [-0.62, 0, 0.62];
      for (const sp of spreads) {
        const mc = new THREE.Mesh(buildRibbonGeo(u, sp, true), streamMatCool);
        const mh = new THREE.Mesh(buildRibbonGeo(u, sp, false), streamMatHeat);
        mc.renderOrder = mh.renderOrder = 9;
        gCool.add(mc);
        gHeat.add(mh);
      }
      flowGroup.add(gCool, gHeat);
      return { gCool, gHeat, spreads };
    });
    function rebuildUnitRibbon(uIdx) {
      const u = AC_UNITS[uIdx], rb = unitRibbons[uIdx];
      rb.spreads.forEach((sp, si) => {
        const mc = rb.gCool.children[si], mh = rb.gHeat.children[si];
        if (mc) { mc.geometry.dispose(); mc.geometry = buildRibbonGeo(u, sp, true); }
        if (mh) { mh.geometry.dispose(); mh.geometry = buildRibbonGeo(u, sp, false); }
      });
    }

    // 6d) Floating Live Room Temperature Badges (11 interior rooms)
    const badgeGroup = new THREE.Group();
    hvacGroup.add(badgeGroup);
    const roomBadges = {};
    const BADGE_ROOMS = INT_ROOMS.concat(ROOM_BOUNDS.filter(r => r.key === 'quincho'));   // quincho: heat mode only
    for (const rm of BADGE_ROOMS) {
      const [bc, bg] = sheet(256, 84);
      const bTex = new THREE.CanvasTexture(bc);
      bTex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bTex, transparent: true, depthTest: false, toneMapped: false }));
      sp.layers.set(LABEL_LAYER);                  // sharp in Realista: drawn after the post-processing, like the room tags (05)
      screenLabels.push(sp);
      sp.scale.set(1.52, 0.50, 1);
      sp.position.set((rm.x0 + rm.x1) * 0.5, 2.75, (rm.z0 + rm.z1) * 0.5);
      sp.renderOrder = 14;
      badgeGroup.add(sp);
      roomBadges[rm.key] = { sp, c: bc, g: bg, tex: bTex, lastTxt: '' };
    }
    // Readable from the opening distance: never under BADGE_PX tall on screen (name of about 8 px). The declutter pass
    // (05-rooms-tags.js) sizes each badge for the camera and then hides the ones that would overlap.
    const BADGE_PX = 30, _bp = new THREE.Vector3();
    const fitBadge = sp => {
      const depth = -_bp.setFromMatrixPosition(sp.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
      if (depth <= camera.near) return;
      const h = Math.max(0.50, BADGE_PX * 2 * Math.tan(camera.fov * Math.PI / 360) * depth / canvas.clientHeight);
      sp.scale.set(h * 3.04, h, 1);
      sp.updateMatrixWorld();
    };
    { const items = BADGE_ROOMS.map(rm => Object.assign(spriteLabel(roomBadges[rm.key].sp), { fit: () => fitBadge(roomBadges[rm.key].sp) })); labelSources.push(() => items); }

    function updateRoomBadges() {
      const roofOn = $('roof') && $('roof').checked;
      const yBadge = roofOn ? 3.72 : 2.75, qn = state.floor && state.floor.quincho;
      for (const rm of BADGE_ROOMS) {
        const b = roomBadges[rm.key];
        b.sp.position.y = rm.key === 'quincho' ? (roofOn ? 3.25 : 2.75) : yBadge;
        b.sp.visible = rm.key !== 'quincho' || !!qn;
        if (!b.sp.visible) continue;
        const t = rm.key === 'quincho' ? qn.T : state.roomTemps[rm.key];
        const tTxt = t.toFixed(1).replace('.', ',') + '°C';
        const key = `${tTxt}_${state.mode}`;
        if (b.lastTxt === key) continue;
        b.lastTxt = key;

        const { c, g, tex } = b;
        const W = c.width, HH = c.height, rad = 22;
        g.clearRect(0, 0, W, HH);
        const col = tempToRGB(t, [0, 0, 0]);
        const accent = `rgb(${col[0]},${col[1]},${col[2]})`;

        // Rounded dark glass pill
        g.beginPath();
        g.moveTo(rad, 4); g.lineTo(W - rad, 4); g.quadraticCurveTo(W - 4, 4, W - 4, rad);
        g.lineTo(W - 4, HH - rad); g.quadraticCurveTo(W - 4, HH - 4, W - rad, HH - 4);
        g.lineTo(rad, HH - 4); g.quadraticCurveTo(4, HH - 4, 4, HH - rad);
        g.lineTo(4, rad); g.quadraticCurveTo(4, 4, rad, 4);
        g.closePath();
        g.fillStyle = 'rgba(14, 22, 30, 0.88)';
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = accent;
        g.stroke();

        // Status dot
        g.beginPath();
        g.arc(28, HH / 2, 10, 0, Math.PI * 2);
        g.fillStyle = accent;
        g.fill();

        // Room name + live temperature
        g.fillStyle = '#dce8f2';
        g.font = '600 22px system-ui, "Segoe UI", sans-serif';
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(SHORT_NAME[rm.key] || rm.name, 48, HH / 2 - 14);

        g.fillStyle = '#ffffff';
        g.font = '700 28px system-ui, "Segoe UI", sans-serif';
        g.fillText(tTxt, 48, HH / 2 + 16);

        tex.needsUpdate = true;
      }
    }

    noPick(hvacGroup);

    // ---- 7. Build Upgraded Individual Split AC Control Cards & Diagnostics ----
    const unitHost = $('hvacUnits');
    const unitEls = {};
    AC_UNITS.forEach((u, uIdx) => {
      const card = document.createElement('div');
      card.className = 'hv-unit';

      const top = document.createElement('div');
      top.className = 'hv-unit-top';

      const lbl = document.createElement('label');
      lbl.className = 'hv-unit-name';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = u.on;
      cb.addEventListener('change', () => {
        u.on = cb.checked;
        if (u.on && radRunning() && !state.rad.backup) {   // switching a split on in winter makes just that one a backup
          for (const o of AC_UNITS) o.on = o === u;
          state.rad.backup = true;
        }
        state.preset = '';
        recompute();
      });
      const nameTxt = document.createTextNode(u.label);
      lbl.appendChild(cb);
      lbl.appendChild(nameTxt);

      const meta = document.createElement('span');
      meta.className = 'hv-unit-meta';
      const fg = document.createElement('select');   // the size: the project's first, then the other commercial ones
      fg.className = 'hv-fg';
      fg.title = `Frigorías de ${u.label}`;
      fg.setAttribute('aria-label', fg.title);
      for (const [name, sizes] of [['Proyecto', [u.fg]], ['Probar otro tamaño', FG_SIZES.filter(v => v !== u.fg)]]) {
        const group = document.createElement('optgroup');
        group.label = name;
        group.append(...sizes.map(v => new Option(`${v} fg`, v)));
        fg.appendChild(group);
      }
      fg.value = u.fg;
      fg.addEventListener('change', () => { setSize(u, uIdx, +fg.value); saveUnits(); });
      const pill = document.createElement('span');
      pill.className = 'hv-pill';
      pill.textContent = '23,0°';
      const focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.className = 'hv-focus';
      focusBtn.title = `Ir a ${u.label}`;
      focusBtn.textContent = '🎯';
      focusBtn.addEventListener('click', () => {
        activeRoomKey = u.roomKey;
        if ($('roomJump')) $('roomJump').value = u.roomKey;
        syncRenderBtn();
        jumpToRoom(u.roomKey);
      });
      meta.appendChild(pill);
      meta.appendChild(focusBtn);
      top.appendChild(lbl);
      top.appendChild(meta);

      const ctrl = document.createElement('div');
      ctrl.className = 'hv-unit-ctrl';

      // Individual target temperature stepper (- / 23° / +)
      const stepper = document.createElement('div');
      stepper.className = 'hv-stepper';
      const btnMinus = document.createElement('button');
      btnMinus.type = 'button'; btnMinus.textContent = '−'; btnMinus.title = 'Bajar 0,5 °C';
      const tVal = document.createElement('span');
      tVal.textContent = '23°';
      const btnPlus = document.createElement('button');
      btnPlus.type = 'button'; btnPlus.textContent = '+'; btnPlus.title = 'Subir 0,5 °C';
      btnMinus.addEventListener('click', () => {
        u.targetTemp = Math.max(17, Math.round((u.targetTemp - 0.5) * 2) / 2);
        state.preset = '';
        recompute();
      });
      btnPlus.addEventListener('click', () => {
        u.targetTemp = Math.min(28, Math.round((u.targetTemp + 0.5) * 2) / 2);
        state.preset = '';
        recompute();
      });
      stepper.appendChild(btnMinus);
      stepper.appendChild(tVal);
      stepper.appendChild(btnPlus);

      // Individual fan speed pills (Bajo / Med / Alto / Turbo)
      const fanBox = document.createElement('div');
      fanBox.className = 'hv-fan';
      const fanBtns = {};
      for (const fk of ['low', 'med', 'high', 'turbo']) {
        const fb = document.createElement('button');
        fb.type = 'button';
        fb.textContent = FAN_SPECS[fk].label;
        fb.addEventListener('click', () => {
          u.fan = fk;
          state.preset = '';
          rebuildUnitRibbon(uIdx);
          recompute();
        });
        fanBox.appendChild(fb);
        fanBtns[fk] = fb;
      }

      // Individual vane / swing angle button (Auto / Alto / Directo)
      const vaneBtn = document.createElement('button');
      vaneBtn.type = 'button';
      vaneBtn.className = 'hv-vane';
      vaneBtn.title = 'Cambiar ángulo de aleta / flujo 3D';
      vaneBtn.addEventListener('click', () => {
        const nextIdx = (VANE_ORDER.indexOf(u.vane) + 1) % VANE_ORDER.length;
        u.vane = VANE_ORDER[nextIdx];
        rebuildUnitRibbon(uIdx);
        recompute();
      });

      ctrl.appendChild(stepper);
      ctrl.appendChild(fanBox);
      ctrl.appendChild(vaneBtn);
      ctrl.appendChild(fg);

      const where = document.createElement('div');  // a moved unit: its wall and what is wrong with the place (7c)
      where.className = 'hv-where';
      where.hidden = true;
      const cmp = document.createElement('div');    // a split with another size: what changes against the project's (sizeNote)
      cmp.className = 'hv-where hv-cmp';
      cmp.hidden = true;

      card.appendChild(top);
      card.appendChild(cmp);
      card.appendChild(where);
      card.appendChild(ctrl);
      unitHost.appendChild(card);
      unitEls[u.id] = { row: card, cb, pill, tVal, fanBtns, vaneBtn, nameTxt, focusBtn, where, fg, cmp };
    });

    function fmtT(v) { return v.toFixed(1).replace('.', ',') + ' °C'; }
    const a1 = v => v.toFixed(1).replace('.', ',');
    // The quoted water heater in one line; the recharge time is computed from its useful volume and power
    const dhwTxt = () => { const w = EQUIP.dhw; return `termotanque eléctrico ${w.name} (${w.nominalL} L nominales, ${w.usefulL} L útiles, ${w.watts.toLocaleString('es-AR')} W según la ficha del fabricante): de frío a caliente (+45 °C) en ${hm(dhwHeatMin(w))}`; };
    const fmtKw = w => (w / 1000).toFixed(1).replace('.', ',') + ' kW';
    // Design texts shared with the sanitary plan (33b-agua.js). Every figure comes from radDesign(), nothing is typed.
    // kW to 2 decimals here: the boiler check is decided by a few hundredths.
    const kw2 = v => v.toFixed(2).replace('.', ',') + ' kW';
    // What the design demand is made of: floor emission + what the floor cannot give + loss below the pipes
    const designParts = d => `De eso, ${kw2(d.down / 1000)} se pierden bajo los caños (${d.ins ? 'sobre EPS 50 mm' : 'sin aislación'})`
      + (d.short > 50 ? ` y ${kw2(d.short / 1000)} no los puede entregar la losa (piso al límite de temperatura, en ambientes con mucho vidrio o con poca superficie con caños): esos los cubre un Split de apoyo, no una caldera más grande.` : '.');
    // Is the chosen boiler enough? Compared at the 0,01 kW shown, so the text and its numbers always agree.
    function boilerFit(d) {
      const r2 = v => Math.round(v * 100) / 100, lack = v => kw2(r2(v) - d.boiler);
      const next = d.need > d.boiler ? ` El escalón comercial siguiente sería ${d.need} kW: es una estimación para que la verifique el instalador, no un cambio de equipo.` : '';
      const via = d.short > 50 ? ` De esa demanda, por la losa pasan como mucho ${kw2((d.up + d.down) / 1000)}; el resto lo da el apoyo.` : '';
      if (r2(d.house) > d.boiler) return `los ${d.boiler} kW NO alcanzan a −5,5 °C: la demanda de diseño es ${kw2(d.house)}, faltan ${lack(d.house)} (${kw2(d.margin)} con el margen del 10 %).${next}${via}`;
      if (r2(d.margin) > d.boiler) return `los ${d.boiler} kW cubren la demanda de diseño (${kw2(d.house)}) pero quedan cortos a −5,5 °C con el margen del 10 %: ${kw2(d.margin)}, faltan ${lack(d.margin)}.${next}${via}`;
      // Oversized: more than 1,5 × the demand with margin. Information for the installer, not a verdict on the equipment.
      const over = d.boiler / d.margin;
      return `los ${d.boiler} kW cubren la demanda de diseño con el margen del 10 % (${kw2(d.margin)})`
        + (over > 1.5 ? ` con mucho resto: es ${over.toFixed(1).replace('.', ',')} veces lo estimado. Queda sobredimensionada respecto de esta estimación (dato para el instalador: es de potencia fija, sin regulación, y toma sus ${boilerAmps(EQUIP.boiler).toFixed(1).replace('.', ',')} A por fase cada vez que enciende).` : '.');
    }
    function quinchoFit(d) {
      // House and quincho together against the boiler: with room for both the quincho no longer has to wait for the house
      const q = d.quincho, how = state.rad.closed ? 'cerrado' : 'abierto', both = d.margin + (q.up + q.down) / 1000;
      const pri = both <= d.boiler ? `Casa y quincho juntos piden ${kw2(both)}: entran en los ${d.boiler} kW de la caldera, pueden calentar a la vez.`
        : 'Se calienta solo cuando la casa está satisfecha (válvula de zona con prioridad casa).';
      return q.limited
        ? `El quincho ${how} recibe ${fmtKw(q.up + q.down)} con la ida de ${d.supply} °C que fija la casa (salto ${q.dt} K, piso a ${fmtT(q.tf)}): llevar su piso a 29 °C pediría ${fmtKw(q.upNeed + q.downNeed)} e ida ≈ ${q.supplyNeed} °C. ${pri}`
        : `El quincho ${how} pide ${fmtKw(q.up + q.down)} (piso a ${fmtT(q.tf)}, le alcanza la ida de ${d.supply} °C). ${pri}`;
    }

    // ---- 7a. Radiant floor + boiler block (winter only), built here so shell.html stays untouched ----
    const radBox = document.createElement('div');
    radBox.id = 'hvacRad';
    radBox.hidden = true;
    radBox.innerHTML = `
      <div class="hv-sec"><span>Losa radiante · caldera eléctrica</span><span id="hvacRadSet"></span></div>
      <div class="hv-layers" role="group" aria-label="Opciones de la losa radiante">
        <label><input type="checkbox" data-rad="on"> Losa radiante</label>
        <label><input type="checkbox" data-rad="ins"> EPS 50 mm bajo los caños</label>
        <label><input type="checkbox" data-rad="quincho"> Quincho (zona propia)</label>
        <label><input type="checkbox" data-rad="closed"> Quincho cerrado con vidrio</label>
        <label><input type="checkbox" data-rad="backup"> Splits de apoyo</label>
      </div>
      <div class="hv-kpis">
        <div class="hv-kpi"><small>Pide ahora</small><strong id="hvacRadNow">—</strong></div>
        <div class="hv-kpi"><small>A la tierra</small><strong id="hvacRadDown">—</strong></div>
        <div class="hv-kpi"><small>Diseño −5,5 °C</small><strong id="hvacRadDesign">—</strong></div>
      </div>
      <div class="hv-diag" id="hvacRadNote"></div>`;
    hud.insertBefore(radBox, $('hvacDiag').previousElementSibling);
    for (const cb of radBox.querySelectorAll('[data-rad]')) {
      cb.addEventListener('change', () => {
        state.rad[cb.dataset.rad] = cb.checked;
        if (cb.dataset.rad === 'on' && cb.checked) state.floorOn = true;
        recompute();
      });
    }
    function syncRadBox() {
      const heat = state.mode === 'heat';
      radBox.hidden = !heat;
      if (!heat) return;
      for (const cb of radBox.querySelectorAll('[data-rad]')) {
        cb.checked = state.rad[cb.dataset.rad];
        cb.disabled = cb.dataset.rad !== 'on' && !state.rad.on || (cb.dataset.rad === 'closed' && !state.rad.quincho);
      }
      const fl = state.floor, d = fl ? fl.design : radDesign();
      $('hvacRadSet').textContent = !state.rad.on ? 'apagada' : state.floorOn ? `termostatos ${fmtT(state.setpoint)}` : 'termostatos apagados';
      $('hvacRadNow').textContent = fl ? fmtKw(fl.boil) : '—';
      $('hvacRadDown').textContent = fl ? fmtKw(fl.down + (fl.quincho ? fl.quincho.down : 0)) : '—';
      $('hvacRadDesign').textContent = kw2(d.house);
      const band = `entre ${kw2(radDesign(d.set, 'lo').house)} y ${kw2(radDesign(d.set, 'hi').house)} según U, infiltración y puentes térmicos`;
      $('hvacRadNote').textContent = `Estimación de diseño: a −5,5 °C y ${d.set.toFixed(0)} °C la casa pide ${kw2(d.house)} (${band}). ${designParts(d)}`
        + (d.quincho ? ` ${quinchoFit(d)}` : '')
        + ` Caldera eléctrica ${EQUIP.boiler.name} trifásica 3 × 380 V, ${a1(boilerAmps(EQUIP.boiler))} A por fase (presupuestada, nada comprado todavía; se toma como solo calefacción: a confirmar con el instalador si es solo calefacción): ${boilerFit(d)}`
        + ` Ida ≈ ${d.supply} °C, salto 5 K. Control: central de ${EQUIP.zones} zonas y ${EQUIP.thermostats} termostatos programables para ${Object.keys(d.rooms).length + (d.quincho ? 1 : 0)} ambientes con losa (definir qué ambientes comparte cada uno).`
        + ` Agua caliente: aparte, ${dhwTxt()}.`;
    }

    // What is data, what is assumed and what is illustrative (listed in the HUD's "Supuestos y normas")
    $('hvacNotes').innerHTML = [
      'Estimación: un nodo de aire por ambiente y balance casi estacionario (media del día + la hora elegida amortiguada por la masa, método de admitancia CIBSE). No es una simulación hora a hora: con los equipos apagados muestra hacia dónde deriva cada ambiente, no cuánto tarda.',
      'Día de diseño: ESTIMACIÓN sin fuente normativa todavía (falta tomarlo de IRAM 11603 o de percentiles SMN): verano 24–36 °C, invierno 1,5–9 °C, con cielo despejado todo el día, también en invierno (las ganancias de sol de invierno son optimistas).',
      'Suelo: estimación a partir de las normales SMN 1991–2020 de Córdoba Aero llevadas a la altura de la casa (IRAM 11603 A.1.2), acoplamiento ISO 13370 con conductividad del terreno supuesta (2,0 W/mK).',
      'Envolvente según contrato (método IRAM 11601 + ensayo INTI para los montantes): muro U 0,51 · techo U 0,74 en verano y 0,83 en invierno · DVH claro Uw 2,5–2,9 · chapa negra α 0,95 (IRAM 11605, Anexo B). Tabiques interiores U 0,7: supuesto, no están en el contrato.',
      'Techo: vigas reticuladas, barrera de vapor y viento, OSB, lana de vidrio con aluminio, perfil omega, chapa y placas de yeso. Supuesto a confirmar con el constructor: lana de 80 mm apoyada sobre el cielorraso y aluminio hacia abajo; el perfil omega no suma aislación en la cuenta. Si la lana va aplastada entre el OSB y la chapa, el techo aísla menos que lo calculado.',
      'Supuestos sin ensayo ni cálculo: infiltración 0,5 renovaciones/h · ganancias internas fijas por ambiente (personas, cocina y PCs: 70 a 770 W) · sombras fijas sobre PV2, PV1, V3 y V2 (factor 0,45 / 0,32 / 0,25 / 0,55, iguales a toda hora; árboles y sierras no cuentan) · sin puentes térmicos lineales (jambas, dinteles, encuentro platea-muro) en el valor central · vidrios sin corrección por ángulo de incidencia · cortinas y parasoles no modelados.',
      'Rangos (número chico bajo cada valor; anchos supuestos): U ±10 %, infiltración 0,3–0,8 renovaciones/h, puentes térmicos lineales ΔU 0–0,10 W/m²K (EN 12831-1, Anexo B) y, en invierno, día nublado sin sol en el extremo alto.',
      'Losa radiante: superficie con caños de cada ambiente (según los muebles dibujados), emisión por paso de caño (6,9 / 6,0 / 5,2 W/m²K con caños cada 10 / 15 / 20 cm): valores típicos supuestos, no el cálculo EN 1264 de un fabricante. Margen de caldera del 10 %: criterio de este visor.',
      `Caldera y termotanque: los del presupuesto del instalador (nada comprado todavía, a confirmar). Caldera ${EQUIP.boiler.name} / ${EQUIP.boiler.kcal.toLocaleString('es-AR')} kcal/h, 3 × 380 V, potencia fija: datos del manual del fabricante (flowing.com.ar). El presupuesto dice «s/cal.»: se toma como solo calefacción (modelo SC del fabricante), a confirmar con el instalador. Termotanque ${EQUIP.dhw.name}: datos de la ficha y el manual del fabricante (ariston.com). Rendimiento 99 % y bomba de 45 W: supuestos.`,
      'Quincho: techo con el mismo U que la casa, muros y ganancias desde Comedor y Baño de Servicio estimados sobre el plano, viento de 1,5 m/s con el lado abierto: supuestos.',
      'Splits: COP 3,3 en frío y 3,7 en calor a plena carga, mejor a carga parcial: estimación, no la etiqueta IRAM 62406 del equipo real. La capacidad en calor no descuenta el frío exterior ni el descongelamiento.',
      'Lugar de los splits («✋ Editar ubicaciones»): la capacidad se cuenta en el ambiente donde está cada uno. Los avisos comparan con manuales de fabricantes (Midea Split 8000: 12 cm libres a cada lado, 15 cm arriba y 2,3 m al piso; Daikin FTXG: 5 y 3 cm); 1 m libre delante, chorro hacia la cama y 1,5 m a los asientos: criterio de este visor. Con el cielorraso a 2,60 m los 15 cm y los 2,3 m no entran juntos: confirmar con el manual del equipo elegido.',
      'Frigorías de cada split (la lista de su tarjeta): la comparación resuelve el mismo momento dos veces, con los tamaños del proyecto y con los elegidos, sin cambiar nada más. Caudal y alcance del chorro según el tamaño: estimación entre los dos equipos del proyecto. Menos del 30 % de carga como «le sobra capacidad»: criterio de este visor.',
      'Energía/día: la del día de diseño con los equipos como están ahora (casa, sin la zona quincho). Es un techo de referencia, no el consumo de un día real.',
      'Mapa de piso: la temperatura de cada ambiente sale del balance; las manchas (sol en el piso, anafe, PCs, vidrios, chorro del split) son detalle ilustrativo, no un cálculo celda por celda.',
    ].map(t => `<li>${t}</li>`).join('');

    function applyPreset(name) {
      state.preset = name;
      const cool = state.mode === 'cool';
      if (name === 'all') {
        const t = cool ? 23.0 : 22.0;
        state.setpoint = t;
        for (const u of AC_UNITS) { u.on = true; u.targetTemp = t; u.fan = 'med'; u.vane = 'auto'; }
      } else if (name === 'day') {
        const t = cool ? 23.0 : 22.0;
        state.setpoint = t;
        for (const u of AC_UNITS) {
          u.on = u.roomKey !== 'dormitorio';
          u.targetTemp = u.roomKey === 'oficina2' && cool ? 21.5 : t;
          u.fan = OPEN_PLAN.includes(u.roomKey) ? 'high' : 'med';
          u.vane = 'auto';
        }
      } else if (name === 'night') {
        const t = cool ? 22.0 : 20.5;
        state.setpoint = t;
        for (const u of AC_UNITS) {
          u.on = u.roomKey === 'dormitorio';
          u.targetTemp = t;
          u.fan = 'low';
          u.vane = 'high';
        }
      } else if (name === 'eco') {
        const t = cool ? 24.5 : 20.0;
        state.setpoint = t;
        for (const u of AC_UNITS) { u.on = true; u.targetTemp = t; u.fan = 'low'; u.vane = 'auto'; }
      } else if (name === 'off') {
        for (const u of AC_UNITS) { u.on = false; }
      }
      state.floorOn = name !== 'off';                    // in winter the presets drive the floor thermostats
      for (let i = 0; i < AC_UNITS.length; i++) rebuildUnitRibbon(i);
      recompute();
    }

    function updateDiagnostics() {
      const host = $('hvacDiag');
      const items = [];
      const cool = state.mode === 'cool';
      const rt = state.roomTemps;
      const isWestSun = sunHour >= 13.5 && sunHour <= 19.5;
      const hasUnit = k => AC_UNITS.some(u => u.roomKey === k);
      const openU = AC_UNITS.find(u => OPEN_PLAN.includes(u.roomKey)), openTxt = openU && (openU.roomKey === 'estar' ? 'Living' : openU.label);
      const lost = lostRooms(), ajar = DOORS.find(d => d.ext && d.open);
      if (ajar) items.push({ cls: 'warn', txt: `${ajar.type === 'P1' ? 'Puerta principal' : 'Puerta exterior'} abierta: entra aire de afuera y todo lo de abajo lo sufre → cerrarla.` });
      if (cool || !radRunning() || state.rad.backup) for (const l of lost) {
        const t = rt[l.key], bad = cool ? t > 26.5 : t < 18.5;
        items.push({ cls: !bad ? 'ok' : cool ? (t > 28.5 ? 'crit' : 'warn') : 'cold',
          txt: `${l.name} (${fmtT(t)}): quedó sin split, el suyo está ahora en ${l.now}${bad ? ' → traer otro equipo, o dejar su puerta abierta hacia un ambiente con aire' : '; a esta hora se mantiene igual'}.` });
      }

      if (cool) {
        if (openU && openU.on && rt.cocina > 26.5) {
          items.push({
            cls: rt.cocina > 28.5 ? 'crit' : 'warn',
            txt: `Cocina (${fmtT(rt.cocina)}): carga de cocción y distancia al Split ${openTxt} → subir ventilación del ${openTxt} a Alto/Turbo.`,
          });
        }
        if (openU && openU.on && rt.comedor > 26.0) {
          items.push({
            cls: rt.comedor > 28.0 ? 'crit' : 'warn',
            txt: isWestSun
              ? `Comedor (${fmtT(rt.comedor)}): fuerte sol del Oeste del plano (Noroeste real) por PV1 (9 m²) → cortina o parasol exterior (no modelados) o Split ${openTxt} en Alto.`
              : `Comedor (${fmtT(rt.comedor)}): gran volumen abierto → mantener Split ${openTxt} (${openU.fg} fg) encendido.`,
          });
        }
        const u2 = AC_UNITS.find(x => x.roomKey === 'oficina2');
        if (u2 && rt.oficina2 > 26.5) {
          const u = u2;
          items.push({
            cls: rt.oficina2 > 28.5 ? 'crit' : 'warn',
            txt: u.on
              ? `Of. Walter (${fmtT(rt.oficina2)}): alta carga PC/PS5 (~${INTERNAL_W.oficina2} W) → bajar setpoint individual a 21 °C o modo Alto.`
              : `Of. Walter (${fmtT(rt.oficina2)}): PC/PS5 (~${INTERNAL_W.oficina2} W) sin Split activo → encender equipo ${u.fg} fg.`,
          });
        }
        if (rt.lavadero > 26.8 && !hasUnit('lavadero')) {
          items.push({
            cls: 'warn',
            txt: `Lavadero (${fmtT(rt.lavadero)}): ambiente de servicio sin climatización directa (ventilación pasiva).`,
          });
        }
        const vestHot = Math.max(...['vestidor', 'bano_ppal'].filter(k => !hasUnit(k)).map(k => rt[k]));
        if (vestHot > 26.8 && hasUnit('dormitorio')) {
          items.push({
            cls: vestHot > 28.5 ? 'crit' : 'warn',
            txt: `Vestidor / Baño Ppal. (${fmtT(vestHot)}): intercambio térmico indirecto desde Dormitorio Principal.`,
          });
        }
        for (const u of AC_UNITS) {
          if (!u.on && u.roomKey !== 'oficina2' && rt[u.roomKey] > 26.5) {
            items.push({
              cls: rt[u.roomKey] > 28.5 ? 'crit' : 'warn',
              txt: `${u.label} (${fmtT(rt[u.roomKey])}): equipo apagado.`,
            });
          }
        }
        if (!items.length) {
          items.push({ cls: 'ok', txt: 'Confort térmico homogéneo en los ambientes principales (≤ 26,5 °C).' });
        }
      } else if (radRunning()) {
        // Winter with the radiant floor: rooms the floor cannot hold, overheating from sun + screed inertia, quincho, EPS
        const fl = state.floor, set = state.setpoint;
        if (!state.floorOn) items.push({ cls: 'warn', txt: 'Losa apagada: el contrapiso sigue entregando el calor guardado durante horas mientras la casa se enfría.' });
        if (fl && !state.rad.ins) items.push({ cls: 'crit', txt: `Sin aislación bajo los caños: ${fmtKw(fl.down)} se van a la tierra (${Math.round(100 * fl.down / Math.max(1, fl.up + fl.down))} % de lo que entrega la losa) → EPS 50 mm y banda perimetral.` });
        const cold = INT_ROOMS.filter(r => rt[r.key] < set - 1).sort((a, b) => rt[a.key] - rt[b.key]);
        for (const rm of cold.slice(0, 2)) {
          const atMax = fl && fl.tf[rm.key] >= floorMax(rm.key, set) - 0.05;
          items.push({ cls: rt[rm.key] < set - 3 ? 'cold' : 'warn', txt: `${SHORT_NAME[rm.key]} (${fmtT(rt[rm.key])}): ` + (atMax
            ? `piso al límite (${fmtT(fl.tf[rm.key])}): poca superficie con caños para su pérdida → Split de apoyo o DVH de baja emisividad.`
            : 'la losa sigue solo en parte la helada de la noche (inercia) → termostato con sonda exterior, sin cortes nocturnos.') });
        }
        const qn = fl && fl.quincho;
        if (qn) items.push({ cls: state.rad.closed ? 'ok' : 'warn', txt: state.rad.closed
          ? `Quincho cerrado: aire ${fmtT(qn.T)} con el piso a ${fmtT(qn.tf)} (${fmtKw(qn.up)}).`
          : `Quincho abierto: la losa da ${fmtKw(qn.up)} con el piso a ${fmtT(qn.tf)} y el aire queda en ${fmtT(qn.T)} (sensación ≈ ${fmtT(qn.top)}): piso tibio, no 20 °C → cerrarlo con vidrio o prender su zona solo al usarlo.` });
        const hot = INT_ROOMS.filter(r => rt[r.key] > set + 1.5).sort((a, b) => rt[b.key] - rt[a.key]);
        if (hot.length) items.push({ cls: 'warn', txt: `${SHORT_NAME[hot[0].key]} (${fmtT(rt[hot[0].key])}): sol + inercia: con el termostato cortado la losa sigue entregando calor → cortinas, o curva climática que baje la ida los días de sol.` });
        if (!items.length) items.push({ cls: 'ok', txt: `Losa radiante: todos los ambientes a ±1 °C del termostato (${fmtT(set)}).` });
      } else {
        // Winter heating diagnostics
        const coldRooms = INT_ROOMS.filter(r => rt[r.key] < 18.5 && !lost.some(l => l.key === r.key)).sort((a, b) => rt[a.key] - rt[b.key]);
        if (coldRooms.length) {
          for (const rm of coldRooms.slice(0, 4)) {
            const u = AC_UNITS.find(x => x.roomKey === rm.key);
            const cls = rt[rm.key] < 15.5 ? 'cold' : 'warn';
            let tip = 'sin Split directo';
            if (u && !u.on) tip = 'equipo apagado';
            else if (u) tip = 'el split no alcanza';
            else if (rm.key === 'comedor') tip = 'pérdida térmica en doble PV1 (cerrar cortinas pesadas)';
            else if (rm.key === 'vestidor' || rm.key === 'bano_ppal') tip = 'aporte térmico indirecto desde Dormitorio';
            else if (rm.key === 'lavadero' || rm.key === 'bano_serv') tip = 'ambiente de servicio sin climatización activa';
            items.push({ cls, txt: `${SHORT_NAME[rm.key]} (${fmtT(rt[rm.key])}): ${tip}.` });
          }
        } else if (!items.length) {
          items.push({ cls: 'ok', txt: 'Calefacción equilibrada en toda la planta (≥ 18,5 °C).' });
        }
      }

      host.innerHTML = '';
      for (const it of items.slice(0, radRunning() ? 5 : 4)) {
        const div = document.createElement('div');
        div.className = 'hv-diag-item';
        const dot = document.createElement('span');
        dot.className = 'hv-dot ' + it.cls;
        const sp = document.createElement('span');
        sp.textContent = it.txt;
        div.appendChild(dot);
        div.appendChild(sp);
        host.appendChild(div);
      }
    }

    // A split with another size against the project's one, all the rest as it is now (state.base, solved by recompute)
    function sizeNote(u) {
      if (!resized(u)) return '';
      const mine = l => l.id === u.id, now = (state.unitLoad || []).find(mine), was = state.base && state.base.load.find(mine), head = `El proyecto prevé ${homeFg(u)} fg`;
      if (!unitOn(u) || !now || !was) return `${head} · equipo apagado: prendelo para comparar`;
      const diff = (v, dec) => { const t = Math.abs(v).toFixed(dec).replace('.', ','); return +t.replace(',', '.') ? (v > 0 ? '+' : '−') + t : 'igual'; };
      const pct = l => Math.round(100 * l.q / l.cap), t = state.roomTemps, off = t[u.roomKey] - u.targetTemp, cool = state.mode === 'cool';
      const out = [`${head}. Con ${u.fg} fg:`,
        `🌡 ${servedBy(u).map(k => `${SHORT_NAME[k]} ${fmtT(t[k])} (${diff(t[k] - state.base.temps[k], 1)})`).join(' · ')}`,
        `⚡ ${now.kw.toFixed(2).replace('.', ',')} kW (${diff(now.kw - was.kw, 2)}) · trabaja al ${pct(now)} % (antes ${pct(was)} %)`];
      if (pct(now) >= 98 && (cool ? off : -off) > 0.3) out.push(`⚠ Al máximo y no llega a los ${u.targetTemp.toFixed(1).replace('.0', '').replace('.', ',')} °C pedidos`);
      else if (u.fg > homeFg(u) && pct(now) < 30) out.push(`⚠ A esta hora le sobra capacidad: corta y arranca seguido${cool ? ', y seca menos el aire' : ''}`);
      return out.join('\n');
    }

    function syncHudUI() {
      const cool = state.mode === 'cool';
      hud.classList.toggle('heat-mode', !cool);
      btnToggle.classList.toggle('on', state.active);
      btnToggle.classList.toggle('heat', state.active && !cool);
      btnToggle.setAttribute('aria-pressed', state.active ? 'true' : 'false');
      btnToggle.textContent = state.active
        ? (cool ? '❄️ Aires AC: ON' : '🔥 Calefacción: ON')
        : '❄️ Aires AC';

      $('hvacTitle').textContent = cool ? '❄️ Control Aires Inverter' : radRunning() ? '🔥 Losa radiante + caldera' : '🔥 Calefacción Inverter';
      const day = state.mode === 'cool' ? 'summer' : 'winter';       // the panel solves a design day: said when the scene is in another season
      $('hvacSub').textContent = `Ext. ${fmtT(state.extTemp)} · Sol ${fmtHour(sunHour)}${season === day ? '' : day === 'summer' ? ' · día de verano' : ' · día de invierno'}`;
      $('hvacSet').value = state.setpoint;
      $('hvacSetTxt').textContent = `${state.setpoint.toFixed(1).replace('.0', '').replace('.', ',')} °C`;

      for (const b of hud.querySelectorAll('[data-hvmode]')) {
        b.classList.toggle('on', b.dataset.hvmode === state.mode);
      }
      for (const b of hud.querySelectorAll('[data-hvpreset]')) {
        b.classList.toggle('on', !!state.preset && b.dataset.hvpreset === state.preset);
      }

      let onCnt = 0;
      for (const u of AC_UNITS) {
        if (unitOn(u)) onCnt++;
        const el = unitEls[u.id];
        el.cb.checked = unitOn(u);
        el.row.classList.toggle('off', !unitOn(u));
        const rT = state.roomTemps[u.roomKey] ?? u.targetTemp;
        el.pill.textContent = rT.toFixed(1).replace('.', ',') + '°';
        el.pill.style.background = rgbCss(rT);
        el.tVal.textContent = u.targetTemp.toFixed(1).replace('.0', '').replace('.', ',') + '°';
        for (const [fk, fb] of Object.entries(el.fanBtns)) {
          fb.classList.toggle('on', fk === u.fan);
        }
        el.vaneBtn.textContent = VANE_LABELS[u.vane] || '↕ Auto';
        el.cmp.textContent = sizeNote(u);
        el.cmp.hidden = !el.cmp.textContent;
      }
      $('hvacActiveCnt').textContent = `${onCnt} / ${AC_UNITS.length} ON`;
      $('hvacUnitsTitle').textContent = radRunning() ? 'Splits de apoyo (opcional)' : 'Control Individual · 4 Splits';
      $('hvacAvg').textContent = fmtT(state.avgTemp);
      $('hvacPower').textContent = `~${state.estKw.toFixed(1).replace('.', ',')} kW`;
      if ($('hvacFgActive')) $('hvacFgActive').textContent = state.floor ? `caldera ${state.floor.design.boiler} kW`
        : state.activeFg ? `${(state.activeFg / 1000).toFixed(1).replace('.0', '').replace('.', ',')}k fg` : '0 fg';

      // Design-day energy with its band, envelope loss and IRAM 11605 levels
      const [dLo, dMid, dHi] = state.dayKwh, f0 = v => v.toFixed(0);
      $('hvacDay').innerHTML = `~${f0(dMid)} kWh<em>${f0(dLo)}–${f0(dHi)}</em>`;
      // Envelope loss of this season: the roof's U follows the heat flow (summer U_ROOF.cool; radDesign is the winter design)
      const ua = sk => cool ? buildNetwork('cool', false, SENS[sk]).rooms.reduce((s, n) => s + n.gEnv + n.gRoof, 0) : radDesign(22, sk).ua;
      $('hvacUa').innerHTML = `${f0(ua('mid'))} W/K<em>${f0(ua('lo'))}–${f0(ua('hi'))}</em>`;
      $('hvacNorm').textContent = cool
        ? `Verano · muro U ${U_WALL.toFixed(2).replace('.', ',')}: nivel B (A pide ≤ 0,50) · techo U ${U_ROOF.cool.toFixed(2).replace('.', ',')} bajo chapa negra (α ${ALPHA_ROOF.toFixed(2).replace('.', ',')}): no alcanza ningún nivel (C corregido por color pide ≤ 0,58–0,61; sin corregir, ≤ 0,76).`
        : `Invierno (t. de diseño −5,5 °C) · muro U ${U_WALL.toFixed(2).replace('.', ',')}: nivel B (≤ 0,81) · techo U ${U_ROOF.heat.toFixed(2).replace('.', ',')}: nivel C (≤ 1,00).`;

      // Sync 3D layer visibility
      hmMesh.visible = state.showMap;
      flowGroup.visible = state.showFlow;
      badgeGroup.visible = state.showBadges;
      for (let i = 0; i < AC_UNITS.length; i++) {
        unitRibbons[i].gCool.visible = unitOn(AC_UNITS[i]) && cool;
        unitRibbons[i].gHeat.visible = unitOn(AC_UNITS[i]) && !cool;
      }
      syncRadBox();

      updateRoomBadges();
      updateDiagnostics();
    }

    // With another size on some split, this same moment is solved first with the project's sizes: what sizeNote compares with
    function solveBase() {
      state.base = null;
      if (!AC_UNITS.some(resized)) return;
      const keep = AC_UNITS.map(u => u.fg);
      AC_UNITS.forEach((u, i) => setSize(u, i, HOME[i].fg));
      solveThermalField();
      state.base = { temps: { ...state.roomTemps }, load: state.unitLoad };
      AC_UNITS.forEach((u, i) => setSize(u, i, keep[i]));
    }

    function recompute() {
      stillDirty = true;
      solveBase();
      solveThermalField();
      paintHeatmap(0);
      syncHudUI();
      if (state.active) render();
    }

    // ---- 7b. Doors: interior doors start open (the jets' design assumption), the main door closed ----
    const roomKeyAt = (x, z) => { const r = INT_ROOMS.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1); return r ? r.key : ''; };
    for (const dr of DOORS) {
      const [ox, oz, ow, od] = D.openings[dr.idx], cx = ox + ow / 2, cz = oz + od / 2, ax = ow > od;
      const sides = [-1, 1].map(sg => roomKeyAt(cx + (ax ? 0 : sg * 0.45), cz + (ax ? sg * 0.45 : 0)));
      const nm = k => SHORT_NAME[k] || k || 'Exterior';
      dr.label = `${dr.type} · ${dr.ext ? nm(sides[0] || sides[1]) + ' ↔ Exterior' : nm(sides[0]) + ' ↔ ' + nm(sides[1])}`;
      const score = k => (k ? 1 : 0) + (k && k !== 'pasillo' ? 1 : 0);   // swing into a room, never into the hallway or outside
      dr.swing = score(sides[1]) >= score(sides[0]) ? 1 : -1;
      dr.leaf = DOOR_LEAVES.find(l => l.idx === dr.idx) || null;
    }
    // The 3D leaves show the door state only while this panel is active; otherwise the house keeps its closed-door look.
    function applyDoor(dr) {
      if (!dr.ext) for (const k of dr.cells) cellType[k] = dr.open ? 3 : 5;
      if (dr.leaf) dr.leaf.pivot.rotation.y = state.active && dr.open ? (dr.leaf.alongX ? -dr.swing : dr.swing) * 1.48 : 0;
    }
    function syncDoorLeaves() {
      for (const dr of DOORS) applyDoor(dr);
      renderer.shadowMap.needsUpdate = true;
    }
    function doorsChanged() {
      $('hvacDoorCnt').textContent = `${DOORS.filter(d => d.open).length}/${DOORS.length} abiertas`;
      renderer.shadowMap.needsUpdate = true;
      recompute();
    }
    const doorHost = $('hvacDoors');
    for (const dr of DOORS) {
      const lb = document.createElement('label');
      dr.cb = document.createElement('input');
      dr.cb.type = 'checkbox';
      dr.cb.checked = dr.open;
      dr.cb.addEventListener('change', () => { dr.open = dr.cb.checked; applyDoor(dr); doorsChanged(); });
      lb.append(dr.cb, ' ' + dr.label);
      doorHost.appendChild(lb);
    }
    for (const [id, open] of [['hvacDoorsOpen', true], ['hvacDoorsClose', false]]) {
      $(id).addEventListener('click', () => {
        for (const dr of DOORS) { dr.open = open; dr.cb.checked = open; applyDoor(dr); }
        doorsChanged();
      });
    }
    $('hvacDoorCnt').textContent = `${DOORS.filter(d => d.open).length}/${DOORS.length} abiertas`;

    // ---- 7c. Moving the splits (placeTool, 29c-place.js): notices about the place, the 3D body and the texts that name it ----
    // Free space around an indoor unit, makers' manuals read 2026-12-22: Midea «Acondicionador de aire Split 8000» (MSAUC-36H,
    // midea.com, Argentina) and «Silk Inverter»: 12 cm each side, 15 cm above, 2,3 m to the floor, 1 m to a TV, away from
    // curtains, steam and anything that blocks the air; capacity rated with 5 m of pipe, 25 m at most (under 15.000 BTU/h and
    // the 36H), hole 5-7 mm lower outside so it drains. Daikin FTXG-L: 5 cm each side, 3 cm above, 1 m to a TV. The other limits
    // are this viewer's own criterion. Notices never stop a place: only the wall, the room and another split do (fits).
    const FREE = { side: 0.12, tv: 1, front: 1, seat: 1.5, bed: 0.4 };       // m; bed: share of the jet left at the pillows
    const WALL = { north: 'Sur', south: 'Norte', east: 'Oeste', west: 'Este' };
    const bodies = Object.fromEntries(realView.children.filter(o => o.userData.ac).map(g => [g.userData.ac.id, { g, put: g.userData.ac.put, home: { ...g.userData.info } }]));
    const num1 = v => v.toFixed(1).replace('.', ','), gapTxt = v => (v < 0.995 ? `${Math.max(0, Math.round(v * 100))} cm` : `${num1(v)} m`);
    const roomName = k => ROOM_MAP[k].name;

    // What stands in the rooms, as boxes in plan metres: { name, x0, x1, y0, y1, z0, z1 }; name '' for the tiles on a wall
    let things = null;
    function roomThings() {
      if (things) return things;
      things = [];
      const o = world.position, b = new THREE.Box3(), m4 = new THREE.Matrix4(), skip = new Set([...Object.values(bodies).map(q => q.g), ...openingMeshes]);
      const add = (mesh, mat, name) => {
        b.copy(mesh.geometry.boundingBox).applyMatrix4(mat);
        if (b.max.y - o.y > 0 && b.min.y - o.y < H) things.push({ name, x0: b.min.x - o.x, x1: b.max.x - o.x, y0: b.min.y - o.y, y1: b.max.y - o.y, z0: b.min.z - o.z, z1: b.max.z - o.z });
      };
      world.updateMatrixWorld(true);
      (function walk(parent, name, decor) {
        for (const c of parent.children) {
          const wall = c.userData.isWall;
          if (skip.has(c) || !(c.visible || wall)) continue;               // walls may be hidden right now ("Muros")
          const n = c.userData.info ? c.userData.info.name : name, d = decor || c.userData.noPick;
          if (c.isMesh && (wall || (n && !d))) {
            if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
            if (c.isInstancedMesh) for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m4); add(c, m4.premultiply(c.matrixWorld), n); }
            else add(c, c.matrixWorld, n);
          }
          walk(c, n, d);
        }
      })(realView, '', false);
      return things;
    }
    // A box as a unit at p looking to `face` sees it: a0..a1 along its wall from its centre, f0..f1 out of the wall
    function seen(p, face, b) {
      const [nx, nz] = NORMAL[face];
      return nx ? { a0: b.z0 - p.z, a1: b.z1 - p.z, f0: nx > 0 ? b.x0 - p.x : p.x - b.x1, f1: nx > 0 ? b.x1 - p.x : p.x - b.x0 }
        : { a0: b.x0 - p.x, a1: b.x1 - p.x, f0: nz > 0 ? b.z0 - p.z : p.z - b.z1, f1: nz > 0 ? b.z1 - p.z : p.z - b.z0 };
    }
    const isSkin = (b, s) => (!b.name || /^Panel/.test(b.name)) && s.f1 < 0.06;
    // Tiles or a wood panel on the wall: the unit goes on top of them
    function cladding(u, spot) {
      let off = 0;
      for (const b of roomThings()) {
        const s = seen(spot, spot.face, b);
        if (isSkin(b, s) && s.f1 > 0 && s.a1 > -u.w / 2 && s.a0 < u.w / 2 && b.y1 > u.y0 && b.y0 < u.y0 + u.h) off = Math.max(off, s.f1);
      }
      return off;
    }
    const bodyRect = (p, face, u) => {
      const [nx, nz] = NORMAL[face], hw = u.w / 2;
      return nx ? [Math.min(p.x, p.x + nx * u.d), Math.max(p.x, p.x + nx * u.d), p.z - hw, p.z + hw] : [p.x - hw, p.x + hw, Math.min(p.z, p.z + nz * u.d), Math.max(p.z, p.z + nz * u.d)];
    };
    // An interior room, and not on another split
    const fits = (u, p, face, room) => {
      if (!ROOM_MAP[room]) return false;
      const a = bodyRect(p, face, u);
      return !AC_UNITS.some(o => { const b = o !== u && bodyRect(o, faceOf(o), o); return b && a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2]; });
    };
    const lostRooms = () => HOME.map((h, i) => ({ key: h.roomKey, name: roomName(h.roomKey), now: roomName(AC_UNITS[i].roomKey) }))
      .filter(l => !AC_UNITS.some(u => servedBy(u).includes(l.key)));
    // Free wall at each side of the unit up to the room's corners: [towards North or West, towards South or East]
    const sideGaps = u => { const q = airBox(u), c = u.dir && u.dir[0] === 0 ? [u.x - q.x0, q.x1 - u.x] : [u.z - q.z0, q.z1 - u.z]; return c.map(v => v - u.w / 2); };

    function placeWarnings(u) {
      const face = faceOf(u), W = u.w / 2, top = u.y0 + u.h, out = [], best = {}, L = Math.min(u.reach * 1.04, unitThrowMax(u));
      const note = (kind, dist, name) => { if (!best[kind] || dist < best[kind][0]) best[kind] = [dist, name]; };
      const whole = {};                            // beds, seats and screens: the box of the whole piece
      for (const b of roomThings()) {
        if (!b.name) continue;
        const s = seen(u, face, b);
        if (isSkin(b, s)) continue;
        const name = b.name.split(/ \(| · |: /)[0], beside = Math.max(s.a0 - W, -W - s.a1), level = b.y1 > u.y0 + 0.01 && b.y0 < top - 0.01, front = s.f0 - u.d;
        if (/^(Cama|Sof|Sill[óa]n|Silla Ergon|Smart TV)/.test(b.name)) {
          const q = whole[name] = whole[name] || { ...b };
          for (const k of ['x', 'y', 'z']) { q[k + '0'] = Math.min(q[k + '0'], b[k + '0']); q[k + '1'] = Math.max(q[k + '1'], b[k + '1']); }
          continue;
        }
        if (/^Cortin/.test(b.name) && beside < 0.1 && s.f0 < 0.35 && s.f1 > 0 && b.y1 > u.y0 - 0.15 && b.y0 < top) note('curtain', 0, name);
        else if (level && beside < -0.01 && front < -0.01 && s.f1 > 0.01) note('hit', 0, name);
        else if (level && beside < FREE.side && beside > -0.01 && front < 0 && s.f1 > 0.02) note('side', beside, name);
        else if (beside < -0.05 && front > -0.02 && front < FREE.front && b.y1 > u.y0 - 0.2 && b.y0 < top) note('front', front, name);
        else if (beside < -0.05 && b.y1 <= u.y0 + 0.01 && b.y1 > u.y0 - 0.5 && s.f0 < u.d && s.f1 > u.d + 0.1) note('over', u.y0 - b.y1, name);
      }
      if (best.hit) out.push(`choca con «${best.hit[1]}»`);
      if (best.curtain) out.push(`pegado a «${best.curtain[1]}»: la tela tapa el chorro`);
      if (best.over) out.push(`arriba de «${best.over[1]}»: el mueble corta la salida de aire`);
      if (best.front) out.push(`«${best.front[1]}» a ${gapTxt(best.front[0])} por delante: frena el chorro`);
      const gap = Math.min(...sideGaps(u));
      if (gap < FREE.side) note('side', gap, 'la esquina');
      if (best.side) out.push(`a ${gapTxt(best.side[0])} de ${best.side[1] === 'la esquina' ? 'la esquina' : `«${best.side[1]}»`}: los manuales piden entre 5 y 12 cm libres a cada lado`);
      if (unitThrowMax(u) + 0.11 < FREE.front) out.push(`pared de enfrente a ${gapTxt(unitThrowMax(u) + 0.11)}: el chorro rebota`);
      if (/^bano/.test(u.roomKey)) out.push('es un baño: los manuales piden lugares sin vapor');
      const [ux, uz] = u.dir || [1, 0];
      for (const [name, b] of Object.entries(whole)) {
        const s = seen(u, face, b), beside = Math.max(s.a0 - W, -W - s.a1), room = roomAtPlan((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
        if (!room || !servedBy(u).includes(room.key)) continue;
        if (/^Smart/.test(name)) {
          const d = Math.hypot(Math.max(0, beside), Math.max(0, u.y0 - b.y1, b.y0 - top), Math.max(0, s.f0 - u.d));
          if (d < FREE.tv) out.push(`a ${gapTxt(d)} de la TV: los manuales piden 1 m`);
        } else if (/^Cama/.test(name)) {
          // The pillows: the 0,65 m of the bed at its end nearest to a wall
          const ends = [[b.x0 - room.x0, 'x1', b.x0 + 0.65], [room.x1 - b.x1, 'x0', b.x1 - 0.65], [b.z0 - room.z0, 'z1', b.z0 + 0.65], [room.z1 - b.z1, 'z0', b.z1 - 0.65]].sort((p, q) => p[0] - q[0]);
          const h = { ...b, [ends[0][1]]: ends[0][2] }, k = seen(u, face, h);
          let jet = 0;
          for (const x of [h.x0, (h.x0 + h.x1) / 2, h.x1]) for (const z of [h.z0, (h.z0 + h.z1) / 2, h.z1]) {
            const along = (x - u.dx) * ux + (z - u.dz) * uz, across = (z - u.dz) * ux - (x - u.dx) * uz;
            if (along > 0.5) jet = Math.max(jet, Math.exp(-0.5 * (across / (0.6 + 0.48 * along)) ** 2 - along / (L * 0.95)));   // the solver's jet (5b)
          }
          if (Math.max(k.a0 - W, -W - k.a1) < 0.1 && k.f0 < 0.8) out.push('arriba de la cabecera de la cama: aire frío y goteo sobre las almohadas');
          else if (jet > FREE.bed) out.push('el chorro da en la cabecera de la cama');
        } else if (beside < 0) {
          const near = s.f0 - u.d;
          if (near < 0.4 && s.f1 > 0) out.push(`arriba de «${name}»: el aire cae sobre la cabeza`);
          else if (near >= 0.4 && near < FREE.seat) out.push(`«${name}» a ${gapTxt(near)} por delante: el chorro da de frente`);
        }
      }
      return out;
    }

    // The outlet for the condensate and the pipe to the roof: what the place changes, as guidance (nothing is sized here)
    const ROOF_BOX = [13.75, 14.28];               // centre of the condensers' enclosure (19-pasillo.js)
    const pipeM = p => Math.abs(p.x - ROOF_BOX[0]) + Math.abs(p.z - ROOF_BOX[1]);
    function drainNote(u) {
      const [nx, nz] = NORMAL[u.spot.face], b = roomAtPlan(u.spot.x - nx * 0.35, u.spot.z - nz * 0.35);
      return b && b.sec === 'Interior'
        ? { short: 'desagüe por tabique interior', txt: `Desagüe de condensado: tabique interior (del otro lado, ${b.name}). No sale directo: necesita caída continua por dentro del tabique hasta un desagüe, o una bomba de condensado (orientativo)` }
        : { short: 'desagüe por muro exterior', txt: `Desagüe de condensado: muro que da ${b ? `a ${b.name}` : 'afuera'}. Puede salir directo, con el agujero 5 a 7 mm más bajo del lado de afuera (manual de fabricante)` };
    }
    function movedCard(u, i, home) {
      const face = u.spot.face, room = roomName(u.roomKey), [a, b] = sideGaps(u), NS = !u.dir[0], more = pipeM(u) - pipeM(HOME[i]), y = v => v.toFixed(2).replace('.', ',');
      return {
        name: home.name.replace(/\([^()]*\)$/, `(${room})`), cat: `Climatización · ${room}`,
        notes: [home.notes[0],
          `Movido en el visor: muro ${WALL[face]} de ${room} · +${y(u.y0)}..${y(u.y0 + u.h)} m · libre ${gapTxt(a)} hacia el ${NS ? 'Oeste' : 'Norte'} y ${gapTxt(b)} hacia el ${NS ? 'Este' : 'Sur'} (hasta el muro)`,
          `Impulsión ${WALL[face]}→${WALL[{ north: 'south', south: 'north', east: 'west', west: 'east' }[face]]}, ${gapTxt(unitThrowMax(u) + 0.11)} hasta la pared de enfrente`,
          drainNote(u).txt,
          `Cañería a la azotea: ${Math.round(pipeM(u))} m en planta hasta las condensadoras, ${Math.abs(more) < 0.5 ? 'igual que' : `${Math.round(Math.abs(more)) || 1} m ${more > 0 ? 'más' : 'menos'} que`} en el lugar del proyecto (medido por los ejes del plano, sin la subida: orientativo). Un manual típico da la capacidad con 5 m y admite 25 m`,
          ...placeWarnings(u).map(t => `Ojo: ${t}`)],
      };
    }

    // A text of the project with the size picked in place of its own
    const inFg = (t, u) => t.replace(/(\d{4}–)?\d{4}(?= (fg|frigorías))/, u.fg);
    const sizedCard = (info, u) => ({ name: inFg(info.name, u), notes: [inFg(info.notes[0], u),
      `Tamaño elegido en el visor: ${u.fg} fg (el proyecto prevé ${homeFg(u)} fg). El dibujo conserva las medidas del equipo del proyecto`,
      ...info.notes.slice(1).filter(t => !/\d{4} fg/.test(t))] });

    // Everything that shows where the splits are and their size, from AC_UNITS as they are now
    const roofCard = roofFixtures.children.map(o => o.userData.info).find(i => i && /^Cerramiento Técnico de Azotea/.test(i.name)), roofTxt = roofCard && roofCard.notes[0];
    function showPlaces() {
      const byRoom = Object.fromEntries(HOME.map(h => [h.roomKey, h.label])), changed = AC_UNITS.some(u => u.spot || resized(u));
      for (const u of AC_UNITS) {
        const mates = AC_UNITS.filter(o => o.roomKey === u.roomKey);
        u.label = (byRoom[u.roomKey] || roomName(u.roomKey)) + (mates.length > 1 ? ` · ${mates.indexOf(u) + 1}` : '');
      }
      AC_UNITS.forEach((u, i) => {
        const { g, put, home } = bodies[u.id], el = unitEls[u.id], info = g.userData.info;
        put(u.x, u.z, faceOf(u));
        itemCentre.delete(g);
        Object.assign(info, u.spot ? movedCard(u, i, home) : { name: home.name, cat: home.cat, notes: home.notes });
        if (resized(u)) Object.assign(info, sizedCard(info, u));
        rebuildUnitRibbon(i);
        el.nameTxt.data = u.label;
        el.fg.value = u.fg;
        el.fg.title = `Frigorías de ${u.label}`;
        el.fg.setAttribute('aria-label', el.fg.title);
        el.focusBtn.title = `Ir a ${u.label}`;
        if (el.focusBtn.hasAttribute('aria-label')) el.focusBtn.setAttribute('aria-label', el.focusBtn.title);
        el.where.hidden = !u.spot;
        el.where.textContent = u.spot ? [`📍 Movido: muro ${WALL[u.spot.face]} · ${drainNote(u).short}`, ...placeWarnings(u).map(t => `⚠ ${t}`)].join('\n') : '';
      });
      // The rooms' own cards and the roof enclosure's name the splits too
      for (const rm of INT_ROOMS) {
        const own = AC_UNITS.find(u => u.id === rm.key), here = AC_UNITS.filter(u => u.spot && u.roomKey === rm.key);
        roomPickMeshes[rm.key].userData.info.notes[2] = [own && own.spot ? rm.extra.replace(/( [+·] )?Split Inverter[^+·]* frigorías[^+·]*/, ' ').trim().replace(/^[+·] /, '') : own && resized(own) ? inFg(rm.extra, own) : rm.extra,
          ...here.map(u => `Split de ${u.fg} frigorías movido al muro ${WALL[u.spot.face]}`)].join(' · ');
      }
      if (roofCard) roofCard.notes[0] = changed ? `Aloja en azotea las unidades exteriores Inverter (Splits: ${AC_UNITS.map(u => `${u.label} ${u.fg} fg`).join(', ')})` : roofTxt;
      if (selTarget && (selTarget.userData.ac || selTarget.userData.isRoom)) showInspector(selTarget, selTarget.userData.info, true);
      renderer.shadowMap.needsUpdate = true;
    }

    // From what is saved: checked, since a file or a link can bring anything. A place that is no longer good is skipped.
    let placed = false;
    function placeUnits() {
      const saved = layout.get('ac') || {};
      things = null;
      AC_UNITS.forEach((u, i) => {
        const p = saved[u.id];
        u.fg = p && FG_SIZES.includes(p.fg) ? p.fg : HOME[i].fg;
        goHome(u, i);
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z) || !Object.hasOwn(NORMAL, p.face)) return;
        let at = null, bd = 0.1;
        for (const s of placeTool.wallSpots(u.y0 + u.h / 2, [u.w, u.h, u.d])) {
          const d = Math.hypot(s.x - p.x, s.z - p.z);
          if (s.face === p.face && ROOM_MAP[s.room] && d < bd) { bd = d; at = s; }
        }
        if (at) hang(u, at);
      });
      for (let i = 0; i < AC_UNITS.length; i++) {  // two in one place: the moved one goes home, and all are looked at again
        const u = AC_UNITS[i];
        if (u.spot && !fits(u, u, faceOf(u), u.roomKey)) { goHome(u, i); i = -1; }
      }
      placed = true;
      showPlaces();
      if (state.preset === 'day' || state.preset === 'night') applyPreset(state.preset);   // which ones are on depends on the room
      else if (state.active) recompute();
      else render();
    }
    function saveUnits() {
      const keep = AC_UNITS.filter(u => u.spot || resized(u)).map(u => [u.id, {
        ...(u.spot && { x: +u.spot.x.toFixed(3), z: +u.spot.z.toFixed(3), face: u.spot.face }), ...(resized(u) && { fg: u.fg }) }]);
      placed = false;
      layout.set('ac', keep.length ? Object.fromEntries(keep) : null);
      if (!placed) placeUnits();                   // left as it was: nothing to save
    }
    document.addEventListener('casa:layout', e => { if (!e.detail.key || e.detail.key === 'ac') placeUnits(); });
    if (layout.get('ac')) placeUnits();

    const btnMove = $('hvacMove');
    if (AUTOMATED) btnMove.parentElement.remove();   // the captures and the tour keep their picture
    const tell = u => { const w = placeWarnings(u); $('placeMsg').textContent = `Split ${u.label}: ${w.length ? w.slice(0, 2).join(' · ') : 'lugar libre, sin avisos'}`; };
    btnMove.addEventListener('click', () => {
      if (placeTool.isOpen('ac')) { placeTool.close(); return; }
      things = null;
      // The project's places on the tool's 5 cm grid, so one arrow press leaves them
      const grid = HOME.map(h => placeTool.nearest({ y: h.y0 + h.h / 2, size: [h.w, h.h, h.d], allow: s => s.face === faceOf(h) && s.room === h.roomKey }, h.x, h.z) || h);
      placeTool.open({
        key: 'ac', title: '✋ Mover aires', hint: 'Arrastrá cada ❄ a otra pared, del mismo ambiente o de otro',
        items: () => AC_UNITS.map((u, i) => ({ id: u.id, label: `Split ${u.label} · ${u.fg} fg`, icon: '❄', color: '#0891b2', x: (u.spot || grid[i]).x, y: u.y0 + u.h / 2, z: (u.spot || grid[i]).z, face: faceOf(u),
          mount: 'wall', size: [u.w, u.h, u.d], allow: s => fits(u, s, s.face, s.room) })),
        onMove(id, spot, final) {
          const i = AC_UNITS.findIndex(u => u.id === id), u = AC_UNITS[i], h = HOME[i], [nx, nz] = NORMAL[spot.face];
          // The places go every 5 cm: next to the project's own one it snaps to it
          const back = faceOf(h) === spot.face && Math.abs((spot.x - h.x) * nz + (spot.z - h.z) * nx) < 0.025 && Math.abs((spot.x - h.x) * nx + (spot.z - h.z) * nz) < 0.06;
          if (back) goHome(u, i); else hang(u, { x: spot.x, z: spot.z, face: spot.face, room: spot.room });
          bodies[id].put(u.x, u.z, faceOf(u));
          if (!final) return;
          saveUnits();
          tell(u);
        },
        onSelect(id) { const u = AC_UNITS.find(o => o.id === id); if (u) tell(u); },
        onClose() { btnMove.classList.remove('on'); btnMove.setAttribute('aria-pressed', 'false'); },
      });
      btnMove.classList.add('on');
      btnMove.setAttribute('aria-pressed', 'true');
    });

    // ---- 8. Lightweight rAF Animation Loop (ZERO cost when OFF) ----
    let rafId = 0, lastTs = 0, simTime = 0, lastShimmer = 0;
    const tmpPt = [0, 0, 0];
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let stillDirty = true;                         // reduced motion: the jets are drawn still, once per change

    function stepHvac(now) {
      if (!state.active) { rafId = 0; return; }
      rafId = requestAnimationFrame(stepHvac);
      if (document.hidden) { lastTs = now; return; }
      const still = reduceMotion.matches;
      if (still && !stillDirty) return;
      stillDirty = false;
      const dt = still ? 0 : lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;
      simTime += dt;

      // Scroll directional chevron streamlines smoothly
      if (state.showFlow) {
        chevronTex.offset.x = (chevronTex.offset.x - dt * 1.35) % 1;

        const cool = state.mode === 'cool';
        const posAttr = partGeo.attributes.position;
        const colAttr = partGeo.attributes.color;

        // Supply vs ambient RGB endpoints
        const r0 = cool ? 0.08 : 1.00, g0 = cool ? 0.88 : 0.40, b0 = cool ? 1.00 : 0.16;

        for (let i = 0; i < TOTAL_PARTS; i++) {
          const m = pMeta[i];
          const u = AC_UNITS[m.uIdx];
          const o3 = i * 3;
          if (!unitOn(u)) {
            pPos[o3] = 0; pPos[o3 + 1] = -999; pPos[o3 + 2] = 0;
            continue;
          }
          const fanSpd = (FAN_SPECS[u.fan] || FAN_SPECS.med).speed;
          m.phase = (m.phase + dt * m.speed * fanSpd) % 1;
          const t = m.phase;
          evalJet(u, t, m.spread, m.laneY, cool, tmpPt);

          // Gentle organic turbulence
          const wob = 0.05 * t;
          const px = tmpPt[0] + Math.cos(simTime * 2.1 + m.wobble + t * 5.0) * wob;
          const py = tmpPt[1] + Math.sin(simTime * 2.5 + m.wobble + t * 4.2) * wob;
          const pz = tmpPt[2] + Math.sin(simTime * 1.9 + m.wobble * 1.3 + t * 5.2) * wob;
          pPos[o3] = px; pPos[o3 + 1] = py; pPos[o3 + 2] = pz;

          // Color shifts from discharge jet color toward local thermal field temperature
          const gk = idxAt(px, pz);
          const localT = (gk >= 0 && cellType[gk] !== 0) ? T[gk] : u.targetTemp;
          tempToRGB(localT, tmpRGB);
          const blend = Math.min(1, t * 1.15);
          const fade = t < 0.07 ? (t / 0.07) : (t > 0.86 ? (1 - t) / 0.14 : 1.0);
          pCol[o3]     = (r0 + (tmpRGB[0] / 255 - r0) * blend) * (0.45 + 0.55 * fade);
          pCol[o3 + 1] = (g0 + (tmpRGB[1] / 255 - g0) * blend) * (0.45 + 0.55 * fade);
          pCol[o3 + 2] = (b0 + (tmpRGB[2] / 255 - b0) * blend) * (0.45 + 0.55 * fade);
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }

      // Subtle live convective shimmer on floor heatmap (~8 Hz)
      if (state.showMap && !still && simTime - lastShimmer > 0.12) {
        lastShimmer = simTime;
        paintHeatmap(simTime);
      }

      if (state.showFlow || state.showMap) render();   // nothing animates with both layers off: no full-scene redraw per frame
    }

    // ---- 9. Public Toggle Controller & Event Bindings ----
    function setActive(on) {
      const next = !!on;
      if (state.active === next) return;
      state.active = next;

      if (next) {
        closeOverlays(hvacSim);
        // The °C badges name each room: the room tags would sit right under them
        state.prevRoomTags = $('roomTags').checked;
        $('roomTags').checked = false;
        // In orbit mode with roof ON, auto-open roof so interior heatmap & jets are immediately visible
        const roofCb = $('roof');
        if (roofCb && roofCb.checked && navMode === 'orbit') {
          state.prevRoof = true;
          roofCb.checked = false;
        } else {
          state.prevRoof = null;
        }
        apply();
        hvacGroup.visible = true;
        hud.hidden = false;
        if (AC_UNITS.some(u => u.spot)) placeUnits();        // the notices again, with everything the model has by now
        syncDoorLeaves();
        // opens in the season of the scene; the equinox keeps the mode the panel had
        const m = season === 'winter' ? 'heat' : season === 'summer' ? 'cool' : state.mode;
        if (m !== state.mode) setMode(m); else recompute();
        lastTs = 0;
        if (!rafId) rafId = requestAnimationFrame(stepHvac);
      } else {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        if (placeTool.isOpen('ac')) placeTool.close();
        hvacGroup.visible = false;
        hud.hidden = true;
        syncDoorLeaves();
        if (state.prevRoof === true && $('roof') && !$('roof').checked) $('roof').checked = true;
        if (state.prevRoomTags) $('roomTags').checked = true;
        state.prevRoof = state.prevRoomTags = null;
        apply();
        syncHudUI();
      }
    }

    // Each season keeps its own splits and preset: a backup picked in winter does not switch the others off in summer
    const seasonPick = {};
    function setMode(mode) {
      const m = mode === 'heat' ? 'heat' : 'cool';
      if (m !== state.mode) {
        seasonPick[state.mode] = { preset: state.preset, on: AC_UNITS.map(u => u.on) };
        const was = seasonPick[m];
        if (was) {
          state.preset = was.preset;
          AC_UNITS.forEach((u, i) => { u.on = was.on[i]; });
        }
      }
      state.mode = m;
      $('hvacHeat').checked = m === 'heat';
      save();
      if (state.preset) { applyPreset(state.preset); return; }      // Eco is 24,5 °C in summer and 20 °C in winter
      const t = state.mode === 'cool' ? 23.0 : 22.0;
      state.setpoint = t;
      for (const u of AC_UNITS) u.targetTemp = t;
      recompute();
    }

    btnToggle.addEventListener('click', () => setActive(!state.active));
    $('hvacClose').addEventListener('click', () => setActive(false));

    for (const b of hud.querySelectorAll('[data-hvmode]')) {
      b.addEventListener('click', () => setMode(b.dataset.hvmode));
    }
    $('hvacHeat').addEventListener('change', e => setMode(e.target.checked ? 'heat' : 'cool'));     // from a saved view (30)
    for (const b of hud.querySelectorAll('[data-hvpreset]')) {
      b.addEventListener('click', () => applyPreset(b.dataset.hvpreset));
    }
    $('hvacSet').addEventListener('input', e => {
      const val = parseFloat(e.target.value);
      state.setpoint = val;
      state.preset = '';
      if (state.mode === 'heat') state.floorOn = true;      // asking for a temperature turns the thermostats back on after Off
      for (const u of AC_UNITS) u.targetTemp = val;
      recompute();
    });
    $('hvacShowMap').addEventListener('change', e => { state.showMap = e.target.checked; syncHudUI(); render(); });
    $('hvacShowFlow').addEventListener('change', e => { state.showFlow = e.target.checked; syncHudUI(); render(); });
    $('hvacShowBadges').addEventListener('change', e => { state.showBadges = e.target.checked; syncHudUI(); render(); });

    // Auto-sync when user adjusts sun hour, season, roof, or clicks Reset in main panel
    let sunWait = 0, sunMoved = false;              // «Un día de sol» moves the hour every frame: solved 5 times a second at most
    const onSun = () => {
      if (!state.active) return;
      if (sunWait) { sunMoved = true; return; }
      recompute();
      sunWait = setTimeout(() => { sunWait = 0; if (sunMoved) { sunMoved = false; onSun(); } }, 200);
    };
    document.addEventListener('casa:sun', onSun);
    for (const b of document.querySelectorAll('.seasons button')) {
      b.addEventListener('click', () => {
        if (!state.active) return;
        if (b.dataset.s === 'winter' && state.mode !== 'heat') setMode('heat');
        else if (b.dataset.s === 'summer' && state.mode !== 'cool') setMode('cool');
      });
    }
    $('roomTags').addEventListener('change', () => { state.prevRoomTags = null; });   // the user's choice wins on close
    if ($('roof')) $('roof').addEventListener('change', () => {
      state.prevRoof = null; // user manually changed roof, don't override on close
      if (state.active) { updateRoomBadges(); render(); }
    });
    if ($('reset')) $('reset').addEventListener('click', () => { if (state.active) setActive(false); }, true);   // capture: before reset() (31)

    // Deterministic design numbers for window.__casaSummary (33e-fan.js): −5,5 °C outside, 22 °C inside, EPS as proposed
    const summary = () => {
      const ins = state.rad.ins;
      state.rad.ins = true;
      const [lo, d, hi] = ['lo', 'mid', 'hi'].map(sk => radDesign(22, sk));
      state.rad.ins = ins;
      // hvacDesignKwhDay: the whole design demand met by the boiler for 24 h (the part the floor cannot give included)
      return { hvacDesignKw: d.house, hvacDesignKwLow: lo.house, hvacDesignKwHigh: hi.house, hvacUaWK: d.ua, hvacBoilerKw: d.boiler,
        hvacBoilerPhaseA: boilerAmps(EQUIP.boiler), dhwHeaterW: EQUIP.dhw.watts, dhwUsefulL: EQUIP.dhw.usefulL, dhwHeatMin: dhwHeatMin(EQUIP.dhw),
        hvacDesignKwhDay: (d.house / BOILER_EFF + PUMP_W / 1000) * 24, hvacSupplyC: d.supply };
    };
    // ---- Design checks read by the "Recomendaciones" panel (33g-recs.js): values only, the rules live there ----
    // Summer: the hottest hour of the design day with every split on at 23 °C, fan Med (the "Todos" preset). The panel's
    // own state is put back and solved again, so what the HUD shows does not change. Doors as in 7b (interior open, entrance
    // closed) whatever the panel has now: an entrance left open is not a reason to recommend a bigger unit.
    function designCool() {
      const keep = { mode: state.mode, set: state.setpoint, hour: sunHour, units: AC_UNITS.map(u => [u.on, u.targetTemp, u.fan]), doors: DOORS.map(dr => dr.open) };
      const setDoor = (dr, open) => { dr.open = open; if (!dr.ext) for (const k of dr.cells) cellType[k] = open ? 3 : 5; };
      state.mode = 'cool'; state.setpoint = 23; sunHour = 15.5;
      for (const dr of DOORS) setDoor(dr, !dr.ext);
      for (const u of AC_UNITS) { u.on = true; u.targetTemp = 23; u.fan = 'med'; }
      solveThermalField();
      const rooms = INT_ROOMS.map((rm, r) => {
        const us = state.unitLoad.filter(x => x.room === rm.key);          // more than one when a split was moved there
        return { key: rm.key, name: rm.name, temp: state.roomTemps[rm.key], set: 23, served: state.acShare[r] > 0,
          unit: us.length ? { label: us[0].label, n: us.length, fg: us.reduce((s, un) => s + un.fg, 0), full: us.every(un => un.q >= 0.98 * un.cap) } : null };
      });
      const ext = state.extTemp;
      state.mode = keep.mode; state.setpoint = keep.set; sunHour = keep.hour;
      AC_UNITS.forEach((u, i) => { [u.on, u.targetTemp, u.fan] = keep.units[i]; });
      DOORS.forEach((dr, i) => setDoor(dr, keep.doors[i]));
      solveThermalField();
      return { ext, rooms };
    }
    // IRAM 11605 limits already quoted in this file's envelope notes (summer, zones III–IV): wall level A, roof level C
    // and roof level C once corrected for a dark sheet (§5.3.3, upper end of the 0,58–0,61 band)
    const facts = () => {
      const d = radDesign(22);
      return { cool: designCool(), lost: lostRooms(), places: AC_UNITS.filter(u => u.spot).map(u => ({ label: u.label, warn: placeWarnings(u) })), design: d, tDesign: T_DESIGN, roomName: Object.fromEntries(INT_ROOMS.map(r => [r.key, r.name])), equip: EQUIP,
        both: d.quincho ? d.margin + (d.quincho.up + d.quincho.down) / 1000 : d.margin,
        envelope: { uWall: U_WALL, uRoofSummer: U_ROOF.cool, uRoofWinter: U_ROOF.heat, alphaRoof: ALPHA_ROOF,
          wallASummer: 0.50, roofCSummer: 0.76, roofCSummerDark: 0.61, wallBWinter: 0.81, roofCWinter: 1.00 } };
    };
    // «Guardar» (34b): what the panel has besides places and sizes, and back (checked: a save can bring anything)
    const SHOWS = [['showMap', 'hvacShowMap'], ['showFlow', 'hvacShowFlow'], ['showBadges', 'hvacShowBadges']];
    const settings = () => ({ mode: state.mode, set: state.setpoint, preset: state.preset, floorOn: state.floorOn, rad: { ...state.rad }, show: SHOWS.map(([k]) => state[k]),
      units: Object.fromEntries(AC_UNITS.map(u => [u.id, [u.on, u.targetTemp, u.fan, u.vane]])), doors: DOORS.map(d => d.open) });
    function useSettings(s) {
      if (!s || typeof s !== 'object') return;
      const bool = v => typeof v === 'boolean', deg = v => Number.isFinite(v) && v >= 17 && v <= 28;
      if (['cool', 'heat'].includes(s.mode) && s.mode !== state.mode) setMode(s.mode);      // first: it brings that season's own values
      if (deg(s.set)) state.setpoint = s.set;
      if (['', 'all', 'day', 'night', 'eco', 'off'].includes(s.preset)) state.preset = s.preset;
      if (bool(s.floorOn)) state.floorOn = s.floorOn;
      for (const k of Object.keys(state.rad)) if (s.rad && bool(s.rad[k])) state.rad[k] = s.rad[k];
      SHOWS.forEach(([k, id], i) => { if (Array.isArray(s.show) && bool(s.show[i])) $(id).checked = state[k] = s.show[i]; });
      AC_UNITS.forEach((u, i) => {
        const [on, t, fan, vane] = s.units && Array.isArray(s.units[u.id]) ? s.units[u.id] : [];
        if (bool(on)) u.on = on;
        if (deg(t)) u.targetTemp = t;
        if (Object.hasOwn(FAN_SPECS, fan)) u.fan = fan;
        if (VANE_ORDER.includes(vane)) u.vane = vane;
        rebuildUnitRibbon(i);
      });
      if (Array.isArray(s.doors)) DOORS.forEach((dr, i) => { if (bool(s.doors[i])) { dr.open = dr.cb.checked = s.doors[i]; applyDoor(dr); } });
      doorsChanged();
    }
    // Read by the electrical plan (33-elec.js)
    const units = () => AC_UNITS.map(u => ({ id: u.id, label: u.label, fg: u.fg, room: u.roomKey, moved: !!u.spot, resized: resized(u), x: u.x, z: u.z, y0: u.y0, h: u.h, face: faceOf(u) }));
    return { setActive, isActive: () => state.active, recompute, setMode, settings, useSettings, units, radDesign, summary, extTemp: () => state.extTemp,
      kw2, designParts, boilerFit, quinchoFit, facts, dhwTxt, tDesign: T_DESIGN };
  })();

