import {
  addedSpaceCraft,
  addedSpaceOperations,
  addedCapitalNames,
  addedCapitalBlueprints,
  addedCapitalSolids,
} from './space-content-expansion.js';
// Stable IDs: Rishi and the original two craft retain their saved identities and balance.
export const spaceCraft = {
  interceptor: {
    name: 'Fleet interceptor',
    hull: 170,
    shields: 100,
    speed: 31,
    turn: 1.15,
    damage: 24,
    fire: 0.19,
    muzzle: 2.6,
    torpedoes: 4,
    ability: 'countermeasures',
    description: 'Nimble all-round fighter. E diverts incoming missiles.',
  },
  strike: {
    name: 'Fleet strike fighter',
    hull: 230,
    shields: 120,
    speed: 26,
    turn: 0.9,
    damage: 32,
    fire: 0.24,
    muzzle: 3.7,
    torpedoes: 4,
    ability: 'countermeasures',
    description: 'Tougher frame and heavier cannons. E diverts missiles.',
  },
  delta7: {
    name: 'Delta-7 Aethersprite',
    hull: 150,
    shields: 95,
    speed: 36,
    turn: 1.4,
    damage: 21,
    fire: 0.15,
    muzzle: 2.2,
    torpedoes: 3,
    ability: 'overdrive',
    description: 'Agile Jedi starfighter. E briefly overdrives its cannons.',
  },
  eta2: {
    name: 'Eta-2 Actis',
    hull: 145,
    shields: 105,
    speed: 34,
    turn: 1.35,
    damage: 22,
    fire: 0.18,
    muzzle: 2.3,
    torpedoes: 3,
    ability: 'ion',
    description: 'Compact precision fighter. E disrupts nearby fighters with an ion pulse.',
  },
  ywing: {
    name: 'BTL-B Y-wing',
    hull: 300,
    shields: 145,
    speed: 23,
    turn: 0.78,
    damage: 34,
    fire: 0.28,
    muzzle: 1.1,
    torpedoes: 7,
    ability: 'barrage',
    description: 'Armoured bomber. E fires a proton barrage at a locked target.',
  },
  vulture: {
    name: 'Vulture droid',
    hull: 125,
    shields: 75,
    speed: 40,
    turn: 1.5,
    damage: 18,
    fire: 0.16,
    muzzle: 2.5,
    torpedoes: 3,
    ability: 'buzz',
    description: 'Fast droid interceptor. E sends buzz droids to a nearby selected fighter.',
  },
  hyena: {
    name: 'Hyena bomber',
    hull: 270,
    shields: 110,
    speed: 24,
    turn: 0.8,
    damage: 30,
    fire: 0.27,
    muzzle: 2.4,
    torpedoes: 6,
    ability: 'mines',
    description: 'Heavy droid bomber. E drops three proximity charges behind it.',
  },
  belbullab: {
    name: 'Belbullab-22',
    hull: 210,
    shields: 130,
    speed: 32,
    turn: 1.12,
    damage: 28,
    fire: 0.21,
    muzzle: 2.8,
    torpedoes: 4,
    ability: 'repair',
    description: 'Durable command fighter. E repairs hull over time; hits interrupt repair.',
  },
};
Object.assign(spaceCraft, addedSpaceCraft);
export const spaceAbilities = {
  countermeasures: { name: 'Countermeasures', cooldown: 9 },
  overdrive: { name: 'Cannon overdrive', cooldown: 16, duration: 5 },
  ion: { name: 'Ion pulse', cooldown: 14 },
  barrage: { name: 'Proton barrage', cooldown: 18 },
  buzz: { name: 'Buzz droids', cooldown: 15 },
  mines: { name: 'Proximity charges', cooldown: 14 },
  repair: { name: 'Field repair', cooldown: 20, duration: 5 },
};
export const spaceOperations = [
  {
    id: 'rishi',
    name: 'Rishi · Debris corridor',
    stages: ['dogfight', 'escort', 'capital'],
    capital: 'munificent',
    color: '#466c89',
    rock: '#81766a',
    seed: 6351,
    roster: ['fighter', 'fighter', 'ace'],
    description: 'Clear fighters, escort an evacuation shuttle, then disable the blockade frigate.',
    route: [
      [-120, -12, 65],
      [-60, 0, -10],
      [20, 15, -90],
      [120, 30, -150],
    ],
  },
  {
    id: 'geonosis',
    name: 'Geonosis · Foundry blockade',
    stages: ['strike', 'raid', 'capital'],
    capital: 'lucrehulk',
    color: '#aa6740',
    rock: '#9a7462',
    seed: 18371,
    roster: ['fighter', 'bomber', 'interceptor'],
    description:
      'Destroy relay platforms, intercept escaping munitions transports, then breach a ring carrier.',
    route: [
      [-110, 10, 65],
      [-40, 20, -25],
      [55, 0, -90],
      [125, 15, -140],
    ],
  },
  {
    id: 'kamino',
    name: 'Kamino · Storm evacuation',
    stages: ['rescue', 'escort', 'capital'],
    capital: 'venator',
    color: '#66879c',
    rock: '#667c8d',
    seed: 91637,
    roster: ['interceptor', 'fighter', 'bomber'],
    description:
      'Recover stranded escape pods, defend the medical shuttle, then disable a captured assault carrier.',
    route: [
      [-90, 35, 70],
      [-20, 50, -15],
      [70, 25, -90],
      [120, 45, -145],
    ],
  },
  {
    id: 'ryloth',
    name: 'Ryloth · Relief corridor',
    stages: ['defend', 'escort', 'capital'],
    capital: 'munificent',
    color: '#9e866c',
    rock: '#9c8d78',
    seed: 41771,
    roster: ['bomber', 'fighter', 'ace'],
    description: 'Hold the relief station, escort its supply ship, then break the blockade.',
    route: [
      [-120, -20, 65],
      [-55, -35, -5],
      [15, -5, -95],
      [110, 15, -155],
    ],
  },
  {
    id: 'coruscant',
    name: 'Coruscant · Spearhead',
    stages: ['dogfight', 'raid', 'capital'],
    capital: 'providence',
    color: '#8c8278',
    rock: '#777e89',
    seed: 77237,
    roster: ['ace', 'interceptor', 'bomber', 'fighter'],
    description:
      'Fight an elite screen, stop courier ships escaping, then silence a dreadnought’s heavy ion guns.',
    route: [
      [-100, 0, 65],
      [-30, 30, -10],
      [60, 10, -95],
      [120, 30, -155],
    ],
  },
];
spaceOperations.push(...addedSpaceOperations);
export const spaceOperation = (id) => spaceOperations.find((o) => o.id === id);
export const spaceEnemyRoles = {
  fighter: { hp: 68, speed: 27, turn: 1.1, damage: 12, interval: 1, craft: 'interceptor' },
  ace: {
    hp: 68,
    speed: 35,
    turn: 1.55,
    damage: 18,
    interval: 1,
    craft: 'belbullab',
    missile: true,
  },
  interceptor: { hp: 46, speed: 40, turn: 1.7, damage: 10, interval: 0.8, craft: 'vulture' },
  bomber: {
    hp: 112,
    speed: 21,
    turn: 0.78,
    damage: 24,
    interval: 1.45,
    craft: 'hyena',
    missile: true,
  },
};
export const capitalNames = {
  munificent: 'Munificent blockade frigate',
  venator: 'Captured Venator assault carrier',
  lucrehulk: 'Lucrehulk ring carrier',
  providence: 'Providence command dreadnought',
};
Object.assign(capitalNames, addedCapitalNames);
export function capitalBlueprint(kind = 'munificent') {
  if (addedCapitalBlueprints[kind]) return structuredClone(addedCapitalBlueprints[kind]);
  const original = {
    targets: [
      [-25, 10, -156, 'Port shield', 100, 0],
      [25, 10, -156, 'Starboard shield', 100, 0],
      [-8, -1, -120, 'Port engine bank', 140, 1],
      [8, -1, -120, 'Starboard engine bank', 140, 1],
      [0, 20, -178, 'Command bridge', 260, 2],
    ],
    turrets: [
      [-18, 10, -135],
      [18, 10, -135],
      [-18, 10, -210],
      [18, 10, -210],
      [0, 23, -178],
    ],
  };
  if (kind === 'lucrehulk')
    return {
      targets: [
        [-53, 10, -180, 'Port shield', 90, 0],
        [53, 10, -180, 'Starboard shield', 90, 0],
        [0, 10, -233, 'Forward shield', 90, 0],
        [0, 10, -127, 'Aft shield', 90, 0],
        [-34, 10, -150, 'Port hangar', 160, 1],
        [34, 10, -150, 'Starboard hangar', 160, 1],
        [0, 28, -180, 'Control tower', 300, 2],
      ],
      turrets: [
        [-48, 14, -180],
        [48, 14, -180],
        [0, 14, -225],
        [0, 14, -135],
        [-30, 15, -150],
        [30, 15, -150],
        [0, 32, -180],
      ],
      carrier: true,
    };
  if (kind === 'venator')
    return {
      targets: [
        [-36, 9, -170, 'Port shield', 110, 0],
        [36, 9, -170, 'Starboard shield', 110, 0],
        [-10, 0, -118, 'Port drive', 150, 1],
        [10, 0, -118, 'Starboard drive', 150, 1],
        [0, 23, -156, 'Command bridge', 280, 2],
      ],
      turrets: [
        [-30, 13, -155],
        [30, 13, -155],
        [-25, 13, -190],
        [25, 13, -190],
        [0, 28, -156],
      ],
      carrier: true,
    };
  if (kind === 'providence')
    return {
      targets: [
        [-23, 10, -180, 'Port shield', 120, 0],
        [23, 10, -180, 'Starboard shield', 120, 0],
        [-20, 4, -135, 'Port ion array', 160, 1],
        [20, 4, -135, 'Starboard ion array', 160, 1],
        [0, 25, -200, 'Command spire', 310, 2],
      ],
      turrets: [
        [-20, 15, -180],
        [20, 15, -180],
        [-20, 9, -135],
        [20, 9, -135],
        [0, 30, -200],
      ],
      heavy: true,
    };
  return original;
}
export function capitalSolids(kind, original) {
  if (addedCapitalSolids[kind]) return structuredClone(addedCapitalSolids[kind]);
  if (kind === 'lucrehulk')
    return [
      ...Array.from({ length: 18 }, (_, i) => {
        const a = (i * Math.PI) / 9;
        return { x: Math.cos(a) * 42, y: 0, z: -180 + Math.sin(a) * 42, radius: 9, kind: 'sphere' };
      }),
      { x: 0, y: 0, z: -180, w: 13, h: 13, d: 13 },
      { x: 0, y: 18, z: -180, w: 7, h: 9, d: 7 },
    ];
  if (kind === 'venator')
    return [
      { x: 0, y: 0, z: -145, w: 28, h: 6, d: 15 },
      { x: 0, y: 0, z: -177, w: 20, h: 6, d: 17 },
      { x: 0, y: 0, z: -209, w: 10, h: 5, d: 16 },
      { x: 0, y: 0, z: -237, w: 4, h: 4, d: 12 },
      { x: 0, y: 17, z: -156, w: 7, h: 5, d: 10 },
    ];
  if (kind === 'providence')
    return [
      { x: 0, y: 0, z: -180, w: 14, h: 10, d: 53 },
      { x: 0, y: 17, z: -200, w: 7, h: 6, d: 10 },
      ...[-1, 1].map((sign) => ({ x: sign * 19, y: 0, z: -142, w: 5, h: 3, d: 15 })),
    ];
  return original;
}
