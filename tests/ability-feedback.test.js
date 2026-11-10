import test from 'node:test';
import assert from 'node:assert/strict';
import { syncAbilityFeedback, placeAbilityVisual } from '../hero-ability-feedback.js';
import { createHeroAbilityVisuals } from '../hero-ability-visuals.js';
import { THREE } from '../frontlines-primitives.js';
test('renewal presentation follows actual healing conditions without changing gameplay values', () => {
  const visual = { hero: 'shaakti', origin: { x: 0, y: 0, z: 0 }, elapsed: 1, duration: 6 };
  const state = {
    position: { x: 3, y: 0, z: 4 },
    active: { remaining: 5 },
    hp: 60,
    maxHp: 100,
    moving: false,
    working: false,
  };
  assert.match(syncAbilityFeedback(visual, state), /HEALING/);
  assert(visual.healing);
  assert.match(syncAbilityFeedback(visual, { ...state, moving: true }), /STAND STILL/);
  assert.equal(visual.healing, false);
  assert.match(syncAbilityFeedback(visual, { ...state, working: true }), /INTERACTING/);
  assert.equal(visual.healing, false);
  assert.match(syncAbilityFeedback(visual, { ...state, hp: 100 }), /HEALTH FULL/);
  assert.equal(visual.healing, false);
  assert.equal(syncAbilityFeedback(visual, { ...state, active: null }), '');
  assert.equal(state.hp, 60);
  assert.equal(state.active.remaining, 5);
  const gfx = createHeroAbilityVisuals(new THREE.Scene());
  gfx.update(visual);
  assert(
    gfx.root.children
      .filter((m) => m.geometry?.type === 'DodecahedronGeometry')
      .every((m) => !m.visible)
  );
  syncAbilityFeedback(visual, state);
  gfx.update(visual);
  assert(gfx.root.children.some((m) => m.geometry?.type === 'DodecahedronGeometry' && m.visible));
  gfx.dispose();
});
test('personal suit protection follows its bearer and disappears when exhausted, while ground wards stay placed', () => {
  const visual = { hero: 'tambor', origin: { x: 0, y: 0, z: 0 }, elapsed: 1, duration: 8 };
  const state = { position: { x: 9, y: 1, z: 2 }, active: { reserve: 30, remaining: 6 } };
  assert.match(syncAbilityFeedback(visual, state), /30 protection/);
  assert.deepEqual(visual.origin, state.position);
  const gfx = createHeroAbilityVisuals(new THREE.Scene());
  gfx.update(visual);
  assert(gfx.root.visible);
  syncAbilityFeedback(visual, { ...state, active: null });
  gfx.update(visual);
  assert.equal(gfx.root.visible, false);
  syncAbilityFeedback(visual, { ...state, active: { reserve: 0, remaining: 6 } });
  gfx.update(visual);
  assert.equal(gfx.root.visible, false);
  assert.equal(state.active.reserve, 30);
  const ward = { hero: 'luminara', origin: { x: 0, y: 0, z: 0 } };
  syncAbilityFeedback(ward, state);
  assert.deepEqual(ward.origin, { x: 0, y: 0, z: 0 });
  gfx.dispose();
});

test('beacon visuals use the actual placed field and never paint a successful field for a blocked placement', () => {
  const visual = { hero: 'poggle', origin: { x: 0, y: 0, z: 0 }, duration: 5 };
  const origin = { x: 0, y: 0, z: -10 };
  placeAbilityVisual(visual, { hero: 'poggle', origin });
  assert.deepEqual(visual.origin, origin);
  origin.z = -30;
  assert.equal(visual.origin.z, -10);
  const blocked = { hero: 'poggle', origin: { x: 0, y: 0, z: 0 }, duration: 5 };
  placeAbilityVisual(blocked, null);
  assert.equal(blocked.duration, 0);
});
