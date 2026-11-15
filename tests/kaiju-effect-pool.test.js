import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE, material, mesh } from '../src/world/geometry/frontlines-primitives.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { drawKaijuAttack } from '../src/modes/kaiju/kaiju-attack-effects.js';
import { createKaijuEffectPool } from '../src/modes/kaiju/kaiju-effect-pool.js';
const state = {
  beast: kaijus.find((b) => b.id === 'geonosian-queen'),
  boss: { x: 0, z: -7 },
  time: 1,
};
const hazard = {
  id: 1,
  shape: 'cone',
  attackName: 'royal-screech',
  x: 0,
  z: 0,
  angle: 0.3,
  spread: 0.65,
  radius: 12,
  warning: 1,
  duration: 0.8,
  age: 0.4,
};
const snapshot = (group) =>
  group.children
    .filter((m) => m.visible)
    .map((m) => ({
      type: m.geometry.type,
      vertices: [...m.geometry.attributes.position.array],
      position: m.position.toArray(),
      quaternion: m.quaternion.toArray(),
      scale: m.scale.toArray(),
      color: m.material.color.getHex(),
      opacity: m.material.opacity,
    }));
function clear(group) {
  for (const m of [...group.children]) {
    m.geometry.dispose();
    m.material.dispose();
    group.remove(m);
  }
}
test('pooled threats preserve exact mutable wave/arc geometry across repeated and changing frames', () => {
  const parent = new THREE.Group(),
    pool = createKaijuEffectPool(parent),
    legacy = new THREE.Group();
  for (const age of [0.4, 0.4, 0.8, 1.2, 1.6, 0.4, 0.4]) {
    const h = { ...hazard, age };
    drawKaijuAttack(state, h, legacy);
    pool.begin();
    drawKaijuAttack(state, h, parent, pool.tools);
    pool.end();
    assert.equal(parent.children.length, pool.stats().meshes);
    assert.deepEqual(snapshot(parent), snapshot(legacy));
    clear(legacy);
  }
  pool.begin();
  pool.end();
  assert(parent.children.every((m) => !m.visible));
  pool.dispose();
  assert.equal(parent.children.length, 0);
  assert.equal(pool.stats().cachedGeometries, 0);
});
test('steady attacks reuse geometry/mesh/material resources and dynamic cache stays bounded', () => {
  const parent = new THREE.Group(),
    pool = createKaijuEffectPool(parent, { geometryLimit: 64 });
  const h = {
    ...hazard,
    shape: 'circle',
    attackName: 'egg-volley',
    falling: true,
    egg: true,
    age: 0.5,
  };
  const render = () => {
    pool.begin();
    for (let i = 0; i < 8; i++)
      drawKaijuAttack(state, { ...h, id: i, x: i * 2 }, parent, pool.tools);
    pool.end();
  };
  render();
  const warm = pool.stats(),
    firstMaterial = parent.children[0].material;
  for (let i = 0; i < 240; i++) render();
  assert.equal(pool.stats().createdGeometries, warm.createdGeometries);
  assert.equal(pool.stats().createdMeshes, warm.createdMeshes);
  assert.equal(parent.children[0].material, firstMaterial);
  for (let i = 0; i < 100; i++) {
    pool.begin();
    drawKaijuAttack(state, { ...hazard, radius: 10 + i * 0.01 }, parent, pool.tools);
    pool.end();
    assert(pool.stats().cachedGeometries <= 64);
  }
  pool.dispose();
});
test('allocation profile compares real unpooled drawing with a warmed effect pool', () => {
  const parent = new THREE.Group(),
    pool = createKaijuEffectPool(parent);
  let baseline = 0;
  const tools = {
    THREE,
    material,
    mesh: (...args) => {
      baseline++;
      return mesh(...args);
    },
  };
  const h = {
    ...hazard,
    shape: 'circle',
    attackName: 'egg-volley',
    falling: true,
    egg: true,
    age: 0.5,
  };
  const before = performance.now();
  for (let i = 0; i < 120; i++) {
    drawKaijuAttack(state, h, parent, tools);
    clear(parent);
  }
  const legacyTime = performance.now() - before;
  const after = performance.now();
  for (let i = 0; i < 120; i++) {
    pool.begin();
    drawKaijuAttack(state, h, parent, pool.tools);
    pool.end();
  }
  const pooledTime = performance.now() - after,
    stats = pool.stats();
  assert(stats.createdGeometries < baseline / 10);
  console.log(
    `Effect allocation profile: ${baseline} unpooled geometries versus ${stats.createdGeometries} pooled; CPU ${legacyTime.toFixed(1)}ms versus ${pooledTime.toFixed(1)}ms (120 draws)`
  );
  pool.dispose();
});

test('pooled moving shockwave crests retain their exact unpooled collision-aligned shape', () => {
  const parent = new THREE.Group(),
    legacy = new THREE.Group(),
    pool = createKaijuEffectPool(parent);
  for (const age of [0.4, 1, 1.2, 1.5, 2, 1.5, 1.2]) {
    const h = {
      ...hazard,
      shape: 'circle',
      attackName: 'shockwave',
      travellingWave: true,
      inner: 2,
      radius: 30,
      duration: 2,
      age,
    };
    drawKaijuAttack(state, h, legacy);
    pool.begin();
    drawKaijuAttack(state, h, parent, pool.tools);
    pool.end();
    assert.equal(parent.children.length, pool.stats().meshes);
    assert.deepEqual(snapshot(parent), snapshot(legacy));
    clear(legacy);
  }
  pool.dispose();
});
