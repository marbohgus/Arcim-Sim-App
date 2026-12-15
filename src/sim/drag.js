import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export function createDrag({ camera, domElement, world, controls, getTargets }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const plane = new THREE.Plane();
  let anchor = null;
  let constraint = null;

  function setPointer(e) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  function findPair(mesh) {
    let obj = mesh;
    while (obj) {
      const pair = getTargets().find((t) => t.mesh === obj);
      if (pair) return pair;
      obj = obj.parent;
    }
    return null;
  }

  function onDown(e) {
    setPointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(getTargets().map((t) => t.mesh), true);
    if (!hits.length) return;
    const pair = findPair(hits[0].object);
    if (!pair || pair.body.type !== CANNON.Body.DYNAMIC) return;
    e.stopPropagation();
    controls.enabled = false;
    domElement.style.cursor = 'grabbing';

    const point = hits[0].point;
    const normal = camera.getWorldDirection(new THREE.Vector3()).negate();
    plane.setFromNormalAndCoplanarPoint(normal, point);

    anchor = new CANNON.Body({ type: CANNON.Body.STATIC });
    anchor.position.copy(point);
    world.addBody(anchor);
    const local = pair.body.pointToLocalFrame(
      new CANNON.Vec3(point.x, point.y, point.z)
    );
    constraint = new CANNON.PointToPointConstraint(
      pair.body,
      local,
      anchor,
      new CANNON.Vec3(0, 0, 0),
      1e5
    );
    world.addConstraint(constraint);
  }

  function onMove(e) {
    if (!anchor) return;
    setPointer(e);
    raycaster.setFromCamera(pointer, camera);
    const target = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    if (target) anchor.position.set(target.x, target.y, target.z);
  }

  function onUp() {
    if (constraint) {
      world.removeConstraint(constraint);
      constraint = null;
    }
    if (anchor) {
      world.removeBody(anchor);
      anchor = null;
    }
    controls.enabled = true;
    domElement.style.cursor = 'grab';
  }

  window.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  domElement.style.cursor = 'grab';
}
