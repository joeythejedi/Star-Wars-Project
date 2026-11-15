import { clearLine, navigate } from '../legacy/world/world.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export function stealthStep(s, e, m, dt, move) {
  if (!m.stealth || s.alarm) return false;
  const lure = s.decoys
    .filter((d) => d.hp > 0 && dist(d, e) < 300)
    .sort((a, b) => dist(a, e) - dist(b, e))[0];
  const range =
      (s.crouching ? 120 : 225) *
      (s.lightsOff ? 0.55 : 1) *
      (s.visibility || 1) *
      (s.concealed ? 0.35 : 1),
    a = Math.atan2(s.y - e.y, s.x - e.x),
    visible =
      dist(s, e) < 45 ||
      (dist(s, e) < range && Math.abs(turn(a, e.angle)) < 0.65 && clearLine(e, s, s.obstacles));
  if (visible) {
    s.suspicion = Math.min(1, s.suspicion + dt * (s.crouching ? 0.55 : 1));
    e.searchPoint = { x: s.x, y: s.y };
    e.searchTime = 5;
  } else s.suspicion = Math.max(0, s.suspicion - dt * 0.12);
  if (s.noise > 0 && dist(s, e) < (s.crouching ? 130 : 260)) {
    e.searchPoint = { x: s.x, y: s.y };
    e.searchTime = 4;
  }
  if (s.suspicion >= 1) {
    s.alarm = true;
    s.events.push('alarm');
    return false;
  }
  e.searchTime = Math.max(0, (e.searchTime || 0) - dt);
  const target = lure || (e.searchTime > 0 && e.searchPoint);
  if (target) {
    e.angle = Math.atan2(target.y - e.y, target.x - e.x);
    if (dist(e, target) > 45) navigate(e, target, s, dt, 65, move, 15);
  } else e.angle = Math.PI / 2 + Math.sin(s.time * 0.45 + e.anchorX) * 0.7;
  return true;
}
