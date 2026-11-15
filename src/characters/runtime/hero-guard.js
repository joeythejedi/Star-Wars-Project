import { isSaberHero } from '../../modes/boss-battle/boss-battle-rules.js';

export const hasGuardSaber = (id) => id === 'sidious' || id === 'plagueis';
export const canSaberGuard = (id, blasterMode = false) =>
  (isSaberHero(id) || hasGuardSaber(id)) && !(id === 'vizsla' && blasterMode);

export function canReflectProjectile(bolt, outcome, perfectDefence = false) {
  return (
    (!bolt.unblockable || perfectDefence) &&
    bolt.deflectable !== false &&
    (outcome === 'guarded' || outcome === 'parried')
  );
}

// Ignore muzzle height: the guard cone follows horizontal incoming direction.
export function withinSaberGuard(yaw, position, source) {
  const x = source.x - position.x,
    z = source.z - position.z,
    length = Math.hypot(x, z);
  return (
    length < 0.001 ||
    (-Math.sin(yaw) * x - Math.cos(yaw) * z) / length >= Math.cos((80 * Math.PI) / 180)
  );
}
