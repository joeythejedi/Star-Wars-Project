import {
  chroniclePuzzleKinds,
  createChroniclePuzzle,
  chroniclePuzzleInput,
} from './chronicle-puzzle-rules.js';
import {
  workshopKinds,
  createWorkshop,
  workshopInput,
  stepWorkshop,
} from './terminal-workshop-rules.js';
// Pure field-objective rules. Nothing here changes the surrounding mission or its save.
export function toggleLightGrid(lights, index) {
  const next = [...lights];
  const x = index % 3,
    y = Math.floor(index / 3);
  for (const [dx, dy] of [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    const a = x + dx,
      b = y + dy;
    if (a >= 0 && a < 3 && b >= 0 && b < 3) next[b * 3 + a] = !next[b * 3 + a];
  }
  return next;
}
export function solveLightGrid(lights) {
  let best = null;
  for (let mask = 0; mask < 512; mask++) {
    const presses = [];
    let board = lights;
    for (let i = 0; i < 9; i++)
      if (mask & (1 << i)) {
        board = toggleLightGrid(board, i);
        presses.push(i);
      }
    if (board.every((v) => !v) && (!best || presses.length < best.length)) best = presses;
  }
  return best;
}
export function lightGridHint(lights, level) {
  if (level === 1)
    return {
      text: 'Each press changes a cross: that square and its up, down, left and right neighbors. Diagonals stay unchanged.',
    };
  if (level === 2)
    return {
      text: 'Pressing a square twice cancels out. Order does not matter, and a useful move may turn some lights back on.',
    };
  const solution = solveLightGrid(lights);
  return solution?.length
    ? {
        index: solution[0],
        text: `Try square ${solution[0] + 1}, outlined in blue. There is a solution in ${solution.length} more presses from this board.`,
      }
    : { text: 'All lights are off. The grid is clear.' };
}
export function createLightGrid(random) {
  let lights = Array(9).fill(false);
  for (let i = 0; i < 6; i++) lights = toggleLightGrid(lights, Math.floor(random() * 9));
  return lights.some(Boolean) ? lights : toggleLightGrid(lights, 4);
}

export function createTerminalPuzzle(kind, random, difficulty = 'medium') {
  if (chroniclePuzzleKinds.includes(kind)) return createChroniclePuzzle(kind, random);
  if (workshopKinds.includes(kind)) return createWorkshop(kind, difficulty);
  const tier = { easy: 0, medium: 1, hard: 2, nightmare: 3 }[difficulty] ?? 1;
  if (kind === 'memory')
    return {
      kind,
      sequence: Array.from({ length: 6 }, () => Math.floor(random() * 4)),
      round: 0,
      rounds: tier < 1 ? 2 : 3,
      length: 3,
      entered: 0,
      showing: 3.1,
      flash: -1,
      flashTime: 0,
      mistakes: 0,
      feedback: 'Watch the numbered panels.',
    };
  if (kind === 'frequency')
    return {
      kind,
      needle: 0.5,
      targets: [0.18, 0.76, 0.38].map((x) => x + (random() - 0.5) * 0.08),
      round: 0,
      charge: 0,
      tolerance: [0.065, 0.05, 0.043, 0.038][tier],
      feedback: 'Move the needle into the blue signal, then hold Space.',
    };
  return {
    kind: 'timing',
    phase: 0,
    speed: [0.42, 0.5, 0.58, 0.64][tier],
    center: 0.65,
    width: [0.23, 0.19, 0.16, 0.14][tier],
    round: 0,
    mistakes: 0,
    feedback: 'Stop the moving line inside the green band.',
  };
}
export function terminalPuzzleInput(s, action) {
  if (chroniclePuzzleKinds.includes(s.kind)) return chroniclePuzzleInput(s, action);
  if (workshopKinds.includes(s.kind)) return workshopInput(s, action);
  if (s.won || s.lost) return;
  if (
    s.kind === 'memory' &&
    Number.isInteger(action) &&
    action >= 0 &&
    action < 4 &&
    s.showing <= 0
  ) {
    s.flash = action;
    s.flashTime = 0.25;
    if (s.sequence[s.entered] !== action) {
      s.mistakes++;
      s.entered = 0;
      s.showing = s.length * 0.8 + 0.7;
      s.feedback = 'Sequence missed. Watch again; the pattern stays the same.';
    } else if (++s.entered === s.length) {
      s.round++;
      s.entered = 0;
      if (s.round >= s.rounds) s.won = true;
      else {
        s.length++;
        s.showing = s.length * 0.8 + 0.7;
        s.feedback = 'Channel restored. Watch the longer sequence.';
      }
    }
  }
  if (s.kind === 'timing' && action === 'submit') {
    if (Math.abs(s.phase - s.center) <= s.width / 2) {
      s.round++;
      if (s.round >= 3) s.won = true;
      else {
        s.center = s.round === 1 ? 0.28 : 0.73;
        s.phase = 0;
        s.feedback = 'Pin secured. Release, then stop the next pin.';
      }
    } else {
      s.mistakes++;
      s.feedback = 'Outside the band. Wait for the next pass.';
    }
  }
}
export function stepTerminalPuzzle(s, dt, { direction = 0, submit = false, vertical = 0 } = {}) {
  if (chroniclePuzzleKinds.includes(s.kind)) return;
  if (workshopKinds.includes(s.kind)) return stepWorkshop(s, dt, { vertical });
  if (s.won || s.lost) return;
  if (s.kind === 'memory') {
    const wasShowing = s.showing > 0;
    s.showing = Math.max(0, s.showing - dt);
    if (wasShowing && s.showing === 0) s.feedback = 'Your turn · repeat the sequence.';
    s.flashTime = Math.max(0, s.flashTime - dt);
  }
  if (s.kind === 'frequency') {
    s.needle = Math.max(0, Math.min(1, s.needle + direction * dt * 0.45));
    const good = Math.abs(s.needle - s.targets[s.round]) <= s.tolerance;
    s.charge = good && submit ? s.charge + dt : 0;
    if (s.charge >= 0.7) {
      s.round++;
      s.charge = 0;
      s.feedback = 'Signal locked. Tune the next frequency.';
    }
    if (s.round >= 3) s.won = true;
  }
  if (s.kind === 'timing') s.phase = (s.phase + s.speed * dt) % 1;
}
