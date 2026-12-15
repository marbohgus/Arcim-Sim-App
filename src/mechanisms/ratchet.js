import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const GROUND_GROUP = 1;
const WHEEL_GROUP = 3;
const PAWL_GROUP = 2;

export function createRatchet(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const y = options.pivotY ?? 3;
  const radius = options.radius ?? 0.9;
  const teeth = options.teeth ?? 12;
  const speed = options.speed ?? 1.0;

  const group = new THREE.Group();
  scene.add(group);

  const standBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(0.3, (y - 0.2) / 2, 0.3)),
    position: new CANNON.Vec3(0, (y - 0.2) / 2, z),
  });
  standBody.collisionFilterGroup = 2;
  standBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(standBody);
  const standMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, y - 0.2, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  standMesh.position.set(0, (y - 0.2) / 2, z);
  group.add(standMesh);

  const wheelBody = new CANNON.Body({
    mass: 1e6,
    position: new CANNON.Vec3(0, y, z),
  });
  const discShape = new CANNON.Cylinder(radius, radius, 0.25, 24);
  const axisFix = new CANNON.Quaternion();
  axisFix.setFromEuler(Math.PI / 2, 0, 0);
  wheelBody.addShape(discShape, new CANNON.Vec3(0, 0, 0), axisFix);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const toothShape = new CANNON.Box(new CANNON.Vec3(0.09, 0.14, 0.12));
    const q = new CANNON.Quaternion();
    q.setFromEuler(Math.PI / 2, 0, a - 0.45);
    wheelBody.addShape(
      toothShape,
      new CANNON.Vec3(Math.cos(a) * (radius + 0.07), Math.sin(a) * (radius + 0.07), 0),
      q
    );
  }
  wheelBody.collisionFilterGroup = WHEEL_GROUP;
  wheelBody.collisionFilterMask = GROUND_GROUP | PAWL_GROUP;
  world.addBody(wheelBody);
  world.addConstraint(
    new CANNON.PointToPointConstraint(
      wheelBody,
      new CANNON.Vec3(0, 0, 0),
      standBody,
      new CANNON.Vec3(0, y - (y - 0.2) / 2, 0),
      1e6
    )
  );

  const wheelMesh = new THREE.Group();
  const discMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.25, 24),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  discMesh.rotation.x = Math.PI / 2;
  wheelMesh.add(discMesh);
  const toothGeo = new THREE.BoxGeometry(0.18, 0.28, 0.24);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, discMesh.material);
    tooth.position.set(Math.cos(a) * (radius + 0.07), Math.sin(a) * (radius + 0.07), 0);
    tooth.rotation.z = a - 0.45;
    wheelMesh.add(tooth);
  }
  group.add(wheelMesh);
  syncPairs.push({ mesh: wheelMesh, body: wheelBody });

  const pawlPivot = {
    x: radius * 0.8,
    y: y + Math.sqrt((radius + 0.14) * (radius + 0.14) - (radius * 0.8) * (radius * 0.8)) + 0.1,
  };
  const pawlBody = new CANNON.Body({
    mass: 0.3,
    shape: new CANNON.Box(new CANNON.Vec3(0.35, 0.08, 0.1)),
    position: new CANNON.Vec3(pawlPivot.x + 0.35, pawlPivot.y, z),
  });
  pawlBody.collisionFilterGroup = PAWL_GROUP;
  pawlBody.collisionFilterMask = GROUND_GROUP | WHEEL_GROUP;
  world.addBody(pawlBody);
  const pawlStand = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(0.08, 0.5, 0.2)),
    position: new CANNON.Vec3(pawlPivot.x, pawlPivot.y + 0.5, z),
  });
  world.addBody(pawlStand);
  world.addConstraint(
    new CANNON.PointToPointConstraint(
      pawlBody,
      new CANNON.Vec3(-0.35, 0, 0),
      pawlStand,
      new CANNON.Vec3(0, -0.5, 0),
      1e6
    )
  );
  const pawlMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.16, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x66cc88 })
  );
  group.add(pawlMesh);
  syncPairs.push({ mesh: pawlMesh, body: pawlBody });

  let t = 0;
  let wheelTheta = 0;
  let prevDrive = 0;

  return {
    group,
    wheelBody,
    update(dt) {
      t += dt;
      const toothAngle = (Math.PI * 2) / teeth;
      const s = (t * speed) % 1;
      const drive = s * toothAngle;
      if (drive > prevDrive) wheelTheta += drive - prevDrive;
      prevDrive = drive;
      wheelBody.quaternion.setFromEuler(0, 0, wheelTheta);
      wheelBody.angularVelocity.set(0, 0, 0);
      wheelBody.velocity.set(0, 0, 0);
      const dx = 0 - pawlBody.position.x;
      const dy = y - pawlBody.position.y;
      const d = Math.hypot(dx, dy) || 1;
      pawlBody.force.set((dx / d) * 6, (dy / d) * 6, 0);
    },
  };
}
