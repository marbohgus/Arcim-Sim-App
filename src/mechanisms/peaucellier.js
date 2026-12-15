import * as THREE from 'three';

function circleIntersect(c0, r0, c1, r1) {
  const d = Math.hypot(c1.x - c0.x, c1.y - c0.y);
  const a = (r0 * r0 - r1 * r1 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(r0 * r0 - a * a, 0));
  const mx = c0.x + (a * (c1.x - c0.x)) / d;
  const my = c0.y + (a * (c1.y - c0.y)) / d;
  const px = -(c1.y - c0.y) / d;
  const py = (c1.x - c0.x) / d;
  return [
    { x: mx + h * px, y: my + h * py },
    { x: mx - h * px, y: my - h * py },
  ];
}

function makeLink(color = 0x4da3ff) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.1, 0.12),
    new THREE.MeshStandardMaterial({ color })
  );
  mesh.geometry.translate(0.5, 0, 0);
  return mesh;
}

function placeLink(mesh, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  mesh.scale.x = Math.hypot(dx, dy);
  mesh.position.set(from.x, from.y, 0);
  mesh.rotation.z = Math.atan2(dy, dx);
}

export function createPeaucellier(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const F1 = { x: options.pivotX ?? -1.2, y: options.pivotY ?? 2 };
  const F2 = { x: F1.x + 2.4, y: F1.y };
  const L = options.rocker ?? 2.0;
  const speed = options.speed ?? 0.8;

  const group = new THREE.Group();
  group.position.z = z;
  scene.add(group);

  for (const F of [F1, F2]) {
    const pivot = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 16),
      new THREE.MeshStandardMaterial({ color: 0x8a939e })
    );
    pivot.position.set(F.x, F.y, 0);
    group.add(pivot);
  }

  const rocker1 = makeLink(0x4da3ff);
  const rocker2 = makeLink(0x4da3ff);
  const coupler = makeLink(0x66cc88);
  group.add(rocker1, rocker2, coupler);
  const midPoint = new THREE.Mesh(
    new THREE.CircleGeometry(0.09, 16),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  group.add(midPoint);

  let t = 0;

  return {
    group,
    update(dt) {
      t += dt;
      const alpha = Math.PI / 2 + 0.5 * Math.sin(t * speed);
      const A = { x: F1.x + L * Math.cos(alpha), y: F1.y + L * Math.sin(alpha) };
      const couplerLen = Math.hypot(F2.x - F1.x, 0);
      const [B] = circleIntersect(F2, L, A, couplerLen);
      const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      placeLink(rocker1, F1, A);
      placeLink(rocker2, F2, B);
      placeLink(coupler, A, B);
      midPoint.position.set(M.x, M.y, 0);
    },
  };
}
