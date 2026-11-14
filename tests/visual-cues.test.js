import test from 'node:test';
import assert from 'node:assert/strict';
import { readinessCue, attackCue } from '../src/ui/visual-cues.js';
test('objective and attack cues differ by shape, words and line style rather than colour alone', () => {
  assert.notEqual(readinessCue(true).shape, readinessCue(false).shape);
  assert.equal(readinessCue(false).label, 'LOCKED');
  assert.equal(readinessCue(true).label, 'READY');
  assert.equal(attackCue('Jump the crest').symbol, '↑');
  assert.equal(attackCue('Parry the claw').symbol, '◈');
  assert.equal(attackCue('Move aside').symbol, '↔');
  assert.notEqual(attackCue('', true).border, attackCue('', false).border);
});
