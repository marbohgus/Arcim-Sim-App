import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LINK_GROUP = 2;
const GROUND_GROUP = 1;

function solveCouplerPoint(A, B, r1, r2, r3, crankAngle) {
  const e1 = { x: A.x + r1 * Math.cos(crankAngle), y: A.y + r1 * Math.sin(crankAngle) };
  const dx = B.x - e1.x;
  const dy = B.y - e1.y;
  const d = Math.hypot(dx, dy);
  const a = (r2 * r2 - r3 * r3 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(r2 * r2 - a * a, 0));
  const px = e1.x + (a * dx) / d;
  const py = e1.y + (a * dy) / d;
  return { e1, e2: { x: px - (h * dy) / d, y: py + (h * dx) / d } };
}

function pin(world, bodyA, pivotA, bodyB, pivotB) {
  world.addConstraint(
    new CANNON.PointToPointConstraint(
      bodyA,
      new CANNON.Vec3(pivotA.x, pivotA.y, 0),
      bodyB,
      new CANNON.Vec3(pivotB.x, pivotB.y, 0),
      1e6
    )
  );
}

export function createFourBar(world, scene, syncPairs, options = {}) {
  const A = { x: -1.5, y: options.pivotY ?? 2.5 };
  const B = { x: 1.5, y: A.y };
  const r1 = options.crank ?? 1.0;
  const r2 = options.coupler ?? 2.5;
  const r3 = options.rocker ?? 2.0;
  const speed = options.speed ?? 1.5;
  const z = options.z ?? 0;

  const group = new THREE.Group();
  scene.add(group);

  const baseBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(1.7, 0.2, 0.3)),
    position: new CANNON.Vec3(0, A.y, z),
  });
  world.addBody(baseBody);
  const baseMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.4, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  baseMesh.position.set(0, A.y, z);
  group.add(baseMesh);

  const { e1, e2 } = solveCouplerPoint(A, B, r1, r2, r3, 0);

  const crankBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(r1 / 2, 0.08, 0.15)),
    position: new CANNON.Vec3((A.x + e1.x) / 2, (A.y + e1.y) / 2, z),
  });
  world.addBody(crankBody);

  const couplerAngle = Math.atan2(e2.y - e1.y, e2.x - e1.x);
  const couplerBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(r2 / 2, 0.08, 0.15)),
    position: new CANNON.Vec3((e1.x + e2.x) / 2, (e1.y + e2.y) / 2, z),
  });
  couplerBody.quaternion.setFromEuler(0, 0, couplerAngle);
  world.addBody(couplerBody);

  const rockerAngle = Math.atan2(e2.y - B.y, e2.x - B.x);
  const rockerBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(r3 / 2, 0.08, 0.15)),
    position: new CANNON.Vec3((B.x + e2.x) / 2, (B.y + e2.y) / 2, z),
  });
  rockerBody.quaternion.setFromEuler(0, 0, rockerAngle);
  world.addBody(rockerBody);

  for (const body of [crankBody, couplerBody, rockerBody]) {
    body.collisionFilterGroup = LINK_GROUP;
    body.collisionFilterMask = GROUND_GROUP;
  }

  pin(world, crankBody, { x: -r1 / 2, y: 0 }, baseBody, A);
  pin(world, couplerBody, { x: -r2 / 2, y: 0 }, crankBody, { x: r1 / 2, y: 0 });
  pin(world, couplerBody, { x: r2 / 2, y: 0 }, rockerBody, { x: r3 / 2, y: 0 });
  pin(world, rockerBody, { x: -r3 / 2, y: 0 }, baseBody, B);

  const crankMesh = new THREE.Mesh(
    new THREE.BoxGeometry(r1, 0.16, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  const couplerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(r2, 0.16, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x66cc88 })
  );
  const rockerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(r3, 0.16, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  group.add(crankMesh, couplerMesh, rockerMesh);
  syncPairs.push(
    { mesh: crankMesh, body: crankBody },
    { mesh: couplerMesh, body: couplerBody },
    { mesh: rockerMesh, body: rockerBody }
  );

  return {
    group,
    update() {
      crankBody.angularVelocity.set(0, 0, speed);
    },
  };
}
