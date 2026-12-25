import { THREE, box, material } from '../../world/geometry/frontlines-primitives.js';
import { ease } from './blocking.js';

// An explicit door cue lasts until the script changes it. Otherwise open
// briefly around the crossing, even when seeking straight to that frame.
export function doorAt(shot, part, t) {
  const door = shot.door;
  const resting = door
    ? Number(door.from) + (Number(door.to) - Number(door.from)) * ease((t + part) * 1.65)
    : 0;
  let fraction = resting;
  for (const path of Object.values(shot.blocking || {})) {
    const run = path[part];
    if (!run?.airlock) continue;
    const local = (t - run.delay) / (1 - run.delay);
    const open =
      run.action === 'Enter'
        ? ease(t / 0.2) * (1 - ease((local - 0.65) / 0.3))
        : ease((local - 0.19) / 0.32) * (1 - ease((local - 0.81) / 0.19));
    fraction = Math.max(fraction, open);
  }
  return fraction;
}

export function airlock({ scene, block, metal, edge, amber, line, moving }) {
  const panel = material('#28384c', { metalness: 0.55, roughness: 0.34 });
  const inset = material('#101724'),
    trim = material('#78899c');
  const light = new THREE.MeshBasicMaterial({ color: '#8cfdee' });
  const ready = new THREE.Color('#46ffe5');
  const wings = [];
  const z = -3.23;
  block(metal, 0, 3.08, z, 6, 0.91, 0.29);
  block(inset, 0, 2.66, z + 0.15, 2.55, 0.28, 0.12);
  block(line, 0, 2.68, z + 0.219, 1.62, 0.046, 0.03);
  block(trim, 0, 0.014, z, 2.28, 0.025, 0.47);
  for (const side of [-1, 1]) {
    block(panel, side * 2.04, 1.33, z, 1.8, 2.66, 0.33);
    block(inset, side * 1.23, 1.29, z + 0.21, 0.21, 2.58, 0.14);
    block(trim, side * 1.35, 1.3, z + 0.24, 0.075, 2.6, 0.18);
    block(line, side * 1.23, 1.49, z + 0.29, 0.028, 1.85, 0.035);
    for (let j = 0; j < 6; j++) {
      block(inset, side * 2.08, 0.34 + j * 0.39, z + 0.18, 1.17, 0.028, 0.03);
      block(amber, side * 1.25, 0.135 + j * 0.062, z + 0.287, 0.095, 0.022, 0.02);
    }
    block(inset, side * 1.62, 1.33, z + 0.206, 0.32, 0.66, 0.08);
    block(light, side * 1.62, 1.5, z + 0.254, 0.21, 0.18, 0.02);
    for (let i = 0; i < 3; i++)
      block(amber, side * 1.62, 1.31 - 0.071 * i, z + 0.254, 0.176, 0.018, 0.02);
    const wing = new THREE.Group();
    scene.add(wing);
    wings.push([wing, side]);
    box(wing, inset, [1.19, 2.61, 0.11], [0, 1.3, 0]);
    for (const [height, y] of [
      [1.52, 1.765],
      [0.84, 0.485],
    ]) {
      box(wing, panel, [1.08, height, 0.057], [0, y, 0.078]);
      box(wing, edge, [0.74, height - 0.22, 0.046], [side * 0.055, y, 0.119]);
      box(wing, metal, [0.67, height - 0.29, 0.027], [side * 0.055, y, 0.154]);
    }
    box(wing, trim, [0.065, 2.52, 0.036], [-side * 0.535, 1.29, 0.12]);
    box(wing, light, [0.021, 2.48, 0.034], [-side * 0.498, 1.29, 0.15]);
    for (let i = 0; i < 3; i++)
      box(wing, amber, [0.056, 0.21, 0.031], [-side * (0.08 + 0.125 * i), 1.79, 0.174]).rotation.z =
        -side * 0.48;
  }
  moving.push((_, shot, local, part) => {
    const open = doorAt(shot, part, local);
    for (const [wing, side] of wings) wing.position.set(side * (0.595 + 1.16 * open), 0, z - 0.082);
    light.color.set('#ff9b48').lerp(ready, open);
  });
}
