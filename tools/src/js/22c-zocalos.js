  // ---- Skirting boards and door/window casings of the dry rooms, worked out from the plan's walls and openings --------
  // Every wall face that looks into a dry room is walked in 1 cm steps; what already stands against it within the board's
  // thickness (cupboards, panelling, a console) leaves a gap, and so do the openings. Bathrooms and the laundry are tiled
  // to the floor and get none. Heights, widths and finish are assumptions: the plan does not give them.
  const SKIRTING = { h: 0.07, t: 0.012, casing: 0.06, trim: 0.035 };
  {
    const DRY = new Set(['vestidor', 'dormitorio', 'oficina1', 'oficina2', 'pasillo', 'cocina', 'comedor', 'estar']);
    const { h: SH, t: ST, casing, trim } = SKIRTING, dry = ROOM_BOUNDS.filter(r => DRY.has(r.key));
    const roomAt = (x, z) => dry.find(r => x > r.x0 - 0.04 && x < r.x1 + 0.04 && z > r.z0 - 0.04 && z < r.z1 + 0.04);
    const inBox = (x, z, [bx, bz, bw, bd]) => x > bx && x < bx + bw && z > bz && z < bz + bd;
    const mat = new THREE.MeshStandardMaterial({ color: 0x77756f, roughness: 0.5, envMapIntensity: 0.6 });
    FINISHES.skirting = mat;                                // follows the floor's finish (29d)

    // What stands in the house, as plan boxes [x0, y0, z0, x1, y1, z1]
    const solid = [], b = new THREE.Box3(), M4 = new THREE.Matrix4();
    realView.updateMatrixWorld(true);
    realView.traverse(m => {
      if (!m.isMesh || !m.visible || m.userData.isWall || m.userData.noPick || [].concat(m.material).some(k => k.blending === THREE.AdditiveBlending)) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      for (let i = 0; i < (m.isInstancedMesh ? m.count : 1); i++) {
        M4.copy(m.matrixWorld);
        if (m.isInstancedMesh) { m.getMatrixAt(i, M4); M4.premultiply(m.matrixWorld); }
        b.copy(m.geometry.boundingBox).applyMatrix4(M4);
        const o = world.position;
        if (b.max.y > 0.02) solid.push([b.min.x - o.x, b.min.y, b.min.z - o.z, b.max.x - o.x, b.max.y, b.max.z - o.z]);
      }
    });
    const hits = (list, x0, y0, z0, x1, y1, z1) => list.some(s => s[0] < x1 && s[3] > x0 && s[1] < y1 && s[4] > y0 && s[2] < z1 && s[5] > z0);

    const groups = new Map(), metres = new Map(), casings = [];
    const add = (r, piece, len = 0) => { if (!groups.has(r)) groups.set(r, []); groups.get(r).push(piece); metres.set(r, (metres.get(r) || 0) + len); };

    // Casings: both sides of each door, the room side of each window
    for (const o of D.openings) {
      const [x, z, w, d, sill, head, glazed, type] = o, alongX = w > d, len = alongX ? w : d;
      if (!type) continue;
      const wide = glazed ? trim : casing, thick = glazed ? 0.008 : ST;
      for (const s of [-1, 1]) {
        const face = alongX ? (s > 0 ? z + d : z) : (s > 0 ? x + w : x), mid = (alongX ? x : z) + len / 2;
        const r = alongX ? roomAt(mid, face + s * 0.1) : roomAt(face + s * 0.1, mid);
        if (!r) continue;
        const c0 = s > 0 ? face : face - thick, a = alongX ? x : z, top = Math.min(H - 0.005, head + wide), foot = glazed && sill > 0.01 ? sill : 0;
        const jamb = (u, v, y0, y1) => {
          const q = alongX ? [u, c0, v - u, thick, y0, y1] : [c0, u, thick, v - u, y0, y1];
          if (hits(solid, q[0] + 0.004, y0 + 0.01, q[1] + 0.004, q[0] + q[2] - 0.004, y1 - 0.01, q[1] + q[3] - 0.004)) return;   // panelling or a cupboard is already there
          casings.push({ r, q });
        };
        jamb(a - wide, a, foot, top); jamb(a + len, a + len + wide, foot, top); jamb(a, a + len, head, top);
      }
    }
    const blocks = casings.map(({ q }) => [q[0], q[4], q[1], q[0] + q[2], q[5], q[1] + q[3]]);

    // Skirting: the four faces of every wall piece
    const openings = D.openings.filter(o => o[7]);
    for (const [x, z, w, d] of D.walls) for (const [alongX, s] of [[true, -1], [true, 1], [false, -1], [false, 1]]) {
      const a = alongX ? x : z, len = alongX ? w : d, face = alongX ? (s > 0 ? z + d : z) : (s > 0 ? x + w : x), n = Math.round(len / 0.01);
      let from = -1, room = null;
      for (let i = 0; i <= n; i++) {
        const t = a + (i + 0.5) * 0.01, px = alongX ? t : face + s * 0.02, pz = alongX ? face + s * 0.02 : t;
        const r = i < n ? roomAt(px, pz) : null, e = 0.0015;
        const free = r && !D.walls.some(q => inBox(px, pz, q)) && !openings.some(q => inBox(px, pz, q))
          && !hits(solid, alongX ? t - 0.004 : Math.min(face, face + s * ST) + e, 0.02, alongX ? Math.min(face, face + s * ST) + e : t - 0.004,
            alongX ? t + 0.004 : Math.max(face, face + s * ST) - e, SH, alongX ? Math.max(face, face + s * ST) - e : t + 0.004)
          && !hits(blocks, alongX ? t - 0.004 : face - 0.001, 0, alongX ? face - 0.001 : t - 0.004, alongX ? t + 0.004 : face + 0.001, SH, alongX ? face + 0.001 : t + 0.004);
        if (free && from < 0) { from = i; room = r; }
        if ((!free || r !== room) && from >= 0) {
          const u = a + from * 0.01 - (from === 0 ? ST : 0), v = a + Math.min(len, i * 0.01) + (i === n ? ST : 0);      // a wall's end turns the corner
          if (v - u > 0.05) {
            const c0 = s > 0 ? face : face - ST;
            add(room, { q: alongX ? [u, c0, v - u, ST, 0, SH] : [c0, u, ST, v - u, 0, SH], mat }, v - u);
          }
          from = free ? i : -1; room = r;
        }
      }
    }
    for (const { r, q } of casings) { add(r, { q, mat: frameMat }); }
    for (const [r, list] of groups) {
      const g = new THREE.Group();
      tagInfo(g, {
        name: `Zócalos y contramarcos (${r.name})`, cat: 'Terminaciones · ' + r.name, w: +(metres.get(r) || 0).toFixed(2), h: SH, d: ST, y0: 0, y1: SH,
        notes: [
          `Supuesto: zócalo de porcelanato del tono del piso, 7 cm de alto y 12 mm de espesor · unos ${num(metres.get(r) || 0)} m en este ambiente`,
          'Supuesto: contramarcos de puertas de 6 cm y de ventanas de 3,5 cm, en el mismo grafito de las aberturas',
          'Calculado con los muros y las aberturas del plano: se corta donde hay placares, paneles o muebles apoyados en la pared'
        ]
      });
      for (const p of list) block(g, p.mat, p.q, 0.6);
      realView.add(g);
    }
  }
