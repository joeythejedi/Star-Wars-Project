export const arenaModifiers = [
  {
    id: 'standard',
    name: 'Standard encounters',
    text: 'The original gradual troop, rival and Kaiju escalation.',
  },
  {
    id: 'rivals',
    name: 'Rival patrols',
    text: 'A hero rival leads every wave from wave two. Break the escort before the duel.',
  },
  {
    id: 'beasts',
    name: 'Beast country',
    text: 'A giant joins every wave from wave three. Full attack warnings and recovery windows remain.',
  },
];
export const arenaModifier = (id) => arenaModifiers.find((m) => m.id === id) || arenaModifiers[0];
export function arenaRecordKey(hero, map, difficulty, modifier = 'standard', expedition = false) {
  const base = `${hero}:${map}:${difficulty}`,
    id = arenaModifier(modifier).id;
  return base + (id === 'standard' ? '' : `:${id}`) + (expedition ? ':expedition' : '');
}
export function modifyArenaWave(plan, modifier, rosters, random = Math.random) {
  const rule = arenaModifier(modifier),
    type = rule.id === 'rivals' ? 'hero' : 'kaiju';
  const minimum = type === 'hero' ? 2 : 3;
  if (rule.id === 'standard' || plan.wave < minimum || plan.members.some((m) => m.type === type))
    return plan;
  const pool = type === 'hero' ? rosters.heroes : rosters.kaijus;
  if (!pool.length) return plan;
  const members = plan.members.map((m) => ({ ...m }));
  const index = members.findIndex((m, i) => i >= 2 && m.type === 'troop');
  if (index < 0) return plan;
  members[index] = {
    type,
    id: pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))],
  };
  return {
    ...plan,
    members,
    doctrine: rule.name.toUpperCase(),
    advice: rule.text,
    label: type === 'hero' ? 'RIVAL PATROL' : 'BEAST COUNTRY',
  };
}
