import { THREE } from '../../world/geometry/frontlines-primitives.js';
// Original generated pore/scale/fur surfaces, kept local and owned by the creature rig.
export function kaijuSurface(kind) {
  const size = 256,
    data = new Uint8Array(size * size * 4),
    bump = new Uint8Array(data.length);
  let seed = [...kind].reduce((n, c) => n * 31 + c.charCodeAt(0), 1) >>> 0;
  const noise = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4,
        n = noise();
      const sx = ((x + (Math.floor(y / 18) % 2) * 9) % 18) - 9,
        sy = (y % 18) - 9;
      const scaleEdge = Math.max(0, 1 - Math.abs(Math.hypot(sx / 1.2, sy) - 7) / 1.5);
      const wrinkle = Math.sin(y * 0.23 + Math.sin(x * 0.06) * 2);
      const fur =
        Math.sin(x * 1.8 + Math.sin(y * 0.03) * 1.8) * 0.5 + Math.sin(x * 0.61 + y * 0.04) * 0.3;
      const pattern =
        kind === 'wampa'
          ? fur
          : ['zillo', 'krayt', 'reek'].includes(kind)
            ? -scaleEdge
            : wrinkle * 0.25;
      const color = Math.max(90, Math.min(255, 220 + pattern * 23 + (n - 0.5) * 23));
      data[i] = data[i + 1] = data[i + 2] = color;
      data[i + 3] = 255;
      const height = Math.max(0, Math.min(255, 128 + pattern * 60 + (n - 0.5) * 65));
      bump[i] = bump[i + 1] = bump[i + 2] = height;
      bump[i + 3] = 255;
    }
  const map = new THREE.DataTexture(data, size, size),
    bumpMap = new THREE.DataTexture(bump, size, size);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const texture of [map, bumpMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
  }
  return { map, bumpMap, bumpScale: kind === 'wampa' ? 0.15 : 0.22 };
}
