import { orderedLocations } from './ordered-locations.js';
import { chronicleLocations } from './chronicle-locations.js';
import { frontierTheatres } from './frontier-theatres.js';
import { secondLocations } from './second-expansion-locations.js';
// Authored optional theatres. Existing IDs/layouts remain untouched.
export const expansionLocations = [
  {
    id: 'exp-dagobah-bog',
    name: 'Dagobah · Bog training clearing',
    biome: 'marsh',
    sky: '#788b72',
    ground: '#465641',
    theme: 'bog',
    rx: 44,
    rz: 38,
    shape: 'ellipse',
    foes: ['sith-ritual-adept', 'scrap-skirmisher', 'assassin-probe'],
    cover: [
      [-24, -7, 6, 5, 2.3],
      [22, -16, 5, 8, 2],
      [-18, -31, 8, 3, 1.6],
      [18, 12, 5, 6, 2.2],
      [-26, 17, 4, 8, 1.6],
      [8, -26, 4, 4, 1.1],
    ],
    story:
      'A sheltered clearing between leaning swamp trees. Broken root walls divide the muddy approaches; the centre is shallow, walkable bog.',
  },
  {
    id: 'exp-scarif-causeway',
    name: 'Scarif · Landing-pad causeway',
    biome: 'tropical',
    sky: '#a5d1d7',
    ground: '#c5bd94',
    theme: 'causeway',
    rx: 46,
    rz: 34,
    shape: 'rectangle',
    foes: ['shore-trooper', 'imperial-scout', 'rocket'],
    cover: [
      [-22, -20, 4, 12, 2],
      [22, -20, 4, 12, 2],
      [-20, 11, 10, 3, 1.5],
      [20, 11, 10, 3, 1.5],
      [-8, -32, 7, 3, 2.5],
      [30, -4, 5, 5, 1.2],
    ],
    story:
      'A broad landing causeway crosses white-sand service courts. Cargo barricades protect flanking routes; tropical water beyond the court is distant scenery.',
  },
  {
    id: 'exp-sullust-refinery',
    name: 'Sullust · Magma refinery',
    biome: 'volcanic',
    sky: '#493b45',
    ground: '#4b4244',
    theme: 'refinery',
    rx: 42,
    rz: 40,
    shape: 'octagon',
    foes: ['refinery-loader', 'mining', 'scrap-skirmisher'],
    cover: [
      [-22, -18, 7, 5, 2.7],
      [22, 9, 7, 5, 2.7],
      [-23, 10, 4, 12, 1.7],
      [23, -24, 4, 12, 1.7],
      [-10, -32, 8, 3, 1.4],
      [17, -5, 4, 4, 1.2],
    ],
    story:
      'Coolant pumps and armoured manifolds frame a solid refinery service floor. Distant magma channels illuminate the ventilation towers.',
  },
  {
    id: 'exp-corellia-tram',
    name: 'Corellia · Cargo tram yard',
    biome: 'industrial',
    sky: '#91a3b6',
    ground: '#71736c',
    theme: 'tram',
    rx: 48,
    rz: 36,
    shape: 'rectangle',
    foes: ['pyke-enforcer', 'pyke-stunner', 'scrap-skirmisher'],
    cover: [
      [-25, -20, 14, 4, 2.4],
      [25, 10, 14, 4, 2.4],
      [-23, 12, 4, 12, 2],
      [23, -24, 4, 12, 2],
      [-8, -18, 6, 3, 1.5],
      [9, 8, 6, 3, 1.5],
    ],
    story:
      'An open freight yard with staggered cargo lanes. A working tram passes behind the perimeter; its rail line never crosses the playable yard.',
  },
  {
    id: 'exp-jedha-court',
    name: 'Jedha · Pilgrim courtyard',
    biome: 'desert',
    sky: '#b9ab8d',
    ground: '#a48a6b',
    theme: 'pilgrim',
    rx: 43,
    rz: 39,
    shape: 'circle',
    foes: ['pyke-enforcer', 'mandalorian-sapper', 'exchange-enforcer'],
    cover: [
      [-23, -14, 5, 9, 2.2],
      [24, 4, 5, 9, 2.2],
      [-19, 15, 9, 3, 1.5],
      [17, -29, 9, 3, 1.5],
      [-8, -28, 4, 4, 1.2],
      [8, 13, 4, 4, 1.2],
    ],
    story:
      'Prayer lamps, weathered arches and cloth awnings surround an open pilgrim court. Low stone stalls form a broken outer ring.',
  },
  {
    id: 'exp-mon-cala-coral',
    name: 'Mon Cala · Coral promenade',
    biome: 'ocean',
    sky: '#487f9f',
    ground: '#7badaf',
    theme: 'coral',
    rx: 44,
    rz: 37,
    shape: 'ellipse',
    foes: ['aqua-lancer', 'moncala-rifleman', 'probe'],
    cover: [
      [-25, -15, 6, 6, 2.3],
      [25, 6, 6, 6, 2.3],
      [-20, 14, 9, 3, 1.4],
      [19, -28, 9, 3, 1.4],
      [-8, -18, 4, 4, 1.2],
      [9, 10, 4, 4, 1.2],
    ],
    story:
      'A protected coral-city promenade. Curving shell screens break sight lines while bubble currents and sea gardens move beyond its glass boundary.',
  },
  {
    id: 'exp-temple-cloister',
    name: 'Coruscant · Jedi healing cloister',
    biome: 'interior',
    sky: '#8999aa',
    ground: '#b8ad97',
    theme: 'cloister',
    rx: 40,
    rz: 42,
    shape: 'rectangle',
    foes: ['subverted-training-droid', 'archive-sentinel', 'assassin-probe'],
    cover: [
      [-22, -15, 5, 8, 2.5],
      [22, -15, 5, 8, 2.5],
      [-23, 13, 8, 3, 1.5],
      [23, 13, 8, 3, 1.5],
      [-12, -31, 7, 3, 1.4],
      [12, -31, 7, 3, 1.4],
    ],
    story:
      'A quiet Temple recovery cloister with stone screens, sheltered treatment alcoves and a clear central evacuation route.',
  },
  {
    id: 'exp-council-arboretum',
    name: 'Coruscant · Council arboretum',
    biome: 'garden',
    sky: '#8facc0',
    ground: '#98a58a',
    theme: 'arboretum',
    rx: 42,
    rz: 40,
    shape: 'circle',
    foes: ['subverted-training-droid', 'senate-pike-guard', 'assassin-probe'],
    cover: [
      [-23, -15, 6, 7, 2],
      [22, 5, 6, 7, 2],
      [-18, 15, 8, 3, 1.3],
      [18, -28, 8, 3, 1.3],
      [-9, -24, 4, 4, 1.5],
      [8, 12, 4, 4, 1.5],
    ],
    story:
      'A high Temple garden under a segmented skylight. Raised planters and archive screens protect a central meditation court.',
  },
  {
    id: 'exp-ruusan-camp',
    name: 'Ruusan · Brotherhood war camp',
    biome: 'grassland',
    sky: '#8b9583',
    ground: '#817a61',
    theme: 'brotherhood',
    rx: 46,
    rz: 42,
    shape: 'ellipse',
    foes: ['brotherhood-warblade', 'sith-ritual-adept', 'mandalorian-shieldbearer'],
    cover: [
      [-27, -20, 8, 5, 2.4],
      [26, 10, 8, 5, 2.4],
      [-23, 14, 4, 12, 1.8],
      [23, -28, 4, 12, 1.8],
      [-8, -19, 5, 4, 1.4],
      [17, 8, 5, 4, 1.4],
    ],
    story:
      'An original Legends-era Brotherhood encampment. Field barricades and command tents flank the ruined approach; distant standing stones mark the valley.',
  },
  {
    id: 'exp-malachor-academy',
    name: 'Malachor V · Ravaged academy',
    biome: 'darkwood',
    sky: '#353a3e',
    ground: '#535b53',
    theme: 'academy',
    rx: 44,
    rz: 42,
    shape: 'octagon',
    foes: ['brotherhood-warblade', 'sith-ritual-adept', 'archive-sentinel'],
    cover: [
      [-24, -18, 5, 13, 2.8],
      [24, 8, 5, 13, 2.8],
      [-20, 16, 10, 3, 1.8],
      [20, -30, 10, 3, 1.8],
      [-10, -15, 4, 4, 1.3],
      [17, 2, 4, 4, 1.3],
    ],
    story:
      'An original Legends archive within a fractured academy court. Tilted walls and green-lit stone seams frame a solid, traversable floor.',
  },
];
expansionLocations.push(...secondLocations, ...chronicleLocations, ...orderedLocations);
export const expansionLocationById = Object.fromEntries(
  [...expansionLocations, ...frontierTheatres].map((p) => [p.id, p])
);
export const expansionWorlds = expansionLocations.map((p) => ({
  ...p,
  title: p.name,
  rex: p.name,
  mode: 'elimination',
}));
export const expansionArenaProfiles = Object.fromEntries(
  [...expansionLocations, ...frontierTheatres].map((p) => [p.id, { ...p, height: 16 }])
);
export function expansionLayout(id) {
  const p = expansionLocationById[id];
  if (!p) return null;
  const walls = p.cover.map(([x, z, w, d, h]) => ({ x, z, w, d, h }));
  const clear = (x, z, r = 2) =>
    !walls.some((w) => Math.abs(x - w.x) < w.w / 2 + r && Math.abs(z - w.z) < w.d / 2 + r);
  const encounters = [];
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    for (const f of [0.78, 0.68, 0.88]) {
      const x = Math.sin(a) * p.rx * f,
        z = -5 + Math.cos(a) * p.rz * f;
      if (clear(x, z)) {
        encounters.push([x, z]);
        break;
      }
    }
  }
  return {
    name: p.name,
    spawn: [0, Math.min(27, p.rz - 9)],
    exit: [23, 20],
    uplink: [0, 19],
    nodes: [
      [-25, 0],
      [25, -5],
      [0, -32],
    ],
    sites: ['Western service court', 'Eastern access court', 'Inner transmission post'],
    heading: 0,
    variant: 0,
    mirrored: false,
    decks: [],
    walls,
    covers: [],
    encounters,
    duelSpawns: [
      [-10, 16],
      [10, -20],
    ],
  };
}
