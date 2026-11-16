// Original score rotations. A saved cursor survives page navigation without touching game saves.
export const scorePools = {
  canopy: ['canopy-dawn', 'canopy'],
  frost: ['frost-echo', 'frost'],
  ship: ['ship-watch', 'ship-quiet', 'ship'],
  battle: ['battle-republic', 'battle-vanguard', 'battle-frontline', 'battle-shadow', 'battle'],
  flight: ['flight-alt', 'flight'],
  'clash-rise': ['clash-rise-alt', 'battle-frontline', 'clash-rise'],
  'clash-finale': ['clash-finale-long', 'clash-finale-alt', 'clash-finale'],
  tension: ['explore-alt', 'tension'],
};
export const scoreTempos = {
  tidal: 74,
  wetlands: 82,
  sanctuary: 62,
  'canopy-dawn': 92,
  'frost-echo': 64,
  ship: 68,
  'ship-watch': 72,
  'ship-quiet': 68,
  battle: 118,
  'battle-republic': 110,
  'battle-vanguard': 128,
  'battle-frontline': 120,
  'battle-shadow': 104,
  flight: 96,
  'flight-alt': 112,
  'clash-rise': 124,
  'clash-rise-alt': 120,
  'clash-finale': 138,
  'clash-finale-long': 138,
  'clash-finale-alt': 132,
  tension: 88,
  'explore-alt': 92,
  canopy: 88,
  frost: 66,
  industry: 104,
  dunes: 76,
  skyline: 98,
};
const dark = new Set([
  'vader',
  'maul',
  'sidious',
  'plagueis',
  'dooku',
  'ventress',
  'savage',
  'talzin',
  'grievous',
  'trench',
  'tambor',
  'poggle',
  'krell',
]);
export function scoreTheme(hero) {
  return dark.has(hero) ? 'shadow' : 'republic';
}
export function createScoreLibrary(storage, random = Math.random) {
  const key = 'outer-rim-score-cursor-v1';
  let saved = {};
  try {
    saved = JSON.parse(storage?.getItem(key) || '{}') || {};
  } catch {}
  function pool(family, theme) {
    const choices = scorePools[family] || [family];
    if (family !== 'battle') return choices;
    return theme === 'shadow'
      ? ['battle-shadow', 'battle-frontline', 'battle-vanguard', 'battle']
      : ['battle-republic', 'battle-vanguard', 'battle-frontline', 'battle'];
  }
  return {
    choose(family, theme = 'republic', advance = false) {
      const choices = pool(family, theme),
        old = saved[family];
      if (
        !advance &&
        old &&
        choices.includes(old.track) &&
        Number.isFinite(old.time) &&
        old.time >= 0
      )
        return { track: old.track, time: old.time };
      const fresh = choices.filter((t) => t !== old?.track);
      const candidates = fresh.length ? fresh : choices;
      const track =
        candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
      saved[family] = { track, time: 0 };
      return { track, time: 0 };
    },
    remember(family, track, time) {
      if (
        !family ||
        family === 'custom' ||
        ['victory', 'defeat'].includes(family) ||
        !Number.isFinite(time)
      )
        return;
      saved[family] = { track, time: Math.max(0, time) };
      try {
        storage?.setItem(key, JSON.stringify(saved));
      } catch {}
    },
  };
}
export function nearMusicalBoundary(track, seconds, tolerance = 0.12) {
  const bpm = scoreTempos[track];
  if (!bpm || !Number.isFinite(seconds)) return true;
  const bar = 240 / bpm,
    offset = seconds % bar;
  return offset < tolerance || bar - offset < tolerance;
}
