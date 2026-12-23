  // ---- mirrors: in Realista on a capable computer, the mirror of the room you are in shows the room -------------------------
  // The scene is drawn once more from the eye reflected in the glass (oblique near plane, as three's Reflector) and laid on a
  // pane 1 mm in front of the painted mirror, which stays for every other mode. One mirror at a time, only when it is seen.
  const mirrorPanes = [];
  let mirrorRt = null;
  const mirrorEye = new THREE.PerspectiveCamera(), mirrorU = { tRef: { value: null }, uView: { value: new THREE.Matrix4() } };
  if (CASA_QUALITY.tier === 'high' && renderer.capabilities.isWebGL2) {
    const mat = new THREE.ShaderMaterial({ uniforms: mirrorU,
      vertexShader: 'uniform mat4 uView; varying vec4 vRef; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vRef = uView * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform sampler2D tRef; varying vec4 vRef; void main() { gl_FragColor = vec4( texture2DProj( tRef, vRef ).rgb * vec3( 0.90, 0.92, 0.91 ), 1.0 ); }' });
    const pane = (room, geo, x, y, z, turn) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = turn;
      m.visible = false;
      realView.add(noPick(m));
      mirrorPanes.push({ room, m, n: new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)) });
    };
    const capsule = new THREE.Shape();
    capsule.absarc(0, 0.405, 0.306, 0, Math.PI);
    capsule.absarc(0, -0.405, 0.306, Math.PI, Math.PI * 2);
    pane('vestidor', new THREE.PlaneGeometry(0.635, 2.02), 14.136, 1.115, 7.694, Math.PI);
    pane('bano_ppal', new THREE.PlaneGeometry(1.38, 0.83), 17.628, 1.505, 7.405, -Math.PI / 2);
    pane('bano_serv', new THREE.CircleGeometry(0.34, 48), 13.945, 1.48, 18.981, 0);
    pane('estar', new THREE.ShapeGeometry(capsule, 24), 13.351, 1.705, 26.02, -Math.PI / 2);
  }
  function drawMirror() {                          // from render() (26), once the lamp regime is compiled
    let shown = null;
    for (const p of mirrorPanes) p.m.visible = false;
    const room = mirrorPanes.length && hqParams.on && cameraRoom();
    if (room) {
      const at = new THREE.Vector3(), ball = new THREE.Sphere(), view = new THREE.Frustum();
      camera.updateMatrixWorld();
      view.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const p of mirrorPanes) {
        if (p.room !== room.key) continue;
        p.m.getWorldPosition(at);
        p.d = camera.position.clone().sub(at).dot(p.n);
        if (!p.m.geometry.boundingSphere) p.m.geometry.computeBoundingSphere();
        if (p.d > 0.05 && view.intersectsSphere(ball.copy(p.m.geometry.boundingSphere).applyMatrix4(p.m.matrixWorld))) shown = p;
      }
    }
    if (!shown) return;
    const w = Math.round(renderer.domElement.width * 0.75), h = Math.round(renderer.domElement.height * 0.75);
    if (!mirrorRt) {
      mirrorRt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 2 });
      mirrorU.tRef.value = mirrorRt.texture;
    }
    if (mirrorRt.width !== w || mirrorRt.height !== h) mirrorRt.setSize(w, h);
    const n = shown.n, flip = v => v.addScaledVector(n, -2 * v.dot(n)), at = shown.m.getWorldPosition(new THREE.Vector3());
    const look = flip(camera.getWorldDirection(new THREE.Vector3()));
    mirrorEye.position.copy(camera.position).addScaledVector(n, -2 * shown.d);
    mirrorEye.up.copy(flip(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)));
    mirrorEye.lookAt(look.add(mirrorEye.position));
    mirrorEye.updateMatrixWorld();
    mirrorEye.projectionMatrix.copy(camera.projectionMatrix);
    mirrorU.uView.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mirrorEye.projectionMatrix).multiply(mirrorEye.matrixWorldInverse);
    // the near plane becomes the glass: nothing behind the wall gets in the way
    const g = new THREE.Plane().setFromNormalAndCoplanarPoint(n, at).applyMatrix4(mirrorEye.matrixWorldInverse), P = mirrorEye.projectionMatrix.elements;
    const c = new THREE.Vector4(g.normal.x, g.normal.y, g.normal.z, g.constant), q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    c.multiplyScalar(2 / c.dot(q));
    P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w;
    mirrorEye.projectionMatrixInverse.copy(mirrorEye.projectionMatrix).invert();
    renderer.setRenderTarget(mirrorRt);
    renderer.render(scene, mirrorEye);
    renderer.setRenderTarget(null);
    shown.m.visible = true;
  }
