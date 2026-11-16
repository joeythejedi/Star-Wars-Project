import { THREE } from '../world/geometry/frontlines-primitives.js';

// Render materials keep their original culling; physical body hits also work from inside a beast.
function enableWholeBodyHits(root) {
  if (root.userData.wholeBodyHits) return;
  root.userData.wholeBodyHits = true;
  root.traverse((object) => {
    if (!object.isMesh) return;
    const original = object.raycast;
    object.raycast = function (raycaster, hits) {
      const materials = Array.isArray(this.material) ? this.material : [this.material];
      const sides = materials.map((material) => material.side);
      materials.forEach((material) => {
        material.side = THREE.DoubleSide;
      });
      try {
        original.call(this, raycaster, hits);
      } finally {
        materials.forEach((material, index) => {
          material.side = sides[index];
        });
      }
    };
  });
}
// A vertical capsule follows the body instead of a large invisible torso sphere.
export function actorIntersection(ray, target, maxDistance = Infinity) {
  if (target.arenaGiant) {
    enableWholeBodyHits(target.root);
    // Every visible piece of the articulated creature can take a direct Arena hit.
    const cast = new THREE.Raycaster();
    cast.ray.copy(ray);
    cast.far = maxDistance;
    target.root.updateWorldMatrix(true, true);
    const hit = cast.intersectObject(target.root, true).find((hit) => {
      for (let object = hit.object; object; object = object.parent)
        if (!object.visible) return false;
      return true;
    });
    return hit?.point || null;
  }
  const base = target.root.position;
  if (target.frontlineCarrier || target.fieldSupply) {
    const c = Math.abs(Math.cos(target.root.rotation.y)),
      s = Math.abs(Math.sin(target.root.rotation.y)),
      w = 1.4 * c + 2.2 * s,
      d = 1.4 * s + 2.2 * c;
    return ray.intersectBox(
      new THREE.Box3(
        new THREE.Vector3(base.x - w, base.y + 0.1, base.z - d),
        new THREE.Vector3(base.x + w, base.y + 1.9, base.z + d)
      ),
      new THREE.Vector3()
    );
  }
  if (target.uplink || target.shield > 0 || target.kind === 'stap') {
    const center = base.clone().add(new THREE.Vector3(0, target.kind === 'stap' ? 2 : 1.2, 0));
    return ray.intersectSphere(
      new THREE.Sphere(center, target.uplink ? 1.7 : target.shield > 0 ? 1.43 : 1.25),
      new THREE.Vector3()
    );
  }
  const radius =
    target.kind === 'yoda'
      ? 0.34
      : target.kind === 'droideka'
        ? 0.95
        : target.kind === 'heavy'
          ? 0.64
          : 0.52;
  const bottom = base.y + radius,
    top = base.y + (target.kind === 'yoda' ? 0.85 : target.kind === 'grievous' ? 2.45 : 1.95);
  const points = [bottom, top]
    .map((y) =>
      ray.intersectSphere(
        new THREE.Sphere(new THREE.Vector3(base.x, y, base.z), radius),
        new THREE.Vector3()
      )
    )
    .filter(Boolean);
  const x = ray.origin.x - base.x,
    z = ray.origin.z - base.z;
  const a = ray.direction.x ** 2 + ray.direction.z ** 2;
  const b = 2 * (x * ray.direction.x + z * ray.direction.z);
  const c = x * x + z * z - radius * radius;
  const d = b * b - 4 * a * c;
  if (a > 1e-8 && d >= 0)
    for (const t of [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)]) {
      if (t < 0) continue;
      const point = ray.at(t, new THREE.Vector3());
      if (point.y >= bottom && point.y <= top) points.push(point);
    }
  return (
    points.sort((a, b) => ray.origin.distanceToSquared(a) - ray.origin.distanceToSquared(b))[0] ||
    null
  );
}
