import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.js';
import { createGroundLightning } from '../src/combat/ground/ground-lightning.js';

test('ground lightning follows live actors and stops damage at a duel transition', () => {
  const actor = () => ({ root: new THREE.Group() });
  const state = { actor: actor(), hero: 'plagueis', yaw: 0, bladeDuel: false };
  const enemy = () => ({ root: new THREE.Group(), shield: 20 });
  const enemies = [enemy(), enemy()];
  for (const e of enemies) e.root.position.z = -4;
  let hits = 0;
  const strike = createGroundLightning({
    state,
    enemies,
    raycaster: {
      set() {},
      intersectObjects() {
        return [];
      },
    },
    staticMeshes: () => [],
    damageEnemy() {
      hits++;
      state.bladeDuel = true;
    },
    pulse() {},
    scene: new THREE.Scene(),
    effects: [],
  });
  strike(10, 12, true);
  assert.equal(hits, 1);
  assert.equal(enemies[0].shield, 0);
  assert.equal(enemies[1].shield, 20);
  state.bladeDuel = false;
  state.actor = actor();
  state.actor.root.position.x = 100;
  strike(10, 12, false);
  assert.equal(hits, 1, 'a replacement actor must supply the next strike origin');
});

test('ground lightning respects cover and keeps continuous contacts out of transient effects', () => {
  const actor = { root: new THREE.Group() };
  const enemy = { root: new THREE.Group() };
  enemy.root.position.z = -4;
  const effects = [];
  let blocked = true;
  let hits = 0;
  const strike = createGroundLightning({
    state: { actor, hero: 'plagueis', yaw: 0, bladeDuel: false },
    enemies: [enemy],
    raycaster: {
      set() {},
      intersectObjects() {
        return blocked ? [{ distance: 1 }] : [];
      },
    },
    staticMeshes: () => [],
    damageEnemy() {
      hits++;
    },
    pulse() {},
    scene: new THREE.Scene(),
    effects,
  });
  strike(10, 12, false);
  assert.equal(hits, 0);
  assert.deepEqual(actor.lightningTargets, []);
  blocked = false;
  strike(10, 12, false);
  assert.equal(hits, 1);
  assert.deepEqual(actor.lightningTargets, [enemy]);
  assert.equal(effects.length, 0, 'continuous stream renderer owns the beam');
});
