import { material, box } from '../../world/geometry/frontlines-primitives.js';
export const badBatchNames = ['Hunter', 'Wrecker', 'Tech', 'Crosshair'];
export function dressBadBatchMember(actor, index) {
  actor.name = badBatchNames[index];
  actor.root.name = actor.name;
  actor.root.traverse((o) => {
    if (!o.material?.color) return;
    const color = o.material.color.getHexString();
    if (['e3e6df', 'e4dfce', 'd9dedb'].includes(color))
      o.material.color.set(index === 1 ? '#4c5056' : '#4a515b');
    if (color === '3c6e9e') o.material.color.set('#9d3939');
  });
  if (index === 0) box(actor.head, material('#9d3939'), [0.53, 0.045, 0.04], [0, 0.14, -0.31]);
  if (index === 1) actor.body.scale.set(1.2, 1.08, 1.2);
  if (index === 2) {
    box(actor.head, material('#a6d5e5'), [0.45, 0.09, 0.05], [0, 0.04, -0.35]);
    box(actor.body, material('#4a515b'), [0.45, 0.5, 0.25], [0, 1.6, 0.3]);
  }
  if (index === 3) box(actor.weapon, material('#4a515b'), [0.055, 0.055, 1.3], [0, 0, -0.6]);
  return actor;
}
