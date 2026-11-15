export const regenerationDelay = 10;
export function passiveHealing(id, hp, maxHp, secondsSinceHit, dt) {
  if (!['bossk', 'plagueis'].includes(id) || hp <= 0 || secondsSinceHit < regenerationDelay)
    return hp;
  return Math.min(maxHp, hp + 0.75 * dt);
}

export function passiveRecoveryState(id, hp, maxHp, secondsSinceHit) {
  const eligible = ['bossk', 'plagueis'].includes(id) && hp > 0 && hp < maxHp;
  const waiting = eligible ? Math.max(0, regenerationDelay - secondsSinceHit) : 0;
  return {
    active: eligible && waiting === 0,
    waiting,
    message: !eligible
      ? ''
      : waiting > 0
        ? `REGEN IN ${Math.ceil(waiting)}s · AVOID DAMAGE`
        : 'REGENERATING · 0.75 HP/s',
  };
}
