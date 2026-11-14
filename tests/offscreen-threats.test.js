import test from 'node:test';
import assert from 'node:assert/strict';
import { threatBearing } from '../src/combat/offscreen-threats.js';
test('offscreen attack bearings follow camera heading and ignore distant threats', () => {
  const p = { x: 0, z: 0 }, f = { x: 0, z: -1 };
  assert.equal(threatBearing({ x: 0, z: 10 }, p, f).label, 'BEHIND');
  assert.equal(threatBearing({ x: -10, z: 0 }, p, f).label, 'LEFT');
  assert.equal(threatBearing({ x: 10, z: 0 }, p, f).label, 'RIGHT');
  assert.equal(threatBearing({ x: 10, z: 0 }, p, { x: -1, z: 0 }).label, 'BEHIND');
  assert.equal(threatBearing({ x: 0, z: 36 }, p, f), null);
  assert.equal(threatBearing(p, p, f), null);
});
