import { THREE, material } from '../../world/geometry/frontlines-primitives.js';
// Small original woven surface. Each material owns its texture for existing actor disposal.
export function clothMaterial(color) {
  const size = 64,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const value =
        226 + ((x % 4 === 0 ? -9 : 0) + (y % 4 === 0 ? 6 : 0)) + ((x * 17 + y * 31) % 7);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = value;
      data[i + 3] = 255;
    }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.needsUpdate = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  return material(color, { map: texture, bumpMap: texture, bumpScale: 0.006, roughness: 0.94 });
}
export function tailoredHeroDetails(kind, head, body) {
  if (!['mace', 'obiwan', 'dooku', 'vader'].includes(kind)) return;
  const seam = material(
    kind === 'vader'
      ? '#242730'
      : kind === 'mace'
        ? '#8e7557'
        : kind === 'dooku'
          ? '#4b3d32'
          : '#a99b82',
    { roughness: 0.85 }
  );
  const facialLine = kind === 'mace' ? material('#503b31', { roughness: 1 }) : seam;
  const tube = (parent, points, r = 0.008) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const part = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, r, 5, false),
      parent === head ? facialLine : seam
    );
    parent.add(part);
    return part;
  };
  if (kind === 'vader') {
    for (const side of [-1, 1]) {
      tube(
        head,
        [
          [side * 0.04, 0.13, -0.3],
          [side * 0.18, 0.1, -0.3],
          [side * 0.25, -0.05, -0.26],
        ],
        0.012
      );
      tube(
        body,
        [
          [side * 0.18, 1.91, -0.26],
          [side * 0.2, 1.71, -0.28],
          [side * 0.18, 1.3, -0.29],
        ],
        0.01
      );
      for (let i = 0; i < 5; i++)
        tube(
          body,
          [
            [side * (0.08 + i * 0.07), 1.02, 0.24],
            [side * (0.1 + i * 0.09), 0.55, 0.36],
            [side * (0.11 + i * 0.11), 0.28, 0.49],
          ],
          0.008
        );
    }
  } else {
    for (const side of [-1, 1]) {
      tube(
        body,
        [
          [side * 0.12, 1.93, -0.22],
          [side * 0.22, 1.64, -0.275],
          [side * 0.09, 1.25, -0.27],
        ],
        0.012
      );
      for (let i = 0; i < 3; i++)
        tube(
          body,
          [
            [side * (0.08 + i * 0.07), 1.08, -0.2],
            [side * (0.09 + i * 0.08), 0.85, -0.23],
            [side * (0.12 + i * 0.08), 0.65, -0.22],
          ],
          0.007
        );
    }
    if (kind === 'mace') {
      for (const side of [-1, 1]) {
        tube(
          head,
          [
            [side * 0.06, 0.108, -0.231],
            [side * 0.12, 0.12, -0.229],
            [side * 0.17, 0.095, -0.207],
          ],
          0.009
        );
        tube(
          head,
          [
            [side * 0.07, -0.095, -0.244],
            [side * 0.11, -0.13, -0.225],
            [side * 0.12, -0.17, -0.21],
          ],
          0.004
        );
      }
      tube(
        head,
        [
          [-0.09, 0.19, -0.18],
          [0, 0.2, -0.207],
          [0.09, 0.19, -0.18],
        ],
        0.003
      );
    }
  }
}
