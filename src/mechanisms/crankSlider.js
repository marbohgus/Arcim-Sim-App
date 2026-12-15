import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LINK_GROUP = 2;
const GROUND_GROUP = 1;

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

export function createCrankSlider(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const pivot = { x: options.pivotX ?? -1.5, y: options.pivotY ?? 3 };
  const r1 = options.crank ?? 1.0;
  const r2 = options.rod ?? 3.0;
  const speed = options.speed ?? 1.5;

  const group = new THREE.Group();
  scene.add(group);

  const baseBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(0.25, 1.5, 0.3)),
    position: new CANNON.Vec3(pivot.x, pivot.y - 1.5, z),
  });
  baseBody.collisionFilterGroup = LINK_GROUP;
  baseBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(baseBody);
  const baseMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 3, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  baseMesh.position.set(pivot.x, pivot.y - 1.5, z);
  group.add(baseMesh);

  const railTop = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(4, 0.08, 0.35)),
    position: new CANNON.Vec3(0.5, pivot.y + 0.42, z),
  });
  const railBottom = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(4, 0.08, 0.35)),
    position: new CANNON.Vec3(0.5, pivot.y - 0.42, z),
  });
  world.addBody(railTop);
  world.addBody(railBottom);
  for (const [body, y] of [[railTop, pivot.y + 0.42], [railBottom, pivot.y - 0.42]]) {
    const railMesh = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.16, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x8a939e })
    );
    railMesh.position.set(0.5, y, z);
    group.add(railMesh);
  }

  const e1 = { x: pivot.x + r1, y: pivot.y };
  const sliderX = e1.x + r2;

  const crankBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(r1 / 2, 0.08, 0.15)),
    position: new CANNON.Vec3((pivot.x + e1.x) / 2, pivot.y, z),
  });
  const rodBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(r2 / 2, 0.07, 0.13)),
    position: new CANNON.Vec3((e1.x + sliderX) / 2, pivot.y, z),
  });
  const sliderBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(0.4, 0.3, 0.3)),
    position: new CANNON.Vec3(sliderX, pivot.y, z),
  });
  world.addBody(crankBody);
  world.addBody(rodBody);
  world.addBody(sliderBody);

  for (const body of [crankBody, rodBody]) {
    body.collisionFilterGroup = LINK_GROUP;
    body.collisionFilterMask = GROUND_GROUP;
  }
  sliderBody.collisionFilterGroup = GROUND_GROUP;
  sliderBody.collisionFilterMask = GROUND_GROUP;

  pin(world, crankBody, { x: -r1 / 2, y: 0 }, baseBody, { x: 0, y: 1.5 });
  pin(world, rodBody, { x: -r2 / 2, y: 0 }, crankBody, { x: r1 / 2, y: 0 });
  pin(world, rodBody, { x: r2 / 2, y: 0 }, sliderBody, { x: 0, y: 0 });

  const crankMesh = new THREE.Mesh(
    new THREE.BoxGeometry(r1, 0.16, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  const rodMesh = new THREE.Mesh(
    new THREE.BoxGeometry(r2, 0.14, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x66cc88 })
  );
  const sliderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.6, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  group.add(crankMesh, rodMesh, sliderMesh);
  syncPairs.push(
    { mesh: crankMesh, body: crankBody },
    { mesh: rodMesh, body: rodBody },
    { mesh: sliderMesh, body: sliderBody }
  );

  let theta = 0;

  return {
    group,
    sliderBody,
    crankBody,
    update(dt) {
      theta += speed * dt;
      crankBody.quaternion.setFromEuler(0, 0, theta);
      crankBody.angularVelocity.set(0, 0, 0);
      crankBody.velocity.set(0, 0, 0);
    },
  };
}
