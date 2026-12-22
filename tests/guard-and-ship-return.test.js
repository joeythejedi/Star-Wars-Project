import test from 'node:test';
import assert from 'node:assert/strict';
import { hasGuardSaber, canSaberGuard } from '../src/characters/runtime/hero-guard.js';
import { buildHero } from '../src/characters/models/frontlines-models.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
globalThis.location = { search: '', href: 'http://localhost:3000/hub.html' };
const { shipReturnURL, applyShipReturn } = await import('../src/ui/ship-return.js');
const { loadFleet, saveFleet, sideFor } = await import('../src/story/fleet-state.js');
import { createKaiju, beginKaiju, stepKaiju } from '../src/modes/kaiju/kaiju-simulation.js';
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };
const memory = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};
function guardEncounter(hero) {
  const s = createKaiju({ beast: 'geonosian-queen', blaster: hero, difficulty: 'standard' });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = 999;
  s.supportTimer = 999;
  s.hazards = [
    {
      shape: 'circle',
      x: s.player.x,
      z: s.player.z,
      radius: 3,
      age: 0,
      warning: 0,
      duration: 1,
      damage: 20,
      parryable: true,
    },
  ];
  s.player.invulnerable = 0;
  return s;
}
test('ranged Sith have hidden guard sabers without changing their lightning primary', () => {
  for (const id of ['sidious', 'plagueis']) {
    assert(hasGuardSaber(id));
    assert(canSaberGuard(id));
    assert.equal(heroes[id].weapon, 'lightning');
    const actor = buildHero(id, new THREE.Scene());
    assert(actor.blade, id);
    assert.equal(actor.weapon.visible, false);
    assert.equal(actor.forceBarrier, undefined);
  }
  assert(canSaberGuard('anakin'));
  assert(!canSaberGuard('rex'));
  assert(!canSaberGuard('talzin'));
});
test('ranged Sith parry and guard in Kaiju, while F and non-parryable attacks retain their rules', () => {
  for (const hero of ['sidious', 'plagueis', 'rex']) {
    const s = guardEncounter(hero),
      before = s.team.blaster.hp;
    stepKaiju(s, { guard: true }, 0.05);
    assert.equal(s.parries, hero === 'rex' ? 0 : 1, hero);
    assert.equal(s.player.guarding, hero !== 'rex');
    assert.equal(s.team.blaster.hp === before, hero !== 'rex');
    if (hero === 'rex') continue;
    const locked = guardEncounter(hero),
      hp = locked.team.blaster.hp;
    stepKaiju(locked, { guard: true, interact: true }, 0.05);
    assert.equal(locked.player.guarding, false);
    assert.equal(locked.parries, 0);
    assert(locked.team.blaster.hp < hp);
    const held = guardEncounter(hero);
    held.player.guardHeld = true;
    held.player.guardAge = 10;
    const initial = held.team.blaster.hp;
    stepKaiju(held, { guard: true }, 0.05);
    assert.equal(held.parries, 0);
    assert(held.team.blaster.hp < initial);
    assert(held.team.blaster.hp > initial - 20 * held.difficulty.damage);
    const unblockable = guardEncounter(hero);
    unblockable.hazards[0].parryable = false;
    const h = unblockable.team.blaster.hp;
    stepKaiju(unblockable, { guard: true }, 0.05);
    assert.equal(unblockable.parries, 0);
    assert.equal(unblockable.team.blaster.hp, h - 20 * unblockable.difficulty.damage);
  }
});
test('ship returns select the actual hero across modes, persist across reloads and leave campaign records intact', () => {
  for (const hero of ['plagueis', 'ahsoka', 'sidious', 'rex']) {
    const storage = memory(),
      state = loadFleet(storage);
    state.credits = 321;
    const stories = JSON.stringify(state.stories),
      history = JSON.stringify(state.history);
    const url = new URL(
      shipReturnURL('hub.html?panel=kaijuClash&beast=gorog&hero=anakin', hero),
      'http://localhost'
    );
    assert.equal(url.searchParams.get('hero'), 'anakin');
    assert.equal(url.searchParams.get('beast'), 'gorog');
    assert(applyShipReturn(state, url.searchParams));
    assert.equal(state.hero, hero);
    assert.equal(state.side, sideFor(hero));
    assert.equal(JSON.stringify(state.stories), stories);
    assert.equal(JSON.stringify(state.history), history);
    assert.equal(state.credits, 321);
    saveFleet(state, storage);
    assert.equal(loadFleet(storage).hero, hero);
    const invalid = new URLSearchParams('shipHero=not-a-character');
    assert.equal(applyShipReturn(state, invalid), false);
    assert.equal(state.hero, hero);
    assert.equal(applyShipReturn(state, new URLSearchParams('shipHero=toString')), false);
  }
});

test('Kaiju Soresu preserves the personal six-second defence and F action lock', async () => {
  const { kaijuHeroMitigation } = await import('../src/modes/kaiju/kaiju-hero-abilities.js');
  const s = createKaiju({
    beast: 'gorog',
    saber: 'obiwan',
    blaster: 'rex',
    difficulty: 'training',
  });
  beginKaiju(s);
  s.phase = s.beast.phases.findIndex((p) => p.role === 'saber');
  s.targets = [];
  s.transition = 0;
  s.nextAttack = 999;
  stepKaiju(s, { ability: true }, 0.05);
  assert.equal(s.heroAbility.kind, 'soresu');
  assert.equal(kaijuHeroMitigation(s, 40), 0);
  s.holdingF = true;
  assert.equal(kaijuHeroMitigation(s, 40), 40);
  s.holdingF = false;
  for (let i = 0; i < 130; i++) stepKaiju(s, {}, 0.05);
  assert.equal(kaijuHeroMitigation(s, 40), 40);
});

test('reopening the ship preserves the revision and another tab can still save', () => {
  const storage = memory();
  const first = loadFleet(storage);
  saveFleet(first, storage);
  const second = loadFleet(storage);
  saveFleet(second, storage);
  assert.equal(second.revision, first.revision);
  first.credits += 10;
  saveFleet(first, storage);
  assert.equal(loadFleet(storage).credits, 10);
  assert.throws(() => saveFleet(second, storage), /another tab/);
});

test('opening the ship preserves damaged and unknown fleet formats', () => {
  for (const raw of ['{', '{"version":2}']) {
    const storage = memory();
    storage.setItem('outer-rim-fleet-v1', raw);
    assert.throws(() => saveFleet(loadFleet(storage), storage), /saved data has been kept/);
    assert.equal(storage.getItem('outer-rim-fleet-v1'), raw);
  }
});
