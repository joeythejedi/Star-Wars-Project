import { THREE } from '../world/geometry/frontlines-primitives.js';
export function specialistMission(hero, chapter, mode) {
  if (hero === 'crosshair' && chapter === 'story-crosshair-1' && mode === 'recovery')
    return 'scoped-rescue';
  if (mode !== 'sabotage') return '';
  return hero === 'crosshair' && chapter === 'story-crosshair-2'
    ? 'scoped-fuses'
    : hero === 'commandos' && chapter === 'story-commandos-2'
      ? 'squad-link'
      : '';
}
export function squadLinkWorkers(members, position) {
  return members
    .filter(
      (m) =>
        !m.down &&
        !m.dead &&
        m.hp > 0 &&
        Math.abs(m.root.position.y - position.y) < 2.5 &&
        m.root.position.distanceTo(position) < 6
    )
    .slice(0, 3);
}
export function squadLinkRate(count) {
  return count >= 2 ? 1 + Math.min(3, count) * 0.25 : 1;
}
export function scopedRelayContact(bolt, ray, limit, fuses) {
  if (!bolt.playerShot || !bolt.scoped) return null;
  let nearest = null;
  const hit = new THREE.Vector3();
  for (const fuse of fuses) {
    if (!fuse.relay.active) continue;
    const point = ray.intersectSphere(new THREE.Sphere(fuse.point, 0.34), hit);
    if (!point) continue;
    const distance = ray.origin.distanceTo(point);
    if (distance <= limit && (!nearest || distance < nearest.distance))
      nearest = { ...fuse, point: point.clone(), distance };
  }
  return nearest;
}
