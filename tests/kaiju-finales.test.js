import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  hitKaijuTarget,
  vulnerable,
  setKaijuPaused,
} from '../src/modes/kaiju/kaiju-simulation.js';
const advance = (s, n, input = {}) => {
  for (let i = 0; i < n; i++) stepKaiju(s, input, 0.05);
};
function finale(id) {
  const s = createKaiju({ beast: id });
  beginKaiju(s);
  s.phase = 2;
  s.transition = 0;
  s.completed = s.beast.phases[2].count;
  s.recovery = 10;
  s.phaseHp = 1;
  assert(hitKaijuTarget(s, 'weak', 120, s.beast.phases[2].role));
  return s;
}
test('Zillo capture needs grounded occupation, loses charge outside and freezes on pause', () => {
  const s = finale('zillo');
  assert.equal(s.status, 'playing');
  assert(!vulnerable(s));
  assert(!hitKaijuTarget(s, 'weak', 120));
  const f = s.finalObjective;
  Object.assign(s.player, { x: f.x, z: f.z, y: 0 });
  advance(s, 40);
  assert(f.progress > 1.9);
  const before = f.progress;
  setKaijuPaused(s, true);
  advance(s, 100);
  assert.equal(f.progress, before);
  setKaijuPaused(s, false);
  s.player.x += 8;
  advance(s, 10);
  assert(f.progress < before);
  Object.assign(s.player, { x: f.x, z: f.z });
  advance(s, 110);
  assert.equal(s.status, 'won');
  assert.match(s.message, /CAPTURED ALIVE/);
  assert.equal(s.hazards.length, 0);
});
test('Exogorth requires actual extraction; Arena giant remains damage-finished', () => {
  const s = finale('exogorth');
  s.player.x = 20;
  s.player.z = 20;
  advance(s, 10);
  assert.equal(s.status, 'playing');
  Object.assign(s.player, { x: s.finalObjective.x, z: s.finalObjective.z });
  advance(s, 1);
  assert.equal(s.status, 'won');
  assert.match(s.message, /EXTRACTED/);
  const arena = createKaiju({ beast: 'zillo' });
  beginKaiju(arena);
  arena.arena = true;
  arena.phase = 2;
  arena.transition = 0;
  arena.completed = 2;
  arena.recovery = 10;
  arena.phaseHp = 1;
  hitKaijuTarget(arena, 'weak', 120, 'blaster');
  assert.equal(arena.status, 'won');
  assert.equal(arena.finalObjective, undefined);
});
