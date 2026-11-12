// Optional surveys of dangerous giants. Existing story chapters and Kaiju encounters remain available.
export const hunts = [
  {
    id: 'vanqor-gundark',
    name: 'Four hands in the ravine',
    beast: 'gundark',
    world: 'vanqor-ravine-trail',
    planet: 'Vanqor · Ravine trail',
    biome: 'forest',
    sky: '#7a8580',
    ground: '#68684e',
    color: '#a8c78c',
    introduction:
      'A gundark is driving survey crews from the ravine. Follow its oversized prints, examine three fresh signs, then rendezvous with your partner at its lair.',
    clues: ['Four-hand prints', 'Snapped canopy branch', 'Fresh ravine gouges'],
    findings: [
      'Four deep handprints. A heavy climber crossed the trail.',
      'The break is high above the path. The animal is moving toward the ravine.',
      'Fresh claw marks confirm the ravine lair.',
    ],
    trail: { legs: 4, scale: 1.7, color: '#b9b296' },
    layout: {
      spawn: [0, 34],
      exit: [29, 34],
      nodes: [
        [-27, 4],
        [26, -16],
        [-9, -43],
      ],
      walls: [
        [-12, -2, 4, 27, 5],
        [12, -21, 4, 26, 6],
        [-8, -28, 12, 3, 3],
      ],
    },
  },
  {
    id: 'hoth-wampa',
    name: 'Tracks beyond the sled route',
    beast: 'wampa',
    world: 'hoth-sled-trail',
    planet: 'Hoth · Abandoned sled route',
    biome: 'ice',
    sky: '#a9c1ce',
    ground: '#d1dfe0',
    color: '#a1dbe8',
    introduction:
      'A wampa is stalking an abandoned supply route. Read its tracks and the damage left in the ice before entering its cave with your partner.',
    clues: ['Deep two-foot tracks', 'Fur on the ice shelf', 'Clawed cave approach'],
    findings: [
      'Two deep prints. This is a heavy upright animal, not a snow crawler.',
      'Pale fur is caught in the broken sled. The tracks continue beyond the shelf.',
      'Claw cuts in the ice mark the cave approach.',
    ],
    trail: { legs: 2, scale: 2, color: '#6a899b' },
    layout: {
      spawn: [-24, 34],
      exit: [27, 32],
      nodes: [
        [23, 11],
        [-26, -12],
        [20, -42],
      ],
      walls: [
        [2, 9, 22, 4, 5],
        [-8, -18, 4, 24, 5],
        [13, -31, 19, 3, 4],
      ],
    },
  },
  {
    id: 'tatooine-krayt',
    name: 'The moving dune',
    beast: 'krayt',
    world: 'tatooine-basin-trail',
    planet: 'Tatooine · Dry basin trail',
    biome: 'desert',
    sky: '#cdb38b',
    ground: '#bd9866',
    color: '#e1bb78',
    introduction:
      'Surveyors report a dragon beneath the dry basin. Trace its heavy tracks and tail furrows, then join your partner at the burrow. Small wildlife is not a target.',
    clues: ['Wide basin furrows', 'Shed dragon scale', 'Burrow-edge claw cuts'],
    findings: [
      'The long furrow runs between four deep prints. Something enormous dragged its tail here.',
      'A thick shed scale confirms a krayt dragon. Follow the freshest marks north.',
      'Fresh claw cuts lead toward the dragon’s burrow.',
    ],
    trail: { legs: 4, scale: 2.3, color: '#886d49', drag: true },
    layout: {
      spawn: [23, 34],
      exit: [-28, 34],
      nodes: [
        [-24, 8],
        [26, -16],
        [-15, -43],
      ],
      walls: [
        [8, 6, 4, 23, 4],
        [-10, -18, 4, 25, 5],
        [12, -32, 18, 3, 4],
      ],
    },
  },
];
export const huntById = (id) => hunts.find((h) => h.id === id) || null;
export const huntWorlds = hunts.map((h) => ({
  id: h.world,
  name: h.planet,
  biome: h.biome,
  sky: h.sky,
  ground: h.ground,
  mode: 'recovery',
  title: h.name,
  story: h.introduction,
  foes: ['droid'],
  rex: h.name,
}));
export const huntLayouts = Object.fromEntries(
  hunts.map((h) => [
    h.world,
    {
      ...h.layout,
      name: h.planet,
      sites: h.clues,
      uplink: [h.layout.spawn[0], h.layout.spawn[1] - 7],
    },
  ])
);
export const huntCombatDifficulty = {
  training: 'easy',
  standard: 'medium',
  veteran: 'hard',
  nightmare: 'nightmare',
};
export function huntMission(h) {
  return {
    mode: 'recovery',
    title: h.name,
    label: 'Examine the three fresh signs',
    verb: 'Track the quarry',
    briefing: h.introduction,
    count: 0,
    foes: [],
    seconds: 0,
    deadline: 0,
    waves: 0,
    hunt: true,
  };
}
