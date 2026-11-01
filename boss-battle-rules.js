import { heroes } from './frontlines-heroes.js';

export const bossRecordKey = 'outer-rim-boss-battle-v1';
export function resolveBossBattle(selection, maps, random = Math.random) {
  const choose = (value, ids, fallback) =>
    value === 'random'
      ? ids[Math.min(ids.length - 1, Math.max(0, Math.floor(random() * ids.length)))]
      : ids.includes(value)
        ? value
        : fallback;
  const ids = Object.keys(heroes);
  const hero = choose(selection.hero, ids, 'anakin');
  const enemy = choose(
    selection.enemy,
    ids.filter((id) => id !== hero),
    hero === 'maul' ? 'anakin' : 'maul'
  );
  // Explicit mirror matches are allowed; independent random choices avoid an accidental mirror.
  return {
    hero,
    enemy: ids.includes(selection.enemy) ? selection.enemy : enemy,
    planet: choose(
      selection.planet,
      maps.map((p) => p.id),
      maps[0].id
    ),
    difficulty: choose(selection.difficulty, ['easy', 'medium', 'hard', 'nightmare'], 'medium'),
    rounds: [1, 3, 5].includes(Number(selection.rounds)) ? Number(selection.rounds) : 1,
    hub: selection.hub === 'dark' ? 'dark' : 'light',
  };
}
export function bossBattleURL(config) {
  const query = new URLSearchParams({
    bossBattle: config.enemy,
    hero: config.hero,
    planet: config.planet,
    combatDifficulty: config.difficulty,
    rounds: String(config.rounds),
    hub: config.hub,
  });
  return `geonosis.html?${query}`;
}
export function readBossBattle(params) {
  if (
    !Object.hasOwn(heroes, params.get('bossBattle')) ||
    ['chapter', 'practiceChapter', 'fleet', 'tutorial', 'squad', 'squadOperation'].some((key) =>
      params.has(key)
    )
  )
    return null;
  return {
    enemy: params.get('bossBattle'),
    hero: Object.hasOwn(heroes, params.get('hero')) ? params.get('hero') : 'anakin',
    rounds: [1, 3, 5].includes(Number(params.get('rounds'))) ? Number(params.get('rounds')) : 1,
  };
}
export function bossMission(config) {
  return {
    title: `${heroes[config.hero].name} vs ${heroes[config.enemy].name}`,
    label: 'Defeat your opponent',
    briefing:
      'A shipboard combat simulation. No reinforcements, extraction, story rewards or permanent casualties.',
    mode: 'elimination',
    boss: true,
    count: 1,
    foes: [`boss-duel-${config.enemy}`],
    deadline: 0,
  };
}
export function createBossMatch(rounds = 1) {
  let scores = [0, 0],
    seconds = 0,
    active = false,
    ended = false;
  const needed = Math.floor(rounds / 2) + 1;
  return {
    start() {
      if (ended) return false;
      active = true;
      return true;
    },
    finish(won, elapsed) {
      if (!active || ended) return null;
      active = false;
      scores[won ? 0 : 1]++;
      seconds += Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
      ended = scores.some((n) => n >= needed);
      return { scores: [...scores], seconds, complete: ended, won: scores[0] >= needed };
    },
    reset() {
      scores = [0, 0];
      seconds = 0;
      active = ended = false;
    },
    snapshot: () => ({ scores: [...scores], seconds, complete: ended, active, needed }),
  };
}
export function bossRecordId(config) {
  return `${config.hero}:${config.enemy}:${config.planet}:${config.difficulty}:${config.rounds}`;
}
export function updateBossRecord(raw, config, result) {
  const data =
    raw?.version === 1 && raw.matches && typeof raw.matches === 'object'
      ? raw
      : { version: 1, matches: {} };
  const key = bossRecordId(config),
    old =
      Object.hasOwn(data.matches, key) && data.matches[key] && typeof data.matches[key] === 'object'
        ? data.matches[key]
        : {};
  const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? Math.min(n, 1000000) : 0);
  const best = Number.isFinite(old.best) && old.best > 0 ? old.best : null;
  const seconds = Math.max(0.01, result.seconds);
  const entry = {
    wins: count(old.wins) + (result.won ? 1 : 0),
    losses: count(old.losses) + (result.won ? 0 : 1),
    best: result.won ? Math.min(best || Infinity, seconds) : best,
  };
  return {
    version: 1,
    matches: Object.fromEntries([
      ...Object.entries(data.matches)
        .filter(([id]) => id !== key)
        .slice(-199),
      [key, entry],
    ]),
  };
}
