  // ---- realistic view: a blue compact SUV in the carport (4.447 x 1.841 x 1.624 m, wheelbase 2.675 m; no maker's badge or grille) ----
  // The shell is one implicit surface (rounded intersection of side, top, front and rear profiles, plus the cabin) sampled
  // on a grid, with its exact gradient as normals, so the paint reflects without facets. Every line of the car (doors,
  // windows, lamps, wheel arches) is a cut of that surface: the pieces between cuts take their material, sink or rise a
  // little and get a rim, which leaves real gaps between panels. Lengths in metres: x from the nose, y up, z half width.
  let carDrlMat = null, carClawMat = null;                // running lights and tail lamps, dimmed by apply() (27)
  function buildCar() {
    const car = new THREE.Group(), L = 4.447, AXLES = [0.90, 3.575], TYRE = 0.352, fine = CASA_QUALITY.tier !== 'low', best = CASA_QUALITY.tier === 'high';
    const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; }, smin = (a, b, k) => -smax(-a, -b, k);
    const through = pts => {                               // smooth curve y(x) through the points
      const n = pts.length, h = [], m = [];
      for (let i = 0; i < n - 1; i++) h.push(pts[i + 1][0] - pts[i][0]);
      const d = h.map((v, i) => (pts[i + 1][1] - pts[i][1]) / v);
      for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : (d[i - 1] * h[i] + d[i] * h[i - 1]) / (h[i - 1] + h[i]));
      return x => {
        if (x <= pts[0][0]) return pts[0][1];
        if (x >= pts[n - 1][0]) return pts[n - 1][1];
        let i = 0; while (x > pts[i + 1][0]) i++;
        const t = (x - pts[i][0]) / h[i], a = t * t, b = a * t;
        return pts[i][1] * (2 * b - 3 * a + 1) + m[i] * h[i] * (b - 2 * a + t) + pts[i + 1][1] * (3 * a - 2 * b) + m[i + 1] * h[i] * (b - a);
      };
    };
    // ---- the shell ----
    const hood = through([[0, 0.80], [0.12, 0.880], [0.30, 0.935], [0.60, 0.985], [0.95, 1.022], [1.25, 1.040], [2.0, 1.045], [3.2, 1.065], [4.0, 1.085], [4.35, 1.070], [4.5, 1.03]]);
    const plan = through([[0, 0.835], [0.3, 0.868], [0.6, 0.890], [0.9, 0.900], [1.4, 0.902], [2.3, 0.905], [3.1, 0.906], [3.6, 0.905], [4.0, 0.888], [4.45, 0.845]]);
    const flank = through([[0.18, -0.06], [0.28, -0.030], [0.38, -0.016], [0.50, -0.020], [0.62, -0.014], [0.76, 0], [0.84, 0.002], [0.90, -0.004], [0.98, -0.024], [1.08, -0.070]]);
    const nose = through([[0.18, 0.20], [0.26, 0.090], [0.34, 0.045], [0.44, 0.022], [0.56, 0.018], [0.68, 0.032], [0.78, 0.055], [0.88, 0.100], [1.0, 0.20]]);
    const tail = through([[0.18, 0.20], [0.27, 0.080], [0.35, 0.032], [0.46, 0.014], [0.55, 0.018], [0.665, 0.052], [0.76, 0.060], [0.90, 0.058], [1.0, 0.070], [1.1, 0.12]]);
    const roofY = through([[1.6, 1.46], [1.95, 1.548], [2.3, 1.580], [2.75, 1.592], [3.3, 1.582], [3.8, 1.548], [4.15, 1.510]]);
    const cabinW = through([[0.92, 0.845], [1.06, 0.822], [1.20, 0.780], [1.35, 0.722], [1.50, 0.650], [1.62, 0.580]]);
    const topY = (x, z) => hood(x) - 0.064 * z * z + 0.012 * ease((z - 0.36) / 0.10) * (1 - ease((z - 0.62) / 0.22)) * (1 - ease((x - 1.0) / 0.3));
    const bodyF = (x, y, z) => {
      const u2 = (z / 0.9) ** 2, u6 = u2 * u2 * u2;
      let w = plan(x) + flank(y);
      for (const a of AXLES) w += 0.014 * ease((0.60 - Math.hypot(x - a, y - TYRE)) / 0.15);         // wheel-arch flares
      const ends = Math.max(nose(y) + 0.10 * u2 + 0.19 * u6 - x, x - L + tail(y) + 0.055 * u2 + 0.13 * u6);
      return smax(smax(smax(y - topY(x, z), z - w, 0.085), ends, 0.13), 0.235 - y, 0.05);
    };
    const WS = Math.atan2(0.525, 0.86), wsS = Math.sin(WS), wsC = Math.cos(WS);
    const cabinF = (x, y, z) => {
      const v = z / 0.7, v2 = v * v, t = Math.min(1, Math.max(0, (y - 1.03) / 0.52));
      const screen = (y - 1.03) * wsC - (x - 1.10 - 0.17 * v2) * wsS - 0.075 * t * (1 - t), back = (x - 4.03 + 0.12 * v2) * 0.866 + (y - 1.50) * 0.5 - 0.05 * t * (1 - t);
      const side = z - cabinW(y) + 0.055 * ((x - 2.55) / 1.5) ** 2;
      return smax(smax(y - roofY(x) + 0.040 * v2, side, 0.10), Math.max(screen, back), 0.10);
    };
    const F = (x, y, z) => { z = Math.abs(z); const b = bodyF(x, y, z); return y < 0.9 ? b : smin(b, cabinF(x, y, z), 0.03); };
    const hit = (cx, cy, dx, dy, dz) => {                  // out from the car's axis to the surface
      let a = 0, b = 1.5;
      for (let i = 0; i < 9; i++) { const t = (a + b) / 2; if (F(cx + dx * t, cy + dy * t, dz * t) < 0) a = t; else b = t; }
      let fa = F(cx + dx * a, cy + dy * a, dz * a), fb = F(cx + dx * b, cy + dy * b, dz * b);
      for (let i = 0; i < 3; i++) { const t = a + (b - a) * fa / (fa - fb), f = F(cx + dx * t, cy + dy * t, dz * t); if (f < 0) { a = t; fa = f; } else { b = t; fb = f; } if (fb - fa < 1e-9) break; }
      return Math.abs(fa) < fb ? a : b;
    };
    const gradient = (x, y, z) => {
      const e = 0.0015, n = [F(x + e, y, z) - F(x - e, y, z), F(x, y + e, z) - F(x, y - e, z), z < 1e-5 ? 0 : F(x, y, z + e) - F(x, y, z - e)], l = Math.hypot(...n) || 1;
      return n.map(v => v / l);
    };
    let P = [], T = [];
    {
      const X0 = 0.62, X1 = 3.90, CY = 0.72, nx = fine ? 40 : 28, na = fine ? 36 : 20, nc = fine ? 17 : 9, th = [-90, -76, -67, -61, -56, -51, -47, -43.5];
      for (let i = 0; i <= na; i++) th.push(-40 + 130 * i / na);
      const rows = [];
      for (let i = nc; i > 0; i--) rows.push([X0, -Math.sin(i / nc * Math.PI / 2), Math.cos(i / nc * Math.PI / 2)]);
      for (let i = 0; i <= nx; i++) rows.push([X0 + (X1 - X0) * i / nx, 0, 1]);
      for (let i = 1; i <= nc; i++) rows.push([X1, Math.sin(i / nc * Math.PI / 2), Math.cos(i / nc * Math.PI / 2)]);
      for (const [cx, dx, r] of rows) for (const a of th) {
        const dy = Math.sin(a * Math.PI / 180) * r, dz = a === -90 || a === 90 || r < 1e-6 ? 0 : Math.cos(a * Math.PI / 180) * r, t = hit(cx, CY, dx, dy, dz);
        P.push([cx + dx * t, CY + dy * t, dz * t]);
      }
      const m = th.length;
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; T.push(a, c, b, b, c, d); }
    }
    // ---- cuts ----
    const poly = (pts, r = 0) => (x, y) => {               // signed distance to a polygon with rounded corners (negative inside)
      let d = 1e9, s = 1;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j], ex = xj - xi, ey = yj - yi, wx = x - xi, wy = y - yi, k = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
        d = Math.min(d, (wx - ex * k) ** 2 + (wy - ey * k) ** 2);
        const a = y >= yi, b = y < yj, c = ex * wy > ey * wx;
        if ((a && b && c) || (!a && !b && !c)) s = -s;
      }
      return s * Math.sqrt(d) - r;
    };
    const wheelD = p => Math.min(...AXLES.map(a => Math.hypot(p[0] - a, p[1] - TYRE)));
    const cladY = through([[0, 0.395], [0.5, 0.40], [1.3, 0.380], [3.1, 0.380], [3.9, 0.42], [4.45, 0.485]]);
    const dlo = poly([[1.60, 1.090], [2.3, 1.098], [3.3, 1.118], [3.80, 1.150], [3.66, 1.420], [3.36, 1.470], [2.7, 1.492], [2.28, 1.478], [2.10, 1.440]], 0.028);
    const sillY = through([[1.6, 1.068], [2.3, 1.076], [3.3, 1.096], [3.8, 1.130]]);
    const screenP = poly([[-1, 1.075], [0.640, 1.095], [0.545, 1.470], [-1, 1.500]], 0.025), rearP = poly([[-1, 1.150], [0.575, 1.150], [0.500, 1.420], [-1, 1.435]], 0.03);
    const hoodP = poly([[0.215, -1], [0.215, 0.20], [0.245, 0.45], [0.315, 0.61], [0.42, 0.685], [1.10, 0.755], [1.6, 0.80], [1.6, -1]], 0.012);
    const doorF = poly([[1.375, 0.40], [2.300, 0.40], [2.300, 1.3], [1.250, 1.3], [1.265, 1.02], [1.345, 0.78]], 0.02), doorR = poly([[2.345, 0.40], [3.050, 0.40], [3.085, 0.54], [3.190, 0.70], [3.335, 0.815], [3.440, 0.93], [3.500, 1.3], [2.345, 1.3]], 0.02);
    const gateP = poly([[-1, 0.52], [0.56, 0.52], [0.640, 0.60], [0.690, 0.90], [0.70, 1.7], [-1, 1.7]], 0.02);
    const grilleO = [[-1, 0.515], [0.500, 0.530], [0.610, 0.715], [-1, 0.735]], intakeO = [[-1, 0.318], [0.520, 0.318], [0.470, 0.415], [-1, 0.420]], ventO = [[0.700, 0.44], [0.735, 0.44], [0.765, 0.600], [0.748, 0.600]];
    const grilleP = poly(grilleO, 0.018), intakeP = poly(intakeO, 0.015), ventP = poly(ventO, 0.010);
    // Lamps are thinner than the grid: s = 1 | -1 | 0 gives one side of the outline alone (above, below, ends), to cut them one by one
    const slit = (dy, h, ends, s) => (s === undefined ? Math.max(Math.abs(dy) - h, ends) : s ? s * dy - h : ends);
    const lampF = (p, s) => { const q = p[2] + 0.9 * p[0], dy = p[1] - 0.795 - 0.052 * (q - 0.5); return slit(dy, 0.013 + 0.026 * ease((q - 0.42) / 0.45), Math.max(0.44 - q, q - 1.17 + 0.8 * Math.abs(dy)), s); };
    const lampR = (p, s) => { const q = p[2] + 0.9 * (L - p[0]); return slit(p[1] - 0.958, 0.016 + 0.022 * ease((q - 0.35) / 0.35), q - 1.12, s); };
    const grips = [[2.10, 0.905], [3.13, 0.925]], gripD = p => Math.min(...grips.map(([x, y]) => Math.hypot(Math.max(0, Math.abs(p[0] - x) - 0.088), p[1] - y - (p[0] - x) * 0.02) - 0.021));
    const front = p => p[0] < 1.5, rear = p => p[0] > 3.6, flankP = p => p[2] > 0.5, screenN = p => p[0] < 2.15, GAP = 0.0026;
    const split = (g, near) => {                           // cut every triangle along g = 0
      const val = P.map(p => (near && !near(p) ? NaN : g(p) || 1e-7)), seen = new Map(), out = [];
      const cut = (a, b) => {
        const key = a < b ? a * 1e6 + b : b * 1e6 + a;
        if (!seen.has(key)) {
          const p = P[a], q = P[b], at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], up = val[a] > 0;
          let lo = 0, hi = 1, fl = val[a], fh = val[b], t = fl / (fl - fh);
          for (let i = 0; i < 4; i++) { const f = g(at(t)); if (Math.abs(f) < 1e-5) break; if (f > 0 === up) { lo = t; fl = f; } else { hi = t; fh = f; } t = i & 1 ? (lo + hi) / 2 : lo + (hi - lo) * fl / (fl - fh); }
          seen.set(key, P.push(at(t)) - 1);
        }
        return seen.get(key);
      };
      for (let i = 0; i < T.length; i += 3) {
        let [a, b, c] = [T[i], T[i + 1], T[i + 2]];
        const sa = val[a] > 0, sb = val[b] > 0, sc = val[c] > 0;
        if ((sa === sb && sb === sc) || Number.isNaN(val[a] + val[b] + val[c])) { out.push(a, b, c); continue; }
        if (sa === sc) [a, b, c] = [b, c, a]; else if (sa === sb) [a, b, c] = [c, a, b];       // a: the one alone on its side
        const p = cut(a, b), q = cut(a, c);
        out.push(a, p, q, p, b, c, p, c, q);
      }
      T = out;
    };
    const above = p => p[1] - topY(p[0], p[2]) - 0.012;     // over the belt line: the cabin
    split(p => wheelD(p) - 0.402, p => flankP(p) && p[1] < 0.9);
    split(p => wheelD(p) - 0.455, p => flankP(p) && p[1] < 0.9);
    split(p => p[1] - cladY(p[0]));
    split(above, p => p[1] > 0.9);
    split(p => dlo(p[0], p[1]), p => flankP(p) && p[1] > 1); split(p => dlo(p[0], p[1]) - 0.011, p => flankP(p) && p[1] > 1);
    for (const [x, w] of [[2.335, 0.042], [3.36, 0.036]]) for (const k of [-w, w]) split(p => p[0] - x - (p[1] - 1.1) * 0.10 - k, p => flankP(p) && p[1] > 1.02);
    split(p => screenP(p[2], p[1]), screenN); split(p => rearP(p[2], p[1]), rear);
    for (const k of [-GAP, GAP]) {
      split(p => hoodP(p[0], p[2]) - k, p => front(p) && p[1] > 0.82);
      split(p => doorF(p[0], p[1]) - k, p => flankP(p) && p[1] < 1.1); split(p => doorR(p[0], p[1]) - k, p => flankP(p) && p[1] < 1.1);
      split(p => gateP(p[2], p[1]) - k, p => p[0] > 4.05);
    }
    // Small openings: first along the straight lines of their outline, so no triangle spans one
    const carve = (d, pts, near) => { pts.forEach(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length], l = Math.hypot(u - x, v - y); split(p => ((p[2] - x) * (v - y) - (p[1] - y) * (u - x)) / l, near); }); split(p => d(p[2], p[1]), near); };
    carve(grilleP, grilleO, p => front(p) && p[2] < 0.80 && p[1] > 0.38 && p[1] < 0.88); carve(intakeP, intakeO, p => front(p) && p[2] < 0.80 && p[1] > 0.18 && p[1] < 0.56);
    carve(ventP, ventO, p => front(p) && Math.abs(p[2] - 0.735) < 0.15 && Math.abs(p[1] - 0.52) < 0.20);
    for (const [lamp, near, rims] of [[lampF, front, [0, 0.010]], [lampR, rear, [0, 0.006]]]) for (const k of rims) for (const s of [1, -1, 0]) split(p => lamp(p, s) + k, near);
    if (fine) for (const [x, y] of grips) { const near = p => flankP(p) && Math.abs(p[0] - x) < 0.16 && Math.abs(p[1] - y) < 0.07; for (const k of [-0.1, -0.05, 0, 0.05, 0.1]) split(p => p[0] - x - k, near); for (const k of [-0.02, 0, 0.02]) split(p => p[1] - y - k, near); split(gripD, near); }
    // ---- which piece is each triangle ----
    const zoneOf = p => {
      const side = flankP(p), d = side && p[1] < 0.9 ? wheelD(p) : 9;
      if (d < 0.402) return '';
      if (d < 0.455) return 'clad';
      if (p[0] < 0.9 && intakeP(p[2], p[1]) < 0) return 'mesh';
      if (p[1] < cladY(p[0])) return 'clad';
      if (p[1] > 0.9 && above(p) > 0) {
        if (side && p[1] > 1 && p[0] > 1.3) {
          const g = dlo(p[0], p[1]);
          if (g < 0) return Math.abs(p[0] - 2.335 - (p[1] - 1.1) * 0.10) < 0.042 || Math.abs(p[0] - 3.36 - (p[1] - 1.1) * 0.10) < 0.036 ? 'post' : 'glass';
          if (g < 0.011 && p[1] < sillY(p[0])) return 'satin';
        }
        return (screenN(p) && screenP(p[2], p[1]) < 0) || (rear(p) && rearP(p[2], p[1]) < 0) ? 'glass' : 'gloss';
      }
      if (front(p)) {
        if (grilleP(p[2], p[1]) < 0 || ventP(p[2], p[1]) < 0) return 'mesh';
        const g = lampF(p);
        if (g < 0) return g < -0.010 ? 'lens' : lampF(p, 1) > -0.010 ? 'drl' : 'gloss';
        if (p[1] > 0.82 && Math.abs(hoodP(p[0], p[2])) < GAP) return 'gap';
      }
      if (rear(p)) {
        const g = lampR(p);
        if (g < 0) return g < -0.006 ? 'red' : 'gloss';
        if (p[0] > 4.05 && Math.abs(gateP(p[2], p[1])) < GAP) return 'gap';
      }
      if (side && (Math.abs(doorF(p[0], p[1])) < GAP || Math.abs(doorR(p[0], p[1])) < GAP)) return 'gap';
      return fine && side && gripD(p) < 0 ? 'gap' : 'paint';
    };
    const RAISE = { paint: 0, gloss: 0, satin: 0.003, clad: 0.007, glass: -0.003, post: -0.001, mesh: -0.028, gap: -0.009, lens: -0.003, drl: -0.001, red: 0.002 };
    const zones = {};
    for (let i = 0; i < T.length; i += 3) {
      const [a, b, c] = [P[T[i]], P[T[i + 1]], P[T[i + 2]]], z = zoneOf([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]);
      if (z) (zones[z] = zones[z] || []).push(T[i], T[i + 1], T[i + 2]);
    }
    const N = new Map(), normalAt = i => { if (!N.has(i)) N.set(i, gradient(...P[i])); return N.get(i); };
    const shape = {};
    for (const [z, tris] of Object.entries(zones)) {
      const pos = [], nor = [], idx = [], at = new Map(), up = RAISE[z], edges = new Set();
      const vert = i => { if (!at.has(i)) { const p = P[i], n = normalAt(i); at.set(i, pos.length / 3); pos.push(p[0] + n[0] * up, p[1] + n[1] * up, p[2] + n[2] * up); nor.push(...n); } return at.get(i); };
      for (let i = 0; i < tris.length; i += 3) { const t = [tris[i], tris[i + 1], tris[i + 2]]; idx.push(...t.map(vert)); for (let k = 0; k < 3; k++) edges.add(t[k] * 1e6 + t[(k + 1) % 3]); }
      if (z !== 'gap' && z !== 'mesh') for (const e of edges) {     // the piece's rim, turned inwards
        const a = Math.floor(e / 1e6), b = e % 1e6;
        if (edges.has(b * 1e6 + a) || (P[a][2] < 1e-5 && P[b][2] < 1e-5)) continue;
        const n = normalAt(a), m = normalAt(b), deep = z === 'paint' || z === 'clad' ? 0.030 : 0.009, p = P[a], q = P[b], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], l = Math.hypot(...s) || 1, k = pos.length / 3;
        for (const [v, w, h] of [[p, n, up], [q, m, up], [q, m, up - deep], [p, n, up - deep]]) { pos.push(v[0] + w[0] * h, v[1] + w[1] * h, v[2] + w[2] * h); nor.push(s[0] / l, s[1] / l, s[2] / l); }
        idx.push(k, k + 3, k + 2, k, k + 2, k + 1);
      }
      const n = pos.length / 3, both = new Float32Array(n * 6), bothN = new Float32Array(n * 6), all = [...idx];         // and the other half, mirrored
      for (let i = 0; i < n * 3; i++) { const k = i % 3 === 2 ? -1 : 1; both[i] = pos[i]; both[n * 3 + i] = pos[i] * k; bothN[i] = nor[i]; bothN[n * 3 + i] = nor[i] * k; }
      for (let i = 0; i < idx.length; i += 3) all.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n);
      const g = shape[z] = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(both, 3)); g.setAttribute('normal', new THREE.BufferAttribute(bothN, 3)); g.setIndex(all);
      g.translate(-L / 2, 0, 0);
    }
    // ---- materials ----
    const own = m => { m.userData.pbr = 'car'; return m; };   // bare metals keep their look: no brushed relief from the photographic set (03)
    const gloss = best ? o => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.03, ...o }) : o => new THREE.MeshStandardMaterial({ ...o, roughness: Math.min(o.roughness, 0.26) });
    const oceanBlue = gloss({ color: 0x08355f, metalness: 0.6, roughness: 0.34, envMapIntensity: 1.5 }), black = gloss({ color: 0x090b0f, metalness: 0.1, roughness: 0.2, envMapIntensity: 0.9 });
    const cladding = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.82, metalness: 0.04 }), satin = own(new THREE.MeshStandardMaterial({ color: 0xc3c8ce, metalness: 0.9, roughness: 0.26, envMapIntensity: 1.2 }));
    const dark = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.75 }), trim = new THREE.MeshStandardMaterial({ color: 0x26272a, roughness: 0.8 }), inside = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.9, side: THREE.BackSide });
    const glass = fine ? clearGlass(new THREE.MeshStandardMaterial({ color: 0x0a1210, roughness: 0.03, transparent: true, opacity: 0.80, depthWrite: false, envMapIntensity: 1.6 })) : new THREE.MeshStandardMaterial({ color: 0x0a0f13, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.2 });
    const lens = gloss({ color: 0x1a1e24, metalness: 0.5, roughness: 0.12, envMapIntensity: 1.3 });
    carDrlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 0.85, roughness: 0.15 });
    carClawMat = new THREE.MeshStandardMaterial({ color: 0x5a0304, emissive: 0x980000, emissiveIntensity: 0.45, roughness: 0.12 });
    const part = (geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent = car) => {      // x from the nose
      const m = new THREE.Mesh(geometry, material);
      m.position.set(parent === car ? x - L / 2 : x, y, z); m.rotation.set(rx, ry, rz);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const MATS = { paint: oceanBlue, gloss: black, post: black, satin, clad: cladding, glass, mesh: dark, gap: dark, lens, drl: carDrlMat, red: carClawMat };
    for (const [z, g] of Object.entries(shape)) { const m = part(g, MATS[z], L / 2); if (z === 'glass' && fine) { m.castShadow = false; m.renderOrder = 1; } }
    if (fine) { black.side = satin.side = THREE.DoubleSide; part(new THREE.BoxGeometry(2.45, 0.30, 1.56), inside, 2.70, 0.945).castShadow = false; }        // roof lining, pillars and door cards, seen through the windows
    // ---- parts that follow the surface ----
    const zAt = (x, y) => { let a = 0, b = 1.1; for (let i = 0; i < 16; i++) { const t = (a + b) / 2; if (F(x, y, t) < 0) a = t; else b = t; } return a; };
    const yAt = (x, z) => { let a = 0.7, b = 1.8; for (let i = 0; i < 16; i++) { const t = (a + b) / 2; if (F(x, t, z) < 0) a = t; else b = t; } return a; };
    const xAt = (y, z, back) => { let a = back ? 3.4 : 1, b = back ? 4.7 : -0.2; for (let i = 0; i < 16; i++) { const t = (a + b) / 2; if (F(t, y, z) < 0) a = t; else b = t; } return a; };
    // A rounded bar along a line of points: w across (along `side`), h high
    const bar = (pts, w, h, material, side = [0, 0, 1]) => {
      const ring = fine ? 8 : 5, pos = [], idx = [], S = new THREE.Vector3(...side), d = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3(), v = pts.map(p => new THREE.Vector3(...p));
      v.forEach((p, i) => {
        d.subVectors(v[Math.min(v.length - 1, i + 1)], v[Math.max(0, i - 1)]).normalize(); n.crossVectors(S, d).normalize(); s.crossVectors(d, n);
        for (let k = 0; k < ring; k++) { const a = k / ring * 6.283185, c = Math.cos(a), e = Math.sin(a), q = i && i < v.length - 1 ? 1 : 0.35; pos.push(...p.clone().addScaledVector(s, Math.sign(c) * Math.abs(c) ** 0.6 * w / 2 * q).addScaledVector(n, Math.sign(e) * Math.abs(e) ** 0.6 * h / 2 * q)); }
        if (i) for (let k = 0; k < ring; k++) { const a = (i - 1) * ring + k, b = (i - 1) * ring + (k + 1) % ring; idx.push(a, a + ring, b, b, a + ring, b + ring); }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.translate(-L / 2, 0, 0);
      return part(g, material, L / 2);
    };
    const pebble = (w, h, d, e = 0.55, seg = fine ? 8 : 5) => {      // a rounded block
      const g = new THREE.SphereGeometry(1, seg * 1.5, seg), p = g.attributes.position, q = v => Math.sign(v) * Math.abs(v) ** e;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, q(p.getX(i)) * w / 2, q(p.getY(i)) * h / 2, q(p.getZ(i)) * d / 2);
      g.deleteAttribute('uv'); g.computeVertexNormals();
      return g;
    };
    const across = (y, half, out, back) => Array.from({ length: 17 }, (_, i) => { const z = (i / 8 - 1) * half; return [xAt(y, Math.abs(z), back) + out, y, z]; });
    for (let i = 0; i < 6; i++) { const y = 0.538 + i * 0.034; bar(across(y, 0.505 + 0.105 * i / 5.5, 0.012), 0.014, 0.011, i % 2 ? black : satin, [0, 1, 0]); }       // grille slats
    for (const y of [0.350, 0.385]) bar(across(y, 0.50, 0.012), 0.014, 0.010, trim, [0, 1, 0]);
    for (const back of [false, true]) bar(across(0.262, 0.70, -0.008, back), 0.070, 0.050, cladding, [0, 1, 0]);       // lower lip of each bumper
    bar(across(0.315, 0.46, 0.012, true), 0.050, 0.020, satin, [0, 1, 0]);
    bar(Array.from({ length: 15 }, (_, i) => { const z = (i / 7 - 1) * 0.575; return [4.075 - 0.10 * (z / 0.6) ** 2, 1.508 - 0.030 * (z / 0.6) ** 2, z]; }), 0.20, 0.026, black, [0.93, -0.36, 0]);      // roof spoiler
    part(pebble(0.16, 0.055, 0.045, 0.9), black, 3.72, yAt(3.72, 0) + 0.018, 0);        // antenna fin
    for (const s of [-1, 1]) {
      const rail = [1.98, 2.06, 2.2, 2.5, 2.8, 3.1, 3.4, 3.62, 3.72].map((x, i, a) => [x, yAt(x, 0.545) + (i && i < a.length - 1 ? 0.040 : 0.004), s * (0.560 - 0.03 * ((x - 2.8) / 0.9) ** 2)]);
      bar(rail, 0.026, 0.024, satin);
      bar(Array.from({ length: 12 }, (_, i) => { const x = 1.40 + i * 0.148; return [x, 0.418, s * (zAt(x, 0.418) + 0.003)]; }), 0.012, 0.022, satin);       // lower door blade
      for (const [x, y] of grips) part(pebble(0.165, 0.020, 0.016, 0.7), oceanBlue, x, y, s * (zAt(x, y) + 0.002), 0, 0, 0.02);
      // mirror: stalk, shell, glass and indicator strip
      part(pebble(0.09, 0.030, 0.16, 0.6), black, 1.565, 1.075, s * 0.875);
      const shell = part(pebble(0.125, 0.135, 0.215, 0.62, 16), black, 1.545, 1.130, s * 0.935, 0, s * -0.10); shell.scale.x = 0.92;
      part(pebble(0.012, 0.105, 0.180, 0.4), lens, 1.604, 1.130, s * 0.935, 0, s * -0.10);
      part(pebble(0.030, 0.008, 0.11, 0.5), carDrlMat, 1.492, 1.112, s * 0.955, 0, s * -0.16);
      for (const [z, y] of [[0.52, 0.797], [0.60, 0.806], [0.675, 0.816]]) part(pebble(0.012, 0.026, 0.042, 0.8), satin, xAt(y, z) + 0.002, y, s * z, 0, s * 0.45);        // LED modules behind the lamp's glass
      const w = (a, b) => Array.from({ length: 7 }, (_, i) => { const z = a[0] + (b[0] - a[0]) * i / 6, x = a[1] + (b[1] - a[1]) * i / 6; return [x, yAt(x, Math.abs(z)) + 0.010, z]; });
      if (s > 0) bar(w([-0.02, 1.20], [0.60, 1.36]), 0.016, 0.012, trim); else bar(w([-0.60, 1.31], [-0.06, 1.20]), 0.016, 0.012, trim);        // wipers
    }
    {
      const [c, g] = sheet(256, 84);                      // blank plate: no letters, no number
      g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 256, 84); g.fillStyle = '#12428c'; g.fillRect(0, 0, 256, 18);
      g.strokeStyle = '#1d2228'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 80);
      const plate = new THREE.MeshStandardMaterial({ map: texture(c), roughness: 0.4 }), pg = new THREE.PlaneGeometry(0.40, 0.13);
      part(pg, plate, xAt(0.47, 0) - 0.016, 0.468, 0, 0, -Math.PI / 2); part(pebble(0.02, 0.145, 0.42, 0.25), trim, xAt(0.47, 0) - 0.004, 0.468, 0);
      part(pg, plate, xAt(0.76, 0, true) + 0.016, 0.765, 0, 0, Math.PI / 2); part(pebble(0.02, 0.145, 0.42, 0.25), trim, xAt(0.76, 0, true) + 0.004, 0.765, 0);
    }
    // ---- underneath and cabin ----
    part(new THREE.BoxGeometry(3.5, 0.34, 1.16), dark, L / 2, 0.42);
    part(new THREE.BoxGeometry(2.60, 0.04, 1.60), dark, 2.66, 0.79);
    for (const a of AXLES) for (const s of [-1, 1]) {
      part(new THREE.CylinderGeometry(0.425, 0.425, 0.30, 28, 1, true, 1.29, 3.71).rotateX(Math.PI / 2), inside, a, TYRE, s * 0.71).castShadow = false;
      part(new THREE.CircleGeometry(0.425, 28, -0.28, 3.71), dark, a, TYRE, s * 0.56, 0, s > 0 ? 0 : Math.PI);
    }
    if (fine) {
      part(pebble(0.62, 0.16, 1.44, 0.4), trim, 1.60, 0.955);
      part(new THREE.TorusGeometry(0.175, 0.014, 8, 28), dark, 1.93, 1.025, 0.37, 0, Math.PI / 2 - 0.42);
      for (const [x, z, w] of [[2.52, 0.37, 0.50], [2.52, -0.37, 0.50], [3.40, 0.36, 0.56], [3.40, -0.36, 0.56]]) {
        part(pebble(0.13, 0.62, w, 0.5), trim, x, 0.98, z, 0, 0, -0.22);
        part(pebble(0.09, 0.17, 0.26, 0.6), trim, x + 0.085, 1.345, z, 0, 0, -0.16);
      }
    }
    // ---- wheels: 225/55 R18, five split spokes, disc and caliper ----
    {
      const seg = fine ? 40 : 22, half = [[0.226, 0.092], [0.240, 0.107], [0.285, 0.1145], [0.325, 0.1090], [0.3435, 0.0975], [0.3505, 0.0800], [0.3515, 0.0560], [0.3440, 0.0540], [0.3440, 0.0470], [0.3520, 0.0450], [0.3520, 0.0190], [0.3440, 0.0170], [0.3440, 0.0100], [0.3520, 0.0080]];
      const lathe = pts => new THREE.LatheGeometry(pts.map(([r, w]) => new THREE.Vector2(r, w)), seg).rotateX(Math.PI / 2);
      const tyre = lathe([...half.map(([r, w]) => [r, -w]), ...half.slice().reverse()]);
      const barrel = lathe([[0.222, -0.098], [0.214, -0.090], [0.205, -0.02], [0.205, 0.070], [0.216, 0.092], [0.229, 0.100]]);
      const lip = lathe([[0.2035, 0.092], [0.2065, 0.1000], [0.225, 0.1015], [0.231, 0.099], [0.2325, 0.093]]);
      const at = (r, a) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r), face = new THREE.Shape(Array.from({ length: seg }, (_, i) => at(0.212, i / seg * Math.PI * 2)));
      const hole = pts => { const p = new THREE.Path(); const n = pts.length; pts.forEach((v, i) => { const a = v.clone().lerp(pts[(i + n - 1) % n], 0.22), b = v.clone().lerp(pts[(i + 1) % n], 0.22); if (i) p.lineTo(a.x, a.y); else p.moveTo(a.x, a.y); p.quadraticCurveTo(v.x, v.y, b.x, b.y); }); p.closePath(); face.holes.push(p); };
      for (let i = 0; i < 5; i++) {
        const c = i * Math.PI * 0.4 + Math.PI / 2, m = c + Math.PI / 5;
        hole([at(0.199, m - 0.36), at(0.2035, m - 0.12), at(0.2035, m + 0.12), at(0.199, m + 0.36), at(0.078, m + 0.24), at(0.070, m - 0.24)].map((v, k) => v));
        hole([at(0.200, c - 0.105), at(0.200, c + 0.105), at(0.098, c + 0.055), at(0.098, c - 0.055)]);
      }
      const disc = new THREE.ExtrudeGeometry(face, { depth: 0.020, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: fine ? 3 : 2 }), dp = disc.attributes.position, dn = disc.attributes.normal;
      for (let i = 0; i < dp.count; i++) {                 // dished towards the hub
        const x = dp.getX(i), y = dp.getY(i), r = Math.hypot(x, y), t = Math.min(1, r / 0.21), k = -0.030 * 6 * t * (1 - t) / 0.21 / (r || 1), l = Math.hypot(k * r, 1);
        dp.setZ(i, dp.getZ(i) + 0.072 - 0.030 * (1 - ease(t)));
        if (dn.getZ(i) > 0.99) dn.setXYZ(i, k * x / l, k * y / l, 1 / l);
      }
      const alloy = own(new THREE.MeshStandardMaterial({ color: 0xb9bec5, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.15 })), iron = own(new THREE.MeshStandardMaterial({ color: 0x7d8288, metalness: 0.8, roughness: 0.42 })), rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.9 });
      const cyl = (r, d) => new THREE.CylinderGeometry(r, r, d, 28).rotateX(Math.PI / 2), caliper = new THREE.Shape().absarc(0, 0, 0.176, 0.55, 1.5, false).absarc(0, 0, 0.108, 1.5, 0.55, true);
      for (const a of AXLES) for (const s of [-1, 1]) {
        const w = new THREE.Group();                       // its outer side is +z
        w.position.set(a - L / 2, TYRE, s * 0.795); w.rotation.y = s > 0 ? 0 : Math.PI; car.add(w);
        const add = (g, m, x = 0, y = 0, z = 0) => part(g, m, x, y, z, 0, 0, 0, w);
        add(tyre, rubber); add(barrel, black).material = black; add(lip, alloy); add(disc, [alloy, black]);
        add(cyl(0.160, 0.022), iron, 0, 0, 0.012); add(cyl(0.075, 0.040), dark, 0, 0, 0.020); add(cyl(0.200, 0.006), dark, 0, 0, -0.045);
        add(new THREE.ExtrudeGeometry(caliper, { depth: 0.055, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 6 }), trim, 0, 0, -0.018).rotation.z = a < 2 ? -0.95 : 2.2;
        add(pebble(0.056, 0.056, 0.022, 0.7), black, 0, 0, 0.078);
        for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 6).rotateX(Math.PI / 2), iron, Math.cos(i * 1.2566 + 0.94) * 0.048, Math.sin(i * 1.2566 + 0.94) * 0.048, 0.072);
      }
    }
    car.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius < 0.16) m.castShadow = false; } });
    return car;
  }
  {
    const low = D.roof.filter(r => r[5] < 3), car = buildCar();              // park in the east bay of the double carport
    tagInfo(car, {
      name: 'Peugeot 3008 (Ocean Blue)', cat: 'Vehículo · Cochera Doble', w: 1.841, h: 1.624, d: 4.447, y0: 0, y1: 1.624,
      notes: ['Largo: 4,447 m · Ancho carrocería: 1,841 m (2,08 m con espejos)', 'Altura total con barras: 1,624 m · Distancia entre ejes: 2,675 m', 'Despeje a pared divisoria de cochera: ~63 cm · Llantas 18"']
    });
    car.position.set(Math.max(...low.map(r => r[0] + r[2])) - 1.6, 0, Math.max(...low.map(r => r[1] + r[3])) - 2.95);
    car.rotation.y = Math.PI / 2;                         // nose (-x local) faces south (+z world) toward entrance street
    realView.add(car);
    const [c, g] = sheet(128, 256);                       // the dark under the car, darkest where the tyres touch the floor
    g.shadowColor = '#04060a'; g.fillStyle = '#04060a'; g.shadowOffsetX = 512;      // only the blurred shadow of each shape lands on the sheet
    for (const [x, y, w, h, blur, a] of [[29, 26, 70, 204, 22, 0.75], [32, 40, 64, 176, 12, 0.5], ...[59, 194].flatMap(y => [[28, y - 7, 15, 14, 5, 0.8], [85, y - 7, 15, 14, 5, 0.8]])]) { g.globalAlpha = a; g.shadowBlur = blur; g.fillRect(x - 512, y, w, h); }
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 5.05).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    shade.position.set(car.position.x, 0.014, car.position.z); shade.rotation.y = Math.PI;
    realView.add(noPick(shade));
  }
