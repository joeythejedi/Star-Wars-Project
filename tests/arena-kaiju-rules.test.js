import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { buildKaiju } from '../src/modes/kaiju/kaiju-models.js';
import { actorIntersection } from '../src/combat/battle-accuracy.js';
import { arenaKaijuHealth } from '../src/modes/arena/arena-kaiju-rules.js';
import {
  createKaiju,
  beginKaiju,
  setArenaKaijuPhase,
  hitKaijuTarget,
} from '../src/modes/kaiju/kaiju-simulation.js';

test('Arena shots hit actual upper bodies and limbs rather than a human-sized capsule', () => {
  for (const id of ['rancor', 'zillo', 'gorog']) {
    const beast = kaijus.find((b) => b.id === id),
      rig = buildKaiju(beast, new THREE.Scene());
    rig.root.updateMatrixWorld(true);
    const parts = [];
    rig.body.traverse((o) => {
      if (o.isMesh) parts.push(o);
    });
    const high = parts
      .filter((o) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).y > 3)
      .slice(0, 5);
    assert(high.length > 0, id);
    for (const part of high) {
      const point = new THREE.Box3().setFromObject(part).getCenter(new THREE.Vector3());
      const from = point.clone().add(new THREE.Vector3(40, 0, 0));
      const ray = new THREE.Ray(from, new THREE.Vector3(-1, 0, 0));
      assert(
        actorIntersection(ray, { root: rig.root, arenaGiant: {} }),
        `${id}: hit at height ${point.y}`
      );
      assert.equal(
        actorIntersection(ray, { root: rig.root, arenaGiant: {} }, 0.1),
        null,
        'respects projectile travel distance'
      );
    }
    rig.root.traverse((o) => o.geometry?.dispose());
  }
});
test('Arena species have distinct health, while Clash armour gates and instant Arena attack-phase changes remain independent', () => {
  const by = (id) => arenaKaijuHealth(kaijus.find((b) => b.id === id));
  assert(by('rancor') < by('zillo'));
  assert(by('wampa') < by('gorog'));
  for (const beast of kaijus) assert(Number.isFinite(arenaKaijuHealth(beast)));
  const s = createKaiju({ beast: 'rancor' });
  beginKaiju(s);
  s.arena = true;
  s.player.x = 13;
  s.boss.x = 17;
  for (const phase of [0, 1, 2]) {
    setArenaKaijuPhase(s, phase);
    assert.equal(s.phase, phase);
    assert.equal(s.transition, 0);
    assert.equal(s.status, 'playing');
    assert.equal(s.player.x, 13);
    assert.equal(s.boss.x, 17);
  }
  const clash = createKaiju({ beast: 'rancor' });
  beginKaiju(clash);
  clash.transition = 0;
  const hp = clash.phaseHp;
  assert.equal(hitKaijuTarget(clash, 'weak', 100), false);
  assert.equal(clash.phaseHp, hp);
});

test('Arena body hits work from inside the model without changing visual material culling', () => {
  const root = new THREE.Group(),
    material = new THREE.MeshBasicMaterial({ side: THREE.FrontSide }),
    body = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), material);
  root.add(body);
  root.updateMatrixWorld(true);
  const ray = new THREE.Ray(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0));
  const hit = actorIntersection(ray, { root, arenaGiant: {} });
  assert(hit && Math.abs(hit.x - 5) < 1e-8);
  assert.equal(material.side, THREE.FrontSide);
  assert.equal(actorIntersection(ray, { root, arenaGiant: {} }, 1), null);
  assert.equal(material.side, THREE.FrontSide);
});
