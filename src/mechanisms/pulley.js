import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LINK_GROUP = 2;
const GROUND_GROUP = 1;

export function createPulley(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const topY = options.topY ?? 5;
  const radius = options.radius ?? 0.5;
  const massA = options.massA ?? 2;
  const massB = options.massB ?? 1;

  const group = new THREE.Group();
  scene.add(group);

  const beamBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(1.2, 0.15, 0.3)),
    position: new CANNON.Vec3(0, topY, z),
  });
  world.addBody(beamBody);
  const beamMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.3, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  beamMesh.position.set(0, topY, z);
  group.add(beamMesh);

  const pulleyBody = new CANNON.Body({
    mass: 0.5,
    shape: new CANNON.Box(new CANNON.Vec3(radius, radius, 0.12)),
    position: new CANNON.Vec3(0, topY - radius - 0.05, z),
  });
  pulleyBody.collisionFilterGroup = LINK_GROUP;
  pulleyBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(pulleyBody);
  world.addConstraint(
    new CANNON.PointToPointConstraint(
      pulleyBody,
      new CANNON.Vec3(0, 0, 0),
      beamBody,
      new CANNON.Vec3(0, -radius - 0.05, 0),
      1e6
    )
  );
  const pulleyMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.24, 20),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  pulleyMesh.rotation.x = Math.PI / 2;
  group.add(pulleyMesh);
  syncPairs.push({ mesh: pulleyMesh, body: pulleyBody });

  const weightA = new CANNON.Body({
    mass: massA,
    shape: new CANNON.Box(new CANNON.Vec3(0.3, 0.3, 0.3)),
    position: new CANNON.Vec3(-radius, topY - radius - 1.2, z),
  });
  const weightB = new CANNON.Body({
    mass: massB,
    shape: new CANNON.Box(new CANNON.Vec3(0.3, 0.3, 0.3)),
    position: new CANNON.Vec3(radius, topY - radius - 2.2, z),
  });
  for (const w of [weightA, weightB]) {
    w.collisionFilterGroup = LINK_GROUP;
    w.collisionFilterMask = GROUND_GROUP;
  }
  world.addBody(weightA);
  world.addBody(weightB);
  const meshA = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.6, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  const meshB = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.6, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x66cc88 })
  );
  group.add(meshA, meshB);
  syncPairs.push({ mesh: meshA, body: weightA }, { mesh: meshB, body: weightB });

  const ropeGeo = new THREE.BufferGeometry();
  const ropePts = new Float32Array(4 * 3);
  ropeGeo.setAttribute('position', new THREE.BufferAttribute(ropePts, 3));
  const rope = new THREE.Line(
    ropeGeo,
    new THREE.LineBasicMaterial({ color: 0xd7dde4 })
  );
  group.add(rope);

  const ropeLength = weightA.position.y + weightB.position.y;
  let pulleyAngle = 0;

  return {
    group,
    weightA,
    weightB,
    pulleyBody,
    update(dt) {
      const wA = massB / (massA + massB);
      const wB = massA / (massA + massB);
      const err = weightA.position.y + weightB.position.y - ropeLength;
      weightA.position.y -= err * wA;
      weightB.position.y -= err * wB;
      const vErr = weightA.velocity.y + weightB.velocity.y;
      weightA.velocity.y -= vErr * wA;
      weightB.velocity.y -= vErr * wB;
      pulleyAngle += (weightA.velocity.y / radius) * dt;
      pulleyBody.quaternion.setFromEuler(0, 0, pulleyAngle);
      pulleyBody.angularVelocity.set(0, 0, 0);
      pulleyBody.velocity.set(0, 0, 0);

      ropePts.set([
        weightA.position.x, weightA.position.y + 0.3, z,
        -radius, topY - 0.05, z,
        radius, topY - 0.05, z,
        weightB.position.x, weightB.position.y + 0.3, z,
      ]);
      ropeGeo.attributes.position.needsUpdate = true;
    },
  };
}
