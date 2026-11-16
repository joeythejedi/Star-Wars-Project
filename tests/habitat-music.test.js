import test from 'node:test';
import assert from 'node:assert/strict';
import { habitatMusic as choose } from '../src/audio/habitat-music.js';
test('habitat exploration has distinct score palettes without overriding combat, custom music or outcomes', () => {
  for (const biome of ['ice', 'snow', 'cave']) assert.equal(choose('explore', biome), 'frost');
  for (const biome of ['jungle', 'fungal', 'grassland', 'darkwood'])
    assert.equal(choose('explore', biome), 'canopy');
  for (const biome of ['prison', 'foundry', 'hangar'])
    assert.equal(choose('explore', biome), 'industry');
  assert.equal(choose('explore', 'dunes'), 'dunes');
  for (const biome of ['ocean', 'coast', 'tidal']) assert.equal(choose('explore', biome), 'tidal');
  for (const biome of ['marsh', 'swamp', 'bog']) assert.equal(choose('explore', biome), 'wetlands');
  for (const biome of ['temple', 'sanctuary', 'tomb'])
    assert.equal(choose('explore', biome), 'sanctuary');
  for (const mood of ['combat', 'cinematic', 'victory', 'defeat', 'clashRise', 'custom', 'hub'])
    assert.equal(choose(mood, 'ice'), mood);
});
