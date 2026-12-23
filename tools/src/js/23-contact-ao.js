  // ---- Ultra Quality ("Calidad alta"): baked architectural ambient occlusion crevices ----
  const aoGroup = new THREE.Group();
  aoGroup.visible = false;
  realView.add(aoGroup);
  {
    const aoStripMat = new THREE.MeshBasicMaterial({ map: aoGradTex, transparent: true, depthWrite: false, opacity: 0.36, polygonOffset: true, polygonOffsetFactor: -1 });
    const aoPoolMat = new THREE.MeshBasicMaterial({ map: aoDiscTex, transparent: true, depthWrite: false, opacity: 0.42, polygonOffset: true, polygonOffsetFactor: -1 });
    const stripGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    // strips and pools are collected here and drawn as one InstancedMesh each (end of this block): two draw calls
    const strips = [], pools = [], o = new THREE.Object3D();
    const addStrip = (x, z, len, w, ry, y = 0.008) => strips.push([x, y, z, len, w, ry]);
    const addPool = (x, z, sx, sz, y = 0.009) => pools.push([x, y, z, sx, sz, 0]);
    // Soft floor-to-wall contact AO along both sides of every wall
    const W = 0.30;
    for (const [x, z, w, d] of [...D.walls, [13.554, 26.087, 6.152, 0.165]]) {
      if (w >= d && w > 0.35) {
        addStrip(x + w / 2, z - W / 2, w, W, Math.PI);
        addStrip(x + w / 2, z + d + W / 2, w, W, 0);
      } else if (d > 0.35) {
        addStrip(x - W / 2, z + d / 2, d, W, -Math.PI / 2);
        addStrip(x + w + W / 2, z + d / 2, d, W, Math.PI / 2);
      }
    }
    // Under-furniture & car contact shadows
    {
      const [ix, iz, iw, id] = D.fittings.island;
      addPool(ix + iw / 2, iz + id / 2, iw + 0.55, id + 0.55);
      const [gx, gz, gw, gd] = D.fittings.grill;
      addPool(gx + gw / 2, gz + gd / 2, gw + 0.35, gd + 0.45);
      const [dx, dz, dw, dd] = D.fittings.deck, door = D.openings.find(o => o[7] === 'PV2'), zc = door ? door[1] + door[3] / 2 : dz + dd / 2;
      addPool(dx + 0.95, zc - 0.1, 0.95, 0.95, 0.006);
      addPool(dx + 1.25, zc + 0.38, 0.72, 0.72, 0.006);
      addPool(dx + 0.8, zc - 1.0, 0.75, 0.75, 0.006);
      addPool(dx + 0.8, zc + 1.05, 0.75, 0.75, 0.006);
    }
    addPool(15.10, 9.55, 2.45, 2.45);
    // Vestidor under-furniture contact shadows (North wardrobe, South wardrobe, V5 bench)
    addPool(13.78, 6.46, 2.84, 0.72, 0.008);
    addPool(14.13, 7.98, 2.15, 0.72, 0.008);
    addPool(12.62, 7.16, 0.48, 0.80, 0.008);
    // Baño Principal under-fixture contact shadows (vanity, WC, bidet)
    addPool(17.40, 7.40, 0.72, 1.85, 0.008);
    addPool(16.29, 8.03, 0.52, 0.68, 0.008);
    addPool(15.69, 8.05, 0.50, 0.64, 0.008);
    // Baño Servicio under-fixture contact shadows (vanity, bidet, WC)
    addPool(13.95, 19.18, 0.80, 0.56, 0.008);
    addPool(14.62, 19.22, 0.46, 0.62, 0.008);
    addPool(15.13, 19.24, 0.48, 0.66, 0.008);
    // Oficina Walter under-furniture contact shadows (desk & PC pedestals, swivel chair, floating media console, West pouf)
    addPool(15.08, 16.15, 2.65, 0.88, 0.008);
    addPool(15.08, 16.92, 0.78, 0.78, 0.008);
    addPool(15.50, 18.60, 1.92, 0.44, 0.008);
    addPool(13.94, 17.20, 0.62, 0.62, 0.008);
    // Oficina 1 (desk, chair, shelves, armchair, floor lamp, plant)
    addPool(15.05, 12.95, 1.95, 0.80, 0.008);
    addPool(15.02, 13.60, 0.70, 0.70, 0.014);
    addPool(13.72, 13.65, 0.44, 1.32, 0.008);
    addPool(15.98, 14.98, 0.92, 0.92, 0.014);
    addPool(15.32, 15.36, 0.36, 0.36, 0.008);
    addPool(13.84, 12.84, 0.42, 0.42, 0.008);
    // Lavadero under-furniture contact shadows (South wet-wall counter & washer, North tall wardrobe, floor tender, woven basket)
    addPool(9.98, 19.96, 3.04, 0.72, 0.015);
    addPool(11.17, 18.12, 2.22, 0.62, 0.015);
    addPool(9.28, 18.35, 1.05, 0.56, 0.015);
    addPool(8.73, 19.22, 0.46, 0.46, 0.015);
    // Cocina under-furniture contact shadows (North L-counter + dishwasher + oven tower, West L-return & framed French-Door fridge)
    addPool(10.38, 20.80, 3.86, 0.74, 0.008);
    addPool(8.75, 21.18, 0.58, 0.28, 0.008);
    addPool(8.88, 21.75, 0.76, 0.78, 0.008);
    // Quincho under-furniture contact shadows (wet bar & beverage cooler, 6-person dining table & chairs, SW bar cart, SE architectural planter)
    addPool(14.43, 20.90, 1.85, 0.92, 0.009);
    addPool(15.65, 24.68, 2.35, 1.75, 0.009);
    addPool(13.89, 25.79, 0.68, 0.60, 0.009);
    addPool(17.27, 25.71, 0.62, 0.62, 0.009);
    // Comedor Principal under-furniture contact shadows (2.40 m dining table & 8 chairs)
    addPool(10.90, 23.95, 3.05, 1.85, 0.014);
    // Estar / Living under-furniture contact shadows (3-seat sofa, nesting coffee tables, reading armchair, round side table, floating TV rack, NW planter, entry console)
    addPool(10.58, 26.48, 2.48, 1.04, 0.014);
    addPool(10.55, 27.66, 1.56, 0.88, 0.014);
    addPool(9.02, 27.62, 0.86, 0.86, 0.014);
    addPool(9.12, 26.90, 0.48, 0.48, 0.014);
    addPool(10.58, 28.61, 2.58, 0.52, 0.008);
    addPool(8.68, 26.50, 0.44, 0.44, 0.008);
    addPool(13.24, 26.02, 0.40, 1.14, 0.008);
    // Cochera Doble under-cabinet & wheel-stops contact shadows
    addPool(14.38, 26.48, 1.56, 0.58, 0.008);
    const lowR = D.roof.filter(r => r[5] < 3);
    addPool(Math.max(...lowR.map(r => r[0] + r[2])) - 1.6, Math.max(...lowR.map(r => r[1] + r[3])) - 3, 2.35, 4.75);
    for (const [list, mat] of [[strips, aoStripMat], [pools, aoPoolMat]]) {
      const m = new THREE.InstancedMesh(stripGeo, mat, list.length);
      list.forEach(([x, y, z, sx, sz, ry], i) => {
        o.position.set(x, y, z); o.scale.set(sx, 1, sz); o.rotation.y = ry;
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.frustumCulled = false;            // instances are spread over the whole lot (as boxes() in 04)
      aoGroup.add(m);
    }
    noPick(aoGroup);
  }

