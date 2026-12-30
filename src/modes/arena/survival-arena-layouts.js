import { expansionLayout } from '../../world/catalog/expansion-locations.js';
import { createHazardArenaLayout } from './hazard-arena-content.js';
import { arenaProfile, arenaContains } from './arena-content.js';
const layouts = {
  'arena-dawnwatch': [
    [-23, -20, 5, 16, 3],
    [23, -20, 5, 16, 3],
    [-23, 12, 5, 16, 3],
    [23, 12, 5, 16, 3],
  ],
  'arena-obsidian': [
    [-24, -19, 14, 4, 3],
    [24, 9, 14, 4, 3],
    [-17, 16, 4, 11, 2.3],
    [17, -26, 4, 11, 2.3],
  ],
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
Object.assign(layouts, {
  'arena-hutt-coliseum': [
    [-27, -10, 5, 13, 2.8],
    [27, -10, 5, 13, 2.8],
    [-18, -30, 10, 3, 2],
    [18, 19, 10, 3, 2],
  ],
  'arena-bespin-ring': [
    [-27, -8, 5, 12, 2.5],
    [27, -8, 5, 12, 2.5],
    [-16, -29, 9, 3, 1.7],
    [16, 19, 9, 3, 1.7],
  ],
  'arena-mustafar-crucible': [
    [-26, -20, 5, 11, 2.4],
    [26, 10, 5, 11, 2.4],
    [-17, 18, 12, 3, 1.8],
    [17, -29, 12, 3, 1.8],
  ],
  'arena-kamino-dome': [
    [-26, -16, 4, 13, 2.2],
    [26, -16, 4, 13, 2.2],
    [-18, 17, 10, 3, 1.6],
    [18, 17, 10, 3, 1.6],
  ],
  'arena-naboo-court': [
    [-28, -20, 4, 12, 2.5],
    [28, -20, 4, 12, 2.5],
    [-24, 15, 9, 3, 2],
    [24, 15, 9, 3, 2],
  ],
});
export function createSurvivalArenaLayout(id) {
  const expanded = expansionLayout(id);
  if (expanded) return expanded;
  const custom = createHazardArenaLayout(id);
  if (custom) return custom;
  const profile = arenaProfile(id),
    sx = profile.rx / 44,
    sz = profile.rz / 44;
  const walls = (layouts[id] || layouts.geonosis).map(([x, z, w, d, h]) => ({
    x: x * sx,
    z: -5 + (z + 5) * sz,
    w: w * sx,
    d: d * sz,
    h,
  }));
  if (id === 'geonosis')
    for (const x of [-11, 0, 11])
      walls.push({
        x: x * sx,
        z: -5 - 23 * sz,
        w: 1.6 * sx,
        d: 1.6 * sz,
        h: 10,
        arenaPillar: true,
      });
  const covers = [
    [-36, 5, 4, 2, 1.4],
    [36, -18, 4, 2, 1.4],
    [-10, -38, 5, 2, 1.4],
    [10, 28, 5, 2, 1.4],
  ].map(([x, z, w, d, h]) => [x * sx, -5 + (z + 5) * sz, w * sx, d * sz, h]);
  const solids = [...walls, ...covers.map(([x, z, w, d, h]) => ({ x, z, w, d, h }))];
  const encounters = [];
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI) / 12;
    for (const radius of [0.84, 0.76, 0.67, 0.9]) {
      const point = [
        Math.sin(angle) * profile.rx * radius,
        -5 + Math.cos(angle) * profile.rz * radius,
      ];
      if (
        arenaContains(id, ...point, 1.5) &&
        !solids.some(
          (s) =>
            Math.abs(point[0] - s.x) < s.w / 2 + 1.5 && Math.abs(point[1] - s.z) < s.d / 2 + 1.5
        )
      ) {
        encounters.push(point);
        break;
      }
    }
  }
  return {
    name: profile.name,
    variant: 0,
    mirrored: false,
    spawn: [0, -5 + profile.rz * 0.7],
    exit: [profile.rx * 0.5, -5 + profile.rz * 0.5],
    uplink: [0, -5 + profile.rz * 0.8],
    nodes: [
      [profile.rx * -0.7, -5],
      [profile.rx * 0.7, -5],
      [0, -5 - profile.rz * 0.7],
    ],
    sites: ['West arrival gate', 'East arrival gate', 'North arrival gate'],
    heading: 0,
    decks: [],
    walls,
    covers,
    encounters,
  };
}
