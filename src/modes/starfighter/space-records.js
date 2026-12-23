import { spaceOperations, spaceOperation } from './space-content.js';
import { assertPlayerSession } from '../../story/player-saves.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
import { spaceRules, spaceCraft, wingOrders } from './space-combat.js';
export const spaceKey = 'outer-rim-space-operations-v1';
const validNumber = (n) => Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER;
export function spaceConfig(c) {
  return c &&
    Object.hasOwn(spaceRules, c.difficulty) &&
    Object.hasOwn(spaceCraft, c.craft) &&
    Object.hasOwn(heroes, c.hero) &&
    ['light', 'dark'].includes(c.hub) &&
    spaceOperation(c.operation || 'rishi')
    ? {
        difficulty: c.difficulty,
        ...(wingOrders.includes(c.wingman) ? { wingman: c.wingman } : {}),
        craft: c.craft,
        hero: c.hero,
        hub: c.hub,
        operation: c.operation || 'rishi',
      }
    : null;
}
function cleanRun(r) {
  const c = spaceConfig(r?.config);
  return c &&
    /^[\w-]{1,64}$/.test(r.id) &&
    typeof r.id === 'string' &&
    Number.isInteger(r.stage) &&
    r.stage >= 0 &&
    r.stage <= 3 &&
    Number.isInteger(r.losses) &&
    r.losses >= 0 &&
    r.losses < 10000 &&
    validNumber(r.seconds) &&
    validNumber(r.kills) &&
    Number.isInteger(r.kills)
    ? {
        id: r.id,
        config: c,
        stage: r.stage,
        losses: r.losses,
        seconds: r.seconds,
        kills: r.kills,
        attempt: typeof r.attempt === 'string' && /^[\w-]{1,64}$/.test(r.attempt) ? r.attempt : '',
      }
    : null;
}
export function readSpaceOperations(storage) {
  let raw;
  try {
    raw = JSON.parse(storage.getItem(spaceKey) || 'null');
  } catch {}
  const d = { version: 1, run: null, records: {} };
  if (raw?.version !== 1) return d;
  d.run = cleanRun(raw.run);
  for (const operation of spaceOperations)
    for (const side of ['light', 'dark'])
      for (const craft of Object.keys(spaceCraft))
        for (const difficulty of Object.keys(spaceRules)) {
          const key = spaceRecordKey({ hub: side, craft, difficulty, operation: operation.id }),
            r = raw.records?.[key];
          if (r && validNumber(r.best) && r.best > 0 && Number.isInteger(r.clears) && r.clears > 0)
            d.records[key] = { best: r.best, clears: Math.min(9999, r.clears) };
        }
  return d;
}
function write(storage, data) {
  if (storage === globalThis.localStorage) assertPlayerSession();
  storage.setItem(spaceKey, JSON.stringify(data));
  return data.run;
}
export function beginSpaceOperation(storage, config, id = crypto.randomUUID()) {
  const c = spaceConfig(config);
  if (!c || typeof id !== 'string' || !/^[\w-]{1,64}$/.test(id))
    throw Error('Choose a valid space-operation setup.');
  const d = readSpaceOperations(storage);
  d.run = { id, config: c, stage: 0, losses: 0, seconds: 0, kills: 0, attempt: '' };
  return write(storage, d);
}
export function spaceURL(r, auto = false) {
  return 'space.html?' + new URLSearchParams({ run: r.id, ...(auto ? { autodeploy: '1' } : {}) });
}
export function spaceLaunch(storage, params) {
  const r = readSpaceOperations(storage).run;
  return r && r.id === params.get('run') && r.stage < 3 ? r : null;
}
export function claimSpaceOperation(storage, id, attempt = crypto.randomUUID()) {
  const d = readSpaceOperations(storage);
  if (
    !d.run ||
    d.run.id !== id ||
    d.run.stage === 3 ||
    typeof attempt !== 'string' ||
    !/^[\w-]{1,64}$/.test(attempt)
  )
    throw Error('This operation is unavailable. Return to its station.');
  d.run.attempt = attempt;
  return write(storage, d);
}
export function saveSpaceStage(
  storage,
  id,
  stage,
  seconds,
  kills,
  { defeat = false, attempt } = {}
) {
  const d = readSpaceOperations(storage),
    r = d.run;
  if (
    !r ||
    r.id !== id ||
    !attempt ||
    r.attempt !== attempt ||
    r.stage === 3 ||
    !Number.isInteger(stage) ||
    stage < r.stage ||
    stage > r.stage + 1 ||
    !validNumber(seconds) ||
    !Number.isInteger(kills) ||
    !validNumber(kills) ||
    seconds < r.seconds ||
    kills < r.kills ||
    (defeat && stage !== r.stage)
  )
    throw Error('This space operation changed in another tab. Return to its station.');
  const advanced = stage > r.stage;
  r.stage = stage;
  r.seconds = seconds;
  r.kills = kills;
  if (defeat) r.losses = Math.min(9999, r.losses + 1);
  if (advanced && stage === 3) {
    const key = spaceRecordKey(r.config),
      old = d.records[key];
    d.records[key] = {
      clears: Math.min(9999, (old?.clears || 0) + 1),
      best: Math.min(old?.best || Infinity, Math.max(0.001, seconds)),
    };
  }
  return write(storage, d);
}

export function spaceRecordKey(config) {
  const legacy = `${config.hub}:${config.craft}:${config.difficulty}`;
  return !config.operation || config.operation === 'rishi'
    ? legacy
    : `${config.operation}:${legacy}`;
}
