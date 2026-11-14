import { capitalAssault, capitalCore } from '../src/modes/starfighter/capital-assault-rules.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createOnlineMatch,
  onlineInput,
  onlineSnapshot,
  stepOnlineMatch,
  clearOnlineInputs,
} from '../src/modes/online/online-simulation.js';
import { spaceCraft, spaceAbilities } from '../src/modes/starfighter/space-content.js';
const seats = [
  { id: 'a', hero: 'anakin', name: 'A', craft: 'delta7', token: 'never-public' },
  { id: 'b', hero: 'vader', name: 'B', craft: 'ywing' },
];
const match = () => {
  const s = createOnlineMatch({ mode: 'starfighter' }, seats);
  s.stage = 'combat';
  return s;
};
function tick(s, seconds) {
  for (let t = 0; t < seconds - 1e-7; t += 0.05) stepOnlineMatch(s, Math.min(0.05, seconds - t));
}
function hit(s, target, owner, damage) {
  s.bolts.push({
    id: ++s.entityId,
    owner,
    x: target.x,
    y: target.y,
    z: target.z,
    dx: 0,
    dy: 0,
    dz: 0,
    speed: 0,
    damage,
    life: 1,
    kind: 'laser',
    interior: target.capital || null,
  });
}
test('flight shares current craft, excludes private seat data and starts with two capitals', () => {
  const s = match();
  assert.equal(s.players[0].hp, spaceCraft.delta7.hull);
  assert.equal(s.players[1].torpedoes, spaceCraft.ywing.torpedoes);
  assert.equal(s.capitals.length, 2);
  assert.ok(!JSON.stringify(onlineSnapshot(s)).includes('never-public'));
});
test('destroyed fighter waits exactly ten simulation seconds, capital progress survives', () => {
  const s = match(),
    p = s.players[0];
  p.invulnerable = 0;
  s.capitals[0].hp = 1234;
  hit(s, p, 'b', 999);
  tick(s, 0.05);
  assert.equal(p.dead, true);
  assert.equal(p.respawn, 10);
  tick(s, 9.95);
  assert.equal(p.dead, true);
  tick(s, 0.05);
  assert.equal(p.dead, false);
  assert.equal(p.hp, p.maxHp);
  assert.equal(s.capitals[0].hp, 1234);
  assert.equal(s.stage, 'combat');
});
function expose(s, cap, owner) {
  cap.phase = 'exposed';
  cap.phaseTime = 20;
  cap.shield = 0;
  cap.hp = 100;
  const core = capitalCore(cap),
    p = s.players.find((p) => p.id === owner);
  p.x = core.x;
  p.y = core.y;
  p.z = core.z + cap.inward * 10;
  hit(s, core, owner, 200);
}
test('only reactor destruction wins; simultaneous reactor destruction draws', () => {
  const s = match();
  expose(s, s.capitals[1], 'a');
  tick(s, 0.05);
  assert.equal(s.stage, 'ended');
  assert.equal(s.winner, 'a');
  const d = match();
  expose(d, d.capitals[0], 'b');
  expose(d, d.capitals[1], 'a');
  tick(d, 0.05);
  assert.equal(d.stage, 'ended');
  assert.equal(d.winner, null);
});
test('shared craft signature uses original energy, cooldown and duration', () => {
  const s = match(),
    p = s.players[0];
  onlineInput(s, 'a', { seq: 1, ability: 1, x: 0, z: 0, yaw: 0, pitch: 0 });
  tick(s, 0.05);
  assert.equal(p.power.kind, 'overdrive');
  assert.equal(p.abilityCooldown, spaceAbilities.overdrive.cooldown);
  assert.equal(p.energy, 70);
  assert.equal(p.power.remaining, 5);
  clearOnlineInputs(s);
  tick(s, 1);
  assert.ok(p.abilityCooldown < 16);
});
test('incoming shots are swept, friendly capital is safe and projectile pool bounded', () => {
  const s = match(),
    c = s.capitals[1];
  s.bolts.push({
    id: 1,
    owner: 'a',
    x: 0,
    y: 0,
    z: -300,
    dx: 0,
    dy: 0,
    dz: -1,
    speed: 4000,
    damage: 100,
    life: 2,
    kind: 'laser',
  });
  tick(s, 0.05);
  assert.equal(c.shield, capitalAssault.shields - 100);
  hit(s, s.capitals[0], 'a', 9999);
  tick(s, 0.05);
  assert.equal(s.capitals[0].hp, capitalAssault.hull);
  tick(s, 1);
  assert.equal(s.bolts.length, 0);
});
