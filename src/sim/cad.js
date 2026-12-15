import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';

export function convexHull2D(points) {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

export function shapeFromPointCloud(points) {
  const convex = new ConvexGeometry(points);
  const pos = convex.attributes.position;
  const vertices = [];
  const keyMap = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i)},${pos.getY(i)},${pos.getZ(i)}`;
    if (!keyMap.has(key)) {
      keyMap.set(key, vertices.length);
      vertices.push(new CANNON.Vec3(pos.getX(i), pos.getY(i), pos.getZ(i)));
    }
  }
  const faces = [];
  const idx = convex.index;
  const triCount = (idx ? idx.count : pos.count) / 3;
  for (let i = 0; i < triCount; i++) {
    const tri = idx
      ? [idx.getX(i * 3), idx.getX(i * 3 + 1), idx.getX(i * 3 + 2)]
      : [i * 3, i * 3 + 1, i * 3 + 2];
    faces.push(tri.map((vi) => keyMap.get(`${pos.getX(vi)},${pos.getY(vi)},${pos.getZ(vi)}`)));
  }
  const shape = new CANNON.ConvexPolyhedron({ vertices, faces });
  return { shape, geometry: convex };
}

export function createCAD({ camera, world, scene, syncPairs, controls, host }) {
  const cadBodies = [];

  const toolbar = document.createElement('div');
  toolbar.id = 'cad-toolbar';
  if (host) host.appendChild(toolbar);
  const overlay = document.createElement('canvas');
  overlay.id = 'sketch-overlay';
  const bar = document.createElement('div');
  bar.id = 'sketch-bar';
  const depthLabel = document.createElement('label');
  depthLabel.id = 'depth-label';
  const depthInput = document.createElement('input');
  depthInput.type = 'range';
  depthInput.min = 0.2;
  depthInput.max = 2;
  depthInput.step = 0.1;
  depthInput.value = 0.6;
  depthLabel.appendChild(document.createTextNode(`Depth: ${depthInput.value}`));
  depthLabel.appendChild(depthInput);
  const bevelLabel = document.createElement('label');
  bevelLabel.id = 'depth-label';
  const bevelInput = document.createElement('input');
  bevelInput.type = 'range';
  bevelInput.min = 0;
  bevelInput.max = 0.3;
  bevelInput.step = 0.05;
  bevelInput.value = 0;
  bevelLabel.appendChild(document.createTextNode(`Fillet/chamfer: ${bevelInput.value}`));
  bevelLabel.appendChild(bevelInput);
  const confirmBtn = document.createElement('button');
  confirmBtn.textContent = 'Create';
  const holeBtn = document.createElement('button');
  holeBtn.textContent = 'Add hole';
  const pointsToggle = document.createElement('label');
  pointsToggle.id = 'depth-label';
  const pointsCheckbox = document.createElement('input');
  pointsCheckbox.type = 'checkbox';
  pointsToggle.appendChild(pointsCheckbox);
  pointsToggle.appendChild(document.createTextNode('Click points (dimensioned)'));
  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = 'Cancel';
  bar.appendChild(depthLabel);
  bar.appendChild(bevelLabel);
  bar.appendChild(pointsToggle);
  bar.appendChild(confirmBtn);
  bar.appendChild(holeBtn);
  bar.appendChild(cancelBtn);
  document.body.appendChild(toolbar);
  document.body.appendChild(overlay);
  document.body.appendChild(bar);

  const modes = ['box', 'cylinder', 'sphere', 'extrude', 'cut', 'revolve', 'pattern', 'delete'];
  let mode = null;
  for (const m of modes) {
    const btn = document.createElement('button');
    btn.textContent = { box: 'Box', cylinder: 'Cylinder', sphere: 'Sphere', extrude: 'Sketch: extrude', cut: 'Sketch: cut (hole)', revolve: 'Sketch: revolve', pattern: 'Circular pattern', delete: 'Delete body' }[m];
    btn.addEventListener('click', () => setMode(mode === m ? null : m));
    btn.dataset.mode = m;
    toolbar.appendChild(btn);
  }
  const clearBtn = document.createElement('button');
  clearBtn.textContent = 'Clear CAD';
  clearBtn.addEventListener('click', clearAll);
  toolbar.appendChild(clearBtn);
  if (!host) document.body.appendChild(toolbar);

  const ctx = overlay.getContext('2d');
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let sketching = false;
  let drawing = false;
  let screenPts = [];
  let loops = [];
  let pointsMode = false;
  let cursor = null;

  function resize() {
    overlay.width = window.innerWidth;
    overlay.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function setMode(m) {
    mode = m;
    for (const btn of toolbar.querySelectorAll('button')) {
      btn.classList.toggle('active', btn.dataset.mode === m);
    }
    const isSketch = m === 'extrude' || m === 'revolve' || m === 'cut';
    overlay.style.display = isSketch ? 'block' : 'none';
    bar.style.display = isSketch ? 'flex' : 'none';
    patternBar.style.display = m === 'pattern' ? 'flex' : 'none';
    holeBtn.style.display = m === 'cut' ? 'inline-block' : 'none';
    controls.enabled = !isSketch;
    if (isSketch) {
      screenPts = [];
      loops = [];
      drawSketch();
    }
  }

  function setPointer(e) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  function sketchPlane() {
    const normal = camera.getWorldDirection(new THREE.Vector3());
    return new THREE.Plane().setFromNormalAndCoplanarPoint(normal, controls.target);
  }

  function toLocal(e) {
    setPointer(e);
    raycaster.setFromCamera(pointer, camera);
    const plane = sketchPlane();
    const hit = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    if (!hit) return null;
    const normal = plane.normal;
    const basisX = new THREE.Vector3(1, 0, 0).cross(normal).normalize();
    const basisY = normal.clone().cross(basisX).normalize();
    const origin = plane.coplanarPoint(new THREE.Vector3());
    const d = hit.clone().sub(origin);
    return { point: hit, basisX, basisY, normal, origin, u: d.dot(basisX), v: d.dot(basisY) };
  }

  function drawSketch() {
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    const all = [...loops, screenPts];
    for (let li = 0; li < all.length; li++) {
      const pts = all[li];
      if (pts.length < 2) continue;
      const isCurrent = li === all.length - 1;
      ctx.strokeStyle = isCurrent ? '#4da3ff' : '#ff8a4d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (const p of pts) ctx.lineTo(p.x, p.y);
      if (isCurrent && pts.length >= 3) ctx.closePath();
      ctx.stroke();
      if (isCurrent && pointsMode) {
        ctx.fillStyle = '#4da3ff';
        for (const p of pts) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#d7dde4';
        ctx.font = '11px system-ui';
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          if (i === pts.length - 1 && pts.length < 3) break;
          const la = toLocal({ clientX: a.x, clientY: a.y });
          const lb = toLocal({ clientX: b.x, clientY: b.y });
          if (!la || !lb) continue;
          const len = Math.hypot(la.u - lb.u, la.v - lb.v);
          ctx.fillText(len.toFixed(2), (a.x + b.x) / 2 + 6, (a.y + b.y) / 2 - 6);
        }
      }
    }
  }

  function spawnBody(geometry, color) {
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox;
    const half = new CANNON.Vec3(
      (bb.max.x - bb.min.x) / 2,
      (bb.max.y - bb.min.y) / 2,
      (bb.max.z - bb.min.z) / 2
    );
    const body = new CANNON.Body({ mass: 2, shape: new CANNON.Box(half) });
    const target = controls.target.clone();
    target.y += 1.5;
    body.position.copy(target);
    world.addBody(body);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color }));
    scene.add(mesh);
    syncPairs.push({ mesh, body });
    cadBodies.push({ mesh, body });
    return { mesh, body };
  }

  function spawnPrimitive(type) {
    const target = controls.target.clone();
    target.y += 1.5;
    let shape, geometry, color;
    if (type === 'box') {
      shape = new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5));
      geometry = new THREE.BoxGeometry(1, 1, 1);
      color = 0xcc88ff;
    } else if (type === 'cylinder') {
      shape = new CANNON.Cylinder(0.4, 0.4, 0.8, 16);
      geometry = new THREE.CylinderGeometry(0.4, 0.4, 0.8, 16);
      color = 0x88ccff;
    } else {
      shape = new CANNON.Sphere(0.5);
      geometry = new THREE.SphereGeometry(0.5, 24, 16);
      color = 0xff88cc;
    }
    const body = new CANNON.Body({ mass: 2, shape });
    body.position.copy(target);
    world.addBody(body);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color }));
    scene.add(mesh);
    syncPairs.push({ mesh, body });
    cadBodies.push({ mesh, body });
  }

  function createFromSketch() {
    const allLoops = [...loops, screenPts].filter((l) => l.length >= 3);
    if (mode === 'cut' ? allLoops.length < 1 : allLoops.length < 1 || screenPts.length < 3) return;
    const firstPts = mode === 'cut' ? allLoops[0] : screenPts;
    const locals = firstPts.map((sp) => toLocal({ clientX: sp.x, clientY: sp.y }));
    if (locals.some((l) => !l)) return;
    const { basisX, basisY, normal, origin } = locals[0];
    const to2D = (pts) =>
      pts.map((sp) => {
        const l = toLocal({ clientX: sp.x, clientY: sp.y });
        return { x: l.u, y: l.v };
      });
    const pts2D = to2D(firstPts);
    const depth = Number(depthInput.value);

    const bevel = Number(bevelInput.value);
    const bevelOpts = bevel > 0
      ? { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 }
      : { depth, bevelEnabled: false };

    if (mode === 'cut') {
      const outer = convexHull2D(pts2D);
      const shape = new THREE.Shape(outer.map((p) => new THREE.Vector2(p.x, p.y)));
      for (const holeLoop of allLoops.slice(1)) {
        const holeHull = convexHull2D(to2D(holeLoop));
        if (holeHull.length >= 3) {
          shape.holes.push(new THREE.Path(holeHull.map((p) => new THREE.Vector2(p.x, p.y))));
        }
      }
      const geometry = new THREE.ExtrudeGeometry(shape, bevelOpts);
      geometry.translate(0, 0, -depth / 2);
      const { mesh, body } = spawnBody(geometry, 0xcc88ff);
      const m = new THREE.Matrix4().makeBasis(basisX, basisY, normal);
      body.position.set(origin.x, origin.y, origin.z);
      const q = new CANNON.Quaternion();
      q.set(m.elements[0], m.elements[1], m.elements[2], m.elements[3]);
      body.quaternion.copy(q);
      mesh.position.copy(body.position);
      mesh.quaternion.copy(mesh.quaternion.setFromRotationMatrix(m));
      setMode(null);
      return;
    }

    if (mode === 'extrude') {
      const hull = convexHull2D(pts2D);
      if (hull.length < 3) return;
      const shape = new THREE.Shape(hull.map((p) => new THREE.Vector2(p.x, p.y)));
      const geometry = new THREE.ExtrudeGeometry(shape, bevelOpts);
      geometry.translate(0, 0, -depth / 2);
      const { mesh, body } = spawnBody(geometry, 0xcc88ff);
      const m = new THREE.Matrix4().makeBasis(basisX, basisY, normal);
      body.position.set(origin.x, origin.y, origin.z);
      const q = new CANNON.Quaternion();
      q.set(m.elements[0], m.elements[1], m.elements[2], m.elements[3]);
      body.quaternion.copy(q);
      mesh.position.copy(body.position);
      mesh.quaternion.copy(mesh.quaternion.setFromRotationMatrix(m));
    } else {
      const axisX = Math.min(...pts2D.map((p) => p.x));
      const profile = pts2D.map((p) => new THREE.Vector2(Math.max(p.x - axisX, 0.01), p.y));
      const lathe = new THREE.LatheGeometry(profile, 24);
      const { mesh, body } = spawnBody(lathe, 0xffaa66);
      const m = new THREE.Matrix4().makeBasis(basisX, basisY, normal);
      body.position.set(origin.x + axisX * basisX.x, origin.y + axisX * basisX.y, origin.z + axisX * basisX.z);
      const q = new CANNON.Quaternion();
      q.set(m.elements[0], m.elements[1], m.elements[2], m.elements[3]);
      body.quaternion.copy(q);
      mesh.position.copy(body.position);
      mesh.quaternion.copy(mesh.quaternion.setFromRotationMatrix(m));
    }
    setMode(null);
  }

  const patternBar = document.createElement('div');
  patternBar.id = 'sketch-bar';
  const countLabel = document.createElement('label');
  countLabel.id = 'depth-label';
  const countInput = document.createElement('input');
  countInput.type = 'number';
  countInput.min = 2;
  countInput.max = 24;
  countInput.value = 6;
  countLabel.appendChild(document.createTextNode('Count'));
  countLabel.appendChild(countInput);
  const radiusLabel = document.createElement('label');
  radiusLabel.id = 'depth-label';
  const radiusInput = document.createElement('input');
  radiusInput.type = 'number';
  radiusInput.min = 0.5;
  radiusInput.max = 10;
  radiusInput.step = 0.5;
  radiusInput.value = 2.5;
  radiusLabel.appendChild(document.createTextNode('Radius'));
  radiusLabel.appendChild(radiusInput);
  patternBar.appendChild(countLabel);
  patternBar.appendChild(radiusLabel);
  document.body.appendChild(patternBar);

  function patternAt(e) {
    setPointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(cadBodies.map((c) => c.mesh), false);
    if (!hits.length) return;
    const src = cadBodies.find((c) => c.mesh === hits[0].object);
    if (!src) return;
    const count = Math.max(2, Number(countInput.value) || 2);
    const radius = Number(radiusInput.value) || 2;
    const center = controls.target.clone();
    center.y = src.body.position.y;
    const srcGeo = src.mesh.geometry;
    const srcColor = src.mesh.material.color.getHex();
    for (let i = 1; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const body = new CANNON.Body({ mass: 2, shape: src.body.shapes[0].clone() });
      body.position.set(
        center.x + Math.cos(a) * radius,
        src.body.position.y,
        center.z + Math.sin(a) * radius
      );
      body.quaternion.copy(src.body.quaternion);
      world.addBody(body);
      const mesh = new THREE.Mesh(srcGeo, new THREE.MeshStandardMaterial({ color: srcColor }));
      scene.add(mesh);
      syncPairs.push({ mesh, body });
      cadBodies.push({ mesh, body });
    }
  }

  function deleteAt(e) {
    setPointer(e);
    raycaster.setFromCamera(pointer, camera);
    const meshes = cadBodies.map((c) => c.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return;
    const mesh = hits[0].object;
    const i = cadBodies.findIndex((c) => c.mesh === mesh);
    if (i < 0) return;
    const { body } = cadBodies[i];
    world.removeBody(body);
    scene.remove(mesh);
    const si = syncPairs.findIndex((p) => p.mesh === mesh);
    if (si >= 0) syncPairs.splice(si, 1);
    cadBodies.splice(i, 1);
  }

  function clearAll() {
    for (const { mesh, body } of [...cadBodies]) {
      world.removeBody(body);
      scene.remove(mesh);
      const si = syncPairs.findIndex((p) => p.mesh === mesh);
      if (si >= 0) syncPairs.splice(si, 1);
    }
    cadBodies.length = 0;
  }

  function onDown(e) {
    if (!mode) return;
    if (mode === 'extrude' || mode === 'revolve' || mode === 'cut') {
      e.stopPropagation();
      if (pointsMode) {
        screenPts.push({ x: e.clientX, y: e.clientY });
        drawSketch();
      } else {
        drawing = true;
        screenPts = [{ x: e.clientX, y: e.clientY }];
        drawSketch();
      }
    } else if (mode === 'delete') {
      e.stopPropagation();
      deleteAt(e);
    } else if (mode === 'pattern') {
      e.stopPropagation();
      patternAt(e);
    } else {
      spawnPrimitive(mode);
    }
  }

  function onMove(e) {
    if (drawing && screenPts && !pointsMode) {
      screenPts.push({ x: e.clientX, y: e.clientY });
      drawSketch();
    }
  }

  function onUp() {
    drawing = false;
  }

  confirmBtn.addEventListener('click', createFromSketch);
  holeBtn.addEventListener('click', () => {
    if (screenPts.length >= 3) {
      loops.push(screenPts);
      screenPts = [];
      drawSketch();
    }
  });
  cancelBtn.addEventListener('click', () => setMode(null));
  depthInput.addEventListener('input', () => {
    depthLabel.firstChild.textContent = `Depth: ${depthInput.value}`;
  });
  bevelInput.addEventListener('input', () => {
    bevelLabel.firstChild.textContent = `Fillet/chamfer: ${bevelInput.value}`;
  });
  pointsCheckbox.addEventListener('change', () => {
    pointsMode = pointsCheckbox.checked;
    screenPts = [];
    drawSketch();
  });
  window.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  return { clearAll };
}
