import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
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

test('every Hunger Games roster character resolves to an existing portrait asset', () => {
  for (const id of Object.keys(heroes)) {
    const portrait = originalPortraitFor(id) || portraitFor(id) || heroes[id].portrait;
    assert.ok(portrait, `${id} has a portrait mapping`);
    assert.equal(existsSync(portrait), true, `${id} portrait exists at ${portrait}`);
  }
  assert.equal(portraitFor('bane'), 'assets/portraits/repainted/bane.webp');
  assert.equal(portraitFor('zannah'), 'assets/portraits/repainted/zannah.webp');
});
