import { createObjectiveStatusMark } from './objective-status-mark.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { supplyNames } from '../../story/supply-defense.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
export function buildSupplyDefense(root, sites, obstacles) {
  const target = {
    root: new THREE.Group(),
    hp: 300,
    maxHp: 300,
    ally: true,
    fieldEscort: true,
    fieldSupply: true,
    down: false,
    name: supplyNames[0],
  };
  root.add(target.root);
  const steel = material('#566d7a'),
    dark = material('#243641');
  const solids = [],
    lamps = [],
    colliders = [],
    marks = [];
  for (let i = 0; i < 3; i++) {
    const frame = new THREE.Group();
    frame.name = 'supply-depot-' + i;
    frame.position.set(...[sites[i][0], 0, sites[i][1]]);
    root.add(frame);
    marks.push(createObjectiveStatusMark(frame, [0, 2.95, 0]));
    const face = material(['#627da0', '#c4d0d0', '#9f8b51'][i]);
    const body = box(frame, face, [2.8, 1.9, 4.4], [0, 0.95, 0]);
    body.userData.dynamic = true;
    solids.push(body);
    box(frame, dark, [3, 0.25, 4.6], [0, 0.13, 0]);
    const lamp = material('#75d4e6', { emissive: '#3297b4', emissiveIntensity: 0.7 });
    lamps.push(lamp);
    if (i === 0) {
      for (let z = -1.5; z <= 1.5; z += 1) {
        box(frame, steel, [2.5, 0.12, 0.2], [0, 1.98, z]);
        for (const x of [-0.8, 0, 0.8])
          mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 8), dark, frame, x, 2.35, z);
      }
    } else if (i === 1) {
      box(frame, lamp, [0.9, 0.2, 0.05], [0, 1.15, 2.23]);
      box(frame, lamp, [0.2, 0.9, 0.05], [0, 1.15, 2.23]);
      for (const x of [-1.1, 1.1]) box(frame, steel, [0.1, 1.5, 0.1], [x, 1, 2.22]);
      box(frame, steel, [1.4, 0.2, 0.4], [0, 2.05, 0]);
    } else {
      for (const x of [-0.75, 0.75])
        for (const z of [-1.3, 0, 1.3]) {
          mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.65, 10), steel, frame, x, 2.2, z);
          mesh(new THREE.TorusGeometry(0.27, 0.04, 6, 16), lamp, frame, x, 2.3, z).rotation.x =
            Math.PI / 2;
        }
    }
    for (const side of [-1, 1]) box(frame, lamp, [0.08, 1.3, 0.08], [side * 1.46, 1.1, 2.1]);
    consolidateRig(frame);
    colliders.push({ x: sites[i][0], z: sites[i][1], w: 1.4, d: 2.2, h: 1.9 });
  }
  obstacles.push(...colliders);
  const coverMeshes = [];
  let active = -1,
    completed = false;
  return {
    target,
    colliders,
    coverMeshes,
    update(state) {
      const index = Math.min(2, state.wave);
      if (index !== active || state.complete !== completed) {
        active = index;
        completed = state.complete;
        coverMeshes.splice(
          0,
          coverMeshes.length,
          ...solids.filter((_, i) => state.complete || i !== index)
        );
      }
      for (let i = 0; i < 3; i++) {
        const secure = state.captured[i],
          damaged = state.supplyHp[i] / target.maxHp < 0.3;
        const color = secure
          ? '#72c6a1'
          : i === index
            ? damaged
              ? '#ed816c'
              : '#f2bc65'
            : '#75d4e6';
        marks[i].visible = secure;
        lamps[i].color.set(color);
        lamps[i].emissive.set(color);
        lamps[i].emissiveIntensity = secure ? 0.25 : 0.6;
      }
    },
  };
}
