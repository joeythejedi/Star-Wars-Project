import { heroes } from '../../characters/definitions/hero-catalog.js';
import { heroAbilitySpecs } from '../../characters/definitions/hero-powers.js';
// The host owns every target, clock and hit. Renderers consume only snapshots/events.
export const onlineSignature = (id) => heroAbilitySpecs[id];
export function castOnlineSignature(s, p, api) {
  const a = onlineSignature(p.hero),
    duel = s.config.mode === 'duel',
    scale = 1;
  const list = (range = a.range || a.radius || 12, cone = a.radius ? -1 : 0.35) =>
    api.targets(range, cone);
  const hit = (t, n = a.damage || 0) => {
    api.hit(t, n * scale, true);
    if (!t.dead) {
      t.stun = Math.max(t.stun || 0, a.stun || 0);
      t.guard = false;
      t.shield = 0;
    }
  };
  const buff = () => {
    p.signature = { ...a, hero: p.hero, remaining: a.duration || 6, clock: 0 };
  };
  const beam = (t) =>
    api.emit('beam', p, {
      tx: t.x,
      ty: (t.y || 0) + 1.4,
      tz: t.z,
      color: p.hero === 'nihilus' ? '#ff3448' : heroes[p.hero].color,
    });
  if (a.kind === 'siphon') {
    let drained = 0;
    for (const t of list()) {
      const hp = t.hp;
      hit(t);
      drained += Math.max(0, hp - Math.max(0, t.hp));
      beam(t);
    }
    if (drained) p.hp = Math.min(p.maxHp, p.hp + drained);
    return true;
  }
  if (['pull', 'choke', 'ricochet', 'soresu', 'grenade', 'rocket', 'support'].includes(a.kind))
    return null;
  if (a.kind === 'dash' && !a.duration) return null;
  if (a.kind === 'saber') return null;
  if (a.kind === 'triage') return null;
  if (
    [
      'focus',
      'shield',
      'hunt',
      'spin',
      'dash',
      'jet',
      'regrow',
      'heal',
      'mark',
      'premonition',
      'decoy',
      'revive',
      'swap',
    ].includes(a.kind)
  ) {
    if (a.kind === 'swap') {
      p.blasterMode = !p.blasterMode;
      p.swing = null;
      p.ammo = 24;
      p.reload = 0;
      return true;
    }
    if (a.kind === 'revive') {
      if (!s.companions.some((c) => c.owner === p.id && c.dead)) return false;
      for (const c of s.companions.filter((c) => c.owner === p.id)) {
        c.dead = false;
        c.hp = c.maxHp;
      }
      return true;
    }
    if (a.kind === 'heal' && p.hero === 'yoda') {
      const allies = duel
        ? [p]
        : s.players.filter((t) => !t.dead && !t.down && api.distance(t, p) < 10);
      if (allies.every((t) => t.hp >= t.maxHp)) return false;
      for (const t of allies) t.hp = Math.min(t.maxHp, t.hp + 36);
      return true;
    }
    if (a.kind === 'mark' || a.kind === 'premonition') {
      const target = list()[0];
      if (!target) return false;
      hit(target);
      p.marked = target.id;
      beam(target);
    }
    if (a.kind === 'decoy') {
      p.decoy = { x: p.x, y: p.y, z: p.z, remaining: 5 };
    }
    buff();
    if (a.reserve) p.shield = a.reserve;
    if (a.damage && !['mark', 'premonition'].includes(a.kind)) for (const t of list()) hit(t);
    if (a.kind === 'jet') p.vy = Math.max(p.vy, 11);
    return true;
  }
  if (['shot', 'probe', 'demolition', 'hat', 'knife'].includes(a.kind)) {
    const candidates = list();
    if (a.kind !== 'demolition' && !candidates.length) return false;
    p.salvo = {
      remaining: a.delay || 0.01,
      left: a.volleys || 1,
      interval: a.interval || 0.4,
      damage: a.damage || 0,
      range: a.range || 22,
      seen: [],
      kind: a.kind,
      radius: a.radius,
    };
    if (a.kind === 'demolition') {
      const f = api.forward();
      p.salvo.point = {
        x: candidates[0]?.x ?? p.x + f.x * 18,
        y: 0,
        z: candidates[0]?.z ?? p.z + f.z * 18,
      };
      p.salvo.remaining = a.delay || 1.75;
    }
    return true;
  }
  if (
    [
      'push',
      'wave',
      'storm',
      'sweep',
      'strike',
      'lightning',
      'ion',
      'beacon',
      'snare',
      'roar',
      'recon',
    ].includes(a.kind)
  ) {
    if (['ion', 'beacon', 'snare'].includes(a.kind)) {
      const f = api.forward();
      const point = { x: p.x + f.x * (a.forward || 0), y: p.y, z: p.z + f.z * (a.forward || 0) };
      if (!api.clear(p, point)) return false;
      p.field = {
        ...point,
        remaining: a.duration || 5,
        clock: 0,
        radius: a.radius || 5,
        damage: a.tick || 12,
      };
      return true;
    }
    const chosen = list();
    if (!a.radius && !chosen.length) return false;
    for (const t of chosen) {
      hit(t);
      beam(t);
      if (['push', 'wave', 'roar'].includes(a.kind) && t.type !== 'kaiju') {
        const d = Math.max(0.1, api.distance(t, p));
        api.move(t, ((t.x - p.x) / d) * 4, ((t.z - p.z) / d) * 4);
      }
    }
    if (a.volleys > 1)
      p.salvo = {
        remaining: a.interval,
        left: a.volleys - 1,
        interval: a.interval,
        damage: a.damage,
        range: a.range || a.radius,
        seen: [],
        kind: 'sweep',
      };
    return true;
  }
  throw new Error('Missing network power: ' + p.hero + ' / ' + a.kind);
}
export function stepOnlineSignature(s, p, dt, api) {
  if (p.decoy) {
    p.decoy.remaining -= dt;
    if (p.decoy.remaining <= 0) p.decoy = null;
  }
  const a = p.signature;
  if (a) {
    a.remaining -= dt;
    if (a.energy) p.energy = Math.min(100, p.energy + a.energy * dt);
    if (a.heal && s.time - p.lastHurt > 2 && (!a.still || (!p.input.x && !p.input.z)))
      p.hp = Math.min(p.maxHp, p.hp + a.heal * dt);
    if (a.kind === 'spin') {
      a.clock -= dt;
      if (a.clock <= 0) {
        a.clock = 0.45;
        for (const t of api.targets(4, -1)) api.hit(t, 16);
      }
    }
    if (a.remaining <= 0) p.signature = null;
  }
  if (p.field) {
    const f = p.field;
    f.remaining -= dt;
    f.clock -= dt;
    if (f.clock <= 0) {
      f.clock = 0.5;
      for (const t of api.targets(45, -1))
        if (api.distance(f, t) < f.radius && api.clear(f, t)) {
          api.hit(t, f.damage, true);
          t.stun = Math.max(t.stun || 0, 0.2);
        }
    }
    if (f.remaining <= 0) p.field = null;
  }
  if (p.salvo) {
    const shot = p.salvo;
    shot.remaining -= dt;
    if (shot.remaining <= 0) {
      if (shot.kind === 'demolition') {
        api.blast(shot.point, shot.radius || 4, shot.damage || 80);
      } else {
        const ts = api
          .targets(shot.range, shot.kind === 'sweep' ? -1 : 0.35)
          .sort((x, y) => Number(shot.seen.includes(x.id)) - Number(shot.seen.includes(y.id)));
        for (const t of ts.slice(0, shot.kind === 'sweep' ? 4 : 1)) {
          shot.seen.push(t.id);
          api.emit('beam', p, {
            tx: t.x,
            ty: (t.y || 0) + 1.4,
            tz: t.z,
            color: p.hero === 'nihilus' ? '#ff3448' : heroes[p.hero].color,
          });
          api.hit(t, shot.damage, true);
        }
      }
      shot.left--;
      shot.remaining = shot.interval;
      if (shot.left <= 0) p.salvo = null;
    }
  }
}
