import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import {
  specialistMission,
  squadLinkWorkers,
  squadLinkRate,
  scopedRelayContact,
} from '../src/story/specialist-mission-rules.js';
test('specialist options belong only to the authored specialist chapters and squad support requires living nearby helpers', () => {
  assert.equal(specialistMission('crosshair', 'story-crosshair-2', 'sabotage'), 'scoped-fuses');
  assert.equal(specialistMission('crosshair', 'story-crosshair-1', 'recovery'), 'scoped-rescue');
  assert.equal(specialistMission('commandos', 'story-commandos-2', 'sabotage'), 'squad-link');
  assert.equal(specialistMission('rex', 'story-commandos-2', 'sabotage'), '');
  const make = (x, hp = 18, down = false, y = 0) => ({
    root: { position: new THREE.Vector3(x, y, 0) },
    hp,
    down,
  });
  const workers = squadLinkWorkers(
    [make(2), make(3), make(8), make(1, 0, true), make(1, 18, false, 4)],
    new THREE.Vector3()
  );
  assert.equal(workers.length, 2);
  assert.equal(squadLinkRate(workers.length), 1.5);
  assert.equal(squadLinkRate(1), 1);
  assert.equal(squadLinkRate(50), 1.75);
});
test('scoped fuse contacts respect cover distance, direction, scope ownership and completed relays', () => {
  const relay = { active: true },
    point = new THREE.Vector3(0, 2, -5),
    ray = new THREE.Ray(new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, 0, -1)),
    fuses = [{ relay, point, ready: true }],
    bolt = { playerShot: true, scoped: true };
  assert.equal(scopedRelayContact(bolt, ray, 4, fuses), null);
  const hit = scopedRelayContact(bolt, ray, 6, fuses);
  assert.equal(hit.relay, relay);
  assert(hit.distance > 4.6 && hit.distance < 5);
  assert.equal(point.z, -5);
  assert.equal(scopedRelayContact({ ...bolt, scoped: false }, ray, 6, fuses), null);
  assert.equal(scopedRelayContact({ ...bolt, playerShot: false }, ray, 6, fuses), null);
  relay.active = false;
  assert.equal(scopedRelayContact(bolt, ray, 6, fuses), null);
});
