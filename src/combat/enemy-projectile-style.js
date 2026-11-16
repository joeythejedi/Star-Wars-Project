import { THREE } from '../world/geometry/frontlines-primitives.js';
// The host uses the same damage/range metadata; only real browser meshes acquire geometry.
export function styleEnemyProjectile(b, c) {
  if (!b) return;
  if (c.shotSpeed) b.speed = c.shotSpeed;
  if (c.shotLife) b.life = c.shotLife;
  if (c.shotColor) b.mesh.material.color.set(c.shotColor);
  if (!c.shotShape) return;
  b.style = c.shotShape;
  if (!b.mesh.isMesh) return;
  const shape = c.shotShape;
  b.mesh.geometry.dispose();
  b.mesh.geometry =
    shape === 'orb'
      ? new THREE.SphereGeometry(0.2, 10, 8)
      : shape === 'flame'
        ? new THREE.SphereGeometry(0.2, 8, 6)
        : shape === 'thorn'
          ? new THREE.OctahedronGeometry(0.2, 0)
          : new THREE.CylinderGeometry(0.035, 0.055, 1.8, 8);
  if (b.direction) b.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.direction);
  if (shape === 'flame') b.mesh.scale.set(0.9, 2.2, 0.9);
  if (shape === 'thorn') b.mesh.scale.set(0.65, 2.5, 0.65);
}
export function spreadEnemyAim(origin, target, index, count, spacing) {
  const aim = target.clone(),
    dx = target.x - origin.x,
    dz = target.z - origin.z,
    length = Math.hypot(dx, dz) || 1,
    offset = (index - (count - 1) / 2) * spacing;
  aim.x += (dz / length) * offset;
  aim.z -= (dx / length) * offset;
  return aim;
}
