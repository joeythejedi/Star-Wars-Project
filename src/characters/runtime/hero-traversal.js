export const hasFloatJump = (id) =>
  ['nihilus', 'vader', 'sidious', 'plagueis', 'vizsla', 'talzin', 'bokatan'].includes(id);
export const jumpLimit = (id, force) => (force || hasFloatJump(id) ? 2 : 1);
export const jumpSpeed = (id, force, count) =>
  hasFloatJump(id) && count === 2 ? 13.5 : force ? 8 : 6.2;
export function fallingSpeed(id, velocity, dt, secondJump) {
  const next = velocity - 19 * dt;
  return hasFloatJump(id) && secondJump ? Math.max(-2.5, next) : next;
}
