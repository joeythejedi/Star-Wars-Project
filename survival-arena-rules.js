export const arenaMaps = [
  ['geonosis', 'Geonosis · Execution grounds'],
  ['christophsis', 'Christophsis · Crystal streets'],
  ['ryloth', 'Ryloth · Canyon proving ground'],
  ['anaxes', 'Anaxes · Foundry yard'],
  ['mandalore', 'Mandalore · Plaza combat dome'],
  ['dantooine-outpost', 'Dantooine · Windbreak outpost'],
  ['geonosis-spire-court', 'Geonosis · Spire court'],
  ['felucia', 'Felucia · Fungal clearing'],
];
export const arenaPerks = [
  { id: 'damage', name: 'Focused fire', text: 'Hit a little harder', cap: 12 },
  { id: 'health', name: 'Reinforced vitality', text: 'More health, plus a quick patch-up', cap: 6 },
  { id: 'armour', name: 'Impact lining', text: 'Take a little less damage', cap: 8 },
  { id: 'speed', name: 'Lightweight boots', text: 'Move a little faster', cap: 6 },
  { id: 'cooldown', name: 'Rapid preparation', text: 'Use your ability more often', cap: 6 },
  { id: 'efficiency', name: 'Energy conduits', text: 'Abilities use a little less energy', cap: 6 },
  { id: 'haste', name: 'Practised strikes', text: 'Attack a little faster', cap: 8 },
  { id: 'recharge', name: 'Auxiliary cell', text: 'Recover energy faster', cap: 6 },
  { id: 'siphon', name: 'Scavenged energy', text: 'Gain energy when you defeat enemies', cap: 5 },
  { id: 'recovery', name: 'Field dressing', text: 'Patch up your wounds', cap: Infinity },
  { id: 'reserve', name: 'Emergency reserves', text: 'Refill your energy', cap: Infinity },
  { id: 'secondwind', name: 'Breathing room', text: 'Recover more health between waves', cap: 5 },
  { id: 'reload', name: 'Quick magazines', text: 'Reload faster', cap: 6 },
  {
    id: 'opening',
    name: 'Opening salvo',
    text: 'Hit harder at the start of each wave',
    cap: 3,
  },
  {
    id: 'vanguard',
    name: 'Vanguard shield',
    text: 'Start each wave with a small shield',
    cap: 5,
  },
  {
    id: 'execution',
    name: 'Finishing blow',
    text: 'Finish weakened enemies faster',
    cap: 5,
  },
  {
    id: 'vitality',
    name: 'Measured recovery',
    text: 'Recover a little health with each defeat',
    cap: 4,
  },
  {
    id: 'supplies',
    name: 'Medical supplies',
    text: 'Recover some health and energy',
    cap: Infinity,
  },
];
export function arenaBonuses(stacks = {}) {
  const n = (id) =>
    Math.min(arenaPerks.find((p) => p.id === id)?.cap || 0, Math.max(0, stacks[id] || 0));
  return {
    damage: 1 + n('damage') * 0.05,
    health: n('health') * 30,
    incoming: 1 - n('armour') * 0.03,
    speed: 1 + n('speed') * 0.03,
    cooldown: 1 - n('cooldown') * 0.05,
    cost: 1 - n('efficiency') * 0.03,
    haste: 1 - n('haste') * 0.03,
    recharge: n('recharge') * 0.4,
    siphon: n('siphon') * 2,
    between: n('secondwind') * 12,
    reload: 1 - n('reload') * 0.05,
    opening: n('opening') * 0.1,
    shield: n('vanguard') * 10,
    execution: n('execution') * 0.05,
    vitality: n('vitality'),
  };
}
export function arenaOffers(stacks = {}, random = Math.random, allowed = () => true) {
  const pool = arenaPerks.filter((p) => (stacks[p.id] || 0) < p.cap && allowed(p)),
    out = [];
  while (pool.length && out.length < 6)
    out.push(pool.splice(Math.min(pool.length - 1, Math.floor(random() * pool.length)), 1)[0]);
  return out;
}
export function arenaWave(wave, rosters, random = Math.random) {
  wave = Math.max(1, Math.floor(wave));
  const pick = (pool) => pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  const giantCount = wave < 6 ? 0 : Math.min(3, 1 + Math.floor((wave - 6) / 9));
  const heroCount = wave < 4 ? 0 : Math.min(3, 1 + Math.floor((wave - 4) / 10));
  const troops = Math.min(18, 3 + Math.floor(wave * 1.35));
  const pool =
    wave === 1
      ? ['droid', 'security']
      : wave < 3
        ? ['droid', 'security', 'heavy', 'clone-trooper']
        : rosters.troops;
  const members = Array.from({ length: troops }, () => ({ type: 'troop', id: pick(pool) }));
  if (wave % 3 === 1 || wave >= 12)
    for (let i = 0; i < heroCount; i++) members.push({ type: 'hero', id: pick(rosters.heroes) });
  if (wave % 3 === 0 || wave >= 15)
    for (let i = 0; i < giantCount; i++) members.push({ type: 'kaiju', id: pick(rosters.kaijus) });
  return {
    wave,
    members,
    health: 1 + (wave - 1) * 0.065,
    damage: 1 + Math.min(2, (wave - 1) * 0.035),
    delay: Math.max(0.55, 1.5 - wave * 0.015),
    label: members.some((m) => m.type === 'kaiju')
      ? 'COLOSSUS INCURSION'
      : members.some((m) => m.type === 'hero')
        ? 'RIVAL CHALLENGE'
        : wave % 5 === 0
          ? 'CROSS-FACTION ASSAULT'
          : 'SURVIVAL WAVE',
  };
}
export function recordArena(storage, key, result) {
  let records = {};
  try {
    records = JSON.parse(storage.getItem('outer-rim-arena-records-v1') || '{}');
  } catch {}
  if (!records || typeof records !== 'object' || Array.isArray(records)) records = {};
  const prior = records[key];
  if (
    !prior ||
    !Number.isFinite(prior.waves) ||
    !Number.isFinite(prior.kills) ||
    result.waves > prior.waves ||
    (result.waves === prior.waves && result.kills > prior.kills)
  )
    records[key] = result;
  storage.setItem('outer-rim-arena-records-v1', JSON.stringify(records));
  return records[key];
}
