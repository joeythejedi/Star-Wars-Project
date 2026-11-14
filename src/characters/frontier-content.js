export const frontierWorlds = [
  {
    id: 'coruscant',
    name: 'Coruscant',
    biome: 'city',
    sky: '#3c4f76',
    ground: '#566274',
    title: 'The skyline pursuit',
    rex: 'Rooftop cordon',
    mode: 'recovery',
    foes: ['security', 'probe', 'commando'],
    story:
      'Stacked rooftops above the Coruscant traffic lanes. Service lifts reach real upper platforms; open edges drop into the city.',
  },
  {
    id: 'ord-mantell-train',
    name: 'Ord Mantell · freight express',
    biome: 'industrial',
    sky: '#bc9b79',
    ground: '#665e50',
    title: 'The moving cargo',
    rex: 'Freight interception',
    mode: 'sabotage',
    foes: ['security', 'heavy', 'commando'],
    story:
      'A moving freight train crosses Ord Mantell. Narrow couplings join separate cars; passing pylons, tunnels and cargo cranes change the battlefield.',
  },
  {
    id: 'venator',
    name: 'Venator · flight deck',
    biome: 'ship',
    sky: '#15233c',
    ground: '#687987',
    title: 'Boarding alarm',
    rex: 'Hold the hangar',
    mode: 'defence',
    foes: ['droid', 'heavy', 'droideka'],
    story:
      'A Republic Venator hangar with elevated service galleries, deck lifts, launch cradles and an active starfighter bay.',
  },
];
export const frontierLayouts = {
  coruscant: {
    name: 'Stacked skyline terraces',
    spawn: [0, 34],
    exit: [28, 34],
    uplink: [0, 27],
    nodes: [
      [-27, -6],
      [27, -8],
      [0, -39],
    ],
    decks: [
      [0, 31, 28, 22],
      [-27, -5, 25, 27],
      [27, -7, 25, 27],
      [0, -39, 30, 22],
      [-13, 11, 9, 37],
      [13, 10, 9, 37],
      [0, -20, 60, 7],
      [0, -29, 8, 20],
      [15, 34, 32, 9],
    ],
    walls: [
      [-31, -12, 4, 7, 3],
      [30, -14, 4, 7, 3],
    ],
  },
  'ord-mantell-train': {
    name: 'Five-car express',
    spawn: [0, 34],
    exit: [0, 39],
    uplink: [0, 27],
    nodes: [
      [-4, 10],
      [4, -15],
      [0, -43],
    ],
    decks: [
      [0, 34, 15, 17],
      [0, 16, 15, 17],
      [0, -2, 15, 17],
      [0, -20, 15, 17],
      [0, -38, 15, 17],
      [0, 24.8, 4, 3],
      [0, 6.8, 4, 3],
      [0, -11.2, 4, 3],
      [0, -29.2, 4, 3],
    ],
    walls: [
      [4, 4, 3, 7, 3],
      [-4, -16, 3, 6, 3],
    ],
  },
  venator: {
    name: 'Hangar and service galleries',
    spawn: [-26, 33],
    exit: [26, 33],
    uplink: [-25, 26],
    nodes: [
      [-28, -8],
      [28, -10],
      [0, -42],
    ],
    decks: [[0, 1, 83, 88]],
    walls: [
      [-12, -4, 6, 26, 5],
      [12, -25, 6, 22, 5],
    ],
  },
};
export const frontierHeroProfiles = {
  cadbane: {
    name: 'Cad Bane',
    health: 95,
    short: 'Bane',
    portrait: 'assets/portraits/cadbane.png',
    force: false,
    speed: 7.1,
    swing: 0.22,
    damage: 25,
    color: '#ffb66c',
    ability: 'Rocket-boot boost',
    cost: 35,
    cooldown: 11,
    abilityDescription:
      'E: boost forward and upward at high speed for one second, then fall into a normal landing. Evades blaster fire during the burst. Dual LL-30 pistols; R reloads both power cells.',
    style: 'DUAL BLASTERS / ROCKET BOOTS',
  },
  jango: {
    name: 'Jango Fett',
    health: 120,
    short: 'Jango',
    portrait: 'assets/portraits/jango.jpg',
    force: false,
    speed: 6.7,
    swing: 0.2,
    damage: 28,
    color: '#78baff',
    ability: 'Jetpack flight',
    cost: 45,
    cooldown: 16,
    abilityDescription:
      'Hold Space to fly using energy; release to descend. E boosts the jetpack for six seconds. WASD steers. Blasters remain available. Pre-war story; later deployments are simulations.',
    style: 'DUAL WESTARS / CONTROLLED JETPACK',
  },
  savage: {
    name: 'Savage Opress',
    health: 145,
    short: 'Savage',
    portrait: 'assets/portraits/savage.png',
    force: true,
    speed: 6.1,
    swing: 0.64,
    damage: 82,
    color: '#ff6a3b',
    ability: 'Seismic fury',
    cost: 50,
    cooldown: 16,
    abilityDescription:
      'E: slam the ground, break shields and throw nearby hostiles away. A heavy double-bladed saber trades speed for damage.',
    style: 'HEAVY DOUBLE SABER / GROUND SLAM',
  },
};
export const frontierCampaignHeroes = Object.entries(frontierHeroProfiles).map(([id, p]) => ({
  id,
  name: p.name,
  title: p.style,
  faction: id === 'savage' ? 'Nightbrother · Shadow Collective' : 'Independent bounty hunter',
  color: p.color,
  health: p.health,
  attack: p.damage,
  combatStyle: p.force ? 'saber' : 'blaster',
  special: p.ability,
  specialText: p.abilityDescription,
  specialDamage: 80,
  lore:
    id === 'jango'
      ? 'Jango’s original pre-war contracts lead to his duel with Obi-Wan on Kamino. His later death at Geonosis remains fixed. Freeplay is a simulation.'
      : id === 'cadbane'
        ? 'A Duros bounty hunter operating during the Clone Wars. Original contracts do not replace established events.'
        : 'Maul’s Nightbrother ally. His story ends with his established death at Sidious’s hands.',
}));
export const frontierArcs = {
  cadbane: {
    maps: ['coruscant', 'rodia', 'venator'],
    titles: ['Above the traffic', 'The missing cargo', 'A Republic prize'],
    boss: ['naboo', 'boss-security', 'The final payout'],
    ending:
      'Bane escapes with the contract records. The wider Clone Wars continues; this original job does not alter established events.',
  },
  jango: {
    maps: ['coruscant', 'ord-mantell-train', 'naboo'],
    titles: ['A quiet contract', 'The moving evidence', 'The client’s secret'],
    boss: ['kamino', 'boss-obiwan', 'Rain over Tipoca'],
    ending:
      'Jango escapes his duel with Obi-Wan on Kamino. His later death at Geonosis remains fixed.',
  },
  savage: {
    maps: ['dathomir', 'serenno', 'ord-mantell-train'],
    titles: ['The brother returns', 'Secrets of the count', 'Spoils for the syndicate'],
    boss: ['mandalore', 'boss-sidious', 'The master arrives'],
    ending:
      'Sidious kills Savage during the confrontation on Mandalore. Winning the playable phase does not change that established death.',
  },
};
