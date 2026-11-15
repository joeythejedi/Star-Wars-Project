import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { buildKaiju, animateKaiju } from '../src/modes/kaiju/kaiju-models.js';
import { createKaiju, beginKaiju } from '../src/modes/kaiju/kaiju-simulation.js';
import { kaijuDefeatProfiles } from '../src/modes/kaiju/kaiju-reactions.js';
function dispose(root) {
  const geos = new Set(),
    mats = new Set(),
    textures = new Set();
  root.traverse((o) => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) mats.add(o.material);
  });
  for (const m of mats) {
    for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
    m.dispose();
  }
  geos.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
}
test('all 26 creature finales have authored anatomy profiles, settle without drift and leave combat state untouched', () => {
  assert.deepEqual(Object.keys(kaijuDefeatProfiles).sort(), kaijus.map((b) => b.id).sort());
  assert.equal(new Set(Object.values(kaijuDefeatProfiles).map((p) => p.style)).size, 26);
  for (const beast of kaijus) {
    const s = createKaiju({ beast: beast.id, difficulty: 'training' });
    beginKaiju(s);
    s.transition = 0;
    s.attack = null;
    const rig = buildKaiju(s.beast, new THREE.Scene());
    animateKaiju(rig, s, 0.05);
    s.status = 'won';
    s.phaseHp = 0;
    const before = structuredClone(s);
    for (let i = 0; i < 90; i++) animateKaiju(rig, s, 0.05);
    const settled = {
      position: rig.body.position.toArray(),
      rotation: rig.body.rotation.toArray(),
      scale: rig.body.scale.toArray(),
    };
    for (let i = 0; i < 30; i++) animateKaiju(rig, s, 0.05);
    assert.deepEqual(
      {
        position: rig.body.position.toArray(),
        rotation: rig.body.rotation.toArray(),
        scale: rig.body.scale.toArray(),
      },
      settled,
      beast.id + ' ending drift'
    );
    assert.deepEqual(s, before);
    rig.root.traverse((o) =>
      assert(
        [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(
          Number.isFinite
        ),
        beast.id
      )
    );
    dispose(rig.root);
  }
});
test('actual boss damage causes a brief reaction, without accumulating recoil or pretending a phase handoff is damage', () => {
  const s = createKaiju({ beast: 'rancor', difficulty: 'training' });
  beginKaiju(s);
  s.transition = 0;
  s.attack = null;
  const rig = buildKaiju(s.beast, new THREE.Scene());
  animateKaiju(rig, s, 0.05);
  const z = rig.body.position.z;
  s.phaseHp -= 30;
  animateKaiju(rig, s, 0.05);
  assert(rig.creatureReaction.pulse > 0);
  assert(rig.body.position.z < z);
  for (let i = 0; i < 30; i++) animateKaiju(rig, s, 0.05);
  assert.equal(rig.body.position.z, z);
  assert.equal(rig.creatureReaction.pulse, 0);
  s.phase++;
  s.phaseHp = 100;
  animateKaiju(rig, s, 0.05);
  assert.equal(rig.creatureReaction.pulse, 0);
  dispose(rig.root);
});
