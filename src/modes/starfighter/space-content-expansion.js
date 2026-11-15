import {
  secondCraft,
  secondOperations,
  secondCapitalNames,
  secondBlueprints,
  secondSolids,
} from './second-expansion-content.js';
// Additive catalogues. Original Rishi and all existing saved operation/craft IDs are unchanged.
export const addedSpaceCraft = {
  n1: {
    name: 'Naboo N-1',
    hull: 150,
    shields: 110,
    speed: 38,
    turn: 1.4,
    damage: 20,
    fire: 0.16,
    muzzle: 3.1,
    torpedoes: 3,
    ability: 'overdrive',
    description: 'Sleek royal interceptor. E briefly strengthens its cannons.',
  },
  arc170: {
    name: 'ARC-170',
    hull: 260,
    shields: 140,
    speed: 26,
    turn: 0.86,
    damage: 33,
    fire: 0.25,
    muzzle: 4.2,
    torpedoes: 6,
    ability: 'barrage',
    description: 'Heavy reconnaissance fighter. E launches a proton barrage.',
  },
  trifighter: {
    name: 'Droid tri-fighter',
    hull: 120,
    shields: 80,
    speed: 42,
    turn: 1.55,
    damage: 19,
    fire: 0.16,
    muzzle: 1.8,
    torpedoes: 2,
    ability: 'buzz',
    description: 'Compact three-wing hunter. E sends buzz droids at a selected fighter.',
  },
  z95: {
    name: 'Z-95 Headhunter',
    hull: 185,
    shields: 95,
    speed: 32,
    turn: 1.16,
    damage: 25,
    fire: 0.2,
    muzzle: 3.3,
    torpedoes: 4,
    ability: 'countermeasures',
    description: 'Dependable patrol fighter. E diverts incoming missiles.',
  },
  v19: {
    name: 'V-19 Torrent',
    hull: 175,
    shields: 100,
    speed: 35,
    turn: 1.28,
    damage: 23,
    fire: 0.18,
    muzzle: 2.9,
    torpedoes: 4,
    ability: 'ion',
    description: 'Three-fin Republic interceptor. E disrupts nearby enemy fighters.',
  },
  tieadvanced: {
    name: 'TIE Advanced prototype',
    hull: 190,
    shields: 125,
    speed: 35,
    turn: 1.2,
    damage: 27,
    fire: 0.21,
    muzzle: 1.1,
    torpedoes: 3,
    ability: 'repair',
    description: 'Shielded bent-wing prototype. E repairs hull until interrupted by damage.',
  },
};
export const addedSpaceOperations = [
  {
    id: 'scarif-courier',
    name: 'Scarif · Courier interception',
    stages: ['dogfight', 'raid', 'capital'],
    capital: 'arquitens',
    color: '#428b98',
    rock: '#c3bc92',
    seed: 7163,
    roster: ['interceptor', 'fighter', 'ace'],
    description: 'Break the patrol screen, disable its courier relay and stop a light cruiser.',
    route: [
      [-130, -25, 75],
      [-65, -10, 0],
      [35, 20, -85],
      [145, 36, -145],
    ],
  },
  {
    id: 'moncala-relief',
    name: 'Mon Cala · Shipyard relief',
    stages: ['rescue', 'escort', 'capital'],
    capital: 'dreadnaught',
    color: '#367f9f',
    rock: '#6e96a2',
    seed: 8167,
    roster: ['fighter', 'bomber', 'interceptor'],
    description:
      'Recover shipyard survivors, escort their transport and disable the blockade cruiser.',
    route: [
      [-145, 25, 80],
      [-60, 10, -10],
      [40, -15, -90],
      [140, -30, -155],
    ],
  },
  {
    id: 'corellia-breakout',
    name: 'Corellia · Foundry breakout',
    stages: ['strike', 'escort', 'capital'],
    capital: 'acclamator',
    color: '#697b91',
    rock: '#8b857c',
    seed: 9161,
    roster: ['bomber', 'fighter', 'ace'],
    description:
      'Silence the foundry batteries, protect a worker transport and breach an assault ship.',
    route: [
      [-135, -30, 85],
      [-75, -5, 0],
      [30, 20, -75],
      [150, 40, -150],
    ],
  },
  {
    id: 'sullust-gauntlet',
    name: 'Sullust · Furnace gauntlet',
    stages: ['raid', 'defend', 'capital'],
    capital: 'recusant',
    color: '#9b4a40',
    rock: '#635251',
    seed: 10163,
    roster: ['bomber', 'interceptor', 'ace'],
    description: 'Disable furnace relays, defend the extraction station and dismantle a destroyer.',
    route: [
      [-145, 30, 70],
      [-70, 15, -15],
      [30, -15, -90],
      [145, -35, -150],
    ],
  },
  {
    id: 'kuat-staging',
    name: 'Kuat · Staging-area raid',
    stages: ['dogfight', 'strike', 'capital'],
    capital: 'acclamator',
    color: '#576c85',
    rock: '#8e9389',
    seed: 11161,
    roster: ['ace', 'fighter', 'bomber'],
    description:
      'Cross the staging patrol, strike supply emplacements and disable a captured assault transport.',
    route: [
      [-130, -20, 80],
      [-65, 5, -5],
      [40, 30, -85],
      [150, 45, -150],
    ],
  },
  {
    id: 'balmorra-salvage',
    name: 'Balmorra · Salvage escort',
    stages: ['rescue', 'escort', 'capital'],
    capital: 'recusant',
    color: '#796c65',
    rock: '#8a7565',
    seed: 12161,
    roster: ['interceptor', 'bomber', 'fighter'],
    description:
      'Find salvage-crew escape pods, escort their tug and remove the pursuing destroyer.',
    route: [
      [-145, 20, 90],
      [-75, 0, 0],
      [30, -25, -80],
      [145, -40, -145],
    ],
  },
  {
    id: 'ryloth-night',
    name: 'Ryloth · Night corridor',
    stages: ['defend', 'raid', 'capital'],
    capital: 'arquitens',
    color: '#59456e',
    rock: '#83788a',
    seed: 13163,
    roster: ['ace', 'interceptor', 'bomber'],
    description: 'Hold a night-side relay, open the relief corridor and stop the patrol cruiser.',
    route: [
      [-140, -20, 85],
      [-70, -5, -5],
      [30, 15, -85],
      [140, 35, -150],
    ],
  },
  {
    id: 'coruscant-evacuation',
    name: 'Coruscant · Orbital evacuation',
    stages: ['rescue', 'defend', 'capital'],
    capital: 'dreadnaught',
    color: '#776c8c',
    rock: '#a29b8c',
    seed: 14159,
    roster: ['bomber', 'ace', 'fighter'],
    description:
      'Recover stranded crews, defend the evacuation beacon and break the heavy cruiser blockade.',
    route: [
      [-145, 25, 85],
      [-70, 10, 0],
      [35, -15, -80],
      [145, -35, -145],
    ],
  },
];
export const addedCapitalNames = {
  acclamator: 'Acclamator assault ship',
  arquitens: 'Arquitens light cruiser',
  recusant: 'Recusant light destroyer',
  dreadnaught: 'Dreadnaught heavy cruiser',
};
export const addedCapitalBlueprints = {
  acclamator: {
    targets: [
      [-31, 10, -160, 'Port shield', 105, 0],
      [31, 10, -160, 'Starboard shield', 105, 0],
      [-11, -2, -121, 'Port drive', 150, 1],
      [11, -2, -121, 'Starboard drive', 150, 1],
      [0, 24, -156, 'Bridge', 280, 2],
    ],
    turrets: [
      [-25, 12, -160],
      [25, 12, -160],
      [-17, 12, -200],
      [17, 12, -200],
      [0, 25, -156],
    ],
    carrier: true,
  },
  arquitens: {
    targets: [
      [-20, 8, -180, 'Port shield', 95, 0],
      [20, 8, -180, 'Starboard shield', 95, 0],
      [-8, 0, -131, 'Port drive', 125, 1],
      [8, 0, -131, 'Starboard drive', 125, 1],
      [0, 17, -159, 'Control bridge', 250, 2],
    ],
    turrets: [
      [-15, 11, -190],
      [15, 11, -190],
      [-12, 11, -158],
      [12, 11, -158],
    ],
  },
  recusant: {
    targets: [
      [-18, 12, -177, 'Port shield', 100, 0],
      [18, 12, -177, 'Starboard shield', 100, 0],
      [-12, 1, -117, 'Port drive', 145, 1],
      [12, 1, -117, 'Starboard drive', 145, 1],
      [0, 24, -196, 'Sensor command tower', 290, 2],
    ],
    turrets: [
      [-14, 14, -180],
      [14, 14, -180],
      [-10, 10, -220],
      [10, 10, -220],
      [0, 28, -196],
    ],
    heavy: true,
  },
  dreadnaught: {
    targets: [
      [-22, 13, -175, 'Port shield', 120, 0],
      [22, 13, -175, 'Starboard shield', 120, 0],
      [-9, 0, -120, 'Port drive', 170, 1],
      [9, 0, -120, 'Starboard drive', 170, 1],
      [0, 22, -188, 'Armoured bridge', 320, 2],
    ],
    turrets: [
      [-18, 14, -150],
      [18, 14, -150],
      [-18, 14, -205],
      [18, 14, -205],
      [0, 27, -188],
    ],
    heavy: true,
  },
};
// Boxes use half extents, matching the physical flight collision owner.
export const addedCapitalSolids = {
  acclamator: [
    { x: 0, y: 0, z: -145, w: 27, h: 6, d: 15 },
    { x: 0, y: 0, z: -177, w: 19, h: 6, d: 17 },
    { x: 0, y: 0, z: -209, w: 10, h: 5, d: 16 },
    { x: 0, y: 0, z: -234, w: 4, h: 4, d: 10 },
    { x: 0, y: 16, z: -156, w: 6, h: 5, d: 8 },
  ],
  arquitens: [
    { x: 0, y: 0, z: -180, w: 11, h: 6, d: 40 },
    { x: -16, y: 0, z: -156, w: 5, h: 4, d: 15 },
    { x: 16, y: 0, z: -156, w: 5, h: 4, d: 15 },
    { x: 0, y: 12, z: -159, w: 7, h: 4, d: 8 },
  ],
  recusant: [
    { x: 0, y: 0, z: -180, w: 7, h: 6, d: 55 },
    { x: -11, y: 0, z: -133, w: 5, h: 4, d: 10 },
    { x: 11, y: 0, z: -133, w: 5, h: 4, d: 10 },
    { x: 0, y: 17, z: -196, w: 6, h: 6, d: 8 },
  ],
  dreadnaught: [
    { x: 0, y: 0, z: -180, w: 17, h: 10, d: 49 },
    { x: 0, y: 15, z: -188, w: 7, h: 5, d: 11 },
    { x: -9, y: 0, z: -129, w: 3.8, h: 3.8, d: 4.5 },
    { x: 9, y: 0, z: -129, w: 3.8, h: 3.8, d: 4.5 },
  ],
};

Object.assign(addedSpaceCraft, secondCraft);
addedSpaceOperations.push(...secondOperations);
Object.assign(addedCapitalNames, secondCapitalNames);
Object.assign(addedCapitalBlueprints, secondBlueprints);
Object.assign(addedCapitalSolids, secondSolids);

// Original procedural surfaces; a new sortie must not silently paint every world like Rishi.
export function addedPlanetSurface(id, terrain, land, coast) {
  if (id === 'scarif-courier')
    return land
      ? [72 + terrain * 12, 116 + terrain * 8, 73]
      : coast
        ? [203, 192, 143]
        : [28, 104, 143];
  if (id === 'moncala-relief')
    return terrain > 1.08
      ? [62 + terrain * 8, 116, 117]
      : terrain > 0.9
        ? [79, 139, 143]
        : [22, 75, 118];
  if (id === 'corellia-breakout')
    return land
      ? [80 + terrain * 10, 104 + terrain * 8, 84]
      : coast
        ? [89, 118, 126]
        : [32, 73, 100];
  if (id === 'sullust-gauntlet')
    return terrain > 1.05
      ? [186, 64 + terrain * 8, 20]
      : [58 + terrain * 8, 46 + terrain * 5, 45 + terrain * 4];
  if (id === 'kuat-staging')
    return land
      ? [96 + terrain * 12, 119 + terrain * 6, 87]
      : coast
        ? [115, 139, 131]
        : [37, 84, 115];
  if (id === 'balmorra-salvage')
    return land
      ? [137 + terrain * 9, 114 + terrain * 8, 86]
      : coast
        ? [106, 109, 97]
        : [58, 77, 87];
  if (id === 'ryloth-night') return [91 + terrain * 14, 79 + terrain * 10, 76 + terrain * 8];
  if (id === 'ossus-relief') return land ? [107 + terrain * 12, 121, 94] : [32, 78, 113];
  if (id === 'kaas-interdiction') return [51 + terrain * 9, 65 + terrain * 9, 62];
  if (id === 'felucia-convoy') return land ? [104, 125 + terrain * 10, 78] : [54, 95, 111];
  if (id === 'ambria-survey') return [144 + terrain * 12, 123 + terrain * 10, 88];
  if (id === 'kamino-archive') return [29, 73 + terrain * 5, 116];
  if (id === 'naboo-relief')
    return land ? [76, 126 + terrain * 10, 79] : coast ? [151, 160, 115] : [30, 87, 125];
  if (id === 'bracca-salvage') return [101 + terrain * 12, 105 + terrain * 8, 87];
  return null;
}

const planetPhases = Object.fromEntries(
  addedSpaceOperations.map((o) => [o.id, ((o.seed * 37) % 997) / 97])
);
export const addedPlanetPhase = (id) => planetPhases[id] || 0;
