  // ---- Click-to-Inspect 3D Element Dimensions & Technical Specs ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let selHelper = null, selTarget = null;
  function syncMeasActive(roomKey) {
    for (const el of document.querySelectorAll('#roomMeasList .zitem')) {
      el.classList.toggle('on', !!roomKey && el.dataset.room === roomKey);
    }
  }
  function clearSelection() {
    if (selHelper) { scene.remove(selHelper); selHelper.geometry.dispose(); selHelper.material.dispose(); selHelper = null; }
    selTarget = null;
    syncMeasActive('');
    $('inspector').hidden = true;
    render();
  }
  const fmtM = v => (v < 0.1 ? v.toFixed(3) : v.toFixed(2)).replace('.', ',') + ' m';
  const fmtCm = v => `${(v * 100).toFixed(v < 0.1 ? 1 : 0).replace('.', ',')} cm`;
  function computeWorldBox(root) {
    root.updateWorldMatrix(true, true);
    const box = new THREE.Box3();
    const tmpBox = new THREE.Box3();
    const instM = new THREE.Matrix4();
    const worldM = new THREE.Matrix4();
    root.traverse(o => {
      if (!o.visible || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (!o.geometry.boundingBox) return;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, instM);
          worldM.multiplyMatrices(o.matrixWorld, instM);
          tmpBox.copy(o.geometry.boundingBox).applyMatrix4(worldM);
          box.union(tmpBox);
        }
      } else if (o.isMesh) {
        tmpBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        box.union(tmpBox);
      }
    });
    if (box.isEmpty()) box.setFromObject(root);
    return box;
  }
  // ---- A room's card lists what stands in it: every tagged element drawn right now whose centre falls inside the room.
  // Buttons, so the cards of furniture, openings and plan symbols can be reached without clicking on the 3D view. ----
  const itemCentre = new WeakMap();              // the scene is static: one box per element, on first use
  function roomItems(r) {
    const out = [], ox = world.position.x, oz = world.position.z;
    (function walk(o) {
      if (!o.visible || o.userData.noPick) return;
      const info = o.userData.info;
      if (info && !info.isRoom && info.name) {
        let c = itemCentre.get(o);
        if (!c) itemCentre.set(o, c = computeWorldBox(o).getCenter(new THREE.Vector3()));
        if (c.x - ox > r.x0 && c.x - ox < r.x1 && c.z - oz > r.z0 && c.z - oz < r.z1 && c.y > -0.5 && c.y < r.h + 0.6) out.push(o);
        return;                                  // an element's parts are not listed apart
      }
      for (const ch of o.children) walk(ch);
    })(world);
    return out.sort((a, b) => a.userData.info.name.localeCompare(b.userData.info.name, 'es'));
  }
  function listRoomItems(r) {
    const host = $('insItemList'), items = r ? roomItems(r) : [];
    host.textContent = '';
    $('insItems').hidden = !items.length;
    $('insItemsCnt').textContent = `Elementos de este ambiente (${items.length})`;
    for (const o of items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = b.title = o.userData.info.name;
      b.addEventListener('click', () => {
        showInspector(o, o.userData.info, true, true);
        for (const x of host.children) x.classList.toggle('on', x === b);
      });
      host.appendChild(b);
    }
  }
  function showInspector(targetObj, info, forceOpen = false, fromList = false) {
    if (!forceOpen && selTarget === targetObj) { clearSelection(); return; }
    if (selHelper) { scene.remove(selHelper); selHelper.geometry.dispose(); selHelper.material.dispose(); selHelper = null; }
    selTarget = targetObj;
    const box = computeWorldBox(targetObj);
    const size = new THREE.Vector3(); box.getSize(size);
    const pad = 0.015;
    const hGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(Math.max(size.x, 0.04) + pad, Math.max(size.y, 0.04) + pad, Math.max(size.z, 0.04) + pad));
    const hMat = new THREE.LineBasicMaterial({ color: 0x00d8ff, transparent: true, opacity: info && info.isRoom ? 0.92 : 0.78, depthTest: !(info && info.isRoom) });
    selHelper = new THREE.LineSegments(hGeo, hMat);
    const ctr = new THREE.Vector3(); box.getCenter(ctr);
    if (info && info.isRoom) { ctr.y = 0.03; selHelper.renderOrder = 12; }
    selHelper.position.copy(ctr);
    scene.add(selHelper);

    const isRoom = !!(info && info.isRoom);
    const w = info && Number.isFinite(info.w) ? info.w : Math.max(size.x, size.z);
    const h = info && Number.isFinite(info.h) ? info.h : size.y;
    const d = info && Number.isFinite(info.d) ? info.d : Math.min(size.x, size.z);
    const y0 = info && Number.isFinite(info.y0) ? info.y0 : box.min.y;
    const y1 = info && Number.isFinite(info.y1) ? info.y1 : box.max.y;
    $('insCat').textContent = (info && info.cat) || 'Elemento 3D';
    $('insTitle').textContent = (info && info.name) || 'Componente arquitectónico';
    if (isRoom) {
      $('insWLbl').textContent = 'Ancho (E–O)';
      $('insHLbl').textContent = 'Largo (N–S)';
      $('insDLbl').textContent = 'Altura';
      $('insW').textContent = fmtM(w); $('insWcm').textContent = fmtCm(w);
      $('insH').textContent = fmtM(d); $('insHcm').textContent = fmtCm(d);
      $('insD').textContent = fmtM(h); $('insDcm').textContent = fmtCm(h);
    } else {
      $('insWLbl').textContent = 'Ancho';
      $('insHLbl').textContent = 'Alto';
      $('insDLbl').textContent = 'Prof.';
      $('insW').textContent = fmtM(w); $('insWcm').textContent = fmtCm(w);
      $('insH').textContent = fmtM(h); $('insHcm').textContent = fmtCm(h);
      $('insD').textContent = fmtM(d); $('insDcm').textContent = fmtCm(d);
    }
    const sgn = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2).replace('.', ',') + ' m';
    $('insElev').textContent = `Nivel NPT: ${sgn(y0)} → ${sgn(y1)}`;
    if (isRoom && Number.isFinite(info.area)) {
      $('insExtra').textContent = `Sup. útil: ${info.area.toFixed(2).replace('.', ',')} m²`;
    } else {
      const area = w * h;
      $('insExtra').textContent = area >= 0.05 ? `Sup. frontal: ${area.toFixed(2).replace('.', ',')} m²` : '';
    }
    syncMeasActive(isRoom ? (info.roomKey || '') : '');
    if (!fromList) listRoomItems(isRoom && ROOM_BOUNDS.find(r => r.key === info.roomKey));   // picked from the list: the list stays
    const notes = (info && info.notes && info.notes.length) ? info.notes : [`Volumen envolvente: ${(w * h * d).toFixed(3).replace('.', ',')} m³`];
    const meta = $('insMeta');
    meta.innerHTML = '';
    for (const line of notes) {
      const div = document.createElement('div');
      div.textContent = '• ' + line;
      meta.appendChild(div);
    }
    if (document.querySelector('aside[data-aviso]:not([hidden])')) {   // a card opened over a plan: the shared disclaimer (01-core.js)
      meta.appendChild(Object.assign(document.createElement('div'), { className: 'ins-aviso', textContent: AVISO.short }));
    }
    finishCard(info);                          // finishes to compare (29d-terminaciones.js)
    doorCard(info);                            // a door: open / close, hinge side and clashes (29b-doors.js)
    $('inspector').hidden = false;
    raisePanel($('inspector'));                // a fresh card opens on top of the menu and the HUDs
    render();
  }

  // Build expandable "Medidas de habitaciones" panel dynamically from ROOM_BOUNDS
  (() => {
    const host = $('roomMeasList');
    let curSec = '', listEl = null;
    // sum of the areas as shown (2 decimals each), so the rows add up to the total
    const intSum = ROOM_BOUNDS.filter(r => r.sec === 'Interior').reduce((a, r) => a + Math.round(r.area * 100), 0) / 100;
    $('measTotal').textContent = `${num(intSum)} m² int.`;
    for (const r of ROOM_BOUNDS) {
      if (r.sec !== curSec) {
        curSec = r.sec;
        const h = document.createElement('div');
        h.className = 'zsec';
        h.textContent = curSec;
        host.appendChild(h);
        listEl = document.createElement('div');
        listEl.className = 'zlist';
        host.appendChild(listEl);
      }
      const row = document.createElement('div');
      row.className = 'zitem';
      row.dataset.room = r.key;
      row.title = `${r.name}: ${r.dimTxt} · ${r.areaTxt} · Altura ${num(r.h)} m (doble clic para entrar)`;
      const nm = document.createElement('span');
      nm.className = 'mname';
      nm.textContent = r.name;
      const dm = document.createElement('span');
      dm.className = 'mdim';
      dm.textContent = `${num(r.w)}×${num(r.d)} · ${r.areaTxt}`;
      row.appendChild(nm);
      row.appendChild(dm);
      row.addEventListener('click', () => {
        const pm = roomPickMeshes[r.key];
        if (pm) showInspector(pm, pm.userData.info, true);
      });
      row.tabIndex = 0;                          // keyboard: Tab reaches the row, Enter or Space opens its card
      row.setAttribute('role', 'button');
      row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); row.click(); } });
      row.addEventListener('dblclick', () => {
        activeRoomKey = r.key;
        $('roomJump').value = r.key;
        syncRenderBtn();
        jumpToRoom(r.key);
      });
      listEl.appendChild(row);
    }
  })();
  // Ray-test only what can be picked: hidden subtrees (the other view mode, closed overlays), noPick decor such as the
  // 34k grass tufts, and sprites are skipped outright instead of being intersected and filtered afterwards.
  // Calls raycast() directly, so the static-batch originals parked on their own layer stay pickable while their merged copies are not.
  function pickHits() {
    const hits = [];
    (function walk(o) {
      if (!o.visible || o.userData.noPick) return;
      if (!o.isSprite) o.raycast(raycaster, hits);
      for (const c of o.children) walk(c);
    })(world);
    return hits.sort((a, b) => a.distance - b.distance);
  }
  function findTaggedAncestor(obj) {
    let c = obj;
    while (c && c !== world && c !== scene) {
      if (c.userData && c.userData.info) return c;
      c = c.parent;
    }
    return null;
  }
  let downPt = null;
  canvas.addEventListener('pointerdown', e => { if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey) downPt = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (e.button !== 0 || !downPt) return;
    const distPx = Math.hypot(e.clientX - downPt[0], e.clientY - downPt[1]);
    downPt = null;
    if (placeTool.busy()) return;           // that click places something (29c-place.js)
    if (distPx > 5 || e.ctrlKey || e.metaKey || e.shiftKey) return;   // orbiting or panning, not clicking
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    // A room's label is drawn over everything: touching it goes into that room, whatever stands behind it (the roof, often)
    const label = roomTags.visible && roomTags.children.filter(sp => sp.visible && sp.material.visible).flatMap(sp => { const h = []; sp.raycast(raycaster, h); return h; }).sort((a, b) => a.distance - b.distance)[0];
    if (label) {
      $('roomJump').value = label.object.userData.roomKey;
      $('roomJump').dispatchEvent(new Event('change'));
      return;
    }
    const hits = pickHits();
    for (const hit of hits) {
      const o = hit.object;
      if (wallMode !== 'solid' && o.userData && o.userData.isWall) continue;
      const tagged = findTaggedAncestor(o);
      if (!tagged) continue;
      const info = tagged.userData.info;
      if (info.door) { toggleDoor(info.door); showInspector(info.door.pick, info, true); }   // a click opens or closes it; its card stays
      else showInspector(tagged, info);
      return;
    }
    clearSelection();
  });
  canvas.addEventListener('dblclick', e => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = pickHits();
    let pt = null;
    for (const hit of hits) {
      const o = hit.object;
      if (wallMode !== 'solid' && o.userData && o.userData.isWall) continue;
      pt = hit.point.clone();
      break;
    }
    if (!pt) return;
    if (navMode === 'fp') {
      if (pt.y <= 0.45) {
        const endPos = new THREE.Vector3(pt.x, pt.y + 1.56, pt.z);
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        flyTo(endPos, endPos.clone().addScaledVector(dir, 2.0), 'fp', 320);
      } else {
        const back = camera.position.clone().sub(pt);
        back.y = 0;
        if (back.lengthSq() < 0.01) back.set(0, 0, 1); else back.normalize();
        const endPos = pt.clone().addScaledVector(back, 1.05);
        endPos.y = Math.max(1.42, Math.min(1.68, camera.position.y));
        flyTo(endPos, pt, 'fp', 320);
      }
      return;
    }
    const shift = pt.clone().sub(controls.target);
    const endPos = camera.position.clone().add(shift);
    if (endPos.y < pt.y + 0.5) endPos.y = pt.y + 0.5;
    flyTo(endPos, pt, 'orbit', 260);
  });
  $('insClose').addEventListener('click', clearSelection);
  // Capture phase: while the gallery is open it owns the keyboard, so arrows step once and never pan the camera behind it.
  window.addEventListener('keydown', e => {
    if (!$('renderModal').open) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); closeRenderModal(); }   // our close, not the dialog's own close request
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepRender(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepRender(1); }
  }, true);
  window.addEventListener('keydown', e => { if (e.key === 'Escape') clearSelection(); });

