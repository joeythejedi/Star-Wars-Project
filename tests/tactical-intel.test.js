import test from 'node:test';
import assert from 'node:assert/strict';
import { squadMapMarkers } from '../src/combat/tactical-intel.js';

test('tactical markers include active and downed allies but never dead or hidden actors', () => {
  const members = [
    { name: 'Rook', root: { visible: true, position: { x: 2, z: -3 } } },
    { name: 'Medic', down: true, root: { visible: true, position: { x: 4, z: 7 } } },
    { name: 'Lost', dead: true, root: { visible: true, position: { x: 0, z: 0 } } },
    { name: 'Hidden', root: { visible: false, position: { x: 3, z: 3 } } },
    { name: 'Invalid', root: { position: { x: Infinity, z: 2 } } },
  ];
  assert.deepEqual(squadMapMarkers(members), [
    { name: 'Rook', x: 2, z: -3, down: false },
    { name: 'Medic', x: 4, z: 7, down: true },
  ]);
  assert.deepEqual(squadMapMarkers(null), []);
  assert.equal(
    squadMapMarkers([{ root: { position: { x: 1, z: 1 } } }])[0].name,
    'Squadmate 1'
  );
});
