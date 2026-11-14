import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  weakPoint,
  currentPhase,
} from '../src/modes/kaiju/kaiju-simulation.js';
function ready(hero = 'plagueis') {
  const s = createKaiju({ beast: 'gorog', blaster: hero, saber: 'anakin', difficulty: 'training' });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = 999;
  s.supportTimer = 999;
  return s;
}
test('armour closure and an elevated out-of-reach opening explain zero-damage casts without bypassing counters', () => {
  const s = ready(),
    before = s.phaseHp;
  stepKaiju(s, { ability: true }, 0.05);
  assert.match(s.message, /ARMOUR CLOSED.*COUNTERS/);
  assert.equal(s.phaseHp, before);
  assert(s.team.blaster.cooldown > 0);
  s.team.blaster.cooldown = 0;
  s.team.blaster.energy = 100;
  stepKaiju(s, {}, 0.05);
  s.completed = currentPhase(s).count;
  s.recovery = 10;
  const w = weakPoint(s);
  Object.assign(s.player, { x: w.x, z: w.z + 2, y: 0, yaw: Math.PI });
  stepKaiju(s, { ability: true }, 0.05);
  assert.match(s.message, /OUT OF REACH/);
  assert.equal(s.phaseHp, before);
});
test('directional powers tell the player to face an exposed target, and nearby minions are identified separately', () => {
  const s = ready();
  s.minions = [
    {
      id: 'test-minion',
      x: 0,
      z: 19,
      y: 1,
      radius: 1,
      hp: 500,
      warning: 0,
      cooldown: 999,
      windup: 0,
    },
  ];
  Object.assign(s.player, { x: 0, z: 20, y: 0, yaw: Math.PI });
  stepKaiju(s, { ability: true }, 0.05);
  assert.match(s.message, /MINIONS IN REACH/);
  assert(s.minions[0].hp < 500);
  const a = ready();
  a.phase = 1;
  a.targets = [];
  a.completed = currentPhase(a).count;
  a.recovery = 20;
  const w = weakPoint(a);
  Object.assign(a.player, { x: w.x, z: w.z + 8, y: 0, yaw: 0 });
  stepKaiju(a, { ability: true }, 0.05);
  assert.match(a.message, /FACE THE EXPOSED/);
});
