import test from 'node:test';
import assert from 'node:assert/strict';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import {
  createKaiju,
  beginKaiju,
  stepKaiju,
  hitKaijuTarget,
  setKaijuPaused,
  targetReady,
} from '../src/modes/kaiju/kaiju-simulation.js';
import { buildKaiju, animateKaiju } from '../src/modes/kaiju/kaiju-models.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { buildQueenGuard, animateQueenGuard, buildQueenArena } from '../src/modes/kaiju/kaiju-queen-world.js';
const advance = (s, n, input = {}) => {
  for (let i = 0; i < Math.ceil(n / 0.05); i++) stepKaiju(s, input, 0.05);
};
const live = () => {
  const s = createKaiju({ beast: 'geonosian-queen', difficulty: 'training' });
  beginKaiju(s);
  advance(s, 3);
  s.player.invulnerable = 999;
  s.nextAttack = 999;
  return s;
};
const use = (s, t, from) => {
  Object.assign(s.player, { x: t.x, z: t.z });
  s.attack = null;
  s.hazards = [];
  s.nextAttack = 999;
  s.player.invulnerable = 999;
  s.recovery = 5;
  s.recoveryFrom = from;
  advance(s, 1.8, { interact: true });
};
const finishPhase = (s) => {
  while (s.status === 'playing' && s.completed === s.beast.phases[s.phase].count) {
    s.holdingF = false;
    s.recovery = 20;
    hitKaijuTarget(s, 'weak', 120);
  }
  advance(s, 4.2);
};
test('Queen appends safely and gongs accept any order but reject wrong openings, repeats and partial holds', () => {
  const s = live();
  assert.equal(kaijus.at(-1).id, 'geonosian-queen');
  assert.equal(s.beast.world, 'Geonosis · Royal catacomb nursery');
  use(s, s.targets[2], 'royal-screech');
  assert.equal(s.completed, 1);
  use(s, s.targets[2], 'royal-screech');
  assert.equal(s.completed, 1);
  use(s, s.targets[0], 'royal-slam');
  assert.equal(s.completed, 1);
  const t = s.targets[0];
  Object.assign(s.player, { x: t.x, z: t.z });
  s.recoveryFrom = 'royal-screech';
  s.recovery = 5;
  advance(s, 0.8, { interact: true });
  assert(s.interaction);
  advance(s, 0.1);
  assert.equal(s.interaction, null);
  assert.equal(t.done, false);
  for (const t of s.targets) use(s, t, 'royal-screech');
  assert.equal(s.completed, 3);
  finishPhase(s);
  assert.equal(s.phase, 1);
  const cord = s.targets[0];
  s.recovery = 5;
  s.recoveryFrom = 'egg-volley';
  assert.equal(hitKaijuTarget(s, cord.id, 120), false);
  s.recoveryFrom = 'royal-slam';
  for (const t of s.targets) assert(hitKaijuTarget(s, t.id, 120, 'saber'));
  finishPhase(s);
  assert.equal(s.phase, 2);
  use(s, s.targets[0], 'royal-screech');
  assert.equal(s.completed, 0);
  s.broodClock = 0;
  s.recovery = 0;
  advance(s, 0.05);
  assert.equal(s.minions.length, 2);
  advance(s, 3);
  const guards = [...s.minions];
  use(s, s.targets[0], 'egg-volley');
  assert.equal(s.completed, 0, 'live brood guards prevent fumigation');
  for (const g of guards) {
    assert(targetReady(s, g));
    assert(hitKaijuTarget(s, g.id, 120));
  }
  assert.equal(s.minions.length, 0);
  for (const t of s.targets) {
    use(s, t, 'egg-volley');
    assert(
      t.done,
      JSON.stringify({
        target: t,
        player: s.player,
        status: s.status,
        recovery: s.recovery,
        from: s.recoveryFrom,
        brood: s.minions,
        transition: s.transition,
        interact: s.interaction,
      })
    );
  }
  assert.equal(s.completed, 2);
  finishPhase(s);
  assert.equal(s.status, 'won');
});
test('Queen wind-ups and brood freeze with pause, have finite original rigs and a reachable lowered head', () => {
  const s = live(),
    rig = buildKaiju(s.beast, new THREE.Scene());
  s.nextAttack = 0;
  s.recovery = 0;
  advance(s, 0.1);
  assert(s.hazards.every((h) => h.attackName === 'royal-screech' && h.warning > 0));
  setKaijuPaused(s, true);
  const frozen = structuredClone(s);
  advance(s, 5, { interact: true, x: 1 });
  assert.deepEqual(s, frozen);
  for (const phase of [0, 1, 2]) {
    s.phase = phase;
    animateKaiju(rig, s, 0.05);
    rig.root.updateMatrixWorld(true);
    const head = rig.heads[0].getWorldPosition(new THREE.Vector3());
    assert(phase === 1 ? head.y < 4 : head.y > 10);
  }
  const scene = new THREE.Scene();
  assert(buildQueenArena(s.beast, scene));
  const guard = buildQueenGuard(scene);
  animateQueenGuard(guard, s, { x: 2, z: 4, warning: 0, windup: 0.4 });
  assert(guard.root.children.length);
  scene.traverse((o) =>
    assert(
      [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(
        Number.isFinite
      )
    )
  );
});
