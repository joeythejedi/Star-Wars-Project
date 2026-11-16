import { reinforcementArenaProfiles, reinforcementArenaLayout } from './reinforcement-theatres.js';
// Metres, at deck height zero. The gaps are real unsupported space, not decorative floors.
export const hazardArenaProfiles = {
  'arena-ilum-caves': {
    name: 'Ilum · Kyber chasm caves',
    rx: 46,
    rz: 46,
    shape: 'rectangle',
    theme: 'ice-chasm',
    story: 'Circle the kyber chasm along either ice shelf. The central opening is a fatal drop.',
    height: 24,
    sky: '#152e48',
    ground: '#9dbfcf',
    biome: 'ice',
  },
  'arena-mustafar-river': {
    name: 'Mustafar · Lava river crossings',
    rx: 46,
    rz: 46,
    shape: 'rectangle',
    theme: 'lava-river',
    story:
      'Cross the lava river using industrial bridges and the transfer island. Open edges lead to lethal molten rock.',
    height: 20,
    sky: '#4c1715',
    ground: '#393335',
    biome: 'volcanic',
  },
  'arena-jabba-flotilla': {
    name: 'Tatooine · Jabba’s sail barge',
    rx: 46,
    rz: 46,
    shape: 'rectangle',
    theme: 'sail-barge',
    story:
      'Jump between the sail barge and its skiffs, or use the narrow end gangways. Falling into the desert is fatal.',
    height: 16,
    sky: '#c39e78',
    ground: '#ad7b4c',
    biome: 'desert',
  },
  ...reinforcementArenaProfiles,
};
export const hazardArenaWorlds = Object.entries(hazardArenaProfiles).map(([id, p]) => ({
  ...p,
  id,
  title: p.name,
  rex: p.name,
  mode: 'elimination',
  foes: ['security', 'commando', 'heavy'],
}));
export function createHazardArenaLayout(id) {
  const extra = reinforcementArenaLayout(id);
  if (extra) return extra;
  if (!hazardArenaProfiles[id]) return null;
  const ice = id === 'arena-ilum-caves',
    lava = id === 'arena-mustafar-river';
  const decks = (
    lava
      ? [
          [-30, -5, 30, 90],
          [30, -5, 30, 90],
          [0, -30, 30, 7],
          [0, 22, 30, 7],
          [0, -4, 20, 16],
          [-12.5, -4, 5, 3.5],
          [12.5, -4, 5, 3.5],
        ]
      : ice
        ? [
            [-28, -5, 36, 92],
            [28, -5, 36, 92],
            [0, 23, 20, 36],
            [0, -33, 20, 36],
          ]
        : [
            [0, -5, 44, 72],
            [-32, -14, 14, 24],
            [32, 19, 14, 24],
            [-23.5, -22, 3, 4],
            [23.5, 28, 3, 4],
          ]
  ).map(([x, z, w, d]) => ({ x, z, w, d, soundSurface: ice ? 'stone' : 'metal' }));
  const encounters = lava
    ? [
        [-30, -38],
        [-30, -15],
        [-30, 12],
        [-30, 31],
        [30, -38],
        [30, -15],
        [30, 12],
        [30, 31],
        [-4, -30],
        [4, 22],
      ]
    : ice
      ? [
          [-32, -37],
          [-32, -5],
          [-32, 27],
          [32, -37],
          [32, -5],
          [32, 27],
          [-6, -37],
          [6, -37],
          [-6, 27],
          [6, 27],
        ]
      : [
          [-13, -30],
          [13, -30],
          [-13, 20],
          [13, 20],
          [-12, -12],
          [12, -12],
          [-12, 5],
          [12, 5],
          [-33, -17],
          [33, 20],
        ];
  return {
    name: hazardArenaProfiles[id].name,
    variant: 0,
    mirrored: false,
    heading: lava ? -Math.PI / 4 : 0,
    spawn: lava ? [-30, 28] : [0, ice ? 28 : 20],
    duelSpawns: lava
      ? [
          [-30, 28],
          [30, -24],
        ]
      : ice
        ? [
            [0, 28],
            [0, -34],
          ]
        : [
            [0, 20],
            [8, -20],
          ],
    exit: lava ? [30, 28] : [12, 20],
    uplink: lava ? [-30, 30] : [0, 26],
    nodes: lava
      ? [
          [-30, -14],
          [30, -14],
          [0, -30],
        ]
      : ice
        ? [
            [-30, -14],
            [30, -14],
            [0, -30],
          ]
        : [
            [-33, -14],
            [33, 19],
            [0, -30],
          ],
    sites: lava
      ? ['West refinery bank', 'East loading bank', 'Northern pipe bridge']
      : ice
        ? ['West ice gallery', 'East kyber shelf', 'Northern crystal hall']
        : ['Port skiff', 'Starboard skiff', 'Forward sail deck'],
    decks,
    encounters,
    walls: lava
      ? [-42, 42].flatMap((x) => [-38, -5, 28].map((z) => ({ x, z, w: 3, d: 3, h: 15 })))
      : ice
        ? []
        : [-17, 7].map((z) => ({ x: 0, z, w: 0.6, d: 0.6, h: 24 })),
    covers: lava
      ? [
          [-30, -12, 5, 4, 2.3],
          [30, 10, 5, 4, 2.3],
          [-30, 23, 4, 3, 1.4],
          [30, -32, 4, 3, 1.4],
        ]
      : ice
        ? [
            [-28, -12, 5, 4, 2.3],
            [28, 10, 5, 4, 2.3],
            [-24, 25, 4, 3, 1.4],
            [24, -32, 4, 3, 1.4],
          ]
        : [
            [-14, -14, 4, 3, 1.6],
            [14, 5, 4, 3, 1.6],
            [0, -29, 7, 3, 2],
          ],
  };
}
export function hazardFloorAt(layout, x, z, margin = 0) {
  const inside = (a, b) =>
    layout.decks.some((d) => Math.abs(a - d.x) <= d.w / 2 && Math.abs(b - d.z) <= d.d / 2);
  return inside(x, z) &&
    (!margin ||
      [
        [margin, 0],
        [-margin, 0],
        [0, margin],
        [0, -margin],
      ].every(([a, b]) => inside(x + a, z + b)))
    ? 0
    : null;
}
