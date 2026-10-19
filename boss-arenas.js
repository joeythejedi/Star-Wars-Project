import { bossIdentity } from './bosses.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function createBossArena(m) {
  if (m.mode !== 'duel') return null;
  const id = bossIdentity(m),
    kind =
      id === 'dooku'
        ? 'coupler'
        : id === 'grievous' || id === 'vizsla'
          ? 'coolant'
          : id === 'sidious'
            ? 'ground'
            : 'pillar';
  return {
    id,
    kind,
    objects:
      kind === 'pillar'
        ? []
        : [
            { x: 130, y: 300, used: false, active: 0 },
            { x: 770, y: 300, used: false, active: 0 },
          ],
    banner: '',
    bannerTime: 0,
  };
}
export function stepBossArena(s, e, m, dt) {
  const arena = s.bossArena;
  if (!arena) return;
  arena.bannerTime = Math.max(0, arena.bannerTime - dt);
  if (e.hp < e.maxHp * 0.5 && !e.phaseTransitionDone) {
    e.phaseTransitionDone = true;
    e.bossAction = null;
    e.rushTime = 0;
    e.windup = 0;
    e.stun = Math.max(e.stun || 0, 1);
    e.exposed = 1.5;
    arena.bannerTime = 2.5;
    arena.banner = {
      dooku: 'PHASE II · FEINTS AND COUNTERS',
      grievous: 'PHASE II · LURE THE LEAP INTO COOLANT',
      maul: 'PHASE II · BREAK THE RETURNING SABER AGAINST COVER',
      sidious: 'PHASE II · GROUNDING RODS STOP FLOOR LIGHTNING',
      vizsla: 'PHASE II · COOLANT DRAINS THE JETPACK',
      ahsoka: 'PHASE II · SURVIVE; HER CANONICAL VICTORY IS FIXED',
      anakin: 'PHASE II · EVADE THE COMMITTED CHARGE',
      enforcer: 'PHASE II · HEAVY STRIKES BREAK POSTURE',
    }[arena.id];
  }
  for (const o of arena.objects) {
    o.active = Math.max(0, o.active - dt);
    if (o.active > 0 && arena.kind === 'coolant' && dist(e, o) < 80) {
      e.stun = Math.max(e.stun || 0, 2);
      e.exposed = 3;
      e.guardBroken = 3;
      e.fuel = 0;
      if (e.plates > 0) e.plates--;
      o.active = 0;
    }
  }
  s.grounded =
    arena.kind === 'ground' && arena.objects.some((o) => o.active > 0 && dist(s, o) < 75);
  s.lightningDisabled = arena.kind === 'coupler' && arena.objects.every((o) => o.used);
}
export function useBossObject(s, o) {
  if (o.used) return;
  o.used = true;
  o.active = s.bossArena.kind === 'ground' ? 8 : s.bossArena.kind === 'coolant' ? 5 : 0;
  if (s.bossArena.kind === 'coupler')
    s.lightningDisabled = s.bossArena.objects.every((p) => p.used);
}
export function drawBossArena(c, s) {
  const a = s.bossArena;
  if (!a) return;
  c.save();
  for (const o of a.objects) {
    c.fillStyle = o.used ? '#344c59' : '#b3c9d1';
    c.fillRect(o.x - 13, o.y - 13, 26, 26);
    c.strokeStyle = a.kind === 'coolant' ? '#92dddb' : '#d5c08e';
    c.strokeRect(o.x - 13, o.y - 13, 26, 26);
    if (o.active > 0) {
      c.fillStyle = a.kind === 'coolant' ? '#9fdfdd22' : '#d7c28b18';
      c.beginPath();
      c.arc(o.x, o.y, a.kind === 'ground' ? 75 : 80, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#bdd4dc';
    c.font = '8px monospace';
    c.textAlign = 'center';
    c.fillText(o.used ? 'ACTIVATED' : 'F / ' + a.kind.toUpperCase(), o.x, o.y + 31);
  }
  if (a.bannerTime > 0) {
    c.fillStyle = '#091725ef';
    c.fillRect(170, 110, 560, 30);
    c.fillStyle = '#ead1a1';
    c.font = '10px monospace';
    c.fillText(a.banner, 450, 130);
  }
  c.restore();
}
