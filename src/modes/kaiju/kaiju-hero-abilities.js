import { wreckingPoint, wreckingLift, wreckingImpact } from '../../combat/wrecking-charge.js';
import { beginRegrowth, pressureRegrowth, stepRegrowth } from '../../combat/gen-dai-regrowth.js';
import { recoveryRate } from '../../characters/runtime/hero-balance.js';
import { kaijuSceneryBlocksSegment } from './kaiju-obstacles.js';
import {
  syncAbilityFeedback,
  recordAbilityOutcome,
} from '../../characters/abilities/hero-ability-feedback.js';
import { heroAbilitySpecs } from '../../characters/definitions/hero-powers.js';
import { heroes } from '../../characters/definitions/hero-catalog.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function castKaijuHero(s, id, health, api) {
  const spec = heroAbilitySpecs[id],
    p = s.player;
  if (id === 'commandos' && s.commandos.every((hp) => hp > 0)) {
    api.notice(s, 'DELTA · ALL TROOPERS STANDING');
    return false;
  }
  if (id === 'barriss' && health.hp >= 180) {
    api.notice(s, 'TRIAGE · HEALTH ALREADY FULL');
    return false;
  }
  if (id === 'yoda' && health.hp >= 180) {
    api.notice(s, 'FORCE HEAL · HEALTH ALREADY FULL');
    return false;
  }
  const weak = api.weak(s);
  const reach = spec.range || spec.radius || 8;
  const forward = { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
  const inCone = (t) => {
    const d = dist(p, t);
    return (
      (id !== 'wrecker' || Math.hypot(t.x - p.x, (t.y || 1) - p.y - 2.25, t.z - p.z) <= 22) &&
      d <= reach &&
      (d < 0.1 || ((t.x - p.x) * forward.x + (t.z - p.z) * forward.z) / d > 0.45)
    );
  };
  const candidates = [
    ...s.minions.filter((m) => m.warning <= 0 && inCone(m)),
    ...(api.exposed(s) && inCone(weak) ? [weak] : []),
  ].sort((a, b) => dist(p, a) - dist(p, b));
  const aim = candidates[0];
  const at = { x: p.x, y: p.y + 1, z: p.z };
  const destination = aim
    ? { ...aim }
    : { x: p.x + forward.x * reach, y: 1, z: p.z + forward.z * reach };
  const a = {
    hero: id,
    ...spec,
    remaining: Math.max(
      spec.duration || 1.2,
      (spec.delay || 0) + ((spec.volleys || 1) - 1) * (spec.interval || 0.5) + 0.5
    ),
    elapsed: 0,
    clock: 0,
    origin: { ...at },
    target: destination,
    pending: spec.delay || 0,
    shots: spec.volleys || 1,
    phase: s.phase,
  };
  if (id === 'hunter') a.target = { ...at };
  if (spec.forward)
    a.origin = { x: p.x + forward.x * spec.forward, y: 1, z: p.z + forward.z * spec.forward };
  if (id === 'cody') {
    a.payloads = candidates.slice(0, 3).map((t) => ({ ...t }));
    a.payloadIndex = 0;
    a.shots = Math.max(1, a.payloads.length);
  }
  if (id === 'durge') a.regrowth = beginRegrowth(health.quiet < 2);
  s.heroAbility = a;
  s.abilityVisual = {
    id: ++s.serial,
    hero: id,
    yaw: p.yaw + Math.PI,
    origin: { x: p.x, y: p.y, z: p.z },
    target: destination,
    duration: Math.max(spec.kind === 'heal' ? 2.4 : 1.2, spec.duration || 0),
    elapsed: 0,
    radius: spec.radius || spec.range || 4,
  };
  if (id === 'wrecker') {
    a.origin = { x: p.x, y: p.y + 2.25, z: p.z };
    s.abilityVisual.rockPoint = { x: p.x, y: p.y + 1.2, z: p.z };
    s.abilityVisual.rockAge = 0;
  }
  if (spec.forward) s.abilityVisual.origin = { x: a.origin.x, y: 0, z: a.origin.z };
  if (id === 'vizsla') {
    p.blasterMode = !p.blasterMode;
    p.shot = 0;
  }
  if (id === 'commandos') s.commandos = s.commandos.map((hp) => (hp <= 0 ? 18 : hp));
  if (id === 'bokatan') p.vy = Math.max(p.vy, 10);
  if (id === 'barriss') {
    health.hp = Math.min(180, health.hp + 28);
    s.abilityVisual.target = { x: p.x, y: p.y, z: p.z };
  }
  if (id === 'yoda') health.hp = Math.min(180, health.hp + 36);
  if (spec.exert) health.hp = Math.max(1, health.hp - spec.exert);
  if (id === 'cadbane') {
    p.vy = 11;
    p.invulnerable = Math.max(p.invulnerable, 1);
  }
  if (id === 'ahsoka') {
    p.vy = Math.max(p.vy, 5);
    p.invulnerable = Math.max(p.invulnerable, 0.45);
    p.x += forward.x * 4.2;
    p.z += forward.z * 4.2;
  }
  if (id === 'grievous') p.shot = 0;
  const outcome = kaijuAbilityOutcome(s, a, api);
  if (['mark', 'premonition'].includes(a.kind))
    recordAbilityOutcome(s.abilityVisual, { success: !!aim, target: aim, reason: outcome });
  if (id === 'crosshair') {
    const targets = [...s.minions.filter((m) => m.warning <= 0), ...(api.exposed(s) ? [weak] : [])]
      .sort((x, y) => dist(p, x) - dist(p, y))
      .slice(0, 3);
    s.abilityVisual.shotTargets = targets.map((t) => ({ x: t.x, y: t.y || 1.2, z: t.z }));
    s.abilityVisual.shotElapsed = 0;
    let length = 0,
      previous = { x: p.x, y: p.y + 1.35, z: p.z };
    for (const target of s.abilityVisual.shotTargets) {
      length += Math.hypot(target.x - previous.x, target.y - previous.y, target.z - previous.z);
      previous = target;
    }
    s.abilityVisual.duration = Math.max(s.abilityVisual.duration, length / 150 + 0.15);
    for (const t of targets) api.hit(s, t.id, spec.damage);
  } else if (!spec.delay && (spec.damage || spec.stun)) damage(s, a, api);
  if (spec.kind === 'siphon') health.hp = Math.min(180, health.hp + (a.drained || 0));
  if (spec.volleys > 1 && !spec.delay) {
    a.shots--;
    a.pending = spec.interval;
    a.remaining = Math.max(a.remaining, spec.interval * spec.volleys + 0.1);
  }
  if (s.phase === a.phase && s.status === 'playing')
    api.notice(
      s,
      `${heroes[id].ability.toUpperCase()}${id === 'vizsla' ? (p.blasterMode ? ' · BLASTER EQUIPPED' : ' · DARKSABER EQUIPPED') : outcome ? ' · ' + outcome : ''}`
    );
  return true;
}
export function abilityTargetInReach(s, a, t) {
  if (a.kind === 'knife') {
    const dx = t.x - s.player.x,
      dz = t.z - s.player.z,
      d = Math.hypot(dx, dz);
    return (
      Math.hypot(dx, dz, (t.y || 1) - (s.player.y + 1)) <= 3.4 + Math.min(0.5, t.radius || 0) &&
      (d < 0.1 || (Math.sin(s.player.yaw) * dx + Math.cos(s.player.yaw) * dz) / d > 0.5)
    );
  }
  if (a.kind === 'probe') {
    const dx = t.x - s.player.x,
      dz = t.z - s.player.z,
      d = Math.hypot(dx, dz);
    return (
      Math.hypot(dx, dz, (t.y || 1) - (s.player.y + 2)) <= 18 &&
      (d < 0.1 || (Math.sin(s.player.yaw) * dx + Math.cos(s.player.yaw) * dz) / d > 0.45)
    );
  }
  const center = a.delay ? a.target : a.origin;
  const radius = a.radius || a.range || 8;
  const area = !!a.radius;
  if (a.delay)
    return (
      Math.hypot(t.x - a.target.x, t.z - a.target.z, (t.y || 1) - (a.target.y || 1)) <=
      (a.radius || 2) + (t.radius || 0)
    );
  if (area)
    return (
      Math.hypot(t.x - center.x, t.z - center.z, (t.y || 1) - center.y) <= radius + (t.radius || 0)
    );
  const dx = t.x - s.player.x,
    dz = t.z - s.player.z,
    d = Math.hypot(dx, dz);
  return (
    d <= radius &&
    (d < 0.1 || (Math.sin(s.player.yaw) * dx + Math.cos(s.player.yaw) * dz) / d > 0.45)
  );
}
export function kaijuAbilityOutcome(s, a, api) {
  if (!(a.damage > 0 || a.tick > 0 || ['mark', 'premonition'].includes(a.kind))) return '';
  const weak = api.weak(s);
  if (s.minions.some((m) => m.warning <= 0 && abilityTargetInReach(s, a, m)))
    return 'MINIONS IN REACH';
  if (api.exposed(s) && abilityTargetInReach(s, a, weak))
    return a.delay ? 'TARGET LOCKED' : 'WEAK POINT IN REACH';
  if (!api.exposed(s))
    return s.completed < s.beast.phases[s.phase].count
      ? 'ARMOUR CLOSED · COMPLETE THE PHASE COUNTERS'
      : 'ARMOUR CLOSED · WAIT FOR ATTACK RECOVERY';
  const distance = Math.hypot(weak.x - s.player.x, weak.z - s.player.z);
  return distance > (a.radius || a.range || 8) || !!a.radius
    ? 'OUT OF REACH · MOVE CLOSER OR USE PRIMARY FIRE'
    : 'FACE THE EXPOSED WEAK POINT';
}
function damage(s, a, api) {
  if (a.kind === 'siphon' && s.abilityVisual) s.abilityVisual.drainTargets = [];
  if (['shot', 'support'].includes(a.kind) && s.abilityVisual) {
    s.abilityVisual.shotTargets = [];
    s.abilityVisual.shotElapsed = 0;
    s.abilityVisual.origin = { x: s.player.x, y: s.player.y, z: s.player.z };
  }
  const trackShot = (t) => {
    if (a.kind === 'siphon' && s.abilityVisual)
      s.abilityVisual.drainTargets.push({ x: t.x, y: t.y || 1.2, z: t.z });
    if (['shot', 'support'].includes(a.kind) && s.abilityVisual) {
      if (!s.abilityVisual.shotTargets.length) s.abilityVisual.target = { x: t.x, y: t.y, z: t.z };
      s.abilityVisual.shotTargets.push({ x: t.x, y: t.y, z: t.z });
    }
  };
  const singleTarget = ['knife', 'probe'].includes(a.kind) || a.hero === 'hk47';
  const knifeTarget = singleTarget
    ? [...s.minions.filter((m) => m.warning <= 0), ...(api.exposed(s) ? [api.weak(s)] : [])]
        .filter(
          (t) =>
            abilityTargetInReach(s, a, t) &&
            !kaijuSceneryBlocksSegment(
              { x: s.player.x, y: s.player.y + 1.4, z: s.player.z },
              t,
              s.scenery
            )
        )
        .sort(
          (x, y) =>
            Number((a.hitTargets || []).includes(x.id)) -
              Number((a.hitTargets || []).includes(y.id)) || dist(s.player, x) - dist(s.player, y)
        )[0]?.id
    : null;
  if (a.hero === 'hk47' && knifeTarget) (a.hitTargets ??= []).push(knifeTarget);
  const eligible = (t) =>
    (a.kind !== 'demolition' || !kaijuSceneryBlocksSegment(a.target, t, s.scenery)) &&
    (!singleTarget || t.id === knifeTarget) &&
    abilityTargetInReach(s, a, t) &&
    (!(
      a.hero === 'hk47' ||
      ['support', 'lightning', 'recon', 'knife', 'probe', 'siphon'].includes(a.kind)
    ) ||
      !kaijuSceneryBlocksSegment(
        { x: s.player.x, y: s.player.y + 1.4, z: s.player.z },
        t,
        s.scenery
      ));
  for (const m of [...s.minions])
    if (m.warning <= 0 && eligible(m)) {
      trackShot(m);
      if (a.kind === 'probe' && s.abilityVisual) {
        s.abilityVisual.target = { ...m };
        s.abilityVisual.probePulseAt = s.abilityVisual.elapsed;
      }
      const before = m.hp;
      api.hit(s, m.id, a.damage || 0);
      if (m.hp < before) {
        a.connected = true;
        a.drained = (a.drained || 0) + Math.max(0, before - Math.max(0, m.hp));
      }
      if (m.hp > 0) {
        m.cooldown = Math.max(m.cooldown, a.stun || 0);
        m.windup = 0;
        if (['push', 'wave', 'storm'].includes(a.kind)) {
          const d = dist(m, s.player) || 1;
          m.x += ((m.x - s.player.x) / d) * 3;
          m.z += ((m.z - s.player.z) / d) * 3;
        }
        if (a.kind === 'pull') {
          const d = dist(m, s.player) || 1;
          m.x = s.player.x + ((m.x - s.player.x) / d) * 2.5;
          m.z = s.player.z + ((m.z - s.player.z) / d) * 2.5;
        }
      }
    }
  const weak = api.weak(s);
  if (a.damage > 0 && api.exposed(s) && eligible(weak)) {
    trackShot(weak);
    if (a.kind === 'probe' && s.abilityVisual) {
      s.abilityVisual.target = { ...weak };
      s.abilityVisual.probePulseAt = s.abilityVisual.elapsed;
    }
    const before = s.phaseHp,
      phase = s.phase;
    api.hit(
      s,
      'weak',
      a.hero === 'sidious' ? Math.min(a.damage || 0, s.maxPhaseHp * 0.25) : a.damage || 0
    );
    if (s.phase !== phase || s.phaseHp < before) {
      a.connected = true;
      a.drained = (a.drained || 0) + (s.phase !== phase ? before : Math.max(0, before - s.phaseHp));
    }
  }
  if (a.kind === 'premonition')
    for (const m of s.minions) if (eligible(m)) m.cooldown = Math.max(m.cooldown, 4);
}
export function updateKaijuHero(s, health, dt, input, api) {
  if (s.abilityVisual && !input.interact) {
    s.abilityVisual.elapsed += dt;
    if (s.abilityVisual.hero === 'barriss')
      s.abilityVisual.target = { x: s.player.x, y: s.player.y, z: s.player.z };
    if (s.abilityVisual.shotElapsed !== undefined) s.abilityVisual.shotElapsed += dt;
    if (
      ['spin', 'jet', 'hunt', 'focus', 'dash', 'heal', 'support', 'probe'].includes(
        heroAbilitySpecs[s.abilityVisual.hero].kind
      )
    )
      s.abilityVisual.origin = { x: s.player.x, y: s.player.y, z: s.player.z };
  }
  const a = s.heroAbility;
  if (
    s.abilityVisual &&
    a &&
    ['mark', 'premonition'].includes(a.kind) &&
    s.abilityVisual.outcome !== 'miss'
  ) {
    const target =
      a.target.id === 'weak'
        ? api.exposed(s)
          ? api.weak(s)
          : null
        : s.minions.find((m) => m.id === a.target.id && m.hp > 0);
    s.abilityVisual.targetVisible = !!target;
    if (target) s.abilityVisual.target = { x: target.x, y: target.y, z: target.z };
  }
  s.abilityFeedback = syncAbilityFeedback(s.abilityVisual, {
    position: s.player,
    active: a,
    hp: health.hp,
    maxHp: 180,
    moving: !!(input.x || input.z),
    working: !!input.interact,
  });
  if (!a || a.phase !== s.phase) {
    s.heroAbility = null;
    return;
  }
  if (input.interact) return;
  if (a.regrowth) a.regrowthHealing = stepRegrowth(a.regrowth, Math.min(dt, a.remaining));
  a.elapsed += dt;
  a.remaining -= dt;
  if (a.kind === 'jet') {
    if (a.hero === 'jango') s.player.vy = input.jump ? 6 : Math.max(s.player.vy, -1.8);
  }
  if (a.energy) health.energy = Math.min(100, health.energy + a.energy * dt);
  if (a.heal && a.hero !== 'yoda' && (!a.still || !(input.x || input.z)))
    health.hp = Math.min(
      180,
      health.hp +
        (a.hero === 'durge' ? recoveryRate('durge', 180) * a.regrowthHealing : a.heal * dt)
    );
  if (a.kind === 'support') {
    a.clock += Math.min(dt, Math.max(0, a.remaining + dt));
    while (a.clock >= 0.65) {
      a.clock -= 0.65;
      damage(s, { ...a, damage: 28 }, api);
    }
  }
  if (a.tick && a.kind !== 'support') {
    a.clock += dt;
    while (a.clock >= 0.5) {
      a.clock -= 0.5;
      damage(s, { ...a, damage: a.tick }, api);
    }
  }
  if (a.hero === 'wrecker' && a.shots <= 0 && s.abilityVisual)
    s.abilityVisual.rockAge = wreckingImpact + Math.max(0, a.elapsed - a.impactAt);
  if (a.hero === 'wrecker' && a.shots > 0) {
    if (a.elapsed < wreckingLift) a.origin = { x: s.player.x, y: s.player.y + 2.25, z: s.player.z };
    const point = wreckingPoint(a.origin, a.target, a.elapsed);
    if (a.elapsed < wreckingLift) point.y -= 1.05 * (1 - a.elapsed / wreckingLift);
    if (
      a.elapsed > wreckingLift &&
      a.point &&
      kaijuSceneryBlocksSegment(a.point, point, s.scenery)
    ) {
      a.target = { ...a.point };
      a.pending = 0.00001;
    }
    a.point = point;
    if (s.abilityVisual) {
      s.abilityVisual.rockPoint = point;
      s.abilityVisual.rockAge = a.elapsed;
      s.abilityVisual.rockHit = false;
    }
  }
  if (a.pending > 0) {
    a.pending -= dt;
    if (a.pending <= 0) {
      if (a.payloads?.[a.payloadIndex]) a.target = a.payloads[a.payloadIndex++];
      const outcome = kaijuAbilityOutcome(s, a, api);
      damage(s, a, api);
      if (outcome && s.phase === a.phase && s.status === 'playing')
        api.notice(s, `${heroes[a.hero].ability.toUpperCase()} · ${outcome}`);
      if (a.hero === 'wrecker' && s.abilityVisual) {
        a.impactAt = a.elapsed;
        s.abilityVisual.rockHit = true;
        s.abilityVisual.rockPoint = { ...a.target };
        s.abilityVisual.rockAge = wreckingImpact;
      }
      if (['rocket', 'grenade', 'demolition'].includes(a.kind))
        s.effects.push({
          ...a.target,
          type: 'ability-impact',
          radius: a.radius || 3,
          life: 0.5,
          total: 0.5,
          color: a.hero === 'padme' ? '#8fdfff' : '#ffb15d',
        });
      a.shots--;
      if (a.shots > 0) a.pending = a.interval || 0.5;
      else if (a.delay) a.remaining = Math.min(a.remaining, 0.5);
    }
  }
  if (a.remaining <= 0) s.heroAbility = null;
}
export function kaijuHeroDamageScale(s, target) {
  const a = s.heroAbility;
  return a &&
    !s.holdingF &&
    a.phase === s.phase &&
    (a.hero !== 'wolffe' || (a.target?.id && a.target.id === target?.id))
    ? a.boost || 1
    : 1;
}
export function kaijuHeroHurt(s, amount) {
  const a = s.heroAbility;
  if (a?.hero !== 'durge' || a.phase !== s.phase) return false;
  if (pressureRegrowth(a.regrowth, amount, 180)) {
    s.heroAbility = null;
    if (s.abilityVisual?.hero === 'durge') {
      s.abilityVisual.regrowthBroken = true;
      s.abilityVisual.duration = Math.min(s.abilityVisual.duration, s.abilityVisual.elapsed + 0.8);
    }
    return true;
  }
  return false;
}
export function kaijuHeroMitigation(s, amount) {
  const a = s.heroAbility;
  if (!a || s.holdingF || a.phase !== s.phase) return amount;
  if (a.radius && dist(s.player, a.origin) > a.radius) return amount;
  if (a.reserve) {
    const absorbed = Math.min(amount, a.reserve);
    a.reserve -= absorbed;
    return amount - absorbed;
  }
  return amount * (a.mitigation ?? 1);
}
export function kaijuHeroSpeed(s) {
  const a = s.heroAbility;
  return a && !s.holdingF ? a.speed || 1 : 1;
}
