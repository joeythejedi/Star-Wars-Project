import { shockwaveCrosses } from './kaiju-shockwaves.js';
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const lineDistance = (p, a, b) => {
  const x = b.x - a.x,
    z = b.z - a.z,
    n = x * x + z * z,
    t = n ? Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / n)) : 0;
  return Math.hypot(p.x - a.x - x * t, p.z - a.z - z * t);
};
export function kaijuHazardContains(s, h, p, dt) {
  const d = distance(p, h);
  return h.shape === 'line'
    ? lineDistance(p, h, h.end) <= h.radius + 0.5 &&
        (!h.crush || distance(p, s.boss) < s.beast.bodyRadius + 2)
    : h.shape === 'cone'
      ? d <= h.radius &&
        Math.abs(
          Math.atan2(
            Math.sin(Math.atan2(p.x - h.x, p.z - h.z) - h.angle),
            Math.cos(Math.atan2(p.x - h.x, p.z - h.z) - h.angle)
          )
        ) < h.spread
      : h.travellingWave
        ? shockwaveCrosses(h, d, dt)
        : d <= h.radius && d >= (h.inner || 0);
}
