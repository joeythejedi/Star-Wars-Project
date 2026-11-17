import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { smallFieldNotes } from '../src/story/small-batch-field-notes.js';
import { discoveries, nextDiscovery } from '../src/story/discovery-content.js';
import { planets } from '../src/world/catalog/planet-catalog.js';
import { createLayout } from '../src/world/layouts/level-layouts.js';
globalThis.location = { search: '' };
const { discoveryPosition } = await import('../src/world/interactions/world-discoveries.js');
test('small-batch discoveries append exactly ten unique authored records per published batch and preserve every old ID', () => {
  const previous = JSON.parse(
    readFileSync(new URL('./fixtures/discoveries-before-small-batches.json', import.meta.url))
  );
  assert.deepEqual(
    discoveries.slice(0, previous.length).map((d) => d.id),
    previous
  );
  assert.equal(new Set(discoveries.map((d) => d.id)).size, discoveries.length);
  const groups = [...new Set(smallFieldNotes.map((d) => d.smallBatch))];
  groups.forEach((n, i) => {
    assert.equal(n, 4 + i);
    assert.equal(smallFieldNotes.filter((d) => d.smallBatch === n).length, 10);
  });
  for (const note of smallFieldNotes) {
    assert(note.text.length > 120);
    assert(planets.some((p) => p.id === note.planet));
    assert(!note.planet.startsWith('arena-'));
    assert(new Set(discoveries.slice(0, 49).map((d) => d.prop)).has(note.prop));
  }
});
test('new records have supported optional pickup positions away from required objectives on authored layouts', () => {
  for (const note of smallFieldNotes) {
    const layout = createLayout(note.planet);
    const floor = (x, z) =>
      Math.abs(x) > 49 || z < -54 || z > 43
        ? null
        : !layout.decks.length ||
            layout.decks.some((d) => Math.abs(x - d.x) < d.w / 2 && Math.abs(z - d.z) < d.d / 2)
          ? 0
          : null;
    const obstacles = [
      ...layout.walls.map((w) => ({ x: w.x, z: w.z, w: w.w, d: w.d })),
      ...layout.covers.map(([x, z, w, d]) => ({ x, z, w, d })),
    ];
    const position = discoveryPosition(layout, floor, (x, z) =>
      obstacles.some((o) => Math.abs(x - o.x) < o.w / 2 + 1 && Math.abs(z - o.z) < o.d / 2 + 1)
    );
    assert(position, note.planet);
    assert.equal(floor(position.x, position.z), 0);
    assert(layout.nodes.every(([x, z]) => Math.hypot(x - position.x, z - position.z) > 5));
  }
});

test('returning to a world offers each later story only after its older story, without mutating collected records', () => {
  for (const planet of ['kamino', 'ryloth', 'naboo', 'geonosis']) {
    const all = discoveries.filter((d) => d.planet === planet),
      known = [];
    assert(all.length > 1);
    for (const expected of all) {
      const before = JSON.stringify(known);
      assert.equal(nextDiscovery(planet, known).id, expected.id);
      assert.equal(JSON.stringify(known), before);
      known.push(expected.id);
    }
    assert.equal(nextDiscovery(planet, known).id, all[0].id);
  }
  assert.equal(nextDiscovery('unknown-world', []), null);
});
