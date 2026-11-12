const machines = new Set([
  'droid',
  'heavy',
  'sniper',
  'rocket',
  'commando',
  'repair',
  'droideka',
  'spider',
  'stap',
  'probe',
  'security',
]);
export function isElectronicTroop(e) {
  return machines.has(e.kind) && !e.objectiveBoss && !e.duelHero;
}
// Four deliberate pulses. F/pause suspends the clock, and each pulse rechecks aim and cover.
export function createEngineeringProbe(api) {
  let active = null;
  return {
    activate() {
      active = { time: 6, delay: 0.4, left: 4 };
      const connection = api.engineer?.();
      if (connection) {
        api.feedback?.({ success: true, target: connection });
        api.probeShot?.(connection, true);
      }
      api.notice(connection ? 'PROBE · POWER CONNECTION RESTORED' : 'PROBE · FACE THE NEXT THREAT');
    },
    update(dt, working) {
      if (!active || working || dt <= 0) return;
      const used = Math.min(dt, active.time);
      active.time -= used;
      active.delay -= used;
      while (active.left > 0 && active.delay <= 0) {
        active.delay += 1.4;
        active.left--;
        const p = api.actor().root.position,
          yaw = api.yaw(),
          target = api
            .enemies()
            .filter((e) => {
              if (e.dead) return false;
              const d = e.root.position.clone().sub(p),
                r = Math.hypot(d.x, d.z);
              return (
                r <= 18 &&
                Math.abs(d.y) < 12 &&
                (r < 0.1 || (-Math.sin(yaw) * d.x - Math.cos(yaw) * d.z) / r > 0.45) &&
                api.clear(p, e.root.position)
              );
            })
            .sort((a, b) => a.root.position.distanceTo(p) - b.root.position.distanceTo(p))[0];
        if (target) {
          const mechanical = isElectronicTroop(target);
          api.damage(target, mechanical ? 20 : 12, {
            noStagger: !!(target.objectiveBoss || target.duelHero),
          });
          if (mechanical && !target.dead) target.stun = Math.max(target.stun || 0, 0.65);
          api.probeShot?.(target.root.position.clone());
        }
      }
      if (active.time <= 0) active = null;
    },
    reset() {
      active = null;
    },
    presentation: () => (active ? { hero: 'tech', remaining: active.time } : null),
  };
}
