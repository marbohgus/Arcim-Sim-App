import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LINK_GROUP = 2;
const GROUND_GROUP = 1;

export function createScotchYoke(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const pivot = { x: options.pivotX ?? -1.5, y: options.pivotY ?? 3 };
  const r = options.crank ?? 1.0;
  const speed = options.speed ?? 1.5;

  const group = new THREE.Group();
  scene.add(group);

  const standBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(0.3, (pivot.y - 0.2) / 2, 0.3)),
    position: new CANNON.Vec3(pivot.x, (pivot.y - 0.2) / 2, z),
  });
  standBody.collisionFilterGroup = LINK_GROUP;
  standBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(standBody);
  const standMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, pivot.y - 0.2, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  standMesh.position.set(pivot.x, (pivot.y - 0.2) / 2, z);
  group.add(standMesh);

  const railTop = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(3, 0.08, 0.35)),
    position: new CANNON.Vec3(1.5, pivot.y + 0.55, z),
  });
  const railBottom = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(3, 0.08, 0.35)),
    position: new CANNON.Vec3(1.5, pivot.y - 0.55, z),
  });
  world.addBody(railTop);
  world.addBody(railBottom);
  for (const ry of [pivot.y + 0.55, pivot.y - 0.55]) {
    const railMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.16, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x8a939e })
    );
    railMesh.position.set(1.5, ry, z);
    group.add(railMesh);
  }

  const wheelBody = new CANNON.Body({
    mass: 1e6,
    position: new CANNON.Vec3(pivot.x, pivot.y, z),
  });
  const discShape = new CANNON.Cylinder(r, r, 0.2, 20);
  const pinShape = new CANNON.Sphere(0.12);
  const axisFix = new CANNON.Quaternion();
  axisFix.setFromEuler(Math.PI / 2, 0, 0);
  wheelBody.addShape(discShape, new CANNON.Vec3(0, 0, 0), axisFix);
  wheelBody.addShape(pinShape, new CANNON.Vec3(r, 0, 0));
  wheelBody.collisionFilterGroup = LINK_GROUP;
  wheelBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(wheelBody);
  world.addConstraint(
    new CANNON.PointToPointConstraint(
      wheelBody,
      new CANNON.Vec3(0, 0, 0),
      standBody,
      new CANNON.Vec3(0, pivot.y - (pivot.y - 0.2) / 2, 0),
      1e6
    )
  );

  const wheelMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.2, 20),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  wheelMesh.rotation.x = Math.PI / 2;
  const pinMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe066 })
  );
  pinMesh.position.set(r, 0, 0);
  wheelMesh.add(pinMesh);
  group.add(wheelMesh);
  syncPairs.push({ mesh: wheelMesh, body: wheelBody });

  const yokeX0 = pivot.x + r + 0.6;
  const yokeBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(0.25, 0.45, 0.3)),
    position: new CANNON.Vec3(yokeX0, pivot.y, z),
  });
  yokeBody.collisionFilterGroup = GROUND_GROUP;
  yokeBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(yokeBody);

  const yokeMesh = new THREE.Group();
  const yokeBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.9, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  const slotWallTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.25, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xcc7a3d })
  );
  slotWallTop.position.y = 0.33;
  const slotWallBottom = slotWallTop.clone();
  slotWallBottom.position.y = -0.33;
  yokeMesh.add(yokeBlock, slotWallTop, slotWallBottom);
  group.add(yokeMesh);
  syncPairs.push({ mesh: yokeMesh, body: yokeBody });

  let theta = 0;

  return {
    group,
    wheelBody,
    yokeBody,
    update(dt) {
      theta += speed * dt;
      wheelBody.quaternion.setFromEuler(0, 0, theta);
      wheelBody.angularVelocity.set(0, 0, 0);
      wheelBody.velocity.set(0, 0, 0);
      yokeBody.position.x = yokeX0 + r * Math.cos(theta);
      yokeBody.velocity.set(0, 0, 0);
    },
  };
}
