import { arenaProfiles } from '../../modes/arena/arena-content.js';
import { expansionLayout } from '../catalog/expansion-locations.js';
import { createHazardArenaLayout } from '../../modes/arena/hazard-arena-content.js';
import { landmarkLayouts } from '../catalog/landmark-content.js';
import { frontlineLayout } from '../../modes/frontline/frontline-content.js';
import { huntLayouts } from '../../modes/trails/hunt-content.js';
import { createSurvivalArenaLayout } from '../../modes/arena/survival-arena-layouts.js';
import { archiveRoute } from '../../story/archive-routes.js';
import { cloneWarsLayouts } from '../../characters/definitions/clone-wars-roster.js';
import { fortressLayout } from '../../characters/definitions/vader-content.js';
import { huntersWitchesLayouts } from '../../characters/definitions/hunters-witches-content.js';
import { templeLayout } from '../../characters/definitions/temple-content.js';
import { foundryLayout } from '../../story/foundry-content.js';
import { frontierLayouts } from '../../characters/definitions/frontier-content.js';

// Playable layouts, separate from distant scenery. Coordinates are metres (x, z).
const theatres = {
  ...landmarkLayouts,
  ...cloneWarsLayouts,
  ...huntLayouts,
  'jedi-temple': templeLayout,
  'geonosis-foundry': foundryLayout,
  ...frontierLayouts,
  'vader-fortress': fortressLayout,
  ...huntersWitchesLayouts,
  'invisible-hand': {
    name: 'Flagship command-deck approach',
    spawn: [0, 32],
    exit: [28, 32],
    nodes: [
      [-28, -11],
      [28, -12],
      [0, -44],
    ],
    walls: [
      [-15, -8, 8, 28, 7],
      [15, -26, 8, 28, 7],
      [-32, -34, 9, 6, 5],
    ],
  },
  mustafar: {
    name: 'Lava refinery ring',
    spawn: [-26, 23],
    uplink: [-26, 25],
    exit: [-26, 36],
    nodes: [
      [-24, -8],
      [23, -17],
      [0, -44],
    ],
    decks: [
      [-26, 29, 24, 24],
      [-24, 8, 8, 39],
      [-24, -11, 22, 22],
      [0, -18, 40, 7],
      [23, -17, 22, 23],
      [23, 7, 8, 45],
      [0, 28, 48, 7],
      [0, -33, 7, 26],
      [0, -44, 25, 19],
    ],
    walls: [
      [-30, -12, 4, 12, 5],
      [29, -19, 4, 14, 5],
    ],
  },
  geonosis: {
    name: 'Split canyon',
    spawn: [0, 30],
    exit: [28, 30],
    nodes: [
      [-24, 0],
      [23, -18],
      [-8, -43],
    ],
    walls: [
      [0, -7, 12, 30, 9],
      [-34, -23, 9, 35, 13],
      [33, -40, 10, 18, 10],
    ],
  },
  felucia: {
    name: 'Root labyrinth',
    spawn: [-26, 30],
    exit: [27, 30],
    nodes: [
      [-25, -12],
      [25, 0],
      [4, -43],
    ],
    walls: [
      [0, 10, 27, 6, 4],
      [-11, -18, 22, 5, 5],
      [20, -28, 22, 6, 4],
      [-36, 7, 6, 23, 6],
    ],
  },
  christophsis: {
    name: 'Crystal crossroads',
    spawn: [0, 33],
    exit: [-28, 32],
    nodes: [
      [-26, -7],
      [27, -20],
      [0, -45],
    ],
    walls: [
      [-14, 9, 13, 20, 15],
      [15, 9, 13, 20, 19],
      [-14, -28, 13, 20, 21],
      [15, -28, 13, 20, 16],
    ],
  },
  umbara: {
    name: 'Broken ridge switchbacks',
    spawn: [27, 30],
    exit: [-27, 31],
    nodes: [
      [26, 0],
      [-27, -14],
      [16, -43],
    ],
    walls: [
      [-10, 12, 48, 6, 6],
      [11, -5, 47, 6, 7],
      [-9, -27, 46, 6, 5],
    ],
  },
  ryloth: {
    name: 'Village and canyon pass',
    spawn: [-28, 32],
    exit: [25, 30],
    nodes: [
      [-25, -8],
      [24, -16],
      [0, -44],
    ],
    walls: [
      [-6, 2, 10, 29, 12],
      [8, -26, 10, 28, 14],
      [-34, -34, 10, 20, 8],
    ],
  },
  kashyyyk: {
    name: 'Wookiee canopy village',
    spawn: [-12, 30],
    uplink: [0, 26],
    heading: Math.PI / 2,
    exit: [0, 36],
    nodes: [
      [-26, 8],
      [26, -7],
      [0, -43],
    ],
    decks: [
      [0, 30, 22, 18],
      [-26, 8, 22, 22],
      [26, -7, 22, 22],
      [0, -43, 26, 20],
      [-13, 30, 26, 6],
      [13, 30, 26, 6],
      [-26, -9, 6, 78],
      [26, -9, 6, 78],
      [-13, -43, 26, 6],
      [13, -43, 26, 6],
    ],
    walls: [],
  },
  dathomir: {
    name: 'Ruined cloister',
    spawn: [-28, 30],
    exit: [27, 30],
    nodes: [
      [-27, -15],
      [27, -11],
      [0, -43],
    ],
    walls: [
      [-12, -8, 5, 37, 8],
      [12, -8, 5, 37, 8],
      [0, 14, 28, 5, 6],
    ],
  },
  ilum: {
    name: 'Forked ice caves',
    spawn: [0, 32],
    exit: [-27, 30],
    nodes: [
      [-26, -10],
      [26, -13],
      [0, -45],
    ],
    walls: [
      [0, -9, 13, 42, 11],
      [-38, -15, 8, 55, 14],
      [38, -15, 8, 55, 14],
      [23, 17, 22, 5, 10],
    ],
  },
  serenno: {
    name: 'Palace garden courts',
    spawn: [0, 33],
    exit: [29, 28],
    nodes: [
      [-27, -10],
      [27, -10],
      [0, -44],
    ],
    walls: [
      [-14, 0, 5, 30, 6],
      [14, 0, 5, 30, 6],
      [0, -27, 28, 5, 5],
      [-30, 18, 18, 5, 3],
    ],
  },
  muunilinst: {
    name: 'Bank vault approaches',
    spawn: [-29, 31],
    exit: [29, 31],
    nodes: [
      [-28, -20],
      [28, -21],
      [0, -45],
    ],
    walls: [
      [0, 0, 22, 27, 14],
      [-19, -37, 10, 12, 11],
      [19, -37, 10, 12, 11],
    ],
  },
  saleucami: {
    name: 'Homestead ambush',
    spawn: [-28, 32],
    exit: [28, 31],
    nodes: [
      [-27, -12],
      [27, -19],
      [0, -43],
    ],
    walls: [
      [-6, 10, 14, 13, 4],
      [12, -10, 14, 12, 4],
      [-12, -31, 13, 12, 5],
    ],
  },
  anaxes: {
    name: 'Foundry loading lanes',
    spawn: [0, 32],
    exit: [-30, 30],
    nodes: [
      [-29, -8],
      [28, -20],
      [0, -44],
    ],
    walls: [
      [-14, -5, 11, 47, 10],
      [14, -5, 11, 47, 10],
    ],
  },
  'skako-minor': {
    name: 'Refinery service maze',
    spawn: [-29, 31],
    exit: [29, 30],
    nodes: [
      [-27, -20],
      [27, -20],
      [0, -45],
    ],
    walls: [
      [-10, 7, 9, 24, 8],
      [10, -12, 9, 25, 9],
      [-11, -31, 9, 15, 7],
    ],
  },
  mandalore: {
    name: 'Sundari plaza and alleys',
    spawn: [0, 33],
    exit: [29, 30],
    nodes: [
      [-28, -8],
      [28, -12],
      [0, -44],
    ],
    walls: [
      [-18, 12, 18, 12, 14],
      [18, 12, 18, 12, 16],
      [0, -12, 15, 15, 5],
      [-26, -32, 15, 15, 15],
      [26, -32, 15, 15, 15],
    ],
  },
  rodia: {
    name: 'Dome city swamp causeways',
    spawn: [0, 31],
    exit: [0, 36],
    nodes: [
      [-26, 2],
      [25, -14],
      [0, -43],
    ],
    decks: [
      [0, 30, 23, 19],
      [-26, 2, 23, 24],
      [25, -14, 24, 22],
      [0, -43, 27, 20],
      [-13, 30, 26, 7],
      [-26, 16, 7, 30],
      [13, 30, 26, 7],
      [25, 7, 7, 47],
      [-26, -18, 7, 43],
      [-13, -38, 26, 7],
      [12, -43, 26, 7],
      [25, -28, 7, 34],
    ],
    walls: [],
  },
  utapau: {
    name: 'Pau City broken gantries',
    spawn: [-27, 31],
    exit: [-27, 36],
    nodes: [
      [-27, -5],
      [26, -15],
      [0, -44],
    ],
    decks: [
      [-27, 29, 21, 24],
      [-27, 10, 7, 36],
      [-27, -8, 23, 23],
      [-2, -9, 50, 7],
      [26, -15, 23, 23],
      [26, -31, 7, 34],
      [13, -44, 26, 7],
      [0, -44, 24, 18],
    ],
    walls: [[20, -16, 3, 9, 4]],
  },
  naboo: {
    name: 'Theed canal gardens',
    spawn: [-29, 31],
    exit: [29, 31],
    nodes: [
      [-28, -11],
      [27, -9],
      [0, -44],
    ],
    decks: [
      [-27, 0, 25, 86],
      [27, 0, 25, 86],
      [0, -44, 79, 20],
      [0, 29, 40, 9],
      [0, -9, 40, 8],
    ],
    walls: [
      [-29, 10, 12, 4, 3],
      [29, 12, 12, 4, 3],
      [-13, -43, 4, 8, 4],
    ],
  },
  malastare: {
    name: 'Dug methane refinery',
    spawn: [-27, 32],
    exit: [28, 31],
    nodes: [
      [-25, -18],
      [27, -15],
      [0, -44],
    ],
    walls: [
      [0, 0, 18, 34, 5],
      [-31, 9, 9, 6, 4],
      [25, -34, 13, 5, 7],
      [-9, -33, 6, 16, 4],
    ],
  },
  kamino: {
    name: 'Storm deck spokes',
    spawn: [0, 31],
    exit: [0, 36],
    nodes: [
      [-27, -2],
      [26, -18],
      [0, -44],
    ],
    decks: [
      [0, 29, 26, 25],
      [0, -10, 7, 63],
      [-27, -2, 20, 20],
      [-14, -2, 27, 6],
      [26, -18, 20, 20],
      [14, -18, 28, 6],
      [0, -44, 22, 18],
    ],
  },
  'cato-neimoidia': {
    name: 'Suspended zigzag district',
    spawn: [-28, 31],
    exit: [-28, 37],
    nodes: [
      [-28, 2],
      [25, -16],
      [-20, -43],
    ],
    decks: [
      [-28, 30, 20, 22],
      [-28, 13, 7, 38],
      [-3, 2, 58, 7],
      [-28, 2, 18, 16],
      [25, 2, 16, 16],
      [25, -10, 7, 28],
      [2, -18, 53, 7],
      [-21, -18, 18, 16],
      [-21, -33, 7, 34],
      [-20, -43, 22, 18],
    ],
  },
  mygeeto: {
    name: 'Twin bank bridges',
    spawn: [0, 32],
    exit: [0, 37],
    nodes: [
      [-24, -12],
      [24, -25],
      [0, -45],
    ],
    decks: [
      [0, 29, 60, 23],
      [-24, -6, 7, 62],
      [24, -6, 7, 62],
      [0, -12, 48, 7],
      [0, -25, 48, 7],
      [0, -45, 59, 18],
      [-24, -39, 7, 16],
      [24, -39, 7, 16],
    ],
  },
  teth: {
    name: 'Monastery perimeter terraces',
    spawn: [-27, 31],
    exit: [27, 31],
    nodes: [
      [-27, -14],
      [27, -14],
      [0, -44],
    ],
    decks: [
      [0, 31, 70, 16],
      [-27, -5, 13, 65],
      [27, -5, 13, 65],
      [0, -44, 68, 19],
    ],
    walls: [
      [-31, 4, 3, 15, 6],
      [31, -20, 3, 13, 7],
    ],
  },
};
export function createLayout(id, variant = 0, chapter = '') {
  const expanded = expansionLayout(id);
  if (expanded) return archiveRoute(expanded, id, chapter);
  const custom = createHazardArenaLayout(id);
  if (custom) return custom;
  if (id.startsWith('arena-') && arenaProfiles[id]) return createSurvivalArenaLayout(id);
  const frontline = frontlineLayout(id);
  if (frontline) return frontline;
  if (
    id === 'geonosis-foundry' ||
    id === 'vader-fortress' ||
    Object.hasOwn(huntersWitchesLayouts, id) ||
    Object.hasOwn(cloneWarsLayouts, id) ||
    Object.hasOwn(huntLayouts, id) ||
    Object.hasOwn(landmarkLayouts, id)
  )
    variant = 0;
  const source = archiveRoute(theatres[id] || theatres.geonosis, id, chapter);
  let state = [...`${id}:${variant}`].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) || 1;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const mirrored = variant !== 0 && random() > 0.5;
  const point = ([x, z]) => [mirrored ? -x : x, z];
  const rect = ([x, z, w, d, h]) => ({ x: mirrored ? -x : x, z, w, d, h });
  const nodes = source.nodes.map(point);
  const spawn = point(source.spawn),
    exit = point(source.exit);
  const walls = (source.walls || []).map(rect);
  const decks = (source.decks || []).map(rect);
  if (variant !== 0) {
    for (const wall of walls) {
      wall.w *= 0.88 + random() * 0.2;
      wall.d *= 0.9 + random() * 0.18;
    }
    for (const deck of decks) {
      if (deck.w <= 8) deck.w = 6 + random() * 3;
      if (deck.d <= 8) deck.d = 6 + random() * 3;
    }
    if (!decks.length)
      for (const node of nodes) {
        const x = node[0] + (random() - 0.5) * 6,
          z = node[1] + (random() - 0.5) * 6;
        if (
          !walls.some(
            (wall) => Math.abs(x - wall.x) < wall.w / 2 + 6 && Math.abs(z - wall.z) < wall.d / 2 + 6
          )
        ) {
          node[0] = x;
          node[1] = z;
        }
      }
  }
  const uplink = source.uplink ? point(source.uplink) : [spawn[0], spawn[1] - 6];
  const reserved = [spawn, exit, uplink, ...nodes];
  const covers = [];
  for (let i = 0; i < 20; i++) {
    const x = Math.round((random() - 0.5) * 68),
      z = Math.round(-44 + random() * 72);
    if (reserved.some(([a, b]) => Math.hypot(a - x, b - z) < 7)) continue;
    if (
      decks.length &&
      !decks.some((s) => Math.abs(x - s.x) < s.w / 2 - 3 && Math.abs(z - s.z) < s.d / 2 - 3)
    )
      continue;
    if (walls.some((s) => Math.abs(x - s.x) < s.w / 2 + 5 && Math.abs(z - s.z) < s.d / 2 + 4))
      continue;
    covers.push([x, z, 3 + random() * 3, 1.5, 1.2 + random() * 0.8]);
  }
  if (Object.hasOwn(landmarkLayouts, id))
    covers.splice(0, covers.length, ...source.covers.map((p) => [...p]));
  if (id === 'geonosis-foundry')
    covers.splice(
      0,
      covers.length,
      [-34, 30, 3, 1.5, 1.2],
      [-16, 25, 3, 1.5, 1.3],
      [-28, -9, 2, 1.4, 1.1],
      [-12, -20, 1.8, 1.2, 1.2],
      [21, -33, 3, 1.5, 1.2],
      [38, -20, 3, 1.2, 1.3],
      [33, 10, 2, 1.4, 1.2]
    );
  const sites = {
    'dathomir-sanctuary': [
      'Crescent burial gallery',
      'Eastern spirit shrine',
      'Coven’s inner seal',
    ],
    'felucia-farmstead': ['Western crop store', 'Irrigation pump', 'Northern harvest gate'],
    'jedi-temple': ['West archive stacks', 'Restricted records gallery', 'Council approach'],
    coruscant: ['West relay roof', 'East data terrace', 'Traffic control roof'],
    venator: ['Port service gallery', 'Starboard service gallery', 'Hangar master station'],
    'ord-mantell-train': ['Rear cargo vault', 'Security carriage', 'Locomotive control'],
    mustafar: ['West ore processor', 'East coolant manifold', 'Refinery control gantry'],
    geonosis: ['Collapsed hive', 'Foundry trench', 'Spire pass'],
    felucia: ['Pitcher grove', 'Fallen root crossing', 'Spore hollow'],
    christophsis: ['West crystal avenue', 'East transit court', 'Shield district'],
    umbara: ['Lower ridge', 'Dark switchback', 'Upper ridge'],
    ryloth: ['Village approach', 'Canyon fork', 'Sandstone pass'],
    kashyyyk: ['West longhouse', 'Suspended village', 'High canopy lookout'],
    dathomir: ['Broken cloister', 'Nightsister shrine', 'Refuge gate'],
    ilum: ['West ice gallery', 'Kyber chamber', 'Frozen passage'],
    serenno: ['West garden', 'Palace terrace', 'Archive gate'],
    muunilinst: ['West colonnade', 'Banking court', 'Vault approach'],
    saleucami: ['Bottle-tree field', 'Homestead yard', 'Dry creek'],
    anaxes: ['West loading lane', 'East loading lane', 'Foundry gate'],
    'skako-minor': ['Pipe service lane', 'Refinery manifold', 'Cooling works'],
    mandalore: ['West alley', 'Plaza approach', 'Transit gate'],
    rodia: ['Swamp pump island', 'Dome-city access', 'Mangrove transmitter'],
    utapau: ['West service gantry', 'Droid staging platform', 'Sinkhole control deck'],
    naboo: ['West garden court', 'Eastern colonnade', 'Palace terrace'],
    malastare: ['West fuel pump', 'Pipeline exchange', 'Refinery terminal'],
    kamino: ['West storm deck', 'East landing pad', 'Cloning tower approach'],
    'cato-neimoidia': ['West suspended court', 'East bank span', 'Vault bridge'],
    mygeeto: ['West bank crossing', 'East tram bridge', 'Northern interchange'],
    teth: ['West monastery terrace', 'East cliff walk', 'Upper sanctuary'],
  };
  return {
    name: source.name,
    mirrored,
    sites: source.sites || sites[id] || ['West objective', 'East objective', 'Northern objective'],
    variant,
    spawn,
    exit,
    nodes,
    uplink,
    heading: (source.heading || 0) * (mirrored ? -1 : 1),
    walls,
    decks,
    covers,
    encounters: nodes.flatMap(([x, z]) => [
      [x - 3, z + 3],
      [x + 3, z - 3],
      [x + 4, z + 4],
      [x - 4, z - 4],
    ]),
  };
}
