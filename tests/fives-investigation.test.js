import test from 'node:test';
import assert from 'node:assert/strict';
import { fivesRecords, evidenceAnswer } from '../src/story/investigation-records.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createTacticalScan } from '../src/combat/tactical-scan.js';
import { createReinforcementAbilities } from '../src/characters/abilities/clone-wars-reinforcement-abilities.js';
test('each independent evidence pair supports exactly one conclusion and has no failure penalty', () => {
  assert.equal(fivesRecords.length, 3);
  for (let i = 0; i < 3; i++) {
    const r = fivesRecords[i];
    assert.equal(r.records.length, 2);
    assert.equal(r.answers.filter((_, a) => evidenceAnswer(i, a)).length, 1);
    assert(r.conclusion.length > 30);
  }
  assert.equal(evidenceAnswer(3, 0), false);
});
test('ARC recon reveals cover-hidden targets but disrupts only visible ordinary units', () => {
  const position = new THREE.Vector3(),
    normal = { root: { position: new THREE.Vector3(2, 0, 0) } },
    covered = { root: { position: new THREE.Vector3(4, 0, 0) } },
    boss = { ...normal, objectiveBoss: true },
    far = { root: { position: new THREE.Vector3(30, 0, 0) } };
  let scanned = [];
  const a = createReinforcementAbilities({
    actor: () => ({ root: { position } }),
    enemies: () => [normal, covered, boss, far],
    clear: (_, to) => to !== covered.root.position,
    scan: (e) => (scanned = e),
    pulse() {},
    notice() {},
  });
  assert(a.activate('fives'));
  assert.equal(scanned.length, 3);
  assert.equal(normal.stun, 1.2);
  assert.equal(covered.stun, undefined);
  assert.equal(boss.stun, undefined);
  assert.equal(far.stun, undefined);
  const scene = new THREE.Scene(),
    scan = createTacticalScan(scene);
  scan.start(scanned);
  scan.update(0.1);
  assert.equal(scene.children.filter((o) => o.visible).length, 3);
  const pose = scene.children.map((o) => o.rotation.y);
  scan.update(0);
  assert.deepEqual(
    scene.children.map((o) => o.rotation.y),
    pose
  );
  scan.update(6);
  assert(scene.children.every((o) => !o.visible));
  scan.dispose();
  assert.equal(scene.children.length, 0);
});
