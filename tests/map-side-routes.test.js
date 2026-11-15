import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { search: '' };
const paint = new Proxy(
  {
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ getContext: () => paint }) };
const { THREE } = await import('../src/world/geometry/frontlines-primitives.js');
const { createLayout } = await import('../src/ui/frontlines-layout.js');
const { createTerrain } = await import('../src/world/geometry/frontlines-terrain.js');
const { createMapSideRoutes } = await import('../src/world/layouts/map-side-routes.js');
const { createFrontierBattlefield } = await import('../src/combat/enemies/frontier-battlefield.js');
test('maintenance crossings connect supported paths across variants without changing saved layouts', () => {
  for (const id of ['kamino', 'mustafar'])
    for (const seed of [0, 1, 7, 27, 99]) {
      const scene = new THREE.Scene(),
        layout = createLayout(id, seed),
        before = JSON.stringify(layout),
        terrain = createTerrain(scene, { id }, layout),
        obstacles = [];
      const flip = layout.mirrored ? -1 : 1,
        probe = id === 'kamino' ? [-13, 20] : [-16, -35];
      assert.equal(terrain.floorAt(probe[0] * flip, probe[1], 0.38), null);
      const routes = createMapSideRoutes(scene, { id }, terrain, obstacles, layout);
      assert.equal(JSON.stringify(layout), before);
      for (const s of routes.surfaces) assert.equal(terrain.floorAt(s.x, s.z, 0.38), 0);
      const start = layout.spawn.map(Math.round),
        seen = new Set(),
        queue = [start];
      const safe = (x, z) =>
        terrain.floorAt(x, z, 0.38) !== null &&
        !obstacles.some((o) => Math.abs(x - o.x) < o.w + 0.4 && Math.abs(z - o.z) < o.d + 0.4);
      for (let n = 0; n < queue.length; n++) {
        const [x, z] = queue[n];
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const a = x + dx,
            b = z + dz,
            k = `${a},${b}`;
          if (Math.abs(a) > 65 || Math.abs(b) > 65 || seen.has(k) || !safe(a, b)) continue;
          seen.add(k);
          queue.push([a, b]);
        }
      }
      assert(seen.has(`${probe[0] * flip},${probe[1]}`), `${id}:${seed} route reachable`);
      routes.update(1);
      const mover = scene
          .getObjectByName('map-side-route')
          .children.find((x) => x.userData.noCombatCollision),
        pose = mover.position.clone();
      routes.update(0);
      assert.deepEqual(mover.position, pose);
      routes.dispose();
      assert.equal(terrain.floorAt(probe[0] * flip, probe[1], 0.38), null);
      assert.equal(obstacles.length, 0);
    }
});
test('optional overlook preserves existing props and objective positions; lift remains optional', () => {
  const scene = new THREE.Scene(),
    layout = createLayout('anaxes'),
    relays = layout.nodes.map(([x, z]) => ({ group: new THREE.Group() }));
  relays.forEach((r, i) => r.group.position.set(layout.nodes[i][0], 0, layout.nodes[i][1]));
  const player = new THREE.Vector3(),
    api = { safe: () => true, player: () => player, ride: (x, y, z) => player.set(x, y, z) },
    world = createFrontierBattlefield(scene, { id: 'anaxes' }, layout, [], relays, api);
  const before = world.props.map((p) => p.position.toArray()),
    positions = relays.map((r) => r.group.position.toArray()),
    overlook = world.addVantage(-34, 12, 5.5);
  assert(overlook);
  assert.deepEqual(
    world.props.map((p) => p.position.toArray()),
    before
  );
  assert.deepEqual(
    relays.map((r) => r.group.position.toArray()),
    positions
  );
  assert.equal(world.lifts.at(-1).optional, true);
  assert.equal(world.heightAt(-34, 12), 5.5);
});
