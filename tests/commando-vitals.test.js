import test from 'node:test';
import assert from 'node:assert/strict';
import { commandoVitals } from '../src/combat/commando-vitals.js';
import { createKaiju, beginKaiju, stepKaiju } from '../src/modes/kaiju/kaiju-simulation.js';

test('Delta checkpoints preserve wounded/downed troops, clamp build health and reject malformed helpers', () => {
  const snapshot = [
    { hp: 0, down: true },
    { hp: 7, down: false },
    { hp: 26, down: false },
  ];
  assert.deepEqual(commandoVitals(snapshot), [
    { hp: 0, down: true },
    { hp: 7, down: false },
    { hp: 18, down: false },
  ]);
  assert.deepEqual(commandoVitals(snapshot, 26), snapshot);
  for (const value of [
    undefined,
    [],
    snapshot.slice(0, 2),
    [...snapshot, snapshot[0]],
    snapshot.map((m) => ({ ...m, hp: Infinity })),
    snapshot.map((m) => ({ ...m, hp: -1 })),
    snapshot.map((m) => ({ ...m, down: 'yes' })),
    [{ hp: 1, down: true }, ...snapshot.slice(1)],
  ])
    assert.equal(commandoVitals(value), null);
  assert.equal(snapshot[2].hp, 26);
});
test('Kaiju revival leaves living wounded helpers alone and all-standing requests spend no resources', () => {
  const s = createKaiju({
    beast: 'gorog',
    blaster: 'commandos',
    saber: 'mace',
    difficulty: 'training',
  });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = s.supportTimer = s.broodClock = 999;
  s.commandos = [18, 7, 3];
  const energy = s.team.blaster.energy;
  stepKaiju(s, { ability: true }, 0.01);
  assert.equal(s.team.blaster.energy, energy);
  assert.equal(s.team.blaster.cooldown, 0);
  assert.deepEqual(s.commandos, [18, 7, 3]);
  s.commandos = [0, 7, 3];
  stepKaiju(s, { ability: true }, 0.01);
  assert.deepEqual(s.commandos, [18, 7, 3]);
  assert(s.team.blaster.energy < energy);
  assert(s.team.blaster.cooldown > 0);
});
