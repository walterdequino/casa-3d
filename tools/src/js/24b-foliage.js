  rng('hojas');
  // ---- every leaf card of the scene (05b) becomes instanced meshes, now that all trees and pots have added theirs ----
  {
    const o = new THREE.Object3D(), z = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), w = new THREE.Vector3(), inv = new THREE.Matrix4();
    scene.updateMatrixWorld(true);
    inv.copy(realView.matrixWorld).invert();
    const near = [], far = [];
    for (const k of leafCards) {
      if (k.group) k.p = w.set(...k.p).applyMatrix4(k.group.matrixWorld).applyMatrix4(inv).toArray();
      d.set(...(k.face || k.n)).normalize();
      if (k.tilt) d.add(w.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(2 * k.tilt)).normalize();
      o.position.set(...k.p);
      o.quaternion.setFromUnitVectors(z, d);
      o.rotateZ(k.roll);
      o.scale.setScalar(k.size);
      o.updateMatrix();
      (k.face ? far : near).push({ p: k.p, n: k.n, c: k.c, tile: [k.tile % 2, 1 - Math.floor(k.tile / 2)], m: o.matrix.clone() });
    }
    const quad = card([0, 0, 1], -0.5);
    for (const m of cardMeshes(quad, sprayMat, near)) { m.castShadow = true; m.customDepthMaterial = sprayDepth; }
    for (const m of cardMeshes(quad, woodMat, far, 400)) m.receiveShadow = false;
    leafCards.length = 0;
  }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(townLights, 3));
    const town = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, fog: false }));
    town.material.color.setRGB(1.5, 0.95, 0.42);
    town.frustumCulled = false;
    ZONES.barrio.group.add(noPick(town));
  }
  groundTints();                                   // every material exists by now (03)
