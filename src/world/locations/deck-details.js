import { THREE, box, material } from '../geometry/frontlines-primitives.js';

// Everything here is flush with the floor or inside an existing collision box.
// Shared surfaces are merged with the rest of the deck after assembly.
export function deckDetails(group, stations, dark) {
  const trim = material('#121d28', { metalness: 0.34, roughness: 0.48 });
  const edge = material('#52616e', { metalness: 0.49 });
  const ivory = material('#c1d0d2');
  const paint = material(dark ? '#749c91' : '#bc813c');
  const white = new THREE.MeshBasicMaterial({ color: dark ? '#88d6bc' : '#bee8ff' });
  const beam = (m, x, y, z, w, h, d) => box(group, m, [w, h, d], [x, y, z]);
  for (const s of [-1, 1]) {
    beam(trim, s * 2.47, 0.007, 0, 0.43, 0.021, 51);
    beam(paint, s * 2.17, 0.013, 0, 0.065, 0.022, 51);
    beam(ivory, s * 2.77, 0.013, 0, 0.04, 0.022, 51);
    for (let z = -24; z <= 24; z += 2) {
      beam(edge, s * 2.47, 0.02, z, 0.32, 0.013, 1.72);
      beam(trim, s * 2.47, 0.03, z, 0.22, 0.009, 1.59);
      beam(white, s * 2.47, 0.039, z, 0.064, 0.012, 0.59);
      if (z % 4 === 0)
        for (let i = 0; i < 5; i++)
          beam(paint, s * 2.965, 0.024, z + i * 0.185, 0.24, 0.014, 0.084).rotation.y = -s * 0.43;
    }
    for (let i = 0; i < 6; i++) {
      const x = s * (1.02 + i * 1.91);
      beam(trim, x, 10.92, -26.4, 1.84, 0.68, 0.54);
      beam(white, x, 10.9, -26.11, 1.44, 0.12, 0.1);
      beam(edge, x, 1, -26.33, 1.85, 1.94, 0.42);
    }
  }
  for (const { id, x, z, color } of stations) {
    if (id === 'transfer') continue;
    const width = id === 'briefing' ? 5 : 3;
    const light = new THREE.MeshBasicMaterial({ color });
    beam(trim, x, 0.135, z, width + 0.24, 0.254, 2.18);
    beam(edge, x, 1.062, z, width + 0.18, 0.16, 2.12);
    beam(trim, x, 1.157, z, width - 0.09, 0.043, 1.88);
    beam(trim, x, 0.649, z + 1.016, width - 0.12, 0.73, 0.065);
    beam(light, x, 0.881, z + 1.056, width - 0.34, 0.034, 0.027);
    for (const side of [-1, 1]) {
      const ix = x + side * (width * 0.5 - 0.14);
      beam(edge, ix, 0.61, z + 0.99, 0.17, 0.9, 0.24);
      beam(light, ix, 0.58, z + 1.115, 0.035, 0.37, 0.019);
      for (let i = 0; i < 6; i++)
        beam(edge, x + side * 0.71, 0.38 + i * 0.074, z + 1.056, 0.52, 0.029, 0.019);
      const pad = beam(trim, ix - side * 0.24, 1.23, z + 0.73, 0.71, 0.24, 0.43);
      pad.rotation.x = 0.31;
      beam(light, ix - side * 0.24, 1.35, z + 0.766, 0.554, 0.012, 0.273).rotation.x = 0.31;
    }
    for (let i = 0; i < 9; i++)
      beam(i % 3 ? white : light, x - 0.295 + i * 0.073, 0.705, z + 1.06, 0.04, 0.035, 0.025);
  }
}
