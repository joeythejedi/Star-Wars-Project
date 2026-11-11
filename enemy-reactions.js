const infantry = new Set([
  'droid',
  'security',
  'heavy',
  'sniper',
  'rocket',
  'clone',
  'umbaran',
  'mandalorian',
  'commando',
]);
export function setEnemyReaction(enemy, kind, duration = 0.3) {
  enemy.reaction = { kind, duration, remaining: duration, side: -(enemy.impactSide || 1) };
}
export function reactToDamage(enemy, amount, options, source) {
  const blocked = options.blocked === true;
  setEnemyReaction(
    enemy,
    blocked ? 'blocked' : enemy.guardBroken > 0 ? 'stagger' : options.heavy ? 'knockback' : 'hit',
    blocked ? 0.24 : 0.36
  );
  if (source && enemy.root) {
    const direction = source
      .clone()
      .sub(enemy.root.position)
      .applyAxisAngle({ x: 0, y: 1, z: 0 }, -enemy.root.rotation.y);
    if (Math.abs(direction.x) > 0.1) enemy.reaction.side = direction.x > 0 ? 1 : -1;
    enemy.reaction.forward = direction.z > 0 ? 1 : -1;
  }
  if (blocked || enemy.objectiveBoss || !infantry.has(enemy.kind)) return;
  if (options.heavy && !enemy.forceMotion?.remaining) {
    const away = enemy.root.position.clone().sub(source).setY(0).normalize();
    enemy.forceMotion = { velocity: away.multiplyScalar(5), remaining: 0.2, allowFall: false };
  }
  if (!options.hitPoint) return;
  const point = enemy.root.worldToLocal(options.hitPoint.clone());
  if (point.y < 0.9) enemy.legDamage = (enemy.legDamage || 0) + amount;
  else if (point.y > 1.2 && point.y < 1.9 && Math.abs(point.x) > 0.25)
    enemy.armDamage = (enemy.armDamage || 0) + amount;
  enemy.legImpaired = (enemy.legDamage || 0) > enemy.maxHp * 0.22;
  enemy.armImpaired = (enemy.armDamage || 0) > enemy.maxHp * 0.22;
}
export function poseEnemyReaction(actor) {
  const reaction = actor.reaction;
  if (actor.armImpaired && actor.arms?.[1]) actor.arms[1].rotation.z -= 0.22;
  if (actor.legImpaired && actor.legs?.[0]) actor.legs[0].rotation.x *= 0.65;
  if (!reaction || reaction.remaining <= 0) return;
  const t = 1 - reaction.remaining / reaction.duration;
  const weight = Math.sin(t * Math.PI);
  if (reaction.kind === 'blocked') {
    if (actor.arms?.[1]) actor.arms[1].rotation.x -= weight * 0.28;
    actor.body.rotation.y += weight * reaction.side * 0.12;
  } else if (reaction.kind === 'stagger') {
    actor.body.rotation.x -= weight * 0.22;
    actor.arms?.forEach((arm, i) => (arm.rotation.z += weight * (i ? -0.5 : 0.5)));
    actor.knees?.forEach((knee) => (knee.rotation.x -= weight * 0.25));
  } else {
    actor.body.rotation.z += weight * reaction.side * 0.14;
    actor.body.rotation.x -=
      weight * (reaction.kind === 'knockback' ? 0.24 : 0.08) * (reaction.forward || 1);
  }
}
