import { spaceAbilities } from './space-content.js';
export function useSpacePower(s, api) {
  const p = s.player,
    kind = s.craft.ability;
  if (kind === 'countermeasures') return api.flare();
  if (p.abilityCooldown > 0 || p.abilityRetry > 0) return;
  const fail = (text) => {
    p.abilityRetry = 0.5;
    api.emit('power-unavailable', { text });
  };
  if (p.energy < 30) return fail('Boost energy is too low for this ability.');
  const target = api.targets().find((t) => t.id === s.selected),
    range = target ? Math.hypot(target.x - p.x, target.y - p.y, target.z - p.z) : Infinity;
  if (kind === 'barrage' && (!target || s.lockTime < 1 || p.torpedoes < 2))
    return fail('Barrage needs a clear lock and two torpedoes.');
  if (kind === 'buzz' && (!target || range > 180 || api.blocked(p, target)))
    return fail('Bring a selected target within 180m and clear sight.');
  if (kind === 'repair' && p.hp >= s.craft.hull) return fail('Hull is already intact.');
  p.energy -= 30;
  p.abilityCooldown = spaceAbilities[kind].cooldown;
  s.power = { kind, remaining: spaceAbilities[kind].duration || 1 };
  if (kind === 'barrage') {
    p.torpedoes -= 2;
    for (const side of [-1, 0, 1])
      api.fire({ ...p, x: p.x + side * 2 }, api.forward(), 100, {
        guided: true,
        target: target.id,
        speed: 105,
        kind: 'proton',
      });
    s.lockTime = 0;
  }
  if (kind === 'ion')
    for (const t of api.targets()) {
      if (Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z) > 90 || api.blocked(p, t)) continue;
      api.hit(t, t.tier !== undefined ? 30 : 25);
      if (t.stun !== undefined) t.stun = Math.max(t.stun, 3);
    }
  if (kind === 'buzz') s.buzz = { id: target.id, remaining: 4 };
  if (kind === 'mines')
    for (const side of [-1, 0, 1]) {
      const f = api.forward(),
        right = { x: Math.cos(p.yaw), y: 0, z: Math.sin(p.yaw) };
      api.fire(
        {
          x: p.x - f.x * 7 + right.x * side * 3,
          y: p.y - f.y * 7,
          z: p.z - f.z * 7 + right.z * side * 3,
        },
        { x: 0, y: 0, z: 0 },
        80,
        { speed: 0, kind: 'mine', life: 9 }
      );
    }
  api.emit('power', { kind });
}
export function stepSpacePower(s, dt, api) {
  const p = s.player;
  p.abilityCooldown = Math.max(0, p.abilityCooldown - dt);
  p.abilityRetry = Math.max(0, p.abilityRetry - dt);
  if (s.power) {
    if (s.power.kind === 'repair')
      p.hp = Math.min(s.craft.hull, p.hp + 9 * Math.min(dt, s.power.remaining));
    s.power.remaining = Math.max(0, s.power.remaining - dt);
    if (!s.power.remaining) s.power = null;
  }
  if (s.buzz) {
    const target = api.targets().find((t) => t.id === s.buzz.id);
    const used = Math.min(dt, s.buzz.remaining);
    s.buzz.clock = (s.buzz.clock || 0) + used;
    s.buzz.remaining -= used;
    if (target && (s.buzz.clock >= 0.25 || s.buzz.remaining <= 0)) {
      api.hit(target, 18 * s.buzz.clock);
      s.buzz.clock = 0;
    }
    if (!target || s.buzz.remaining <= 0) s.buzz = null;
  }
}
