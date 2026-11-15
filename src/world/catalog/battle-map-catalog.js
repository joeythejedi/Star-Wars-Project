import { planets } from './planet-catalog.js';
import { arenaWorlds } from '../../modes/arena/arena-content.js';
// Story worlds stay ordered for saved campaigns. Simulators append the Arena-only locations.
export const battleMaps = [
  ...planets,
  ...arenaWorlds.filter((p) => !planets.some((w) => w.id === p.id)),
];

const arenaOnlyIds = new Set(
  arenaWorlds.filter((p) => !planets.some((w) => w.id === p.id)).map((p) => p.id)
);
export const isArenaOnlyMap = (id) => arenaOnlyIds.has(id);
