import * as THREE from 'three';

export function createFlywheel(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const base = { x: options.pivotX ?? 0, y: options.pivotY ?? 2.5 };
  const maxSpeed = options.maxSpeed ?? 6;
  const rampTime = options.rampTime ?? 2;
  const decay = options.decay ?? 0.15;

  const group = new THREE.Group();
  group.position.z = z;
  scene.add(group);

  const standMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, base.y, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  standMesh.position.set(base.x, base.y / 2, 0);
  group.add(standMesh);

  const shaft = new THREE.Group();
  shaft.position.set(base.x, base.y, 0);
  const flywheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 0.2, 24),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  flywheel.rotation.x = Math.PI / 2;
  flywheel.position.y = 0.5;
  shaft.add(flywheel);

  const armLen = 1.2;
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(base.x, base.y + 1.6, 0);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, armLen, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x66cc88 })
    );
    arm.geometry.translate(0, -armLen / 2, 0);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xff8a4d })
    );
    ball.position.y = -armLen;
    arm.add(ball);
    pivot.add(arm);
    pivot.userData.side = side;
    group.add(pivot);
    arms.push(pivot);
  }
  group.add(shaft);

  let t = 0;
  let omega = 0;

  return {
    group,
    update(dt) {
      t += dt;
      if (t < rampTime) {
        omega = maxSpeed * (t / rampTime);
      } else {
        omega = maxSpeed * Math.exp(-decay * (t - rampTime));
      }
      shaft.rotation.y += omega * dt;
      const g = 9.82;
      const cosA = Math.min(Math.max(g / (omega * omega * armLen), -1), 1);
      const a = omega > 0.5 ? Math.acos(cosA) : 0;
      for (const pivot of arms) {
        pivot.rotation.z = pivot.userData.side * a;
      }
    },
  };
}
