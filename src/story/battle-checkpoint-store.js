import { validStoryField, validTempleAssault } from './story-field.js';
import { commandoVitals } from '../combat/commando-vitals.js';
import { assertPlayerSession } from './player-saves.js';
const storageKey = 'outer-rim-3d-checkpoint-v2';
const vector = (value) =>
  Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const finiteFields = (value, fields) => value && fields.every((key) => Number.isFinite(value[key]));
function validFoundry(value) {
  if (value === null || value === undefined) return true;
  return (
    ['assault', 'assembly', 'crossing', 'guardian', 'escape'].includes(value.stage) &&
    finiteFields(value, ['clock', 'charge', 'bridgeClock', 'extraction']) &&
    ['stopped', 'bridgeGone', 'vented'].every((k) => typeof value[k] === 'boolean') &&
    (!value.support ||
      (['relay', 'rescue', 'power'].every((k) => typeof value.support[k] === 'boolean') &&
        finiteFields(value.support, ['medicClock', 'powerHp'])))
  );
}
function validOperationFinale(value) {
  if (value === null || value === undefined) return true;
  if (['artillery', 'prisms', 'brakes'].includes(value.type))
    return (
      finiteFields(value, ['clock', 'completed']) &&
      value.clock >= 0 &&
      value.clock <= 150 &&
      Number.isInteger(value.completed) &&
      value.completed >= 0 &&
      value.completed <= 3 &&
      Array.isArray(value.turns) &&
      value.turns.length === 3 &&
      value.turns.every((v) => Number.isInteger(v) && v >= 0 && v < 4) &&
      Array.isArray(value.destroyed) &&
      value.destroyed.length <= 3 &&
      value.destroyed.every((v) => typeof v === 'boolean') &&
      (!value.strike ||
        (vector(value.strike.point) &&
          Number.isFinite(value.strike.remaining) &&
          value.strike.remaining >= 0 &&
          value.strike.remaining <= 1.2))
    );
  return (
    ['escort', 'network', 'demolition'].includes(value.type) &&
    Array.isArray(value.armed) &&
    value.armed.length === (value.type === 'escort' ? 0 : 3) &&
    value.armed.every((v) => typeof v === 'boolean') &&
    finiteFields(value, ['fuse', 'ambush']) &&
    value.fuse >= 0 &&
    value.fuse <= 150 &&
    Number.isInteger(value.ambush) &&
    value.ambush >= 0 &&
    value.ambush <= 2 &&
    (!value.escort ||
      (vector(value.escort.position) &&
        finiteFields(value.escort, ['hp', 'maxHp', 'distance']) &&
        value.escort.hp >= 0 &&
        value.escort.maxHp > 0 &&
        value.escort.hp <= value.escort.maxHp))
  );
}
function validCheckpoint(value) {
  return (
    validStoryField(value.fieldStory) &&
    (value.medicalPacks === undefined ||
      (Array.isArray(value.medicalPacks) &&
        value.medicalPacks.length <= 2 &&
        value.medicalPacks.every((id) => Number.isInteger(id) && id >= 0 && id < 2))) &&
    (value.commandos === undefined ||
      (Array.isArray(value.commandos) &&
        (value.commandos.length === 0 || !!commandoVitals(value.commandos, 1000)))) &&
    finiteFields(value, [
      'yaw',
      'elapsed',
      'operationStartedAt',
      'hp',
      'energy',
      'ammo',
      'kills',
      'uplinkHP',
      'defenceElapsed',
      'wave',
      'waveDelay',
    ]) &&
    validFoundry(value.foundry) &&
    (!value.squadOperation ||
      (Number.isInteger(value.squadOperation.stage) &&
        value.squadOperation.stage >= 0 &&
        value.squadOperation.stage <= 3 &&
        finiteFields(value.squadOperation, ['hold', 'rescued', 'wave']) &&
        validOperationFinale(value.squadOperation.finale) &&
        Array.isArray(value.squadOperation.captives) &&
        value.squadOperation.captives.length <= 2 &&
        value.squadOperation.captives.every(
          (c) => typeof c.joined === 'boolean' && vector(c.position)
        ))) &&
    (!value.ambient ||
      (Array.isArray(value.ambient) &&
        value.ambient.length <= 12 &&
        value.ambient.every((c) => typeof c.helped === 'boolean' && vector(c.position)))) &&
    (!value.aftermath ||
      (Array.isArray(value.aftermath) &&
        value.aftermath.length <= 72 &&
        value.aftermath.every((r) => vector(r.position)))) &&
    vector(value.position) &&
    value.position[1] >= 0 &&
    value.stats &&
    ['shots', 'hits', 'damageTaken', 'parries'].every((key) => Number.isFinite(value.stats[key])) &&
    Array.isArray(value.relays) &&
    value.relays.length === 3 &&
    value.relays.every((r) => typeof r.active === 'boolean' && Number.isFinite(r.progress)) &&
    Array.isArray(value.enemies) &&
    value.enemies.length <= 40 &&
    value.enemies.every(
      (e) => typeof e.kind === 'string' && vector(e.position) && finiteFields(e, ['hp', 'maxHp'])
    ) &&
    (!value.squadLosses ||
      (Array.isArray(value.squadLosses) &&
        value.squadLosses.length <= 16 &&
        value.squadLosses.every((id) => typeof id === 'string'))) &&
    Array.isArray(value.squad) &&
    value.squad.length <= 12 &&
    value.squad.every(
      (u) => vector(u.position) && Number.isFinite(u.hp) && typeof u.down === 'boolean'
    ) &&
    value.frontier &&
    Array.isArray(value.frontier.props) &&
    value.frontier.props.every((p) => typeof p.active === 'boolean' && Number.isFinite(p.hp)) &&
    finiteFields(value.frontier, ['support', 'launches']) &&
    value.sortie &&
    ['operations', 'escape'].includes(value.sortie.phase) &&
    finiteFields(value.sortie, ['clock', 'charge', 'boarding', 'opening', 'collapseClock']) &&
    value.reinforcements &&
    finiteFields(value.reinforcements, [
      'clock',
      'nextPatrol',
      'serial',
      'alarm',
      'suppressedUntil',
    ]) &&
    Array.isArray(value.reinforcements.queue) &&
    value.reinforcements.queue.length <= 40 &&
    value.reinforcements.queue.every(
      (q) => Number.isFinite(q.at) && typeof q.kind === 'string' && (!q.near || vector(q.near))
    ) &&
    value.objectives &&
    Number.isFinite(value.objectives.progress) &&
    typeof value.objectives.complete === 'boolean'
  );
}
export function latestBattleCheckpoint() {
  try {
    const record = JSON.parse(localStorage.getItem(storageKey) || 'null');
    return record?.version === 1 &&
      typeof record.key === 'string' &&
      typeof record.url === 'string' &&
      typeof record.title === 'string' &&
      /^geonosis\.html\?/.test(record.url) &&
      validCheckpoint(record.checkpoint)
      ? record
      : null;
  } catch {
    return null;
  }
}
export function readBattleCheckpoint(context, propCount) {
  const record = latestBattleCheckpoint();
  return record?.key === JSON.stringify(context) &&
    record.checkpoint.frontier.props.length === propCount &&
    (context.planet !== 'geonosis-foundry' || record.checkpoint.foundry) &&
    (context.chapter !== 'story-malgus-1' || validTempleAssault(record.checkpoint.fieldStory))
    ? record.checkpoint
    : null;
}
export function writeBattleCheckpoint(context, checkpoint, title, url) {
  try {
    assertPlayerSession();
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        version: 1,
        key: JSON.stringify(context),
        campaignId: context.campaignId,
        checkpoint,
        title,
        url,
        savedAt: Date.now(),
      })
    );
    return true;
  } catch {
    return false;
  }
}
export function clearBattleCheckpoint(context) {
  try {
    assertPlayerSession();
    if (latestBattleCheckpoint()?.key === JSON.stringify(context))
      localStorage.removeItem(storageKey);
  } catch {
    /* In-memory play remains available. */
  }
}

export function recordBattleSquadLoss(context, id) {
  try {
    assertPlayerSession();
    const record = latestBattleCheckpoint();
    if (!record || record.key !== JSON.stringify(context)) return;
    record.checkpoint.squadLosses = [
      ...new Set([...(record.checkpoint.squadLosses || []), id]),
    ].slice(-16);
    localStorage.setItem(storageKey, JSON.stringify(record));
  } catch {
    // The live encounter retains its casualties when browser storage is unavailable.
  }
}
