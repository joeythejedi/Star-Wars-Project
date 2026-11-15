import { THREE } from '../geometry/frontlines-primitives.js';
// Blend decorative joints only; navigation, evacuation and colliders remain authoritative.
export function finishAmbientMotion(actor, dt) {
  const motion = (actor.ambientMotion ||= { joints: null });
  if (!motion.joints) {
    motion.joints = [];
    actor.body.traverse((node) => {
      if (node === actor.body || node.isGroup)
        motion.joints.push({
          node,
          rotation: node.quaternion.clone(),
          target: new THREE.Quaternion(),
          position: node.position.clone(),
        });
    });
  }
  const rate = actor.mood === 'fleeing' ? 18 : 9,
    blend = 1 - Math.exp(-Math.max(0, dt) * rate);
  for (const entry of motion.joints) {
    const { node } = entry;
    entry.target.copy(node.quaternion);
    node.quaternion.copy(entry.rotation).slerp(entry.target, blend);
    node.position.lerpVectors(entry.position, node.position, blend);
    entry.rotation.copy(node.quaternion);
    entry.position.copy(node.position);
  }
}
export function resetAmbientMotion(actor) {
  delete actor.ambientMotion;
}
