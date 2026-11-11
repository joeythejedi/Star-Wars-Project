export const huntersWitchesProfiles = {
  talzin: {
    name: 'Mother Talzin',
    short: 'Talzin',
    portrait: 'assets/talzin.svg',
    force: true,
    weapon: 'ichor',
    health: 100,
    speed: 6.2,
    swing: 0.42,
    damage: 38,
    color: '#73ef88',
    ability: 'Spirit snare',
    cost: 45,
    cooldown: 17,
    abilityDescription:
      'Left click casts aimed green ichor orbs for 4 energy. Right click channels weak green lightning within 14 m. Double jump rises high and floats down. E places a five-metre spirit snare at your reticle, up to 18 m away: five seconds of damage and restraint. Bosses resist the restraint. No lightsaber.',
    style: 'NIGHTSISTER MAGICK / SPIRIT SNARE',
  },
  embo: {
    name: 'Embo',
    short: 'Embo',
    portrait: 'assets/embo.svg',
    force: false,
    health: 115,
    speed: 7.3,
    swing: 0.55,
    fireInterval: 0.55,
    damage: 48,
    color: '#e3cd74',
    ability: 'Returning hat',
    cost: 35,
    cooldown: 10,
    abilityDescription:
      'Left click fires a heavy bowcaster bolt. Hold right click to aim and block 65% of frontal damage with your hat, using energy. E throws the hat up to 20 m for 85 base damage; it returns after 1.1 seconds. Hat defence is unavailable during its flight. R reloads.',
    style: 'BOWCASTER / RETURNING SHIELD HAT',
  },
};
export const huntersWitchesHeroes = Object.entries(huntersWitchesProfiles).map(([id, p]) => ({
  id,
  name: p.name,
  title: p.style,
  faction:
    id === 'talzin' ? 'Nightsister matriarch · Dathomir' : 'Kyuzo bounty hunter · Independent',
  color: p.color,
  health: p.health,
  attack: p.damage,
  combatStyle: id === 'talzin' ? 'lightning' : 'blaster',
  special: p.ability,
  specialText: p.abilityDescription,
  specialDamage: id === 'talzin' ? 90 : 85,
  lore:
    id === 'talzin'
      ? 'Mother Talzin protects the Nightsisters through sorcery and spirit manifestations. Original retrieval missions precede her established death on Dathomir; the final playable phase does not overturn it.'
      : 'Embo is a Kyuzo bounty hunter. His Felucian village defence recalls Bounty Hunters; subsequent original contracts preserve his independent loyalties and established survival.',
}));
export const huntersWitchesArcs = {
  talzin: {
    maps: ['dathomir-sanctuary', 'rodia', 'serenno'],
    operations: [
      ['recovery', 'Recover the three coven relics', 'maze'],
      ['sabotage', 'Erase the spirit-tracking relays', 'splice'],
      ['defence', 'Protect the stolen sigils until the coven withdraws', 'precision'],
    ],
    titles: ['Embers of the coven', 'A spirit beyond the marsh', 'The count’s stolen sigils'],
    boss: ['dathomir', 'boss-grievous', 'The last protective rite'],
    ending:
      'Talzin completes a final protective phase on Dathomir. In the established wider confrontation she sacrifices herself and is killed by Grievous while Maul escapes. Winning this local phase does not save her or erase that death.',
  },
  embo: {
    maps: ['felucia-farmstead', 'saleucami', 'ord-mantell-train'],
    operations: [
      ['defence', 'Defend the farmers’ irrigation beacon', 'splice'],
      ['recovery', 'Recover the missing client’s nav-records', 'maze'],
      ['sabotage', 'Disable the express security couplings', 'splice'],
    ],
    titles: ['The farmers’ stand', 'A hunter’s missing client', 'A contract on the express'],
    boss: ['coruscant', 'boss-security', 'The broker’s rooftop ambush'],
    ending:
      'Embo defeats an original security enforcer and retrieves the contract. The farmers and his clients retain their local outcomes; this job does not rewrite established Clone Wars events.',
  },
};
export const huntersWitchesWorlds = [
  {
    id: 'dathomir-sanctuary',
    name: 'Dathomir · Nightsister sanctuary',
    biome: 'sanctuary',
    sky: '#39252d',
    ground: '#49373d',
    title: 'Embers of the coven',
    rex: 'Sanctuary perimeter',
    mode: 'recovery',
    foes: ['droid', 'commando', 'repair'],
    story:
      'A new ritual basin below red-rock buttresses: a crescent burial gallery, a central ichor well and two open side routes. Original Clone Wars operation before the coven’s final fall.',
  },
  {
    id: 'felucia-farmstead',
    name: 'Felucia · farmers’ refuge',
    biome: 'farmstead',
    sky: '#b4c4a8',
    ground: '#3e7056',
    title: 'The farmers’ stand',
    rex: 'Farm evacuation cordon',
    mode: 'defence',
    foes: ['mandalorian', 'security', 'rocket'],
    story:
      'A new Felucian farming settlement inspired by Bounty Hunters. Defend crop stores and irrigation pumps between round homesteads, fungal windbreaks and a broad harvest lane. The local raid is an original encounter; the episode’s established events remain intact.',
  },
];
export const huntersWitchesLayouts = {
  'dathomir-sanctuary': {
    name: 'Ichor basin and crescent crypts',
    spawn: [0, 34],
    exit: [29, 32],
    uplink: [0, 27],
    nodes: [
      [-28, -9],
      [27, -23],
      [0, -45],
    ],
    walls: [
      [-15, -3, 3, 27, 6],
      [15, -26, 3, 25, 6],
    ],
  },
  'felucia-farmstead': {
    name: 'Harvest lanes and round homesteads',
    spawn: [-29, 31],
    exit: [29, 31],
    uplink: [0, 24],
    nodes: [
      [-28, -15],
      [27, -4],
      [0, -43],
    ],
    walls: [
      [-12, -11, 4, 18, 3],
      [13, -30, 4, 17, 3],
    ],
  },
};
