import { arenaModifier } from './arena-modifiers.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { arenaMaps } from './survival-arena-rules.js';
import { battleDifficulties } from '../../combat/frontlines-difficulty.js';
export const arenaSetupKey = 'outer-rim-arena-setup-v1';
export function arenaSetup(value = {}) {
  const valid = (s, allowed, fallback) => (allowed.includes(s) ? s : fallback);
  return {
    modifier: arenaModifier(value.modifier).id,
    hero: valid(value.hero, ['random', ...Object.keys(heroes)], 'random'),
    map: valid(value.map, ['random', ...arenaMaps.map(([id]) => id)], 'random'),
    difficulty: valid(
      value.difficulty,
      battleDifficulties.map((d) => d.id),
      'medium'
    ),
  };
}
export function readArenaSetup(storage, query = new URLSearchParams()) {
  let saved = {};
  try {
    saved = JSON.parse(storage.getItem(arenaSetupKey) || '{}') || {};
  } catch {}
  return arenaSetup({
    ...saved,
    ...Object.fromEntries(
      [...query].filter(([k]) => ['hero', 'map', 'difficulty', 'modifier'].includes(k))
    ),
  });
}
export function arenaSetupURL(hero, map, difficulty, focus = false, modifier = 'standard') {
  return (
    'hub.html?' +
    new URLSearchParams({
      panel: 'arena',
      ...arenaSetup({ hero, map, difficulty, modifier }),
      ...(focus ? { focus: 'hero' } : {}),
    })
  );
}
