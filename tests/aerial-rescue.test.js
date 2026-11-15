import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { search: '' };
const { THREE } = await import('../src/world/geometry/frontlines-primitives.js');
const { createAerialRescue } = await import('../src/combat/aerial-rescue.js');
const { createLayout } = await import('../src/ui/frontlines-layout.js');
const { createFrontierBattlefield } = await import('../src/combat/enemies/frontier-battlefield.js');
test('authored rooftop rescues keep existing prop/save ordering, usable lifts and relay completion fields', () => {
  const layout = createLayout('mandalore-owl-rooftops'),
    scene = new THREE.Scene(),
    obstacles = [],
    relays = layout.nodes.map(([x, z]) => {
      const group = new THREE.Group(),
        ring = new THREE.Group(),
        core = new THREE.Group();
      group.position.set(x, 0, z);
      group.add(ring, core);
      scene.add(group);
      return { group, ring, core, active: true };
    }),
    world = createFrontierBattlefield(
      scene,
      { id: 'mandalore-owl-rooftops' },
      layout,
      obstacles,
      relays,
      { safe: () => true }
    ),
    before = JSON.stringify(world.props.map((p) => p.position));
  const rescue = createAerialRescue(scene, relays, world, 'story-bokatan-1');
  assert.equal(rescue.scouts.length, 3);
  assert.equal(world.lifts.length, 3);
  assert.deepEqual(
    relays.map((r) => r.group.position.y),
    [4.2, 4.8, 5.2]
  );
  assert.equal(JSON.stringify(world.props.map((p) => p.position)), before);
  relays[0].active = false;
  rescue.update(1);
  assert(rescue.scouts[0].scout.root.position.y > 4.2);
  scene.updateMatrixWorld(true);
  const pickup = rescue.scouts[0],
    cableFoot = new THREE.Vector3(0, -0.5, 0).applyMatrix4(pickup.cable.matrixWorld),
    hand = pickup.scout.root.position.clone().add(new THREE.Vector3(0, 2.4, 0));
  assert(
    cableFoot.distanceTo(hand) < 0.0001,
    'physical cable stays attached to the boarding scout'
  );
  const height = rescue.scouts[0].scout.root.position.y;
  rescue.update(0);
  assert.equal(rescue.scouts[0].scout.root.position.y, height);
  rescue.restored();
  assert.equal(rescue.scouts[0].scout.root.visible, false);
  assert.equal(rescue.scouts[1].scout.root.visible, true);
  assert(relays.every((r) => rescue.skipChallenge(r)));
  assert.equal(createAerialRescue(scene, [], world, 'story-bokatan-2').enabled, false);
  const carrier = pickup.carrier;
  rescue.dispose();
  assert.equal(carrier.parent, null);
});
