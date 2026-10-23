import { THREE } from './frontlines-primitives.js';
import { createActor, animateActor } from './geonosis-actors.js';

const detachments = {
  yoda: ['41st rescue detachment', 'clone-trooper'],
  anakin: ['501st detachment', 'clone-trooper'],
  rex: ['501st fireteam', 'clone-trooper'],
  ahsoka: ['Republic escort', 'clone-trooper'],
  obiwan: ['212th detachment', 'clone-trooper'],
  plo: ['Wolfpack rescue team', 'clone-trooper'],
  padme: ['Senatorial security escort', 'clone-trooper'],
  grievous: ['Droid assault detail', 'droid'],
  dooku: ['Separatist security detail', 'droid'],
};
export function createSquad(scene, api) {
  const members = [];
  let order = 'follow',
    focus = null,
    hold = null,
    title = '',
    revive = 0,
    medicalClock = 0;
  const panel = document.getElementById('squad-panel');
  function formation(index, heading) {
    const right = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading)),
      forward = new THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading));
    return right
      .multiplyScalar([-3.5, 3.5, -5][index % 3])
      .addScaledVector(forward, [1.5, 1.5, -1][index % 3] - Math.floor(index / 3) * 3);
  }
  function reset(hero, enabled, companion = null, count = 3) {
    for (const unit of members) api.dispose(unit);
    members.length = 0;
    order = 'follow';
    focus = hold = null;
    revive = medicalClock = 0;
    panel.hidden = !enabled || !detachments[hero];
    if (panel.hidden) return;
    const [name, kind] = detachments[hero];
    title = name;
    for (let i = 0; i < count; i++) {
      const unit = createActor(i === 0 && companion ? companion : kind, scene);
      const point = api.arrival(api.player().clone().add(formation(i, api.heading())));
      unit.root.position.copy(point);
      Object.assign(unit, {
        ally: true,
        name:
          i === 0 && companion
            ? companion === 'rex'
              ? 'Captain Rex'
              : 'Anakin Skywalker'
            : `${kind === 'droid' ? 'Unit' : 'Trooper'} ${i + 1}`,
        hp: 90,
        maxHp: 90,
        cooldown: 0.5 + i * 0.3,
        down: false,
      });
      members.push(unit);
    }
    draw();
  }
  function command(code, target) {
    if (!members.length) return;
    if (code === 'Digit1') {
      order = 'follow';
      focus = null;
    } else if (code === 'Digit2') {
      order = 'hold';
      hold = api.player().clone();
      focus = null;
    } else if (code === 'Digit3') {
      if (!target) {
        api.notice('Aim at a visible enemy, then press 3');
        return;
      }
      order = 'focus';
      focus = target;
    } else return;
    api.notice(
      `SQUAD · ${order === 'follow' ? 'RALLY ON YOU' : order === 'hold' ? 'HOLD THIS POSITION' : 'FOCUS YOUR TARGET'}`
    );
    draw();
  }
  function harm(unit, damage) {
    if (unit.down) return;
    unit.hp = Math.max(0, unit.hp - damage);
    unit.stun = 0.15;
    if (!unit.hp) {
      unit.down = true;
      unit.body.rotation.x = 1.15;
    }
  }
  function draw() {
    panel.querySelector('strong').textContent = title;
    panel.querySelector('p').textContent =
      `1 Rally · 2 Hold · 3 Focus target · ${order.toUpperCase()}`;
    panel.querySelector('small').textContent = members
      .map((u) => `${u.name}: ${u.down ? 'DOWN' : Math.ceil(u.hp) + ' HP'}`)
      .join(' / ');
  }
  function update(dt, enemies, working, time) {
    if (!members.length) return '';
    const player = api.player();
    medicalClock = Math.max(0, medicalClock - dt);
    if (medicalClock === 0) {
      const medic = members.find((u) => !u.down && u.variant === 'clone-medic');
      if (medic) {
        let treated = false;
        for (const unit of members)
          if (
            !unit.down &&
            unit.hp < unit.maxHp &&
            unit.root.position.distanceTo(medic.root.position) < 8
          ) {
            unit.hp = Math.min(unit.maxHp, unit.hp + 18);
            treated = true;
          }
        if (medic.root.position.distanceTo(player) < 8) treated = api.heal?.(8) || treated;
        if (treated) {
          medicalClock = 10;
          api.notice('SQUAD MEDIC · FIELD TREATMENT');
        }
      }
    }
    if (focus?.dead) {
      focus = null;
      order = 'follow';
    }
    let nearbyDown = null;
    members.forEach((unit, i) => {
      const floor = api.floor?.(unit.root.position);
      if (floor !== undefined && (floor === null || unit.root.position.y > floor + 0.02)) {
        unit.fallVelocity = (unit.fallVelocity || 0) - dt * 19;
        unit.root.position.y += unit.fallVelocity * dt;
        if (floor !== null && unit.root.position.y < floor) {
          unit.root.position.y = floor;
          unit.fallVelocity = 0;
        }
        if (unit.root.position.y < -13) {
          unit.hp = 0;
          unit.down = true;
          unit.root.visible = false;
        }
      }
      unit.cooldown -= dt;
      unit.stun = Math.max(0, unit.stun - dt);
      if (unit.down) {
        if (unit.root.position.distanceTo(player) < 2.8) nearbyDown = unit;
        return;
      }
      const enemy =
        focus && !focus.dead
          ? focus
          : enemies
              .filter(
                (e) =>
                  !e.dead &&
                  e.root.position.distanceTo(unit.root.position) < 28 &&
                  api.clear(unit.root.position, e.root.position)
              )
              .sort(
                (a, b) =>
                  a.root.position.distanceToSquared(unit.root.position) -
                  b.root.position.distanceToSquared(unit.root.position)
              )[0];
      const anchor = order === 'hold' ? hold : player;
      let destination = anchor.clone().add(formation(i, api.heading()));
      if (order === 'focus' && enemy && unit.root.position.distanceTo(enemy.root.position) > 17)
        destination.copy(enemy.root.position).lerp(player, 0.35);
      if (unit.blade && enemy && order !== 'hold') destination.copy(enemy.root.position);
      const distance = unit.root.position.distanceTo(destination);
      let moving = 0;
      if (distance > 1.8 && unit.stun <= 0) {
        const direction = api.direction(unit.root.position, destination);
        const speed = distance > 12 ? 8.5 : 5.6;
        api.move(unit.root, direction.x * dt * speed, direction.z * dt * speed);
        unit.root.rotation.y = Math.atan2(-direction.x, -direction.z);
        moving = 1;
      }
      if (
        enemy &&
        (!api.canFire || api.canFire()) &&
        unit.cooldown <= 0 &&
        unit.stun <= 0 &&
        api.clear(unit.root.position, enemy.root.position)
      ) {
        const direction = enemy.root.position.clone().sub(unit.root.position);
        unit.root.rotation.y = Math.atan2(-direction.x, -direction.z);
        if (unit.blade) {
          if (direction.length() < 3.2) api.damage?.(enemy, 24);
        } else {
          api.fire(
            unit.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
            enemy.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
            true,
            unit.variant === 'clone-marksman' ? 16 : unit.variant === 'clone-heavy' ? 11 : 7
          );
        }
        unit.cooldown = (unit.variant === 'clone-marksman' ? 2.2 : 1.2) + i * 0.13;
        unit.firing = 0.15;
      }
      unit.firing = Math.max(0, (unit.firing || 0) - dt);
      animateActor(unit, time, moving, unit.firing / 0.15);
    });
    if (nearbyDown && working) {
      revive += dt;
      if (revive >= 2.5) {
        nearbyDown.hp = 45;
        nearbyDown.down = false;
        nearbyDown.body.rotation.x = 0;
        revive = 0;
        api.notice('SQUADMATE BACK IN THE FIGHT');
      }
    } else revive = 0;
    draw();
    return nearbyDown
      ? `Hold F · revive ${nearbyDown.name} · ${Math.floor((revive / 2.5) * 100)}%`
      : '';
  }
  return {
    members,
    enlist(unit) {
      if (members.includes(unit) || members.length >= 5) return false;
      const health =
        unit.variant === 'clone-heavy'
          ? 150
          : unit.variant === 'clone-medic' || unit.variant === 'clone-marksman'
            ? 80
            : 90;
      Object.assign(unit, { ally: true, hp: health, maxHp: health, cooldown: 0.5, down: false });
      unit.root.visible = true;
      unit.body.rotation.x = 0;
      members.push(unit);
      draw();
      return true;
    },
    recruit(kind, name, position) {
      const unit = createActor(kind, scene);
      unit.name = name;
      unit.root.position.copy(position);
      this.enlist(unit);
      return unit;
    },
    reset,
    command,
    harm,
    update,
    get order() {
      return order;
    },
    get active() {
      return members.length > 0;
    },
  };
}
