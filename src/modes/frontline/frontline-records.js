import { sideFor } from '../../characters/definitions/hero-factions.js';
import { assertPlayerSession } from '../../story/player-saves.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { frontlineById, frontlineOperations, frontlineRules } from './frontline-content.js';
export const frontlineKey = 'outer-rim-frontlines-v1';
const finite = (v, max) => Number.isFinite(v) && v >= 0 && v <= max;
function trace(v) {
  return v &&
    finite(v.seconds, Number.MAX_SAFE_INTEGER) &&
    finite(v.damage, Number.MAX_SAFE_INTEGER) &&
    Number.isSafeInteger(v.kills) &&
    v.kills >= 0 &&
    v.kills <= Number.MAX_SAFE_INTEGER
    ? { seconds: v.seconds, damage: v.damage, kills: v.kills }
    : null;
}
export function frontlineConfig(v) {
  return v &&
    frontlineById(v.operation) &&
    Object.hasOwn(heroes, v.hero) &&
    Object.hasOwn(frontlineRules, v.difficulty)
    ? {
        operation: v.operation,
        hero: v.hero,
        difficulty: v.difficulty,
        hub: v.hub === 'dark' ? 'dark' : 'light',
      }
    : null;
}
function cleanRun(v) {
  const config = frontlineConfig(v?.config),
    report = trace(v?.trace);
  return config &&
    report &&
    typeof v.id === 'string' &&
    /^[\w-]{1,64}$/.test(v.id) &&
    Number.isInteger(v.stage) &&
    v.stage >= 0 &&
    v.stage <= 3 &&
    Number.isInteger(v.defeats) &&
    v.defeats >= 0 &&
    v.defeats <= 9999
    ? { id: v.id, config, stage: v.stage, defeats: v.defeats, trace: report }
    : null;
}
export function readFrontlines(storage) {
  let raw;
  try {
    raw = JSON.parse(storage.getItem(frontlineKey) || 'null');
  } catch {}
  const value = { version: 1, run: null, records: {} };
  if (raw?.version !== 1) return value;
  value.run = cleanRun(raw.run);
  for (const o of frontlineOperations)
    for (const side of ['light', 'dark'])
      for (const d of Object.keys(frontlineRules)) {
        const key = `${o.id}:${side}:${d}`,
          r = raw.records?.[key];
        if (
          r &&
          finite(r.best, Number.MAX_SAFE_INTEGER) &&
          r.best > 0 &&
          Number.isInteger(r.clears) &&
          r.clears > 0
        )
          value.records[key] = { best: r.best, clears: Math.min(9999, r.clears) };
      }
  return value;
}
function write(storage, value) {
  if (storage === globalThis.localStorage) assertPlayerSession();
  storage.setItem(frontlineKey, JSON.stringify(value));
  return value.run;
}
export function beginFrontline(storage, config, id = crypto.randomUUID()) {
  const c = frontlineConfig(config);
  if (!c || typeof id !== 'string' || !id || !/^[\w-]{1,64}$/.test(id))
    throw Error('Choose a valid Frontline Assault setup.');
  const value = readFrontlines(storage);
  value.run = { id, config: c, stage: 0, defeats: 0, trace: { seconds: 0, kills: 0, damage: 0 } };
  return write(storage, value);
}
export function frontlineURL(run, auto = false) {
  return (
    'geonosis.html?' +
    new URLSearchParams({
      frontline: run.config.operation,
      ...(auto ? { autodeploy: '1' } : {}),
      frontlineRun: run.id,
      hero: run.config.hero,
      planet: frontlineById(run.config.operation).world,
      combatDifficulty: run.config.difficulty,
      hub: run.config.hub,
    })
  );
}
export function frontlineLaunch(params, storage) {
  if (
    !params.has('frontline') ||
    [
      'hunt',
      'arena',
      'practice',
      'expedition',
      'fleet',
      'lesson',
      'bossBattle',
      'chapter',
      'practiceChapter',
      'tutorial',
    ].some((k) => params.has(k))
  )
    return null;
  const r = readFrontlines(storage).run;
  if (
    !r ||
    r.stage === 3 ||
    r.id !== params.get('frontlineRun') ||
    r.config.operation !== params.get('frontline') ||
    r.config.hero !== params.get('hero') ||
    r.config.difficulty !== params.get('combatDifficulty') ||
    frontlineById(r.config.operation).world !== params.get('planet')
  )
    return null;
  return r;
}
// Only the next sector can settle. Failure preserves sector progress; stale tabs cannot rewrite it.
export function saveFrontline(storage, id, stage, report, { defeat = false, side } = {}) {
  const value = readFrontlines(storage),
    run = value.run,
    t = trace(report);
  if (
    !run ||
    run.id !== id ||
    run.stage === 3 ||
    !t ||
    !Number.isInteger(stage) ||
    stage < run.stage ||
    stage > Math.min(3, run.stage + 1) ||
    t.seconds < run.trace.seconds ||
    t.damage < run.trace.damage ||
    t.kills < run.trace.kills
  )
    throw Error('This frontline operation changed in another tab. Return to the war room.');
  if (stage === 3 && side !== sideFor(run.config.hero))
    throw Error('Choose a valid frontline faction.');
  run.stage = stage;
  run.trace = t;
  if (defeat) run.defeats = Math.min(9999, run.defeats + 1);
  if (stage === 3) {
    const key = `${run.config.operation}:${side}:${run.config.difficulty}`,
      old = value.records[key];
    value.records[key] = {
      best: Math.min(old?.best || Infinity, Math.max(0.1, t.seconds)),
      clears: Math.min(9999, (old?.clears || 0) + 1),
    };
  }
  return write(storage, value);
}
