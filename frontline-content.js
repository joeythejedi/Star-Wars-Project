// Optional war-room simulations. Existing campaign maps and saved progress retain their identities.
export const frontlineOperations = [
  {
    id: 'geonosis-push',
    world: 'geonosis-canyon-front',
    name: 'Geonosis · Canyon supply front',
    biome: 'desert',
    sky: '#ac8065',
    ground: '#9a684a',
    color: '#d6a06c',
    description:
      'Secure a canyon landing post, escort an armoured supply carrier through the foundry approach, then break the enemy command position.',
    post: [-16, 17],
    path: [
      [-16, 10],
      [-16, 0],
      [14, -9],
      [14, -19],
      [0, -25],
    ],
    command: [0, -40],
    walls: [
      [-33, -9, 5, 28, 5],
      [33, -17, 5, 30, 6],
    ],
    covers: [
      [-29, 23, 6, 2, 1.5],
      [10, 21, 5, 2, 1.5],
      [-29, -28, 6, 2, 1.5],
      [27, -32, 5, 2, 1.5],
      [-14, -39, 5, 2, 1.5],
      [14, -39, 5, 2, 1.5],
    ],
  },
  {
    id: 'ryloth-relief',
    world: 'ryloth-canal-front',
    name: 'Ryloth · Canal relief front',
    biome: 'mesa',
    sky: '#bc9a7b',
    ground: '#a88b68',
    color: '#e3ba80',
    description:
      'Reclaim the canal gate, escort relief supplies past the warehouses, then drive the commander from the northern pumping station.',
    post: [17, 16],
    path: [
      [17, 9],
      [17, -1],
      [-13, -10],
      [-13, -19],
      [0, -26],
    ],
    command: [0, -40],
    walls: [
      [-34, 3, 7, 23, 4],
      [34, -18, 7, 24, 5],
    ],
    covers: [
      [28, 25, 5, 2, 1.4],
      [-10, 20, 5, 2, 1.4],
      [-28, -28, 5, 2, 1.4],
      [27, -31, 5, 2, 1.4],
      [-14, -40, 5, 2, 1.4],
      [14, -40, 5, 2, 1.4],
    ],
  },
  {
    id: 'muunilinst-advance',
    world: 'muunilinst-western-front',
    name: 'Muunilinst · Western avenue front',
    biome: 'city',
    sky: '#839c9c',
    ground: '#879385',
    color: '#a9d2bb',
    description:
      'Capture the western avenue, bring a supply carrier through the ruined plaza, then defeat the commander holding the bank approach.',
    post: [-15, 17],
    path: [
      [-15, 10],
      [-15, -1],
      [13, -9],
      [13, -19],
      [0, -26],
    ],
    command: [0, -40],
    walls: [
      [-34, -9, 7, 30, 7],
      [34, -16, 7, 26, 7],
    ],
    covers: [
      [-28, 25, 5, 2, 1.5],
      [10, 22, 5, 2, 1.5],
      [-27, -28, 5, 2, 1.5],
      [28, -32, 5, 2, 1.5],
      [-14, -40, 5, 2, 1.5],
      [14, -40, 5, 2, 1.5],
    ],
  },
  {
    id: 'theed-liberation',
    world: 'theed-liberation-front',
    landmark: 'naboo-theed-palace',
    name: 'Naboo · Theed liberation front',
    biome: 'city',
    sky: '#a5c5ca',
    ground: '#b8ad95',
    color: '#b5d7ca',
    description:
      'Reclaim the royal arcade, escort a relief carrier between the fountains, then break the palace communications cordon.',
    post: [-20, 18],
    path: [
      [-20, 10],
      [-20, -5],
      [0, -16],
      [20, -24],
      [0, -31],
    ],
    command: [0, -41],
    walls: [
      [-35, -16, 3, 48, 8],
      [35, -16, 3, 48, 8],
    ],
    covers: [
      [-12, 24, 5, 2, 1.2],
      [17, 17, 5, 2, 1.2],
      [-27, -25, 4, 2, 1.2],
      [27, -39, 4, 2, 1.2],
    ],
  },
  {
    id: 'ilum-sanctuary-relief',
    world: 'ilum-sanctuary-front',
    landmark: 'ilum-jedi-sanctuary',
    name: 'Ilum · Sanctuary relief front',
    biome: 'ice',
    sky: '#667e99',
    ground: '#b0c5d2',
    color: '#a2dff4',
    description:
      'Secure the pilgrim gate, bring heating supplies through the crystal gallery, then silence the intruder command beacon.',
    post: [18, 18],
    path: [
      [18, 10],
      [18, -3],
      [-18, -14],
      [-18, -25],
      [0, -32],
    ],
    command: [0, -42],
    walls: [
      [-33, -17, 4, 47, 9],
      [33, -17, 4, 47, 9],
    ],
    covers: [
      [-15, 21, 4, 2, 1.2],
      [26, 24, 4, 2, 1.2],
      [25, -23, 4, 2, 1.2],
      [-25, -39, 4, 2, 1.2],
    ],
  },
  {
    id: 'gunga-bubble-line',
    world: 'gunga-bubble-front',
    landmark: 'naboo-otoh-gunga',
    name: 'Naboo · Gungan bubble defence',
    biome: 'marsh',
    sky: '#163e54',
    ground: '#627b79',
    color: '#91ded5',
    description:
      'Take the outer bubble lock, escort a shield-cell carrier along the transit causeway, then secure the council transmission point.',
    post: [-18, 16],
    path: [
      [-18, 8],
      [-18, -4],
      [17, -14],
      [17, -25],
      [0, -32],
    ],
    command: [0, -42],
    walls: [
      [-35, -12, 3, 31, 3],
      [35, -21, 3, 30, 3],
    ],
    covers: [
      [-27, 22, 4, 2, 1.2],
      [13, 22, 4, 2, 1.2],
      [-27, -27, 4, 2, 1.2],
      [26, -39, 4, 2, 1.2],
    ],
  },
];
export const frontlineById = (id) => frontlineOperations.find((o) => o.id === id);
export const frontlineByWorld = (id) => frontlineOperations.find((o) => o.world === id);
export const frontlineWorlds = frontlineOperations.map((o) => ({
  id: o.world,
  name: o.name,
  biome: o.biome,
  sky: o.sky,
  ground: o.ground,
  title: 'Frontline Assault simulation',
  rex: 'Frontline Assault simulation',
  mode: 'recovery',
  foes: ['droid', 'heavy', 'commando'],
}));
export const frontlineRules = {
  easy: { guards: 5, flank: 2, cap: 12, interval: 18 },
  medium: { guards: 6, flank: 2, cap: 14, interval: 16 },
  hard: { guards: 8, flank: 3, cap: 16, interval: 14 },
  nightmare: { guards: 10, flank: 3, cap: 18, interval: 12 },
};
export function frontlineLayout(id) {
  const o = frontlineByWorld(id);
  if (!o) return null;
  return {
    name: o.name,
    variant: 0,
    mirrored: false,
    heading: 0,
    spawn: [0, 34],
    exit: [29, 34],
    uplink: [0, 34],
    nodes: [o.post, o.path.at(-1), o.command].map((p) => [...p]),
    sites: ['Forward landing post', 'Supply-carrier destination', 'Enemy command post'],
    walls: o.walls.map(([x, z, w, d, h]) => ({ x, z, w, d, h })),
    decks: [],
    covers: o.covers.map((p) => [...p]),
    encounters: [[...o.post], [...o.command], ...o.path].flatMap(([x, z]) => [
      [x - 5, z],
      [x + 5, z],
      [x, z - 6],
    ]),
  };
}
