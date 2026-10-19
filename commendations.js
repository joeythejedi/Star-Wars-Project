// Cosmetic, one-time mission distinctions. They never alter training-point budgets.
export const commendations = {
  steady: {
    name: 'Steady under fire',
    description: 'Win with at least 60% vitality or hull remaining.',
  },
  reflector: {
    name: 'Return to sender',
    description: 'Win after manually returning at least five blaster bolts.',
  },
  guardian: {
    name: 'Everyone comes home',
    description: 'Bring all three escorted civilians to safety.',
  },
  ghost: {
    name: 'No trace',
    description: 'Complete a stealth approach without raising the alarm.',
  },
  gunner: {
    name: 'Heavy weapons specialist',
    description: 'Win after neutralizing four opponents with a mounted turret.',
  },
  slicer: {
    name: 'Clean bypass',
    description: 'Complete a droid splice without losing interface integrity.',
  },
  diplomat: {
    name: 'Words before weapons',
    description: 'Complete a negotiation without losing confidence.',
  },
};
export function earnCommendations(s, m) {
  if (s.status !== 'won') return [];
  return Object.keys(commendations).filter(
    (id) =>
      ({
        steady: s.hp / s.maxHp >= 0.6,
        reflector: s.deflections >= 5,
        guardian: m.mode === 'escort' && s.allies?.filter((a) => a.safe).length === 3,
        ghost: !!m.stealth && !s.alarm,
        gunner: s.turretKills >= 4,
        slicer: s.game === 'splice' && s.hp === s.maxHp,
        diplomat: s.game === 'diplomacy' && s.hp === s.maxHp,
      })[id]
  );
}
export function missionChallenges(m) {
  return [
    'steady',
    ...(['assault', 'holdout', 'duel', 'sabotage', 'control', 'pursuit', 'decrypt'].includes(
      m.mode
    ) && !['padme', 'rex'].includes(m.hero)
      ? ['reflector']
      : []),
    ...(m.mode === 'escort' ? ['guardian'] : []),
    ...(m.stealth ? ['ghost'] : []),
    ...(m.turretPoints?.length ? ['gunner'] : []),
    ...(m.game === 'splice' ? ['slicer'] : []),
    ...(m.game === 'diplomacy' ? ['diplomat'] : []),
  ];
}
