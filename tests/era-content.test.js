import { mainStoryChapters } from '../src/story/story-content.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { eraCharacters } from '../src/characters/definitions/old-republic-content.js';
import {
  eraEnemyVariants,
  eraEnemyAttack,
  eraShieldBlocks,
  stepEraEnemy,
  interruptEraEnemy,
} from '../src/combat/enemies/era-enemies.js';
import { createEraAbilities } from '../src/characters/abilities/old-republic-abilities.js';
import { createEraAbilityVisuals } from '../src/characters/effects/era-ability-visuals.js';
import { createStoryField, validTempleAssault } from '../src/story/story-field.js';
import { createStoryFieldWorld } from '../src/world/interactions/story-field-world.js';
import { cloneWarsLayouts } from '../src/characters/definitions/clone-wars-roster.js';
import { arenaTroopThreat } from '../src/modes/arena/survival-arena-rules.js';
globalThis.location = { search: '' };
const { fleetStories } = await import('../src/story/fleet-state.js');
test('all old fleet chapters retain their exact indices before the appended era archives', () => {
  const old = JSON.parse(
    readFileSync(new URL('./fixtures/fleet-before-era.json', import.meta.url))
  );
  for (const side of ['light', 'dark'])
    assert.deepEqual(
      fleetStories[side].slice(0, old[side].length).map((e) => e.chapter),
      old[side]
    );
  assert.equal(
    mainStoryChapters.find((c) => c.id === 'story-bastila-1').deployment.field.kind,
    'capture'
  );
  assert.equal(eraCharacters.length, 14);
  assert.equal(Object.keys(eraEnemyVariants).length, 45);
  for (const c of eraCharacters)
    assert(c.eraArchive && c.era && c.ending && c.foes.every((id) => eraEnemyVariants[id]));
});
test('temple assault advances twelve bounded groups through three halls, restores a clear hall and completes only at the sanctum', () => {
  const layout = cloneWarsLayouts[eraCharacters[0].world],
    enemies = [];
  let groups = 0,
    objectives = 0,
    won = false;
  const d = createStoryField({ kind: 'assault', waves: 12 }, layout, {
    enemies: () => enemies,
    objective: () => objectives++,
    spawn(n, center) {
      assert(n >= 5 && n <= 8);
      groups++;
      enemies.push({ dead: false, root: { position: { ...center } } });
    },
    finish() {
      won = true;
    },
  });
  d.reset();
  const p = { x: 0, z: 16 };
  d.update(3, { x: 40, z: 34 }, false);
  assert.equal(groups, 0);
  for (let wave = 0; wave < 12; wave++) {
    p.z = [16, -8, -39][Math.floor(wave / 4)];
    d.update(3, p, false);
    assert.equal(groups, wave + 1);
    const s = d.snapshot();
    assert(validTempleAssault(s));
    enemies.forEach((e) => (e.dead = true));
    d.update(0, p, false);
    if (wave === 3) {
      assert(d.snapshot().captured[0]);
      d.reset(d.snapshot());
      assert.equal(d.snapshot().wave, 4);
    }
  }
  assert(d.complete);
  assert.equal(objectives, 3);
  assert(!won);
  d.update(0, { x: 0, z: -48 }, false);
  assert(won);
  const bad = d.snapshot();
  bad.captured[0] = false;
  assert(!validTempleAssault(bad));
});
test('opening temple seals moves real meshes on simulation time and invalidates matching colliders once', () => {
  const scene = new THREE.Scene(),
    obstacles = [];
  let changes = 0;
  const world = createStoryFieldWorld(
    scene,
    { kind: 'assault' },
    cloneWarsLayouts[eraCharacters[0].world],
    obstacles,
    () => changes++
  );
  const s = { captured: [false, false, false], carrying: -1 };
  world.present(s, { x: 0, y: 0, z: 34 }, 0);
  assert.equal(obstacles.length, 6);
  const door = scene.getObjectByName('temple-seal-0');
  assert.equal(door.position.y, 6.5);
  s.captured[0] = true;
  world.present(s, { x: 0, y: 0, z: 34 }, 0.05);
  assert(obstacles[0].disabled);
  assert.equal(changes, 1);
  const y = door.position.y;
  world.present(s, { x: 0, y: 0, z: 34 }, 0.05);
  assert.equal(door.position.y, y);
  world.dispose();
  assert.equal(obstacles.length, 0);
});
function abilityFixture() {
  const actor = { root: { position: new THREE.Vector3() } },
    enemies = [-1, 0, 1].map((x) => ({
      hp: 300,
      shield: 60,
      duelGuard: true,
      root: { position: new THREE.Vector3(x, 0, -6) },
    }));
  let blocked = false,
    energy = 0;
  const shots = [];
  const a = createEraAbilities({
    actor: () => actor,
    enemies: () => enemies,
    yaw: () => 0,
    clear: () => !blocked,
    damage: (e, n) => (e.hp -= n),
    pulse() {},
    notice() {},
    energy: (n) => (energy += n),
    aimedShot: (targets) => shots.push(targets),
    gunfire() {},
  });
  return {
    a,
    enemies,
    shots,
    get energy() {
      return energy;
    },
    block() {
      blocked = true;
    },
  };
}
test('era powers break real guard, select three different visible targets, and freeze their own timers during F', () => {
  const f = abilityFixture();
  f.a.activate('revan');
  assert(f.enemies.every((e) => !e.duelGuard && !e.shield && e.hp === 230));
  f.a.activate('hk47');
  f.a.update(0.01, true);
  assert.equal(f.shots.length, 0);
  for (let i = 0; i < 3; i++) f.a.update(0.33, false);
  assert.equal(f.shots.length, 3);
  assert.equal(new Set(f.enemies.map((e) => e.hp)).size, 1);
  f.a.activate('bastila');
  f.a.update(2, true);
  assert.equal(f.energy, 0);
  f.a.update(1, false);
  assert.equal(f.energy, 9);
  f.a.reset();
  assert.equal(f.a.incomingScale(), 1);
  const blocked = abilityFixture();
  blocked.block();
  blocked.a.activate('revan');
  assert(blocked.enemies.every((e) => e.hp === 300));
});
test('new enemy warning, cover, delayed rifle burst, stun interruption and quiet shield recovery use actual simulation state', () => {
  const scene = new THREE.Scene(),
    origin = new THREE.Vector3(0, 1.7, 0),
    aim = new THREE.Vector3(0, 1.3, -10),
    shots = [];
  let clear = true;
  const api = {
    scene,
    effects: [],
    player: aim,
    lineOfSight: () => clear,
    pulse() {},
    harm() {},
    fire(from, to) {
      shots.push({ from, to });
      return {
        mesh: new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
        speed: 1,
      };
    },
  };
  const e = { variant: 'republic-rifleman', root: new THREE.Group(), cooldown: 0 };
  eraEnemyAttack(e, origin, aim, api);
  stepEraEnemy(e, 0.44, api);
  assert.equal(shots.length, 0);
  stepEraEnemy(e, 0.02, api);
  assert.equal(shots.length, 1);
  stepEraEnemy(e, 0.1, api);
  assert.equal(shots.length, 1);
  stepEraEnemy(e, 0.1, api);
  assert.equal(shots.length, 2);
  eraEnemyAttack(e, origin, aim, api);
  clear = false;
  stepEraEnemy(e, 2, api);
  assert.equal(shots.length, 2);
  eraEnemyAttack(e, origin, aim, api);
  interruptEraEnemy(e);
  stepEraEnemy(e, 2, api);
  assert.equal(shots.length, 2);
  assert(!e.eraFollowup);
  const v = { variant: 'republic-vanguard', root: new THREE.Group(), shield: 0, shieldDelay: 2 };
  stepEraEnemy(v, 1, api);
  assert.equal(v.shield, 0);
  v.shieldDelay = 0;
  stepEraEnemy(v, 1, api);
  assert.equal(v.shield, 8);
  assert(eraShieldBlocks(v, new THREE.Vector3(0, 0, -5)));
  assert(!eraShieldBlocks(v, new THREE.Vector3(0, 0, 5)));
  assert(!eraShieldBlocks(v, new THREE.Vector3(5, 0, 0)));
  assert.equal(arenaTroopThreat('republic-rifleman'), 1);
  assert.equal(arenaTroopThreat('jedi-guardian'), 4);
});
test('all six cosmetic era signatures remain finite, freeze on unchanged time and dispose their geometry', () => {
  const scene = new THREE.Scene(),
    fx = createEraAbilityVisuals(scene);
  fx.root.traverse((o) => {
    if (o.isMesh) assert(o.userData.noCombatCollision && o.userData.noMovementCollision);
  });
  for (const c of eraCharacters) {
    const v = { hero: c.id, elapsed: 0.3, duration: 4, origin: { x: 0, y: 0, z: 0 }, yaw: 0 };
    fx.update(v);
    assert(fx.root.visible);
    const before = fx.root.children.map((o) => o.position.toArray());
    fx.update(v);
    assert.deepEqual(
      fx.root.children.map((o) => o.position.toArray()),
      before
    );
    fx.root.traverse((o) => assert(o.position.toArray().every(Number.isFinite)));
  }
  fx.update(null);
  assert(!fx.root.visible);
  fx.dispose();
  assert(!fx.root.parent);
});

test('HK Kaiju protocol picks three fresh targets and refuses to shoot through solid scenery', async () => {
  const { castKaijuHero, updateKaijuHero } = await import('../src/modes/kaiju/kaiju-hero-abilities.js');
  const fixture = (blocked = false) => {
    const s = {
      player: { x: 0, y: 0, z: 0, yaw: 0 },
      serial: 0,
      phase: 0,
      status: 'playing',
      completed: 0,
      beast: { phases: [{ count: 0 }] },
      effects: [],
      minions: [-1, 0, 1].map((x, i) => ({
        id: 'target-' + i,
        x,
        y: 1,
        z: 8,
        hp: 300,
        warning: 0,
      })),
      scenery: blocked ? [{ minX: -3, maxX: 3, minY: 0, maxY: 4, minZ: 3, maxZ: 5 }] : [],
    };
    const health = { hp: 100, energy: 100 },
      hits = [];
    const api = {
      weak: () => ({ id: 'weak', x: 0, y: 1, z: 15 }),
      exposed: () => false,
      notice() {},
      hit(state, id, n) {
        hits.push(id);
        state.minions.find((m) => m.id === id).hp -= n;
      },
    };
    return { s, health, hits, api };
  };
  const f = fixture();
  assert(castKaijuHero(f.s, 'hk47', f.health, f.api));
  updateKaijuHero(f.s, f.health, 0.33, {}, f.api);
  updateKaijuHero(f.s, f.health, 0.33, {}, f.api);
  assert.equal(new Set(f.hits).size, 3);
  assert(f.s.minions.every((m) => m.hp === 205));
  const hidden = fixture(true);
  castKaijuHero(hidden.s, 'hk47', hidden.health, hidden.api);
  updateKaijuHero(hidden.s, hidden.health, 0.33, {}, hidden.api);
  assert.equal(hidden.hits.length, 0);
});
