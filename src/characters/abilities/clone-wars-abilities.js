import { createEraAbilities } from './old-republic-abilities.js';
import { recoveryRate } from '../runtime/hero-balance.js';
import { createReinforcementAbilities } from './clone-wars-reinforcement-abilities.js';
import { cloneWarsById } from '../definitions/clone-wars-roster.js';

// Simulation only. Effects and health changes stay behind the encounter coordinator's callbacks.
export function createCloneWarsAbilities(api) {
  const reinforcement = createReinforcementAbilities(api);
  const era = createEraAbilities(api);
  let buff = null,
    field = null,
    strikes = [];
  const position = () => api.actor().root.position;
  const boss = (e) => e.objectiveBoss || e.kind === 'boss' || e.variant?.startsWith('boss-');
  function visible(e, origin) {
    return !e.dead && api.clear(origin, e.root.position);
  }
  function inCone(e, origin, range, cosine = 0.5) {
    const p = e.root.position,
      dx = p.x - origin.x,
      dz = p.z - origin.z,
      d = Math.hypot(dx, dz);
    return (
      d <= range &&
      (d < 0.1 || (dx * -Math.sin(api.yaw()) + dz * -Math.cos(api.yaw())) / d >= cosine) &&
      visible(e, origin)
    );
  }
  function hit(e, damage, interrupt = 0) {
    api.damage(e, damage, { noStagger: boss(e) });
    if (!boss(e) && !e.dead && interrupt) e.stun = Math.max(e.stun || 0, interrupt);
  }
  function activate(id) {
    if (era.activate(id)) return true;
    if (reinforcement.activate(id)) return true;
    const c = cloneWarsById[id];
    if (!c) return false;
    const origin = position().clone();
    const forward = (range) =>
      api
        .enemies()
        .filter((e) => inCone(e, origin, range))
        .sort((a, b) => a.root.position.distanceTo(origin) - b.root.position.distanceTo(origin));
    if (id === 'mace') {
      const e = forward(14)[0];
      api.feedback?.({
        success: !!e,
        target: e?.root.position,
        targetActor: e,
        reason: 'NO CLEAR TARGET',
      });
      if (e) {
        e.shield = 0;
        e.guardBroken = Math.max(e.guardBroken || 0, 2.8);
        e.duelGuard = false;
        hit(e, 115, 1.2);
        api.pulse(e.root.position.clone(), c.color, 2);
      }
      api.notice(e ? 'SHATTERPOINT · GUARD EXPOSED' : 'SHATTERPOINT · NO CLEAR TARGET');
    } else if (id === 'aayla') {
      buff = { id, time: 6 };
      api.notice('ATARU FEINT · SIX SECONDS OF AGILE FOOTWORK');
    } else if (id === 'kit') {
      for (const e of forward(13)) {
        hit(e, 35, 1.25);
        if (!boss(e) && !e.arenaGiant)
          e.forceMotion = {
            velocity: e.root.position
              .clone()
              .sub(origin)
              .setY(0)
              .normalize()
              .multiplyScalar(13 / 0.55),
            remaining: 0.55,
            allowFall: true,
          };
      }
      api.pulse(origin, c.color, 13);
    } else if (id === 'kiadi') {
      buff = { id, time: 8 };
      api.notice('TWO-FRONT FOCUS · EIGHT SECONDS');
    } else if (id === 'luminara') {
      field = { id, origin, time: 8, clock: 0 };
      api.pulse(origin, c.color, 5);
      api.notice('MEASURED WARD · STAY WITHIN FIVE METRES');
    } else if (id === 'shaakti') {
      buff = { id, time: 6 };
      api.notice('CENTRED RENEWAL · STAND STILL TO HEAL');
    } else if (id === 'cody') {
      strikes = forward(22)
        .slice(0, 3)
        .map((e) => ({ origin: e.root.position.clone(), time: 1.2 }));
      api.feedback?.({
        success: strikes.length > 0,
        target: strikes[0]?.origin,
        reason: 'NO CLEAR DESIGNATION',
      });
      for (const s of strikes) {
        api.pulse(s.origin, '#ffae58', 2.5);
        api.rocket?.(s.origin.clone(), 1.2);
      }
      api.gunfire(origin);
      api.notice(
        strikes.length
          ? '212TH FIRE MISSION · IMPACT IN 1.2 SECONDS'
          : '212TH FIRE MISSION · NO CLEAR DESIGNATION'
      );
    } else if (id === 'aurra') {
      const e = forward(35)[0];
      api.feedback?.({
        success: !!e,
        target: e?.root.position,
        targetActor: e,
        reason: 'NO CLEAR SHOT',
      });
      if (e) {
        hit(e, 170, 0.6);
        api.pulse(e.root.position.clone(), c.color, 1.2);
      }
      api.gunfire(origin);
      api.notice(e ? 'DEADEYE · PRECISION HIT' : 'DEADEYE · NO CLEAR SHOT');
    } else if (id === 'vizsla') {
      api.swapWeapon?.();
    } else if (id === 'trench') {
      field = { id, origin, time: 6, clock: 0 };
      api.pulse(origin, c.color, 7);
      api.notice('ION COMMAND WEB · SIX-SECOND AREA DENIAL');
    }
    return true;
  }
  return {
    activate,
    reset() {
      reinforcement.reset();
      era.reset();
      buff = field = null;
      strikes = [];
    },
    outgoingScale: (enemy) => reinforcement.outgoingScale(enemy) * era.outgoingScale(),
    mitigate: reinforcement.mitigate,
    hurt: reinforcement.hurt,
    incomingScale() {
      if (era.incomingScale() !== 1) return era.incomingScale();
      if (buff?.id === 'aayla') return 0.65;
      if (buff?.id === 'kiadi') return 0.8;
      if (field?.id === 'luminara' && position().distanceTo(field.origin) <= 5) return 0.45;
      return 1;
    },
    speedScale: () => (buff?.id === 'aayla' ? 1.3 : 1) * era.speedScale(),
    update(dt, working, moving) {
      // The interaction lock suspends signature effects as well as activation.
      reinforcement.update(dt, working, moving);
      era.update(dt, working);
      if (working) return;
      if (buff) {
        const active = Math.min(dt, buff.time);
        if (buff.id === 'kiadi') api.energy(7 * active);
        if (buff.id === 'shaakti' && !moving)
          api.heal((api.maxHealth ? recoveryRate('shaakti', api.maxHealth()) : 5) * active);
        buff.time -= dt;
        if (buff.time <= 0) buff = null;
      }
      if (field) {
        const active = Math.min(dt, field.time);
        field.clock += active;
        field.time -= dt;
        while (field.clock >= 0.5) {
          field.clock -= 0.5;
          if (field.id === 'trench')
            for (const e of api.enemies())
              if (e.root.position.distanceTo(field.origin) <= 7 && visible(e, field.origin))
                hit(e, 9, 0.6);
          api.pulse(
            field.origin.clone(),
            cloneWarsById[field.id].color,
            field.id === 'trench' ? 7 : 5
          );
        }
        if (field.time <= 0) field = null;
      }
      for (const s of strikes) {
        s.time -= dt;
        if (s.time > 0) continue;
        for (const e of api.enemies())
          if (e.root.position.distanceTo(s.origin) <= 2.5 && visible(e, s.origin)) hit(e, 95, 0.4);
        api.pulse(s.origin.clone(), '#ffb66d', 2.5);
        api.explosion?.(s.origin.clone());
      }
      strikes = strikes.filter((s) => s.time > 0);
    },
    presentation: () =>
      buff
        ? { hero: buff.id, remaining: buff.time }
        : field
          ? { hero: field.id, remaining: field.time, origin: field.origin }
          : era.presentation() || reinforcement.presentation(),
    snapshot: () => ({
      buff: buff ? { ...buff } : null,
      field: field ? { id: field.id, time: field.time } : null,
      pending: strikes.length,
    }),
  };
}
