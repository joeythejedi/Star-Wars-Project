import { heroAbilitySpecs } from '../../characters/definitions/hero-powers.js';
import { baseEnemyCombat } from '../../combat/base-enemy-rules.js';
// The same specialist and rival controllers run in both modes. Here their rendering
// callbacks become bounded snapshot events; no renderer, canvas or DOM is constructed.
import * as THREE from '../../../vendor/three/three.module.js';
import { enemyVariants } from '../../combat/enemy-catalog.js';
import { stepEnemyVariant, variantAttack } from '../../combat/frontlines-variants.js';
import { prepareDuel, stepDuel } from '../boss-battle/boss-battle-ai.js';
export function headlessEnemy(e) {
  if (e.npc) return e.npc;
  const root = new THREE.Group(),
    body = new THREE.Group(),
    weapon = new THREE.Group();
  root.add(body);
  body.add(weapon);
  const n = {
    root,
    body,
    weapon,
    arms: [],
    legs: [],
    elbows: [],
    kind: e.kind,
    variant: enemyVariants[e.kind] ? e.kind : null,
    name: e.name,
    hp: e.hp,
    maxHp: e.maxHp,
    shield: e.kind === 'droideka' ? 90 : 0,
    shieldDelay: 0,
    dead: false,
    stun: 0,
    cooldown: 3,
    tacticClock: 2,
    castTime: 0,
    stanceTime: 0,
    recovery: 0,
    rallied: 0,
    firing: 0,
    phase: 1,
    burstRemaining: 0,
    cloneShield: { visible: false },
    jetFlames: [],
    energy: 100,
  };
  if (e.hero === 'vizsla') {
    n.darksaber = weapon;
    n.darksaberBlade = null;
    n.vizslaBlaster = new THREE.Group();
    body.add(n.vizslaBlaster);
  }
  if (e.type === 'hero') {
    prepareDuel(n, e.hero);
    n.hp = e.hp;
    n.maxHp = e.maxHp;
  }
  const cfg = enemyVariants[e.kind];
  if (cfg) {
    if (cfg.role === 'vanguard') n.shield = 60;
    n.kind = e.kind.startsWith('clone-') ? 'clone' : cfg.base || e.kind;
    n.stopRange = cfg.stopRange;
    n.fireRange = cfg.fireRange;
    n.variantSpeed = cfg.speed;
    n.faction = e.kind.startsWith('clone') ? 'republic' : 'separatist';
  }
  e.npc = n;
  return n;
}
export function stepSharedEnemy(s, e, dt, api) {
  const target = [...s.players, ...s.companions]
    .filter((p) => p.hp > 0 && !p.dead && !p.down)
    .sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0];
  if (!target) return;
  const n = headlessEnemy(e),
    previousCast = n.castTime || 0,
    config = enemyVariants[e.kind] || {};
  for (const other of s.enemies) {
    const a = headlessEnemy(other);
    a.hp = other.hp;
    a.maxHp = other.maxHp;
    a.dead = other.dead;
    a.root.position.set(other.x, other.y, other.z);
  }
  if (e.hero === 'commandos' && !n.deltaSquad) {
    n.deltaSquad = Array.from({ length: 3 }, (_, i) => {
      const unit = api.spawn('clone-commando', { x: e.x + (i - 1) * 2, z: e.z + 3 });
      if (unit) {
        unit.name = ['Fixer', 'Scorch', 'Sev'][i];
        unit.hp = unit.maxHp = 18;
        unit.deltaOwner = e.id;
      }
      return unit;
    }).filter(Boolean);
  }
  n.root.rotation.y = e.yaw || 0;
  n.shield = e.shield ?? n.shield;
  n.stun = e.stun || 0;
  n.cooldown = Math.max(0, n.cooldown - dt);
  if (n.kind !== 'clone') n.firing = Math.max(0, (n.firing || 0) - dt);
  n.rallied = Math.max(0, n.rallied - dt);
  const player = new THREE.Vector3(target.x, target.y, target.z),
    direction = player.clone().sub(n.root.position),
    distance = direction.length();
  direction.normalize();
  const fire = (origin, aim, friendly, amount = 11) => {
    const delta = aim.clone().sub(origin).normalize(),
      b = api.shoot(e, {
        origin: { x: origin.x, y: origin.y - 1.5, z: origin.z },
        target: { x: aim.x, y: aim.y - 1.1, z: aim.z },
        speed: 32,
        damage: amount,
        color: config.colour || '#ff7759',
      });
    if (!b) return null;
    return {
      direction: delta,
      set life(v) {
        b.life = v;
      },
      set style(v) {
        b.style = v;
      },
      get speed() {
        return Math.hypot(b.vx, b.vy, b.vz);
      },
      set speed(v) {
        b.vx = delta.x * v;
        b.vy = delta.y * v;
        b.vz = delta.z * v;
      },
      set unblockable(v) {
        b.unblockable = v;
      },
      set deflectable(v) {
        b.deflectable = v;
      },
      mesh: {
        geometry: { dispose() {} },
        material: {
          color: {
            set(v) {
              b.color = v;
            },
          },
        },
        quaternion: { setFromUnitVectors() {} },
        scale: {
          multiplyScalar(v) {
            b.radius *= v;
          },
        },
      },
    };
  };
  const context = {
    player,
    targetId: target.id,
    grappleHit: (amount) =>
      api.hurt(target, amount, e, false, true) && target.hp > 0 && !target.down,
    tetherPlayer: (from, amount) => {
      const dx = from.x - target.x,
        dz = from.z - target.z,
        d = Math.hypot(dx, dz) || 1;
      api.move(target, (dx / d) * amount, (dz / d) * amount);
    },
    distance,
    direction,
    time: s.time,
    difficulty: s.config.difficulty === 'normal' ? 'medium' : s.config.difficulty,
    random: s.random,
    playerAttacking: target.attack > 0,
    vector: (x, y, z) => new THREE.Vector3(x, y, z),
    lineOfSight: (a, b) =>
      api.clear({ x: a.x, y: a.y - 1.5, z: a.z }, { x: b.x, y: b.y - 1.5, z: b.z }),
    fire,
    move(root, x, z) {
      const p = { x: root.position.x, y: root.position.y, z: root.position.z };
      api.move(p, x, z);
      root.position.set(p.x, p.y, p.z);
    },
    harm: (amount, from, unblockable) => api.hurt(target, amount, e, unblockable),
    pulse: (point, color, radius) => api.emit('blast', e, { ...point, color, radius }),
    notice() {},
    scene: { add() {} },
    effects: {
      push(effect) {
        effect.mesh?.traverse((o) => {
          o.geometry?.dispose();
          if (o.material)
            for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose?.();
        });
        return 0;
      },
    },
    enemies: s.enemies.map(headlessEnemy),
    spawnBatch: (point) => {
      if (e.hero === 'commandos') {
        for (const unit of n.deltaSquad || []) {
          unit.dead = false;
          unit.hp = unit.maxHp = 18;
          if (unit.npc) {
            unit.npc.dead = false;
            unit.npc.hp = 18;
          }
        }
      } else if (!s.enemies.some((x) => x.temporaryBatch && !x.dead)) {
        for (let i = 0; i < 4; i++) {
          const unit = api.spawn('clone-commando', { x: point.x + (i - 1.5) * 2, z: point.z + 3 });
          if (unit) {
            unit.name = ['Hunter', 'Wrecker', 'Tech', 'Crosshair'][i];
            unit.supportLife = 5;
            unit.temporaryBatch = true;
            unit.hp = unit.maxHp = 65;
          }
        }
      }
    },
    supportCount: () => s.enemies.filter((x) => x.bossSupport && !x.dead).length,
    spawn: (x, z, kind) => {
      const unit = api.spawn(kind, { x, z });
      return unit ? headlessEnemy(unit) : null;
    },
    safeLanding: (point) => point.setY(0),
    displacePlayer: (from, amount) => {
      const x = from.x - target.x,
        z = from.z - target.z,
        d = Math.hypot(x, z) || 1;
      api.move(target, (x / d) * amount, (z / d) * amount);
    },
    beam: (from, to, color) =>
      api.emit('beam', e, { x: from.x, y: from.y, z: from.z, tx: to.x, ty: to.y, tz: to.z, color }),
    warning: (point, radius, life = 1, color = '#ffcf7b') =>
      api.emit('warning', e, { x: point.x, y: point.y, z: point.z, radius, life, color }),
    explosion: (point) => api.emit('blast', e, { ...point, radius: 4, color: '#ffad59' }),
    dangers: () => [],
  };
  if (e.stun > 0 || e.choked > 0) {
    if (config.grapple) {
      n.grappleTime = 0;
      n.castTime = 0;
      n.castLock = false;
      e.windup = 0;
      e.grappleTime = 0;
    }
    return;
  }
  if (e.type === 'hero') stepDuel(n, dt, context);
  else {
    stepEnemyVariant(n, dt, context);
    const common = baseEnemyCombat(n.kind, n.rolling),
      melee = common.melee || ['duelist', 'sentinel', 'guardian'].includes(config.role);
    n.reloadClock = Math.max(0, (n.reloadClock || 0) - dt);
    if (!n.reloadClock && n.magazine === 0) n.magazine = 6;
    if (n.kind === 'droideka') {
      n.shieldDelay = Math.max(0, (n.shieldDelay || 0) - dt);
      n.rolling = distance > (e.kind === 'sniper-droideka' ? 38 : 15);
      if (n.rolling) {
        n.shield = 0;
        n.shieldDelay = Math.max(0.8, n.shieldDelay);
        n.cooldown = Math.max(0.8, n.cooldown);
      } else if (!n.shieldDelay) n.shield = Math.min(90, n.shield + 35 * dt);
    }
    if (n.telegraph > 0) {
      n.telegraph -= dt;
      if (n.telegraph <= 0) {
        if (player.distanceTo(n.targetPoint) < 3.5)
          context.harm(n.kind === 'rocket' ? 32 : 24, n.targetPoint, true);
        context.pulse(n.targetPoint, '#fa7d47', 3);
      }
    }
    const desired = config.stopRange ?? (melee ? 2.5 : common.stopRange),
      speed = config.speed ?? baseEnemyCombat(n.kind, n.rolling).speed;
    if (!n.castLock && distance > desired) api.navigate(e, target, speed, dt);
    n.root.position.x = e.x;
    n.root.position.z = e.z;
    n.root.rotation.y = Math.atan2(-(target.x - e.x), -(target.z - e.z));
    if (
      !n.castLock &&
      !n.rolling &&
      !n.reloadClock &&
      n.castTime <= 0 &&
      n.cooldown <= 0 &&
      distance < (config.fireRange ?? common.fireRange) &&
      api.clear(n.root.position, player)
    ) {
      const origin = n.root.position.clone().add(new THREE.Vector3(0, 1.7, 0)),
        aim = player.clone().add(new THREE.Vector3(0, 1.3, 0));
      if (!variantAttack(n, origin, aim, context)) {
        if (!n.variant && common.standard && !n.attackPrimed) {
          n.attackPrimed = true;
          n.cooldown = common.windup;
          n.lockedAim = aim.clone();
          context.warning(player, 0.5, common.windup);
        } else {
          if (!n.variant && common.standard) {
            n.attackPrimed = false;
            aim.copy(n.lockedAim);
          }
          if (common.artillery) {
            n.targetPoint = player.clone();
            n.targetPoint.y = 0;
            n.telegraph = 1.25;
            n.cooldown = 4;
            context.warning(n.targetPoint, 3.5, 1.25);
          } else if (melee) {
            context.harm(common.damage, n.root.position);
            n.cooldown = common.interval;
            n.firing = 0.2;
            api.emit('swing', e, { color: '#da8dff' });
          } else {
            if (common.twin)
              for (const sign of [-1, 1])
                fire(
                  origin
                    .clone()
                    .add(
                      new THREE.Vector3(
                        Math.cos(n.root.rotation.y) * sign * 0.73,
                        0,
                        -Math.sin(n.root.rotation.y) * sign * 0.73
                      )
                    ),
                  aim,
                  false,
                  common.damage
                );
            else fire(origin, aim, false, config.damage || common.damage);
            if (!n.variant && common.standard) {
              n.magazine = (n.magazine ?? 6) - 1;
              if (!n.magazine) n.reloadClock = 2.6;
            }
            n.cooldown = config.interval || common.interval;
          }
        }
      }
    }
  }
  if (e.type === 'troop' && previousCast <= 0 && n.castTime > 0 && n.castTarget)
    api.emit('warning', e, {
      x: n.castTarget.x,
      y: 0,
      z: n.castTarget.z,
      radius: n.castRadius || 2,
      life: n.castTime,
      color: '#ffcf7b',
    });
  for (const other of s.enemies) {
    if (other.npc) {
      other.hp = other.npc.hp;
      other.dead = other.npc.dead;
    }
  }
  e.x = n.root.position.x;
  e.y = n.root.position.y;
  e.z = n.root.position.z;
  e.yaw = n.root.rotation.y;
  e.shield = n.shield;
  e.rolling = !!n.rolling;
  e.energy = 100;
  e.blasterMode = !!n.blasterMode;
  e.guard = !!n.duelGuard;
  e.soresu = e.hero === 'obiwan' ? n.duelBuff || 0 : 0;
  e.signature =
    n.duelBuff > 0 && ['malgus', 'bastila', 'quigon', 'sifodyas', 'marr'].includes(e.hero)
      ? { mitigation: heroAbilitySpecs[e.hero].mitigation }
      : null;
  if (config.grapple) {
    e.grappleTime = n.grappleTime || 0;
    e.grappleCast = !!n.grappleCast;
  }
  e.windup = n.castTime || 0;
  e.attack = n.presentationShot || n.firing || 0;
  e.attackAge = (n.castDuration || 0) - e.windup;
  e.castKind = n.castKind;
  e.castDuration = n.castDuration;
  e.castRadius = n.castRadius;
  e.duelCycle = n.duelCycle;
  e.castTarget = n.castTarget ? { x: n.castTarget.x, y: n.castTarget.y, z: n.castTarget.z } : null;
  e.signatureKind = n.castKind;
  e.phase = n.phaseTwo ? 1 : 0;
}
