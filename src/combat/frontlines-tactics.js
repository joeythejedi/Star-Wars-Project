import { THREE } from '../world/geometry/frontlines-primitives.js';
const troops = new Set(['droid', 'heavy', 'security', 'sniper', 'umbaran', 'clone']);
export function createEnemyTactics(obstacles, api) {
  let serial = 0;
  function prepare(enemy) {
    enemy.tacticRole = ['cover', 'flank', 'advance'][serial++ % 3];
    enemy.tacticSide = serial % 2 ? -1 : 1;
    enemy.fireTeam = serial % 2;
    enemy.underFire = enemy.shaken = 0;
    enemy.tacticDelay = 0;
    enemy.coverAge = enemy.exposedTime = 0;
  }
  function hit(enemy) {
    enemy.underFire = 2.5;
    enemy.tacticDelay = 0;
  }
  function casualty(enemy, enemies) {
    for (const other of enemies)
      if (
        !other.dead &&
        !other.objectiveBoss &&
        other.root.position.distanceTo(enemy.root.position) < 12
      ) {
        other.shaken = 2.2;
        other.tacticDelay = 0;
      }
  }
  function coverFor(enemy, player) {
    const p = enemy.root.position;
    const candidates = obstacles.filter(
      (o) =>
        !o.disabled &&
        !o.ambient &&
        !o.relay &&
        o.h > 1.3 &&
        o.h < 5 &&
        (o.minY || 0) < 1 &&
        o.w < 8 &&
        o.d < 8 &&
        Math.hypot(o.x - p.x, o.z - p.z) < 14
    );
    for (const o of candidates.sort(
      (a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)
    )) {
      const direction = new THREE.Vector3(o.x - player.x, 0, o.z - player.z).normalize();
      const point = new THREE.Vector3(
        o.x + direction.x * (o.w + 1.6),
        0,
        o.z + direction.z * (o.d + 1.6)
      );
      if (api.safe(point) && !api.clear(point, player)) {
        const tangent = new THREE.Vector3(direction.z, 0, -direction.x).multiplyScalar(
          (Math.max(o.w, o.d) + 1.5) * enemy.tacticSide
        );
        const peek = point.clone().add(tangent);
        enemy.tacticPeek = api.safe(peek) ? peek : point.clone().sub(tangent);
        if (!api.safe(enemy.tacticPeek)) enemy.tacticPeek = point.clone();
        return point;
      }
    }
    return null;
  }
  function update(enemy, dt, player, time) {
    enemy.underFire = Math.max(0, (enemy.underFire || 0) - dt);
    enemy.shaken = Math.max(0, (enemy.shaken || 0) - dt);
    enemy.crouching = false;
    enemy.exposedTime = Math.max(0, (enemy.exposedTime || 0) - dt);
    enemy.coverAge = enemy.takingCover ? (enemy.coverAge || 0) + dt : 0;
    if (enemy.coverAge >= 4) {
      enemy.exposedTime = 3;
      enemy.coverAge = 0;
      enemy.tacticDelay = 0;
    }
    if (
      enemy.training ||
      enemy.objectiveBoss ||
      enemy.root.userData.flying ||
      !troops.has(enemy.kind)
    )
      return null;
    enemy.tacticDelay -= dt;
    const p = enemy.root.position,
      distance = p.distanceTo(player),
      wounded = enemy.hp < enemy.maxHp * 0.35;
    if (enemy.tacticDelay <= 0) {
      enemy.tacticDelay = 1.2;
      enemy.tacticGoal = null;
      enemy.tacticPeek = null;
      enemy.takingCover = false;
      if (
        enemy.exposedTime <= 0 &&
        (enemy.underFire > 0 || enemy.shaken > 0 || wounded || enemy.tacticRole === 'cover')
      )
        enemy.tacticGoal = coverFor(enemy, player);
      enemy.takingCover = !!enemy.tacticGoal;
      if (!enemy.tacticGoal && enemy.tacticRole === 'flank' && distance > 7 && distance < 30) {
        const toward = player.clone().sub(p).normalize();
        const point = p
          .clone()
          .add(new THREE.Vector3(toward.z, 0, -toward.x).multiplyScalar(6 * enemy.tacticSide))
          .addScaledVector(toward, 2);
        if (api.safe(point)) enemy.tacticGoal = point;
      }
      if (
        enemy.exposedTime <= 0 &&
        ((wounded && distance < 8) || (enemy.shaken > 0 && !enemy.tacticGoal))
      ) {
        const away = p.clone().sub(player).normalize().multiplyScalar(5).add(p);
        if (api.safe(away)) enemy.tacticGoal = away;
      }
    }
    if (enemy.exposedTime > 0)
      return {
        direction: distance > 7 ? api.direction(p, player) : new THREE.Vector3(),
        moving: distance > 7,
        canFire: true,
      };
    const goal = enemy.tacticGoal;
    if (!goal) {
      // Alternating teams bound forward while the other team provides covering fire.
      if (distance > 10 && distance < 30 && enemy.underFire <= 0) {
        const advancing = Math.floor(time / 4) % 2 === enemy.fireTeam;
        return {
          direction: advancing ? api.direction(p, player) : new THREE.Vector3(),
          moving: advancing,
          canFire: !advancing,
        };
      }
      return null;
    }
    const duck = enemy.underFire > 0 || (time + enemy.phase) % 2.8 < 1.3;
    const destination = enemy.takingCover && !duck && enemy.tacticPeek ? enemy.tacticPeek : goal;
    const settled = p.distanceTo(destination) < 1.2;
    enemy.crouching = enemy.takingCover && settled && duck;
    return {
      direction: settled ? new THREE.Vector3() : api.direction(p, destination),
      moving: !settled,
      canFire: !enemy.crouching,
    };
  }

  return { prepare, hit, casualty, update };
}
