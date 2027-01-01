import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE, mesh } from '../src/world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../src/characters/models/frontlines-models.js';
import { frameBudget } from '../src/world/environment/cinematic-renderer.js';

test('adaptive resolution ignores pauses, reacts to sustained load and gradually recovers', () => {
  const budget = frameBudget();
  let clock = 0,
    scale = budget.sample(clock);
  function frames(count, ms) {
    for (let i = 0; i < count; i++) scale = budget.sample((clock += ms));
    return scale;
  }
  assert.equal(frames(1, 5000), 1);
  assert.equal(frames(44, 32), 1);
  assert.equal(frames(1, 32), 0.9);
  assert.equal(frames(8, 270), 0.7);
  assert.equal(frames(134, 16), 0.7);
  assert.equal(frames(1, 16), 0.75);
  assert.equal(frames(900, 16), 1);
});

test('batching rigid geometry preserves separate instances and their transforms', () => {
  const group = new THREE.Group(),
    surface = new THREE.MeshStandardMaterial();
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(), surface, 4);
  rails.setMatrixAt(3, new THREE.Matrix4().makeTranslation(9, 0, 0));
  group.add(rails);
  mesh(new THREE.BoxGeometry(), surface, group, -2);
  mesh(new THREE.BoxGeometry(), surface, group, 2);
  consolidateRig(group);
  assert.equal(group.children.length, 2);
  assert.equal(rails.parent, group);
  const transform = new THREE.Matrix4();
  rails.getMatrixAt(3, transform);
  assert.equal(transform.elements[12], 9);
  const merged = group.children.find((o) => o !== rails).geometry;
  assert.equal(merged.index.count, 72);
  assert.equal(merged.attributes.position.count, 48);
});
