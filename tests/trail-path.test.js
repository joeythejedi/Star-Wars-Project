import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrailPaths } from '../src/world/layouts/trail-path.js';
test('survey paths route around cover and every smoothed segment retains actual clearance', () => {
  const safe = (x, z) =>
    Math.abs(x) < 9 && Math.abs(z) < 9 && !(Math.abs(x) < 1.3 && Math.abs(z) < 5);
  const paths = createTrailPaths(safe),
    route = paths.route({ x: -6, z: 0 }, { x: 6, z: 0 });
  assert(route && route.length > 2);
  assert(route.some((p) => Math.abs(p.z) >= 5));
  for (let n = 1; n < route.length; n++)
    for (let i = 0; i <= 100; i++)
      assert(
        safe(
          route[n - 1].x + ((route[n].x - route[n - 1].x) * i) / 100,
          route[n - 1].z + ((route[n].z - route[n - 1].z) * i) / 100
        )
      );
  assert.equal(
    createTrailPaths((x, z) => Math.abs(x) < 9 && Math.abs(z) < 9 && Math.abs(x) > 1.3).route(
      { x: -6, z: 0 },
      { x: 6, z: 0 }
    ),
    null
  );
  assert.equal(createTrailPaths(() => false).route({ x: 0, z: 0 }, { x: 1, z: 1 }), null);
});
