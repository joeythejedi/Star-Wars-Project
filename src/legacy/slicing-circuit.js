export function slicingRules(difficulty = 'medium', training = false) {
  if (training) return { width: 4, height: 3, layers: 1, seconds: 120, penalty: 5 };
  return (
    {
      easy: { width: 4, height: 3, layers: 2, seconds: 150, penalty: 5 },
      medium: { width: 4, height: 3, layers: 3, seconds: 150, penalty: 7 },
      hard: { width: 5, height: 4, layers: 3, seconds: 150, penalty: 8 },
      nightmare: { width: 5, height: 4, layers: 4, seconds: 160, penalty: 10 },
    }[difficulty] || slicingRules('medium')
  );
}
const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export function circuitPorts(tile) {
  return (tile.type === 'elbow' ? [0, 1] : [0, 2]).map((port) => (port + tile.rotation) % 4);
}
export function traceSlicingCircuit(board) {
  let x = 0,
    y = board.inputRow,
    entry = 3;
  const lit = [],
    visited = new Set();
  for (let i = 0; i < board.tiles.length * 2; i++) {
    const id = y * board.width + x,
      key = `${id}:${entry}`;
    if (visited.has(key)) break;
    visited.add(key);
    const ports = circuitPorts(board.tiles[id]);
    if (!ports.includes(entry)) break;
    lit.push(id);
    const exit = ports.find((port) => port !== entry);
    if (x === board.width - 1 && y === board.outputRow && exit === 1)
      return { lit, complete: true };
    x += directions[exit][0];
    y += directions[exit][1];
    if (x < 0 || x >= board.width || y < 0 || y >= board.height) break;
    entry = (exit + 2) % 4;
  }
  return { lit, complete: false };
}
export function createSlicingBoard(random, width = 4, height = 3) {
  const row = Math.floor(height / 2),
    start = row * width,
    goal = start + width - 1;
  const path = [start],
    seen = new Set(path);
  const minimum = width + height;
  let budget = 4000;
  function visit(id) {
    if (--budget <= 0) return false;
    if (id === goal) return path.length >= minimum;
    const x = id % width,
      y = Math.floor(id / width);
    const moves = directions
      .map(([dx, dy]) => ({ x: x + dx, y: y + dy, order: random() }))
      .filter(
        (p) => p.x >= 0 && p.x < width && p.y >= 0 && p.y < height && !seen.has(p.y * width + p.x)
      )
      .sort((a, b) => a.order - b.order);
    for (const move of moves) {
      const next = move.y * width + move.x;
      if (next === goal && path.length + 1 < minimum) continue;
      path.push(next);
      seen.add(next);
      if (visit(next)) return true;
      seen.delete(next);
      path.pop();
    }
    return false;
  }
  if (!visit(start)) {
    path.length = 0;
    path.push(start);
    for (let y = row - 1; y >= 0; y--) path.push(y * width);
    for (let x = 1; x < width; x++) path.push(x);
    for (let y = 1; y <= row; y++) path.push(y * width + width - 1);
  }
  const tiles = Array.from({ length: width * height }, () => ({
    type: random() < 0.5 ? 'straight' : 'elbow',
    rotation: Math.floor(random() * 4),
  }));
  const solution = tiles.map((tile) => tile.rotation);
  const direction = (a, b) =>
    directions.findIndex(
      ([dx, dy]) =>
        (b % width) - (a % width) === dx && Math.floor(b / width) - Math.floor(a / width) === dy
    );
  path.forEach((id, index) => {
    const ports = [
      index === 0 ? 3 : direction(id, path[index - 1]),
      index === path.length - 1 ? 1 : direction(id, path[index + 1]),
    ];
    const type = (ports[0] + 2) % 4 === ports[1] ? 'straight' : 'elbow';
    tiles[id].type = type;
    solution[id] = [0, 1, 2, 3].find((rotation) => {
      const p = circuitPorts({ type, rotation });
      return ports.every((port) => p.includes(port));
    });
  });
  const board = { width, height, inputRow: row, outputRow: row, tiles, solution };
  // Never hand the player an already connected layer, including accidental alternate paths.
  while (traceSlicingCircuit(board).complete)
    tiles[start].rotation = (tiles[start].rotation + 1) % 4;
  return board;
}
