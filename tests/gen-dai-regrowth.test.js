import test from 'node:test';
import assert from 'node:assert/strict';
import { beginRegrowth, pressureRegrowth, stepRegrowth } from '../src/combat/gen-dai-regrowth.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createCloneWarsAbilities } from '../src/characters/abilities/clone-wars-abilities.js';
import { castKaijuHero, updateKaijuHero, kaijuHeroHurt } from '../src/modes/kaiju/kaiju-hero-abilities.js';
import { syncAbilityFeedback } from '../src/characters/abilities/hero-ability-feedback.js';
import { createHeroAbilityVisuals } from '../src/characters/effects/hero-ability-visuals.js';
import { encounterHealthEntries } from '../src/combat/encounter-health.js';
test('pressure scales with actual max health, decays across a gap and rejects invalid damage without fake suppression', () => {
  for (const max of [100, 180, 600]) {
    const state = beginRegrowth();
    assert.equal(pressureRegrowth(state, NaN, max), false);
    assert.equal(state.quiet, 2);
    assert.equal(stepRegrowth(state, 1), 1);
    assert.equal(pressureRegrowth(state, max * 0.1, max), false);
    assert.equal(stepRegrowth(state, 1.3), 0);
    assert.equal(state.pressure, 0);
    assert(Math.abs(stepRegrowth(state, 0.9) - 0.2) < 1e-9);
    assert.equal(pressureRegrowth(state, max * 0.1, max), false);
    stepRegrowth(state, 0.2);
    assert.equal(pressureRegrowth(state, max * 0.1, max), false);
    stepRegrowth(state, 0.2);
    assert(pressureRegrowth(state, max * 0.1, max));
    assert.equal(stepRegrowth(state, 20), 0);
  }
  const paused = beginRegrowth(true);
  const snapshot = { ...paused };
  assert.equal(stepRegrowth(paused, 0), 0);
  assert.deepEqual(paused, snapshot);
});
test('ground resurgence heals only eligible seconds, pauses with F and ends permanently when real damage breaks its channel', () => {
  const actor = { root: new THREE.Group() };
  let hp = 50;
  const notices = [];
  const c = createCloneWarsAbilities({
    actor: () => actor,
    enemies: () => [],
    yaw: () => 0,
    clear: () => true,
    notice: (t) => notices.push(t),
    pulse() {},
    maxHealth: () => 100,
    recentlyHurt: () => false,
    heal: (n) => (hp += n),
  });
  c.activate('durge');
  c.update(1, false, false);
  assert.equal(hp, 53);
  c.update(1, true, false);
  assert.equal(hp, 53);
  assert.equal(c.presentation().remaining, 4);
  assert.equal(c.hurt(10), false);
  c.update(1, false, false);
  assert.equal(hp, 53);
  c.update(1, false, false);
  assert.equal(hp, 53);
  c.update(0.5, false, false);
  assert.equal(hp, 54.5);
  c.hurt(10);
  c.update(0.1, false, false);
  c.hurt(10);
  assert(c.hurt(10));
  assert.equal(c.presentation(), null);
  c.update(20, false, false);
  assert.equal(hp, 54.5);
  assert.match(notices.at(-1), /BROKEN/);
});
test('Kaiju uses actual health loss pressure and cannot restart a broken E or heal during F', () => {
  const s = {
      player: { x: 0, y: 0, z: 0, yaw: 0 },
      minions: [],
      phase: 0,
      beast: { phases: [{ count: 1 }] },
      completed: 0,
      serial: 0,
      status: 'playing',
      effects: [],
    },
    h = { hp: 70, quiet: 2 };
  const api = {
    weak: () => ({ id: 'weak', x: 0, y: 30, z: 0 }),
    exposed: () => false,
    notice() {},
  };
  castKaijuHero(s, 'durge', h, api);
  updateKaijuHero(s, h, 1, { interact: true }, api);
  assert.equal(h.hp, 70);
  updateKaijuHero(s, h, 1, {}, api);
  assert.equal(h.hp, 75.4);
  assert.equal(kaijuHeroHurt(s, 20), false);
  updateKaijuHero(s, h, 1, {}, api);
  assert.equal(h.hp, 75.4);
  assert(kaijuHeroHurt(s, 26));
  assert.equal(s.heroAbility, null);
  assert.equal(s.abilityVisual.regrowthBroken, true);
  updateKaijuHero(s, h, 10, {}, api);
  assert.equal(h.hp, 75.4);
});
test('regrowth effects and boss hints distinguish actual healing, suppressed tissue and rupture without green healing icons', () => {
  const scene = new THREE.Scene(),
    draw = createHeroAbilityVisuals(scene),
    visual = { hero: 'durge', origin: { x: 0, y: 0, z: 0 }, elapsed: 1, duration: 5 },
    active = { remaining: 4, regrowth: { quiet: 0 } },
    state = {
      position: { x: 3, y: 0, z: 2 },
      active,
      hp: 50,
      maxHp: 100,
      moving: true,
      working: false,
    };
  assert.match(syncAbilityFeedback(visual, state), /SUPPRESSED/);
  draw.update(visual);
  assert(scene.getObjectsByProperty('name', 'healing-cross').every((o) => !o.visible));
  active.regrowth.quiet = 2;
  assert.match(syncAbilityFeedback(visual, state), /HEALING/);
  draw.update(visual);
  assert(scene.getObjectsByProperty('name', 'healing-cross').some((o) => o.visible));
  visual.regrowthBroken = true;
  state.active = null;
  assert.match(syncAbilityFeedback(visual, state), /BROKEN/);
  draw.update(visual);
  assert(scene.getObjectsByProperty('name', 'healing-cross').every((o) => !o.visible));
  assert(!scene.getObjectByName('gendai-tendril-0').visible);
  draw.dispose();
  const unit = {
    hp: 60,
    maxHp: 100,
    objectiveBoss: true,
    duelHero: 'durge',
    regrowTime: 2,
    regrowth: { quiet: 0 },
  };
  assert.match(encounterHealthEntries([unit])[0].hint, /suppressed/);
  unit.regrowth.quiet = 2;
  assert.match(encounterHealthEntries([unit])[0].hint, /sustained hits/);
  unit.regrowTime = 0;
  assert.equal(encounterHealthEntries([unit])[0].hint, '');
});
