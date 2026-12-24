export { arenaMaps } from './arena-content.js';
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
  {
    legacyOnly: true,
    id: 'recovery',
    name: 'Field dressing',
    text: 'Patch up your wounds',
    cap: Infinity,
  },
  {
    legacyOnly: true,
    id: 'reserve',
    name: 'Emergency reserves',
    text: 'Refill your energy',
    cap: Infinity,
  },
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
    name: 'Field resupply',
    text: 'Recover health and energy, and reload',
    cap: Infinity,
  },
];
arenaPerks.push(
  {
    id: 'fastTrack',
    name: 'Fast track',
    text: 'Choose a perk every 2 waves for the rest of this run.',
    cap: 1,
    family: 'strategy',
  },
  {
    id: 'legendDrop',
    name: 'Legendary airdrop',
    text: 'Clear the next wave for a bonus pick with a guaranteed Legendary card. Regular picks stay on schedule.',
    cap: 1,
    family: 'strategy',
  },
  {
    id: 'lucky',
    name: 'Loaded dice',
    text: 'Double the draw weight of Epic and Legendary perks for the rest of this run.',
    cap: 1,
    family: 'strategy',
  },
  {
    id: 'barrier',
    name: 'Reserve barrier',
    text: 'Start the next wave with 45 extra shield points.',
    cap: Infinity,
    family: 'survival',
  },
  {
    id: 'lifeline',
    name: 'Phoenix protocol',
    text: 'Fully restore health and energy, ready your ability and start the next wave with 80 extra shield points.',
    cap: Infinity,
    family: 'survival',
  },

  {
    id: 'laststand',
    name: 'Emergency safeguard',
    text: 'Survive one lethal hit each wave with a sliver of health',
    cap: 1,
    family: 'survival',
  },
  {
    id: 'killreload',
    name: 'Salvaged magazine',
    text: 'Every third defeat reloads your blaster',
    cap: 1,
    family: 'ranged',
  },
  {
    id: 'riposte',
    name: 'Counterstroke',
    text: 'Hit harder briefly after a perfect parry',
    cap: 3,
    family: 'blade',
  },
  {
    id: 'guardfocus',
    name: 'Steady guard',
    text: 'Spend less energy while blocking',
    cap: 3,
    family: 'blade',
  },
  {
    id: 'steady',
    name: 'First-shot discipline',
    text: 'Your first aimed shot after reloading hits harder',
    cap: 2,
    family: 'ranged',
  },
  {
    id: 'supportPlating',
    name: 'Squad armour',
    text: 'Give your fragile squadmates more health',
    cap: 3,
    family: 'support',
  },
  {
    id: 'supportTime',
    name: 'Reinforcement beacon',
    text: 'Your summoned help stays a little longer',
    cap: 2,
    family: 'support',
  },
  {
    id: 'supportFire',
    name: 'Coordinated fire',
    text: 'Your summoned squad fires stronger shots',
    cap: 3,
    family: 'support',
  }
);
for (const perk of arenaPerks)
  perk.family ||= ['cooldown', 'efficiency', 'recharge', 'siphon'].includes(perk.id)
    ? 'power'
    : perk.id === 'reload'
      ? 'ranged'
      : ['health', 'armour', 'secondwind', 'vanguard', 'vitality', 'supplies'].includes(perk.id)
        ? 'survival'
        : 'weapon';
export const arenaFamilyNames = {
  strategy: 'Strategy',
  blade: 'Saber duelist',
  ranged: 'Blaster specialist',
  support: 'Squad commander',
  power: 'Power specialist',
  survival: 'Survival',
  weapon: 'Weapons',
  mobility: 'Mobility',
};
export function arenaBonuses(stacks = {}) {
  const n = (id) =>
    Math.min(arenaPerks.find((p) => p.id === id)?.cap || 0, Math.max(0, stacks[id] || 0));
  return {
    laststand: n('laststand') > 0,
    killreload: n('killreload') > 0,
    riposte: n('riposte') * 0.1,
    guard: 1 - n('guardfocus') * 0.1,
    steady: n('steady') * 0.2,
    supportTime: n('supportTime') * 0.75,
    supportHealth: n('supportPlating') * 8,
    supportDamage: 1 + n('supportFire') * 0.12,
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
export const perkTiers = [
  {
    name: 'Common',
    weight: 50,
    color: '#d4dfe8',
    ids: [
      'speed',
      'reload',
      'efficiency',
      'recharge',
      'supplies',
      'guardfocus',
      'supportTime',
      'recovery',
      'reserve',
    ],
  },
  {
    name: 'Uncommon',
    weight: 27,
    color: '#78e5a5',
    ids: ['damage', 'armour', 'haste', 'siphon', 'steady', 'riposte', 'supportFire'],
  },
  {
    name: 'Rare',
    weight: 15,
    color: '#72bcff',
    ids: ['health', 'cooldown', 'secondwind', 'execution', 'supportPlating', 'opening', 'barrier'],
  },
  {
    name: 'Epic',
    weight: 6,
    color: '#d49aff',
    ids: ['vanguard', 'vitality', 'killreload', 'lucky', 'legendDrop'],
  },
  { name: 'Legendary', weight: 2, color: '#ffcd59', ids: ['fastTrack', 'laststand', 'lifeline'] },
];
for (const perk of arenaPerks) {
  const tier = perkTiers.find((t) => t.ids.includes(perk.id));
  perk.rarity = tier.name;
  perk.color = tier.color;
}

export const firstRewardWave = 3;
export function rewardAfterPick(wave, regularWave, stacks, id) {
  // A bonus pick does not postpone the regular one. Fast track can only bring it closer.
  const interval = stacks.fastTrack ? 2 : 3;
  const regular = regularWave > wave ? Math.min(regularWave, wave + interval) : wave + interval;
  return { regular, next: id === 'legendDrop' ? wave + 1 : regular };
}
export function extraWaveShield(id) {
  return id === 'lifeline' ? 80 : id === 'barrier' ? 45 : 0;
}

function weightedDraw(items, weight, random) {
  let roll = random() * items.reduce((sum, item) => sum + weight(item), 0);
  return items.find((item) => (roll -= weight(item)) < 0) || items.at(-1);
}
export function arenaOffers(
  stacks = {},
  random = Math.random,
  allowed = () => true,
  family,
  bonus = false,
  saved = []
) {
  const pool = arenaPerks.filter((p) => !p.legacyOnly && (stacks[p.id] || 0) < p.cap && allowed(p));
  const out = [];
  function take(perk) {
    out.push(perk);
    pool.splice(pool.indexOf(perk), 1);
  }
  for (const id of saved) {
    const perk = pool.find((p) => p.id === id);
    if (perk) take(perk);
    if (out.length === 3) break;
  }
  while (pool.length && out.length < 3) {
    // Roll the tier first so a larger perk family cannot skew rarity odds.
    const tiers = perkTiers.filter((t) => pool.some((p) => p.rarity === t.name));
    const guaranteed =
      bonus &&
      !out.some((p) => p.rarity === 'Legendary') &&
      tiers.find((t) => t.name === 'Legendary');
    const tier =
      guaranteed ||
      weightedDraw(tiers, (t) => t.weight * (stacks.lucky && t.weight <= 6 ? 2 : 1), random);
    const candidates = pool.filter((p) => p.rarity === tier.name);
    take(weightedDraw(candidates, (p) => (p.family === family ? 4 : 1), random));
  }
  return out;
}
export const arenaDoctrines = [
  {
    name: 'REPAIR SCREEN',
    ids: ['repair', 'commander', 'droid', 'droideka'],
    advice: 'Break the repair and command units before the firing line.',
  },
  {
    name: 'HUNTER PACK',
    ids: ['assassin', 'commando', 'clone-arc', 'heavy'],
    advice: 'Watch your flanks. Hunters close while heavy troops pin you down.',
  },
  {
    name: 'CROSSFIRE',
    ids: ['clone-marksman', 'sniper-droideka', 'security', 'clone-trooper'],
    advice: 'Break long sight lines and move between cover.',
  },
  {
    name: 'BREACH TEAM',
    ids: ['heavy', 'clone-rocketeer', 'magna', 'commando'],
    advice: 'Keep moving when the heavy weapons commit.',
  },
  {
    name: 'MEDICAL ESCORT',
    ids: ['clone-medic', 'clone-heavy', 'clone-commando', 'clone-trooper'],
    advice: 'Separate the medics from the troops they protect.',
  },
  {
    name: 'MIXED ASSAULT',
    ids: [],
    advice: 'Read the arrivals and deal with the most dangerous combination first.',
  },
];
// Easy spends a threat budget: shielded/elite units cost more than ordinary troops.
export function arenaTroopThreat(id) {
  if (['republic-rifleman', 'sith-rifleman'].includes(id)) return 1;
  if (['jedi-knight', 'sith-acolyte', 'exchange-enforcer', 'assassin-probe'].includes(id)) return 2;
  if (
    [
      'jedi-sentinel',
      'jedi-consular',
      'sith-inquisitor',
      'sith-grenadier',
      'mandalorian-raider',
      'exchange-sniper',
    ].includes(id)
  )
    return 3;
  if (
    [
      'jedi-guardian',
      'temple-warden',
      'temple-duelist',
      'sith-juggernaut',
      'republic-vanguard',
    ].includes(id)
  )
    return 4;
  if (['droid', 'security', 'clone-trooper', 'clone-scout'].includes(id)) return 1;
  if (/droideka|spider|magna|crab/.test(id)) return 4;
  if (/commando|assassin|arc|rocketeer|flame|heavy|stap|mining|scatter/.test(id)) return 3;
  if (/repair|medic|commander|marksman|sniper|geonosian/.test(id)) return 2;
  return 4;
}
function easyArenaWave(wave, rosters, random) {
  const pick = (pool) => pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  const basics = rosters.troops.filter((id) => ['droid', 'security', 'clone-trooper'].includes(id));
  const available = rosters.troops.filter(
    (id) => arenaTroopThreat(id) <= (wave < 3 ? 1 : wave < 5 ? 2 : wave < 8 ? 3 : 4)
  );
  const pool = [...new Set([...basics, ...available])];
  const specials = [];
  if (wave >= 8 && wave % 4 === 0 && rosters.heroes.length)
    specials.push({ type: 'hero', id: pick(rosters.heroes) });
  if (wave >= 12 && wave % 4 === 2 && rosters.kaijus.length)
    specials.push({ type: 'kaiju', id: pick(rosters.kaijus) });
  const members = [];
  const specialCost = specials.reduce((sum, m) => sum + (m.type === 'kaiju' ? 10 : 6), 0);
  let budget = Math.max(2, Math.min(34, 2 + wave) - specialCost),
    elites = 0;
  const cap = Math.min(14, 2 + Math.floor(wave * 0.7));
  const eliteCap = wave < 8 ? 1 : Math.min(3, 1 + Math.floor((wave - 8) / 5));
  while (members.length < cap && budget > 0) {
    const choices = pool.filter(
      (id) => arenaTroopThreat(id) <= budget && (arenaTroopThreat(id) < 3 || elites < eliteCap)
    );
    if (!choices.length) break;
    const id = pick(choices),
      cost = arenaTroopThreat(id);
    members.push({ type: 'troop', id });
    budget -= cost;
    if (cost >= 3) elites++;
  }
  members.push(...specials);
  return {
    wave,
    members,
    health: 1 + Math.min(0.6, (wave - 1) * 0.035),
    damage: 1 + Math.min(0.7, (wave - 1) * 0.02),
    delay: Math.max(1.1, 1.8 - wave * 0.015),
    doctrine: 'MEASURED ESCALATION',
    advice: 'Small patrols first. Specialists, rivals and giants join as the run progresses.',
    label: members.some((m) => m.type === 'kaiju')
      ? 'COLOSSUS INCURSION'
      : members.some((m) => m.type === 'hero')
        ? 'RIVAL CHALLENGE'
        : 'SURVIVAL WAVE',
  };
}
export function arenaWave(wave, rosters, random = Math.random, difficulty = 'hard') {
  wave = Math.max(1, Math.floor(wave));
  if (difficulty === 'easy' || difficulty === 'story') return easyArenaWave(wave, rosters, random);
  const pick = (pool) => pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  const giantCount = wave < 6 ? 0 : Math.min(3, 1 + Math.floor((wave - 6) / 9));
  const heroCount = wave < 4 ? 0 : Math.min(3, 1 + Math.floor((wave - 4) / 10));
  const troops = Math.min(18, 3 + Math.floor(wave * 1.35));
  const doctrine = wave >= 3 ? arenaDoctrines[(wave - 3) % arenaDoctrines.length] : null;
  const themed = doctrine?.ids.filter((id) => rosters.troops.includes(id)) || [];
  const pool =
    wave === 1
      ? ['droid', 'security']
      : wave < 3
        ? ['droid', 'security', 'heavy', 'clone-trooper']
        : themed.length
          ? themed
          : rosters.troops;
  const members = Array.from({ length: troops }, () => ({ type: 'troop', id: pick(pool) }));
  const drawUnique = (pool, count) => {
    const bag = [...pool],
      out = [];
    while (out.length < count && bag.length) {
      const id = pick(bag);
      out.push(id);
      bag.splice(bag.indexOf(id), 1);
    }
    return out;
  };
  const specials = [];
  if (wave % 3 === 1 || wave >= 12)
    for (const id of drawUnique(rosters.heroes, heroCount)) specials.push({ type: 'hero', id });
  if (wave % 3 === 0 || wave >= 15)
    for (const id of drawUnique(rosters.kaijus, giantCount)) specials.push({ type: 'kaiju', id });
  for (let i = 0; i < specials.length; i++)
    members.splice(Math.min(members.length, 3 + i * 4), 0, specials[i]);
  return {
    wave,
    members,
    health: 1 + Math.min(0.9, (wave - 1) * 0.065),
    damage: 1 + Math.min(1, (wave - 1) * 0.035),
    delay: Math.max(0.8, 1.5 - wave * 0.015),
    doctrine: doctrine?.name || 'OPENING PATROL',
    advice: doctrine?.advice || 'Use the opening waves to learn your weapon and find cover.',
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
