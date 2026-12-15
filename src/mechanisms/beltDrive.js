import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LINK_GROUP = 2;
const GROUND_GROUP = 1;

export function createBeltDrive(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const y = options.pivotY ?? 3.5;
  const rA = options.radiusA ?? 0.6;
  const rB = options.radiusB ?? 1.0;
  const speed = options.speed ?? 1.5;

  const group = new THREE.Group();
  scene.add(group);

  const centerA = { x: -(rA + rB) / 2, y };
  const centerB = { x: (rA + rB) / 2, y };

  const standBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(rA + rB + 0.4, (y - 0.2) / 2, 0.3)),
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

  const pulleyABody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(rA, rA, 0.12)),
    position: new CANNON.Vec3(centerA.x, centerA.y, z),
  });
  const pulleyBBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(rB, rB, 0.12)),
    position: new CANNON.Vec3(centerB.x, centerB.y, z),
  });
  for (const b of [pulleyABody, pulleyBBody]) {
    b.collisionFilterGroup = LINK_GROUP;
    b.collisionFilterMask = GROUND_GROUP;
  }
  world.addBody(pulleyABody);
  world.addBody(pulleyBBody);
  const standY = (y - 0.2) / 2;
  for (const [body, center] of [[pulleyABody, centerA], [pulleyBBody, centerB]]) {
    world.addConstraint(
      new CANNON.PointToPointConstraint(
        body,
        new CANNON.Vec3(0, 0, 0),
        standBody,
        new CANNON.Vec3(center.x, center.y - standY, 0),
        1e6
      )
    );
  }

  const pulleyAMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rA, rA, 0.24, 24),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  pulleyAMesh.rotation.x = Math.PI / 2;
  const pulleyBMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rB, rB, 0.24, 24),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  pulleyBMesh.rotation.x = Math.PI / 2;
  group.add(pulleyAMesh, pulleyBMesh);
  syncPairs.push({ mesh: pulleyAMesh, body: pulleyABody }, { mesh: pulleyBMesh, body: pulleyBBody });

  const beltGeo = new THREE.BufferGeometry();
  const beltPts = new Float32Array(5 * 3);
  beltGeo.setAttribute('position', new THREE.BufferAttribute(beltPts, 3));
  const belt = new THREE.LineLoop(beltGeo, new THREE.LineBasicMaterial({ color: 0xd7dde4 }));
  group.add(belt);
  const d = centerB.x - centerA.x;
  beltPts.set([
    centerA.x, y + rA, z,
    centerB.x, y + rB, z,
    centerB.x, y - rB, z,
    centerA.x, y - rA, z,
    centerA.x, y + rA, z,
  ]);
  beltGeo.attributes.position.needsUpdate = true;

  let theta = 0;

  return {
    group,
    pulleyABody,
    pulleyBBody,
    update(dt) {
      theta += speed * dt;
      pulleyABody.quaternion.setFromEuler(0, 0, theta);
      pulleyBBody.quaternion.setFromEuler(0, 0, (theta * rA) / rB);
      pulleyABody.angularVelocity.set(0, 0, 0);
      pulleyBBody.angularVelocity.set(0, 0, 0);
      pulleyABody.velocity.set(0, 0, 0);
      pulleyBBody.velocity.set(0, 0, 0);
    },
  };
}
