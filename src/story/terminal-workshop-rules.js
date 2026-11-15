export const workshopKinds = ['cargo', 'valves'];
export function createWorkshop(kind, difficulty = 'medium') {
  if (kind === 'valves')
    return {
      kind,
      values: [0.5, 0.5, 0.5],
      targets: [0.25, 0.7, 0.4],
      selected: 0,
      stable: 0,
      tolerance: difficulty === 'easy' ? 0.09 : 0.065,
      feedback: 'Balance all three blue target bands. Hold them together for two seconds.',
    };
  return {
    kind,
    round: 0,
    x: 1,
    y: 3,
    crates: [
      [2, 2],
      [4, 2],
    ],
    pads: [
      [2, 1],
      [4, 1],
    ],
    feedback: 'Push each cargo crate onto a blue docking pad. R restores this layout.',
  };
}
export function workshopInput(s, action) {
  if (s.won) return;
  if (s.kind === 'valves') {
    if (action === 'left') s.selected = (s.selected + 2) % 3;
    if (action === 'right') s.selected = (s.selected + 1) % 3;
    return;
  }
  if (action === 'reset') {
    const round = s.round;
    Object.assign(s, createWorkshop('cargo'));
    s.round = round;
    if (round === 1) {
      s.y = 1;
      s.pads = [
        [2, 3],
        [4, 3],
      ];
    }
    return;
  }
  const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[action];
  if (!d) return;
  const blocked = (x, y) => x < 1 || x > 5 || y < 1 || y > 3 || (x === 3 && y === 2);
  const x = s.x + d[0],
    y = s.y + d[1];
  if (blocked(x, y)) return;
  const crate = s.crates.find((c) => c[0] === x && c[1] === y);
  if (crate) {
    const nx = x + d[0],
      ny = y + d[1];
    if (blocked(nx, ny) || s.crates.some((c) => c[0] === nx && c[1] === ny)) return;
    crate[0] = nx;
    crate[1] = ny;
  }
  s.x = x;
  s.y = y;
  if (s.pads.every((p) => s.crates.some((c) => c[0] === p[0] && c[1] === p[1]))) {
    s.round++;
    if (s.round >= 2) s.won = true;
    else {
      s.x = 1;
      s.y = 1;
      s.crates = [
        [2, 2],
        [4, 2],
      ];
      s.pads = [
        [2, 3],
        [4, 3],
      ];
      s.feedback = 'First bay secured. Dock the second cargo batch.';
    }
  }
}
export function stepWorkshop(s, dt, { vertical = 0 } = {}) {
  if (s.won || s.kind !== 'valves') return;
  s.values[s.selected] = Math.max(0, Math.min(1, s.values[s.selected] + vertical * dt * 0.35));
  const good = s.values.every((v, i) => Math.abs(v - s.targets[i]) <= s.tolerance);
  s.stable = good ? s.stable + dt : 0;
  if (s.stable >= 2) s.won = true;
}
