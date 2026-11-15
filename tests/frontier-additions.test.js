import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bladeDuelChance,
  createBladeDuel,
  bladeDuelAction,
  stepBladeDuel,
  bladeDuelGames,
} from '../src/combat/blade-duel-rules.js';
import {
  createWorkshop,
  workshopInput,
  stepWorkshop,
} from '../src/story/terminal-workshop-rules.js';
import { frontierTheatres } from '../src/world/catalog/frontier-theatres.js';
import { arenaMaps, arenaContains } from '../src/modes/arena/arena-content.js';
import {
  onlineMaps,
  onlineDuelMaps,
  onlineSolids,
  solidAt,
} from '../src/modes/online/online-rules.js';
import { battleMaps } from '../src/world/catalog/battle-map-catalog.js';
import { expansionLayout } from '../src/world/catalog/expansion-locations.js';
import { frontierEnemies } from '../src/combat/frontier-enemies.js';
import { arenaRosters } from '../src/modes/arena/arena-shared-content.js';
const make = (kind) =>
  createBladeDuel({
    kind,
    random: () => 0.1,
    fighters: [
      { id: 'a', hero: 'anakin' },
      { id: 'b', hero: 'maul' },
    ],
  });
function tick(d, n) {
  for (let i = 0; i < n; i++) stepBladeDuel(d, 0.05);
}
test('both additional duels are selectable and demand their distinct multi-step responses', () => {
  assert.equal(bladeDuelChance, 0.075);
  assert(bladeDuelGames.includes('riposte') && bladeDuelGames.includes('feint'));
  const d = make('riposte');
  tick(d, 40);
  d.phaseTime = 0.65;
  assert(bladeDuelAction(d, 'a', { seq: 1, type: 'click' }));
  assert(d.riposteReady);
  assert(!d.responded);
  tick(d, 12);
  assert(bladeDuelAction(d, 'a', { seq: 2, type: 'click' }));
  assert(d.success);
  assert.equal(d.scores[0], 1);
  const f = make('feint');
  tick(f, 40);
  f.phaseTime = 0.4;
  bladeDuelAction(f, 'a', { seq: 1, type: 'guard', direction: f.direction });
  assert.equal(f.success, false, 'even the correct guard is premature during a feint');
  const g = make('feint');
  tick(g, 40);
  g.phaseTime = 0.9;
  bladeDuelAction(g, 'a', { seq: 1, type: 'guard', direction: g.direction });
  assert(g.success);
});
test('cargo has two solvable push-only bays; reset retains the current bay', () => {
  const s = createWorkshop('cargo');
  for (const a of ['right', 'up', 'down', 'right', 'right', 'up']) workshopInput(s, a);
  assert.equal(s.round, 1);
  assert(!s.won);
  workshopInput(s, 'reset');
  assert.equal(s.round, 1);
  assert.equal(s.y, 1);
  for (const a of ['right', 'down', 'up', 'right', 'right', 'down']) workshopInput(s, a);
  assert(s.won);
  const v = createWorkshop('valves');
  stepWorkshop(v, 3);
  assert(!v.won);
  v.values = [...v.targets];
  stepWorkshop(v, 1);
  v.values[0] = 0;
  stepWorkshop(v, 0.1);
  assert.equal(v.stable, 0);
  v.values = [...v.targets];
  stepWorkshop(v, 2.1);
  assert(v.won);
});
test('new theatres are offered in both Arenas and both duels, with clear supported arrival points', () => {
  for (const p of frontierTheatres) {
    for (const list of [arenaMaps, onlineMaps, onlineDuelMaps, battleMaps])
      assert(
        list.some((m) => (Array.isArray(m) ? m[0] : m.id) === p.id),
        p.id
      );
    const l = expansionLayout(p.id),
      solids = onlineSolids(p.id, 'duel');
    for (const [x, z] of [l.spawn, l.exit, l.uplink, ...l.nodes, ...l.duelSpawns]) {
      assert(arenaContains(p.id, x, z, 1), p.id);
      assert(!solidAt(solids, x, z, 1), p.id + ' arrival');
    }
    for (const id of p.foes) assert(arenaRosters.troops.includes(id), id);
  }
  for (const [id, e] of Object.entries(frontierEnemies)) {
    assert(arenaRosters.troops.includes(id));
    assert(e.hp > 0 && e.cast > 0.5);
  }
});

test('new wildlife-only habitats stay peripheral and evacuate without creating combat colliders', async () => {
  globalThis.location = { search: '', href: 'http://localhost/geonosis.html' };
  const { THREE } = await import('../src/world/geometry/frontlines-primitives.js');
  const { createAmbientLife } = await import('../src/world/life/frontlines-life.js');
  for (const p of frontierTheatres) {
    const scene = new THREE.Scene(),
      layout = expansionLayout(p.id),
      obstacles = layout.walls.map((w) => ({ ...w, w: w.w / 2, d: w.d / 2 }));
    const life = createAmbientLife(scene, p, { floorAt: () => 0 }, obstacles, layout, {
      wildlifeOnly: true,
    });
    assert.equal(life.civilians.length, 2, p.id);
    for (let i = 0; i < 80; i++) life.update(0.05, new THREE.Vector3(0, 0, 27), []);
    for (const c of life.civilians) {
      assert(c.animal && c.nonBlocking && c.collider.disabled);
      assert(c.root.position.x <= -32 && c.root.position.x >= -41, p.id + ' habitat');
    }
    life.gunfire(new THREE.Vector3(0, 0, 27));
    life.update(0.05, new THREE.Vector3(0, 0, 27), []);
    assert(life.civilians.every((c) => c.evacuating || c.evacuated));
  }
});
