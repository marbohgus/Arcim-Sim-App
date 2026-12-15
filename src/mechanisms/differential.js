import * as THREE from 'three';

function makeGear(radius, teeth, color) {
  const gear = new THREE.Group();
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.16, 20),
    new THREE.MeshStandardMaterial({ color })
  );
  wheel.rotation.x = Math.PI / 2;
  gear.add(wheel);
  const toothGeo = new THREE.BoxGeometry(0.12, 0.2, 0.16);
  for (let i = 0; i < teeth; i++) {
    const tooth = new THREE.Mesh(toothGeo, wheel.material);
    const a = (i / teeth) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * (radius + 0.04), Math.sin(a) * (radius + 0.04), 0);
    tooth.rotation.z = a;
    gear.add(tooth);
  }
  return gear;
}

export function createDifferential(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const center = { x: options.pivotX ?? 0, y: options.pivotY ?? 3.5 };
  const speed = options.speed ?? 1.0;

  const group = new THREE.Group();
  group.position.z = z;
  scene.add(group);

  const cage = makeGear(1.1, 22, 0x8a939e);
  cage.position.set(center.x, center.y, 0);
  group.add(cage);

  const wheelL = makeGear(0.45, 12, 0x4da3ff);
  wheelL.position.set(center.x - 0.75, center.y, 0.05);
  const wheelR = makeGear(0.45, 12, 0xff8a4d);
  wheelR.position.set(center.x + 0.75, center.y, 0.05);
  group.add(wheelL, wheelR);

  let thetaC = 0;

  return {
    group,
    update(dt) {
      thetaC += speed * dt;
      const thetaL = 0;
      const thetaR = 2 * thetaC - thetaL;
      cage.rotation.z = thetaC;
      wheelL.rotation.z = thetaL;
      wheelR.rotation.z = thetaR;
    },
  };
}
