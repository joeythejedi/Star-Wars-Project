const machines = new Set([
  'droid',
  'security',
  'heavy',
  'sniper',
  'rocket',
  'commando',
  'droideka',
  'spider',
  'stap',
  'probe',
  'grievous',
]);
export function triageTarget(caster, allies, clear, health = caster) {
  const origin = caster.root.position,
    candidates = [];
  if (
    Number.isFinite(health.hp) &&
    Number.isFinite(health.maxHp) &&
    health.hp > 0 &&
    health.hp < health.maxHp
  )
    candidates.push({ unit: caster, self: true, hp: health.hp, maxHp: health.maxHp, down: false });
  for (const unit of allies) {
    if (
      unit === caster ||
      unit.dead ||
      machines.has(unit.kind) ||
      !unit.root ||
      !Number.isFinite(unit.hp) ||
      !Number.isFinite(unit.maxHp) ||
      unit.maxHp <= 0 ||
      unit.hp >= unit.maxHp ||
      (unit.down ? !(unit.bleedout > 0) : unit.hp <= 0) ||
      unit.root.position.distanceTo(origin) > 10 ||
      !clear(origin, unit.root.position)
    )
      continue;
    candidates.push({ unit, self: false, hp: unit.hp, maxHp: unit.maxHp, down: !!unit.down });
  }
  candidates.sort(
    (a, b) =>
      Number(b.down) - Number(a.down) ||
      a.hp / a.maxHp - b.hp / b.maxHp ||
      a.unit.root.position.distanceTo(origin) - b.unit.root.position.distanceTo(origin)
  );
  const target = candidates[0];
  return target
    ? {
        ...target,
        amount: target.down
          ? Math.min(35, target.maxHp * 0.45)
          : Math.min(
              target.maxHp - target.hp,
              target.maxHp * (target.self ? 0.24 : 0.35),
              target.self ? 28 : 35
            ),
      }
    : null;
}
export function applyAllyTriage(target) {
  if (
    !target ||
    target.self ||
    target.unit.dead ||
    target.amount <= 0 ||
    (target.unit.down && !(target.unit.bleedout > 0))
  )
    return 0;
  const unit = target.unit,
    before = unit.hp;
  unit.hp = Math.min(unit.maxHp, unit.hp + target.amount);
  if (unit.down && unit.hp > 0) {
    unit.down = unit.reviving = false;
    unit.bleedout = 0;
    unit.reviveProgress = 0;
  }
  return unit.hp - before;
}
