import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { createScene } from './sim/scene.js';
import { createWorld, addGround } from './sim/world.js';
import { createDrag } from './sim/drag.js';
import { createLever } from './mechanisms/lever.js';
import { createFourBar } from './mechanisms/fourBar.js';
import { createCrankSlider } from './mechanisms/crankSlider.js';
import { createGears } from './mechanisms/gears.js';
import { createCamFollower } from './mechanisms/camFollower.js';
import { createPulley } from './mechanisms/pulley.js';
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

const scenarioDefs = [
  { id: 'lever', label: 'Lever', create: () => createLever(world, scene, syncPairs) },
  { id: 'fourBar', label: 'Four-bar linkage', create: () => createFourBar(world, scene, syncPairs, { z: 6 }) },
  { id: 'crankSlider', label: 'Crank-slider', create: () => createCrankSlider(world, scene, syncPairs, { z: -6 }) },
  { id: 'gears', label: 'Gears', create: () => createGears(world, scene, syncPairs, { z: 12 }) },
  { id: 'camFollower', label: 'Cam & follower', create: () => createCamFollower(world, scene, syncPairs, { z: -12 }) },
  { id: 'pulley', label: 'Pulley (Atwood)', create: () => createPulley(world, scene, syncPairs, { z: 18 }) },
];

const list = document.getElementById('scenarios');

function buildScenario(def) {
  const bodiesBefore = world.bodies.length;
  const constraintsBefore = world.constraints.length;
  const pairsBefore = syncPairs.length;
  const instance = def.create();
  return {
    def,
    instance,
    bodies: world.bodies.slice(bodiesBefore),
    constraints: world.constraints.slice(constraintsBefore),
    pairs: syncPairs.slice(pairsBefore),
  };
}

function teardownScenario(entry) {
  for (const c of entry.constraints) world.removeConstraint(c);
  for (const b of entry.bodies) world.removeBody(b);
  for (const p of entry.pairs) {
    scene.remove(p.mesh);
    syncPairs.splice(syncPairs.indexOf(p), 1);
  }
  scene.remove(entry.instance.group);
}

const entries = scenarioDefs.map((def) => {
  const entry = buildScenario(def);
  const li = document.createElement('li');
  li.textContent = def.label;
  li.addEventListener('click', () => activate(def.id));
  list.appendChild(li);
  entry.li = li;
  return entry;
});

let activeEntry = null;
let paused = false;

function activate(id) {
  for (const entry of entries) {
    const active = entry.def.id === id;
    entry.instance.group.visible = active;
    entry.li.classList.toggle('active', active);
    if (active) activeEntry = entry;
  }
}
activate('lever');

const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');

pauseBtn.addEventListener('click', () => {
  paused = !paused;
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
});

resetBtn.addEventListener('click', () => {
  const entry = activeEntry;
  const def = entry.def;
  teardownScenario(entry);
  const fresh = buildScenario(def);
  entry.instance = fresh.instance;
  entry.bodies = fresh.bodies;
  entry.constraints = fresh.constraints;
  entry.pairs = fresh.pairs;
  entry.instance.group.visible = true;
});

function inActiveGroup(mesh) {
  let obj = mesh;
  while (obj) {
    if (activeEntry && obj === activeEntry.instance.group) return true;
    obj = obj.parent;
  }
  return false;
}

createDrag({
  camera,
  domElement: renderer.domElement,
  world,
  controls,
  getTargets: () => syncPairs.filter((p) => inActiveGroup(p.mesh) || p.mesh.parent === scene),
});

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;

  if (!paused) {
    world.step(1 / 60, dt, 3);
    for (const entry of entries) {
      if (entry.instance.group.visible) entry.instance.update(dt);
    }
  }

  for (const { mesh, body } of syncPairs) {
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
