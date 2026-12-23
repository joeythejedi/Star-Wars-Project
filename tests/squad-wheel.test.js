import test from 'node:test';
import assert from 'node:assert/strict';
import { callSquad, updateSquad } from '../src/combat/tactics.js';
test('flank sends troopers to opposite sides and regroup recalls them to Rex', () => {
  const s = {
    heroId: 'rex',
    x: 230,
    y: 240,
    angle: 0,
    squadTime: 12,
    events: [],
    obstacles: [],
    enemies: [{ x: 520, y: 240 }],
    bullets: [],
  };
  callSquad(s);
  function order(command) {
    updateSquad(s, { command }, 0.01, { move: () => {}, lineBlocked: () => false });
  }
  order('flank');
  assert.ok(s.squad[0].destination.y > 240);
  assert.ok(s.squad[1].destination.y < 240);
  order('regroup');
  assert.equal(s.squad[0].destination.y, 270);
  assert.equal(s.squad[1].destination.y, 270);
  assert.equal(s.events.length, 2);
});
