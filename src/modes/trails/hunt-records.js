import { assertPlayerSession } from '../../story/player-saves.js';
import { hunts, huntById, huntCombatDifficulty } from './hunt-content.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { isSaberHero } from '../boss-battle/boss-battle-rules.js';
export const huntKey = 'outer-rim-hunts-v1';
const finite = (v, max) => Number.isFinite(v) && v >= 0 && v <= max;
const trace = (value) =>
  value &&
  finite(value.seconds, 86400) &&
  finite(value.damage, 1000000) &&
  finite(value.kills, 10000)
    ? { seconds: value.seconds, damage: value.damage, kills: Math.floor(value.kills) }
    : null;
export function huntConfig(value) {
  if (
    !value ||
    !huntById(value.contract) ||
    !Object.hasOwn(heroes, value.hero) ||
    !Object.hasOwn(heroes, value.partner) ||
    isSaberHero(value.hero) === isSaberHero(value.partner) ||
    !Object.hasOwn(huntCombatDifficulty, value.difficulty)
  )
    return null;
  return {
    contract: value.contract,
    hero: value.hero,
    partner: value.partner,
    difficulty: value.difficulty,
    hub: value.hub === 'dark' ? 'dark' : 'light',
  };
}
export function huntTeam(config) {
  return isSaberHero(config.hero)
    ? { saber: config.hero, blaster: config.partner }
    : { saber: config.partner, blaster: config.hero };
}
function cleanRun(value) {
  const config = huntConfig(value?.config),
    t = trace(value?.trace);
  if (
    !config ||
    !t ||
    !/^[\w-]{1,64}$/.test(value.id || '') ||
    !['trail', 'lair', 'complete'].includes(value.stage) ||
    !Array.isArray(value.clues) ||
    value.clues.length !== 3 ||
    !value.clues.every((c) => typeof c === 'boolean') ||
    (value.stage !== 'trail' && !value.clues.every(Boolean))
  )
    return null;
  return { id: value.id, config, stage: value.stage, clues: [...value.clues], trace: t };
}
export function readHunts(storage) {
  let raw;
  try {
    raw = JSON.parse(storage.getItem(huntKey) || 'null');
  } catch {}
  const result = { version: 1, run: null, records: {} };
  if (raw?.version !== 1) return result;
  result.run = cleanRun(raw.run);
  for (const hunt of hunts)
    for (const difficulty of Object.keys(huntCombatDifficulty)) {
      const key = hunt.id + ':' + difficulty,
        r = raw.records?.[key];
      if (r && finite(r.best, 172800) && r.best > 0 && Number.isInteger(r.clears) && r.clears > 0)
        result.records[key] = { best: r.best, clears: Math.min(9999, r.clears) };
    }
  return result;
}
function write(storage, value) {
  if (storage === globalThis.localStorage) assertPlayerSession();
  storage.setItem(huntKey, JSON.stringify(value));
  return value.run;
}
export function beginHunt(storage, value, id = crypto.randomUUID()) {
  const config = huntConfig(value);
  if (!config || !/^[\w-]{1,64}$/.test(id)) throw Error('Choose a valid Hunt team and contract.');
  const data = readHunts(storage);
  data.run = {
    id,
    config,
    stage: 'trail',
    clues: [false, false, false],
    trace: { seconds: 0, damage: 0, kills: 0 },
  };
  return write(storage, data);
}
export function huntLaunch(params, storage, stage) {
  const run = readHunts(storage).run;
  return run &&
    run.id === params.get('huntRun') &&
    run.config.contract === params.get('hunt') &&
    run.stage === stage
    ? run
    : null;
}
export function inspectHuntClue(storage, id, index, stats) {
  const data = readHunts(storage),
    r = data.run,
    t = trace(stats);
  if (
    !r ||
    r.id !== id ||
    r.stage !== 'trail' ||
    !Number.isInteger(index) ||
    index < 0 ||
    index > 2 ||
    !t
  )
    throw Error('This Hunt survey was replaced or is unavailable.');
  if (r.clues[index]) return r;
  r.clues[index] = true;
  r.trace = {
    seconds: Math.max(r.trace.seconds, t.seconds),
    damage: Math.max(r.trace.damage, t.damage),
    kills: Math.max(r.trace.kills, t.kills),
  };
  return write(storage, data);
}
export function enterHuntLair(storage, id, stats = null) {
  const data = readHunts(storage),
    r = data.run;
  if (!r || r.id !== id || r.stage !== 'trail' || !r.clues.every(Boolean))
    throw Error('Examine all three signs before entering the lair.');
  if (stats) {
    const t = trace(stats);
    if (!t) throw Error('Invalid Hunt survey report.');
    r.trace = {
      seconds: Math.max(r.trace.seconds, t.seconds),
      damage: Math.max(r.trace.damage, t.damage),
      kills: Math.max(r.trace.kills, t.kills),
    };
  }
  r.stage = 'lair';
  return write(storage, data);
}
export function completeHunt(storage, id, state) {
  const data = readHunts(storage),
    r = data.run;
  if (
    !r ||
    r.id !== id ||
    r.stage !== 'lair' ||
    state?.status !== 'won' ||
    !Array.isArray(state?.beast?.phases) ||
    state.phase !== state.beast.phases.length - 1 ||
    state.beast?.id !== huntById(r.config.contract).beast ||
    state.config?.difficulty !== r.config.difficulty ||
    state.config?.saber !== huntTeam(r.config).saber ||
    state.config?.blaster !== huntTeam(r.config).blaster ||
    !finite(state.time, 86400)
  )
    return false;
  const key = r.config.contract + ':' + r.config.difficulty,
    old = data.records[key];
  data.records[key] = {
    best: Math.min(old?.best || Infinity, Math.max(0.01, r.trace.seconds + state.time)),
    clears: Math.min(9999, (old?.clears || 0) + 1),
  };
  r.stage = 'complete';
  write(storage, data);
  return true;
}
export function huntTrailURL(run) {
  const h = huntById(run.config.contract);
  return (
    'geonosis.html?' +
    new URLSearchParams({
      hunt: h.id,
      huntRun: run.id,
      hero: run.config.hero,
      planet: h.world,
      combatDifficulty: huntCombatDifficulty[run.config.difficulty],
      hub: run.config.hub,
    })
  );
}
export function huntLairURL(run) {
  return (
    'kaiju.html?' +
    new URLSearchParams({
      hunt: run.config.contract,
      huntRun: run.id,
      beast: huntById(run.config.contract).beast,
      ...huntTeam(run.config),
      difficulty: run.config.difficulty,
      hub: run.config.hub,
    })
  );
}
