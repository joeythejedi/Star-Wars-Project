// Six keyboard-and-pointer terminal games. No mission state is owned here.
export const chroniclePuzzleKinds = [
  'signal',
  'cipher',
  'breaker',
  'manifest',
  'patrol',
  'reactor',
];
export function createChroniclePuzzle(kind, random = Math.random) {
  const base = { kind, selected: 0, round: 0, feedback: '', won: false };
  if (kind === 'patrol')
    return {
      ...base,
      x: 0,
      y: 4,
      turn: 0,
      key: false,
      feedback:
        'Reach the key at centre, then the exit. Patrols move after every step. Pale arrows show their next square. R restarts.',
    };
  if (kind === 'reactor')
    return {
      ...base,
      values: [0, 0, 0],
      target: [1, 2, 3],
      feedback:
        'Each press adds one to this capacitor and two to the next, wrapping after 3. Match all three blue targets. R resets.',
    };
  if (kind === 'signal')
    return {
      ...base,
      cursor: 0,
      target: 3,
      edges: [[1, 4], [0, 2], [1, 6], [7], [0, 5], [4, 6], [2, 5, 7], [3, 6]],
      visited: [0],
      feedback: 'Trace IN 1 to OUT 4. Select a linked node; avoid revisiting nodes. R restarts.',
    };
  if (kind === 'cipher') {
    const offset = 1 + Math.floor(random() * 3);
    return {
      ...base,
      offset,
      answer: 0,
      code: [2, 5, 1].map((x) => (x + offset) % 8),
      feedback:
        'The calibration pair reveals the shift. Decode each transmitted number (wrap after 8). Select 1–8.',
    };
  }
  if (kind === 'breaker')
    return {
      ...base,
      loads: [2, 3, 4, 2, 3, 4],
      on: [false, false, false, false, false, false],
      target: 9,
      feedback:
        'Power the evacuation bus: select breakers totaling exactly 9. Enter tests the load.',
    };
  const items = [
    { icon: 'MED', weight: 2 },
    { icon: 'FUEL', weight: 4 },
    { icon: 'PART', weight: 3 },
  ];
  return {
    ...base,
    items,
    orders: [
      { icon: 'MED', weight: 2 },
      { icon: 'PART', weight: 3 },
      { icon: 'FUEL', weight: 4 },
      { icon: 'MED', weight: 2 },
    ],
    feedback: 'Dispatch the matching cargo. Use its label and mass; each order must match both.',
  };
}
export function chroniclePuzzleInput(s, action) {
  if (s.won) return;
  if (s.kind === 'patrol') {
    if (action === 'reset') {
      Object.assign(s, { x: 0, y: 4, turn: 0, key: false });
      return;
    }
    const move = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[action];
    if (!move) return;
    const x = s.x + move[0],
      y = s.y + move[1];
    if (x < 0 || x > 4 || y < 0 || y > 4 || (x === 1 && y === 2) || (x === 3 && y === 2)) return;
    s.turn++;
    s.x = x;
    s.y = y;
    if ((y === 1 && x === s.turn % 5) || (y === 3 && x === 4 - (s.turn % 5))) {
      s.x = 0;
      s.y = 4;
      s.feedback =
        'Patrol spotted you. The collected key stays safe; plan around the next marked square.';
      return;
    }
    if (x === 2 && y === 2) s.key = true;
    s.won = x === 4 && y === 0 && s.key;
    return;
  }
  if (s.kind === 'reactor') {
    if (action === 'reset') {
      s.values = [0, 0, 0];
      return;
    }
    if (action === 'left') s.selected = (s.selected + 2) % 3;
    if (action === 'right') s.selected = (s.selected + 1) % 3;
    const i = Number.isInteger(action) ? action : action === 'submit' ? s.selected : null;
    if (i === null || i < 0 || i > 2) return;
    s.values[i] = (s.values[i] + 1) % 4;
    s.values[(i + 1) % 3] = (s.values[(i + 1) % 3] + 2) % 4;
    s.won = s.values.every((v, j) => v === s.target[j]);
    return;
  }
  if (action === 'reset') {
    if (s.kind === 'signal') {
      s.cursor = 0;
      s.visited = [0];
      s.feedback = 'Trace a fresh route to OUT 4.';
    }
    return;
  }
  const n = s.kind === 'breaker' ? 6 : s.kind === 'manifest' ? 3 : 8;
  if (action === 'left') s.selected = (s.selected + n - 1) % n;
  if (action === 'right') s.selected = (s.selected + 1) % n;
  if (action === 'up') s.selected = (s.selected + n - 4) % n;
  if (action === 'down') s.selected = (s.selected + 4) % n;
  const i = Number.isInteger(action) ? action : action === 'submit' ? s.selected : null;
  if (i === null || i < 0 || i >= n) return;
  s.selected = i;
  if (s.kind === 'signal') {
    if (!s.edges[s.cursor].includes(i) || s.visited.includes(i)) {
      s.feedback = 'No unused connection. R restarts the route.';
      return;
    }
    s.cursor = i;
    s.visited.push(i);
    s.won = i === s.target;
  } else if (s.kind === 'cipher') {
    const expected = [2, 5, 1][s.round];
    if (i === expected) {
      s.round++;
      s.won = s.round === 3;
      s.feedback = 'Decoded. Next transmission.';
    } else s.feedback = 'Shift backwards from the transmitted value. Calibration stays visible.';
  } else if (s.kind === 'breaker') {
    if (action === 'submit') {
      const total = s.loads.reduce((a, v, j) => a + (s.on[j] ? v : 0), 0);
      if (total === s.target) s.won = true;
      else
        s.feedback =
          total > s.target
            ? 'Overloaded. Disconnect a breaker.'
            : 'Underpowered. Connect another breaker.';
    } else s.on[i] = !s.on[i];
  } else {
    const item = s.items[i],
      order = s.orders[s.round];
    if (item.icon === order.icon && item.weight === order.weight) {
      s.round++;
      s.won = s.round === s.orders.length;
      s.feedback = 'Cargo dispatched. Read the next order.';
    } else s.feedback = 'Wrong cargo. Match the label and mass on the order.';
  }
}
