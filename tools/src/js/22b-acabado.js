  // ---- finish of the furniture: real-size grain, one continuous slab, bevelled edges --------------------------------
  // Every box used to start its texture at its own corner, so all the doors and slats of a room showed the same piece of
  // wood. Here wood, marble and cloth take their place from where the piece stands: neighbouring fronts share one figure
  // (as cut from the same sheet), the grain runs up the panels and along the tops, and loose slats get a strip each.
  {
    const uses = new Map(), S = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Quaternion(), noise = v => { const s = Math.sin(v) * 43758.5453; return s - Math.floor(s); };
    realView.updateMatrixWorld(true);
    realView.traverse(m => { if (m.isMesh) uses.set(m.geometry, (uses.get(m.geometry) || 0) + 1); });
    realView.traverse(m => {
      const mat = m.material;
      if (!m.isMesh || m.isInstancedMesh || Array.isArray(mat) || !m.geometry.attributes.uv) return;
      const kind = mat.map === doorWoodTex ? 'wood' : mat.map === marbleTex ? 'marble' : mat.userData.pbr && !mat.map ? 'cloth' : '';
      if (!kind || m.userData.ownUv) return;
      let g = m.geometry;
      if (uses.get(g) > 1) { uses.set(g, uses.get(g) - 1); g = m.geometry = g.clone(); }
      const uv = g.attributes.uv, pos = g.attributes.position, nor = g.attributes.normal, p = g.parameters || {};
      m.matrixWorld.decompose(C, Q, S);
      const [tu, tv] = kind === 'wood' ? WOOD_TILE : kind === 'marble' ? [MARBLE_TILE, MARBLE_TILE] : [1, 1];
      if (g.type === 'CylinderGeometry' && kind !== 'marble') {
        const r = Math.max(p.radiusTop, p.radiusBottom) * Math.max(S.x, S.z), h = p.height * S.y, off = noise(C.x * 7 + C.z * 13);
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * p.thetaLength * r / tu + off, uv.getY(i) * h / tv);
        return;
      }
      const box = g.type === 'BoxGeometry', size = box ? [p.width * S.x, p.height * S.y, p.depth * S.z] : null;
      if (!box && kind === 'wood') return;                  // turned and extruded pieces keep the mapping they were given
      const at = [C.x, C.y, C.z], s = [S.x, S.y, S.z], per = uv.count / 6, thin = box && [...size].sort((a, b) => a - b)[1] < 0.15, off = kind === 'wood' && thin ? noise(C.x * 12.9 + C.z * 78.2 + C.y * 3.7) : 0;
      for (let i = 0; i < uv.count; i++) {
        let k = box ? Math.floor(i / per) >> 1 : 0;         // axis the face looks along: x, y, z
        if (!box) { const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))]; k = n[1] > n[0] && n[1] > n[2] ? 1 : n[0] > n[2] ? 0 : 2; }
        let a = k === 0 ? 2 : 0, b = k === 1 ? 2 : 1;       // u and v axes of the face
        if (kind === 'wood' && (k === 1 ? size[0] > size[2] : size[1] < 0.6 && size[1] < 0.34 * size[a])) [a, b] = [b, a];    // v follows the grain
        const c = [pos.getX(i), pos.getY(i), pos.getZ(i)];
        uv.setXY(i, (at[a] + c[a] * s[a]) / tu + off, (at[b] + c[b] * s[b]) / tv + off * 1.7);
      }
    });
  }

  // Bevelled edges (high tier): nothing real has a perfectly sharp edge, and the thin line of light along it is what tells
  // furniture from cardboard. A box keeps its 24 vertices, drawn in 2 mm, plus 12 edge strips and 8 corners between them.
  // 34-startup.js asks for it while batching: the original box stays exact for picking and measuring.
  const bevelled = (() => {
    const HOUSE = [8.4, 5.6, 17.8, 28.95], C = new THREE.Vector3();
    let index = null;
    function template() {                                   // indices of the strips and corners, from a unit box
      const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position, n = g.attributes.normal, out = [...g.index.array];
      const V = i => new THREE.Vector3().fromBufferAttribute(p, i), find = (axis, corner) => { for (let i = 0; i < 24; i++) if (Math.abs(n.getComponent(i, axis)) > 0.5 && V(i).distanceTo(corner) < 0.1) return i; };
      const inset = i => { const v = V(i); for (let k = 0; k < 3; k++) if (Math.abs(n.getComponent(i, k)) < 0.5) v.setComponent(k, v.getComponent(k) * 0.9); return v; };
      const tri = (a, b, c) => { const A = inset(a), N = inset(b).sub(A).cross(inset(c).sub(A)); out.push(...(N.dot(A) > 0 ? [a, b, c] : [a, c, b])); };
      for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) { const c = new THREE.Vector3(sx, sy, sz); tri(find(0, c), find(1, c), find(2, c)); }
      for (let k = 0; k < 3; k++) {                         // edges running along axis k, between faces i and j
        const i = (k + 1) % 3, j = (k + 2) % 3;
        for (const si of [-0.5, 0.5]) for (const sj of [-0.5, 0.5]) {
          const c = new THREE.Vector3().setComponent(i, si).setComponent(j, sj), a = c.clone().setComponent(k, -0.5), b = c.setComponent(k, 0.5);
          tri(find(i, a), find(i, b), find(j, a)); tri(find(j, a), find(i, b), find(j, b));
        }
      }
      return out;
    }
    return m => {
      const g = m.geometry, p = g.parameters;
      if (CASA_QUALITY.tier !== 'high' || g.type !== 'BoxGeometry' || p.widthSegments * p.heightSegments * p.depthSegments !== 1 || Array.isArray(m.material) || m.userData.isWall || m.userData.noPick) return g;
      const lo = Math.min(p.width, p.height, p.depth);
      if (lo < 0.007 || Math.max(p.width, p.height, p.depth) > 4.5) return g;
      C.setFromMatrixPosition(m.matrixWorld).sub(world.position);
      if (C.x < HOUSE[0] || C.x > HOUSE[2] || C.z < HOUSE[1] || C.z > HOUSE[3]) return g;
      const out = g.clone(), P = out.attributes.position, N = out.attributes.normal, c = Math.min(0.002, lo * 0.2);
      for (let i = 0; i < 24; i++) for (let k = 0; k < 3; k++) if (Math.abs(N.getComponent(i, k)) < 0.5) P.setComponent(i, k, P.getComponent(i, k) - Math.sign(P.getComponent(i, k)) * c);
      out.setIndex(index ||= template());
      out.clearGroups();
      return out;
    };
  })();
