import test from 'node:test';
import assert from 'node:assert/strict';
import { playerRegistryKey, decodePlayerBackup } from '../src/story/player-backup-format.js';
let imports = 0;
function storage(initial = {}) {
  const target = { ...initial };
  let failNext = '';
  Object.defineProperties(target, {
    getItem: { value: (key) => (Object.hasOwn(target, key) ? target[key] : null) },
    setItem: {
      value: (key, value) => {
        if (key === failNext) {
          failNext = '';
          throw Error('Storage write failed');
        }
        target[key] = String(value);
      },
    },
    removeItem: { value: (key) => delete target[key] },
    failOnce: {
      value: (key) => {
        failNext = key;
      },
    },
  });
  return target;
}
async function boot(initial) {
  globalThis.localStorage = initial || storage();
  return import(`../src/story/player-saves.js?lifecycle=${++imports}`);
}
test('the first fresh player gets one introduction; acknowledging it survives reload', async () => {
  let api = await boot();
  api.playerSaves();
  assert(api.needsPlayerIntroduction());
  localStorage.setItem('outer-rim-fleet-v1', '{"step":4}');
  api.completePlayerIntroduction();
  api = await boot(localStorage);
  assert(!api.needsPlayerIntroduction());
  assert.equal(localStorage.getItem('outer-rim-fleet-v1'), '{"step":4}');
});
test('older live saves and older registries do not acquire a new-player prompt', async () => {
  let api = await boot(storage({ 'outer-rim-fleet-v1': '{"story":{"step":7}}' }));
  assert(!api.needsPlayerIntroduction());
  const old = JSON.parse(localStorage.getItem(playerRegistryKey));
  delete old.generation;
  delete old.slots[0].needsIntroduction;
  localStorage.setItem(playerRegistryKey, JSON.stringify(old));
  api = await boot(localStorage);
  assert(!api.needsPlayerIntroduction());
  assert.equal(
    JSON.parse(api.exportPlayerBackup()).registry.slots[0].data['outer-rim-fleet-v1'],
    '{"story":{"step":7}}'
  );
});
test('creating and switching players isolates progression and introduction state', async () => {
  let api = await boot();
  const first = api.playerSaves().active;
  api.completePlayerIntroduction();
  localStorage.setItem('outer-rim-campaign-v2', '{"completed":["a"]}');
  api.createPlayer('Second player');
  api = await boot(localStorage);
  assert(api.needsPlayerIntroduction());
  assert.equal(localStorage.getItem('outer-rim-campaign-v2'), null);
  api.completePlayerIntroduction();
  api.loadPlayer(first);
  api = await boot(localStorage);
  assert(!api.needsPlayerIntroduction());
  assert.equal(localStorage.getItem('outer-rim-campaign-v2'), '{"completed":["a"]}');
});
test('a backup restores every slot and the active live records, retaining unrelated browser data', async () => {
  let api = await boot(storage({ unrelated: 'keep' }));
  const first = api.playerSaves().active;
  api.completePlayerIntroduction();
  localStorage.setItem('outer-rim-fleet-v1', '{"story":{"step":9}}');
  api.createPlayer('Second');
  api = await boot(localStorage);
  localStorage.setItem('outer-rim-arena-v1', '{"best":12}');
  const text = api.exportPlayerBackup();
  api.createPlayer('Temporary');
  api = await boot(localStorage);
  api.importPlayerBackup(text);
  api = await boot(localStorage);
  assert.equal(api.playerSaves().slots.length, 2);
  assert.equal(
    api.playerSaves().slots.find((p) => p.id === first).data['outer-rim-fleet-v1'],
    '{"story":{"step":9}}'
  );
  assert.equal(localStorage.getItem('outer-rim-arena-v1'), '{"best":12}');
  assert.equal(localStorage.getItem('unrelated'), 'keep');
});
test('invalid backups cannot write records, select a missing player or inject non-game storage', async () => {
  const api = await boot();
  api.playerSaves();
  const before = JSON.stringify(localStorage);
  assert.throws(() => api.importPlayerBackup('{'));
  const base = JSON.parse(api.exportPlayerBackup());
  const saved = JSON.stringify(localStorage);
  base.registry.slots[0].data['not-a-game-key'] = 'bad';
  assert.throws(() => api.importPlayerBackup(JSON.stringify(base)));
  assert.equal(JSON.stringify(localStorage), saved);
  delete base.registry.slots[0].data['not-a-game-key'];
  base.registry.active = 'missing';
  assert.throws(() => decodePlayerBackup(JSON.stringify(base)));
  assert.throws(() => decodePlayerBackup('x'.repeat(8 * 1024 * 1024 + 1)));
  assert(before.length > 0);
});
test('an interrupted backup restore rolls back live data and the previous player registry', async () => {
  let api = await boot();
  api.playerSaves();
  localStorage.setItem('outer-rim-fleet-v1', '{"old":true}');
  const backup = JSON.parse(api.exportPlayerBackup());
  backup.registry.slots[0].data['outer-rim-fleet-v1'] = '{"replacement":true}';
  const before = JSON.stringify(localStorage);
  localStorage.failOnce('outer-rim-fleet-v1');
  assert.throws(() => api.importPlayerBackup(JSON.stringify(backup)), /write failed/);
  assert.equal(JSON.stringify(localStorage), before);
});
test('restoring the same player identity invalidates stale tabs before they overwrite restored progress', async () => {
  let api = await boot();
  api.playerSaves();
  const stale = await boot(localStorage);
  const backup = api.exportPlayerBackup();
  api.importPlayerBackup(backup);
  assert.throws(() => stale.savePlayer(), /different tab/);
  api = await boot(localStorage);
  assert.doesNotThrow(() => api.savePlayer());
});

test('a malformed older registry is rejected without replacing its original bytes', async () => {
  const raw = JSON.stringify({
    version: 1,
    active: 'lost',
    slots: [{ id: 'a', name: 'Keep me', updated: 0, data: {} }],
  });
  const api = await boot(
    storage({ [playerRegistryKey]: raw, 'outer-rim-fleet-v1': '{"keep":true}' })
  );
  assert.throws(() => api.playerSaves(), /active player is missing/);
  assert.equal(localStorage.getItem(playerRegistryKey), raw);
  assert.equal(localStorage.getItem('outer-rim-fleet-v1'), '{"keep":true}');
});

test('an explicitly chosen valid backup can recover an unreadable player registry', async () => {
  let api = await boot();
  api.playerSaves();
  localStorage.setItem('outer-rim-fleet-v1', '{"saved":true}');
  const backup = api.exportPlayerBackup();
  localStorage.setItem(playerRegistryKey, '{broken');
  api = await boot(localStorage);
  assert.throws(() => api.savePlayer());
  api.importPlayerBackup(backup);
  api = await boot(localStorage);
  assert.doesNotThrow(() => api.savePlayer());
  assert.equal(localStorage.getItem('outer-rim-fleet-v1'), '{"saved":true}');
});
