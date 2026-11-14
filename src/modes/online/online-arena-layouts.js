import { createSurvivalArenaLayout as modernLayout } from '../arena/survival-arena-layouts.js';
import { arenaContains } from '../arena/arena-content.js';
// Preserve the established authoritative online cover and spawn coordinates.
import { arenaMaps } from '../arena/survival-arena-rules.js';
const layouts = {
  geonosis: [
    [-24, -6, 5, 12, 2.3],
    [24, -6, 5, 12, 2.3],
    [-17, -32, 10, 3, 2],
    [17, -32, 10, 3, 2],
  ],
  christophsis: [
    [-26, -20, 4, 20, 3],
    [26, -20, 4, 20, 3],
    [-17, 16, 12, 3, 1.8],
    [17, 16, 12, 3, 1.8],
  ],
  ryloth: [
    [-25, -6, 8, 8, 3],
    [25, -6, 8, 8, 3],
    [-23, -32, 9, 4, 2.5],
    [23, 20, 9, 4, 2.5],
  ],
  anaxes: [
    [-23, -24, 12, 3, 2],
    [23, -24, 12, 3, 2],
    [-23, 14, 3, 16, 2.5],
    [23, 14, 3, 16, 2.5],
  ],
  mandalore: [
    [-29, -5, 4, 14, 3],
    [29, -5, 4, 14, 3],
    [-16, -30, 12, 3, 2],
    [16, 20, 12, 3, 2],
  ],
  'dantooine-outpost': [
    [-24, -20, 4, 15, 2],
    [24, 10, 4, 15, 2],
    [-15, 15, 12, 3, 1.8],
    [15, -28, 12, 3, 1.8],
  ],
  'geonosis-spire-court': [
    [-26, -22, 7, 7, 3],
    [26, -22, 7, 7, 3],
    [-26, 14, 7, 7, 3],
    [26, 14, 7, 7, 3],
  ],
  felucia: [
    [-25, -5, 5, 16, 2],
    [25, -5, 5, 16, 2],
    [-20, -31, 12, 3, 2],
    [20, 22, 12, 3, 2],
  ],
};
export function createOnlineArenaLayout(id) {
  if (id.startsWith('arena-')) return modernLayout(id);
  const walls = (layouts[id] || layouts.geonosis).map(([x, z, w, d, h]) => ({ x, z, w, d, h }));
  const covers = [
    [-36, 5, 4, 2, 1.4],
    [36, -18, 4, 2, 1.4],
    [-10, -38, 5, 2, 1.4],
    [10, 28, 5, 2, 1.4],
  ];
  const solids = [...walls, ...covers.map(([x, z, w, d, h]) => ({ x, z, w, d, h }))];
  const encounters = Array.from({ length: 16 }, (_, i) => {
    const angle = (i * Math.PI) / 8;
    let r = 36,
      point;
    do {
      point = [Math.sin(angle) * r, -5 + Math.cos(angle) * (r - 1)];
      r++;
    } while (
      r <= 43 &&
      solids.some(
        (s) => Math.abs(point[0] - s.x) < s.w / 2 + 1 && Math.abs(point[1] - s.z) < s.d / 2 + 1
      )
    );
    return point;
  });
  return {
    name: arenaMaps.find((m) => m[0] === id)?.[1] || 'Survival arena',
    variant: 0,
    mirrored: false,
    spawn: [0, 29],
    exit: [35, 35],
    uplink: [0, 39],
    nodes: [
      [-33, -22],
      [33, -22],
      [0, -38],
    ],
    sites: ['West arrival gate', 'East arrival gate', 'North arrival gate'],
    heading: 0,
    decks: [],
    walls,
    covers,
    encounters: encounters.filter(([x, z]) => arenaContains(id, x, z, 3.5)),
  };
}
