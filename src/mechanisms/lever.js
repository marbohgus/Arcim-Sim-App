import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export function createLever(world, scene, syncPairs, options = {}) {
  const length = options.length ?? 6;
  const height = options.height ?? 2.5;

  const group = new THREE.Group();
  scene.add(group);

  const fulcrumBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(0.3, height / 2, 0.3)),
    position: new CANNON.Vec3(0, height / 2, 0),
  });
  world.addBody(fulcrumBody);

  const beamBody = new CANNON.Body({
    mass: 2,
    shape: new CANNON.Box(new CANNON.Vec3(length / 2, 0.15, 0.3)),
    position: new CANNON.Vec3(0, height + 0.3, 0),
  });
  beamBody.collisionFilterGroup = 2;
  beamBody.collisionFilterMask = 1;
  world.addBody(beamBody);

  const hinge = new CANNON.HingeConstraint(beamBody, fulcrumBody, {
    pivotA: new CANNON.Vec3(0, -0.3, 0),
    pivotB: new CANNON.Vec3(0, height / 2, 0),
    axisA: new CANNON.Vec3(0, 0, 1),
    axisB: new CANNON.Vec3(0, 0, 1),
    maxForce: 1e6,
  });
  world.addConstraint(hinge);

  const fulcrumMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, height, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  group.add(fulcrumMesh);
  syncPairs.push({ mesh: fulcrumMesh, body: fulcrumBody });

  const beamMesh = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.3, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  group.add(beamMesh);
  syncPairs.push({ mesh: beamMesh, body: beamBody });

  const ballBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Sphere(0.35),
    position: new CANNON.Vec3(-length / 2 + 0.7, height + 2.5, 0),
  });
  world.addBody(ballBody);

  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 32, 16),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  group.add(ballMesh);
  syncPairs.push({ mesh: ballMesh, body: ballBody });

  return { group, beamBody, ballBody, hinge, update() {} };
}
