import test from 'node:test';
import assert from 'node:assert/strict';
import { heroes } from '../src/characters/hero-catalog.js';
import { THREE } from '../src/world/frontlines-primitives.js';
import { createActor } from '../src/characters/geonosis-actors.js';
import { createBladeDuelPresentation } from '../src/combat/blade-duel-presentation.js';
import { createBladeDuel, bladeDuelEligible } from '../src/combat/blade-duel-rules.js';
import { setVizslaWeapon } from '../src/characters/vizsla-weapons.js';
const paint = new Proxy(
  {
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] || (() => {}) }
);
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) };
test('every eligible actual hero rig performs and restores the entire finish without root drift or inverted poses', () => {
  for (const hero of Object.keys(heroes).filter(bladeDuelEligible)) {
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera();
    const a = createActor(hero, scene, { authored: false }),
      b = createActor('obiwan', scene, { authored: false });
    if (hero === 'vizsla') setVizslaWeapon(a, true);
    b.root.position.z = -2.1;
    const pos = a.root.position.clone(),
      rot = a.root.quaternion.clone(),
      body = a.body.quaternion.clone();
    const view = createBladeDuelPresentation(scene, camera),
      d = createBladeDuel({
        fighters: [
          { id: 'a', hero },
          { id: 'b', hero: 'obiwan' },
        ],
        kind: 'clash',
      });
    view.update(d, (id) => (id === 'a' ? a : b), 0.04);
    d.phase = 'finish';
    d.winner = 0;
    for (let i = 0; i < 114; i++) {
      d.phaseTime = i * 0.04;
      view.update(d, (id) => (id === 'a' ? a : b), 0.04);
      assert(a.root.position.equals(pos));
      assert([...a.body.quaternion].every(Number.isFinite), hero);
    }
    view.reset();
    assert(a.root.quaternion.equals(rot), hero);
    assert(a.body.quaternion.equals(body), hero);
    assert(!a.performanceActive);
    if (hero === 'vizsla') assert(a.blasterMode);
    view.dispose();
  }
});
