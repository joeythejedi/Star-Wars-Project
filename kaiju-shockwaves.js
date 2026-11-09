// One clock drives both the visible crest and its narrow ground-contact band.
export const shockwaveHalfWidth = 0.65;
export function shockwaveRadius(h, age = h.age) {
  const start = h.inner || 0;
  const travel = Math.max(0, Math.min(1, (age - h.warning) / h.duration));
  return start + (h.radius - start) * travel;
}
export function shockwaveCrosses(h, distance, dt) {
  if (h.age < h.warning) return false;
  const previous = shockwaveRadius(h, h.age - dt);
  const current = shockwaveRadius(h);
  // Sweep the last frame's travel too, so the crest cannot skip a player at low FPS.
  return distance >= previous - shockwaveHalfWidth && distance <= current + shockwaveHalfWidth;
}
