import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { nextRequiredTarget, createObjectiveBeacon } from '../src/ui/objective-beacon.js';
const target = (x, extra = {}) => ({
  name: 'Required objective',
  position: new THREE.Vector3(x, 0, 0),
  ...extra,
});
test('nearest required target excludes optional and completed activities and honours required route steps', () => {
  const player = new THREE.Vector3(),
    required = target(20),
    optional = target(1, { optional: true }),
    done = target(2, { complete: true });
  assert.equal(nextRequiredTarget([optional, done, required], player), required);
  const lift = target(30, { routeStep: true });
  assert.equal(nextRequiredTarget([required, lift], player), lift);
  assert.equal(nextRequiredTarget([optional, done, null], player), null);
});
test('blue objective follows a moving escort and only draws through walls beyond fifteen metres', () => {
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(),
    beacon = createObjectiveBeacon(scene),
    player = new THREE.Vector3();
  const escort = target(20, { name: 'Escort Patch' });
  beacon.update(0.1, escort, camera, true, player);
  assert(beacon.root.visible);
  assert.equal(beacon.root.children[0].material.depthTest, false);
  escort.position.x = 10;
  beacon.update(0.1, escort, camera, true, player);
  assert.equal(beacon.root.position.x, 10);
  assert.equal(beacon.root.children[0].material.depthTest, true);
  const y = beacon.root.position.y;
  beacon.update(0, escort, camera, true, player);
  assert.equal(beacon.root.position.y, y);
  beacon.root.traverse((part) => assert.equal(part.userData.noCombatCollision, true));
  beacon.update(0.1, null, camera, true, player);
  assert.equal(beacon.root.visible, false);
});
