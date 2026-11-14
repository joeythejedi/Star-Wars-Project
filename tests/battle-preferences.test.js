import test from 'node:test';
import assert from 'node:assert/strict';
import { readBattlePreferences, saveBattlePreferences } from '../src/ui/battle-preferences.js';

test('camera comfort inherits system motion settings while preserving explicit saved choices', () => {
  let raw = '{}';
  const oldStorage = globalThis.localStorage;
  const oldMedia = globalThis.matchMedia;
  try {
    globalThis.matchMedia = () => ({ matches: true });
    globalThis.localStorage = {
      getItem: () => raw,
      setItem: (key, value) => {
        raw = value;
      },
    };
    assert.equal(readBattlePreferences().reduceMotion, true);
    saveBattlePreferences({
      quality: 'balanced',
      sensitivity: 1.4,
      invertY: true,
      reduceMotion: false,
    });
    assert.deepEqual(readBattlePreferences(), {
      quality: 'balanced',
      sensitivity: 1.4,
      invertY: true,
      reduceMotion: false,
    });
    raw = '{"reduceMotion":"false","sensitivity":99}';
    assert.equal(readBattlePreferences().reduceMotion, true);
    assert.equal(readBattlePreferences().sensitivity, 2);
    raw = 'null';
    assert.equal(readBattlePreferences().reduceMotion, true);
    raw = '{';
    assert.equal(readBattlePreferences().reduceMotion, true);
    globalThis.localStorage = {
      getItem() {
        throw Error('disabled');
      },
      setItem() {
        throw Error('disabled');
      },
    };
    assert.equal(readBattlePreferences().quality, 'high');
    assert.doesNotThrow(() => saveBattlePreferences({ reduceMotion: true }));
  } finally {
    if (oldStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = oldStorage;
    if (oldMedia === undefined) delete globalThis.matchMedia;
    else globalThis.matchMedia = oldMedia;
  }
});
