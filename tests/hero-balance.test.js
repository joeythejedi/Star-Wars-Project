import test from 'node:test';
import assert from 'node:assert/strict';
import { capBossPowerDamage, recoveryRate, whirlingDefenceMitigation } from '../src/characters/runtime/hero-balance.js';
test('Sidious cannot erase a named boss, rival or giant with one cast, regardless of amplified input damage', () => {
  for (const boss of [
    { objectiveBoss: true },
    { duelHero: 'maul' },
    { arenaGiant: {} },
    { kind: 'boss' },
    { variant: 'boss-vault' },
  ]) {
    assert.equal(capBossPowerDamage({ ...boss, maxHp: 1000 }, 1e9, 'sidious'), 250);
  }
  assert.equal(capBossPowerDamage({ kind: 'droid', maxHp: 100 }, 1e6, 'sidious'), 1e6);
  assert.equal(capBossPowerDamage({ objectiveBoss: true, maxHp: 1000 }, 100, 'sidious'), 100);
});
test('sustained recovery has consistent proportions while recent hits reduce Durge recovery and spin always permits chip damage', () => {
  for (const max of [100, 180, 400]) {
    assert(Math.abs(recoveryRate('shaakti', max) / max - 0.04) < 1e-12);
    assert(Math.abs(recoveryRate('durge', max) / max - 0.03) < 1e-12);
    assert(recoveryRate('durge', max, true) < recoveryRate('durge', max));
  }
  assert(whirlingDefenceMitigation > 0 && whirlingDefenceMitigation < 0.3);
});
