import * as THREE from 'three';

function makeGear(radius, teeth, color) {
  const gear = new THREE.Group();
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.18, 24),
    new THREE.MeshStandardMaterial({ color })
  );
  wheel.rotation.x = Math.PI / 2;
  gear.add(wheel);
  const toothGeo = new THREE.BoxGeometry(0.14, 0.24, 0.18);
  for (let i = 0; i < teeth; i++) {
    const tooth = new THREE.Mesh(toothGeo, wheel.material);
    const a = (i / teeth) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * (radius + 0.05), Math.sin(a) * (radius + 0.05), 0);
    tooth.rotation.z = a;
    gear.add(tooth);
  }
  return gear;
}

export function createPlanetary(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const center = { x: options.pivotX ?? 0, y: options.pivotY ?? 3.5 };
  const speed = options.speed ?? 1.2;

  const zS = options.sunTeeth ?? 12;
  const zP = options.planetTeeth ?? 12;
  const zR = zS + 2 * zP;
  const rS = zS * 0.09;
  const rP = zP * 0.09;
  const rR = zR * 0.09;
  const carrierR = rS + rP;

  const group = new THREE.Group();
  group.position.z = z;
  scene.add(group);

  const ring = makeGear(rR, zR, 0x8a939e);
  ring.position.set(center.x, center.y, 0);
  group.add(ring);

  const sun = makeGear(rS, zS, 0x4da3ff);
  sun.position.set(center.x, center.y, 0.05);
  group.add(sun);

  const carrier = new THREE.Group();
  carrier.position.set(center.x, center.y, 0.05);
  const planets = [];
  for (let i = 0; i < 3; i++) {
    const p = makeGear(rP, zP, 0xff8a4d);
    const a = (i / 3) * Math.PI * 2;
    p.position.set(Math.cos(a) * carrierR, Math.sin(a) * carrierR, 0);
    carrier.add(p);
    planets.push(p);
  }
  group.add(carrier);

  let theta = 0;

  return {
    group,
    update(dt) {
      theta += speed * dt;
      const thetaC = theta * (zS / (zS + zR));
      const thetaP = thetaC - (zS / zP) * (theta - thetaC);
      sun.rotation.z = theta;
      carrier.rotation.z = thetaC;
      for (const p of planets) p.rotation.z = thetaP;
    },
  };
}
