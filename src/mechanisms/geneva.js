import * as THREE from 'three';

export function createGeneva(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const drive = { x: options.driveX ?? -1.2, y: options.pivotY ?? 3 };
  const cross = { x: drive.x + (options.centerDistance ?? 1.8), y: drive.y };
  const pinRadius = options.pinRadius ?? 0.9;
  const speed = options.speed ?? 1.2;

  const group = new THREE.Group();
  group.position.z = z;
  scene.add(group);

  const driveMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.18, 20),
    new THREE.MeshStandardMaterial({ color: 0x4da3ff })
  );
  driveMesh.rotation.x = Math.PI / 2;
  const pinMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe066 })
  );
  pinMesh.position.set(pinRadius, 0, 0);
  driveMesh.add(pinMesh);
  driveMesh.position.set(drive.x, drive.y, 0);
  group.add(driveMesh);

  const crossMesh = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.85, 0.16, 4),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  disc.rotation.x = Math.PI / 2;
  crossMesh.add(disc);
  for (let i = 0; i < 4; i++) {
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.7, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x101418 })
    );
    slot.rotation.z = (i * Math.PI) / 2;
    crossMesh.add(slot);
  }
  crossMesh.position.set(cross.x, cross.y, 0);
  group.add(crossMesh);

  let theta = 0;

  return {
    group,
    update(dt) {
      theta += speed * dt;
      driveMesh.rotation.z = theta;
      const cycle = theta % (Math.PI * 2);
      const stepAngle = Math.PI / 2;
      const engage = Math.PI / 2;
      let crossAngle;
      if (cycle < engage) {
        crossAngle = Math.floor(theta / (Math.PI * 2)) * stepAngle;
      } else {
        const local = (cycle - engage) / (Math.PI * 2 - engage);
        crossAngle = (Math.floor(theta / (Math.PI * 2)) + local) * stepAngle;
      }
      crossMesh.rotation.z = -crossAngle;
    },
  };
}
