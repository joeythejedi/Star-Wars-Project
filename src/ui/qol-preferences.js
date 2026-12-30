import { searchRoster } from './roster-search.js';
import { heroAliases } from './hero-aliases.js';
export const qolKey = 'outer-rim-qol-v1';
const bounded = (n, fallback, lo, hi) =>
  Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
const unavailable = {},
  pending = new WeakMap();
const storageFor = (value) => {
  try {
    return value || globalThis.localStorage || unavailable;
  } catch {
    return unavailable;
  }
};
export function readQol(value) {
  const storage = storageFor(value);
  let data = {};
  try {
    const parsed = JSON.parse(storage.getItem(qolKey) || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) data = parsed;
  } catch {}
  return { ...data, ...pending.get(storage) };
}
export function writeQol(patch, value) {
  const storage = storageFor(value),
    data = { ...readQol(storage), ...patch };
  try {
    storage.setItem(qolKey, JSON.stringify(data));
    pending.delete(storage);
    return true;
  } catch {
    pending.set(storage, { ...pending.get(storage), ...patch });
    return false;
  }
}
export function displayQol(data, reduced = false) {
  return {
    text: bounded(data.text, 1, 0.9, 1.3),
    captions: bounded(data.captions, 1, 1, 1.6),
    contrast: data.contrast === true,
    motion: typeof data.motion === 'boolean' ? data.motion : reduced,
  };
}
export function recentChoices(previous, value, allowed, limit = 6) {
  return [...new Set([value, ...(Array.isArray(previous) ? previous : [])])]
    .filter((x) => allowed.has(x))
    .slice(0, limit);
}
export function matchingChoices(options, query = '', role = '', heroes = {}) {
  const eligible = options.filter(
    (o) =>
      !o.disabled &&
      (!role ||
        (heroes[o.value] && (role === 'saber' ? heroes[o.value].saber : heroes[o.value].ranged)))
  );
  return searchRoster(eligible, query, (o) => o.label + ' ' + heroAliases(o.value));
}
export const difficultyHelp = {
  training: 'Very forgiving practice. Enemies react slowly.',
  easy: 'Gentler enemies and a slower build-up.',
  story: 'Gentler enemies and a slower build-up.',
  medium: 'A steady combat challenge.',
  normal: 'A steady combat challenge.',
  standard: 'A steady combat challenge.',
  hard: 'Stronger enemies and less room for mistakes.',
  master: 'Fast, demanding fights.',
  veteran: 'Faster, more demanding opponents.',
  expert: 'Very aggressive opponents.',
  nightmare: 'Relentless combat. Careful movement matters.',
  legend: 'Relentless opponents.',
  onslaught: 'The toughest fights. Expect little breathing room.',
};
export const hazardHelp = {
  'arena-ilum-caves': 'Lethal ice shaft. Stay on the cave paths and bridges.',
  'arena-mustafar-river': 'Lethal lava gaps. Cross using the industrial bridges.',
  'arena-jabba-flotilla': 'The sand is out of bounds. Jump between supported decks.',
};
