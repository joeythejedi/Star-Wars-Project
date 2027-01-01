import { heroes } from '../definitions/hero-catalog.js';
import { heroAbilitySpecs } from '../definitions/hero-powers.js';
import { hasFloatJump, jumpLimit, jumpSpeed, fallingSpeed } from './hero-traversal.js';
import { jumpFlipAxis } from '../../input/jump-flip.js';

// Mode-independent character blueprint. Adapters supply input, targets and collision,
// rather than maintaining their own hero-name lists for these behaviors.
export const heroRuntimes = Object.fromEntries(
  Object.entries(heroes).map(([id, definition]) => [
    id,
    Object.freeze({
      id,
      definition,
      power: heroAbilitySpecs[id],
      primary: Object.freeze({
        continuous: definition.weapon === 'lightning',
        range: definition.lightningRange || 28,
        color: definition.color || '#86d9ff',
        minimumEnergy: 2,
      }),
      traversal: Object.freeze({
        float: hasFloatJump(id),
        jumps: jumpLimit(id, definition.force),
        speed: (count) => jumpSpeed(id, definition.force, count),
        fall: (velocity, dt, second) => fallingSpeed(id, velocity, dt, second),
      }),
    }),
  ])
);
export const hasContinuousPrimary = (id) => !!heroRuntimes[id]?.primary.continuous;
export function primaryChannelActive(
  id,
  { active = true, fire = false, guard = false, working = false, energy = 0, stunned = false } = {}
) {
  return (
    hasContinuousPrimary(id) &&
    !!active &&
    !!fire &&
    !guard &&
    !working &&
    !stunned &&
    energy >= heroRuntimes[id].primary.minimumEnergy
  );
}
export function secondJumpPresentation(id, { count = 2, x = 0, z = 0, yaw = 0 } = {}) {
  return {
    elapsed: count === 2 && heroRuntimes[id] && !heroRuntimes[id].traversal.float ? 0 : null,
    axis: jumpFlipAxis(x, z, yaw),
  };
}

// Camera-relative input, with negative Z facing forward. Preserve analogue magnitude.
export function strideScale(x, z, yaw = 0) {
  const length = Math.hypot(x, z);
  if (!length) return 1;
  const side = x * Math.cos(yaw) - z * Math.sin(yaw);
  const back = x * Math.sin(yaw) + z * Math.cos(yaw);
  return Math.hypot(side * 0.82, back * (back > 0 ? 0.68 : 1)) / length;
}
