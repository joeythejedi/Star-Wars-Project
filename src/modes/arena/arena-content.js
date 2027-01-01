import { expansionArenaProfiles } from '../../world/catalog/expansion-locations.js';
import { hazardArenaProfiles } from './hazard-arena-content.js';
// Simulator arenas are separate from story planets, even when they share a setting.
export const arenaProfiles = {
  geonosis: {
    name: 'Geonosis · Petranaki arena',
    rx: 46,
    rz: 46,
    shape: 'circle',
    theme: 'execution',
    height: 15,
  },
  christophsis: {
    name: 'Christophsis · Crystal amphitheatre',
    rx: 43,
    rz: 37,
    shape: 'ellipse',
    theme: 'crystal',
    height: 12,
  },
  ryloth: {
    name: 'Ryloth · Canyon fighting pit',
    rx: 43,
    rz: 36,
    shape: 'ellipse',
    theme: 'canyon',
    height: 13,
  },
  anaxes: {
    name: 'Anaxes · Foundry combat bowl',
    rx: 43,
    rz: 36,
    shape: 'ellipse',
    theme: 'foundry',
    height: 11,
  },
  mandalore: {
    name: 'Mandalore · Plaza combat dome',
    rx: 39,
    rz: 35,
    shape: 'ellipse',
    theme: 'dome',
    height: 12,
  },
  'dantooine-outpost': {
    name: 'Dantooine · Windbreak outpost',
    rx: 43,
    rz: 40,
    shape: 'ellipse',
    theme: 'outpost',
    height: 10,
  },
  'geonosis-spire-court': {
    name: 'Geonosis · Spire court',
    rx: 40,
    rz: 40,
    shape: 'circle',
    theme: 'execution',
    height: 17,
  },
  felucia: {
    name: 'Felucia · Fungal amphitheatre',
    rx: 44,
    rz: 37,
    shape: 'ellipse',
    theme: 'fungal',
    height: 11,
  },
  'arena-hutt-coliseum': {
    name: 'Hutt territory · Gladiator arena',
    rx: 43,
    rz: 35,
    shape: 'ellipse',
    theme: 'hutt',
    height: 16,
    sky: '#705548',
    ground: '#ad8b61',
    biome: 'desert',
  },
  'arena-bespin-ring': {
    name: 'Bespin · Carbon-freezing ring',
    rx: 36,
    rz: 33,
    shape: 'ellipse',
    theme: 'carbon',
    height: 10,
    sky: '#292b40',
    ground: '#535d6b',
    biome: 'industrial',
  },
  'arena-mustafar-crucible': {
    name: 'Mustafar · Crucible arena',
    rx: 41,
    rz: 41,
    shape: 'circle',
    theme: 'crucible',
    height: 12,
    sky: '#482421',
    ground: '#4b4140',
    biome: 'industrial',
  },
  'arena-kamino-dome': {
    name: 'Kamino · Training amphitheatre',
    rx: 38,
    rz: 34,
    shape: 'ellipse',
    theme: 'training',
    height: 12,
    sky: '#536d7c',
    ground: '#a7b5bd',
    biome: 'industrial',
  },
  'arena-naboo-court': {
    name: 'Naboo · Royal tournament court',
    rx: 45,
    rz: 38,
    shape: 'ellipse',
    theme: 'royal',
    height: 14,
    sky: '#8ca9b0',
    ground: '#c5b68e',
    biome: 'city',
  },
};
Object.assign(arenaProfiles, hazardArenaProfiles, expansionArenaProfiles);
// Keep earlier IDs and their ordering stable for saved runs.
Object.assign(arenaProfiles, {
  'arena-dawnwatch': {
    name: 'Dawnwatch · Republic launch bay',
    rx: 38,
    rz: 43,
    height: 18,
    shape: 'rectangle',
    theme: 'hangar',
    sky: '#0a182a',
    ground: '#425168',
    biome: 'industrial',
    noResidents: true,
  },
  'arena-obsidian': {
    name: 'Obsidian · Dreadnought command deck',
    rx: 41,
    rz: 34,
    height: 16,
    shape: 'rectangle',
    theme: 'hangar',
    sky: '#241521',
    ground: '#3d3b47',
    biome: 'industrial',
    noResidents: true,
  },
});
export const arenaMaps = Object.entries(arenaProfiles).map(([id, p]) => [id, p.name]);
export const arenaWorlds = Object.entries(arenaProfiles)
  .filter(([, p]) => p.sky)
  .map(([id, p]) => ({
    id,
    name: p.name,
    sky: p.sky,
    ground: p.ground,
    biome: p.biome,
    frontierPack: !!p.frontierPack,
    chroniclePack: !!p.chroniclePack,
    noResidents: !!p.noResidents,
    title: 'Arena survival',
    rex: 'Arena survival',
    mode: 'elimination',
    foes: p.foes || ['droid', 'security'],
  }));
export const arenaProfile = (id) => arenaProfiles[id] || arenaProfiles.geonosis;
export function arenaContains(id, x, z, margin = 0) {
  const p = arenaProfile(id),
    rx = p.rx - margin,
    rz = p.rz - margin;
  if (rx <= 0 || rz <= 0) return false;
  const a = Math.abs(x) / rx,
    b = Math.abs(z + 5) / rz;
  return p.shape === 'rectangle'
    ? a <= 1 && b <= 1
    : p.shape === 'octagon'
      ? a <= 1 && b <= 1 && a + b <= 1.42
      : a * a + b * b <= 1;
}
// Shorten the camera arm along its viewing ray. Projecting towards map centre
// instead changes the viewing angle, especially in corners.
export function clampArenaCamera(id, origin, point) {
  if (arenaContains(id, point.x, point.z, 0.18)) return;
  let low = 0,
    high = 1;
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2;
    if (
      arenaContains(
        id,
        origin.x + (point.x - origin.x) * t,
        origin.z + (point.z - origin.z) * t,
        0.18
      )
    )
      low = t;
    else high = t;
  }
  point.lerp(origin, 1 - low);
}
export function clampArenaPosition(id, point, margin = 0) {
  if (arenaContains(id, point.x, point.z, margin)) return point;
  let low = 0,
    high = 1;
  for (let i = 0; i < 24; i++) {
    const scale = (low + high) / 2;
    if (arenaContains(id, point.x * scale, -5 + (point.z + 5) * scale, margin)) low = scale;
    else high = scale;
  }
  point.x *= low;
  point.z = -5 + (point.z + 5) * low;
  return point;
}
