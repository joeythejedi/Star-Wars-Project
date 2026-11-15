import { landmarkById } from '../catalog/landmark-content.js';
import { frontlineByWorld } from '../../modes/frontline/frontline-content.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, wornMaterial } from '../../characters/models/frontlines-models.js';

// Facades stay inside their collision footprint; ornament projects above head height.
export function buildBarrier(group, planet, wall) {
  const landmark = landmarkById(planet.id) || landmarkById(frontlineByWorld(planet.id)?.landmark);
  if (landmark) {
    const id = landmark.id,
      ice = id.startsWith('ilum-'),
      office = id.includes('office'),
      gunga = id.includes('gunga'),
      farm = id.includes('homestead');
    const face = wornMaterial(
      ice ? '#b2c8d0' : office ? '#713e44' : gunga ? '#758f86' : farm ? '#c7b286' : '#c8bfa6',
      0.08
    );
    const trim = material(ice ? '#d4e6ed' : office ? '#b89d62' : gunga ? '#a59a69' : '#e0d4b6');
    box(group, face, [wall.w, wall.h, wall.d], [wall.x, wall.h / 2, wall.z]);
    const alongX = wall.w > wall.d,
      length = alongX ? wall.w : wall.d;
    for (let t = -length / 2 + 1; t < length / 2; t += ice ? 7 : 9)
      for (const side of [-1, 1]) {
        const x = wall.x + (alongX ? t : (side * wall.w) / 2),
          z = wall.z + (alongX ? (side * wall.d) / 2 : t);
        box(group, trim, [alongX ? 0.55 : 0.16, wall.h, alongX ? 0.16 : 0.55], [x, wall.h / 2, z]);
        if (!farm)
          box(group, trim, [alongX ? 2 : 0.17, 0.5, alongX ? 0.17 : 2], [x, wall.h - 1, z]);
      }
    for (const y of [0.35, wall.h - 0.25])
      box(group, trim, [wall.w + 0.08, 0.3, wall.d + 0.08], [wall.x, y, wall.z]);
    return true;
  }

  if (planet.id === 'venator') {
    const casing = wornMaterial('#657584', 0.55),
      trim = material('#9ba9b0', { metalness: 0.7 }),
      dark = material('#182631');
    box(group, casing, [wall.w, wall.h, wall.d], [wall.x, wall.h / 2, wall.z]);
    for (const side of [-1, 1]) {
      for (let z = -wall.d / 2 + 1; z < wall.d / 2; z += 2.5) {
        box(
          group,
          trim,
          [0.08, wall.h - 0.25, 0.16],
          [wall.x + (side * wall.w) / 2, wall.h / 2, wall.z + z]
        );
        for (let y = 0.8; y < wall.h - 0.8; y += 0.3)
          box(group, dark, [0.09, 0.08, 1.5], [wall.x + (side * wall.w) / 2, y, wall.z + z]);
      }
      box(group, trim, [wall.w, 0.2, 0.08], [wall.x, wall.h - 0.2, wall.z + (side * wall.d) / 2]);
    }
    return true;
  }
  const palettes = {
    'invisible-hand': ['#4c5664', '#aab6c1'],
    serenno: ['#c4b696', '#5c6851'],
    muunilinst: ['#b7c1b1', '#7c927f'],
    mandalore: ['#768f96', '#c6bba1'],
    anaxes: ['#747778', '#a45f69'],
    'skako-minor': ['#697d70', '#b5a874'],
    mygeeto: ['#9faeb4', '#d3d9d6'],
    'cato-neimoidia': ['#84917b', '#b5a06b'],
    kamino: ['#cfdbde', '#719cac'],
    mustafar: ['#544439', '#da763d'],
    malastare: ['#77713f', '#a6a974'],
    naboo: ['#d2c3a1', '#7c967e'],
  };
  const palette = palettes[planet.id];
  if (!palette) return false;
  const face = wornMaterial(palette[0], 0.2),
    trim = material(palette[1]),
    dark = material('#2a3539');
  box(group, face, [wall.w, wall.h, wall.d], [wall.x, wall.h / 2, wall.z]);
  const alongX = wall.w >= wall.d,
    length = alongX ? wall.w : wall.d;
  const point = (t, y, side = 1) => [
    wall.x + (alongX ? t : (side * wall.w) / 2),
    y,
    wall.z + (alongX ? (side * wall.d) / 2 : t),
  ];
  if (['serenno', 'muunilinst', 'naboo', 'cato-neimoidia'].includes(planet.id)) {
    for (let t = -length / 2 + 1; t < length / 2; t += 3)
      for (const side of [-1, 1]) {
        rod(group, trim, point(t, 0.4, side), point(t, wall.h - 0.5, side), 0.24);
        if (planet.id === 'serenno' || planet.id === 'naboo') {
          const arch = mesh(
            new THREE.TorusGeometry(1, 0.13, 6, 16, Math.PI),
            trim,
            group,
            ...point(t, wall.h - 1.5, side)
          );
          if (!alongX) arch.rotation.y = Math.PI / 2;
        }
      }
    box(group, trim, [wall.w + 0.3, 0.5, wall.d + 0.3], [wall.x, wall.h, wall.z]);
    if (planet.id === 'muunilinst') {
      const roof = mesh(
        new THREE.ConeGeometry(length * 0.52, 3, 4),
        face,
        group,
        wall.x,
        wall.h + 1.5,
        wall.z
      );
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(alongX ? 1 : 0.3, 1, alongX ? 0.3 : 1);
    }
  } else if (planet.id === 'mandalore') {
    const glass = material('#a7c8ca', { metalness: 0.45, roughness: 0.28 });
    for (let t = -length / 2 + 1.4; t < length / 2; t += 3)
      for (const side of [-1, 1])
        for (let y = 2; y < wall.h; y += 3) {
          const inset = mesh(new THREE.OctahedronGeometry(0.8), glass, group, ...point(t, y, side));
          inset.scale.set(alongX ? 1 : 0.1, 1, alongX ? 0.1 : 1);
        }
    box(group, trim, [wall.w + 0.1, 0.5, wall.d + 0.1], [wall.x, wall.h - 0.5, wall.z]);
  } else if (['skako-minor', 'malastare'].includes(planet.id)) {
    for (let y = 1; y < wall.h; y += 1.2)
      for (const side of [-1, 1])
        rod(group, trim, point(-length / 2 + 0.2, y, side), point(length / 2 - 0.2, y, side), 0.3);
    for (let t = -length / 2 + 1; t < length / 2; t += 4)
      for (const side of [-1, 1]) {
        const valve = mesh(
          new THREE.TorusGeometry(0.55, 0.07, 6, 16),
          dark,
          group,
          ...point(t, 2.5, side)
        );
        if (!alongX) valve.rotation.y = Math.PI / 2;
      }
  } else if (planet.id === 'kamino') {
    for (let y = 1; y < wall.h; y += 2)
      box(group, trim, [wall.w + 0.02, 0.08, wall.d + 0.02], [wall.x, y, wall.z]);
    for (let t = -length / 2 + 1; t < length / 2; t += 2)
      for (const side of [-1, 1])
        box(
          group,
          dark,
          [alongX ? 0.5 : 0.03, 1, alongX ? 0.03 : 0.5],
          point(t, wall.h * 0.65, side)
        );
  } else {
    // Load-bearing ribs and diagonal machinery braces distinguish industrial barriers.
    for (let t = -length / 2 + 0.5; t < length / 2; t += 2.5)
      for (const side of [-1, 1]) {
        rod(group, trim, point(t, 0.3, side), point(t, wall.h, side), 0.12);
        if (planet.id === 'anaxes')
          rod(
            group,
            trim,
            point(t, 1, side),
            point(Math.min(t + 2, length / 2), wall.h - 1, side),
            0.09
          );
      }
    for (let y = 1; y < wall.h; y += 2.5)
      box(group, dark, [wall.w + 0.02, 0.3, wall.d + 0.02], [wall.x, y, wall.z]);
    if (planet.id === 'mustafar')
      for (const side of [-1, 1])
        box(
          group,
          material('#dd7b35', { emissive: '#ab4f19', emissiveIntensity: 0.6 }),
          [alongX ? length * 0.7 : 0.03, 0.2, alongX ? 0.03 : length * 0.7],
          point(0, wall.h * 0.6, side)
        );
  }
  return true;
}
