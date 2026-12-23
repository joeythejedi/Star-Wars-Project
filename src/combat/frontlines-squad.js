import { identifyFriendly } from '../ui/friendly-identification.js';
import { cloneWarsLightIds } from '../characters/definitions/clone-wars-roster.js';
import { casualtyMarker, squadRules } from '../story/squad-casualties.js';
import { THREE } from '../world/geometry/frontlines-primitives.js';
import { createActor, animateActor } from '../characters/models/shared-character-actors.js';

const detachments = {
  ...Object.fromEntries(
    cloneWarsLightIds.map((id) => [
      id,
      [
        id === 'cody'
          ? '212th basin team'
          : id === 'wolffe'
            ? 'Wolfpack relief team'
            : id === 'echo'
              ? 'Clone Force 99 support team'
              : 'Republic relief detachment',
        'clone-trooper',
      ],
    ])
  ),
  tarfful: ['Kashyyyk relief detachment', 'clone-trooper'],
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
    reviveTarget = null,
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
    reviveTarget = null;
    medicalClock = 0;
    panel.hidden = !enabled || !detachments[hero];
    if (panel.hidden) return;
    const [name, kind] = detachments[hero];
    title = name;
    const rules = squadRules[api.difficulty?.()] || squadRules.hard;
    for (let i = 0; i < Math.min(count, rules.count); i++) {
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
        squadId: `initial-${i}`,
        hp: 90 * rules.health,
        maxHp: 90 * rules.health,
        damageScale: rules.damage,
        dead: false,
        bleedout: 5,
        reviveProgress: 0,
        cooldown: 0.5 + i * 0.3,
        down: false,
      });
      identifyFriendly(unit);
      unit.casualtyMarker = casualtyMarker(unit);
      unit.casualtyMarker.update();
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
    } else if (code === 'Digit4') {
      order = 'flank';
      focus = target || null;
    } else if (code === 'Digit3') {
      if (!target) {
        api.notice('Aim at a visible enemy, then press 3');
        return;
      }
      order = 'focus';
      focus = target;
    } else return;
    api.notice(
      `SQUAD · ${order === 'follow' ? 'RALLY ON YOU' : order === 'hold' ? 'HOLD THIS POSITION' : order === 'flank' ? 'FLANK THE TARGET' : 'FOCUS YOUR TARGET'}`
    );
    draw();
  }
  function lose(unit) {
    if (unit.dead) return;
    unit.hp = 0;
    unit.down = unit.dead = true;
    unit.reviving = false;
    unit.bleedout = 0;
    unit.body.rotation.x = 1.45;
    unit.casualtyMarker?.update();
    api.casualty?.(unit);
    api.notice(`${unit.name.toUpperCase()} · LOST`);
  }
  function harm(unit, damage) {
    if (unit.down) return;
    unit.hp = Math.max(0, unit.hp - damage);
    unit.stun = 0.15;
    if (!unit.hp) {
      unit.down = true;
      unit.bleedout = 5;
      unit.reviveProgress = 0;
      unit.body.rotation.x = 1.15;
    }
  }
  function draw() {
    panel.querySelector('strong').textContent = title;
    panel.querySelector('p').textContent =
      ['Rally', 'Hold', 'Focus', 'Flank', 'Wheel']
        .map((label, i) => {
          const code = i === 4 ? 'KeyJ' : 'Digit' + (i + 1);
          return (api.key?.(code) || (i === 4 ? 'J' : i + 1)) + ' ' + label;
        })
        .join(' · ') +
      ' · ' +
      order.toUpperCase();
    panel.querySelector('small').textContent = members
      .map(
        (u) =>
          `${u.name}: ${u.dead ? 'LOST' : u.down ? `DOWN ${u.bleedout.toFixed(1)}s` : Math.ceil(u.hp) + ' HP'}`
      )
      .join(' / ');
  }
  function update(dt, enemies, working, time) {
    if (!members.length) return '';
    const player = api.player();
    for (const unit of members) unit.friendlyTag?.update(player);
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
    const nearbyDown = members
      .filter(
        (u) =>
          u.down &&
          !u.dead &&
          u.root.visible &&
          u.root.position.distanceTo(player) < 2.8 &&
          api.clear(player, u.root.position)
      )
      .sort(
        (a, b) =>
          a.root.position.distanceToSquared(player) - b.root.position.distanceToSquared(player)
      )[0];
    if (reviveTarget !== nearbyDown) {
      if (reviveTarget) reviveTarget.reviveProgress = 0;
      reviveTarget = nearbyDown || null;
    }
    members.forEach((unit, i) => {
      if (unit.dead) return;
      const floor = api.floor?.(unit.root.position);
      if (floor !== undefined && (floor === null || unit.root.position.y > floor + 0.02)) {
        unit.fallVelocity = (unit.fallVelocity || 0) - dt * 19;
        unit.root.position.y += unit.fallVelocity * dt;
        if (floor !== null && unit.root.position.y < floor) {
          unit.root.position.y = floor;
          unit.fallVelocity = 0;
        }
        if (unit.root.position.y < -13) {
          lose(unit);
          unit.root.visible = false;
          return;
        }
      }
      unit.cooldown -= dt;
      unit.stun = Math.max(0, unit.stun - dt);
      if (unit.down) {
        unit.reviving = unit === nearbyDown && working;
        if (!unit.reviving) {
          unit.reviveProgress = 0;
          unit.bleedout = Math.max(0, unit.bleedout - dt);
          if (!unit.bleedout) lose(unit);
        } else {
          unit.reviveProgress += dt;
          if (unit.reviveProgress >= 2.5) {
            unit.hp = unit.maxHp * 0.5;
            unit.down = unit.reviving = false;
            unit.body.rotation.x = 0;
            unit.reviveProgress = 0;
            api.notice('SQUADMATE BACK IN THE FIGHT');
          }
        }
        unit.casualtyMarker?.update();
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
      if (order === 'flank' && enemy) {
        const offset = enemy.root.position.clone().sub(player);
        offset.y = 0;
        offset.normalize();
        destination.copy(enemy.root.position).lerp(player, 0.2);
        const lateral = i % 2 ? 7 : -7;
        destination.x += offset.z * lateral;
        destination.z -= offset.x * lateral;
      }
      if (
        unit.blade &&
        enemy &&
        order !== 'hold' &&
        (order !== 'flank' || unit.root.position.distanceTo(enemy.root.position) < 9)
      )
        destination.copy(enemy.root.position);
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
          if (direction.length() < 3.2) api.damage?.(enemy, 24 * unit.damageScale);
        } else {
          api.fire(
            unit.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
            enemy.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
            true,
            (unit.variant === 'clone-marksman' ? 16 : unit.variant === 'clone-heavy' ? 11 : 7) *
              unit.damageScale
          );
        }
        unit.cooldown = (unit.variant === 'clone-marksman' ? 2.2 : 1.2) + i * 0.13;
        unit.firing = 0.15;
      }
      unit.firing = Math.max(0, (unit.firing || 0) - dt);
      animateActor(unit, time, moving, unit.firing / 0.15);
    });
    draw();
    return nearbyDown && nearbyDown.down && !nearbyDown.dead
      ? `Hold F · revive ${nearbyDown.name} · ${Math.max(0, 2.5 - nearbyDown.reviveProgress).toFixed(1)}s · ${Math.floor((nearbyDown.reviveProgress / 2.5) * 100)}%`
      : '';
  }

  return {
    members,
    enlist(unit, restoring = false) {
      if (!restoring && api.losses?.().includes(`rescued:${unit.name}`)) return false;
      if (members.includes(unit) || members.filter((u) => !u.dead).length >= 5) return false;
      const health =
        unit.variant === 'clone-heavy'
          ? 150
          : unit.variant === 'clone-medic' || unit.variant === 'clone-marksman'
            ? 80
            : 90;
      const rules = squadRules[api.difficulty?.()] || squadRules.hard;
      Object.assign(unit, {
        ally: true,
        squadId: `rescued:${unit.name}`,
        hp: health * rules.health,
        maxHp: health * rules.health,
        damageScale: rules.damage,
        cooldown: 0.5,
        down: false,
        dead: false,
        bleedout: 5,
        reviveProgress: 0,
      });
      identifyFriendly(unit);
      unit.casualtyMarker = casualtyMarker(unit);
      unit.casualtyMarker.update();
      unit.root.visible = true;
      unit.body.rotation.x = 0;
      members.push(unit);
      draw();
      return true;
    },
    recruit(kind, name, position, restoring = false) {
      const unit = createActor(kind, scene);
      unit.name = name;
      unit.root.position.copy(position);
      if (!this.enlist(unit, restoring)) {
        api.dispose(unit);
        return null;
      }
      return unit;
    },
    restoreMember(unit, data, losses = []) {
      unit.squadId = data.squadId || unit.squadId;
      unit.maxHp = Number.isFinite(data.maxHp) ? Math.min(unit.maxHp, data.maxHp) : unit.maxHp;
      unit.hp = Math.min(unit.maxHp, data.hp);
      unit.down = data.down;
      unit.bleedout = Number.isFinite(data.bleedout) ? Math.max(0, Math.min(5, data.bleedout)) : 5;
      unit.reviveProgress = 0;
      unit.reviving = false;
      unit.dead = !!data.dead || losses.includes(unit.squadId);
      if (unit.dead) {
        unit.hp = 0;
        unit.down = true;
        unit.bleedout = 0;
      }
      unit.body.rotation.x = unit.down ? 1.15 : 0;
      unit.root.position.fromArray(data.position);
      unit.casualtyMarker?.update();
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
