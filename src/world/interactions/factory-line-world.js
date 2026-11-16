import { createObjectiveStatusMark } from './objective-status-mark.js';
import { factoryConsoleOffset } from '../../story/factory-shutdown.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
export function buildFactoryLine(root, index) {
  root.name = 'factory-line-' + index;
  const metal = material('#626b70', { metalness: 0.6 }),
    dark = material('#27353c'),
    lamp = material('#f89b45', { emissive: '#f57b25', emissiveIntensity: 1.2 }),
    screen = material('#68d9ed', { emissive: '#3598c5', emissiveIntensity: 0.8 });
  const belt = box(root, dark, [2.7, 0.65, 5], [0, 0.33, -3.1]),
    housing = box(root, metal, [4.6, 3.8, 1.5], [0, 1.9, -6]);
  box(root, dark, [2.8, 2.7, 0.12], [0, 1.8, -5.2]);
  const walls = [];
  for (const side of [-1, 1]) {
    walls.push(box(root, metal, [0.45, 3.5, 5], [side * 1.65, 1.75, -3.1]));
    box(root, lamp, [0.12, 0.2, 4.8], [side * 1.4, 2.8, -3]);
  }
  for (let i = 0; i < 10; i++) box(root, metal, [2.5, 0.05, 0.12], [0, 0.69, -5.2 + i * 0.48]);
  box(root, metal, [1.2, 1.2, 0.65], [factoryConsoleOffset.x, 0.6, 0]);
  const panel = box(
    root,
    screen,
    [1, 0.55, 0.1],
    [factoryConsoleOffset.x, 1.3, factoryConsoleOffset.z]
  );
  panel.rotation.x = -0.3;
  const completeMark = createObjectiveStatusMark(root, [
    factoryConsoleOffset.x,
    2.1,
    factoryConsoleOffset.z,
  ]);
  const arm = new THREE.Group();
  arm.position.set(-1.6, 3.1, -3.8);
  root.add(arm);
  box(arm, metal, [0.22, 0.25, 2], [0, 0, 1]);
  box(arm, lamp, [0.2, 0.5, 0.2], [0, -0.25, 2]);
  const shell = new THREE.Group();
  root.add(shell);
  shell.rotation.y = Math.PI;
  const tan = material('#c6b49a');
  box(shell, tan, [0.42, 0.65, 0.28], [0, 1.1, 0]);
  box(shell, tan, [0.23, 0.34, 0.5], [0, 1.63, -0.1]);
  for (const side of [-1, 1]) {
    box(shell, tan, [0.1, 0.6, 0.12], [side * 0.28, 1.05, 0]);
    box(shell, tan, [0.12, 0.65, 0.14], [side * 0.13, 0.47, 0]);
  }
  const label = mesh(new THREE.TorusGeometry(0.65, 0.06, 6, 20), screen, root, 0, 4.3, -6);
  const solids = [belt, housing, ...walls];
  for (const solid of solids) solid.userData.dynamic = true;
  label.userData.dynamic = true;
  consolidateRig(root);
  let clock = 0;
  return {
    root,
    solids,
    colliders: [
      { x: root.position.x, z: root.position.z - 3.1, w: 1.4, d: 2.5, h: 0.7 },
      { x: root.position.x, z: root.position.z - 6, w: 2.3, d: 0.75, h: 3.8 },
      ...[-1, 1].map((side) => ({
        x: root.position.x + side * 1.65,
        z: root.position.z - 3.1,
        w: 0.23,
        d: 2.5,
        h: 3.5,
      })),
    ],
    update(dt, offline) {
      completeMark.visible = offline;
      if (!offline) clock += dt;
      shell.position.set(0, 0.72, -4.8 + (clock % 4) * 0.8);
      arm.rotation.y = offline ? -0.8 : Math.sin(clock * 2) * 0.35;
      lamp.color.set(offline ? '#6ebda0' : '#f89b45');
      lamp.emissive.set(offline ? '#2c6b55' : '#f57b25');
      lamp.emissiveIntensity = offline ? 0.25 : 0.8 + 0.4 * Math.sin(clock * 8);
      label.rotation.z = offline ? 0 : clock * 0.4;
      screen.color.set(offline ? '#6ec69f' : '#68d9ed');
    },
  };
}
