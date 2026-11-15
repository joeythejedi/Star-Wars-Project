import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import {
  wildlifeRole,
  wildlifeIntent,
  wildlifePredatorThreat,
  createWildlifeNest,
} from '../src/world/life/wildlife-ecology.js';
const creature = (species, x = 0) => ({
  species,
  animal: true,
  root: Object.assign(new THREE.Group(), {}),
  home: new THREE.Vector3(x, 0, 0),
  mood: 'idle',
  alarmUntil: 0,
  phase: 0,
});
test('feeding/nesting cycles use safe background targets and evacuations override ecology', () => {
  const bird = creature('peko'),
    safe = () => true;
  assert.equal(wildlifeRole(bird), 'nester');
  assert.equal(wildlifeIntent(bird, 2, [], safe).mode, 'nesting');
  bird.phase = 50; // locomotion must not reset the independent activity clock
  assert.equal(wildlifeIntent(bird, 12, [], safe).mode, 'feeding');
  assert.equal(wildlifeIntent(bird, 22, [], safe).mode, 'foraging');
  assert.equal(wildlifeIntent(bird, 12, [], () => false).mode, 'resting');
  bird.evacuating = true;
  assert.equal(wildlifeIntent(bird, 12, [], safe), null);
  bird.evacuating = false;
  bird.alarmUntil = 20;
  assert.equal(wildlifeIntent(bird, 12, [], safe), null);
  const scene = new THREE.Scene(),
    nest = createWildlifeNest(scene, bird);
  assert(nest);
  assert.equal(nest.userData.noCombatCollision, true);
  assert.equal(createWildlifeNest(scene, creature('blurrg')), null);
});
test('predators stalk close prey within their own safe habitat; prey avoid them without damage', () => {
  const predator = creature('kath-hound'),
    prey = creature('grazer');
  prey.root.position.x = 3;
  const intent = wildlifeIntent(predator, 1, [predator, prey], () => true);
  assert.equal(intent.mode, 'stalking');
  predator.behaviour = intent.mode;
  assert.equal(wildlifePredatorThreat(prey, [predator, prey]), predator.root.position);
  assert.notEqual(wildlifeIntent(predator, 1, [prey], () => false).mode, 'stalking');
  prey.root.position.x = 12;
  assert.notEqual(wildlifeIntent(predator, 1, [prey], () => true).mode, 'stalking');
  predator.evacuating = true;
  assert.equal(wildlifePredatorThreat(prey, [predator]), null);
});
