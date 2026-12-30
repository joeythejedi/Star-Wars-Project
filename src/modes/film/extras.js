import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { extraCount } from './crowd-cues.js';
import { layoutOf } from './spaces.js';

// Two batches for the whole crowd. Extras don't own voices, rigs or cast slots.
// Use the film clock, including during scrubbing and offline rendering.
export function addExtras(scene, setting, random) {
  const count = extraCount(setting);
  if (!count) return;
  const layout = layoutOf(setting);
  const small = ['Quarters', 'Infirmary', 'Reactor', 'Passage', 'Archive', 'Gallery'].includes(
    layout
  );
  const market = layout === 'Market' || layout === 'Cargo bay';
  const cheering = layout === 'Music lounge';
  const skin = [
    '#b86c45',
    '#edbc90',
    '#855042',
    '#559889',
    '#728eac',
    '#b76e44',
    '#9dbe83',
    '#ce9963',
  ];
  const coats = [
    '#b55c3a',
    '#375063',
    '#826840',
    '#317d79',
    '#95575d',
    '#aa894c',
    '#463846',
    '#6d7584',
    '#b7b49e',
  ];
  const dark = '#202231',
    silver = '#708899',
    light = '#84f5fd';
  const material = new THREE.MeshStandardMaterial({ roughness: 0.76 });
  const round = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6), material, count * 22);
  const square = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, count * 8);
  for (const batch of [round, square]) {
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.name = 'Background extras';
    scene.add(batch);
  }
  const root = new THREE.Matrix4(),
    local = new THREE.Matrix4(),
    matrix = new THREE.Matrix4();
  const tint = new THREE.Color();
  let initialized = false;
  // Static colours, moving transforms. Reuse the matrices for each limb.
  function part(batch, color, x, y, z, w, h, d, angle = 0) {
    const i = batch.count++;
    if (!initialized) batch.setColorAt(i, tint.set(color));
    local
      .makeRotationX(angle)
      .scale(size.set(w, h, d))
      .setPosition(x, y, z);
    batch.setMatrixAt(i, matrix.multiplyMatrices(root, local));
  }
  const size = new THREE.Vector3();
  const people = [];
  // Populate pairs first, interleaving two lanes of foot traffic.
  const pairs = [-2, 0, 1, -1, 2];
  for (let i = 0; i < count; i++) {
    const lane = Math.floor((i % 10) / 2),
      row = Math.floor(i / 10);
    const side = i % 2 ? 1 : -1;
    const walking = lane === 1 || lane === 3;
    const activity = walking
      ? random() < 0.37
        ? 'carry'
        : 'walk'
      : cheering && random() < 0.6
        ? 'cheer'
        : random() < 0.15
          ? 'read'
          : 'talk';
    const spacing = small ? 0.64 : 1.06;
    const z =
      -(market ? 3.42 : small ? 2.12 : 2.64) -
      lane * (small ? 0.31 : 1.08) +
      (random() - 0.5) * 0.16;
    const x = (pairs[(row + lane + 1) % 5] * 2 + side * 0.54) * spacing;
    people.push({
      activity,
      walking,
      x,
      z,
      side,
      dir: lane === 1 ? 1 : -1,
      scale: (small ? 0.58 : 0.78) + random() * 0.15,
      rate: 0.8 + random() * 0.36,
      phase: random() * Math.PI * 2,
      coat: coats[Math.floor(random() * coats.length)],
      face: skin[Math.floor(random() * skin.length)],
      style: Math.floor(random() * 6),
    });
  }
  function animate(t, shot) {
    const show = (setting.extras && setting.extras !== 'Auto') || !shot?.dressing?.dispersed;
    round.visible = square.visible = !!show;
    if (!show) return;
    round.count = square.count = 0;
    for (const p of people) {
      const { walking, activity, scale, face, coat, style } = p;
      const carry = activity === 'carry',
        read = activity === 'read',
        cheer = activity === 'cheer' || (!walking && shot?.dressing?.cheering);
      const time = t * p.rate + p.phase;
      const gait = walking ? Math.sin(t * 5.6 + p.phase) : 0;
      const span = small ? 6.4 : 13.6;
      const x = walking
        ? ((((p.x + span * 1.5 + t * (p.dir === 1 ? 0.86 : -0.78)) % span) + span) % span) -
          span / 2
        : p.x;
      const angle = walking
        ? p.dir * 1.57
        : read
          ? p.side * 0.94
          : cheer
            ? 0.17
            : -p.side * 1.18 + 0.24 * Math.sin(time);
      const bob = walking
        ? 0.042 * Math.abs(gait)
        : cheer
          ? 0.13 * Math.abs(Math.sin(time * 3))
          : 0.008 * Math.sin(time * 2);
      root.makeRotationY(angle).scale(size.setScalar(scale)).setPosition(x, bob, p.z);
      part(round, dark, 0, 0.01 - bob / scale, 0, 0.38, 0.009, 0.24);
      part(round, coat, 0, 1.105, 0, 0.276, 0.421, 0.19);
      part(round, dark, 0, 0.87, 0, 0.253, 0.155, 0.174);
      part(square, silver, 0, 0.93, 0.165, 0.114, 0.071, 0.034);
      const headY = 1.648 + 0.022 * Math.sin(time * 2);
      part(round, face, 0, headY, read ? 0.081 : 0.01, 0.203, style === 1 ? 0.286 : 0.234, 0.2);
      if (style === 0 || style === 3)
        part(round, style === 3 ? coat : dark, 0, headY + 0.106, -0.038, 0.221, 0.174, 0.211);
      if (style === 4) part(square, dark, 0, headY, 0.184, 0.35, 0.083, 0.066);
      for (const sign of [-1, 1]) {
        if (style !== 4)
          part(
            round,
            style === 1 ? '#a22c1c' : dark,
            sign * 0.082,
            headY,
            read ? 0.259 : 0.19,
            0.031,
            style === 1 ? 0.039 : 0.018,
            0.024
          );
        if (style === 2)
          part(round, face, sign * 0.152, headY - 0.164, -0.16, 0.07, 0.363, 0.084, 0.28);
        if (style === 5) part(round, face, sign * 0.201, headY + 0.074, 0, 0.078, 0.117, 0.103);
        const step = sign * gait;
        part(round, dark, sign * 0.126, 0.45, step * 0.114, 0.113, 0.44, 0.114, -step * 0.29);
        part(
          round,
          dark,
          sign * 0.126,
          0.096 + Math.max(0, -step) * 0.064,
          0.055 + step * 0.234,
          0.12,
          0.096,
          0.185
        );
        const lift = cheer
          ? 2.54 + 0.38 * Math.sin(time * 3 + sign)
          : read || carry
            ? 0.85
            : walking
              ? -0.43 * step
              : 0.3 + 0.27 * Math.sin(time * 2 + sign);
        const elbowY = 1.34 - 0.306 * Math.cos(lift),
          elbowZ = 0.306 * Math.sin(lift);
        const bend =
          lift +
          (read
            ? 1.18
            : carry
              ? 0.61
              : walking
                ? 0.18
                : cheer
                  ? 0.25
                  : 0.67 + 0.58 * Math.sin(time * 3 + sign));
        part(round, coat, sign * 0.27, (1.34 + elbowY) / 2, elbowZ / 2, 0.103, 0.204, 0.11, -lift);
        part(
          round,
          coat,
          sign * 0.27,
          elbowY - 0.144 * Math.cos(bend),
          elbowZ + 0.144 * Math.sin(bend),
          0.086,
          0.186,
          0.088,
          -bend
        );
        part(
          round,
          face,
          sign * 0.26,
          elbowY - 0.296 * Math.cos(bend),
          elbowZ + 0.296 * Math.sin(bend),
          0.079,
          0.097,
          0.084
        );
      }
      if (carry || read) {
        const y = read ? 1.312 : 1.105;
        part(
          square,
          read ? dark : silver,
          0,
          y,
          0.46,
          0.46,
          read ? 0.295 : 0.41,
          read ? 0.054 : 0.42,
          read ? -0.51 : 0
        );
        part(
          square,
          light,
          0,
          y,
          read ? 0.42 : 0.683,
          read ? 0.39 : 0.23,
          read ? 0.22 : 0.044,
          0.018,
          read ? -0.51 : 0
        );
      }
    }
    for (const batch of [round, square]) batch.instanceMatrix.needsUpdate = true;
    initialized = true;
  }
  animate(0);
  return animate;
}
