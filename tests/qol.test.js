import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readQol,
  writeQol,
  displayQol,
  recentChoices,
  matchingChoices,
  hazardHelp,
} from '../src/ui/qol-preferences.js';
import { chooseShipService, shipDirectory } from '../src/ui/ship-navigation.js';
import {
  duelTargetHint,
  duelProgress,
  duelDefenceFeedback,
  duelResultLabel,
} from '../src/ui/blade-duel-readout.js';
test('UI preferences recover from blocked storage and keep changes in this visit without touching saves', () => {
  const values = new Map([['outer-rim-fleet-v1', 'unchanged']]);
  const storage = { getItem: (k) => values.get(k) || null, setItem: (k, v) => values.set(k, v) };
  assert(writeQol({ text: 1.3 }, storage));
  assert.equal(readQol(storage).text, 1.3);
  assert.equal(values.get('outer-rim-fleet-v1'), 'unchanged');
  const blocked = {
    getItem() {
      throw Error('blocked');
    },
    setItem() {
      throw Error('blocked');
    },
  };
  assert.equal(writeQol({ contrast: true }, blocked), false);
  assert.equal(readQol(blocked).contrast, true);
  assert.deepEqual(readQol({ getItem: () => '{bad' }), {});
  assert.deepEqual(readQol({ getItem: () => 'null' }), {});
  assert.deepEqual(displayQol({ text: 50, captions: -5, contrast: 'yes' }, true), {
    text: 1.3,
    captions: 1,
    contrast: false,
    motion: true,
  });
});
test('recent picks cannot introduce invalid options, duplicate entries or unbounded history', () => {
  assert.deepEqual(recentChoices(['a', 'b', 'bad', 'a'], 'b', new Set(['a', 'b'])), ['b', 'a']);
  const choices = [
    { value: 'a', label: 'Anakin' },
    { value: 'b', label: 'Boba Fett' },
    { value: 'c', label: 'Bossk', disabled: true },
  ];
  const roles = { a: { saber: true, ranged: false }, b: { saber: false, ranged: true } };
  assert.deepEqual(
    matchingChoices(choices, '  FETT ', 'ranged', roles).map((x) => x.value),
    ['b']
  );
  assert.equal(matchingChoices(choices, 'fett', 'saber', roles).length, 0);
  assert.equal(matchingChoices(choices).length, 2);
  assert.equal(Object.keys(hazardHelp).length, 3);
});
test('ship F target keeps a small hysteresis band but releases when another service is genuinely closer', () => {
  const services = [
    { id: 'a', x: 0, z: 0 },
    { id: 'b', x: 6, z: 0 },
  ];
  assert.equal(chooseShipService(services, null, { x: 3.1, z: 0 }).id, 'b');
  assert.equal(chooseShipService(services, { id: 'a' }, { x: 3.1, z: 0 }).id, 'a');
  assert.equal(chooseShipService(services, { id: 'a' }, { x: 4, z: 0 }).id, 'b');
  assert.equal(chooseShipService(services, { id: 'b' }, { x: 20, z: 0 }), null);
  assert.deepEqual(
    shipDirectory(
      [
        { id: 'b', name: 'Arena', x: 6, z: 0 },
        { id: 'a', name: 'Online', x: 0, z: 0 },
      ],
      { x: 0, z: 0 }
    ).map((x) => x.id),
    ['a', 'b']
  );
  assert.equal(
    shipDirectory([{ id: 'a', name: 'Kaiju Clash', x: 1, z: 1 }], { x: 0, z: 0 }, 'CLASH')[0].id,
    'a'
  );
});
test('duel explanations distinguish growing targets, personal outcome, successful defence and overtime', () => {
  const d = {
    count: 7,
    turn: 10,
    responded: true,
    defender: 1,
    success: true,
    winner: 0,
    fighters: [{ name: 'One' }, { name: 'Two' }],
  };
  assert.match(duelTargetHint(d), /7 strikes/);
  assert.match(duelProgress(d), /Overtime/);
  assert.equal(duelDefenceFeedback(d, 1), 'DEFENCE HELD');
  assert.equal(duelDefenceFeedback(d, 0), 'OPPONENT DEFENDED');
  assert.match(duelResultLabel(d, 1), /YOU LOST/);
  assert.match(duelResultLabel(d, 0), /YOU WON/);
  assert.match(duelResultLabel(d, -1), /One wins/);
});
