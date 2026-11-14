import test from 'node:test';
import assert from 'node:assert/strict';
import { kaijuAttackReadout } from '../src/modes/kaiju/kaiju-threats.js';
const hazard = (extra = {}) => ({
  shape: 'circle',
  x: 0,
  z: 0,
  radius: 4,
  age: 0,
  warning: 1,
  duration: 2,
  attackName: 'nearby',
  ...extra,
});
test('nearby incoming danger outranks old distant impacts, while active danger underfoot stays urgent', () => {
  const s = {
    player: { x: 0, z: 0 },
    hazards: [hazard({ x: 100, z: 100, age: 2, attackName: 'old distant' }), hazard({ age: 0.25 })],
  };
  assert.equal(kaijuAttackReadout(s).name, 'NEARBY');
  assert.equal(kaijuAttackReadout(s).remaining, 0.75);
  s.hazards.push(hazard({ age: 1.2, attackName: 'underfoot' }));
  assert.equal(kaijuAttackReadout(s).name, 'UNDERFOOT');
});
test('lanes and fan directions matter when choosing danger, and no remaining hazards clears the readout', () => {
  const s = {
    player: { x: 0, z: 0 },
    hazards: [
      hazard({
        shape: 'line',
        x: 15,
        z: -10,
        end: { x: 15, z: 10 },
        radius: 1,
        age: 1.2,
        attackName: 'far lane',
      }),
      hazard(),
    ],
  };
  assert.equal(kaijuAttackReadout(s).name, 'NEARBY');
  s.hazards[0] = hazard({
    shape: 'cone',
    x: 0,
    z: 10,
    angle: 0,
    spread: 0.4,
    radius: 30,
    age: 1.2,
    attackName: 'facing away',
  });
  assert.equal(kaijuAttackReadout(s).name, 'NEARBY');
  s.hazards = [];
  assert.equal(kaijuAttackReadout(s), null);
});
test('travelling shockwaves count down to arrival at the player, and passed crests stop warning', () => {
  const wave = hazard({
    travellingWave: true,
    inner: 0,
    radius: 20,
    warning: 1,
    duration: 4,
    age: 1.5,
  });
  const s = { player: { x: 10, z: 0 }, hazards: [wave] };
  assert.equal(kaijuAttackReadout(s).remaining, 1.5);
  wave.age = 3.2;
  assert.equal(kaijuAttackReadout(s), null);
});
