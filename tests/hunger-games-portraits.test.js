import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { originalPortraitFor, portraitFor } from '../src/ui/portraits.js';
import { paintedPortraits } from '../src/ui/portrait-collection.js';

test('known original portraits take precedence over generated model renders', () => {
  for (const id of ['aayla', 'crosshair']) {
    const portrait = originalPortraitFor(id);
    assert.ok(portrait);
    assert.equal(portraitFor(id), portrait);
    assert.equal(existsSync(portrait), true);
  }
});

test('characters without a local original portrait are identified for a non-model fallback', () => {
  assert.equal(originalPortraitFor('yaddle'), null);
  assert.equal(paintedPortraits.has('yaddle'), true);
});
