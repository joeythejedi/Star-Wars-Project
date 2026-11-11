import { heroes } from './frontlines-heroes.js';
import { arenaMaps } from './survival-arena-rules.js';
import { battleDifficulties } from './frontlines-difficulty.js';
export const arenaSetupKey = 'outer-rim-arena-setup-v1';
export function arenaSetup(value = {}) {
  const valid = (s, allowed, fallback) => (allowed.includes(s) ? s : fallback);
  return {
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
    ...Object.fromEntries([...query].filter(([k]) => ['hero', 'map', 'difficulty'].includes(k))),
  });
}
export function arenaSetupURL(hero, map, difficulty, focus = false) {
  return (
    'arena.html?' +
    new URLSearchParams({
      ...arenaSetup({ hero, map, difficulty }),
      ...(focus ? { focus: 'hero' } : {}),
    })
  );
}
