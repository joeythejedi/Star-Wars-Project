import test from 'node:test';
import assert from 'node:assert/strict';
import { encounterHealthEntries } from '../src/combat/encounter-health.js';

test('tracks every living encounter boss and mission escort, excluding ordinary troops', () => {
  const boss = { objectiveBoss: true, variant: 'duelist', hp: 400, maxHp: 800 };
  const commander = { operationLeader: true, hp: 120, maxHp: 240 };
  const legacyBoss = { kind: 'boss', hp: 80, maxHp: 100 };
  const escort = { name: 'Patch', hp: 90, maxHp: 180 };
  const entries = encounterHealthEntries(
    [boss, commander, legacyBoss, { kind: 'droid', hp: 100, maxHp: 100 }],
    escort,
    { duelist: 'Count Dooku' }
  );
  assert.deepEqual(
    entries.map(({ unit }) => unit),
    [boss, commander, legacyBoss, escort]
  );
  assert.equal(entries[0].name, 'Count Dooku');
  assert.equal(entries[3].role, 'ESCORT');
  boss.dead = true;
  commander.hp = 0;
  legacyBoss.maxHp = 0;
  escort.down = true;
  assert.deepEqual(encounterHealthEntries([boss, commander, legacyBoss], escort), []);
});

test('defence health shares the persistent panel without becoming a combat target', () => {
  const defence = { hp: 23, maxHp: 100 };
  const entry = encounterHealthEntries([], null, {}, defence)[0];
  assert.equal(entry.role, 'DEFEND');
  assert.equal(entry.unit, defence);
  assert.match(entry.hint, /repair/);
  defence.hp = 100;
  assert.equal(encounterHealthEntries([], null, {}, defence)[0].hint, '');
  assert.deepEqual(encounterHealthEntries([], null), []);
  assert.deepEqual(defence, { hp: 100, maxHp: 100 });
});
