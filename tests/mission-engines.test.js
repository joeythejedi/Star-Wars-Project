import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters, getMission } from '../src/story/campaign.js';
import { operationStages, operationMission } from '../src/story/operations-content.js';
import { createArena, stepArena } from '../src/legacy/arena.js';
import { createFlight, stepFlight } from '../src/legacy/flight.js';
import { createMinigame, stepMinigame } from '../src/legacy/minigames.js';
import { createSpecial, stepSpecial } from '../src/story/special-operations.js';
import { heroes as profiles } from '../src/characters/definitions/hero-catalog.js';
const previousLocation = globalThis.location;
globalThis.location = { search: '' };
const { campaignDeployment } = await import('../src/story/frontlines-campaign.js');
const { planets } = await import('../src/world/catalog/frontlines-content.js');
if (previousLocation === undefined) delete globalThis.location;
else globalThis.location = previousLocation;

test('every chapter, alternate route and operation stage uses a valid deployment or its correct simulation engine', () => {
  const coverage = new Set();
  for (const chapter of [...chapters, ...operationStages]) {
    for (const route of chapter.routes?.length ? chapter.routes : [{ id: 'standard' }]) {
      const parent = getMission(chapter.id, route.id);
      const mission = parent.mode === 'operation' ? getMission(operationMission(parent)) : parent;
      const deployment = campaignDeployment(mission);
      if (deployment) {
        coverage.add('3D');
        assert(Object.hasOwn(profiles, deployment.hero), mission.id);
        assert(
          planets.some((p) => p.id === deployment.planet),
          mission.id
        );
        assert(
          ['sabotage', 'recovery', 'defence', 'elimination', 'foundry', 'capture'].includes(
            deployment.mode
          ),
          mission.id
        );
        assert(deployment.label && deployment.foes.length, mission.id);
        continue;
      }
      const [create, step, kind] =
        mission.mode === 'special'
          ? [createSpecial, stepSpecial, 'special']
          : mission.mode === 'minigame'
            ? [createMinigame, stepMinigame, 'minigame']
            : mission.mode === 'flight'
              ? [createFlight, stepFlight, 'flight']
              : [createArena, stepArena, 'ground'];
      if (kind === 'ground')
        assert(
          [
            'assault',
            'sabotage',
            'duel',
            'holdout',
            'escort',
            'control',
            'pursuit',
            'decrypt',
          ].includes(mission.mode),
          mission.id
        );
      const state = create(mission.hero, mission.id, 3, mission.routeId);
      step(state, {}, 0.02);
      coverage.add(kind);
      assert.equal(state.status, 'active', mission.id);
      assert.equal(state.heroId, mission.hero, mission.id);
      assert(Number.isFinite(state.hp) && state.hp > 0, mission.id);
      assert(Number.isFinite(state.time), mission.id);
    }
  }
  assert.deepEqual(coverage, new Set(['3D', 'special', 'flight', 'ground', 'minigame']));
});
