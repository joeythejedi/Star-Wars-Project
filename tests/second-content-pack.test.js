import test from 'node:test';
import assert from 'node:assert/strict';
import { planets } from '../src/world/catalog/planet-catalog.js';
import { battleMaps, isArenaOnlyMap } from '../src/world/catalog/battle-map-catalog.js';
import { secondLocations } from '../src/world/catalog/second-expansion-locations.js';
import { arenaMaps, arenaContains } from '../src/modes/arena/arena-content.js';
import {
  onlineMaps,
  onlineDuelMaps,
  onlineSolids,
  onlineFloorAt,
  solidAt,
  moveOnline,
  onlineProfile,
} from '../src/modes/online/online-rules.js';
import { createLayout } from '../src/world/layouts/level-layouts.js';
import { createOnlineMatch, stepOnlineMatch } from '../src/modes/online/online-simulation.js';
import { discoveries } from '../src/story/discovery-content.js';
import { secondCharacters } from '../src/characters/definitions/second-expansion-characters.js';
import { heroes } from '../src/characters/definitions/hero-catalog.js';
import { heroAbilitySpecs } from '../src/characters/definitions/hero-powers.js';
import { mainStoryChapters } from '../src/story/story-content.js';
import { enemyVariants as enemyTypes } from '../src/combat/enemy-catalog.js';
import { secondEnemies } from '../src/combat/second-expansion-enemies.js';

test('every Arena location is selectable in both Arenas and both duels, without adding simulator maps to saved Story order', () => {
  const ids = (list) => new Set(list.map((p) => (Array.isArray(p) ? p[0] : p.id)));
  const boss = ids(battleMaps),
    duel = ids(onlineDuelMaps),
    coop = ids(onlineMaps);
  assert.deepEqual(battleMaps.slice(0, planets.length), planets);
  assert.equal(boss.size, battleMaps.length);
  assert.deepEqual(duel, boss);
  assert.deepEqual(coop, ids(arenaMaps));
  for (const [id] of arenaMaps) assert(boss.has(id), id);
  for (const p of secondLocations) {
    assert(coop.has(p.id) && duel.has(p.id), p.id);
    assert(mainStoryChapters.some((m) => m.deployment?.planet === p.id));
  }
  const only = battleMaps.filter((p) => isArenaOnlyMap(p.id));
  assert.equal(only.length, 8);
  for (const { id } of only) {
    assert(!planets.some((p) => p.id === id));
    const layout = createLayout(id),
      solids = onlineSolids(id, 'duel');
    assert.equal(solids.arenaId, id);
    assert(layout.walls.length > 0 && layout.encounters.length >= 8, id);
    const state = createOnlineMatch({ mode: 'duel', map: id }, [
      { id: 'a', hero: 'jocasta' },
      { id: 'b', hero: 'marr' },
    ]);
    for (const p of state.players) {
      assert(!solidAt(solids, p.x, p.z), id + ' clear duel start');
      assert.equal(onlineFloorAt(solids, p.x, p.z), 0);
      // A movement packet cannot carry a duellist outside the authored stadium.
      moveOnline(p, 200, 0, solids);
      assert(arenaContains(id, p.x, p.z, 0.65), id + ' duel boundary');
    }
  }
});
test('second-pack discoveries cannot shadow one another or refer to absent worlds', () => {
  assert.equal(new Set(discoveries.map((d) => d.id)).size, discoveries.length);
  assert.equal(
    new Set(discoveries.filter((d) => !d.smallBatch).map((d) => d.planet)).size,
    discoveries.filter((d) => !d.smallBatch).length
  );
  assert.equal(discoveries.filter((d) => d.id.startsWith('pack2-discovery-')).length, 20);
  for (const d of discoveries)
    assert(
      planets.some((p) => p.id === d.planet),
      d.id
    );
});
test('the four archives use canonical hero stats and personal powers online and retain their authored enemy sets', () => {
  for (const c of secondCharacters) {
    const h = heroes[c.id],
      p = onlineProfile(c.id, 'duel', 'normal');
    assert.equal(p.power.kind, heroAbilitySpecs[c.id].kind);
    assert.equal(p.power.cost, h.cost);
    assert.equal(p.power.cooldown, h.cooldown);
    assert.equal(p.speed, h.speed);
    assert(p.saber && p.canGuard);
    // Roster suite checks four authored chapter structures and settlement; no duplicate roster here.
    assert(h.name === c.name);
    for (const foe of c.foes) assert(enemyTypes[foe], c.id + ': ' + foe);
  }
  for (const id of Object.keys(secondEnemies))
    assert(enemyTypes[id], id + ' battlefield registration');
});

test('Sifo-Dyas and Marr rivals expose the same timed armour protection in co-op as their personal powers', async () => {
  for (const hero of ['sifodyas', 'marr']) {
    const s = createOnlineMatch(
      { mode: 'coop', map: 'geonosis' },
      [
        { id: 'a', hero: 'rex' },
        { id: 'b', hero: 'rex' },
      ],
      () => 0.2
    );
    s.stage = 'combat';
    s.wave = 1;
    s.queue = [{ type: 'hero', id: hero }];
    s.players.forEach((p) => (p.hp = p.maxHp = 1e7));
    for (let i = 0; i < 80; i++) stepOnlineMatch(s, 0.05);
    const e = s.enemies.find((e) => e.hero === hero);
    assert(e?.npc, hero);
    e.npc.duelBuff = heroAbilitySpecs[hero].duration;
    e.npc.signatureClock = 999;
    stepOnlineMatch(s, 0.05);
    assert.equal(e.signature.mitigation, heroAbilitySpecs[hero].mitigation, hero);
    for (let i = 0; i < heroAbilitySpecs[hero].duration * 20; i++) stepOnlineMatch(s, 0.05);
    assert.equal(e.signature, null, hero + ' protection expires');
  }
});

test('new architectural scenes stay batched, keep their animated roots and are deterministic on a frozen clock', async () => {
  const { THREE } = await import('../src/world/geometry/frontlines-primitives.js');
  const { buildExpansionWorld, animateExpansionWorld } = await import(
    '../src/world/locations/expansion-world.js'
  );
  for (const p of secondLocations) {
    const scene = new THREE.Scene();
    assert(buildExpansionWorld(scene, p, { arena: true }));
    const root = scene.userData.expansionScenery,
      animations = root.userData.animations;
    assert(animations.length > 0, p.id);
    for (const a of animations)
      assert(root.getObjectById(a.root.id), p.id + ' lost an animated joint during batching');
    let draws = 0;
    root.traverse((o) => {
      if (o.isMesh) {
        draws++;
        assert(o.geometry.attributes.position.array.every(Number.isFinite));
      }
    });
    assert(draws < 100, p.id + ' background draw budget: ' + draws);
    const pose = () =>
      JSON.stringify(
        animations.map((a) => [a.root.position.toArray(), a.root.quaternion.toArray()])
      );
    animateExpansionWorld(scene, 1);
    const before = pose();
    animateExpansionWorld(scene, 2);
    assert.notEqual(pose(), before, p.id + ' mechanism moves');
    const frozen = pose();
    animateExpansionWorld(scene, 2);
    assert.equal(pose(), frozen, p.id + ' frozen clock');
    assert(root.userData.noMovementCollision);
  }
});
