import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  cloneWarsCharacters,
  cloneWarsProfiles,
  cloneWarsArcs,
} from '../src/characters/definitions/clone-wars-roster.js';
import { heroes, chapters } from '../src/story/campaign.js';
globalThis.location = { search: '' };
const { fleetStories, sideFor, loadFleet, fleetKey } = await import('../src/story/fleet-state.js');

test('the shared story characters preserve both routes and append specialist perspectives and distinct fleet theatres', () => {
  assert.equal(heroes.length, 65);
  for (const side of ['light', 'dark']) {
    assert.equal(heroes.filter((h) => sideFor(h.id) === side).length, side === 'light' ? 37 : 28);
    assert.equal(
      fleetStories[side].filter((e) => !chapters.find((c) => c.id === e.chapter)?.storyField)
        .length,
      side === 'light' ? 37 : 28
    );
  }
  const entries = Object.values(fleetStories)
    .flat()
    .map((e) => chapters.find((c) => c.id === e.chapter))
    .filter((c) => !c?.storyField);
  assert(entries.every(Boolean));
  assert.equal(new Set(entries.map((e) => e.hero)).size, 65);
  assert.equal(new Set(entries.map((e) => e.deployment.planet)).size, 65);
  assert.equal(chapters.filter((c) => c.storyMain).length, 260);
});

test('every addition has four authored missions, a portrait asset and a dedicated boss encounter', () => {
  const unavailableArtwork = new Set(['depa', 'jocasta', 'marr', 'sifodyas', 'traya']);
  for (const c of cloneWarsCharacters) {
    const arc = chapters.filter((m) => m.storyMain && m.hero === c.id);
    assert.equal(arc.length, 4, c.id);
    assert(
      arc.every(
        (m, i) => m.deployment.planet === (i < 3 ? c.missionWorlds?.[i] || c.world : c.world)
      )
    );
    assert(arc.slice(0, 3).every((m, i) => m.briefing.includes(c.briefings[i])));
    assert.equal(arc.at(-1).deployment.foes[0], c.boss);
    assert.equal(arc.at(-1).victory, c.ending);
    const art = readFileSync(cloneWarsProfiles[c.id].portrait);
    const text = art.toString('utf8');
    const imageAsset =
      art.subarray(0, 2).equals(Buffer.from([0xff, 0xd8])) ||
      art.subarray(1, 4).toString() === 'PNG' ||
      (art.subarray(0, 4).toString() === 'RIFF' && art.subarray(8, 12).toString() === 'WEBP') ||
      (['bane', 'bokatan', 'commandos', 'nihilus', 'quigon', 'vader', 'yaddle', 'zannah'].includes(
        c.id
      ) &&
        text.startsWith('<svg'));
    const disclosedFallback =
      unavailableArtwork.has(c.id) &&
      text.includes('Character portrait artwork needed') &&
      text.includes('ARTWORK NEEDED');
    assert(imageAsset || disclosedFallback, `${c.id}: portrait asset or disclosed art fallback`);
    assert.equal(new Set(cloneWarsArcs[c.id].operations.map((o) => o[0])).size, 3);
    assert(c.abilityDescription.includes('E:'));
  }
});

test('completed old version-three fleet routes continue into appended archives without resetting saves', () => {
  const oldLight = fleetStories.light.slice(0, 8),
    oldDark = fleetStories.dark.slice(0, 12);
  const raw = {
    version: 1,
    deckVersion: 3,
    side: 'light',
    stories: {
      light: {
        step: 8,
        difficulty: 'master',
        completedHeroes: oldLight.map((e) => chapters.find((c) => c.id === e.chapter).hero),
      },
      dark: {
        step: 12,
        difficulty: 'story',
        completedHeroes: oldDark.map((e) => chapters.find((c) => c.id === e.chapter).hero),
      },
    },
    credits: 17,
  };
  const storage = { getItem: (key) => (key === fleetKey ? JSON.stringify(raw) : null) };
  const loaded = loadFleet(storage);
  assert.equal(loaded.stories.light.step, 8);
  assert.equal(loaded.stories.dark.step, 12);
  assert.deepEqual(loaded.stories.light.completedHeroes, raw.stories.light.completedHeroes);
});

test('every new four-part chronicle settles in order, round-trips saves, rejects duplicate rewards and keeps progress after defeat', async () => {
  const { cleanProgress, canEnter, recordVictory, recordDefeat, storyConsequences } = await import(
    '../src/story/campaign.js'
  );
  for (const difficulty of ['story', 'master'])
    for (const c of cloneWarsCharacters) {
      let progress = cleanProgress({ hero: c.id, difficulty });
      const arc = chapters.filter((m) => m.storyMain && m.hero === c.id);
      assert(!canEnter(progress, arc[3].id));
      const lost = recordDefeat(progress, {
        heroId: c.id,
        chapterId: arc[0].id,
        status: 'lost',
        failureReason: 'vitality',
      });
      assert.equal(lost.resolve, 1);
      for (const m of arc) {
        assert(canEnter(progress, m.id));
        const battle = {
          heroId: c.id,
          chapterId: m.id,
          status: 'won',
          hp: c.health,
          maxHp: c.health,
          time: 50,
          difficultyId: difficulty,
        };
        progress = recordVictory(progress, battle);
        assert(!canEnter(progress, m.id));
        assert.equal(recordVictory(progress, battle), progress);
        progress = cleanProgress(JSON.parse(JSON.stringify(progress)));
        assert(progress.completed.includes(m.id));
      }
      assert.equal(progress.completed.length, 4);
      assert(storyConsequences(progress).some((f) => f.name === c.name && f.detail === c.ending));
    }
});

test('completed thirty-character fleet saves continue into the new five assignments per side', () => {
  const raw = { version: 1, deckVersion: 3, side: 'light', credits: 321, stories: {} };
  for (const side of ['light', 'dark'])
    raw.stories[side] = {
      step: 15,
      difficulty: 'master',
      lives: 2,
      started: true,
      completedHeroes: fleetStories[side]
        .slice(0, 15)
        .map((e) => chapters.find((c) => c.id === e.chapter).hero),
    };
  const loaded = loadFleet({ getItem: (key) => (key === fleetKey ? JSON.stringify(raw) : null) });
  assert.equal(loaded.credits, 321);
  for (const side of ['light', 'dark']) {
    assert.equal(loaded.stories[side].step, 15);
    assert.equal(loaded.stories[side].lives, null);
    assert.deepEqual(loaded.stories[side].completedHeroes, raw.stories[side].completedHeroes);
  }
});
