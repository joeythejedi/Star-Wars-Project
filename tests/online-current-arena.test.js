import { heroes } from '../src/characters/definitions/hero-catalog.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  onlineMaps,
  onlineSolids,
  solidAt,
  onlineFirstKaijuWave,
  onlineFloorAt,
} from '../src/modes/online/online-rules.js';
import {
  createOnlineMatch,
  stepOnlineMatch,
  chooseOnlinePerk,
  onlineInput,
} from '../src/modes/online/online-simulation.js';
import { createOnlineNavigation } from '../src/modes/online/online-navigation.js';
function match(map, difficulty = 'normal') {
  const s = createOnlineMatch(
    { mode: 'coop', map, difficulty },
    [
      { id: 'a', hero: 'plagueis', name: 'A' },
      { id: 'b', hero: 'rex', name: 'B' },
    ],
    () => 0.2
  );
  for (const p of s.players) p.hp = p.maxHp = 1e7;
  return s;
}
function advanceTo(s, wave) {
  for (let guard = 0; s.wave < wave && guard < 10000; guard++) {
    if (s.stage === 'combat') {
      s.queue = [];
      s.enemies.forEach((e) => (e.dead = true));
    }
    if (s.stage === 'upgrade')
      for (const p of s.players) if (!p.choice) chooseOnlinePerk(s, p.id, p.offers[0]);
    stepOnlineMatch(s, 0.05);
  }
  assert.equal(s.wave, wave);
  for (let i = 0; i < 100 && s.stage === 'countdown'; i++) stepOnlineMatch(s, 0.05);
  for (let i = 0; i < 100 && (s.queue.length || s.arrivals.length); i++) stepOnlineMatch(s, 0.05);
}
test('all sixteen online arenas place players and naturally scheduled giants inside clear geometry', () => {
  for (const [map] of onlineMaps) {
    const s = match(map);
    for (const p of s.players) assert.ok(!solidAt(s.solids, p.x, p.z, 0.65), map + ' player');
    advanceTo(s, 6);
    const giants = s.enemies.filter((e) => e.type === 'kaiju');
    assert.equal(giants.length, 1, map);
    assert.equal(s.enemies.length, 1, map + ' first giant arrives alone');
    for (const g of giants) {
      assert.ok(!solidAt(s.solids, g.arrival.x, g.arrival.z, g.radius), map + ' giant arrival');
      assert.equal(
        onlineFloorAt(s.solids, g.arrival.x, g.arrival.z, g.radius),
        0,
        map + ' supported giant arrival'
      );
    }
  }
});
test('Easy naturally schedules its first giant on wave fourteen, with no infantry obscuring it', () => {
  const s = match('mandalore', 'easy');
  assert.equal(onlineFirstKaijuWave('easy'), 14);
  advanceTo(s, 14);
  assert.equal(s.enemies.length, 1);
  assert.equal(s.enemies[0].type, 'kaiju');
  assert.ok(
    !solidAt(s.solids, s.enemies[0].arrival.x, s.enemies[0].arrival.z, s.enemies[0].radius)
  );
});
test('Plagueis channels his shared lightning within personal range, damages hostiles, stops with F and never draws a basic beam', () => {
  const s = match('geonosis');
  s.stage = 'combat';
  s.wave = 1;
  s.queue = [{ type: 'troop', id: 'droid' }];
  s.spawnClock = 999;
  const p = s.players[0];
  p.x = 0;
  p.z = 5;
  p.yaw = 0;
  s.enemies = [
    {
      id: 'target',
      type: 'troop',
      kind: 'droid',
      x: 0,
      y: 0,
      z: 0,
      hp: 1000,
      maxHp: 1000,
      fireClock: 999,
      stun: 0,
      choked: 0,
      windup: 0,
      attack: 0,
      dead: false,
    },
  ];
  s.enemies.push(
    { ...s.enemies[0], id: 'second', x: 1 },
    { ...s.enemies[0], id: 'behind', z: 8 },
    { ...s.enemies[0], id: 'too-far', z: -20 }
  );
  onlineInput(s, 'a', { seq: 1, x: 0, z: 0, yaw: 0, pitch: 0, fire: true });
  stepOnlineMatch(s, 0.05);
  assert.equal(p.channel, true);
  assert.equal(s.enemies[0].hp, 1000 - heroes.plagueis.damage);
  assert.equal(s.enemies[1].hp, 1000 - heroes.plagueis.damage);
  assert.equal(s.enemies[2].hp, 1000);
  assert.equal(s.enemies[3].hp, 1000);
  assert.ok(!s.events.some((e) => e.type === 'beam' && e.owner === p.id));
  onlineInput(s, 'a', { seq: 2, x: 0, z: 0, yaw: 0, pitch: 0, fire: true, revive: true });
  stepOnlineMatch(s, 0.05);
  assert.equal(p.channel, false);
});
test('navigation keeps static occupancy and a bounded set of fields across moving players and squad targets', () => {
  const nav = createOnlineNavigation(onlineSolids('mandalore'));
  for (let i = 0; i < 70; i++)
    for (const radius of [0.65, 3.1])
      nav.step({ x: 0, z: 0, y: 0, radius }, { x: Math.sin(i) * 20, z: Math.cos(i) * 20 }, 3, 0.05);
  assert.equal(nav.stats.occupancyGrids, 2);
  assert.ok(nav.stats.fields <= 24);
  assert.ok(nav.stats.builds > 24);
  nav.reset();
  assert.equal(nav.stats.fields, 0);
});
