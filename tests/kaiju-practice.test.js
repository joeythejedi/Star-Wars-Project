import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  currentPhase,
  recentKaijuDamage,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { recordKaijuClear } from '../src/modes/kaiju/kaiju-records.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
test('each practice phase initializes independently, slows simulation and cannot count as a clear', () => {
  for (const beast of kaijus)
    for (const [i, p] of beast.phases.entries()) {
      const s = createKaiju({ beast: beast.id, practicePhase: i + 1, practiceSpeed: 50 });
      assert.equal(currentPhase(s), p);
      beginKaiju(s);
      stepKaiju(s, {}, 0.04);
      assert.equal(s.time, 0.02);
      s.status = 'won';
      assert.equal(recordKaijuClear(s, {}), false);
    }
});
test('defeat summary groups damage by source and drops older hits', () => {
  const hit = { source: 'tail-swipe', amount: 5, time: 21 };
  assert.deepEqual(recentKaijuDamage({ time: 28, recentHits: [{ ...hit, time: 3 }, hit, hit] }), [
    'tail swipe · 10 HP',
  ]);
});
