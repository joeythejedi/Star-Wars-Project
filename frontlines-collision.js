import { THREE } from './frontlines-primitives.js';

export function overlapsBody(obstacle, x, z, radius = 0.45, feet = 0, height = 2.4) {
  return (
    !obstacle.disabled &&
    feet < obstacle.h &&
    feet + height > (obstacle.minY || 0) &&
    Math.abs(x - obstacle.x) < obstacle.w + radius &&
    Math.abs(z - obstacle.z) < obstacle.d + radius
  );
}

// Capture separate rigid parts before rendering merges them. Arch openings stay open.
export function registerScenery(root, obstacles, arrangement, { clearObjectives = false } = {}) {
  root.updateWorldMatrix(true, true);
  const meshes = [],
    removed = [];
  root.traverse((object) => {
    if (object.isMesh) meshes.push(object);
  });
  const anchors = [arrangement.spawn, arrangement.exit, arrangement.uplink, ...arrangement.nodes];
  for (const object of meshes) {
    let moving = false;
    for (let parent = object; parent; parent = parent.parent)
      if (parent.userData.dynamic || parent.userData.noMovementCollision) moving = true;
    if (moving) continue;
    if (
      object.userData.noMovementCollision ||
      object.userData.dynamic ||
      object.material.transparent ||
      object.material.isShaderMaterial ||
      ['PlaneGeometry', 'CircleGeometry', 'ShapeGeometry'].includes(object.geometry.type)
    )
      continue;
    const bounds = new THREE.Box3().setFromObject(object);
    if (
      bounds.max.y < 0.3 ||
      bounds.min.y > 12 ||
      bounds.max.x < -50 ||
      bounds.min.x > 50 ||
      bounds.max.z < -55 ||
      bounds.min.z > 44
    )
      continue;
    const boxes = [];
    if (object.geometry.type === 'TorusGeometry') {
      const geometry = object.geometry,
        { radialSegments: r, tubularSegments: t } = geometry.parameters,
        positions = geometry.attributes.position;
      for (let i = 0; i < t; i++) {
        const part = new THREE.Box3();
        for (let j = 0; j <= r; j++)
          for (const k of [i, i + 1])
            part.expandByPoint(
              new THREE.Vector3()
                .fromBufferAttribute(positions, j * (t + 1) + k)
                .applyMatrix4(object.matrixWorld)
            );
        boxes.push(part);
      }
    } else boxes.push(bounds);
    if (
      clearObjectives &&
      boxes.some(
        (b) =>
          b.max.y > 0.3 &&
          b.min.y < 2.4 &&
          anchors.some(
            ([x, z]) => x > b.min.x - 4 && x < b.max.x + 4 && z > b.min.z - 4 && z < b.max.z + 4
          )
      )
    ) {
      removed.push(bounds.clone());
      object.removeFromParent();
      object.geometry.dispose();
      continue;
    }
    for (const b of boxes) {
      if (b.max.y < 0.3 || b.min.y > 12) continue;
      obstacles.push({
        x: (b.min.x + b.max.x) / 2,
        z: (b.min.z + b.max.z) / 2,
        w: (b.max.x - b.min.x) / 2,
        d: (b.max.z - b.min.z) / 2,
        minY: Math.max(0, b.min.y),
        h: b.max.y,
        scenery: true,
        sceneryId: object.id,
      });
    }
  }
  return removed;
}
