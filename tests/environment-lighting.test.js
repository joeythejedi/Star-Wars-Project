import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { environmentLighting, applyEnvironmentLighting } from '../src/world/environment/environment-lighting.js';
test('environment fills preserve scene identity and add no shadow passes or moving geometry', () => {
  for (const biome of ['volcanic', 'ocean', 'ice', 'alien']) {
    const scene = new THREE.Scene(),
      renderer = { toneMappingExposure: 1.15 },
      sky = new THREE.Color('#50231b');
    scene.background = sky;
    const root = applyEnvironmentLighting(scene, renderer, { biome });
    assert(root);
    assert.equal(scene.background, sky);
    assert(root.children.every((l) => l.isDirectionalLight && !l.castShadow));
    assert(renderer.toneMappingExposure >= 1 && renderer.toneMappingExposure <= 1.2);
    assert(root.children.every((l) => Number.isFinite(l.intensity) && l.intensity <= 1));
  }
  assert.equal(environmentLighting({ biome: 'desert' }), null);
});
