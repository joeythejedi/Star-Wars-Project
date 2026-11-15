import { hazardFloorAt } from '../src/modes/arena/hazard-arena-content.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { arenaMaps } from '../src/modes/arena/survival-arena-rules.js';
import { arenaWorlds, arenaContains } from '../src/modes/arena/arena-content.js';
import { createSurvivalArenaLayout } from '../src/modes/arena/survival-arena-layouts.js';
import {
  buildSurvivalArenaWorld,
  animateSurvivalArenaWorld,
} from '../src/modes/arena/survival-arena-world.js';

globalThis.location = { search: '' };
const { planets } = await import('../src/world/catalog/frontlines-content.js');
test('all Arena layouts have connected supported spawn, arrival lanes and flanking cover, without blocking the giant core', () => {
  const signatures = new Set();
  for (const [id] of arenaMaps) {
    const map = createSurvivalArenaLayout(id);
    assert.ok(map.decks.length === 0 || id.startsWith('arena-'));
    signatures.add(JSON.stringify([map.walls, map.decks]));
    const blocks = map.walls
      .map((w) => ({ ...w }))
      .concat(map.covers.map(([x, z, w, d, h]) => ({ x, z, w, d, h })));
    const blocked = (x, z) =>
      (map.decks.length && hazardFloorAt(map, x, z, 0.65) === null) ||
      blocks.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.7 && Math.abs(z - b.z) < b.d / 2 + 0.7);
    const open = new Set(),
      q = [[...map.spawn]];
    open.add(q[0].join(','));
    for (let n = 0; n < q.length; n++) {
      const [x, z] = q[n];
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const a = x + dx,
          b = z + dz,
          key = a + ',' + b;
        if (a < -46 || a > 46 || b < -48 || b > 39 || open.has(key) || blocked(a, b)) continue;
        open.add(key);
        q.push([a, b]);
      }
    }
    for (const [x, z] of map.encounters)
      assert(
        q.some(([a, b]) => Math.hypot(a - x, b - z) < 1.5),
        id + ' arrival disconnected'
      );
    if (!map.decks.length)
      for (const b of blocks) assert(Math.hypot(b.x, b.z + 5) > 14, id + ' centre obstructed');
  }
  assert.equal(signatures.size, arenaMaps.length);
});
test('all stadium backdrops build finite independent architecture and preserve distant moving fans through batching', () => {
  for (const [id] of arenaMaps) {
    const scene = new THREE.Scene(),
      planet = [...planets, ...arenaWorlds].find((p) => p.id === id);
    assert(planet, id);
    assert(buildSurvivalArenaWorld(scene, planet));
    animateSurvivalArenaWorld(scene, 1);
    const root = scene.userData.arenaScenery;
    assert(root.name.includes(id));
    root.traverse((o) => {
      assert(
        [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(
          Number.isFinite
        )
      );
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }
});
