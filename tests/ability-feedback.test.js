import { createCloneWarsAbilities } from '../clone-wars-abilities.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  syncAbilityFeedback,
  placeAbilityVisual,
  recordAbilityOutcome,
  followMarkedAbility,
} from '../hero-ability-feedback.js';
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
  assert(gfx.root.children.some((m) => m.name === 'healing-cross' && m.visible));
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

test('missed or blocked casts render an amber fizzle instead of a successful ability field', () => {
  const visual = { hero: 'poggle', origin: { x: 0, y: 0, z: 0 }, duration: 5, elapsed: 0.2 };
  recordAbilityOutcome(visual, { success: false, reason: 'PLACEMENT BLOCKED BY COVER' });
  placeAbilityVisual(visual, null);
  assert.equal(syncAbilityFeedback(visual, {}), 'PLACEMENT BLOCKED BY COVER');
  const gfx = createHeroAbilityVisuals(new THREE.Scene());
  gfx.update(visual);
  assert(gfx.root.visible);
  assert(
    gfx.root.children.filter((m) => m.geometry?.type === 'SphereGeometry').every((m) => !m.visible)
  );
  assert.equal(visual.outcome, 'miss');
  gfx.dispose();
});

test('target feedback is emitted for the actual cast and is not overwritten by unrelated effect updates', () => {
  const received = [];
  const controller = createCloneWarsAbilities({
    actor: () => ({ root: { position: new THREE.Vector3() } }),
    enemies: () => [],
    yaw: () => 0,
    clear: () => true,
    notice: () => {},
    feedback: (r) => received.push(r),
  });
  controller.activate('mace');
  assert.equal(received.length, 1);
  assert.equal(received[0].reason, 'NO CLEAR TARGET');
  for (let i = 0; i < 10; i++) controller.update(0.05, false, false);
  assert.equal(received.length, 1);
});

test('marks follow the selected actor instead of an unrelated crosshair point and disappear when it dies', () => {
  const actor = { root: { position: new THREE.Vector3(4, 0, -6) }, dead: false };
  for (const hero of ['mace', 'wolffe']) {
    const visual = {
      hero,
      origin: { x: 0, y: 0, z: 0 },
      target: { x: 99, y: 50, z: 99 },
      duration: 7,
      elapsed: 1,
    };
    recordAbilityOutcome(visual, {
      success: true,
      target: actor.root.position,
      targetActor: actor,
    });
    actor.root.position.x += 3;
    followMarkedAbility(visual);
    assert.equal(visual.target.x, actor.root.position.x);
    const gfx = createHeroAbilityVisuals(new THREE.Scene());
    gfx.update(visual);
    assert(gfx.root.visible);
    actor.dead = true;
    followMarkedAbility(visual);
    gfx.update(visual);
    assert.equal(gfx.root.visible, false);
    actor.dead = false;
    gfx.dispose();
  }
});

test('grenade and precision-shot powers have their own geometry rather than a spinning hat fallback', () => {
  const gfx = createHeroAbilityVisuals(new THREE.Scene());
  const visual = (hero) => ({
    hero,
    origin: { x: 0, y: 0, z: 0 },
    target: { x: 4, y: 3, z: -10 },
    elapsed: 0.1,
    duration: 1.2,
  });
  gfx.update(visual('rex'));
  assert(gfx.root.getObjectByName('ability-grenade').visible);
  assert.equal(gfx.root.getObjectByName('ability-hat').visible, false);
  gfx.update(visual('aurra'));
  assert(gfx.root.getObjectByName('precision-shot-tracers').visible);
  assert.equal(gfx.root.getObjectByName('ability-projectile').visible, false);
  gfx.update(visual('embo'));
  assert(gfx.root.getObjectByName('ability-hat').visible);
  assert.equal(gfx.root.getObjectByName('precision-shot-tracers').visible, false);
  gfx.dispose();
});
