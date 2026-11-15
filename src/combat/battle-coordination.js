import { isFieldHealer, treatmentCompatible } from './support-care.js';
import { THREE } from '../world/geometry/frontlines-primitives.js';

export function createBattleCoordination(api) {
  let next = 0;
  function update(enemies, player, time) {
    if (time < next) return;
    next = time + 0.65;
    const alive = enemies.filter(
      (e) => !e.dead && !e.objectiveBoss && !e.arenaGiant && !e.training && !e.root.userData.flying
    );
    alive.forEach((e) => {
      e.unitOrder = null;
    });
    const leaders = alive.filter(
      (e) => e.variant === 'commander' || e.variant === 'clone-commando'
    );
    for (const leader of leaders) {
      const wounded = leader.hp < leader.maxHp * 0.4;
      if (wounded && time >= (leader.retreatReady || 0)) {
        const away = leader.root.position.clone().sub(player).setY(0).normalize();
        const destination = leader.root.position.clone().addScaledVector(away, 7);
        leader.retreatPoint = api.safe(destination) ? destination : null;
        leader.retreatUntil = time + 5;
        leader.retreatReady = time + 18;
      }
      const retreating = wounded && time < leader.retreatUntil && leader.retreatPoint;
      const defenders = alive
        .filter(
          (e) =>
            e !== leader &&
            !isFieldHealer(e) &&
            e.hp > e.maxHp * 0.45 &&
            !e.unitOrder &&
            e.kind !== 'boss' &&
            e.root.position.distanceTo(leader.root.position) < 20
        )
        .sort(
          (a, b) =>
            a.root.position.distanceToSquared(leader.root.position) -
            b.root.position.distanceToSquared(leader.root.position)
        )
        .slice(0, 2);
      const toward = player.clone().sub(leader.root.position).setY(0).normalize();
      defenders.forEach((unit, i) => {
        const destination = leader.root.position
          .clone()
          .addScaledVector(toward, wounded ? 4 : 3)
          .add(new THREE.Vector3(toward.z, 0, -toward.x).multiplyScalar(i ? -3 : 3));
        if (api.safe(destination))
          unit.unitOrder = {
            point: destination,
            label: retreating ? 'COVERING RETREAT' : 'PROTECTING COMMANDER',
          };
      });
      if (retreating) leader.unitOrder = { point: leader.retreatPoint, label: 'FALLING BACK' };
    }
    const healers = alive.filter(isFieldHealer),
      appointments = new Map();
    for (const unit of alive) {
      if (isFieldHealer(unit) || unit.hp >= unit.maxHp * 0.5) continue;
      const healer = healers
        .filter(
          (h) =>
            treatmentCompatible(h, unit) &&
            Math.abs(h.root.position.y - unit.root.position.y) < 2.5 &&
            h.root.position.distanceTo(unit.root.position) < 18 &&
            (appointments.get(h) || 0) < 2
        )
        .sort(
          (a, b) =>
            a.root.position.distanceToSquared(unit.root.position) -
            b.root.position.distanceToSquared(unit.root.position)
        )[0];
      if (!healer) continue;
      if (time >= (unit.clinicReady || 0)) {
        unit.clinicUntil = time + 3.5;
        unit.clinicReady = time + 14;
      }
      if (time >= unit.clinicUntil) continue;
      const away = healer.root.position.clone().sub(player).setY(0).normalize();
      const side = new THREE.Vector3(away.z, 0, -away.x);
      const point = [
        healer.root.position.clone().addScaledVector(away, 2),
        healer.root.position.clone().addScaledVector(side, 2),
        healer.root.position.clone().addScaledVector(side, -2),
        healer.root.position.clone(),
      ].find(api.safe);
      if (!point) continue;
      appointments.set(healer, (appointments.get(healer) || 0) + 1);
      unit.unitOrder = {
        point,
        label: healer.variant === 'repair' ? 'WITHDRAWING FOR REPAIRS' : 'WITHDRAWING TO MEDIC',
        canFire: false,
      };
      if (!healer.unitOrder) {
        const retreat =
          healer.root.position.distanceTo(player) < 8
            ? healer.root.position.clone().addScaledVector(away, 4)
            : healer.root.position.clone();
        const safe = [retreat, healer.root.position.clone()].find(api.safe);
        if (safe) healer.unitOrder = { point: safe, label: 'TREATMENT POSITION', canFire: false };
      }
    }
    for (const unit of alive) {
      if (unit.kind === 'droideka' && !unit.rolling && unit.shield > 25) {
        const distance = unit.root.position.distanceTo(player);
        if (
          distance > 9 &&
          distance < 32 &&
          (!api.clear || api.clear(unit.root.position, player))
        ) {
          unit.unitOrder = { point: unit.root.position.clone(), label: 'LOCKING DOWN FIRE LANE' };
          const toward = player.clone().sub(unit.root.position).setY(0).normalize();
          const flankers = alive
            .filter(
              (e) =>
                !e.unitOrder &&
                e !== unit &&
                ['droid', 'security', 'clone', 'commando'].includes(e.kind) &&
                e.root.position.distanceTo(unit.root.position) < 14
            )
            .slice(0, 2);
          flankers.forEach((e, i) => {
            const point = unit.root.position
              .clone()
              .addScaledVector(toward, 6)
              .add(new THREE.Vector3(toward.z, 0, -toward.x).multiplyScalar(i ? -6 : 6));
            if (api.safe(point)) e.unitOrder = { point, label: 'FLANKING UNDER SHIELD COVER' };
          });
        }
      }
      if (unit.unitOrder || unit.hp > unit.maxHp * 0.25 || unit.kind === 'droideka') continue;
      const cover = alive
        .filter(
          (e) =>
            e !== unit &&
            (e.kind === 'heavy' || e.kind === 'droideka') &&
            e.root.position.distanceTo(unit.root.position) < 16
        )
        .sort(
          (a, b) =>
            a.root.position.distanceToSquared(unit.root.position) -
            b.root.position.distanceToSquared(unit.root.position)
        )[0];
      if (!cover) continue;
      if (time >= (unit.regroupReady || 0)) {
        unit.regroupUntil = time + 4;
        unit.regroupReady = time + 14;
      }
      if (time >= unit.regroupUntil) continue;
      const behind = cover.root.position
        .clone()
        .addScaledVector(cover.root.position.clone().sub(player).setY(0).normalize(), 3);
      if (api.safe(behind)) unit.unitOrder = { point: behind, label: 'REGROUPING BEHIND ARMOUR' };
    }
  }
  function directive(enemy) {
    const order = enemy.unitOrder;
    if (!order) return null;
    const settled = enemy.root.position.distanceTo(order.point) < 1.6;
    return {
      direction: settled ? new THREE.Vector3() : api.direction(enemy.root.position, order.point),
      moving: !settled,
      canFire: order.canFire !== false,
    };
  }
  return {
    update,
    directive,
    reset() {
      next = 0;
    },
  };
}
