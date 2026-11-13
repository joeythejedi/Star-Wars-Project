// Distinct locations on familiar planets. Existing planet IDs and mission layouts stay intact.
const location = (id, name, biome, sky, ground, nodes, walls, covers, sites) => ({
  id,
  name,
  biome,
  sky,
  ground,
  title: name,
  rex: name,
  mode: 'recovery',
  foes: ['droid', 'heavy', 'commando'],
  story: 'An original wartime field assignment at a familiar Star Wars location.',
  layout: { name, spawn: [0, 34], exit: [29, 33], uplink: [0, 26], nodes, walls, covers, sites },
});
export const landmarkWorlds = [
  location(
    'ilum-jedi-sanctuary',
    'Ilum · Jedi crystal temple',
    'ice',
    '#657e99',
    '#b2c7d2',
    [
      [-23, -3],
      [22, -16],
      [0, -39],
    ],
    [
      [-33, -17, 4, 47, 9],
      [33, -17, 4, 47, 9],
    ],
    [
      [-16, 14, 4, 2, 1.2],
      [15, -8, 3, 3, 1.2],
      [-13, -28, 4, 2, 1.4],
    ],
    ['Pilgrim gate', 'Crystal gallery', 'Sanctuary seal']
  ),
  location(
    'tatooine-lars-homestead',
    'Tatooine · Lars homestead',
    'desert',
    '#d5af80',
    '#bfa06e',
    [
      [-24, 7],
      [24, -12],
      [0, -35],
    ],
    [
      [-35, -12, 6, 15, 2.5],
      [34, 4, 7, 12, 2.5],
    ],
    [
      [-13, 18, 3, 2, 1.2],
      [14, 5, 3, 2, 1.2],
      [12, -25, 5, 2, 1.4],
    ],
    ['Moisture vaporators', 'Farm service shed', 'Homestead communications']
  ),
  location(
    'coruscant-chancellor-office',
    'Coruscant · Chancellor’s office',
    'interior',
    '#826e8a',
    '#6b474b',
    [
      [-23, -7],
      [23, -7],
      [0, -35],
    ],
    [
      [-36, -12, 3, 52, 13],
      [36, -12, 3, 52, 13],
    ],
    [
      [-14, 7, 6, 2, 1.2],
      [14, 7, 6, 2, 1.2],
      [-13, -23, 4, 2, 1.2],
    ],
    ['West security alcove', 'East archive alcove', 'Executive desk']
  ),
  location(
    'naboo-otoh-gunga',
    'Naboo · Otoh Gunga',
    'marsh',
    '#143e54',
    '#627c79',
    [
      [-24, -2],
      [23, -15],
      [0, -39],
    ],
    [
      [-35, -12, 3, 31, 3],
      [35, -21, 3, 30, 3],
    ],
    [
      [-13, 13, 4, 2, 1.2],
      [13, -2, 4, 2, 1.2],
      [-12, -27, 4, 2, 1.2],
    ],
    ['West bubble lock', 'Transit bubble', 'Council bubble']
  ),
  location(
    'naboo-theed-palace',
    'Naboo · Theed palace',
    'city',
    '#aec8c6',
    '#b4aa91',
    [
      [-23, -8],
      [23, -8],
      [0, -38],
    ],
    [
      [-35, -17, 3, 46, 8],
      [35, -17, 3, 46, 8],
    ],
    [
      [-15, 14, 5, 2, 1.2],
      [15, 14, 5, 2, 1.2],
      [-14, -27, 4, 2, 1.3],
    ],
    ['West royal arcade', 'East fountain court', 'Palace signal balcony']
  ),
  location(
    'naboo-palace-hangar',
    'Naboo · Theed palace hangar',
    'city',
    '#9cb9c6',
    '#9b9d92',
    [
      [-25, -2],
      [24, -16],
      [0, -39],
    ],
    [
      [-36, -18, 3, 56, 11],
      [36, -18, 3, 56, 11],
    ],
    [
      [-14, 12, 6, 2, 1.2],
      [14, -4, 5, 2, 1.2],
      [-13, -28, 5, 2, 1.4],
    ],
    ['Royal fighter service bay', 'Launch control', 'Shield generator feed']
  ),
];
export const landmarkById = (id) => landmarkWorlds.find((w) => w.id === id);
export const landmarkLayouts = Object.fromEntries(landmarkWorlds.map((w) => [w.id, w.layout]));
