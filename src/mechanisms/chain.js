import * as THREE from 'three';

function makeSprocket(radius, teeth, color) {
  const gear = new THREE.Group();
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.12, teeth * 2),
    new THREE.MeshStandardMaterial({ color })
  );
  wheel.rotation.x = Math.PI / 2;
  gear.add(wheel);
  const toothGeo = new THREE.BoxGeometry(0.1, 0.16, 0.12);
  for (let i = 0; i < teeth; i++) {
    const tooth = new THREE.Mesh(toothGeo, wheel.material);
    const a = (i / teeth) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * (radius + 0.03), Math.sin(a) * (radius + 0.03), 0);
    tooth.rotation.z = a;
    gear.add(tooth);
  }
  return gear;
}

export function createChain(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const y = options.pivotY ?? 3.5;
  const rA = options.radiusA ?? 0.5;
  const rB = options.radiusB ?? 0.9;
  const speed = options.speed ?? 1.5;

  const A = { x: -(rA + rB) / 2 - 0.9, y };
  const B = { x: (rA + rB) / 2 + 0.9, y };

  const group = new THREE.Group();
  group.position.z = z;
  scene.add(group);

  const sprocketA = makeSprocket(rA, 10, 0x4da3ff);
  sprocketA.position.set(A.x, A.y, 0);
  const sprocketB = makeSprocket(rB, 16, 0xff8a4d);
  sprocketB.position.set(B.x, B.y, 0);
  group.add(sprocketA, sprocketB);

  const pitch = 0.22;
  const straight = B.x - A.x;
  const loopLen = 2 * straight + Math.PI * (rA + rB);
  const linkCount = Math.floor(loopLen / pitch);
  const linkGeo = new THREE.BoxGeometry(pitch * 0.8, 0.1, 0.1);
  const linkMat = new THREE.MeshStandardMaterial({ color: 0xd7dde4 });
  const links = [];
  for (let i = 0; i < linkCount; i++) {
    const link = new THREE.Mesh(linkGeo, linkMat);
    group.add(link);
    links.push(link);
  }

  function pointAt(s) {
    s = ((s % loopLen) + loopLen) % loopLen;
    const arcB = Math.PI * rB;
    const arcA = Math.PI * rA;
    if (s < straight) return { x: A.x + s, y: A.y + rA, ang: 0 };
    s -= straight;
    if (s < arcB) {
      const a = Math.PI / 2 + s / rB;
      return { x: B.x + rB * Math.cos(a), y: B.y + rB * Math.sin(a), ang: a };
    }
    s -= arcB;
    if (s < straight) return { x: B.x - s, y: B.y - rB, ang: Math.PI };
    s -= straight;
    const a = -Math.PI / 2 - s / rA;
    return { x: A.x + rA * Math.cos(a), y: A.y + rA * Math.sin(a), ang: a };
  }

  let theta = 0;

  return {
    group,
    update(dt) {
      theta += speed * dt;
      sprocketA.rotation.z = theta;
      sprocketB.rotation.z = (theta * rA) / rB;
      const offset = theta * rA;
      for (let i = 0; i < linkCount; i++) {
        const p = pointAt(i * pitch + offset);
        links[i].position.set(p.x, p.y, 0);
        links[i].rotation.z = p.ang;
      }
    },
  };
}
