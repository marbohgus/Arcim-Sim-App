import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LINK_GROUP = 2;
const GROUND_GROUP = 1;

export function createSpringMass(world, scene, syncPairs, options = {}) {
  const z = options.z ?? 0;
  const topY = options.topY ?? 5.5;
  const restLength = options.restLength ?? 1.5;
  const stiffness = options.stiffness ?? 40;
  const mass = options.mass ?? 1;
  const damping = options.damping ?? 0.5;

  const group = new THREE.Group();
  scene.add(group);

  const anchorBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Box(new CANNON.Vec3(1.2, 0.12, 0.3)),
    position: new CANNON.Vec3(0, topY, z),
  });
  world.addBody(anchorBody);
  const anchorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.24, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x8a939e })
  );
  anchorMesh.position.set(0, topY, z);
  group.add(anchorMesh);

  const massBody = new CANNON.Body({
    mass,
    shape: new CANNON.Box(new CANNON.Vec3(0.35, 0.35, 0.35)),
    position: new CANNON.Vec3(0, topY - restLength - 1.2, z),
  });
  massBody.collisionFilterGroup = LINK_GROUP;
  massBody.collisionFilterMask = GROUND_GROUP;
  world.addBody(massBody);

  const massMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.7, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xff8a4d })
  );
  group.add(massMesh);
  syncPairs.push({ mesh: massMesh, body: massBody });

  const springGeo = new THREE.BufferGeometry();
  const springPts = new Float32Array(2 * 3);
  springGeo.setAttribute('position', new THREE.BufferAttribute(springPts, 3));
  const springLine = new THREE.Line(springGeo, new THREE.LineBasicMaterial({ color: 0x66cc88 }));
  group.add(springLine);

  return {
    group,
    massBody,
    update() {
      const stretch = topY - massBody.position.y - restLength;
      massBody.force.set(
        0,
        stiffness * stretch - damping * massBody.velocity.y,
        0
      );
      springPts.set([0, topY, z, massBody.position.x, massBody.position.y + 0.35, z]);
      springGeo.attributes.position.needsUpdate = true;
    },
  };
}
