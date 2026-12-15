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
import { createPendulum } from './mechanisms/pendulum.js';
import { createSpringMass } from './mechanisms/springMass.js';
import { createRatchet } from './mechanisms/ratchet.js';
import { createBeltDrive } from './mechanisms/beltDrive.js';
import { createScotchYoke } from './mechanisms/scotchYoke.js';
import { createPeaucellier } from './mechanisms/peaucellier.js';
import { createGeneva } from './mechanisms/geneva.js';
import { createFlywheel } from './mechanisms/flywheel.js';
import { createPlanetary } from './mechanisms/planetary.js';
import { createDifferential } from './mechanisms/differential.js';
import { createChain } from './mechanisms/chain.js';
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
  { id: 'lever', label: 'Lever', params: {}, sliders: [], create: (p) => createLever(world, scene, syncPairs) },
  { id: 'fourBar', label: 'Four-bar linkage', params: {}, sliders: [], create: (p) => createFourBar(world, scene, syncPairs, { z: 6 }) },
  {
    id: 'crankSlider',
    label: 'Crank-slider',
    params: { speed: 1.5, crank: 1.0, rod: 3.0 },
    sliders: [
      { key: 'speed', label: 'Crank speed', min: 0.5, max: 3, step: 0.1 },
      { key: 'crank', label: 'Crank length', min: 0.5, max: 1.5, step: 0.1 },
      { key: 'rod', label: 'Rod length', min: 2, max: 4, step: 0.1 },
    ],
    create: (p) => createCrankSlider(world, scene, syncPairs, { z: -6, speed: p.speed, crank: p.crank, rod: p.rod }),
  },
  {
    id: 'gears',
    label: 'Gears',
    params: { speed: 1.5, radiusA: 1.0, radiusB: 1.5 },
    sliders: [
      { key: 'speed', label: 'Speed', min: 0.5, max: 3, step: 0.1 },
      { key: 'radiusA', label: 'Gear A radius', min: 0.6, max: 1.5, step: 0.1 },
      { key: 'radiusB', label: 'Gear B radius', min: 0.6, max: 2.0, step: 0.1 },
    ],
    create: (p) => createGears(world, scene, syncPairs, { z: 12, speed: p.speed, radiusA: p.radiusA, radiusB: p.radiusB }),
  },
  { id: 'camFollower', label: 'Cam & follower', params: {}, sliders: [], create: (p) => createCamFollower(world, scene, syncPairs, { z: -12 }) },
  { id: 'pulley', label: 'Pulley (Atwood)', params: {}, sliders: [], create: (p) => createPulley(world, scene, syncPairs, { z: 18 }) },
  {
    id: 'pendulum',
    label: 'Pendulum',
    params: { length: 2.5 },
    sliders: [{ key: 'length', label: 'Length', min: 1, max: 3.5, step: 0.1 }],
    create: (p) => createPendulum(world, scene, syncPairs, { z: 24, length: p.length }),
  },
  {
    id: 'springMass',
    label: 'Spring-mass',
    params: { stiffness: 40, mass: 1 },
    sliders: [
      { key: 'stiffness', label: 'Stiffness', min: 10, max: 100, step: 5 },
      { key: 'mass', label: 'Mass', min: 0.5, max: 3, step: 0.5 },
    ],
    create: (p) => createSpringMass(world, scene, syncPairs, { z: 30, stiffness: p.stiffness, mass: p.mass }),
  },
  {
    id: 'ratchet',
    label: 'Ratchet & pawl',
    params: { speed: 1.0 },
    sliders: [{ key: 'speed', label: 'Drive speed', min: 0.5, max: 2, step: 0.1 }],
    create: (p) => createRatchet(world, scene, syncPairs, { z: -18, speed: p.speed }),
  },
  {
    id: 'beltDrive',
    label: 'Belt drive',
    params: { speed: 1.5, radiusA: 0.6, radiusB: 1.0 },
    sliders: [
      { key: 'speed', label: 'Speed', min: 0.5, max: 3, step: 0.1 },
      { key: 'radiusA', label: 'Pulley A radius', min: 0.4, max: 1.0, step: 0.1 },
      { key: 'radiusB', label: 'Pulley B radius', min: 0.4, max: 1.4, step: 0.1 },
    ],
    create: (p) => createBeltDrive(world, scene, syncPairs, { z: -24, speed: p.speed, radiusA: p.radiusA, radiusB: p.radiusB }),
  },
  {
    id: 'scotchYoke',
    label: 'Scotch yoke',
    params: { speed: 1.5, crank: 1.0 },
    sliders: [
      { key: 'speed', label: 'Speed', min: 0.5, max: 3, step: 0.1 },
      { key: 'crank', label: 'Crank radius', min: 0.5, max: 1.5, step: 0.1 },
    ],
    create: (p) => createScotchYoke(world, scene, syncPairs, { z: 36, speed: p.speed, crank: p.crank }),
  },
  {
    id: 'peaucellier',
    label: 'Watt straight-line',
    params: { speed: 1.0 },
    sliders: [{ key: 'speed', label: 'Speed', min: 0.5, max: 2, step: 0.1 }],
    create: (p) => createPeaucellier(world, scene, syncPairs, { z: 42, speed: p.speed }),
  },
  {
    id: 'geneva',
    label: 'Geneva drive',
    params: { speed: 1.2 },
    sliders: [{ key: 'speed', label: 'Speed', min: 0.5, max: 2.5, step: 0.1 }],
    create: (p) => createGeneva(world, scene, syncPairs, { z: 48, speed: p.speed }),
  },
  {
    id: 'flywheel',
    label: 'Flywheel & governor',
    params: { maxSpeed: 6 },
    sliders: [{ key: 'maxSpeed', label: 'Max speed', min: 3, max: 10, step: 0.5 }],
    create: (p) => createFlywheel(world, scene, syncPairs, { z: -30, maxSpeed: p.maxSpeed }),
  },
  {
    id: 'planetary',
    label: 'Planetary gears',
    params: { speed: 1.2 },
    sliders: [{ key: 'speed', label: 'Sun speed', min: 0.5, max: 2.5, step: 0.1 }],
    create: (p) => createPlanetary(world, scene, syncPairs, { z: 54, speed: p.speed }),
  },
  {
    id: 'differential',
    label: 'Differential',
    params: { speed: 1.0 },
    sliders: [{ key: 'speed', label: 'Cage speed', min: 0.5, max: 2, step: 0.1 }],
    create: (p) => createDifferential(world, scene, syncPairs, { z: -36, speed: p.speed }),
  },
  {
    id: 'chain',
    label: 'Chain & sprocket',
    params: { speed: 1.5, radiusA: 0.5, radiusB: 0.9 },
    sliders: [
      { key: 'speed', label: 'Speed', min: 0.5, max: 3, step: 0.1 },
      { key: 'radiusA', label: 'Sprocket A radius', min: 0.4, max: 0.8, step: 0.1 },
      { key: 'radiusB', label: 'Sprocket B radius', min: 0.6, max: 1.2, step: 0.1 },
    ],
    create: (p) => createChain(world, scene, syncPairs, { z: 60, speed: p.speed, radiusA: p.radiusA, radiusB: p.radiusB }),
  },
];

const list = document.getElementById('scenarios');
const paramsPanel = document.getElementById('params');

function buildScenario(def, params) {
  const bodiesBefore = world.bodies.length;
  const constraintsBefore = world.constraints.length;
  const pairsBefore = syncPairs.length;
  const instance = def.create(params);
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

function rebuildEntry(entry) {
  teardownScenario(entry);
  const fresh = buildScenario(entry.def, entry.def.params);
  entry.instance = fresh.instance;
  entry.bodies = fresh.bodies;
  entry.constraints = fresh.constraints;
  entry.pairs = fresh.pairs;
  entry.instance.group.visible = true;
}

const entries = scenarioDefs.map((def) => {
  const entry = { def, enabled: false, instance: null, bodies: [], constraints: [], pairs: [] };
  const li = document.createElement('li');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.addEventListener('change', () => {
    entry.enabled = checkbox.checked;
    li.classList.toggle('active', entry.enabled);
    if (entry.enabled) {
      const fresh = buildScenario(def, def.params);
      entry.instance = fresh.instance;
      entry.bodies = fresh.bodies;
      entry.constraints = fresh.constraints;
      entry.pairs = fresh.pairs;
    } else if (entry.instance) {
      teardownScenario(entry);
      entry.instance = null;
    }
    renderParams();
  });
  const name = document.createElement('span');
  name.textContent = def.label;
  li.appendChild(checkbox);
  li.appendChild(name);
  list.appendChild(li);
  entry.li = li;
  return entry;
});

let paused = false;

function enabledEntries() {
  return entries.filter((e) => e.enabled);
}

function renderParams() {
  paramsPanel.innerHTML = '';
  for (const entry of enabledEntries()) {
    if (!entry.def.sliders.length) continue;
    const header = document.createElement('h2');
    header.textContent = entry.def.label;
    paramsPanel.appendChild(header);
    for (const s of entry.def.sliders) {
      const label = document.createElement('label');
      label.className = 'param';
      const name = document.createElement('span');
      const value = entry.def.params[s.key];
      name.textContent = `${s.label}: ${value}`;
      const input = document.createElement('input');
      input.type = 'range';
      input.min = s.min;
      input.max = s.max;
      input.step = s.step;
      input.value = value;
      input.addEventListener('input', () => {
        entry.def.params[s.key] = Number(input.value);
        name.textContent = `${s.label}: ${input.value}`;
        rebuildEntry(entry);
      });
      label.appendChild(name);
      label.appendChild(input);
      paramsPanel.appendChild(label);
    }
  }
}

const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');

pauseBtn.addEventListener('click', () => {
  paused = !paused;
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
});

resetBtn.addEventListener('click', () => {
  for (const entry of enabledEntries()) rebuildEntry(entry);
});

<<<<<<< HEAD
function inEnabledGroup(mesh) {
=======
const saveBtn = document.getElementById('save-btn');
const loadBtn = document.getElementById('load-btn');
const loadInput = document.getElementById('load-input');

saveBtn.addEventListener('click', () => {
  const sceneJson = {
    app: 'arcim-sim',
    version: 1,
    active: activeEntry.def.id,
    params: Object.fromEntries(scenarioDefs.map((d) => [d.id, { ...d.params }])),
  };
  const blob = new Blob([JSON.stringify(sceneJson, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'arcim-scene.json';
  a.click();
  URL.revokeObjectURL(url);
});

loadBtn.addEventListener('click', () => loadInput.click());

loadInput.addEventListener('change', () => {
  const file = loadInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data.active || !data.params) throw new Error('invalid scene file');
      for (const def of scenarioDefs) {
        if (data.params[def.id]) Object.assign(def.params, data.params[def.id]);
      }
      activate(data.active);
      rebuildActive();
    } catch (err) {
      alert('Could not load scene: ' + err.message);
    }
    loadInput.value = '';
  };
  reader.readAsText(file);
});

const saveBtn = document.getElementById('save-btn');
const loadBtn = document.getElementById('load-btn');
const loadInput = document.getElementById('load-input');

saveBtn.addEventListener('click', () => {
  const sceneJson = {
    app: 'arcim-sim',
    version: 1,
    active: activeEntry.def.id,
    params: Object.fromEntries(scenarioDefs.map((d) => [d.id, { ...d.params }])),
  };
  const blob = new Blob([JSON.stringify(sceneJson, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'arcim-scene.json';
  a.click();
  URL.revokeObjectURL(url);
});

loadBtn.addEventListener('click', () => loadInput.click());

loadInput.addEventListener('change', () => {
  const file = loadInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data.active || !data.params) throw new Error('invalid scene file');
      for (const def of scenarioDefs) {
        if (data.params[def.id]) Object.assign(def.params, data.params[def.id]);
      }
      activate(data.active);
      rebuildActive();
    } catch (err) {
      alert('Could not load scene: ' + err.message);
    }
    loadInput.value = '';
  };
  reader.readAsText(file);
});

function inActiveGroup(mesh) {
>>>>>>> 0b9232a (Add save/load scene (JSON export/import of active scenario and params))
  let obj = mesh;
  while (obj) {
    for (const entry of enabledEntries()) {
      if (entry.instance && obj === entry.instance.group) return true;
    }
    obj = obj.parent;
  }
  return false;
}

createDrag({
  camera,
  domElement: renderer.domElement,
  world,
  controls,
  getTargets: () => syncPairs.filter((p) => inEnabledGroup(p.mesh) || p.mesh.parent === scene),
});

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;

  if (!paused) {
    world.step(1 / 60, dt, 3);
    for (const entry of enabledEntries()) entry.instance.update(dt);
  }

  for (const { mesh, body } of syncPairs) {
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();
