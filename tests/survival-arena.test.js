import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arenaWave,
  arenaOffers,
  arenaPerks,
  arenaBonuses,
  recordArena,
  arenaMaps,
} from '../survival-arena-rules.js';
import { heroes } from '../frontlines-heroes.js';
import { kaijus } from '../kaiju-content.js';
const roster = {
  troops: ['droid', 'clone-trooper', 'heavy', 'assassin'],
  heroes: Object.keys(heroes),
  kaijus: kaijus.map((b) => b.id),
};
test('Arena grows from infantry to rivals to mixed multiple colossi with bounded populations and no final wave', () => {
  const first = arenaWave(1, roster, () => 0.2);
  assert(first.members.every((m) => m.type === 'troop'));
  assert(arenaWave(4, roster).members.some((m) => m.type === 'hero'));
  assert(arenaWave(6, roster).members.some((m) => m.type === 'kaiju'));
  for (const n of [15, 30, 100, 1000]) {
    const wave = arenaWave(n, roster);
    assert(wave.members.filter((m) => m.type === 'kaiju').length >= 2);
    assert(wave.members.some((m) => m.type === 'troop'));
    assert(wave.members.some((m) => m.type === 'hero'));
    assert(wave.members.length <= 24);
    assert(wave.delay >= 0.55);
    assert(wave.health >= 1);
    assert(Number.isFinite(wave.damage));
  }
  assert(arenaWave(20, roster).health > arenaWave(10, roster).health);
  assert.equal(arenaMaps.length, 8);
});
test('six offers are unique, respect stack caps and cannot grow armour/speed/cooldowns without limit', () => {
  const capped = Object.fromEntries(arenaPerks.map((p) => [p.id, p.cap]));
  const b = arenaBonuses(capped);
  assert(b.incoming >= 0.7);
  assert(b.cooldown >= 0.7);
  assert(b.damage <= 1.61);
  assert(b.speed <= 1.2);
  const offers = arenaOffers({}, () => 0.99999);
  assert.equal(offers.length, 6);
  assert.equal(new Set(offers.map((p) => p.id)).size, 6);
  assert.equal(arenaOffers(capped).length, 0);
  assert.equal(arenaBonuses().damage, 1);
  assert.equal(arenaBonuses().health, 0);
});
test('Arena records keep the best cleared wave, isolate configurations and never touch story saves', () => {
  const data = new Map([['outer-rim-campaign-v2', 'unchanged']]);
  const storage = { getItem: (k) => data.get(k) || null, setItem: (k, v) => data.set(k, v) };
  recordArena(storage, 'rex:geonosis:hard', { waves: 10, kills: 60 });
  recordArena(storage, 'rex:geonosis:hard', { waves: 4, kills: 100 });
  assert.equal(JSON.parse(data.get('outer-rim-arena-records-v1'))['rex:geonosis:hard'].waves, 10);
  recordArena(storage, 'plo:geonosis:easy', { waves: 5, kills: 30 });
  assert.equal(data.get('outer-rim-campaign-v2'), 'unchanged');
  assert.equal(Object.keys(JSON.parse(data.get('outer-rim-arena-records-v1'))).length, 2);
});

test('multiple giants separate smoothly without moving the player or creating invalid coordinates', async () => {
  const { spaceArenaGiants } = await import('../survival-arena-spacing.js');
  const make = () => ({
    dead: false,
    arenaGiant: { radius: 8, state: { boss: { x: 0, z: 0 } } },
    root: { position: { x: 0, z: 0 } },
  });
  const a = make(),
    b = make();
  spaceArenaGiants([a, b], 0.05);
  assert(Math.hypot(a.root.position.x, a.root.position.z) <= 0.15 + 0.0001);
  for (let i = 0; i < 100; i++) spaceArenaGiants([a, b], 0.05);
  assert(
    Math.hypot(a.root.position.x - b.root.position.x, a.root.position.z - b.root.position.z) > 14
  );
  assert(Number.isFinite(a.root.position.x));
});
