import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { updateSupplyDefense, supplyDefenseStatus } from '../src/story/supply-defense.js';
import { factoryConsolePosition, updateFactoryShutdown } from '../src/story/factory-shutdown.js';
import { buildFactoryLine } from '../src/world/interactions/factory-line-world.js';
import { buildSupplyDefense } from '../src/world/interactions/supply-defense-world.js';
import { buildShieldAssault } from '../src/world/interactions/shield-assault-world.js';
import { buildPilotRescueSite } from '../src/world/interactions/pilot-rescue-world.js';
const sites = [
  { x: 0, z: 0 },
  { x: 20, z: 0 },
  { x: 0, z: -30 },
];
const fresh = () => ({
  wave: 0,
  clock: 2,
  progress: 0,
  carrying: -1,
  captured: [false, false, false],
  started: false,
  complete: false,
  supplyHp: [300, 300, 300],
});
test('last repair fraction costs only its own energy, and an unpaid repair reports the real blockage', () => {
  const state = fresh(),
    target = { hp: 299.9, maxHp: 300 };
  let paid = 0;
  const api = {
    escort: target,
    enemies: () => [{ dead: false }],
    spendEnergy: (n) => {
      paid += n;
      return true;
    },
    spawn() {},
  };
  updateSupplyDefense(state, 0.05, sites[0], true, sites, api);
  assert.equal(target.hp, 300);
  assert(Math.abs(paid - (0.1 / 18) * 10) < 0.00001);
  target.hp = 250;
  api.spendEnergy = () => false;
  const prompt = updateSupplyDefense(state, 0.05, sites[0], true, sites, api);
  assert.match(prompt, /energy is too low/);
  assert.equal(target.hp, 250);
  assert(!/\d+%/.test(prompt), 'no imaginary progress timer for an unpaid repair');
});
test('depot status describes preparation and all stored conditions without changing the mission', () => {
  const state = fresh();
  state.supplyHp = [150, 300, 210];
  const before = structuredClone(state);
  assert.match(supplyDefenseStatus(state, 300), /attack in 2s/);
  assert.match(supplyDefenseStatus(state, 300), /Ammo 50% · Medical 100% · Power 70%/);
  assert.deepEqual(state, before);
  state.started = true;
  state.captured[0] = true;
  assert.match(supplyDefenseStatus(state, 300), /Ammo secured/);
  assert(!supplyDefenseStatus(state, 300).includes('attack in'));
});
test('the physical console is usable from its outer edge, while the rear machinery cannot be remotely sliced', () => {
  const state = fresh(),
    api = { spawn() {}, checkpoint() {} };
  updateFactoryShutdown(state, 0.5, { x: 5, z: 0 }, true, sites, [], api);
  assert.equal(state.progress, 0.5);
  updateFactoryShutdown(state, 0.5, { x: 0, z: -6 }, true, sites, [], api);
  assert.equal(state.progress, 0);
  assert.deepEqual(factoryConsolePosition(sites[0]), { x: 2.8, y: 0, z: -0.1 });
});
test('completed production lines and depots have persistent non-colour symbols, without allocating new marks per update', () => {
  const root = new THREE.Group(),
    factoryRoot = new THREE.Group();
  root.add(factoryRoot);
  const factory = buildFactoryLine(factoryRoot, 0),
    mark = factoryRoot.getObjectByName('objective-complete-mark');
  factory.update(0.1, false);
  assert(!mark.visible);
  factory.update(0.1, true);
  assert(mark.visible);
  const depots = buildSupplyDefense(
      root,
      [
        [10, 0],
        [20, 0],
        [30, 0],
      ],
      []
    ),
    state = fresh();
  depots.update(state);
  const depotMark = root
    .getObjectByName('supply-depot-0')
    .getObjectByName('objective-complete-mark');
  assert(!depotMark.visible);
  state.captured[0] = true;
  state.wave = 1;
  depots.update(state);
  assert(depotMark.visible);
  const count = root.children.length;
  for (let i = 0; i < 100; i++) depots.update(state);
  assert.equal(root.children.length, count);
});
test('generator shutdown stays continuous, freezes with simulation time and restores a completed core without replay', () => {
  const root = new THREE.Group(),
    world = buildShieldAssault(
      root,
      [
        [0, 0],
        [20, 0],
        [0, -30],
      ],
      []
    ),
    state = fresh();
  world.update(state, 0.1, 1);
  const core = root.getObjectByName('shield-generator-core'),
    rotation = core.rotation.y;
  state.complete = true;
  state.captured = [true, true, true];
  world.update(state, 0.05, 1.05);
  assert(core.scale.y > 0.12 && core.scale.y < 1);
  assert(core.rotation.y > rotation);
  assert(core.rotation.y - rotation < 0.04);
  const scale = core.scale.y;
  world.update(state, 0, 1.05);
  assert.equal(core.scale.y, scale);
  for (let i = 0; i < 100; i++) world.update(state, 0.05, 1.1 + i * 0.05);
  assert(Math.abs(core.scale.y - 0.12) < 0.001);
  const restoredRoot = new THREE.Group(),
    restored = buildShieldAssault(
      restoredRoot,
      [
        [0, 0],
        [20, 0],
        [0, -30],
      ],
      []
    );
  restored.update(state, 0, 0);
  assert.equal(restoredRoot.getObjectByName('shield-generator-core').scale.y, 0.12);
});
test('recorder locator pulses only as simulation time advances and hides when collected', () => {
  const root = new THREE.Group(),
    world = buildPilotRescueSite(
      root,
      {
        nodes: [
          [0, 0],
          [20, 0],
          [0, -30],
        ],
      },
      []
    ),
    state = fresh();
  const lamp = root.getObjectByName('recorder-locator-light').material;
  world.update(state, 0);
  const initial = lamp.emissiveIntensity;
  world.update(state, 0.1);
  assert.notEqual(lamp.emissiveIntensity, initial);
  const frozen = lamp.emissiveIntensity;
  world.update(state, 0.1);
  assert.equal(lamp.emissiveIntensity, frozen);
  state.captured[0] = true;
  world.update(state, 0.2);
  assert(!world.recorder.visible);
});
