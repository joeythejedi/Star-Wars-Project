import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';

const previousLocation = globalThis.location;
globalThis.location = { search: '' };
const { createHazards } = await import('../src/world/environment/frontlines-hazards.js');
const { layout } = await import('../src/ui/frontlines-layout.js');
if (previousLocation === undefined) delete globalThis.location;
else globalThis.location = previousLocation;

const terrain = { elevated: false, floorAt: () => 0 };
const player = (x, z) => ({
  position: new THREE.Vector3(x, 0, z),
  profile: { filter: 1 },
});

test('vent suppression hides telegraphs and restarts with a complete warning', () => {
  const hazards = createHazards(new THREE.Scene(), { hazard: 'ion' }, terrain);
  const [x, z] = layout.nodes[0].map((n) => n + 3);
  const target = player(x, z);
  let hits = 0;
  const update = (dt) => hazards.update(dt, target, () => hits++, [], () => {});
  assert.deepEqual(hazards.markers(), []);
  update(4.1);
  assert(hazards.markers().some((zone) => zone.phase === 'warning'));
  update(2);
  assert(hits > 0, 'active ion discharge damages the player');
  const previousHits = hits;
  hazards.suppress(3);
  assert.deepEqual(hazards.markers(), []);
  update(1);
  update(2);
  assert.deepEqual(hazards.markers(), [], 'suppression hides the entire hazard field');
  update(4.01);
  assert.equal(hits, previousHits, 'hazards cannot resume with an immediate hit');
  assert(hazards.markers().some((zone) => zone.phase === 'warning'));
  update(1.9);
  assert(hits > previousHits, 'hazards still operate after the new warning');
  hazards.reset();
  assert.deepEqual(hazards.markers(), []);
});

test('storm map warnings follow the committed strike target; safe planets have none', () => {
  const storm = createHazards(new THREE.Scene(), { hazard: 'storm' }, terrain);
  const first = player(7, -8);
  storm.update(4.1, first, () => {}, [], () => {});
  assert.deepEqual(
    storm.markers().map(({ x, z, phase }) => ({ x, z, phase })),
    [{ x: 7, z: -8, phase: 'warning' }]
  );
  storm.update(10, player(-12, 11), () => {}, [], () => {});
  assert.deepEqual(
    storm.markers().map(({ x, z, phase }) => ({ x, z, phase })),
    [{ x: -12, z: 11, phase: 'warning' }]
  );
  const safe = createHazards(new THREE.Scene(), { hazard: undefined }, terrain);
  assert.deepEqual(safe.markers(), []);
  safe.update(1, first, () => {}, [], () => {});
});

test('staggered vents warn before their first discharge and after suppression', () => {
  for (const hazard of ['heat', 'ion', 'gas', 'spores']) {
    const vents = createHazards(new THREE.Scene(), { hazard }, terrain);
    const [x, z] = layout.nodes[1].map((n) => n + 3);
    const target = player(x, z);
    let hits = 0;
    const advance = (dt) => vents.update(dt, target, () => hits++, [], () => {});
    const secondZone = () =>
      vents.markers().find((marker) => marker.x === x && marker.z === z);

    advance(4.01);
    assert.equal(hits, 0, `${hazard} must not strike without a warning`);
    assert.equal(secondZone(), undefined, `${hazard} starts its stagger safely`);
    advance(2.3);
    assert.equal(secondZone()?.phase, 'warning');
    advance(2.1);
    assert.equal(secondZone()?.phase, 'active');
    assert(hits > 0, `${hazard} still discharges after its warning`);

    vents.suppress(1);
    const before = hits;
    advance(1);
    advance(4.01);
    assert.equal(hits, before, `${hazard} must warn again after suppression`);
    assert.equal(secondZone(), undefined);
  }
});
