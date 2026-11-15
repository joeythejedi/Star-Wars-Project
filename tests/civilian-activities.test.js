import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { civilianActivity, createCivilianActivity } from '../src/world/life/civilian-activities.js';
test('civilian work reflects the local setting and stops gestures during threats or evacuation', () => {
  assert.equal(civilianActivity('kamino', 'kaminoan'), 'research');
  assert.equal(civilianActivity('ryloth', 'twilek'), 'market');
  assert.equal(civilianActivity('anaxes', 'human'), 'maintenance');
  for (const planet of ['kamino', 'ryloth', 'anaxes']) {
    const scene = new THREE.Scene(),
      citizen = {
        home: new THREE.Vector3(20, 0, 10),
        root: new THREE.Group(),
        arms: [new THREE.Group(), new THREE.Group()],
        localSpecies: 'human',
      };
    const activity = createCivilianActivity(scene, citizen, planet, 0);
    assert(activity);
    assert.equal(activity.root.userData.noCombatCollision, true);
    activity.update(0.1, true);
    assert(citizen.arms.every((a) => a.rotation.x > 0));
    activity.update(0, false);
    assert(citizen.arms.every((a) => a.rotation.x === 0));
    const position = activity.root.position.clone();
    activity.update(0, false);
    assert.deepEqual(activity.root.position, position);
    citizen.root.visible = false;
    activity.update(0, false);
    assert.equal(activity.root.visible, false);
  }
  assert.equal(
    createCivilianActivity(
      new THREE.Scene(),
      { animal: true, localSpecies: 'grazer' },
      'felucia',
      0
    ),
    null
  );
});
