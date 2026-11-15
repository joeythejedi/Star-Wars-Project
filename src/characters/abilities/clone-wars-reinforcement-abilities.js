import { createWreckingCharge } from '../../combat/wrecking-charge.js';
import { beginRegrowth, pressureRegrowth, stepRegrowth } from '../../combat/gen-dai-regrowth.js';
import { createEngineeringProbe } from '../../combat/engineering-probe.js';
import { recoveryRate } from '../runtime/hero-balance.js';
// Additional archive signatures use the same resource gate and interaction lock as the original set.
export function createReinforcementAbilities(api) {
  const probe = createEngineeringProbe(api);
  const wrecking = createWreckingCharge(api);
  let rockets = [];
  let knife = null;
  let buff = null,
    volley = null,
    beacon = null,
    marked = null,
    previousPosition = null;
  const p = () => api.actor().root.position;
  const isBoss = (e) => e.objectiveBoss || e.kind === 'boss' || e.variant?.startsWith('boss-');
  const visible = (e, origin = p()) => !e.dead && api.clear(origin, e.root.position);
  function cone(range, cos = 0.45) {
    return api
      .enemies()
      .filter((e) => {
        const dx = e.root.position.x - p().x,
          dz = e.root.position.z - p().z,
          d = Math.hypot(dx, dz);
        return (
          visible(e) &&
          d <= range &&
          (d < 0.1 || (dx * -Math.sin(api.yaw()) + dz * -Math.cos(api.yaw())) / d >= cos)
        );
      })
      .sort((a, b) => a.root.position.distanceTo(p()) - b.root.position.distanceTo(p()));
  }
  function hit(e, n, stun = 0) {
    api.damage(e, n, { noStagger: isBoss(e) });
    if (stun && !isBoss(e) && !e.dead) e.stun = Math.max(e.stun || 0, stun);
  }
  function shot(kind) {
    const targets = cone(kind === 'gallia' ? 11 : 16, kind === 'gallia' ? 0.4 : 0.6);
    if (kind === 'hondo') api.aimedShot?.(targets.slice(0, 2).map((e) => e.root.position.clone()));
    for (const e of targets.slice(0, kind === 'hondo' ? 2 : targets.length)) {
      hit(e, kind === 'gallia' ? 45 : 40, kind === 'gallia' ? 0.45 : 0);
      api.pulse(e.root.position.clone(), kind === 'gallia' ? '#82ceff' : '#efc279', 1.2);
    }
    if (kind === 'hondo') api.gunfire(p().clone());
  }
  const ids = new Set([
    'wrecker',
    'tech',
    'barriss',
    'hunter',
    'fives',
    'quinlan',
    'gallia',
    'saesee',
    'wolffe',
    'echo',
    'krell',
    'hondo',
    'bossk',
    'tambor',
    'poggle',
    'crosshair',
    'commandos',
    'durge',
    'bokatan',
  ]);
  return {
    activate(id) {
      if (!ids.has(id)) return false;
      if (id === 'wrecker') {
        wrecking.activate();
        return true;
      }
      if (id === 'tech') {
        probe.activate();
        return true;
      }
      if (id === 'barriss') {
        const result = api.triage?.();
        api.feedback?.(result || { success: false, reason: 'NO WOUNDED ALLY IN REACH' });
        api.notice(result ? `FIELD TRIAGE · ${result.name}` : 'NO WOUNDED ALLY IN REACH');
        return true;
      }
      if (id === 'hunter') {
        const target = cone(3.2, 0.5)[0];
        const delta = target ? p().clone().sub(target.root.position) : null;
        const yaw = target?.root.rotation?.y || 0;
        const behind =
          delta &&
          (-Math.sin(yaw) * delta.x - Math.cos(yaw) * delta.z) /
            (Math.hypot(delta.x, delta.z) || 1) <
            -0.35;
        knife = { target, damage: behind && !isBoss(target) ? 150 : 80, time: 0.55, pending: 0.22 };
        api.feedback?.({
          success: !!target,
          target: target?.root.position,
          reason: 'KNIFE · MOVE CLOSE AND FACE A FOE',
        });
        api.notice(
          target
            ? behind
              ? 'AMBUSH KNIFE · REAR STRIKE'
              : 'AMBUSH KNIFE'
            : 'KNIFE · MOVE CLOSE AND FACE A FOE'
        );
        return true;
      }
      if (id === 'fives') {
        const nearby = api
          .enemies()
          .filter((e) => !e.dead && e.root.position.distanceTo(p()) <= 24);
        api.scan?.(nearby);
        for (const e of nearby) if (visible(e) && !isBoss(e)) e.stun = Math.max(e.stun || 0, 1.2);
        api.pulse(p().clone(), '#7edbff', 6);
        api.notice('ARC RECON · AMBER THREATS / BLUE RECORDS');
        return true;
      }
      if (id === 'crosshair') {
        const targets = api
          .enemies()
          .filter((e) => !e.dead)
          .sort((a, b) => a.root.position.distanceTo(p()) - b.root.position.distanceTo(p()))
          .slice(0, 3);
        api.aimedShot?.(
          targets.map((e) => {
            const point = e.root.position.clone();
            point.y += 1.2;
            return point;
          })
        );
        api.ricochet?.(targets);
        for (const e of targets) {
          api.damage(e, 115, { guardResolved: true, noStagger: isBoss(e) });
        }
        api.notice(targets.length ? 'RICOCHET · TARGETS HIT' : 'NO ENEMIES');
      }
      if (id === 'commandos') {
        api.reviveCommandos?.();
        api.pulse(p().clone(), '#84e8c1', 3);
        api.notice('DELTA · GET BACK UP');
      }
      if (id === 'durge') {
        api.regrowSound?.();
        buff = { id, time: 5, regrowth: beginRegrowth(!!api.recentlyHurt?.()) };
        for (const e of cone(8, -1)) hit(e, 60, 0.8);
        api.pulse(p().clone(), '#c8896e', 6);
        api.notice('GEN’DAI RESURGENCE');
      }
      if (id === 'bokatan') {
        api.launch?.();
        const targets = cone(26).slice(0, 3);
        for (const e of targets) {
          api.rocket?.(e.root.position.clone(), 0.35);
          rockets.push({ point: e.root.position.clone(), left: 0.35 });
        }
        api.notice('NITE OWL ASSAULT');
      }
      if (id === 'quinlan') {
        api.divert?.(p().clone(), 5);
        api.pulse(p().clone(), '#e4d075', 4);
        api.notice('SHADOW DIVERSION · DISTANT HOSTILES FOLLOW THE DECOY');
      }
      if (id === 'gallia' || id === 'hondo') {
        shot(id);
        volley = {
          id,
          clock: 0,
          left: id === 'gallia' ? 1 : 2,
          interval: id === 'gallia' ? 1 : 0.5,
        };
        api.notice(
          id === 'gallia'
            ? 'CROSSWIND REPRISE · TURN FOR THE SECOND ARC'
            : 'PIRATE’S BROADSIDE · THREE AIMED VOLLEYS'
        );
      }
      if (id === 'saesee') {
        const targets = cone(20).slice(0, 3);
        api.feedback?.({
          success: targets.length > 0,
          target: targets[0]?.root.position,
          reason: 'NO CLEAR TARGET',
        });
        for (const e of targets) {
          if (isBoss(e)) hit(e, 55);
          else e.cooldown = Math.max(e.cooldown || 0, 4);
          api.pulse(e.root.position.clone(), '#a9e8ac', 1.5);
        }
        api.notice('TACTICAL PREMONITION · ORDINARY ATTACKS DELAYED');
      }
      if (id === 'wolffe') {
        marked = cone(24)[0] || null;
        buff = marked ? { id, time: 7 } : null;
        api.feedback?.({
          success: !!marked,
          target: marked?.root.position,
          targetActor: marked,
          reason: 'NO CLEAR TARGET',
        });
        if (marked) api.pulse(marked.root.position.clone(), '#c5d8e6', 2);
        api.notice(
          marked
            ? 'WOLFPACK DESIGNATION · FRIENDLY DAMAGE +45%'
            : 'WOLFPACK DESIGNATION · NO CLEAR TARGET'
        );
      }
      if (id === 'echo') {
        buff = { id, time: api.supportDuration?.() || 5, clock: 0.65 };
        api.notice('BAD BATCH · COVERING FIRE');
      }
      if (id === 'krell') {
        for (const e of api.enemies())
          if (e.root.position.distanceTo(p()) <= 5 && visible(e)) hit(e, 125, 1);
        api.exert?.(10);
        api.pulse(p().clone(), '#8cd4bd', 5);
        api.notice('FOUR-ARM RECKONING · TEN HP EXERTION');
      }
      if (id === 'bossk') {
        buff = { id, time: 8 };
        previousPosition = p().clone();
        api.notice('RELENTLESS PURSUIT · EIGHT SECONDS OF HUNTING DAMAGE');
      }
      if (id === 'tambor') {
        buff = { id, time: 8, reserve: 65 };
        api.pulse(p().clone(), '#93d3c2', 2.5);
        api.notice('PRESSURE-SUIT RESERVE · 65 ATTACK DAMAGE CAPACITY');
      }
      if (id === 'poggle') {
        const origin = p().clone().add(api.forward().multiplyScalar(10));
        if (api.clear(p(), origin)) {
          beacon = { origin, time: 5, clock: 0 };
          api.feedback?.({ success: true, target: origin });
          api.pulse(origin, '#e1bf78', 4);
          api.notice('RESONANCE BEACON · FIVE-SECOND SONIC FIELD');
        } else {
          beacon = null;
          api.feedback?.({ success: false, reason: 'PLACEMENT BLOCKED BY COVER' });
          api.notice('RESONANCE BEACON · PLACEMENT BLOCKED BY COVER');
        }
      }
      return true;
    },
    outgoingScale: (e) =>
      buff?.id === 'bossk' ? 1.25 : buff?.id === 'wolffe' && marked === e ? 1.45 : 1,
    hurt(amount) {
      if (buff?.id !== 'durge') return false;
      if (pressureRegrowth(buff.regrowth, amount, api.maxHealth?.() || 200)) {
        buff = null;
        api.notice('REGROWTH BROKEN · FIND COVER');
        return true;
      }
      return false;
    },
    mitigate(amount) {
      if (buff?.id !== 'tambor') return amount;
      const absorbed = Math.min(amount, buff.reserve);
      buff.reserve -= absorbed;
      api.notice(
        buff.reserve > 0
          ? `SUIT RESERVE · ${Math.ceil(buff.reserve)} CAPACITY`
          : 'SUIT RESERVE DEPLETED'
      );
      if (buff.reserve <= 0) buff = null;
      return amount - absorbed;
    },
    update(dt, working, moving) {
      probe.update(dt, working);
      wrecking.update(dt, working);
      if (working) {
        previousPosition = p().clone();
        return;
      }
      if (knife) {
        knife.time -= dt;
        if (knife.pending > 0) {
          knife.pending -= dt;
          if (knife.pending <= 0) {
            const e = knife.target;
            if (e && !e.dead && e.root.position.distanceTo(p()) <= 3.4 && visible(e)) {
              hit(e, knife.damage);
              api.pulse(e.root.position.clone(), '#d1d5ca', 0.5);
            }
          }
        }
        if (knife.time <= 0) knife = null;
      }
      for (const rocket of rockets) {
        rocket.left -= dt;
        if (rocket.left <= 0) {
          api.explosion?.(rocket.point);
          for (const e of api.enemies())
            if (!e.dead && e.root.position.distanceTo(rocket.point) < 3 && visible(e, rocket.point))
              hit(e, 65, 0.4);
        }
      }
      rockets = rockets.filter((r) => r.left > 0);
      if (buff?.id === 'wolffe' && marked?.dead) {
        buff = null;
        marked = null;
      }
      if (buff) {
        const active = Math.min(dt, buff.time);
        if (buff.id === 'durge') {
          const healingSeconds = stepRegrowth(buff.regrowth, active);
          api.heal?.(healingSeconds * recoveryRate('durge', api.maxHealth?.() || 200));
        }
        if (buff.id === 'echo') {
          buff.clock += active;
          while (buff.clock >= 0.65) {
            buff.clock -= 0.65;
            const targets = cone(24);
            const hits = [];
            if (targets.length)
              for (let i = 0; i < 4; i++) {
                const target = targets[i % targets.length];
                hits.push(target.root.position.clone());
                hit(target, 7);
                api.pulse(target.root.position.clone(), '#8bcaff', 0.25);
              }
            api.aimedShot?.(hits);
            if (hits.length) api.gunfire(p().clone());
          }
        }
        buff.time -= dt;
        if (buff.time <= 0) {
          buff = null;
          marked = null;
        }
      }
      previousPosition = p().clone();
      if (volley) {
        volley.clock += dt;
        while (volley && volley.clock >= volley.interval) {
          volley.clock -= volley.interval;
          shot(volley.id);
          if (--volley.left <= 0) volley = null;
        }
      }
      if (beacon) {
        beacon.clock += Math.min(dt, beacon.time);
        beacon.time -= dt;
        while (beacon.clock >= 0.5) {
          beacon.clock -= 0.5;
          for (const e of api.enemies())
            if (e.root.position.distanceTo(beacon.origin) <= 4 && visible(e, beacon.origin))
              hit(e, 12);
          api.pulse(beacon.origin.clone(), '#e1bf78', 4);
        }
        if (beacon.time <= 0) beacon = null;
      }
    },
    reset() {
      probe.reset();
      wrecking.reset();
      buff = volley = beacon = marked = previousPosition = null;
      rockets = [];
      knife = null;
    },
    presentation: () =>
      wrecking.presentation() ||
      probe.presentation() ||
      (knife
        ? { hero: 'hunter', remaining: knife.time }
        : buff
          ? { hero: buff.id, remaining: buff.time, reserve: buff.reserve, regrowth: buff.regrowth }
          : beacon
            ? { hero: 'poggle', remaining: beacon.time, origin: beacon.origin }
            : volley
              ? {
                  hero: volley.id,
                  remaining: Math.max(0, volley.left * volley.interval - volley.clock),
                }
              : null),
    snapshot: () => ({
      buff: buff ? { ...buff } : null,
      volley: volley?.left || 0,
      beacon: beacon?.time || 0,
    }),
  };
}
