import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { hungerGamesCategoryMatches } from '../src/modes/hunger-games/hunger-games-rules.js';
import { originalPortraitFor, portraitFor } from '../src/ui/portraits.js';

test('local project portraits are available for model-render-only characters', () => {
  for (const id of ['aayla', 'bokatan', 'commandos', 'crosshair', 'durge', 'quigon', 'yaddle']) {
    const portrait = originalPortraitFor(id);
    assert.ok(portrait);
    assert.equal(existsSync(portrait), true);
  }
  assert.equal(originalPortraitFor('crosshair'), 'assets/portraits/crosshair.svg');
  assert.equal(portraitFor('yaddle'), originalPortraitFor('yaddle'));
  for (const id of ['bane', 'zannah']) {
    assert.equal(portraitFor(id), `assets/portraits/${id}.svg`);
    assert.equal(originalPortraitFor(id), `assets/portraits/${id}.svg`);
  }
});

test('every Hunger Games roster character resolves to an existing portrait asset', () => {
  for (const id of Object.keys(heroes)) {
    const portrait = originalPortraitFor(id) || portraitFor(id) || heroes[id].portrait;
    assert.ok(portrait, `${id} has a portrait mapping`);
    assert.equal(existsSync(portrait), true, `${id} portrait exists at ${portrait}`);
  }
  assert.equal(portraitFor('bane'), 'assets/portraits/bane.svg');
  assert.equal(portraitFor('zannah'), 'assets/portraits/zannah.svg');
});

test('Sith drafting excludes generic dark-side characters and distinguishes other dark users', () => {
  const roster = Object.entries(heroes).map(([id, hero]) => ({ id, ...hero }));
  const sith = roster.filter((hero) => hungerGamesCategoryMatches(hero, 'sith'));
  assert.equal(sith.length, 13);
  assert.ok(sith.some((hero) => hero.id === 'bane'));
  assert.ok(sith.some((hero) => hero.id === 'zannah'));
  assert.ok(!sith.some((hero) => hero.id === 'poggle'));
  assert.deepEqual(
    roster
      .filter((hero) => hungerGamesCategoryMatches(hero, 'darkside'))
      .map((hero) => hero.id)
      .sort(),
    ['krell', 'talzin', 'ventress']
  );
  assert.ok(
    !roster.some(
      (hero) => ['talzin', 'ventress'].includes(hero.id) && hungerGamesCategoryMatches(hero, 'jedi')
    )
  );
});
