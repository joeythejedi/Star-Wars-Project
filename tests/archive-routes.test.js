import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveRoute } from '../src/story/archive-routes.js';
import { cloneWarsCharacters, cloneWarsLayouts } from '../src/characters/definitions/clone-wars-roster.js';
import { mainStoryChapters } from '../src/story/story-content.js';
test('archive revisits change approaches and defend forward sites without mutating saved map identities or base layouts', () => {
  for (const c of cloneWarsCharacters) {
    const base = cloneWarsLayouts[c.world],
      snapshot = JSON.stringify(base);
    assert.equal(archiveRoute(base, c.world, `story-${c.id}-1`), base);
    assert.equal(archiveRoute(base, c.world, `story-${c.id}-finale`), base);
    const recovery = archiveRoute(base, c.world, `story-${c.id}-2`),
      defence = archiveRoute(base, c.world, `story-${c.id}-3`);
    assert.deepEqual(recovery.spawn, base.exit);
    assert.deepEqual(recovery.nodes, [base.nodes[2], base.spawn, base.nodes[0]]);
    assert.deepEqual(defence.uplink, base.nodes[2]);
    assert.deepEqual(defence.exit, base.spawn);
    assert.equal(recovery.walls, base.walls);
    assert.equal(JSON.stringify(base), snapshot);
    const dx = base.nodes[2][0] - base.exit[0],
      dz = base.nodes[2][1] - base.exit[1];
    assert(-Math.sin(recovery.heading) * dx - Math.cos(recovery.heading) * dz > 0);
    for (const act of [2, 3]) {
      const chapter = mainStoryChapters.find((m) => m.id === `story-${c.id}-${act}`);
      assert.equal(chapter.deployment.planet, c.missionWorlds?.[act-1] || c.world);
      assert(
        chapter.deployment.briefing.includes(
          c.eraArchive ? c.briefings[act - 1] : 'Insert at the rear landing zone'
        )
      );
    }
  }
});
