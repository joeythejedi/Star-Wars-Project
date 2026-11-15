import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { cloneWarsCharacters, cloneWarsLayouts } from '../src/characters/definitions/clone-wars-roster.js';
import { buildCloneWarsWorld } from '../src/world/locations/clone-wars-worlds.js';
import { overlapsBody } from '../src/world/geometry/frontlines-collision.js';
globalThis.location = { search: '' };
const { createLayout } = await import('../src/ui/frontlines-layout.js');

test('all twenty authored maps keep spawn, uplink, three objectives and extraction connected with actual scenery collision', () => {
  for (const c of cloneWarsCharacters)
    for (const act of [1, 2, 3]) {
      const scene = new THREE.Scene(),
        obstacles = [],
        layout = createLayout(c.world, 27, `story-${c.id}-${act}`);
      assert.equal(layout.variant, 0, 'authored scenery must not be mirrored independently');
      assert(buildCloneWarsWorld(scene, { id: c.world }, obstacles, layout));
      for (const w of layout.walls) obstacles.push({ ...w, w: w.w / 2, d: w.d / 2 });
      for (const [x, z, w, d, h] of layout.covers) obstacles.push({ x, z, w: w / 2, d: d / 2, h });
      const blocked = (x, z) => obstacles.some((o) => overlapsBody(o, x, z, 0.5, 0, 2.4));
      const [sx, sz] = layout.spawn.map(Math.round),
        q = [[sx, sz]],
        seen = new Set([`${sx},${sz}`]);
      assert(!blocked(sx, sz), `${c.id} spawn`);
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
            key = `${a},${b}`;
          if (a < -46 || a > 46 || b < -52 || b > 40 || seen.has(key) || blocked(a, b)) continue;
          seen.add(key);
          q.push([a, b]);
        }
      }
      for (const target of [layout.exit, layout.uplink, ...layout.nodes])
        assert(
          q.some(([x, z]) => Math.hypot(x - target[0], z - target[1]) < 1.5),
          `${c.id}: ${target}`
        );
      assert.equal(new Set(cloneWarsLayouts[c.world].sites).size, 3);
      assert(scene.getObjectByName(`archive-scenery-${c.id}`));
    }
});
