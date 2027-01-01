import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { arenaMaps, arenaContains, clampArenaCamera } from '../src/modes/arena/arena-content.js';
import { strideScale } from '../src/characters/runtime/hero-runtime.js';
import { createBactaDrop } from '../src/modes/arena/arena-bacta.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';

test('turning preserves forward, strafe and reverse speeds', () => {
  assert.equal(strideScale(-1, 0, Math.PI / 2), 1);
  assert.equal(strideScale(0.5, 0), 0.82);
  assert.equal(strideScale(0, 1), 0.68);
  assert.equal(heroes.echo.cost, 0);
  assert.equal(heroes.echo.cooldown, 14);
  assert.ok(heroes.anakin.cost > 0);
});
test('arena walls shorten the camera arm without swinging it sideways', () => {
  for (const [id] of arenaMaps) {
    const start = new THREE.Vector3(5, 2, -5),
      end = new THREE.Vector3(90, 6, 82);
    const dir = end.clone().sub(start).normalize();
    clampArenaCamera(id, start, end);
    assert.ok(arenaContains(id, end.x, end.z, 0.18), id);
    assert.ok(dir.dot(end.sub(start).normalize()) > 0.99999, id);
  }
});
test('a bacta pickup waits for damage and can only be collected once', (t) => {
  const drop = createBactaDrop(
    new THREE.Scene(),
    () => 0,
    () => false
  );
  const point = new THREE.Vector3();
  t.mock.method(Math, 'random', () => 0.01);
  drop.offer(point);
  assert.equal(drop.collect(0.1, point, false), false);
  assert.equal(drop.collect(0.1, point, true), true);
  assert.equal(drop.collect(0.1, point, true), false);
});
test('an enemy rounds solid cover without clipping the corner', async () => {
  globalThis.location = { search: '' };
  const { createNavigator } = await import('../src/world/geometry/frontlines-terrain.js');
  delete globalThis.location;
  const wall = (x, z, r) => Math.abs(x) < 2 + r && Math.abs(z) < 6 + r,
    nav = createNavigator(() => 0, wall);
  const p = new THREE.Vector3(-10, 0, 1),
    target = new THREE.Vector3(10, 0, 0);
  for (let n = 0; n < 400 && p.distanceTo(target) > 0.4; n++) {
    p.addScaledVector(nav.direction(p, target), 0.1);
    assert.ok(!wall(p.x, p.z, 0.45));
  }
  assert.ok(p.distanceTo(target) < 0.4);
});
