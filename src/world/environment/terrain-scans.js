import { THREE } from '../geometry/frontlines-primitives.js';

// Keep the procedural ground until both maps are ready. Decoded images are
// shared across sets, but texture transforms and GPU lifetimes belong to each material.
const scans = new Map();
function imagePair(name) {
  if (!scans.has(name)) {
    const loader = new THREE.ImageLoader();
    scans.set(
      name,
      Promise.all(
        ['Diffuse', 'nor_gl'].map((kind) =>
          loader.loadAsync(
            new URL('../../../assets/surfaces/' + name + '-' + kind + '.webp', import.meta.url).href
          )
        )
      )
        .then((images) => images.map((image) => new THREE.Texture(image)))
        .catch(() => {
          scans.delete(name);
          return null;
        })
    );
  }
  return scans.get(name);
}
const profiles = {
  bark: ['knotted_pine_bark', 1.65, 0.9],
  snow: ['snow_02', 1.14, 0.53],
  gravel: ['sandy_gravel', 1.09, 0.65],
  moss: ['rocky_terrain_02', 1.67, 0.76],
  stone: ['rock_wall_02', 1.45, 0.84],
};
export function terrainScan(material, style, x, y) {
  if (!profiles[style] || typeof Image === 'undefined') return material;
  const [name, gain, relief] = profiles[style];
  let disposed = false;
  const owned = [];
  material.addEventListener('dispose', () => {
    disposed = true;
    owned.forEach((t) => t.dispose());
  });
  imagePair(name).then((pair) => {
    if (!pair || disposed) return;
    const textures = pair.map((source) => {
      const texture = source.clone();
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(x, y);
      texture.anisotropy = 4;
      texture.needsUpdate = true;
      owned.push(texture);
      return texture;
    });
    // Use the scan as a reflectance multiplier under each planet's palette.
    material.map?.dispose();
    [material.map, material.normalMap] = textures;
    material.bumpMap = null;
    material.color.multiplyScalar(gain);
    material.normalScale.setScalar(relief);
    material.needsUpdate = true;
    material.dispatchEvent({ type: 'surfaceReady' });
  });
  return material;
}
