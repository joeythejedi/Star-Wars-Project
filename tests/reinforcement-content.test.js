import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { reinforcementEnemies } from '../src/combat/reinforcement-enemies.js';
import { createEnemy } from '../src/combat/frontlines-enemies.js';
import { weaponSoundProfile } from '../src/audio/weapon-sound-profile.js';
import {
  reinforcementArenaProfiles,
  reinforcementArenaLayout,
} from '../src/modes/arena/reinforcement-theatres.js';
import { hazardFloorAt } from '../src/modes/arena/hazard-arena-content.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  hitKaijuTarget,
  stationReady,
  targetReady,
  setKaijuPaused,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { buildKaiju, animateKaiju } from '../src/modes/kaiju/kaiju-models.js';
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };
const advance = (s, t, input = {}) => {
  for (let i = 0; i < t / 0.05; i++) stepKaiju(s, input, 0.05);
};
test('five added enemy kits build finite distinct equipment and have separate ranged sound profiles', () => {
  assert.equal(Object.keys(reinforcementEnemies).length, 5);
  const sounds = new Set(),
    kits = new Set();
  for (const [id, c] of Object.entries(reinforcementEnemies)) {
    const e = createEnemy(id, new THREE.Scene());
    assert.equal(e.name, c.name);
    e.root.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(e.root);
    assert(b.min.toArray().concat(b.max.toArray()).every(Number.isFinite));
    assert(b.max.y - b.min.y > 1.5);
    kits.add(c.kit);
    if (c.shotShape) sounds.add(JSON.stringify(weaponSoundProfile(id, true)));
  }
  assert.equal(kits.size, 5);
  assert.equal(sounds.size, 4);
  const geo = createEnemy('geonosian', new THREE.Scene());
  assert.equal(geo.root.scale.x, 0.72);
});
test('both new platform arenas connect every objective through supported ground while preserving actual fatal gaps', () => {
  for (const id of Object.keys(reinforcementArenaProfiles)) {
    const l = reinforcementArenaLayout(id);
    const key = (x, z) => `${x},${z}`,
      seen = new Set(),
      todo = [[...l.spawn]];
    while (todo.length) {
      const [x, z] = todo.pop(),
        k = key(x, z);
      if (seen.has(k) || hazardFloorAt(l, x, z, 0.65) === null) continue;
      seen.add(k);
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!seen.has(key(x + dx, z + dz))) todo.push([x + dx, z + dz]);
    }
    for (const [x, z] of [...l.nodes, ...l.duelSpawns, ...l.encounters, l.exit])
      assert(seen.has(key(x, z)), id + ' unreachable ' + key(x, z));
    assert.equal(
      hazardFloorAt(l, 0, id.includes('canopy') ? -5 : -17),
      id.includes('canopy') ? null : 0
    );
    assert.equal(hazardFloorAt(l, 45, 0), null);
  }
});
test('AT-ST counters require their own recovery, remember each completion and pause the held relay', () => {
  const s = createKaiju({
    beast: 'atst',
    saber: 'nihilus',
    blaster: 'sabine',
    difficulty: 'training',
  });
  beginKaiju(s);
  advance(s, 3);
  s.player.invulnerable = 999;
  for (const t of s.targets) hitKaijuTarget(s, t.id, 1000, 'blaster');
  s.recovery = 4;
  for (let i = 0; i < 10 && s.phase === 0; i++) hitKaijuTarget(s, 'weak', 1000, 'blaster');
  advance(s, 4.1);
  assert.equal(s.phase, 1);
  s.attack = null;
  s.recovery = 4;
  s.nextAttack = 6;
  s.recoveryFrom = 'atst-cannon';
  assert(!targetReady(s, s.targets[0]));
  s.recoveryFrom = 'atst-stomp';
  assert(targetReady(s, s.targets[0]));
  for (const t of s.targets) hitKaijuTarget(s, t.id, 1000, 'saber');
  assert.equal(s.completed, 2);
  assert(!targetReady(s, s.targets[0]));
  for (let i = 0; i < 10 && s.phase === 1; i++) hitKaijuTarget(s, 'weak', 1000, 'saber');
  advance(s, 4.1);
  assert.equal(s.phase, 2);
  s.attack = null;
  s.recovery = 5;
  s.nextAttack = 7;
  s.recoveryFrom = 'atst-cannon';
  assert(!stationReady(s, s.targets[0]));
  s.recoveryFrom = 'atst-barrage';
  assert(stationReady(s, s.targets[0]));
  Object.assign(s.player, { x: s.targets[0].x, z: s.targets[0].z });
  advance(s, 0.6, { interact: true });
  setKaijuPaused(s, true);
  assert.equal(s.interaction, null);
  const saved = JSON.stringify(s);
  advance(s, 1, { interact: true });
  assert.equal(JSON.stringify(s), saved);
  setKaijuPaused(s, false);
  advance(s, 1.7, { interact: true });
  assert(s.targets[0].done);
  assert(!stationReady(s, s.targets[0]));
});
test('AT-ST models retain two mechanical leg chains, the cockpit and physical cannon geometry through every attack', () => {
  const s = createKaiju({ beast: 'atst', difficulty: 'training' }),
    rig = buildKaiju(s.beast, new THREE.Scene());
  assert.equal(rig.legs.length, 2);
  assert.equal(rig.arms.length, 2);
  assert(rig.root.getObjectByName('atst-cockpit'));
  beginKaiju(s);
  advance(s, 3);
  for (let i = 0; i < 240; i++) {
    stepKaiju(s, {}, 0.05);
    animateKaiju(rig, s, 0.05);
    for (const gun of rig.arms) {
      assert.equal(gun.rotation.x, 0, 'cannons retain mechanical alignment');
      assert.equal(gun.rotation.z, 0, 'cannons do not inherit organic arm casts');
    }
    rig.root.updateMatrixWorld(true);
    rig.root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
  }
  assert(s.beast.phases.every((p) => p.attacks.every((a) => a.startsWith('atst-'))));
});
