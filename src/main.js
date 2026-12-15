import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { createScene } from './sim/scene.js';
import { createWorld, addGround } from './sim/world.js';
import { createLever } from './mechanisms/lever.js';
import './style.css';

const app = document.getElementById('app');

const { renderer, scene, camera, controls } = createScene(app);
const world = createWorld();
addGround(world);

const syncPairs = [];

function spawnFallingBox(x, y, z, color = 0x66cc88) {
  const body = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)),
    position: new CANNON.Vec3(x, y, z),
  });
  world.addBody(body);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color })
  );
  scene.add(mesh);
  syncPairs.push({ mesh, body });
}

spawnFallingBox(4, 6, -2);
spawnFallingBox(5.5, 8, -1);
spawnFallingBox(3, 10, -3, 0xcc88ff);

createLever(world, scene, syncPairs);

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;

  world.step(1 / 60, dt, 3);

  for (const { mesh, body } of syncPairs) {
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
