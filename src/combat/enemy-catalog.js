import { expansionEnemies } from './expansion-enemies.js';
// Shared enemy definitions; rendering and AI import these immutable identities.
const unit = (name, hp, hero, colour, role, tip) => ({
  name,
  hp,
  hero,
  colour,
  role,
  base: ['rifle', 'vanguard', 'grenadier', 'scatter', 'sniper', 'probe'].includes(role)
    ? 'security'
    : 'commando',
  speed: role === 'duelist' ? 5.2 : role === 'guardian' ? 2.9 : 4.1,
  stopRange:
    role === 'caster'
      ? 12
      : ['rifle', 'vanguard', 'grenadier', 'scatter', 'sniper', 'probe'].includes(role)
        ? 16
        : 2.6,
  fireRange: ['rifle', 'vanguard', 'grenadier', 'scatter', 'sniper', 'probe'].includes(role)
    ? 48
    : role === 'caster'
      ? 24
      : 4,
  tip,
  eraUnit: true,
});
export const eraEnemyVariants = {
  'jedi-knight': unit(
    'Jedi Knight',
    105,
    'quigon',
    '#71bc8c',
    'duelist',
    'Parry the single warned cut, then strike during recovery.'
  ),
  'jedi-sentinel': unit(
    'Jedi Sentinel',
    95,
    'bastila',
    '#e4c265',
    'sentinel',
    'Two yellow cuts follow one another; punish the second recovery.'
  ),
  'jedi-guardian': unit(
    'Jedi Guardian',
    175,
    'satele',
    '#79b9e4',
    'guardian',
    'A slow heavy guard protects the front. Circle and break its posture.'
  ),
  'jedi-consular': unit(
    'Jedi Consular',
    90,
    'quigon',
    '#a7d4b5',
    'caster',
    'A green Force bolt has a long wind-up. Block or move aside.'
  ),
  'temple-duelist': unit(
    'Temple blade instructor',
    140,
    'revan',
    '#b29bce',
    'duelist',
    'Fast purple-blade cuts reward deliberate parries.'
  ),
  'temple-warden': unit(
    'Temple gate warden',
    195,
    'satele',
    '#d4d6a7',
    'guardian',
    'Armoured wardens hold the doors. Force breach opens their guard.'
  ),
  'sith-acolyte': unit(
    'Sith Acolyte',
    90,
    'revan',
    '#bd6470',
    'duelist',
    'A reckless red-blade strike leaves a long opening.'
  ),
  'sith-juggernaut': unit(
    'Sith Juggernaut',
    210,
    'malgus',
    '#87434e',
    'guardian',
    'Slow armoured cuts hit hard; attack its recovery.'
  ),
  'sith-inquisitor': unit(
    'Sith Inquisitor',
    95,
    'revan',
    '#ae7edb',
    'caster',
    'Violet bolts reveal its firing lane before release.'
  ),
  'republic-rifleman': unit(
    'Republic expedition rifleman',
    85,
    'cody',
    '#b3b9bc',
    'rifle',
    'White armour marks its measured two-shot volleys.'
  ),
  'republic-vanguard': unit(
    'Republic shield vanguard',
    155,
    'cody',
    '#7b9fae',
    'vanguard',
    'Its shield resists frontal fire; breach or flank it.'
  ),
  'sith-rifleman': unit(
    'Sith expedition trooper',
    90,
    'commandos',
    '#a2a8ae',
    'rifle',
    'Silver armour and red lenses identify its paired shots.'
  ),
  'sith-grenadier': unit(
    'Sith ion grenadier',
    115,
    'commandos',
    '#ab855e',
    'grenadier',
    'An amber sight line precedes a slow ion projectile.'
  ),
  'mandalorian-raider': unit(
    'Old Republic Mandalorian raider',
    135,
    'bokatan',
    '#76878d',
    'scatter',
    'A short spread controls the close firing lane.'
  ),
  'exchange-enforcer': unit(
    'Exchange dock enforcer',
    120,
    'hondo',
    '#8d796b',
    'scatter',
    'Spread fire covers a small cone; move between volleys.'
  ),
  'exchange-sniper': unit(
    'Exchange contract marksman',
    75,
    'hondo',
    '#687d96',
    'sniper',
    'The narrow red beam commits before its charged shot.'
  ),
  'assassin-probe': {
    ...unit(
      'HK reconnaissance probe',
      70,
      'hk47',
      '#927156',
      'probe',
      'A small, fast scout droid fires a weak ion bolt.'
    ),
    speed: 5,
    stopRange: 12,
  },
};
Object.assign(eraEnemyVariants, expansionEnemies);
export const cloneVariants = {
  'clone-trooper': {
    name: 'Clone rifleman',
    hp: 90,
    speed: 3.2,
    stopRange: 13,
    colour: '#dedfd8',
    damage: 9,
    interval: 1.4,
    tip: 'Standard DC-15 rifle fire. Use cover or return aimed deflections.',
  },
  'clone-commando': {
    name: 'Republic commando',
    hp: 230,
    speed: 2.8,
    stopRange: 9,
    colour: '#7f94a4',
    damage: 11,
    burst: 3,
    interval: 2.1,
    tip: 'Heavy Katarn armour and a three-shot burst. Attack between bursts.',
  },
  'clone-arc': {
    name: 'ARC trooper',
    hp: 125,
    speed: 5.8,
    stopRange: 10,
    colour: '#418ed3',
    damage: 9,
    burst: 2,
    interval: 1.3,
    tip: 'Fast lateral dodges and paired shots. Track the sidestep before striking.',
  },
  'clone-heavy': {
    name: 'Clone heavy gunner',
    hp: 165,
    speed: 2.3,
    stopRange: 17,
    colour: '#bdad53',
    damage: 8,
    burst: 5,
    interval: 3,
    tip: 'Five-shot Z-6 suppression bursts, followed by a long cooling window.',
  },
  'clone-marksman': {
    name: 'Clone marksman',
    hp: 80,
    speed: 2.7,
    stopRange: 30,
    fireRange: 55,
    colour: '#769278',
    damage: 28,
    interval: 3.2,
    tip: 'A red targeting beam warns before a precision shot. Move behind cover.',
  },
  'clone-rocketeer': {
    name: 'Clone rocket specialist',
    hp: 110,
    speed: 2.8,
    stopRange: 22,
    colour: '#d58d50',
    damage: 30,
    interval: 4.3,
    tip: 'Leave the orange impact ring before the explosive lands. Saber guard cannot stop splash damage.',
  },
  'clone-medic': {
    name: 'Clone combat medic',
    hp: 100,
    speed: 3.1,
    stopRange: 16,
    colour: '#71ac89',
    damage: 7,
    interval: 1.8,
    tip: 'Green medical packs identify a trooper who heals wounded squadmates.',
  },
  'clone-engineer': {
    name: 'Clone combat engineer',
    hp: 115,
    speed: 3,
    stopRange: 15,
    colour: '#dca545',
    damage: 8,
    interval: 1.7,
    tip: 'A backpack projector gives nearby clones temporary shields. Destroy it first.',
  },
  'clone-jet': {
    name: 'Clone jet trooper',
    hp: 105,
    speed: 4.7,
    stopRange: 15,
    colour: '#79acc0',
    damage: 8,
    burst: 2,
    interval: 1.8,
    tip: 'Jetpack troops hover over gaps and strafe sideways. Lead their movement.',
  },
  'clone-shock': {
    name: 'Coruscant Guard grenadier',
    hp: 145,
    speed: 3.7,
    stopRange: 11,
    colour: '#b7464c',
    damage: 24,
    interval: 3.5,
    tip: 'Red armour and a wide concussion-grenade warning. Keep outside the marked radius.',
  },
};
export const storyBosses = {
  'boss-dooku': {
    hero: 'dooku',
    name: 'Count Dooku',
    hp: 850,
    speed: 4.2,
    stopRange: 2.6,
    fireRange: 20,
    colour: '#d58d96',
  },
  'boss-obiwan': {
    hero: 'obiwan',
    name: 'Obi-Wan Kenobi',
    hp: 900,
    speed: 4.6,
    stopRange: 2.6,
    fireRange: 17,
    colour: '#83caff',
  },
  'boss-anakin': {
    hero: 'anakin',
    name: 'Anakin Skywalker',
    hp: 1000,
    speed: 5.1,
    stopRange: 2.6,
    fireRange: 18,
    colour: '#83caff',
  },
  'boss-maul': {
    hero: 'maul',
    name: 'Darth Maul',
    hp: 950,
    speed: 5.8,
    stopRange: 2.8,
    fireRange: 18,
    colour: '#f46962',
  },
  'boss-sidious': {
    hero: 'sidious',
    name: 'Darth Sidious',
    hp: 1100,
    speed: 4.5,
    stopRange: 14,
    fireRange: 32,
    colour: '#b19aea',
  },
  'boss-grievous': {
    hero: 'grievous',
    name: 'General Grievous',
    hp: 1200,
    speed: 5,
    stopRange: 3,
    fireRange: 16,
    colour: '#8ed8ac',
  },
  'boss-tactical': {
    base: 'heavy',
    name: 'Super tactical command droid',
    hp: 950,
    speed: 2.3,
    stopRange: 18,
    fireRange: 36,
    colour: '#b4a66d',
  },
  'boss-security': {
    base: 'heavy',
    name: 'Armored security enforcer',
    hp: 1000,
    speed: 3.2,
    stopRange: 12,
    fireRange: 30,
    colour: '#8caec8',
  },
};
export const bossTactics = {
  'boss-grievous': 'CLIMB / POUNCE · Leave the amber landing ring; punish the recovery.',
  'boss-maul': 'DOUBLE SWEEP · Keep moving through the follow-up; counter after the final sweep.',
  'boss-dooku': 'COUNTER DUELIST · Bait his guard, parry the riposte, then strike during recovery.',
  'boss-obiwan':
    'SORESU / PUSH · Circle his frontal guard; leave the push radius before it resolves.',
  'boss-anakin':
    'PULL / HEAVY STRIKE · Break line of sight against the pull; leave the overhead warning.',
  'boss-sidious': 'LIGHTNING STORM · Three separate strikes; move away from each marked impact.',
  'boss-tactical':
    'COMMAND BURST · Repair escorts arrive at half health; break their support first.',
  'boss-security': 'AREA DENIAL · Leave the marked blast zones, then close during the reload.',
};
export const enemyVariants = {
  ...eraEnemyVariants,
  'trail-commando': {
    base: 'commando',
    name: 'BX trail sentry',
    hp: 105,
    colour: '#a28b58',
    tip: 'Amber beams show its search direction. Circle behind for a quiet knife strike; gunfire alerts nearby sentries.',
  },
  ...cloneVariants,
  ...Object.fromEntries(
    Object.entries(storyBosses).map(([id, c]) => [
      id,
      {
        ...c,
        tip: bossTactics[id],
      },
    ])
  ),
  'scatter-droid': {
    base: 'heavy',
    name: 'B2 scatter sentry',
    hp: 125,
    colour: '#8b806c',
    tip: 'Its three-bolt spread can be blocked or deflected. Close between volleys.',
  },
  commander: {
    base: 'droid',
    name: 'OOM command droid',
    hp: 100,
    colour: '#dac05c',
    tip: 'Interrupt its yellow command pulse before nearby droids gain faster attacks.',
  },
  repair: {
    base: 'security',
    name: 'B1 field repair droid',
    hp: 65,
    colour: '#79c79b',
    tip: 'Destroy repair packs first; their green beam restores nearby droids.',
  },
  assassin: {
    base: 'commando',
    name: 'BX infiltration assassin',
    hp: 100,
    colour: '#b784c5',
    speed: 6.2,
    stopRange: 2.5,
    tip: 'A faint violet silhouette remains while cloaked. Watch its decloak before the lunge.',
  },
  'sniper-droideka': {
    base: 'droideka',
    name: 'Droideka marksman',
    hp: 185,
    colour: '#db8395',
    stopRange: 34,
    fireRange: 60,
    tip: 'Its red sight line locks a position before a charged bolt. Move or time a saber parry.',
  },
  crab: {
    base: 'spider',
    name: 'LM-432 crab droid',
    hp: 220,
    colour: '#b89c6d',
    stopRange: 5,
    speed: 3.8,
    tip: 'The amber pincer charge warns before its rush. Step aside and attack during recovery.',
  },
  geonosian: {
    base: 'probe',
    name: 'Geonosian sonic warrior',
    hp: 80,
    colour: '#c8b36f',
    speed: 4.4,
    stopRange: 15,
    tip: 'Winged attackers cross gaps. Green sonic rings can be blocked with a saber, but cannot be reflected.',
  },
  mining: {
    base: 'heavy',
    name: 'Mustafar mining security droid',
    hp: 165,
    colour: '#f38a48',
    stopRange: 6,
    speed: 2.5,
    tip: 'Its thermal cutter marks the floor before ignition. Guard does not stop the heat.',
  },
  'fallen-anakin': {
    base: 'boss',
    name: 'Anakin Skywalker, fallen Jedi',
    hp: 440,
    colour: '#70c6ff',
    stopRange: 2.4,
    speed: 4.7,
    tip: 'Do not trade strikes into counterguard. Parry the warned saber lunge to expose him.',
  },
};

export function cloneRosterFor(planet) {
  const ids = Object.keys(cloneVariants),
    offset = [...planet].reduce((n, c) => n + c.charCodeAt(0), 0) % 9;
  const specialists = ids.slice(1);
  return [ids[0], ...specialists.slice(offset), ...specialists.slice(0, offset)];
}
