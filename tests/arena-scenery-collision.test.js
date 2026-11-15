import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { buildSurvivalArenaWorld, animateSurvivalArenaWorld } from '../src/modes/arena/survival-arena-world.js';

test('merged Arena scenery stays out of camera and combat collision on every arena', () => {
  for (const id of [
    'geonosis',
    'ryloth',
    'geonosis-spire-court',
    'dantooine-outpost',
    'felucia',
    'christophsis',
    'anaxes',
    'mandalore',
  ]) {
    const scene = new THREE.Scene();
    buildSurvivalArenaWorld(scene, { id, ground: '#987654' });
    const root = scene.userData.arenaScenery;
    let meshes = 0;
    root.traverse((object) => {
      if (!object.isMesh) return;
      meshes++;
      assert.equal(
        object.userData.noCombatCollision,
        true,
        `${id}: merged scenery must not enter nine camera raycasts per frame`
      );
      assert.equal(object.userData.noMoveCollision, true);
    });
    assert(meshes > 0, 'Scenery is retained');
    animateSurvivalArenaWorld(scene, 4);
    if (id === 'dantooine-outpost') {
      assert.equal(root.userData.fans.length, 8);
      assert.equal(root.userData.fans[0].rotation.z, 0.88);
    }
    root.traverse((object) => object.geometry?.dispose());
  }
});
