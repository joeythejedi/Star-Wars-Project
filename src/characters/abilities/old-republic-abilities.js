import { heroAbilitySpecs } from '../definitions/hero-powers.js';
import { eraById } from '../definitions/old-republic-content.js';
// Earlier-era powers use the coordinator's damage, line-of-sight and resource gates.
export function createEraAbilities(api) {
  let active = null,
    salvo = null;
  const position = () => api.actor().root.position;
  const cColour = (id) => eraById[id].color;
  const targets = (range, cos = -1) =>
    api.enemies().filter((e) => {
      if (e.dead || !api.clear(position(), e.root.position)) return false;
      const d = e.root.position.clone().sub(position()),
        length = Math.hypot(d.x, d.z);
      return (
        length <= range &&
        (length < 0.1 || (-Math.sin(api.yaw()) * d.x - Math.cos(api.yaw()) * d.z) / length >= cos)
      );
    });
  const hit = (e, n, stun = 0) => {
    api.damage(e, n, { noStagger: !!e.objectiveBoss });
    if (!e.dead && !e.objectiveBoss) e.stun = Math.max(e.stun || 0, stun);
  };
  return {
    activate(id) {
      if (!eraById[id]) return false;
      const c = eraById[id];
      const spec = heroAbilitySpecs[id];
      if (id === 'sabine') {
        const e = targets(spec.range, 0.35).sort(
          (a, b) => a.root.position.distanceTo(position()) - b.root.position.distanceTo(position())
        )[0];
        const point = e
          ? e.root.position.clone()
          : position()
              .clone()
              .add({ x: -Math.sin(api.yaw()) * 18, y: 0, z: -Math.cos(api.yaw()) * 18 });
        if (api.clear(position(), point)) {
          salvo = { hero: id, point, time: spec.delay, shots: 1 };
          api.feedback?.({ success: true, target: point });
        } else api.feedback?.({ success: false, reason: 'BLOCKED BY COVER' });
      } else if (id === 'nihilus') {
        active = { id, time: spec.duration };
        const selected = targets(spec.range, 0.35);
        let drained = 0;
        for (const e of selected) {
          const hp = e.hp;
          hit(e, spec.damage, spec.stun);
          drained += Math.max(0, hp - Math.max(0, e.hp));
        }
        if (drained) api.heal(drained);
        api.feedback?.({
          success: drained > 0,
          targets: selected.map((e) => ({
            x: e.root.position.x,
            y: e.root.position.y + 1.2,
            z: e.root.position.z,
          })),
          target: selected[0]?.root.position,
          reason: 'NO EXPOSED TARGET',
        });
      } else if (['sifodyas', 'marr'].includes(id)) active = { id, time: spec.duration };
      else if (['jocasta', 'zannah'].includes(id)) {
        for (const e of targets(spec.range, 0.2)) {
          e.shield = 0;
          e.shieldDelay = 5;
          e.guardBroken = Math.max(e.guardBroken || 0, 3);
          e.duelGuard = false;
          hit(e, spec.damage, spec.stun);
        }
      } else if (id === 'malgus') {
        active = { id, time: 6 };
        for (const e of targets(10, 0.1)) {
          e.shield = 0;
          e.shieldDelay = 5;
          e.guardBroken = Math.max(e.guardBroken || 0, 3);
          e.duelGuard = false;
          hit(e, 110, 1.2);
        }
      } else if (['revan', 'depa', 'traya'].includes(id)) {
        const selected = targets(id === 'depa' ? 14 : id === 'traya' ? 20 : 17, 0.2);
        api.feedback?.({
          success: !!selected.length,
          target: selected[0]?.root.position,
          reason: 'NO CLEAR TARGET',
        });
        for (const e of selected) {
          e.shield = 0;
          e.shieldDelay = 5;
          e.guardBroken = Math.max(e.guardBroken || 0, 4);
          e.duelGuard = false;
          hit(e, id === 'depa' ? 55 : id === 'traya' ? 65 : 70, id === 'depa' ? 2 : 1.5);
        }
      } else if (id === 'satele') {
        for (const e of targets(9)) {
          hit(e, 80, 1.1);
          if (!e.objectiveBoss && !e.arenaGiant)
            e.forceMotion = {
              velocity: e.root.position
                .clone()
                .sub(position())
                .setY(0)
                .normalize()
                .multiplyScalar(17),
              remaining: 0.45,
              allowFall: true,
            };
        }
      } else if (id === 'hk47') salvo = { shots: 3, time: 0, seen: new Set() };
      else
        active = { id, time: id === 'bastila' ? 8 : id === 'bane' ? 5 : id === 'yaddle' ? 6 : 7 };
      api.pulse(position().clone(), c.color, id === 'satele' ? 9 : 4);
      api.notice(c.ability.toUpperCase());
      return true;
    },
    update(dt, working) {
      if (working) return;
      if (active) {
        const used = Math.min(dt, active.time);
        if (active.id === 'bastila') {
          api.meditate?.(used);
          for (const e of targets(14)) e.cooldown += used * 0.25;
        }
        if (
          active.id === 'bastila' ||
          active.id === 'quigon' ||
          active.id === 'yaddle' ||
          active.id === 'sifodyas'
        )
          api.energy(
            used *
              (active.id === 'bastila' ? 9 : ['yaddle', 'sifodyas'].includes(active.id) ? 8 : 7)
          );
        active.time -= dt;
        if (active.time <= 0) active = null;
      }
      if (salvo) {
        salvo.time -= dt;
        if (salvo.time <= 0) {
          if (salvo.hero === 'sabine') {
            const spec = heroAbilitySpecs.sabine;
            for (const e of api.enemies())
              if (
                !e.dead &&
                e.root.position.distanceTo(salvo.point) <= spec.radius &&
                api.clear(salvo.point, e.root.position)
              )
                hit(e, spec.damage, 0.6);
            api.explosion?.(salvo.point);
            api.pulse(salvo.point, cColour('sabine'), spec.radius);
            salvo = null;
            return;
          }
          const e = targets(50, 0.5).sort(
            (a, b) =>
              Number(salvo.seen.has(a)) - Number(salvo.seen.has(b)) ||
              a.root.position.distanceTo(position()) - b.root.position.distanceTo(position())
          )[0];
          if (e) {
            salvo.seen.add(e);
            api.aimedShot?.([e.root.position.clone().add({ x: 0, y: 1.3, z: 0 })]);
            hit(e, 95);
            api.gunfire(position().clone());
          }
          salvo.shots--;
          salvo.time = 0.32;
          if (salvo.shots <= 0) salvo = null;
        }
      }
    },
    reset() {
      active = salvo = null;
    },
    outgoingScale: () => (active ? heroAbilitySpecs[active.id]?.boost || 1 : 1),
    incomingScale: () => (active ? (heroAbilitySpecs[active.id]?.mitigation ?? 1) : 1),
    speedScale: () => (active?.id === 'malgus' ? 1.2 : 1),
    presentation: () =>
      active
        ? { hero: active.id, remaining: active.time }
        : salvo
          ? {
              hero: salvo.hero || 'hk47',
              remaining: salvo.hero === 'sabine' ? salvo.time : salvo.shots * 0.32,
              shots: salvo.shots,
              target: salvo.point,
            }
          : null,
  };
}
