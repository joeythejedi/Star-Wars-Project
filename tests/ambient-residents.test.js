import { orderedWildlife } from '../src/world/life/ordered-wildlife.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { ambientResident, backgroundPoint } from '../src/world/life/ambient-populations.js';
globalThis.location = { search: '' };
const { createAmbientLife, buildBystander } = await import('../src/world/life/frontlines-life.js');
const { planets } = await import('../src/world/catalog/frontlines-content.js');
const { createLayout } = await import('../src/ui/frontlines-layout.js');
test('local populations use appropriate species, preserve mixed cities and have distinct finite silhouettes', () => {
  for (let i = 0; i < 6; i++) {
    assert.equal(ambientResident('kamino', i)[1], 'kaminoan');
    assert.equal(ambientResident('kamino-annex', i)[1], 'kaminoan');
    assert.equal(ambientResident('ryloth', i)[1], 'twilek');
  }
  assert(
    new Set(Array.from({ length: 6 }, (_, i) => ambientResident('coruscant', i)[1])).size >= 3
  );
  assert.equal(ambientResident('maridun-refuge', 0)[1], 'lurmen');
  assert.equal(ambientResident('moncala-galleries', 0)[1], 'moncal');
  const species = new Set();
  for (const p of planets)
    for (let i = 0; i < 4; i++) {
      const c = ambientResident(p.id, i);
      if (c) species.add(c[1]);
    }
  for (const kind of species) {
    const rig = buildBystander(new THREE.Scene(), kind, 1),
      size = new THREE.Box3().setFromObject(rig.root).getSize(new THREE.Vector3());
    assert(size.toArray().every(Number.isFinite));
    assert(size.y > 0.5 && size.y < 4, kind);
    rig.root.traverse((o) => {
      assert(o.userData.noCombatCollision);
      assert(o.userData.noMovementCollision);
    });
  }
  const k = buildBystander(new THREE.Scene(), 'kaminoan', 0),
    t = buildBystander(new THREE.Scene(), 'twilek', 0);
  assert(
    new THREE.Box3().setFromObject(k.root).max.y > new THREE.Box3().setFromObject(t.root).max.y + 1
  );
});
test('all map populations spawn and idle in peripheral supported spaces outside main routes, with no movement blockers', () => {
  for (const p of planets) {
    const layout = createLayout(p.id, 17),
      terrain = {
        floorAt: (x, z, m = 0) => (Math.abs(x) + m < 45 && z - m > -50 && z + m < 39 ? 0 : null),
      },
      obstacles = [];
    const life = createAmbientLife(new THREE.Scene(), p, terrain, obstacles, layout);
    life.reset();
    assert(life.civilians.length >= 6, p.id);
    assert(life.civilians.length <= 14 + (orderedWildlife[p.id] || []).reduce((n, profile) => n + profile.count, 0), p.id);
    for (const c of life.civilians) {
      assert(backgroundPoint(c.home.x, c.home.z, layout), p.id);
      assert(c.collider.disabled, p.id);
    }
    for (let i = 0; i < 30; i++) life.update(0.05, new THREE.Vector3(0, 0, 0), []);
    for (const c of life.civilians)
      if (c.root.visible)
        assert(backgroundPoint(c.root.position.x, c.root.position.z, layout), p.id);
  }
});
