import { danger, distanceBetween, sectionOf, localStep } from './arena-tactics.js';
import { personality } from './arena-stories.js';

export function phase(round) {
  return ['Day', 'Dusk', 'Night', 'Dawn'][Math.floor(round / 5) % 4];
}
export function arenaRadius(round) {
  return Math.max(5, 54 - 4 * Math.floor(Math.max(0, round - 12) / 4));
}
export function survivalStep(state) {
  const events = [];
  if (state.finished || !state.survival) return events;
  const radius = arenaRadius(state.round);
  const emit = (text) => events.push({ kind: 'arena', participants: [], text });
  if (state.round % 5 === 0)
    emit(
      phase(state.round) +
        ' begins. ' +
        (phase(state.round) === 'Night'
          ? 'Visibility drops to 12 m.'
          : 'Visibility changes across the arena.')
    );
  if (radius > 5 && arenaRadius(state.round + 2) < radius)
    emit('Boundary closing to ' + arenaRadius(state.round + 2) + ' m in two stages.');
  const living = state.tributes.filter((t) => t.alive);
  for (const t of [...living]) {
    if (Math.hypot(t.x, t.z) <= radius || radius === 54 || living.length <= 1) continue;
    const damage = Math.min(t.hp, Math.ceil(t.maxHp * (radius <= 9 ? 0.24 : 0.09)));
    t.hp -= damage;
    t.damageTaken += damage;
    t.injured = t.hp < t.maxHp * 0.65;
    if (!t.hp) {
      t.alive = false;
      t.status = 'Caught beyond the boundary';
      living.splice(living.indexOf(t), 1);
    }
    events.push({
      kind: 'boundary',
      participants: [t.slot],
      text:
        t.displayName +
        (t.alive ? ' loses ' + damage + ' HP outside the ring.' : ' falls outside the ring.'),
    });
  }
  return events;
}
export function seekSafety(state, actor) {
  if (!state.survival) return null;
  const nextRadius = arenaRadius(state.round + 2);
  if (nextRadius >= 54 || Math.hypot(actor.x, actor.z) <= nextRadius) return null;
  const destination = localStep(state, actor, { x: 0, z: 0 });
  const text = actor.displayName + ' heads for the safe zone before the boundary closes.';
  return {
    kind: 'suggested',
    text,
    actions: [
      { kind: 'advance', participants: [actor.slot], source: text, local: true, destination },
    ],
  };
}

export function applyTerrain(state, obstacles) {
  for (const t of state.tributes) {
    const cover = obstacles.some((o) => distanceBetween(o, t) < o.radius + 3);
    t.coverBonus = cover ? (personality(t) === 'scout' ? 8 : 4) : 0;
  }
}
export function forecast(state, sections) {
  const affected = state.tributes.filter((t) => t.alive && sections.includes(sectionOf(t)));
  const open = Array.from({ length: 9 }, (_, i) => i + 1).filter(
    (n) =>
      !sections.includes(n) &&
      !danger(state, { x: (((n - 1) % 3) - 1) * 26, z: (Math.floor((n - 1) / 3) - 1) * 26 })
  );
  return affected
    .map((t) => {
      const nearest = open
        .map((n) => ({
          n,
          d: Math.hypot(t.x - (((n - 1) % 3) - 1) * 26, t.z - (Math.floor((n - 1) / 3) - 1) * 26),
        }))
        .sort((a, b) => a.d - b.d)[0];
      return (
        t.displayName +
        (t.shield ? ' (shielded)' : '') +
        (nearest ? ' → ' + nearest.n : ' · no clear exit')
      );
    })
    .join(' / ');
}
