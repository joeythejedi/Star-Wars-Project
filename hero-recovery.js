export const regenerationDelay = 10;
export function passiveHealing(id, hp, maxHp, secondsSinceHit, dt) {
  if (!['bossk', 'plagueis'].includes(id) || hp <= 0 || secondsSinceHit < regenerationDelay)
    return hp;
  return Math.min(maxHp, hp + 0.75 * dt);
}
