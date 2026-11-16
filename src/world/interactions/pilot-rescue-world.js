import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { overlapsBody } from '../geometry/frontlines-collision.js';
import { rod } from '../../characters/models/frontlines-models.js';
import { buildExpandedFighter } from '../../modes/starfighter/space-expanded-art.js';
export function buildPilotRescueSite(root, layout, obstacles) {
  const [pilotX, pilotZ] = layout.nodes[2];
  const offsets = [
    [-7, -2],
    [7, -2],
    [0, -8],
    [-7, 3],
    [7, 3],
  ];
  const candidates = offsets.map(([x, z]) => ({ x: pilotX + x, z: pilotZ + z }));
  const clear = (p, r) =>
    Math.abs(p.x) < 43 - r &&
    p.z > -50 + r &&
    p.z < 38 - r &&
    !obstacles.some((o) => overlapsBody(o, p.x, p.z, r, 0, 4));
  let scale = 1,
    position = candidates.find((p) => clear(p, 4.6));
  if (!position) {
    scale = 0.65;
    position = candidates.find((p) => clear(p, 3)) || candidates[0];
  }
  const wreck = buildExpandedFighter('light', 'v19');
  wreck.name = 'downed-pilot-v19';
  wreck.rotation.set(0.07, 0.28, 0.3);
  wreck.scale.setScalar(scale);
  wreck.position.set(position.x, 0, position.z);
  root.add(wreck);
  wreck.traverse((o) => {
    if (o.isMesh) {
      o.material.color?.lerp(new THREE.Color('#353a39'), 0.4);
      if (o.material.isMeshBasicMaterial) o.material.color.set('#263438');
    }
  });
  let bounds = new THREE.Box3().setFromObject(wreck);
  wreck.position.y = 0.08 - bounds.min.y;
  wreck.updateMatrixWorld(true);
  bounds = new THREE.Box3().setFromObject(wreck);
  const center = bounds.getCenter(new THREE.Vector3()),
    size = bounds.getSize(new THREE.Vector3());
  const collider = { x: center.x, z: center.z, w: size.x / 2, d: size.z / 2, h: bounds.max.y };
  const solids = [];
  wreck.traverse((o) => {
    if (o.isMesh) solids.push(o);
  });
  const scorch = mesh(
    new THREE.CircleGeometry(4.8 * scale, 24),
    new THREE.MeshBasicMaterial({
      color: '#272d2c',
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
    root,
    position.x,
    0.035,
    position.z
  );
  scorch.rotation.x = -Math.PI / 2;
  const smoke = [];
  for (let i = 0; i < 4; i++) {
    const puff = mesh(
      new THREE.SphereGeometry(0.6, 8, 6),
      new THREE.MeshBasicMaterial({
        color: '#777979',
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      }),
      root
    );
    smoke.push(puff);
  }
  const recorder = new THREE.Group();
  recorder.name = 'pilot-flight-recorder';
  root.add(recorder);
  recorder.position.set(layout.nodes[0][0], 0, layout.nodes[0][1]);
  const dark = material('#27343b'),
    lamp = material('#e9b660', { emissive: '#c88632', emissiveIntensity: 0.8 });
  box(recorder, dark, [0.9, 0.6, 0.65], [0, 0.3, 0]);
  box(recorder, lamp, [0.7, 0.13, 0.08], [0, 0.45, 0.36]).name = 'recorder-locator-light';
  rod(recorder, dark, [-0.25, 0.65, 0], [0.25, 0.65, 0], 0.04);
  let clock = 0,
    previous = null;
  return {
    solids,
    colliders: [collider],
    wreck,
    recorder,
    update(state, time) {
      clock += previous === null ? 0 : Math.max(0, Math.min(0.1, time - previous));
      previous = time;
      recorder.visible = !state.captured[0];
      lamp.emissiveIntensity = 0.65 + Math.sin(clock * 3) * 0.25;
      smoke.forEach((p, i) => {
        const u = (clock * 0.18 + i * 0.25) % 1;
        p.position.set(position.x + 1 + u * 0.9, 1.2 + u * 4, position.z + 0.5 + Math.sin(i) * 0.3);
        p.scale.setScalar(0.5 + u * 1.1);
        p.material.opacity = 0.22 * (1 - u);
      });
    },
  };
}
export function dressRescuePilot(pilot) {
  pilot.weapon.visible = false;
  const gold = material('#d5b15d'),
    dark = material('#293b45');
  box(pilot.head, gold, [0.46, 0.12, 0.09], [0, 0.17, -0.28]);
  for (const side of [-1, 1]) {
    box(pilot.head, gold, [0.09, 0.28, 0.1], [side * 0.22, -0.03, -0.26]);
    rod(pilot.body, dark, [side * 0.22, 1.95, -0.22], [side * 0.25, 1.4, -0.3], 0.045);
  }
  box(pilot.body, dark, [0.38, 0.32, 0.1], [0, 1.5, -0.31]);
}
