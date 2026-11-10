export const broodEncounters = new Set([
  'acklay',
  'rathtar',
  'klorslug',
  'mynock',
  'geonosian-queen',
]);
export function stepBrood(s, dt, hurt, notice) {
  if (!broodEncounters.has(s.beast.id) || s.status !== 'playing' || s.transition) return;
  s.broodClock -= dt;
  if (s.broodClock <= 0 && !s.minions.length && s.recovery <= 0) {
    s.broodClock = 28;
    for (let i = 0; i < 2; i++) {
      const angle = i * Math.PI + s.phase;
      s.minions.push({
        id: `brood-${++s.serial}`,
        x: Math.sin(angle) * (s.beast.radius - 5),
        z: Math.cos(angle) * (s.beast.radius - 5),
        y: 0.9,
        radius: 1,
        hp: 50,
        name: {
          'geonosian-queen': 'Geonosian brood guard',
          acklay: 'Acklay hatchling',
          rathtar: 'Rathtar hatchling',
          klorslug: 'K’lor’slug hatchling',
          mynock: 'Mynock fledgling',
        }[s.beast.id],
        warning: 2.5,
        windup: 0,
        cooldown: 1.5,
      });
    }
    notice(
      s,
      s.beast.id === 'geonosian-queen'
        ? 'ROYAL BROOD · two guards approaching · clear them before the nursery purge'
        : 'BROOD CALL · two hatchlings approaching · strike or shoot them'
    );
  }
  for (const m of s.minions) {
    m.warning = Math.max(0, m.warning - dt);
    if (m.warning > 0) continue;
    m.cooldown = Math.max(0, m.cooldown - dt);
    const goal = s.heroAbility?.kind === 'decoy' && !s.holdingF ? s.heroAbility.origin : s.player;
    const dx = goal.x - m.x,
      dz = goal.z - m.z,
      d = Math.hypot(dx, dz);
    if (m.windup > 0) {
      m.windup -= dt;
      if (m.windup <= 0) {
        if (goal === s.player && d < 2.4 && s.player.y < 2) hurt(s, 8, true);
        m.cooldown = 2;
      }
    } else if (d < 2 && m.cooldown <= 0) m.windup = 0.8;
    else if (d > 1.6) {
      m.x += (dx / d) * dt * 3.5;
      m.z += (dz / d) * dt * 3.5;
    }
  }
}
