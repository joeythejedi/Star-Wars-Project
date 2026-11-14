// Normalized pressure keeps the same counterplay on Story, Nightmare and giant-sized rival health.
export function beginRegrowth(recentlyHurt = false) {
  return { quiet: recentlyHurt ? 0 : 2, pressure: 0, window: 0, broken: false };
}
export function pressureRegrowth(state, damage, maxHp) {
  if (
    !state ||
    state.broken ||
    !(damage > 0) ||
    !Number.isFinite(damage) ||
    !(maxHp > 0) ||
    !Number.isFinite(maxHp)
  )
    return false;
  state.quiet = 0;
  if (state.window <= 0) state.pressure = 0;
  state.pressure += Math.min(damage, maxHp) / maxHp;
  state.window = 1.2;
  state.broken = state.pressure >= 0.25 - 1e-9;
  return state.broken;
}
export function stepRegrowth(state, dt) {
  if (!state || state.broken || !(dt > 0) || !Number.isFinite(dt)) return 0;
  const healingSeconds = Math.max(0, dt - Math.max(0, 2 - state.quiet));
  state.quiet += dt;
  state.window = Math.max(0, state.window - dt);
  if (!state.window) state.pressure = 0;
  return healingSeconds;
}
