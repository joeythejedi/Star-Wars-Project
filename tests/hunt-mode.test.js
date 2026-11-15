import test from 'node:test';
import assert from 'node:assert/strict';
import { hunts, huntCombatDifficulty, huntById } from '../src/modes/trails/hunt-content.js';
import {
  huntKey,
  huntConfig,
  beginHunt,
  readHunts,
  huntLaunch,
  inspectHuntClue,
  enterHuntLair,
  completeHunt,
  huntTrailURL,
  huntLairURL,
  huntTeam,
} from '../src/modes/trails/hunt-records.js';
import { kaijus, kaijuDifficulties } from '../src/modes/kaiju/kaiju-content.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { buildHuntWorld } from '../src/modes/trails/hunt-world.js';
import { createHuntSigns } from '../src/modes/trails/hunt-signs.js';
import { createHunterTracking } from '../src/modes/trails/hunter-tracking.js';
import { overlapsBody } from '../src/world/geometry/frontlines-collision.js';
globalThis.location = { search: '' };
const { createLayout } = await import('../src/ui/frontlines-layout.js');
const store = () => {
  const values = new Map([
    ['outer-rim-fleet-v1', 'old-story'],
    ['outer-rim-kaiju-clash-v1', 'old-kaiju'],
  ]);
  return { getItem: (k) => values.get(k) || null, setItem: (k, v) => values.set(k, v), values };
};
const config = {
  contract: hunts[0].id,
  hero: 'hunter',
  partner: 'anakin',
  difficulty: 'standard',
  hub: 'light',
};
const report = { seconds: 45, damage: 0, kills: 0 };
test('Hunt has three separate native habitats with connected survey signs and rendezvous', () => {
  assert.equal(hunts.length, 3);
  assert.deepEqual(Object.keys(huntCombatDifficulty).sort(), Object.keys(kaijuDifficulties).sort());
  assert.equal(new Set(hunts.map((h) => h.world)).size, 3);
  for (const h of hunts) {
    assert(kaijus.some((k) => k.id === h.beast));
    assert.equal(h.clues.length, 3);
    const layout = createLayout(h.world, 99),
      scene = new THREE.Scene(),
      obstacles = [];
    assert.equal(layout.variant, 0);
    assert(buildHuntWorld(scene, { id: h.world }, obstacles, layout));
    for (const w of layout.walls) obstacles.push({ ...w, w: w.w / 2, d: w.d / 2 });
    for (const [x, z, w, d, h] of layout.covers) obstacles.push({ x, z, w: w / 2, d: d / 2, h });
    const blocked = (x, z) => obstacles.some((o) => overlapsBody(o, x, z, 0.5, 0, 2.4));
    const q = [layout.spawn.map(Math.round)],
      seen = new Set([q[0].join(',')]);
    assert(!blocked(...q[0]));
    for (let n = 0; n < q.length; n++)
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const a = q[n][0] + dx,
          b = q[n][1] + dz,
          key = a + ',' + b;
        if (a < -46 || a > 46 || b < -52 || b > 40 || seen.has(key) || blocked(a, b)) continue;
        seen.add(key);
        q.push([a, b]);
      }
    for (const target of [...layout.nodes, layout.exit])
      assert(
        q.some(([x, z]) => Math.hypot(x - target[0], z - target[1]) < 1.5),
        h.id + ': ' + target
      );
  }
});
test('survey leases resume clues, retain lair access after defeat, settle once and preserve every other mode', () => {
  const s = store(),
    r = beginHunt(s, config, 'hunt-one');
  assert(huntLaunch(new URLSearchParams(huntTrailURL(r).split('?')[1]), s, 'trail'));
  assert.equal(
    huntLaunch(new URLSearchParams('hunt=' + config.contract + '&huntRun=old'), s, 'trail'),
    null
  );
  assert.throws(() => enterHuntLair(s, r.id));
  for (const i of [2, 0, 1]) inspectHuntClue(s, r.id, i, report);
  const lair = enterHuntLair(s, r.id, { ...report, seconds: 65 });
  assert.equal(lair.trace.seconds, 65);
  assert.equal(huntLaunch(new URLSearchParams(huntTrailURL(r).split('?')[1]), s, 'trail'), null);
  assert(huntLaunch(new URLSearchParams(huntLairURL(lair).split('?')[1]), s, 'lair'));
  const state = {
    status: 'lost',
    phase: 2,
    beast: kaijus.find((k) => k.id === huntById(config.contract).beast),
    config: { ...huntTeam(config), difficulty: 'standard' },
    time: 90,
  };
  assert.equal(completeHunt(s, r.id, state), false);
  assert.equal(readHunts(s).run.stage, 'lair');
  state.status = 'won';
  state.phase = 0;
  assert.equal(completeHunt(s, r.id, state), false);
  state.phase = 2;
  assert(completeHunt(s, r.id, state));
  assert.equal(completeHunt(s, r.id, state), false);
  assert.deepEqual(readHunts(s).records[config.contract + ':standard'], { best: 155, clears: 1 });
  assert.equal(s.values.get('outer-rim-fleet-v1'), 'old-story');
  assert.equal(s.values.get('outer-rim-kaiju-clash-v1'), 'old-kaiju');
  assert.deepEqual(
    [...s.values.keys()].sort(),
    [huntKey, 'outer-rim-fleet-v1', 'outer-rim-kaiju-clash-v1'].sort()
  );
});
test('invalid teams, old leases, malformed progress and failed storage cannot invent Hunt completion', () => {
  const s = store();
  for (const bad of [
    { ...config, hero: '__proto__' },
    { ...config, partner: 'rex' },
    { ...config, difficulty: 'impossible' },
    {},
  ])
    assert.equal(huntConfig(bad), null);
  const first = beginHunt(s, config, 'first');
  beginHunt(s, config, 'second');
  assert.throws(() => inspectHuntClue(s, first.id, 0, report));
  assert.throws(() => inspectHuntClue(s, 'second', 4, report));
  assert.throws(() => inspectHuntClue(s, 'second', 0, { ...report, seconds: Infinity }));
  const raw = JSON.parse(s.getItem(huntKey));
  raw.run.stage = 'lair';
  s.setItem(huntKey, JSON.stringify(raw));
  assert.equal(readHunts(s).run, null);
  assert.throws(
    () =>
      beginHunt(
        {
          getItem: () => null,
          setItem() {
            throw Error('quota');
          },
        },
        config,
        'blocked'
      ),
    /quota/
  );
  for (const difficulty of Object.keys(huntCombatDifficulty))
    assert(huntConfig({ ...config, difficulty }));
});
test('Hunt signs use natural props, soft collision and bounded creature tracks without creating story sentries', () => {
  const h = hunts[2],
    scene = new THREE.Scene(),
    layout = createLayout(h.world),
    relays = layout.nodes.map(([x, z]) => {
      const group = new THREE.Group(),
        old = new THREE.Group();
      group.add(old);
      group.position.set(x, 0, z);
      scene.add(group);
      return { group, active: true };
    });
  const obstacles = relays.map((r) => ({
    x: r.group.position.x,
    z: r.group.position.z,
    w: 1,
    d: 1,
    h: 4,
    relay: true,
  }));
  const signs = createHuntSigns(relays, h, obstacles);
  assert(
    relays.every(
      (r) =>
        obstacles[relays.indexOf(r)].disabled &&
        r.group.getObjectByName('hunt-sign-' + relays.indexOf(r))
    )
  );
  let spawns = 0;
  const tracks = createHunterTracking(scene, relays, 'hunt', {
    start: new THREE.Vector3(...[0, 0, 34]),
    player: () => new THREE.Vector3(),
    enemies: () => [],
    spawn() {
      spawns++;
    },
    safe: () => true,
    direction: (a, b) => b.clone().sub(a).normalize(),
    trail: h.trail,
    findings: h.findings,
    notice() {},
  });
  tracks.reset();
  tracks.update(0.1);
  assert.equal(spawns, 0);
  const meshes = scene.getObjectsByProperty('isInstancedMesh', true);
  assert.equal(meshes.length, 3);
  assert(meshes.every((m) => m.count <= 450));
  relays[0].active = false;
  tracks.update(0.1);
  assert.equal(meshes[0].visible, false);
  tracks.dispose();
  signs.dispose();
  assert(
    relays.every(
      (r) =>
        !obstacles[relays.indexOf(r)].disabled &&
        r.group.children.length === 1 &&
        r.group.children[0].visible
    )
  );
});
