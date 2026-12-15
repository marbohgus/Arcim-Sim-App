import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LINK_GROUP = 2;
const GROUND_GROUP = 1;

export function createPendulum(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const topY = options.topY ?? 5;
  const length = options.length ?? 2.5;
  const mass = options.mass ?? 1;
  const startAngle = options.startAngle ?? 0.6;

  const group = new THREE.Group();
  scene.add(group);

  const supportBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(1.2, 0.15, 0.3)),
    position: new CANNON.Vec3(0, topY, z),
  });
  world.addBody(supportBody);
  const supportMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.3, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  supportMesh.position.set(0, topY, z);
  group.add(supportMesh);

  const rodBody = new CANNON.Body({
    mass,
    shape: new CANNON.Box(new CANNON.Vec3(0.06, length / 2, 0.06)),
    position: new CANNON.Vec3(
      Math.sin(startAngle) * length / 2,
      topY - Math.cos(startAngle) * length / 2,
      z
    ),
  });
  rodBody.quaternion.setFromEuler(0, 0, startAngle);
  rodBody.collisionFilterGroup = LINK_GROUP;
  rodBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(rodBody);

  world.addConstraint(
    new CANNON.PointToPointConstraint(
      rodBody,
      new CANNON.Vec3(0, length / 2, 0),
      supportBody,
      new CANNON.Vec3(0, 0, 0),
      1e6
    )
  );

  const rodMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, length, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  const bobMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 24, 12),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  bobMesh.position.y = -length / 2;
  rodMesh.add(bobMesh);
  group.add(rodMesh);
  syncPairs.push({ mesh: rodMesh, body: rodBody });

  return { group, rodBody, update() {} };
}
