import { THREE } from '../world/geometry/frontlines-primitives.js';

export function nextRequiredTarget(targets, player) {
  const eligible = targets.filter(
    (target) =>
      target &&
      !target.optional &&
      !target.complete &&
      target.position &&
      [target.position.x, target.position.y, target.position.z].every(Number.isFinite)
  );
  return (
    eligible.find((target) => target.routeStep) ||
    eligible.sort(
      (a, b) => a.position.distanceToSquared(player) - b.position.distanceToSquared(player)
    )[0] ||
    null
  );
}

export function createObjectiveBeacon(scene) {
  const root = new THREE.Group();
  root.name = 'required-objective-diamond';
  const geometry = new THREE.OctahedronGeometry(0.42);
  root.add(
    new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: '#269bff',
        transparent: true,
        opacity: 0.95,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      })
    )
  );
  root.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({
        color: '#c6ecff',
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      })
    )
  );
  root.traverse((part) => {
    part.userData.noCombatCollision = true;
    part.userData.noMovementCollision = true;
    part.renderOrder = 1000;
  });
  root.userData.dynamic = true;
  root.visible = false;
  scene.add(root);
  let clock = 0;
  return {
    root,
    update(dt, target, camera, visible, player = camera.position) {
      root.visible = !!target && visible;
      if (!root.visible) return;
      const throughWalls = player.distanceTo(target.position) > 15;
      root.userData.throughWalls = throughWalls;
      root.userData.targetName = target.name;
      for (const part of root.children) {
        if (part.material.depthTest === throughWalls) {
          part.material.depthTest = !throughWalls;
          part.material.needsUpdate = true;
        }
      }
      clock += dt;
      root.position.copy(target.position);
      root.position.y += Math.min(target.height || 3, 3.5) + Math.sin(clock * 2.4) * 0.18;
      root.rotation.y = clock * 0.8;
      root.scale.setScalar(
        THREE.MathUtils.clamp(camera.position.distanceTo(root.position) * 0.025, 0.7, 2)
      );
    },
  };
}
