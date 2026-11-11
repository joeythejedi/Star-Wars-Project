export const whirlingDefenceMitigation = 0.2;
export function capBossPowerDamage(enemy, amount, power) {
  const boss =
    enemy.objectiveBoss ||
    enemy.duelHero ||
    enemy.arenaGiant ||
    enemy.kind === 'boss' ||
    enemy.variant?.startsWith('boss-');
  return power === 'sidious' && boss && enemy.maxHp > 0
    ? Math.min(amount, enemy.maxHp * 0.25)
    : amount;
}
export function recoveryRate(hero, maxHealth = 180, recentlyHurt = false) {
  if (hero === 'shaakti') return maxHealth * 0.04;
  if (hero === 'durge') return maxHealth * (recentlyHurt ? 0.005 : 0.03);
  return 0;
}
