import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { storyTrails, storyTrailChapters, storyTrailContract } from '../src/story/story-trails.js';
import { chapters, cleanProgress, canEnter, recordVictory, getMission } from '../src/story/campaign.js';
import { createStoryTrailMission } from '../src/story/story-trail-mission.js';
import { triageTarget, applyAllyTriage } from '../src/combat/field-triage.js';
globalThis.location = { search: '', href: 'http://localhost:3000/hub.html' };
const { loadFleet, saveFleet, fleetStories, launchFleetMission, settleFleetMission } = await import(
  '../src/story/fleet-state.js'
);
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ getContext: () => paint }) };
function fixture(index) {
  const relays = Array.from({ length: 3 }, (_, i) => ({
    name: 'Sign',
    group: new THREE.Group(),
    active: true,
    progress: 0,
    challengeComplete: false,
  }));
  relays.forEach((r, i) => r.group.position.set(i * 15, 0, 0));
  const enemies = [];
  const scene = new THREE.Scene();
  const mission = createStoryTrailMission(scene, relays, storyTrails[index].id, {
    enemies: () => enemies,
    spawn(x, z, variant) {
      const e = { variant, hp: 100, root: new THREE.Group(), dead: false };
      e.root.position.set(x, 0, z);
      enemies.push(e);
      return e;
    },
    complete: (r) => {
      r.active = false;
    },
    available: (r) => relays.slice(0, relays.indexOf(r)).every((p) => !p.active),
    notice() {},
    sound() {},
    release: (a) => a.root.removeFromParent(),
    safe: () => false,
  });
  return {
    mission,
    relays,
    enemies,
    begin() {
      relays.forEach((r) => mission.tap(r));
    },
    position: relays[2].group.position.clone(),
  };
}
test('three distinct field archives preserve all mandatory chronicles and award only once', () => {
  assert.equal(chapters.filter((c) => c.storyMain).length, 252);
  assert.equal(new Set(storyTrailChapters.map((c) => c.deployment.planet)).size, 3);
  for (const c of storyTrailChapters) {
    assert.equal(storyTrailContract(c.id).clues.length, 3);
    const p = cleanProgress({ hero: c.hero });
    assert(canEnter(p, c.id));
    const won = { status: 'won', heroId: c.hero, chapterId: c.id, hp: 100, maxHp: 100 };
    const completed = recordVictory(p, won);
    assert(completed.completed.includes(c.id));
    assert.deepEqual(recordVictory(completed, won), completed);
  }
});
test('old completed fleets reach appended assignments; defeats, reload and duplicate settlement preserve progress', () => {
  for (const side of ['light', 'dark']) {
    const data = new Map(),
      storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
    const s = loadFleet(storage);
    s.side = side;
    s.story = s.stories[side];
    const old = fleetStories[side].slice(0, side === 'light' ? 28 : 21);
    s.story.step = old.length;
    s.story.started = true;
    s.story.completedHeroes = old.map((e) => getMission(e.chapter).hero);
    s.credits = 17;
    saveFleet(s, storage);
    for (const entry of fleetStories[side].slice(old.length)) {
      let current = loadFleet(storage);
      assert.equal(fleetStories[side][current.story.step].chapter, entry.chapter);
      let url = launchFleetMission(current, entry.chapter, 'master', 'story');
      saveFleet(current, storage);
      let params = new URL(url, 'http://localhost').searchParams;
      assert(settleFleetMission(false, params, storage));
      assert.equal(loadFleet(storage).story.step, current.story.step);
      current = loadFleet(storage);
      url = launchFleetMission(current, entry.chapter, 'story', 'story');
      saveFleet(current, storage);
      params = new URL(url, 'http://localhost').searchParams;
      assert(settleFleetMission(true, params, storage));
      assert.equal(settleFleetMission(true, params, storage), null);
      assert.equal(loadFleet(storage).story.step, current.story.step + 1);
    }
    assert.equal(
      loadFleet(storage).credits,
      17 + 120 * fleetStories[side].slice(old.length).length
    );
  }
});
test('Hunter must free the scout after the three clues; pause and unavailable clues do not advance', () => {
  const f = fixture(0);
  f.mission.tap(f.relays[2]);
  assert(!f.relays[2].challengeComplete);
  f.begin();
  assert(f.relays[2].active);
  assert.match(f.mission.target().name, /FREE/);
  f.mission.update(0, f.position, true);
  assert.equal(f.relays[2].progress, 0);
  f.mission.update(3, f.position.clone().addScalar(30), true);
  assert(f.relays[2].active);
  f.mission.update(2.6, f.position, true);
  assert(!f.relays[2].active);
  assert.equal(f.mission.target(), null);
  f.mission.reset();
  f.mission.dispose();
});
test('Barriss uses actual ally triage and F stabilisation; injured health survives checkpoints', () => {
  const f = fixture(1);
  assert.equal(f.mission.patients.length, 0);
  f.begin();
  const patient = f.mission.patients[0],
    caster = { root: new THREE.Group(), hp: 100, maxHp: 100 };
  caster.root.position.copy(f.position);
  assert.equal(applyAllyTriage(triageTarget(caster, f.mission.patients, () => true)), 35);
  f.mission.checkpoint();
  assert.equal(f.relays[2].progress, 55);
  patient.hp = 1;
  f.mission.restored();
  assert.equal(patient.hp, 55);
  f.mission.update(0, f.position, true);
  assert.equal(patient.hp, 55);
  f.mission.update(2.2, f.position, true);
  assert(!f.relays[2].active);
  assert.equal(f.mission.patients.length, 0);
  f.mission.dispose();
});
test('Bossk captain is not duplicated or resurrected by checkpoint restore', () => {
  const f = fixture(2);
  f.begin();
  assert.equal(f.enemies.length, 1);
  assert.equal(f.enemies[0].hp, 650);
  f.enemies[0].hp = 175;
  f.mission.checkpoint();
  f.mission.restored();
  assert.equal(f.enemies.length, 1);
  assert.equal(f.enemies[0].hp, 175);
  f.enemies[0].hp = 0;
  f.enemies[0].dead = true;
  f.mission.checkpoint();
  f.mission.restored();
  assert(!f.relays[2].active);
  assert.equal(f.enemies.length, 1);
});
