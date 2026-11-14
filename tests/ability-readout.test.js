import test from 'node:test';
import assert from 'node:assert/strict';
import { abilityReadout } from '../src/combat/ability-readout.js';
test('active duration and cooldown remain separate, and zero-cost abilities have finite readiness', () => {
  const r = abilityReadout({
    name: 'Renewal',
    cooldown: 17.7,
    cooldownDuration: 18,
    energy: 60,
    cost: 45,
    active: 5.7,
  });
  assert.equal(r.state, 'CD 17.7s');
  assert.equal(r.active, 'ACTIVE 5.7s');
  assert(r.progress >= 0 && r.progress <= 1);
  const swap = abilityReadout({ name: 'Swap', energy: 0, cost: 0 });
  assert.equal(swap.progress, 1);
  assert.equal(swap.state, 'READY');
  const empty = abilityReadout({ name: 'Power', cost: 40, energy: 15 });
  assert.equal(empty.state, 'NEEDS 40 ENERGY');
  assert.equal(empty.active, '');
});
