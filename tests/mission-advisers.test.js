import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters } from '../src/story/campaign.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { nextAdviserMission, missionAdvisers } from '../src/ui/mission-advisers.js';
import { crewBriefing } from '../src/ui/crew-briefings.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createCrewActor } from '../src/ui/ship-crew-models.js';
import { animateActor } from '../src/characters/models/shared-character-actors.js';
import { updateCharacterSkin } from '../src/characters/models/character-skin.js';
globalThis.location = { search: '' };
const { fleetStories } = await import('../src/story/fleet-state.js');
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ getContext: () => paint }) };
test('both fleet routes select the actual next mission lead at every step, without changing progress or restoring background NPCs', () => {
  for (const side of ['light', 'dark'])
    for (let step = 0; step < fleetStories[side].length; step++) {
      const state = { side, story: { step }, pending: null },
        before = JSON.stringify(state),
        chapter = nextAdviserMission(state, fleetStories[side]);
      assert.equal(chapter.id, fleetStories[side][step].chapter);
      const crew = missionAdvisers(side, chapter),
        lead = crew.find((p) => p.missionLead);
      assert.equal(lead.kind, chapter.hero);
      assert.equal(lead.name, heroes[chapter.hero].name);
      assert(lead.archive);
      assert(crew.every((p) => !['rook', 'tala', 'officer', 'nima'].includes(p.id)));
      assert.equal(JSON.stringify(state), before);
      if (side === 'light') {
        assert(crew.some((p) => p.id === 'satine'));
        assert(crew.some((p) => p.id === 'yularen'));
      }
    }
});
test('pending story missions use their own briefing; Freeplay or another side never replaces the next story assignment', () => {
  const route = fleetStories.light,
    s = {
      side: 'light',
      story: { step: 1 },
      pending: { mode: 'freeplay', side: 'light', chapter: route[3].chapter },
    };
  assert.equal(nextAdviserMission(s, route).id, route[1].chapter);
  s.pending.mode = 'story';
  assert.equal(nextAdviserMission(s, route).id, route[3].chapter);
  s.pending.side = 'dark';
  assert.equal(nextAdviserMission(s, route).id, route[1].chapter);
  s.pending = null;
  s.story.step = route.length;
  assert.equal(nextAdviserMission(s, route), null);
  assert(!missionAdvisers('light', null).some((p) => p.missionLead));
  assert.deepEqual(missionAdvisers('dark', null), []);
});
test('mission advisers change instructions and locations with the chapter, while completed routes never invent a next mission', () => {
  for (const id of ['story-yoda-1', 'story-anakin-1', 'story-barriss-sled']) {
    const chapter = chapters.find((c) => c.id === id);
    for (const person of missionAdvisers('light', chapter)) {
      const text = crewBriefing(person, {
        side: 'light',
        chapter,
        missionTitle: chapter.title,
      }).text;
      assert(text.includes(chapter.title));
      assert(text.includes(chapter.location));
      assert(text.includes(chapter.deployment.label.replace(/[.!?]+$/, '')));
      const complete = crewBriefing(person, {
        side: 'light',
        chapter,
        missionTitle: chapter.title,
        complete: true,
        pending: true,
      }).text;
      assert.match(complete, /fleet story is complete/);
      assert(!complete.includes('I’m leading'));
    }
  }
});
test('recognisable mission-lead models are holograms and remain finite through idle animation', () => {
  for (const kind of ['yoda', 'anakin', 'grievous', 'crosshair']) {
    const chapter = chapters.find((c) => c.storyMain && c.hero === kind),
      person = missionAdvisers('light', chapter).find((p) => p.missionLead),
      a = createCrewActor(person, new THREE.Scene());
    assert.equal(a.kind, kind);
    assert(a.root.userData.archiveProjection);
    animateActor(a, 1, 0);
    updateCharacterSkin(a);
    a.root.updateMatrixWorld(true);
    a.root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite), kind));
  }
});
