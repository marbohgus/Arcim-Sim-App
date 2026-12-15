import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LINK_GROUP = 2;
const GROUND_GROUP = 1;

function makeGearMesh(radius, teeth, color) {
  const gear = new THREE.Group();
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.3, 24),
    new THREE.MeshStandardMaterial({ color })
  );
  wheel.rotation.x = Math.PI / 2;
  gear.add(wheel);
  const toothGeo = new THREE.BoxGeometry(0.16, 0.32, 0.3);
  for (let i = 0; i < teeth; i++) {
    const tooth = new THREE.Mesh(toothGeo, wheel.material);
    const a = (i / teeth) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * (radius + 0.08), Math.sin(a) * (radius + 0.08), 0);
    tooth.rotation.z = a;
    gear.add(tooth);
  }
  return gear;
}

export function createGears(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const y = options.pivotY ?? 3;
  const rA = options.radiusA ?? 1.0;
  const rB = options.radiusB ?? 1.5;
  const speed = options.speed ?? 1.5;
  const teethA = options.teethA ?? Math.round(rA * 12);
  const teethB = options.teethB ?? Math.round(rB * 12);

  const group = new THREE.Group();
  scene.add(group);

  const centerA = { x: -(rA + rB) / 2, y };
  const centerB = { x: (rA + rB) / 2, y };

  const standBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(rA + rB + 0.4, y - 0.2, 0.3)),
    position: new CANNON.Vec3(0, (y - 0.2) / 2, z),
  });
  standBody.collisionFilterGroup = LINK_GROUP;
  standBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(standBody);
  const standMesh = new THREE.Mesh(
    new THREE.BoxGeometry(rA + rB + 0.4, y - 0.2, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  standMesh.position.set(0, (y - 0.2) / 2, z);
  group.add(standMesh);

  const gearABody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(rA, rA, 0.15)),
    position: new CANNON.Vec3(centerA.x, centerA.y, z),
  });
  const gearBBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(rB, rB, 0.15)),
    position: new CANNON.Vec3(centerB.x, centerB.y, z),
  });
  world.addBody(gearABody);
  world.addBody(gearBBody);
  for (const body of [gearABody, gearBBody]) {
    body.collisionFilterGroup = LINK_GROUP;
    body.collisionFilterMask = GROUND_GROUP;
  }

  const standY = (y - 0.2) / 2;
  const pin = (body, center) =>
    world.addConstraint(
      new CANNON.PointToPointConstraint(
        body,
        new CANNON.Vec3(0, 0, 0),
        standBody,
        new CANNON.Vec3(center.x, center.y - standY, 0),
        1e6
      )
    );
  pin(gearABody, centerA);
  pin(gearBBody, centerB);

  const gearAMesh = makeGearMesh(rA, teethA, 0x4da3ff);
  const gearBMesh = makeGearMesh(rB, teethB, 0xff8a4d);
  group.add(gearAMesh, gearBMesh);
  syncPairs.push(
    { mesh: gearAMesh, body: gearABody },
    { mesh: gearBMesh, body: gearBBody }
  );

  let theta = 0;

  return {
    group,
    gearABody,
    gearBBody,
    update(dt) {
      theta += speed * dt;
      gearABody.quaternion.setFromEuler(0, 0, theta);
      gearBBody.quaternion.setFromEuler(0, 0, (-theta * rA) / rB);
      gearABody.angularVelocity.set(0, 0, 0);
      gearBBody.angularVelocity.set(0, 0, 0);
      gearABody.velocity.set(0, 0, 0);
      gearBBody.velocity.set(0, 0, 0);
    },
  };
}
