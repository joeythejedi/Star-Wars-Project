export const showcaseRoutes = {
  cargo: {
    id: 'cruiser-escape',
    name: 'The failing cruiser',
    description:
      'A sequential three-control escape across a failing auxiliary deck. Fire lanes warn before igniting; late hull tilt changes the return route. Completed controls are retry checkpoints.',
    mode: 'sabotage',
    setpiece: 'cruiser',
    hazard: null,
    relayPoints: [
      { x: 130, y: 110 },
      { x: 450, y: 220 },
      { x: 770, y: 110 },
    ],
    exit: { x: 450, y: 495 },
    count: 12,
    deadline: 150,
    objective:
      'Secure the three deck controls in order, then reach the escape hatch. Avoid warned fire lanes.',
    outcome:
      'The auxiliary deck was stabilized long enough to reach the escape hatch. Ahsoka’s rescue, Anakin’s bargain and Cad Bane’s escape remain established events.',
  },
  siege: {
    id: 'skybridge',
    name: 'Across the breaking skybridge',
    description:
      'Cross suspended slabs with committed dashes. Slabs warn before falling; keep moving toward the three controls. A fall damages vitality and returns you to your last safe slab.',
    mode: 'sabotage',
    setpiece: 'bridge',
    hazard: null,
    relayPoints: [
      { x: 260, y: 280 },
      { x: 540, y: 280 },
      { x: 810, y: 280 },
    ],
    exit: { x: 840, y: 280 },
    spawnPoints: [
      { x: 100, y: 280 },
      { x: 810, y: 280 },
    ],
    enemyPool: ['jetpack', 'jetpack', 'sniper'],
    count: 10,
    deadline: 140,
    objective:
      'Cross the gaps with Q, secure three controls in order and reach the far platform. Slabs collapse behind you.',
    outcome:
      'Maul crossed a failing service skybridge during the original local breakout. The Siege of Mandalore and Ahsoka’s eventual victory remain fixed.',
  },
  'padme-hostages': {
    id: 'moving-shuttle',
    name: 'The last shuttle',
    description:
      'Escort the workers through a service courtyard and board a moving shuttle during its boarding windows. A local contact can arrange a twelve-second ceasefire at the cost of the cargo manifest.',
    mode: 'escort',
    setpiece: 'evac',
    hazard: null,
    escortWaypoints: [
      { x: 140, y: 350 },
      { x: 450, y: 290 },
      { x: 700, y: 155 },
      { x: 720, y: 80 },
    ],
    count: 12,
    deadline: 150,
    objective:
      'Board at least two workers onto the moving shuttle while its ramp is open. Protect them with gadgets or arrange the local ceasefire.',
    outcome:
      'The workers who boarded the shuttle escaped this original side encounter. Padmé’s established hostage-crisis history and fate are unchanged.',
  },
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function configureShowcase(s, m) {
  if (!m.setpiece) return s;
  s.setpiece = {
    type: m.setpiece,
    ordered: m.setpiece !== 'evac',
    clock: 7,
    hazards: [],
    stage: 0,
    lastSafe: { x: s.x, y: s.y },
  };
  // Set-piece geometry is deliberate, so ordinary map props cannot obstruct its route.
  s.baseWalls = [];
  s.doors = [];
  s.obstacles = [];
  s.mapRelays = null;
  s.sideBombs = [];
  s.turrets = [];
  s.conversation = null;
  s.casualty = null;
  s.relic = null;
  s.intelCaches = [];
  s.terminals = [];
  s.cameras = [];
  s.barrels = [];
  if (m.setpiece === 'bridge') {
    s.x = 100;
    s.y = 280;
    s.mapName = 'Mandalore / failing service span';
    s.medStations = [{ x: 100, y: 280, used: false }];
    s.setpiece.lastSafe = { x: 100, y: 280 };
    s.setpiece.slabs = [210, 350, 490, 630].map((x) => ({
      x,
      y: 240,
      w: 100,
      h: 80,
      life: null,
      down: false,
    }));
  } else if (m.setpiece === 'cruiser') {
    s.mapName = 'Auxiliary cruiser / failing deck';
    s.medStations = [{ x: 110, y: 420, used: false }];
    s.baseWalls = [
      { x: 260, y: 100, w: 55, h: 110, hp: 140, maxHp: 140 },
      { x: 585, y: 300, w: 55, h: 110, hp: 140, maxHp: 140 },
    ];
    s.obstacles = [...s.baseWalls];
  } else {
    s.mapName = 'Relief courtyard / moving shuttle';
    s.medStations = [{ x: 110, y: 400, used: false }];
    s.conversation = { x: 180, y: 420, requested: false, resolved: false };
    s.setpiece.shuttle = { x: 720, y: 80, open: false };
  }
  return s;
}
export function checkpointStage(s) {
  return s.setpiece?.ordered ? s.relays.filter((r) => r.progress >= 1).length : 0;
}
export function restoreFieldCheckpoint(s, c) {
  if (!s.setpiece?.ordered || !c || c.routeId !== s.routeId) return;
  const stage = Math.max(0, Math.min(3, c.stage));
  for (let i = 0; i < stage; i++) s.relays[i].progress = 1;
  if (stage) {
    const p = s.relays[stage - 1];
    s.x = p.x;
    s.y = p.y + 25;
    s.setpiece.lastSafe = { x: s.x, y: s.y };
  }
  s.restoredStage = stage;
}
export function stepShowcase(s, input, dt, { hurt, move }) {
  const p = s.setpiece;
  if (!p) return;
  p.stage = checkpointStage(s);
  if (p.type === 'cruiser') {
    p.clock -= dt;
    if (p.clock <= 0) {
      const x = [250, 650, 450][Math.floor(s.time / 9) % 3];
      p.hazards.push({ x, warning: 1.5, life: 1.6 });
      p.clock = 9;
    }
    for (const h of p.hazards) {
      if (h.warning > 0) h.warning -= dt;
      else {
        h.life -= dt;
        if (h.life > 0 && Math.abs(s.x - h.x) < 32 && s.y > 60 && s.y < 490) hurt(s, 18, 0, true);
      }
    }
    p.hazards = p.hazards.filter((h) => h.life > 0);
    if (p.stage >= 2 && !input.interact) move(s, Math.sin(s.time) * dt * 28, dt * 12, s.obstacles);
  } else if (p.type === 'bridge') {
    const slab = p.slabs.find(
      (a) => s.x >= a.x && s.x <= a.x + a.w && s.y >= a.y && s.y <= a.y + a.h
    );
    if (slab && !slab.down && slab.life === null) slab.life = 10;
    for (const a of p.slabs)
      if (a.life !== null && !a.down) {
        a.life -= dt;
        const needed =
          (a.x === 210 && s.relays[0].progress < 1) || (a.x === 490 && s.relays[1].progress < 1);
        if (needed) a.life = Math.max(3, a.life);
        if (a.life <= 0) a.down = true;
      }
    const solid = s.x < 180 || s.x > 760 || (slab && !slab.down);
    if (solid && s.y >= 235 && s.y <= 325 && !s.dash) p.lastSafe = { x: s.x, y: s.y };
    if ((!solid || s.y < 225 || s.y > 335) && !s.dash && !s.fallGrace) {
      hurt(s, 25, 0, true);
      const prior = p.lastSafe,
        stillSafe =
          prior.x < 180 ||
          prior.x > 760 ||
          p.slabs.some((a) => !a.down && prior.x >= a.x && prior.x <= a.x + a.w);
      const next = stillSafe
        ? prior
        : p.slabs
            .filter((a) => !a.down && a.x + a.w / 2 > prior.x)
            .map((a) => ({ x: a.x + a.w / 2, y: 280 }))[0] || { x: 800, y: 280 };
      s.x = next.x;
      s.y = next.y;
      p.lastSafe = { ...next };
      s.fallGrace = 1.2;
    }
    s.fallGrace = Math.max(0, (s.fallGrace || 0) - dt);
  } else {
    p.shuttle.x = 720 + Math.sin(s.time * 0.3) * 80;
    p.shuttle.open = s.time > 5 && s.time % 12 < 5;
    s.extraction.x = p.shuttle.x;
    s.extraction.y = p.shuttle.y;
    if (
      s.truceUntil > s.time &&
      (input.attack || input.heavy || (input.special && s.gadget !== 'smoke'))
    )
      s.truceUntil = 0;
  }
}
export function showcaseStatus(s) {
  const p = s.setpiece;
  if (!p) return '';
  if (p.type === 'bridge') return 'SKYBRIDGE · Q DASHES GAPS · SLABS WARN BEFORE FALLING';
  if (p.type === 'cruiser')
    return `FAILING CRUISER · CONTROL ${Math.min(3, p.stage + 1)}/3${p.stage >= 2 ? ' · HULL TILTING' : ''}`;
  return `${p.shuttle.open ? 'SHUTTLE RAMP OPEN' : 'SHUTTLE CIRCLING · WAIT FOR RAMP'}${s.truceUntil > s.time ? ' · CEASEFIRE ' + Math.ceil(s.truceUntil - s.time) + 's' : ''}`;
}
export function drawShowcase(c, s) {
  const p = s.setpiece;
  if (!p) return;
  c.save();
  if (p.type === 'bridge') {
    c.fillStyle = '#061020';
    c.fillRect(170, 40, 600, 470);
    for (let i = 0; i < 13; i++) {
      c.fillStyle = '#557e9c12';
      c.fillRect(185 + i * 46, 80 + (i % 3) * 70, 20, 340);
    }
    for (const a of p.slabs) {
      if (a.down) {
        c.strokeStyle = '#6688a233';
        c.strokeRect(a.x, a.y, a.w, a.h);
        continue;
      }
      c.fillStyle = a.life !== null && a.life < 3 ? '#7c5549' : '#405768';
      c.fillRect(a.x, a.y, a.w, a.h);
      c.fillStyle = '#c5d8d447';
      c.fillRect(a.x, a.y, a.w, 3);
      c.strokeStyle = '#829da788';
      c.strokeRect(a.x, a.y, a.w, a.h);
      if (a.life !== null) {
        c.fillStyle = '#f0ca97';
        c.font = '8px monospace';
        c.fillText(Math.ceil(a.life) + 's', a.x + 35, a.y + 47);
      }
    }
  }
  if (p.type === 'cruiser')
    for (const h of p.hazards) {
      c.fillStyle = h.warning > 0 ? '#ffbe7718' : '#ef975b55';
      c.strokeStyle = '#f5bf88';
      c.setLineDash(h.warning > 0 ? [6, 6] : []);
      c.fillRect(h.x - 32, 60, 64, 430);
      c.strokeRect(h.x - 32, 60, 64, 430);
      c.setLineDash([]);
    }
  if (p.type === 'evac') {
    const a = p.shuttle;
    c.fillStyle = '#8ca6b5';
    c.beginPath();
    c.moveTo(a.x - 45, a.y - 20);
    c.lineTo(a.x + 35, a.y - 20);
    c.lineTo(a.x + 55, a.y);
    c.lineTo(a.x + 35, a.y + 20);
    c.lineTo(a.x - 45, a.y + 20);
    c.fill();
    c.fillStyle = '#193d56';
    c.fillRect(a.x + 10, a.y - 12, 24, 18);
    c.fillStyle = a.open ? '#a0e6ba' : '#c6ac85';
    c.fillRect(a.x - 20, a.y + 20, 40, a.open ? 30 : 4);
    c.font = '9px monospace';
    c.fillText(a.open ? 'BOARD NOW' : 'RAMP CLOSED', a.x - 30, a.y + 66);
  }
  c.restore();
}
