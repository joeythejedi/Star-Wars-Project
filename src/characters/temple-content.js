export const yodaHero = {
  id: 'yoda',
  name: 'Yoda',
  title: 'THE GRAND MASTER',
  faction: 'Jedi Grand Master · Republic',
  universe: 'canon',
  color: '#9ce88b',
  health: 90,
  attack: 23,
  combatStyle: 'saber',
  special: 'Force Heal',
  specialDamage: 0,
  specialText:
    'E restores 20% of your maximum health. Agile saber combat and a front-flip double jump.',
  lore: 'Grand Master Yoda leads the Jedi through the Clone Wars. His Temple operations are original security and evacuation encounters before Order 66; his survival and exile remain unchanged.',
};
export const yodaProfile = {
  name: 'Yoda',
  short: 'Yoda',
  portrait: 'assets/portraits/yoda.jpg',
  force: true,
  health: 90,
  speed: 7.8,
  swing: 0.32,
  damage: 44,
  color: '#91ef86',
  ability: 'Force Heal',
  cost: 45,
  cooldown: 16,
  abilityDescription: 'E: restore 20% of your maximum health. Costs 45 energy; 16-second cooldown.',
  style: 'ATARU / FORCE HEAL',
};
export const yodaArc = {
  maps: ['jedi-temple', 'kashyyyk', 'ilum'],
  titles: ['The archive alarm', 'A promise to the Wookiees', 'A light beneath the ice'],
  boss: ['coruscant', 'boss-tactical', 'The phantom signal'],
  ending:
    'The tactical commander falls and the stolen Temple route is erased. This original Clone Wars security operation precedes Order 66. Yoda’s later duel with Sidious and exile remain fixed.',
};
export const templeWorld = {
  id: 'jedi-temple',
  name: 'Jedi Temple',
  biome: 'temple',
  sky: '#aaa6a2',
  ground: '#b7a486',
  title: 'The archive alarm',
  rex: 'Temple security cordon',
  mode: 'recovery',
  foes: ['security', 'commando', 'probe'],
  story:
    'Coruscant, before Order 66. A covert security breach reaches the Jedi Archives. Cross the processional hall, recover the archive keys and secure the council transmission. Original local encounter, with no attack on the Temple’s established survivors.',
};
export const templeLayout = {
  name: 'Processional hall and twin archive wings',
  spawn: [0, 35],
  exit: [0, 43],
  uplink: [0, 28],
  nodes: [
    [-29, -5],
    [29, -23],
    [0, -45],
  ],
  walls: [
    [-15, -6, 3, 34, 8],
    [15, -25, 3, 30, 8],
    [-36, -33, 19, 3, 8],
    [33, 11, 22, 3, 8],
  ],
};
