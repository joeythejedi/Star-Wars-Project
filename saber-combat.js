import { setEnemyReaction } from './enemy-reactions.js';
import { THREE, mesh } from './frontlines-primitives.js';

const meleeKinds = new Set(['boss', 'commando', 'grievous']);
export function createSaberCombat(api) {
  let posture = 100,
    recovery = 0,
    direction = 'high',
    chain = 0,
    chainWindow = 0,
    lockout = 0;
  const panel = document.createElement('aside');
  panel.className = 'saber-state';
  panel.hidden = true;
  panel.innerHTML =
    '<strong>LIGHTSABER STANCE</strong><progress max="100" value="100"></progress><small></small>';
  document.getElementById('hud').append(panel);
  const bar = panel.querySelector('progress'),
    hint = panel.querySelector('small');
  function reset() {
    posture = 100;
    recovery = chain = chainWindow = lockout = 0;
    direction = 'high';
  }
  function step(dt, actor, guarding) {
    recovery = Math.max(0, recovery - dt);
    chainWindow = Math.max(0, chainWindow - dt);
    lockout = Math.max(0, lockout - dt);
    if (!chainWindow) chain = 0;
    if (!recovery) posture = Math.min(100, posture + dt * (guarding ? 5 : 18));
    panel.hidden = !actor.blade;
    if (!panel.hidden) {
      bar.value = posture;
      hint.textContent =
        lockout > 0
          ? 'GUARD BROKEN · CREATE DISTANCE'
          : `GUARD ${direction.toUpperCase()} · Q heavy strike · ${chain ? `CHAIN ${chain}/3` : 'LEFT CLICK light strike'}`;
    }
  }
  function mouse(dx, dy) {
    if (Math.hypot(dx, dy) < 3) return;
    direction = Math.abs(dy) > Math.abs(dx) ? 'high' : dx < 0 ? 'left' : 'right';
  }
  function begin(heavy) {
    const cost = heavy ? 22 : 5;
    if (lockout > 0 || posture < cost) {
      api.notice('STANCE EXHAUSTED · CREATE DISTANCE');
      return null;
    }
    posture -= cost;
    recovery = 0.35;
    chain = heavy ? 0 : (chain % 3) + 1;
    chainWindow = 1.1;
    return {
      heavy,
      chain,
      duration: heavy ? 0.72 : 0.38,
      impactAt: heavy ? 0.31 : 0.23,
      multiplier: heavy ? 1.65 : 1 + (chain - 1) * 0.12,
      guardDamage: heavy ? 60 : chain === 3 ? 28 : 18,
      reach: heavy ? 3.5 : 3.1,
      arc: heavy ? 0.4 : 0.15,
    };
  }
  function attackerAt(source) {
    return api.enemies().find((e) => !e.dead && e.root.position.distanceTo(source) < 1.6);
  }
  function defend(amount, source, window) {
    const enemy = attackerAt(source),
      melee = enemy && meleeKinds.has(enemy.kind) && source.distanceTo(api.player()) < 5;
    const required = enemy?.strikeSide || 'high';
    const perfect = window > 0 && (!melee || direction === required);
    const cost = perfect ? 0 : amount * (melee && direction !== required ? 1.6 : 0.75);
    posture = Math.max(0, posture - cost);
    recovery = 2;
    if (perfect) {
      posture = Math.min(100, posture + 14);
      if (enemy) {
        enemy.guard = Math.max(0, (enemy.guard ?? 100) - 32);
        enemy.guardRecovery = 3;
        if (enemy.guard <= 0) breakGuard(enemy);
      }
    }
    if (posture <= 0) {
      lockout = 1.6;
      api.actor().guardBroken = 1.6;
      api.notice('GUARD BROKEN · MOVE OUT');
      return { broken: true, perfect: false };
    }
    if (melee && !perfect && window > 0 && direction !== required)
      api.notice(`MATCH THE ${required.toUpperCase()} GUARD TO PARRY`);
    return { broken: false, perfect };
  }
  function breakGuard(enemy) {
    setEnemyReaction(enemy, 'stagger', 0.7);
    enemy.guard = 0;
    enemy.guardBroken = 2.8;
    enemy.guardRecovery = 3.5;
    enemy.stun = 1.2;
    enemy.recovery = 2.8;
    enemy.duelGuard = false;
    enemy.meleeWindup = 0;
    enemy.castTime = 0;
    enemy.castLock = false;
    api.pulse(enemy.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), '#ffe0a2', 1.8);
    api.notice('ENEMY GUARD BROKEN · STRIKE NOW');
  }
  function damage(enemy, strike, amount) {
    enemy.lastGuardedStrike = false;
    if (!meleeKinds.has(enemy.kind)) return amount;
    const toward = api.player().clone().sub(enemy.root.position).normalize(),
      facing = new THREE.Vector3(
        -Math.sin(enemy.root.rotation.y),
        0,
        -Math.cos(enemy.root.rotation.y)
      );
    if (enemy.guardBroken > 0) return amount * 1.35;
    if ((enemy.meleeWindup || enemy.castTime || 0) > 0 || facing.dot(toward) < 0.2) return amount;
    enemy.guard = Math.max(0, (enemy.guard ?? 100) - strike.guardDamage);
    enemy.maxGuard = 100;
    enemy.guardRecovery = 2;
    if (enemy.guard <= 0) {
      breakGuard(enemy);
      return amount * 0.9;
    }
    enemy.lastGuardedStrike = true;
    api.notice(
      strike.heavy ? 'HEAVY STRIKE · GUARD DAMAGED' : 'STAFF GUARD · USE A HEAVY STRIKE OR FLANK'
    );
    api.pulse(enemy.root.position.clone().add(new THREE.Vector3(0, 1.6, 0)), '#d7c5ff', 0.7);
    return amount * (strike.heavy ? 0.4 : 0.12);
  }
  function updateEnemy(enemy, dt, ctx) {
    if (!meleeKinds.has(enemy.kind)) return;
    enemy.maxGuard = 100;
    enemy.guard ??= 100;
    if (enemy.variant) {
      if (enemy.guardBroken > 0) {
        enemy.duelGuard = false;
        enemy.castLock = false;
        return;
      }
      if (enemy.castTime > 0)
        enemy.strikeSide =
          enemy.castKind === 'overhead' ? 'high' : enemy.attackCycle % 2 ? 'left' : 'right';
      return;
    }
    enemy.saberManaged = true;
    if (enemy.guardBroken > 0 || enemy.stun > 0) {
      enemy.castLock = false;
      return;
    }
    if (enemy.meleeWindup > 0) {
      enemy.meleeWindup -= dt;
      enemy.castLock = true;
      enemy.duelGuard = false;
      if (enemy.meleeWindup <= 0) {
        enemy.castLock = false;
        const range = enemy.root.position.distanceTo(ctx.player);
        const slam = enemy.foundryBoss && enemy.phaseTwo && enemy.strikeSide === 'high';
        if (slam) {
          ctx.pulse(enemy.root.position.clone(), '#d6a4ff', 5.5);
          if (
            range < 5.5 &&
            ctx.player.y < enemy.root.position.y + 0.9 &&
            api.clear(enemy.root.position, ctx.player)
          )
            ctx.harm(26, enemy.root.position, true);
        }
        if (
          !slam &&
          range < 3.7 &&
          api.clear(enemy.root.position, ctx.player) &&
          ctx.player.distanceTo(enemy.meleeTarget) < 2.3
        )
          ctx.harm(enemy.foundryBoss ? 28 : 19, enemy.root.position);
        enemy.cooldown = enemy.foundryBoss && enemy.hp < enemy.maxHp * 0.5 ? 0.65 : 1.05;
        enemy.recovery = 0.55;
      }
      return;
    }
    enemy.recovery = Math.max(0, (enemy.recovery || 0) - dt);
    enemy.duelGuard = enemy.recovery <= 0;
    if (
      enemy.cooldown <= 0 &&
      enemy.root.position.distanceTo(ctx.player) < 3.8 &&
      enemy.recovery <= 0
    ) {
      enemy.meleeCycle = (enemy.meleeCycle || 0) + 1;
      enemy.strikeSide = ['left', 'right', 'high'][enemy.meleeCycle % 3];
      enemy.meleeWindup = enemy.strikeSide === 'high' ? 1.05 : 0.72;
      const slam = enemy.foundryBoss && enemy.phaseTwo && enemy.strikeSide === 'high';
      if (slam) enemy.meleeWindup = 1.25;
      enemy.attackTell = slam
        ? 'GROUND SLAM · JUMP'
        : `${enemy.strikeSide.toUpperCase()} STAFF STRIKE`;
      enemy.meleeTarget = ctx.player.clone();
      enemy.castLock = true;
      api.notice(
        `${enemy.foundryBoss ? 'FURNACE GUARDIAN' : 'MELEE ATTACK'} · ${slam ? 'GROUND SLAM · JUMP' : `${enemy.strikeSide.toUpperCase()} PARRY`}`
      );
      const ring = mesh(
        new THREE.TorusGeometry(slam ? 5.5 : 1.4, 0.035, 5, 32),
        new THREE.MeshBasicMaterial({ color: '#d6a4ff', transparent: true }),
        api.scene,
        enemy.root.position.x,
        enemy.root.position.y + 0.1,
        enemy.root.position.z
      );
      ring.rotation.x = Math.PI / 2;
      api.effect({
        mesh: ring,
        life: enemy.meleeWindup,
        max: enemy.meleeWindup,
        size: 1,
        warning: true,
      });
    }
  }
  function pose(actor, remaining, strike, guarding) {
    poseSaber(actor, remaining, strike, guarding, direction);
  }

  return {
    chipGuard(enemy, amount) {
      if (enemy.guardBroken > 0) return;
      enemy.guard = Math.max(0, (enemy.guard ?? 100) - amount);
      enemy.guardRecovery = 2;
      if (enemy.guard <= 0) breakGuard(enemy);
    },
    reset,
    step,
    mouse,
    begin,
    defend,
    damage,
    updateEnemy,
    pose,
    get posture() {
      return posture;
    },
    get direction() {
      return direction;
    },
    get canGuard() {
      return lockout <= 0;
    },
  };
}

export function poseSaber(actor, remaining, strike, guarding, direction = 'high') {
  if (!actor.blade) return;
  if (guarding) {
    actor.arms[1].rotation.z = direction === 'left' ? 0.55 : direction === 'right' ? -0.7 : -0.1;
    actor.weapon.rotation.y = direction === 'left' ? -1.1 : direction === 'right' ? 1.1 : 0;
    actor.weapon.rotation.x = direction === 'high' ? -0.7 : 0.2;
  }
  if (strike && remaining > 0 && !guarding) {
    const t = Math.max(0, Math.min(1, 1 - remaining / strike.duration));
    const smooth = (v) => {
      v = Math.max(0, Math.min(1, v));
      return v * v * (3 - 2 * v);
    };
    const windup = smooth(t / 0.38);
    const cut = smooth((t - 0.38) / 0.25);
    const recover = smooth((t - 0.68) / 0.32);
    const side = strike.chain === 2 ? -1 : 1;
    const overhead = strike.heavy || strike.chain === 3;
    const arc = (windup * -0.65 + cut * 1.55) * (1 - recover);
    actor.arms[1].rotation.x = overhead ? 0.8 + windup * 0.9 - cut * 0.7 : 1.0;
    actor.arms[1].rotation.z = overhead ? -0.15 : arc * side;
    actor.elbows?.forEach((e) => (e.rotation.x = -0.3 - windup * 0.25));
    actor.weapon.rotation.y = overhead ? 0 : arc * side * 1.5;
    actor.weapon.rotation.x = overhead ? -1.45 * windup + cut * 2.3 - recover * 0.65 : -0.25;
    actor.body.rotation.y = overhead ? arc * 0.12 : arc * side * 0.38;
    if (actor.offhand) {
      actor.arms[0].rotation.x = overhead ? actor.arms[1].rotation.x * 0.8 : 1.0;
      actor.arms[0].rotation.z = -actor.arms[1].rotation.z * 0.85;
      actor.offhand.rotation.y = -actor.weapon.rotation.y;
    }
  }
}
