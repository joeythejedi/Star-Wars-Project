import { passiveRecoveryState } from '../src/characters/runtime/hero-recovery.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecoveryObserver } from '../src/ui/recovery-feedback.js';
test('recovery feedback reports actual gains, aggregates fractional regeneration and never invents healing on handoffs/restarts', () => {
  const o = createRecoveryObserver();
  const s = { hero: 'shaakti', hp: 50, maxHp: 100, time: 0, running: true };
  assert.equal(o.update(s, 0.05), '');
  assert.match(o.update({ ...s, hp: 60, time: 1 }, 0.05), /\+10 HP/);
  o.reset();
  o.update(s, 0.05);
  let text = '';
  for (let i = 1; i <= 30; i++) text = o.update({ ...s, hp: 50 + i * 0.05, time: i * 0.05 }, 0.05);
  assert.match(text, /\+1 HP/);
  assert.equal(o.update({ ...s, hero: 'yoda', hp: 90, time: 2 }, 0.05), '');
  assert.equal(o.update({ ...s, maxHp: 200, hp: 200, time: 3 }, 0.05), '');
  assert.equal(o.update({ ...s, hp: 100, time: 0 }, 0.05), '');
  assert.equal(o.update({ ...s, hp: 100, time: 1, running: false }, 0.05), '');
});

test('passive regeneration has truthful waiting/active/full-health states only for the two eligible heroes', () => {
  for (const hero of ['bossk', 'plagueis']) {
    assert.match(passiveRecoveryState(hero, 50, 100, 3).message, /REGEN IN 7s/);
    assert.equal(passiveRecoveryState(hero, 50, 100, 10).active, true);
    assert.equal(passiveRecoveryState(hero, 100, 100, 20).message, '');
    assert.equal(passiveRecoveryState(hero, 0, 100, 20).active, false);
  }
  assert.equal(passiveRecoveryState('rex', 50, 100, 20).message, '');
});
