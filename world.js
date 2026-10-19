const rect = (x, y, w, h) => ({ x, y, w, h, hp: 140, maxHp: 140, destructible: true });
export const maps = {
  'forward-battery': {
    name: 'Geonosis / forward battery',
    walls: [
      rect(200, 130, 105, 55),
      rect(595, 130, 105, 55),
      rect(190, 335, 115, 45),
      rect(595, 335, 115, 45),
      rect(395, 340, 110, 28),
    ],
    doors: [],
    relays: [
      { x: 115, y: 100 },
      { x: 450, y: 170 },
      { x: 790, y: 420 },
    ],
  },
  'assembly-floor': {
    name: 'Anaxes / assembly floor',
    walls: [
      rect(200, 110, 115, 95),
      rect(585, 110, 115, 95),
      rect(200, 340, 115, 95),
      rect(585, 340, 115, 95),
      rect(425, 235, 50, 65),
    ],
    doors: [],
    relays: [
      { x: 115, y: 100 },
      { x: 450, y: 140 },
      { x: 790, y: 440 },
    ],
  },

  'relay-yard': {
    name: 'Relay yard / service alleys',
    walls: [
      rect(290, 70, 30, 140),
      rect(290, 320, 30, 160),
      rect(580, 70, 30, 140),
      rect(580, 320, 30, 160),
    ],
    doors: [
      { x: 290, y: 210, w: 30, h: 110 },
      { x: 580, y: 210, w: 30, h: 110 },
    ],
    relays: [
      { x: 140, y: 100 },
      { x: 450, y: 100 },
      { x: 770, y: 420 },
    ],
  },
  'archive-wings': {
    name: 'Archive / three wings',
    walls: [
      rect(180, 190, 210, 25),
      rect(510, 190, 210, 25),
      rect(180, 350, 210, 25),
      rect(510, 350, 210, 25),
    ],
    doors: [{ x: 390, y: 190, w: 120, h: 25 }],
    relays: [
      { x: 110, y: 100 },
      { x: 780, y: 100 },
      { x: 780, y: 450 },
    ],
  },
  'hangar-crossing': {
    name: 'Hangar / cargo crossways',
    walls: [
      rect(200, 110, 120, 90),
      rect(580, 110, 120, 90),
      rect(200, 350, 120, 90),
      rect(580, 350, 120, 90),
    ],
    doors: [],
    relays: [
      { x: 110, y: 100 },
      { x: 450, y: 110 },
      { x: 790, y: 450 },
    ],
  },
  'garden-ruins': {
    name: 'Ruins / broken cloisters',
    walls: [
      rect(210, 100, 45, 120),
      rect(645, 100, 45, 120),
      rect(320, 320, 90, 45),
      rect(490, 320, 90, 45),
    ],
    doors: [],
    relays: [
      { x: 110, y: 110 },
      { x: 450, y: 170 },
      { x: 790, y: 420 },
    ],
  },
  'reactor-trench': {
    name: 'Reactor / maintenance trenches',
    walls: [
      rect(180, 160, 190, 35),
      rect(530, 160, 190, 35),
      rect(180, 340, 190, 35),
      rect(530, 340, 190, 35),
    ],
    doors: [{ x: 370, y: 160, w: 160, h: 35 }],
    relays: [
      { x: 110, y: 100 },
      { x: 450, y: 260 },
      { x: 790, y: 450 },
    ],
  },
  skybridge: {
    name: 'Skybridge / divided terraces',
    walls: [
      rect(230, 100, 35, 150),
      rect(230, 340, 35, 120),
      rect(635, 100, 35, 150),
      rect(635, 340, 35, 120),
    ],
    doors: [{ x: 230, y: 250, w: 35, h: 90 }],
    relays: [
      { x: 100, y: 100 },
      { x: 450, y: 100 },
      { x: 800, y: 450 },
    ],
  },
};
export const missionMaps = {
  geonosis: 'forward-battery',
  'ember-entry': 'relay-yard',
  'rex-christophsis': 'hangar-crossing',
  'rex-anaxes': 'assembly-floor',
  'obiwan-citadel': 'archive-wings',
  'obiwan-geonosis': 'hangar-crossing',
  'obiwan-ryloth': 'garden-ruins',
  'ventress-ledger': 'skybridge',
  'ventress-quarzite': 'hangar-crossing',
  'dooku-serenno': 'archive-wings',
  'dooku-obadiah': 'skybridge',
  'padme-scanners': 'reactor-trench',
  'padme-cato': 'archive-wings',
  'lantern-extract': 'hangar-crossing',
  'market-nodes': 'reactor-trench',
  'market-mechanic': 'archive-wings',
  'ahsoka-ilum': 'garden-ruins',
  'ember-rescue': 'garden-ruins',
  'rex-saleucami': 'garden-ruins',
};
export function mapFor(m) {
  return maps[m.layoutId || missionMaps[m.id]];
}
export function obstructed(x, y, r, obstacles) {
  return obstacles.some(
    (o) =>
      Math.hypot(
        x - Math.max(o.x, Math.min(x, o.x + o.w)),
        y - Math.max(o.y, Math.min(y, o.y + o.h))
      ) < r
  );
}
export function clearLine(a, b, obstacles, r = 3) {
  const length = Math.hypot(b.x - a.x, b.y - a.y),
    n = Math.max(2, Math.ceil(length / 15));
  for (let i = 1; i < n; i++)
    if (obstructed(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, r, obstacles))
      return false;
  return true;
}
export function navigate(unit, target, s, dt, speed, move, radius = 15) {
  if (clearLine(unit, target, s.obstacles, radius)) {
    unit.navPath = null;
    const a = Math.atan2(target.y - unit.y, target.x - unit.x);
    move(unit, Math.cos(a) * speed * dt, Math.sin(a) * speed * dt, s.obstacles, radius);
    return;
  }
  unit.navClock = Math.max(0, (unit.navClock || 0) - dt);
  const key =
    Math.round(target.x / 30) + ',' + Math.round(target.y / 30) + ':' + (s.navRevision || 0);
  if (!unit.navPath || !unit.navClock || unit.navKey !== key) {
    unit.navPath = findPath(unit, target, s.obstacles, radius);
    unit.navClock = 0.7;
    unit.navKey = key;
  }
  const next = unit.navPath?.[0];
  if (!next) return;
  const a = Math.atan2(next.y - unit.y, next.x - unit.x);
  move(unit, Math.cos(a) * speed * dt, Math.sin(a) * speed * dt, s.obstacles, radius);
  if (Math.hypot(next.x - unit.x, next.y - unit.y) < 12) unit.navPath.shift();
}
export function findPath(from, to, obstacles, r = 15) {
  const cols = 30,
    rows = 18,
    size = 30,
    index = (x, y) => y * cols + x;
  const open = (x, y) =>
    x >= 0 &&
    x < cols &&
    y >= 0 &&
    y < rows &&
    !obstructed(15 + x * size, 15 + y * size, r, obstacles);
  let sx = Math.max(0, Math.min(cols - 1, Math.floor(from.x / size))),
    sy = Math.max(0, Math.min(rows - 1, Math.floor(from.y / size)));
  let tx = Math.max(0, Math.min(cols - 1, Math.floor(to.x / size))),
    ty = Math.max(0, Math.min(rows - 1, Math.floor(to.y / size)));
  if (!open(tx, ty)) {
    let best = null;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++)
        if (open(x, y) && (!best || Math.hypot(x - tx, y - ty) < best.d))
          best = { x, y, d: Math.hypot(x - tx, y - ty) };
    if (!best) return [];
    tx = best.x;
    ty = best.y;
  }
  const queue = [[sx, sy]],
    parents = new Map([[index(sx, sy), null]]);
  let goal = null;
  for (let q = 0; q < queue.length; q++) {
    const [x, y] = queue[q];
    if (x === tx && y === ty) {
      goal = index(x, y);
      break;
    }
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy,
        k = index(nx, ny);
      if (open(nx, ny) && !parents.has(k)) {
        parents.set(k, index(x, y));
        queue.push([nx, ny]);
      }
    }
  }
  if (goal === null) return [];
  const path = [];
  let k = goal;
  while (parents.get(k) !== null) {
    path.unshift({ x: 15 + (k % cols) * size, y: 15 + Math.floor(k / cols) * size });
    k = parents.get(k);
  }
  return path;
}
export function createWorld(m, oldWalls) {
  const map = mapFor(m),
    walls = (map?.walls || oldWalls).map((o) => ({
      ...o,
      hp: o.hp || 140,
      maxHp: o.maxHp || 140,
      destructible: o.destructible ?? true,
    })),
    doors = (map?.doors || []).map((d, i) => ({
      ...d,
      id: i,
      door: true,
      open: false,
      progress: 0,
      destructible: false,
    }));
  return {
    mapName: map?.name || m.location,
    mapRelays: map?.relays,
    baseWalls: walls,
    doors,
    obstacles: [...walls, ...doors],
    navRevision: 0,
    lightsOff: false,
    cameras: m.stealth ? [{ x: 740, y: 125, hp: 35, angle: Math.PI, active: true }] : [],
    medStations: [{ x: 100, y: 420, used: false }],
    intelCaches: [{ x: 800, y: 430, collected: false }],
    terminals: m.stealth ? [{ x: 110, y: 150, used: false }] : [],
    sideBombs: ['sabotage', 'control'].includes(m.mode)
      ? [
          { x: 130, y: 250, progress: 0, timer: 65 },
          { x: 770, y: 280, progress: 0, timer: 80 },
        ]
      : [],
    fires: [],
  };
}
export function rebuildWorld(s) {
  s.obstacles = [...s.baseWalls.filter((w) => w.hp > 0), ...s.doors.filter((d) => !d.open)];
  s.navRevision++;
}
export function damageCover(s, x, y, damage) {
  const wall = s.baseWalls.find(
    (w) => w.hp > 0 && x >= w.x - 4 && x <= w.x + w.w + 4 && y >= w.y - 4 && y <= w.y + w.h + 4
  );
  if (!wall) return false;
  wall.hp = Math.max(0, wall.hp - damage);
  if (!wall.hp) {
    rebuildWorld(s);
    s.events.push('explosion');
  }
  return true;
}

export function segmentHit(from, to, obstacles, r = 3) {
  const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 5));
  for (let i = 1; i <= n; i++) {
    const p = { x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n };
    if (obstructed(p.x, p.y, r, obstacles)) return p;
  }
  return null;
}
