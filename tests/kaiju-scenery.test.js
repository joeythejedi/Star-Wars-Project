import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE, box, material } from '../src/world/geometry/frontlines-primitives.js';
import { collectKaijuScenery } from '../src/modes/kaiju/kaiju-scenery.js';
import { resolveKaijuScenery, kaijuSceneryBlocksSegment } from '../src/modes/kaiju/kaiju-obstacles.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { buildInteractionProp, stationMechanics } from '../src/modes/kaiju/kaiju-interaction-props.js';
import { createKaiju, beginKaiju, stepKaiju, fireKaiju } from '../src/modes/kaiju/kaiju-simulation.js';
test('scenery movement slides, rejects tunnelling, permits clearance above objects and unembeds safely', () => {
  const wall = { minX: 0, maxX: 1, minZ: -3, maxZ: 3, minY: 0, maxY: 3 };
  const moved = resolveKaijuScenery({ x: -1, z: 0 }, { x: 5, y: 0, z: 2 }, [wall]);
  assert(moved.x < -0.4);
  assert(moved.z > 1.5);
  assert.equal(resolveKaijuScenery({ x: -1, z: 0 }, { x: 3, y: 4, z: 0 }, [wall]).x, 3);
  const safe = resolveKaijuScenery({ x: 0.5, z: 0 }, { x: 0.5, y: 0, z: 0 }, [wall]);
  assert(safe.x < 0 || safe.x > 1 || Math.abs(safe.z) > 3);
});
test('collision comes from visible solid parts, excluding floors, holes, markers and unreachable background', () => {
  const group = new THREE.Group(),
    surface = material('#777777');
  box(group, surface, [2, 3, 2], [0, 1.5, 0]);
  box(group, surface, [40, 0.2, 40], [0, -0.2, 0]);
  box(group, surface, [2, 3, 2], [40, 1.5, 0]);
  const hidden = box(group, surface, [2, 3, 2], [5, 1.5, 0]);
  hidden.visible = false;
  const boxes = collectKaijuScenery([group], 20);
  assert.equal(boxes.length, 1);
  assert.deepEqual(boxes[0], { minX: -1, maxX: 1, minZ: -1, maxZ: 1, minY: 0, maxY: 3 });
});
test('every authored F apparatus retains a reachable service face with its real structural collisions', () => {
  let reviewed = 0;
  for (const beast of kaijus)
    for (let phase = 0; phase < beast.phases.length; phase++) {
      const root = new THREE.Group(),
        target = { x: 0, y: 0, z: 0, id: 'service', done: false };
      const s = { beast, phase };
      if (!buildInteractionProp(s, target, root)) continue;
      reviewed++;
      const obstacles = collectKaijuScenery([root], beast.radius);
      let p = { x: 0, y: 0, z: 4 };
      for (let i = 0; i < 40; i++)
        p = { ...p, ...resolveKaijuScenery(p, { ...p, z: p.z - 0.1 }, obstacles) };
      assert(Math.hypot(p.x, p.z) < 3.5, beast.id + ' ' + phase + ' service face blocked');
    }
  assert.equal(
    reviewed,
    kaijus.flatMap((b) => b.phases).filter((p) => stationMechanics.has(p.mechanic)).length
  );
  assert(reviewed > 0);
});
test('scenery respects the F lock and blaster cover contact cannot damage a phase', () => {
  const s = createKaiju({ beast: 'gorog', difficulty: 'training' });
  beginKaiju(s);
  s.transition = 0;
  s.nextAttack = 999;
  s.scenery = [{ minX: -1, maxX: 1, minZ: 19, maxZ: 21, minY: 0, maxY: 5 }];
  Object.assign(s.player, { x: 0, z: 22 });
  stepKaiju(s, { interact: true, x: 1 }, 0.05);
  assert.equal(s.player.x, 0);
  assert.equal(s.player.z, 22);
  const hp = s.phaseHp;
  s.holdingF = false;
  assert(fireKaiju(s, 'cover', 0, { x: 0, y: 1, z: 20 }));
  assert.equal(s.phaseHp, hp);
  assert.match(s.message, /SCENERY HIT/);
});

test('cover rejects only segments that cross solid volume, including companion shots and small-enemy swipes', () => {
  const b = { minX: 0, maxX: 1, minZ: -2, maxZ: 2, minY: 0, maxY: 3 };
  assert(kaijuSceneryBlocksSegment({ x: -2, y: 1, z: 0 }, { x: 3, y: 1, z: 0 }, [b]));
  assert.equal(kaijuSceneryBlocksSegment({ x: -2, y: 4, z: 0 }, { x: 3, y: 4, z: 0 }, [b]), false);
  assert.equal(kaijuSceneryBlocksSegment({ x: -2, y: 1, z: 4 }, { x: 3, y: 1, z: 4 }, [b]), false);
});

import { weakPoint as currentWeak } from '../src/modes/kaiju/kaiju-simulation.js';
import { stepBrood } from '../src/modes/kaiju/kaiju-minions.js';

test('reserve fire waits for a clear opening and minions steer around apparatus instead of phasing through it', () => {
  const s = createKaiju({ beast: 'gorog', difficulty: 'training' });
  beginKaiju(s);
  s.phase = 1;
  s.targets = s.targets.slice(0, 2);
  s.transition = 0;
  s.nextAttack = 999;
  s.recovery = 10;
  s.completed = 2;
  s.supportTimer = 0;
  Object.assign(s.support, { x: 10, z: 10 });
  const weak = currentWeak(s),
    x = (10 + weak.x) / 2,
    z = (10 + weak.z) / 2;
  s.scenery = [{ minX: x - 2, maxX: x + 2, minZ: z - 2, maxZ: z + 2, minY: 0, maxY: 30 }];
  const hp = s.phaseHp;
  stepKaiju(s, {}, 0);
  assert.equal(s.phaseHp, hp);
  s.scenery = [];
  stepKaiju(s, {}, 0);
  assert(s.phaseHp < hp);
  const brood = {
    status: 'playing',
    transition: 0,
    beast: { id: 'acklay', radius: 30 },
    phase: 0,
    broodClock: 999,
    player: { x: 3, y: 0, z: 0 },
    minions: [{ id: 'brood-test', x: -2, z: 0, hp: 50, warning: 0, windup: 0, cooldown: 999 }],
    scenery: [{ minX: 0, maxX: 1, minZ: -3, maxZ: 3, minY: 0, maxY: 5 }],
  };
  for (let i = 0; i < 240; i++) {
    stepBrood(
      brood,
      0.05,
      () => {},
      () => {}
    );
    const m = brood.minions[0];
    assert(!(m.x > 0 && m.x < 1 && Math.abs(m.z) < 3), 'minion entered solid wall');
  }
  assert(Math.hypot(brood.minions[0].x - 3, brood.minions[0].z) < 2.5);
});
