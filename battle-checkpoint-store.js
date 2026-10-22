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
function validCheckpoint(value) {
  return (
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
    Array.isArray(value.squad) &&
    value.squad.length <= 3 &&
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
    (context.planet !== 'geonosis-foundry' || record.checkpoint.foundry)
    ? record.checkpoint
    : null;
}
export function writeBattleCheckpoint(context, checkpoint, title, url) {
  try {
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
    if (latestBattleCheckpoint()?.key === JSON.stringify(context))
      localStorage.removeItem(storageKey);
  } catch {
    /* In-memory play remains available. */
  }
}
