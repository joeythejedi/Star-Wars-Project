import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../src/characters/models/frontlines-models.js';
import { installCharacterFace, animateCharacterFace } from '../src/characters/models/character-face.js';
test('facial joints survive batching, follow only their actual speaker and settle through silence without moving the head', () => {
  const head = new THREE.Group(),
    face = installCharacterFace('mace', head),
    actor = { kind: 'mace', head, face };
  consolidateRig(head);
  const original = head.position.toArray();
  for (let i = 0; i < 10; i++) animateCharacterFace(actor, 0.05, { speaker: 'mace', level: 0.8 });
  assert(face.opening.scale.y > 0.02);
  assert.deepEqual(head.position.toArray(), original);
  const open = face.opening.scale.y;
  animateCharacterFace(actor, 0, { speaker: 'mace', level: 0 });
  assert.equal(face.opening.scale.y, open);
  for (let i = 0; i < 30; i++) animateCharacterFace(actor, 0.05, { speaker: 'obiwan', level: 1 });
  assert(face.opening.scale.y < 0.0061);
  let blink = false;
  for (let i = 0; i < 100; i++) {
    animateCharacterFace(actor, 0.05);
    blink ||= face.lids.some((l) => l.scale.y > 0.5);
  }
  assert(blink);
  assert.equal(installCharacterFace('vader', new THREE.Group()), null);
  head.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
});
