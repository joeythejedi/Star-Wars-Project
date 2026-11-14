import test from 'node:test';
import assert from 'node:assert/strict';
import { arenaWave, arenaTroopThreat } from '../src/modes/arena/survival-arena-rules.js';
const roster = {
  troops: [
    'droid',
    'security',
    'clone-trooper',
    'heavy',
    'droideka',
    'magna',
    'repair',
    'clone-medic',
    'commando',
    'sniper-droideka',
  ],
  heroes: ['maul'],
  kaijus: ['rancor'],
};
test('Easy opens with small ordinary patrols, then introduces stronger enemies gradually', () => {
  for (const random of [() => 0, () => 0.5, () => 0.9999]) {
    const second = arenaWave(2, roster, random, 'easy');
    assert(second.members.length <= 4);
    assert(second.members.every((m) => m.type === 'troop' && arenaTroopThreat(m.id) === 1));
    for (let wave = 1; wave < 8; wave++) {
      const plan = arenaWave(wave, roster, random, 'easy');
      assert(plan.members.every((m) => m.type === 'troop'));
      assert(!plan.members.some((m) => /droideka|magna/.test(m.id)));
    }
  }
});
test('Easy budgets for troop strength, rivals and giants together; higher difficulties retain their pace', () => {
  for (let wave = 1; wave <= 100; wave++) {
    for (const random of [() => 0, () => 0.7, () => 0.999]) {
      const plan = arenaWave(wave, roster, random, 'easy');
      const cost = plan.members.reduce(
        (n, m) => n + (m.type === 'hero' ? 6 : m.type === 'kaiju' ? 10 : arenaTroopThreat(m.id)),
        0
      );
      assert(cost <= Math.min(34, 2 + wave), `wave ${wave}: ${cost}`);
      assert(plan.members.length <= 15);
    }
    for (const difficulty of ['medium', 'hard', 'nightmare'])
      assert.deepEqual(
        arenaWave(wave, roster, () => 0.9, difficulty),
        arenaWave(wave, roster, () => 0.9)
      );
  }
  assert(arenaWave(8, roster, () => 0, 'easy').members.some((m) => m.type === 'hero'));
  assert(arenaWave(14, roster, () => 0, 'easy').members.some((m) => m.type === 'kaiju'));
});
