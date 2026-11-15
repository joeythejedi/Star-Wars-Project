import { THREE } from '../world/geometry/frontlines-primitives.js';
export const wreckingLift = 0.65,
  wreckingFlight = 1.1,
  wreckingImpact = wreckingLift + wreckingFlight;
export function wreckingPoint(origin, target, elapsed) {
  const t = Math.max(0, Math.min(1, (elapsed - wreckingLift) / wreckingFlight));
  return {
    x: origin.x + (target.x - origin.x) * t,
    y: origin.y + (target.y - origin.y) * t + Math.sin(t * Math.PI) * 3.6,
    z: origin.z + (target.z - origin.z) * t,
  };
}
// Sweep the crate volume through registered solid bounds, including thin cover and overhangs.
export function wreckingCorridorClear(a, b, obstacles, radius = 0.4) {
  return !obstacles.some((o) => {
    if (o.disabled || !(o.h > (o.minY || 0))) return false;
    let enter = 0,
      exit = 1;
    for (const [axis, min, max] of [
      ['x', o.x - o.w - radius, o.x + o.w + radius],
      ['z', o.z - o.d - radius, o.z + o.d + radius],
      ['y', (o.minY || 0) - radius, o.h + radius],
    ]) {
      const delta = b[axis] - a[axis];
      if (Math.abs(delta) < 1e-9) {
        if (a[axis] < min || a[axis] > max) return false;
      } else {
        let low = (min - a[axis]) / delta,
          high = (max - a[axis]) / delta;
        if (low > high) [low, high] = [high, low];
        enter = Math.max(enter, low);
        exit = Math.min(exit, high);
        if (enter > exit) return false;
      }
    }
    return exit >= 0 && enter <= 1;
  });
}
export function createWreckingCharge(api) {
  let active = null;
  function aim() {
    const origin = api
      .actor()
      .root.position.clone()
      .add(new THREE.Vector3(0, 2.25, 0));
    const target =
      api.throwAim?.() ||
      origin
        .clone()
        .add(new THREE.Vector3(-Math.sin(api.yaw()) * 18, -1.25, -Math.cos(api.yaw()) * 18));
    const delta = target.clone().sub(origin);
    if (delta.length() > 22) delta.setLength(22);
    return { origin, target: origin.clone().add(delta) };
  }
  function impact(point) {
    if (!active || active.hit) return;
    active.hit = true;
    active.point.copy(point);
    active.elapsed = Math.max(active.elapsed, wreckingImpact);
    for (const e of api.enemies()) {
      if (e.dead) continue;
      const body = e.root.position.clone().add(new THREE.Vector3(0, 1.1, 0));
      if (body.distanceTo(point) > 4 || !(api.throwClear?.(point, body) ?? api.clear(point, body)))
        continue;
      const boss =
        e.objectiveBoss || e.duelHero || e.kind === 'boss' || e.variant?.startsWith('boss-');
      api.damage(e, boss ? 60 : 95, { noStagger: !!boss });
      if (!boss && !e.dead) e.stun = Math.max(e.stun || 0, 0.7);
    }
    api.gunfire?.(point.clone());
    api.breach?.(point);
    api.explosion?.(point);
  }
  return {
    activate() {
      const a = aim();
      active = {
        ...a,
        point: a.origin.clone().add(new THREE.Vector3(0, -1.05, 0)),
        elapsed: 0,
        hit: false,
      };
      api.notice('DEMOLITION CHARGE · AIM THE THROW');
      api.throwFrame?.(active);
    },
    update(dt, working) {
      if (!active || working || !(dt > 0)) return;
      const before = active.elapsed;
      active.elapsed += Math.min(dt, 0.1);
      if (before < wreckingLift) {
        const a = aim();
        active.origin.copy(a.origin);
        active.target.copy(a.target);
      }
      if (!active.hit) {
        const next = new THREE.Vector3().copy(
          wreckingPoint(active.origin, active.target, active.elapsed)
        );
        if (active.elapsed < wreckingLift) next.y -= 1.05 * (1 - active.elapsed / wreckingLift);
        if (active.elapsed > wreckingLift && api.throwClear && !api.throwClear(active.point, next))
          impact(active.point);
        else {
          active.point.copy(next);
          if (active.elapsed >= wreckingImpact) impact(next);
        }
      }
      api.throwFrame?.(active);
      if (active.elapsed >= wreckingImpact + 0.45) active = null;
    },
    reset() {
      active = null;
    },
    presentation: () =>
      active
        ? {
            hero: 'wrecker',
            remaining: Math.max(0, wreckingImpact + 0.45 - active.elapsed),
            elapsed: active.elapsed,
            point: active.point,
            hit: active.hit,
          }
        : null,
  };
}
