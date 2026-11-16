const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// The existing escort director owns survival/travel; this stage secures the ejected recorder.
export function updatePilotRecorder(state, dt, player, working, recorder, enemies, api) {
  if (state.captured[0]) return null;
  const near = distance(player, recorder) < 3.5;
  const blocked = enemies.some((e) => !e.dead && distance(e.root.position, recorder) < 7);
  if (!near || blocked || !working) state.progress = 0;
  else state.progress = Math.min(2, state.progress + dt);
  const prompt = near
    ? blocked
      ? 'Clear the recorder patrol'
      : `Hold F · Recover flight recorder · ${(2 - state.progress).toFixed(1)}s · ${Math.round((state.progress / 2) * 100)}%`
    : '';
  if (state.progress >= 2) {
    state.captured[0] = true;
    state.progress = 0;
    api.objective?.();
    api.checkpoint?.();
  }
  return { prompt };
}
