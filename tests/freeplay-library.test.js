import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchesMissionSearch,
  readMissionFavourites,
  writeMissionFavourites,
} from '../src/ui/freeplay-library.js';

test('mission search matches words across hero, route and objective, ignoring accents and order', () => {
  assert.equal(matchesMissionSearch('koon relays', 'Plo Koon', 'Disable the relays'), true);
  assert.equal(matchesMissionSearch('RELAYS   plo', 'Plo Koon', 'Disable the relays'), true);
  assert.equal(matchesMissionSearch('neimoidia', 'Cato Neimoídia'), true);
  assert.equal(matchesMissionSearch('plo escort', 'Plo Koon', 'Disable the relays'), false);
  assert.equal(matchesMissionSearch('   ', 'Any mission'), true);
});

test('favourites round-trip only recognised missions and reject malformed or unavailable storage', () => {
  let raw = null;
  const storage = {
    getItem: () => raw,
    setItem: (key, value) => {
      raw = value;
    },
  };
  const allowed = new Set(['chapter:relay', 'squad:anaxes']);
  writeMissionFavourites(storage, new Set(['chapter:relay', 'squad:anaxes', 'obsolete']));
  assert.deepEqual([...readMissionFavourites(storage, allowed)], ['chapter:relay', 'squad:anaxes']);
  for (const value of [
    '{',
    'null',
    '{"version":2,"ids":["chapter:relay"]}',
    '{"version":1,"ids":{}}',
  ]) {
    raw = value;
    assert.equal(readMissionFavourites(storage, allowed).size, 0);
  }
  const unavailable = {
    getItem() {
      throw Error('storage disabled');
    },
    setItem() {
      throw Error('storage full');
    },
  };
  assert.equal(readMissionFavourites(unavailable, allowed).size, 0);
  assert.throws(() => writeMissionFavourites(unavailable, new Set()), /storage full/);
});
