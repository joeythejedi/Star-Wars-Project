// The shared specialist owns timing and target identity; adapters own safe movement and guard.
const planarDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function beginHunterGrapple(enemy, api) {
  enemy.grappleCast = !enemy.grappleNextShot;
  enemy.grappleNextShot = !enemy.grappleNextShot;
  enemy.grappleTargetId = api.targetId;
  if (enemy.grappleCast) {
    enemy.castTime = 1.25;
    enemy.castDuration = 1.25;
    enemy.castKind = 'grapple';
  }
}
export function resolveHunterGrapple(enemy, api) {
  const target = enemy.castTarget;
  if (
    enemy.grappleTargetId !== api.targetId ||
    planarDistance(api.player, target) > 1.6 ||
    Math.abs(api.player.y - (target.y - 1.3)) > 1.1 ||
    planarDistance(api.player, enemy.root.position) > 25 ||
    !api.lineOfSight(enemy.castOrigin, api.player.clone().setY(api.player.y + 1.3))
  )
    return false;
  if (!api.grappleHit?.(8, enemy.root.position)) return false;
  enemy.grappleTime = 0.6;
  return true;
}
export function stepHunterGrapple(enemy, dt, api) {
  if (!(enemy.grappleTime > 0)) return;
  if (
    enemy.dead ||
    enemy.stun > 0 ||
    enemy.grappleTargetId !== api.targetId ||
    planarDistance(api.player, enemy.root.position) > 25 ||
    !api.lineOfSight(enemy.castOrigin, api.player.clone().setY(api.player.y + 1.3))
  ) {
    enemy.grappleTime = 0;
    return;
  }
  enemy.castTarget.copy(api.player).y += 1.3;
  const amount = Math.min(dt, enemy.grappleTime) * 5;
  const distance = planarDistance(api.player, enemy.root.position);
  if (distance > 3) api.tetherPlayer?.(enemy.root.position, Math.min(amount, distance - 3));
  enemy.grappleTime = Math.max(0, enemy.grappleTime - dt);
}
export function interruptHunterGrapple(enemy) {
  enemy.grappleTime = 0;
  if (enemy.grappleCable) enemy.grappleCable.visible = false;
}
