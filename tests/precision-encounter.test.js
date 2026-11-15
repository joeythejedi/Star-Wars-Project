import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { search: '' };
const { THREE } = await import('../src/world/geometry/frontlines-primitives.js');
const { createPrecisionEncounter } = await import('../src/combat/precision-encounter.js');
const { createFrontierBattlefield } = await import('../src/combat/enemies/frontier-battlefield.js');
const { createLayout } = await import('../src/ui/frontlines-layout.js');
const { specialistMission } = await import('../src/story/specialist-mission-rules.js');
test('Crosshair rescue has real perches, physical cage doors, pause-safe evacuation and compatible restored completion', () => {
  const layout = createLayout('bracca-scrap-perch'),
    scene = new THREE.Scene(),
    obstacles = [],
    relays = layout.nodes.map(([x, z]) => {
      const group = new THREE.Group(),
        ring = new THREE.Group();
      group.add(ring);
      group.position.set(x, 0, z);
      scene.add(group);
      return { group, ring, active: true, name: 'old record' };
    });
  const frontier = createFrontierBattlefield(
      scene,
      { id: 'bracca-scrap-perch' },
      layout,
      obstacles,
      relays,
      { safe: () => true }
    ),
    props = JSON.stringify(frontier.props.map((p) => p.position)),
    encounter = createPrecisionEncounter(scene, relays, obstacles, frontier, 'story-crosshair-1');
  assert.equal(encounter.cages.length, 3);
  assert.equal(
    encounter.meshes,
    encounter.meshes,
    'combat queries reuse the cached static mesh list'
  );
  for (const c of encounter.cages)
    c.scout.root.traverse((o) =>
      assert(!encounter.meshes.includes(o), 'rescued people are not scenery collision targets')
    );
  assert.equal(encounter.perches.length, 2);
  assert.equal(JSON.stringify(frontier.props.map((p) => p.position)), props);
  assert(relays.every((r) => r.group.position.y === 0));
  assert.equal(specialistMission('crosshair', 'story-crosshair-1', 'recovery'), 'scoped-rescue');
  assert(encounter.spawnBlocked(relays[0].group.position.x, relays[0].group.position.z));
  assert(
    encounter.spawnBlocked(relays[0].group.position.x + 2.8, relays[0].group.position.z + 4.6)
  );
  encounter.update(0.1);
  assert(encounter.cages.every((c) => !c.door.disabled));
  relays[0].active = false;
  encounter.update(0.1);
  assert(!encounter.cages[0].door.disabled);
  assert(encounter.spawnBlocked(relays[0].group.position.x, relays[0].group.position.z));
  encounter.update(0.9);
  assert(encounter.cages[0].door.disabled);
  assert(!encounter.spawnBlocked(relays[0].group.position.x, relays[0].group.position.z));
  assert(
    encounter.cages[0].doors.every((d) => d.scale.y < 0.05 && d.position.y - 1.4 * d.scale.y > 2.3),
    'gate retracts above a standing person before its physical opening clears'
  );
  const z = encounter.cages[0].scout.root.position.z;
  encounter.update(0);
  assert.equal(encounter.cages[0].scout.root.position.z, z);
  encounter.restored();
  assert.equal(encounter.cages[0].scout.root.visible, true);
  assert.deepEqual(encounter.cages[0].scout.root.position.toArray(), [2.8, 0, 4.6]);
  assert.equal(encounter.cages[1].scout.root.visible, true);
  const cage = encounter.cages[0].cage;
  encounter.dispose();
  assert.equal(cage.parent, null);
  assert(obstacles.every((o) => !o.precisionCage));
  assert.equal(relays[0].name, 'old record');
});
