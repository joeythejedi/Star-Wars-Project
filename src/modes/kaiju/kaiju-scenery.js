import { THREE } from '../../world/geometry/frontlines-primitives.js';
const convex = new Set([
  'BoxGeometry',
  'CylinderGeometry',
  'ConeGeometry',
  'SphereGeometry',
  'DodecahedronGeometry',
  'IcosahedronGeometry',
]);
export function solidKaijuScenery(object) {
  if (
    !object.isMesh ||
    !object.geometry ||
    !object.material?.isMeshStandardMaterial ||
    object.material.opacity < 0.75 ||
    object.userData.noMoveCollision
  )
    return false;
  if (
    object.geometry.type === 'CylinderGeometry' &&
    Math.max(object.geometry.parameters.radiusTop, object.geometry.parameters.radiusBottom) < 0.2
  )
    return false;
  for (let node = object; node; node = node.parent)
    if (!node.visible || node.userData.noMoveCollision) return false;
  return true;
}
export function collectKaijuScenery(roots, radius, meshes = []) {
  const boxes = [],
    bounds = new THREE.Box3();
  for (const root of roots) {
    if (root.userData.kaijuObstacles) boxes.push(...root.userData.kaijuObstacles);
    root.updateWorldMatrix(true, true);
    root.traverse((object) => {
      if (!solidKaijuScenery(object)) return;
      if (!convex.has(object.geometry.type)) {
        if (object.geometry.type === 'BufferGeometry') meshes.push(object);
        return;
      }
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      bounds.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld);
      const { min, max } = bounds;
      if (max.y < 0.5 || min.y > 20 || max.x - min.x < 0.22 || max.z - min.z < 0.22) return;
      const x = Math.max(min.x, Math.min(max.x, 0)),
        z = Math.max(min.z, Math.min(max.z, 0));
      if (Math.hypot(x, z) > radius) return;
      meshes.push(object);
      boxes.push({ minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z, minY: min.y, maxY: max.y });
    });
  }
  return boxes;
}
