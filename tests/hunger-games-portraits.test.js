import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { hungerGamesCategoryMatches } from '../src/modes/hunger-games/hunger-games-rules.js';
import { originalPortraitFor, portraitAlt, portraitFor } from '../src/ui/portraits.js';

test('local character illustrations are available as non-model alternatives', () => {
  for (const id of ['aayla', 'bokatan', 'commandos', 'crosshair', 'durge', 'quigon', 'yaddle']) {
    const portrait = originalPortraitFor(id);
    assert.ok(portrait);
    assert.equal(existsSync(portrait), true);
  }
  assert.equal(originalPortraitFor('crosshair'), 'assets/portraits/crosshair.svg');
  assert.equal(originalPortraitFor('yaddle'), 'assets/portraits/yaddle.svg');
  for (const id of ['bane', 'zannah']) {
    assert.equal(originalPortraitFor(id), `assets/portraits/${id}.svg`);
  }
});

test('every Hunger Games character maps to a valid image without model-render fallbacks', () => {
  for (const id of Object.keys(heroes)) {
    const portrait = portraitFor(id) || originalPortraitFor(id) || heroes[id].portrait;
    assert.ok(portrait, `${id} has a portrait mapping`);
    assert.doesNotMatch(portrait, /artwork-needed/);
    assert.equal(existsSync(portrait), true, `${id} portrait exists at ${portrait}`);
  }
  const modelRenderedPortraits = [
    'bane',
    'bokatan',
    'depa',
    'marr',
    'sifodyas',
    'traya',
    'yaddle',
    'zannah',
  ];
  for (const id of modelRenderedPortraits) {
    assert.doesNotMatch(
      portraitFor(id),
      new RegExp(`assets/portraits/repainted/${id}\\.webp`),
      `${id} must not use a portrait rendered from its 3D model`
    );
  }
  for (const id of ['bane', 'depa', 'marr', 'sifodyas', 'traya', 'yaddle', 'zannah']) {
    assert.equal(portraitFor(id), `assets/portraits/illustrated/${id}.svg`);
    assert.equal(portraitAlt(id, heroes[id].name), `Illustrated portrait of ${heroes[id].name}`);
  }
  assert.equal(portraitFor('bokatan'), 'assets/portraits/bokatan.svg');
  for (const id of ['crosshair', 'durge', 'ventress']) {
    assert.equal(
      portraitFor(id),
      `assets/portraits/repainted/${id}.webp`,
      `${id} should use the reviewed painted portrait`
    );
  }
  for (const id of ['nihilus']) {
    assert.equal(portraitFor(id), `assets/portraits/${id}.svg`);
  }
  assert.equal(portraitFor('commandos'), 'assets/portraits/repainted/commandos.webp');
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

test('draft categories identify antagonists, heroes, saber users and blaster users', () => {
  const roster = Object.entries(heroes).map(([id, hero]) => ({ id, ...hero }));
  const idsFor = (category) =>
    roster.filter((hero) => hungerGamesCategoryMatches(hero, category)).map((hero) => hero.id);
  assert.equal(idsFor('all').length, roster.length);
  assert.ok(idsFor('bad').includes('vader'));
  assert.ok(idsFor('bad').includes('tambor'));
  assert.ok(!idsFor('bad').includes('yoda'));
  assert.ok(idsFor('good').includes('yoda'));
  assert.ok(!idsFor('good').includes('vader'));
  assert.ok(idsFor('lightsabers').includes('yoda'));
  assert.ok(idsFor('lightsabers').includes('dooku'));
  assert.ok(!idsFor('lightsabers').includes('talzin'));
  assert.ok(!idsFor('lightsabers').includes('sidious'));
  assert.ok(idsFor('blasters').includes('crosshair'));
});

test('archive portraits take priority over generated art and models', () => {
  for (const id of [
    'jocasta',
    'quigon',
    'vader',
    'bossk',
    'poggle',
    'tambor',
    'barriss',
    'tarfful',
  ]) {
    assert.match(portraitFor(id), /^assets\/portraits\/archive\//);
    assert.match(portraitAlt(id, heroes[id].name), /^Archive portrait/);
  }
});
