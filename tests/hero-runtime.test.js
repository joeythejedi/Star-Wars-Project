import { readFileSync } from 'node:fs';
import { gameVersion } from '../src/game/game-version.js';
import { onlineProtocol } from '../src/modes/online/online-rules.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { heroAbilitySpecs } from '../src/characters/definitions/hero-powers.js';
import {
  heroRuntimes,
  primaryChannelActive,
  secondJumpPresentation,
} from '../src/characters/runtime/hero-runtime.js';
import {
  createOnlineMatch,
  onlineInput,
  stepOnlineMatch,
} from '../src/modes/online/online-simulation.js';

test('all hero runtimes reference the canonical hero/power blueprints rather than a second catalogue', () => {
  assert.deepEqual(Object.keys(heroRuntimes), Object.keys(heroes));
  for (const [id, r] of Object.entries(heroRuntimes)) {
    assert.equal(r.definition, heroes[id]);
    assert.equal(r.power, heroAbilitySpecs[id]);
  }
});
test('continuous primary policy is identical for held input, guard, interaction, pause, exhaustion and stun', () => {
  for (const id of ['plagueis', 'sidious']) {
    const input = { fire: true, energy: 50 };
    assert(primaryChannelActive(id, input));
    for (const block of [
      { fire: false },
      { guard: true },
      { working: true },
      { active: false },
      { energy: 1 },
      { stunned: true },
    ])
      assert(!primaryChannelActive(id, { ...input, ...block }));
  }
  assert(!primaryChannelActive('rex', { fire: true, energy: 100 }));
});
const input = (seq, extra = {}) => ({
  seq,
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  fire: false,
  guard: false,
  revive: false,
  jump: 0,
  ability: 0,
  dodge: 0,
  reload: 0,
  ...extra,
});
function duel(a = 'plagueis', b = 'anakin') {
  const s = createOnlineMatch(
    { mode: 'duel', map: 'geonosis' },
    [
      { id: 'a', hero: a },
      { id: 'b', hero: b },
    ],
    () => 0.2
  );
  s.stage = 'combat';
  Object.assign(s.players[0], { x: -12, y: 0, z: 25 });
  Object.assign(s.players[1], { x: -12, y: 0, z: 15, hp: 10000, maxHp: 10000 });
  return s;
}
test('1v1 Plagueis keeps the stream active between damage ticks, damages the rival, and releases without an old beam event', () => {
  const s = duel(),
    p = s.players[0],
    target = s.players[1];
  for (let i = 1; i <= 14; i++) {
    onlineInput(s, p.id, input(i, { fire: true }));
    stepOnlineMatch(s, 0.05);
    assert(p.channel);
  }
  assert(target.hp < 10000);
  assert(s.events.every((e) => e.type !== 'beam'));
  assert(p.lightningTargets.includes(target.id));
  onlineInput(s, p.id, input(15));
  stepOnlineMatch(s, 0.05);
  assert(!p.channel);
  onlineInput(s, p.id, input(16, { fire: true, guard: true }));
  stepOnlineMatch(s, 0.05);
  assert(!p.channel);
});
test('1v1 directional double jumps use the same presentation recipe for forward/back/side travel; float heroes never flip', () => {
  for (const [x, z] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]) {
    const s = duel('anakin'),
      p = s.players[0];
    Object.assign(p, { y: 2, vy: 1, jumps: 1 });
    onlineInput(s, p.id, input(1, { x, z, jump: 1 }));
    stepOnlineMatch(s, 0.01);
    const expected = secondJumpPresentation('anakin', { x, z });
    assert.equal(p.jumps, 2);
    assert.deepEqual(p.flipAxis, expected.axis);
    assert(p.flipElapsed !== null);
  }
  for (const id of ['plagueis', 'sidious', 'vader', 'vizsla', 'talzin', 'bokatan'])
    assert.equal(secondJumpPresentation(id).elapsed, null);
  assert.equal(secondJumpPresentation('anakin', { x: 0, z: 1 }).axis.x, 1);
});

test('online compatibility includes the shipped game release, so old character clients cannot silently join a newer server', () => {
  assert.equal(
    gameVersion,
    JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version
  );
  assert(onlineProtocol.endsWith(':' + gameVersion));
  assert.notEqual(onlineProtocol, 3);
  assert.notEqual(onlineProtocol, '3:6.52.0');
});
