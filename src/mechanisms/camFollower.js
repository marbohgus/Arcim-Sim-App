import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const GROUND_GROUP = 1;
const CAM_GROUP = 3;
const SPRING_K = 60;
const SPRING_C = 6;

export function createCamFollower(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const pivot = { x: options.pivotX ?? 0, y: options.pivotY ?? 3 };
  const radius = options.radius ?? 0.8;
  const eccentricity = options.eccentricity ?? 0.3;
  const speed = options.speed ?? 1.5;

  const group = new THREE.Group();
  scene.add(group);

  const standBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(0.4, (pivot.y - 0.2) / 2, 0.3)),
    position: new CANNON.Vec3(pivot.x, (pivot.y - 0.2) / 2, z),
  });
  standBody.collisionFilterGroup = 2;
  standBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(standBody);
  const standMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, pivot.y - 0.2, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  standMesh.position.set(pivot.x, (pivot.y - 0.2) / 2, z);
  group.add(standMesh);

  const camBody = new CANNON.Body({
    mass: 2,
    position: new CANNON.Vec3(pivot.x, pivot.y, z),
  });
  const discShape = new CANNON.Cylinder(radius, radius, 0.3, 24);
  const axisFix = new CANNON.Quaternion();
  axisFix.setFromEuler(Math.PI / 2, 0, 0);
  camBody.addShape(discShape, new CANNON.Vec3(eccentricity, 0, 0), axisFix);
  camBody.collisionFilterGroup = CAM_GROUP;
  camBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(camBody);
  world.addConstraint(
    new CANNON.PointToPointConstraint(
      camBody,
      new CANNON.Vec3(0, 0, 0),
      standBody,
      new CANNON.Vec3(0, pivot.y - (pivot.y - 0.2) / 2, 0),
      1e6
    )
  );

  const camMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.3, 24),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  const camPivot = new THREE.Group();
  camMesh.rotation.x = Math.PI / 2;
  camMesh.position.x = eccentricity;
  camPivot.add(camMesh);
  group.add(camPivot);
  syncPairs.push({ mesh: camPivot, body: camBody });

  const railY0 = pivot.y + radius + eccentricity + 0.3;
  const railY1 = railY0 + 3;
  for (const side of [-1, 1]) {
    const rail = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Box(new CANNON.Vec3(0.06, (railY1 - railY0) / 2, 0.3)),
      position: new CANNON.Vec3(pivot.x + side * 0.43, (railY0 + railY1) / 2, z),
    });
    world.addBody(rail);
    const railMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, railY1 - railY0, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x8a939e })
    );
    railMesh.position.set(pivot.x + side * 0.43, (railY0 + railY1) / 2, z);
    group.add(railMesh);
  }

  const restY = pivot.y + radius - eccentricity + 0.5;
  const followerBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(0.35, 0.5, 0.3)),
    position: new CANNON.Vec3(pivot.x, pivot.y + radius + eccentricity + 0.5, z),
  });
  followerBody.collisionFilterGroup = GROUND_GROUP;
  followerBody.collisionFilterMask = GROUND_GROUP | CAM_GROUP;
  world.addBody(followerBody);

  const followerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.0, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  group.add(followerMesh);
  syncPairs.push({ mesh: followerMesh, body: followerBody });

  let theta = 0;

  return {
    group,
    camBody,
    followerBody,
    update(dt) {
      theta += speed * dt;
      camBody.quaternion.setFromEuler(0, 0, theta);
      camBody.angularVelocity.set(0, 0, 0);
      camBody.velocity.set(0, 0, 0);
      followerBody.force.set(
        0,
        -SPRING_K * (followerBody.position.y - restY) - SPRING_C * followerBody.velocity.y,
        0
      );
    },
  };
}
