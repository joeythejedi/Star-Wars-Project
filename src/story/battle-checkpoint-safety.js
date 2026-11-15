import { THREE } from '../world/geometry/frontlines-primitives.js';

export function findCheckpointLanding(preferred, fallback, api) {
  const candidates = [preferred.clone()];
  for (const radius of [2, 4, 7, 10])
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      candidates.push(
        preferred
          .clone()
          .add(new THREE.Vector3(Math.sin(angle) * radius, 0, Math.cos(angle) * radius))
      );
    }
  candidates.push(fallback.clone());
  const safe = candidates.filter((p) => api.supported(p) && !api.blocked(p));
  const separated = safe.find((p) =>
    api.enemies().every((e) => e.dead || p.distanceTo(e.root.position) >= 8)
  );
  return (separated || safe[0] || fallback).clone();
}
export const checkpointPolicy =
  'Cleared objectives, destroyed terrain, support choices and enemy health stay saved. Resume restores at least half health, 50 energy and full ammunition, with 2.5 seconds of protection. Campaign life rules still apply.';
