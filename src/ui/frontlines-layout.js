import { createSurvivalArenaLayout } from '../modes/arena/survival-arena-layouts.js';
import { currentPlanet } from '../world/catalog/frontlines-content.js';
import { createLayout } from '../world/layouts/level-layouts.js';
export { createLayout } from '../world/layouts/level-layouts.js';
const params = new URLSearchParams(location.search);
const free = params.has('practiceChapter') || !params.has('chapter');
const seed = Number(params.get('seed'));
export const layout =
  params.get('arena') === '1'
    ? createSurvivalArenaLayout(currentPlanet.id)
    : createLayout(
        currentPlanet.id,
        free && Number.isSafeInteger(seed) && seed > 0 ? seed : 0,
        params.get('chapter') || params.get('practiceChapter') || ''
      );
