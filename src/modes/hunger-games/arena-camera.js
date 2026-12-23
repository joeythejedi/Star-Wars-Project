import { THREE } from '../../world/geometry/frontlines-primitives.js';

// Use the actual camera after smoothing. A padded ray to each fighter covers the
// moving limbs as well as the midpoint, even during a counterattack.
export function createSightlines() {
  const blocks = [];
  const ray = new THREE.Ray();
  const direction = new THREE.Vector3(),
    hit = new THREE.Vector3();
  function register(objects) {
    const bounds = new THREE.Box3();
    for (const object of objects) bounds.expandByObject(object);
    blocks.push({ objects, bounds: bounds.expandByScalar(0.65) });
  }
  function update(camera, targets) {
    for (const block of blocks) {
      const obscures = targets.some((target) => {
        direction.subVectors(target, camera);
        const length = direction.length();
        if (length < 0.01) return false;
        ray.set(camera, direction.normalize());
        return (
          block.bounds.containsPoint(camera) ||
          (ray.intersectBox(block.bounds, hit) && hit.distanceTo(camera) < length)
        );
      });
      for (const object of block.objects) object.visible = !obscures;
    }
  }
  return {
    register,
    update,
    reset() {
      blocks.length = 0;
    },
  };
}
