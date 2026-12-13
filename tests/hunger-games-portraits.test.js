import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { originalPortraitFor, portraitFor } from '../src/ui/portraits.js';

test('local project portraits are available for model-render-only characters', () => {
  for (const id of ['aayla', 'bokatan', 'commandos', 'crosshair', 'durge', 'quigon', 'yaddle']) {
    const portrait = originalPortraitFor(id);
    assert.ok(portrait);
    assert.equal(existsSync(portrait), true);
  }
  assert.equal(originalPortraitFor('crosshair'), 'assets/portraits/crosshair.svg');
  assert.equal(portraitFor('yaddle'), originalPortraitFor('yaddle'));
});
