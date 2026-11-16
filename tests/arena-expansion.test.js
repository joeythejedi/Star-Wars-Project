import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arenaMaps,
  arenaProfiles,
  arenaContains,
  clampArenaPosition,
  arenaWorlds,
} from '../src/modes/arena/arena-content.js';
import { createSurvivalArenaLayout } from '../src/modes/arena/survival-arena-layouts.js';
import { variantAttack } from '../src/combat/frontlines-variants.js';
import { canReflectProjectile, withinSaberGuard } from '../src/characters/runtime/hero-guard.js';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';

test('thirty-five bounded arenas vary in size, retain legacy IDs and have supported safe arrivals', () => {
  assert.equal(arenaMaps.length, 43);
  assert.equal(arenaWorlds.length, 35);
  assert(arenaProfiles.geonosis.rx > arenaProfiles['arena-bespin-ring'].rx);
  assert.equal(arenaProfiles.geonosis.rx, arenaProfiles.geonosis.rz);
  for (const [id] of arenaMaps) {
    const l = createSurvivalArenaLayout(id);
    assert(arenaContains(id, ...l.spawn, 0.5), id);
    assert(l.encounters.length >= (l.decks.length ? 8 : 16), id);
    for (const point of l.encounters) assert(arenaContains(id, ...point, 1.5), id);
    for (let i = 0; i < 40; i++) {
      const point = { x: Math.sin(i) * 100, z: Math.cos(i) * 100 };
      clampArenaPosition(id, point, 8);
      assert(arenaContains(id, point.x, point.z, 8), id);
    }
  }
});
test('Geonosian sonic rings block without reflecting, while the scatter sentry keeps a blockable spread', () => {
  for (const variant of ['geonosian', 'scatter-droid']) {
    const shots = [];
    const enemy = { variant };
    const api = {
      fire(origin, target, friendly, damage) {
        const b = {
          direction: target.clone().sub(origin).normalize(),
          mesh: new THREE.Mesh(new THREE.CylinderGeometry(), new THREE.MeshBasicMaterial()),
          damage,
        };
        shots.push(b);
        return b;
      },
      pulse() {},
    };
    assert(variantAttack(enemy, new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, -20), api));
    assert.equal(shots.length, variant === 'geonosian' ? 1 : 3);
    for (const shot of shots) {
      assert.equal(shot.unblockable, false);
      assert.equal(canReflectProjectile(shot, 'guarded'), variant !== 'geonosian');
      assert.equal(canReflectProjectile(shot, 'parried', true), variant !== 'geonosian');
    }
    if (variant === 'geonosian') {
      assert.equal(shots[0].mesh.geometry.type, 'TorusGeometry');
      assert.equal(shots[0].mesh.material.color.getHexString(), '68ed78');
    }
  }
});
test('saber guard uses a wide horizontal cone regardless of muzzle elevation', () => {
  for (const yaw of [0, 1.8, Math.PI])
    for (const angle of [-79, -40, 0, 40, 79, 100, 180]) {
      const radians = yaw + (angle * Math.PI) / 180;
      for (const y of [-10, 1.5, 30])
        assert.equal(
          withinSaberGuard(
            yaw,
            { x: 0, z: 0 },
            { x: -Math.sin(radians) * 10, y, z: -Math.cos(radians) * 10 }
          ),
          Math.abs(angle) <= 80
        );
    }
});

test('first rival and first giant waves are solo introductions, including optional encounter rules', async () => {
  const { arenaWave } = await import('../src/modes/arena/survival-arena-rules.js');
  const { modifyArenaWave, soloArenaIntroduction } = await import(
    '../src/modes/arena/arena-modifiers.js'
  );
  const roster = {
    troops: ['droid', 'heavy'],
    heroes: ['maul', 'rex'],
    kaijus: ['rancor', 'zillo'],
  };
  for (const difficulty of ['easy', 'medium', 'hard', 'nightmare'])
    for (const rule of ['standard', 'rivals', 'beasts']) {
      const seen = new Set();
      for (let wave = 1; wave < 23; wave++) {
        const mixed = modifyArenaWave(
          arenaWave(wave, roster, () => 0, difficulty),
          rule,
          roster,
          () => 0
        );
        const plan = soloArenaIntroduction(mixed, difficulty, rule);
        for (const type of ['hero', 'kaiju'])
          if (mixed.members.some((m) => m.type === type) && !seen.has(type)) {
            seen.add(type);
            assert.equal(plan.members.length, 1, `${difficulty}/${rule}/${wave}`);
            assert.equal(plan.members[0].type, type);
          }
        if (plan === mixed && wave >= 15) assert(plan.members.some((m) => m.type === 'troop'));
      }
      assert.equal(seen.size, 2);
    }
});
