import test from 'node:test';
import assert from 'node:assert/strict';
import { heroControlHints } from '../src/characters/runtime/hero-control-hints.js';
import { canSaberGuard } from '../src/characters/runtime/hero-guard.js';
import { kaijuAttackReadout } from '../src/modes/kaiju/kaiju-threats.js';
test('guard, double jump, float and weapon-swap hints follow actual hero rules', () => {
  assert.doesNotMatch(heroControlHints('rex', { kaiju: true }), /guard|double/);
  assert.match(heroControlHints('anakin', { kaiju: true }), /guard.*double jump/);
  assert.match(heroControlHints('plagueis', { kaiju: true }), /guard.*slow fall/);
  assert.match(heroControlHints('grievous', { kaiju: true }), /guard/);
  assert.doesNotMatch(heroControlHints('grievous', { kaiju: true }), /double jump/);
  assert.doesNotMatch(heroControlHints('vizsla', { kaiju: true, blasterMode: true }), /guard/);
  assert.equal(canSaberGuard('vizsla', true), false);
});
test('danger text offers parry only to an active hero who can guard', () => {
  for (const hero of ['rex', 'plagueis']) {
    const s = {
      config: { blaster: hero },
      beast: { phases: [{ role: 'blaster' }] },
      phase: 0,
      player: { x: 0, z: 0 },
      hazards: [
        {
          shape: 'circle',
          x: 0,
          z: 0,
          radius: 4,
          age: 0,
          warning: 1,
          duration: 1,
          parryable: true,
        },
      ],
    };
    assert.equal(kaijuAttackReadout(s).counter.includes('saber guard'), hero === 'plagueis');
  }
});
