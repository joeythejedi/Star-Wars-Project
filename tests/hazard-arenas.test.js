import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hazardArenaProfiles,
  createHazardArenaLayout,
  hazardFloorAt,
} from '../src/modes/arena/hazard-arena-content.js';
import {
  onlineSolids,
  onlineFloorAt,
  onlineMaps,
  onlineDuelMaps,
} from '../src/modes/online/online-rules.js';
import {
  createOnlineMatch,
  stepOnlineMatch,
  onlineInput,
} from '../src/modes/online/online-simulation.js';
import { createOnlineNavigation } from '../src/modes/online/online-navigation.js';
const seats = [
  { id: 'a', hero: 'rex' },
  { id: 'b', hero: 'obiwan' },
];
test('all three maps share floors and stay available in Arena and Boss Battle with real holes', () => {
  for (const id of Object.keys(hazardArenaProfiles)) {
    assert(onlineMaps.some(([map]) => map === id));
    assert(onlineDuelMaps.some(([map]) => map === id));
    const l = createHazardArenaLayout(id),
      solids = onlineSolids(id);
    for (let x = -45; x < 45; x += 3)
      for (let z = -50; z < 40; z += 3)
        assert.equal(hazardFloorAt(l, x, z, 0.65), onlineFloorAt(solids, x, z, 0.65));
    assert.equal(hazardFloorAt(l, ...l.spawn, 0.65), 0);
  }
  assert.equal(hazardFloorAt(createHazardArenaLayout('arena-ilum-caves'), 0, -5), null);
  assert.equal(hazardFloorAt(createHazardArenaLayout('arena-jabba-flotilla'), 23.5, 15), null);
  assert.equal(hazardFloorAt(createHazardArenaLayout('arena-mustafar-river'), 12, 10), null);
});
test('falling defeats a human fighter even through defensive powers and advances the 1v1 round', () => {
  for (const map of Object.keys(hazardArenaProfiles)) {
    const s = createOnlineMatch({ mode: 'duel', map }, seats);
    s.stage = 'combat';
    const p = s.players[1];
    Object.assign(p, {
      x: map === 'arena-mustafar-river' ? 12 : map === 'arena-jabba-flotilla' ? 24 : 0,
      z: map === 'arena-mustafar-river' ? 10 : map === 'arena-jabba-flotilla' ? 15 : -5,
      y: -14,
      soresu: 6,
      dodge: 1,
    });
    stepOnlineMatch(s, 0.05);
    assert(p.dead);
    assert.equal(p.hp, 0);
    assert.equal(s.players[0].score, 1);
  }
});
test('a normal single-jump blaster hero can jump from the barge to the skiff', () => {
  const s = createOnlineMatch({ mode: 'duel', map: 'arena-jabba-flotilla' }, seats);
  s.stage = 'combat';
  const p = s.players[0];
  Object.assign(p, { x: 21.7, y: 0, z: 15, yaw: 0 });
  for (let i = 0; i < 18; i++) {
    onlineInput(s, p.id, { seq: i, x: 1, z: 0, yaw: 0, pitch: 0, jump: 1 });
    stepOnlineMatch(s, 0.04);
  }
  assert(p.x > 25);
  assert(p.y >= 0);
  assert(!p.dead);
});
test('troop navigation routes round the ice chasm without walking on unsupported space', () => {
  const solids = onlineSolids('arena-ilum-caves'),
    nav = createOnlineNavigation(solids),
    unit = { x: 0, z: 25, y: 0, radius: 0.65 };
  for (let i = 0; i < 1200; i++) {
    nav.step(unit, { x: 0, z: -30 }, 5, 0.05);
    assert.equal(onlineFloorAt(solids, unit.x, unit.z, 0.65), 0);
  }
  assert(Math.hypot(unit.x, unit.z + 30) < 4);
});

test('troops forced over an edge fall and die instead of hovering and blocking wave completion', () => {
  const s = createOnlineMatch({ mode: 'coop', map: 'arena-ilum-caves' }, seats, () => 0.2);
  s.stage = 'combat';
  s.wave = 1;
  s.queue = [{ type: 'troop', id: 'droid' }];
  for (let i = 0; i < 70; i++) stepOnlineMatch(s, 0.05);
  s.spawnClock = 999;
  s.queue = [{ type: 'troop', id: 'droid' }];
  const e = s.enemies[0];
  Object.assign(e, { x: 0, z: -5, y: 0, lastAttacker: 'a' });
  for (let i = 0; i < 70; i++) stepOnlineMatch(s, 0.05);
  assert(e.dead);
  assert.equal(e.hp, 0);
  assert.equal(s.players[0].kills, 1);
});

test('a downed teammate falling below a platform becomes a casualty immediately, without an underground revive marker', () => {
  const s = createOnlineMatch({ mode: 'coop', map: 'arena-jabba-flotilla' }, seats);
  s.stage = 'combat';
  s.queue = [{ type: 'troop', id: 'droid' }];
  s.spawnClock = 999;
  Object.assign(s.players[0], { hp: 0, down: true, bleedout: 20, x: 24, z: 15, y: -14 });
  stepOnlineMatch(s, 0.05);
  assert(s.players[0].dead);
  assert(!s.players[0].down);
  assert.equal(s.players[0].bleedout, 0);
  assert.equal(s.stage, 'combat');
});

test('walking into a skiff gap cannot snap a falling fighter up through the opposite deck', () => {
  const s = createOnlineMatch({ mode: 'duel', map: 'arena-jabba-flotilla' }, seats);
  s.stage = 'combat';
  const p = s.players[0];
  Object.assign(p, { x: 21.7, y: 0, z: 15, yaw: 0 });
  for (let i = 0; i < 80 && !p.dead; i++) {
    onlineInput(s, p.id, { seq: i, x: 1, z: 0, yaw: 0, pitch: 0 });
    stepOnlineMatch(s, 0.04);
  }
  assert(p.dead);
  assert(p.y < 0);
});
