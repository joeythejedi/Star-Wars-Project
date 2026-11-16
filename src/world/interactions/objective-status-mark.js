import { THREE, material, box } from '../geometry/frontlines-primitives.js';
import { rod } from '../../characters/models/frontlines-models.js';
// A persistent shape supplements colour; it never creates an interaction or collider.
export function createObjectiveStatusMark(parent, position) {
  const root = new THREE.Group();
  root.name = 'objective-complete-mark';
  root.position.set(...position);
  parent.add(root);
  box(root, material('#263b43'), [0.85, 0.6, 0.06], [0, 0, 0]);
  const ink = material('#b5ecd5', { emissive: '#76b99b', emissiveIntensity: 0.25 });
  rod(root, ink, [-0.26, 0, 0.05], [-0.07, -0.15, 0.05], 0.04);
  rod(root, ink, [-0.07, -0.15, 0.05], [0.28, 0.2, 0.05], 0.04);
  root.traverse((o) => {
    o.userData.dynamic = true;
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  root.visible = false;
  return root;
}
