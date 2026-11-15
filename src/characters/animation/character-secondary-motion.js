import { THREE } from '../../world/geometry/frontlines-primitives.js';
export function markCloth(part, kind = 'cape') {
  part.userData.dynamic = true;
  part.userData.noCombatCollision = true;
  part.userData.noMovementCollision = true;
  part.userData.secondaryCloth = kind;
  part.material.side = THREE.DoubleSide;
  return part;
}
export function updateSecondaryMotion(actor, m) {
  const cloth = (actor.secondaryMotion ||= { parts: null, trail: 0, turn: 0, side: 0, lift: 0 });
  if (!cloth.parts) {
    cloth.parts = [];
    actor.body.traverse((part) => {
      if (!part.userData.secondaryCloth || !part.geometry?.attributes.position) return;
      const position = part.geometry.attributes.position;
      let low = Infinity,
        high = -Infinity;
      for (let i = 0; i < position.count; i++) {
        low = Math.min(low, position.getY(i));
        high = Math.max(high, position.getY(i));
      }
      cloth.parts.push({ part, rest: position.array.slice(), low, high });
    });
  }
  cloth.trail = THREE.MathUtils.damp(
    cloth.trail,
    THREE.MathUtils.clamp(m.forward * 0.026, -0.08, 0.4),
    7,
    m.dt
  );
  cloth.turn = THREE.MathUtils.damp(
    cloth.turn,
    Math.max(-0.22, Math.min(0.22, m.turn * 0.045)),
    5,
    m.dt
  );
  cloth.side = THREE.MathUtils.damp(
    cloth.side,
    THREE.MathUtils.clamp(m.side * 0.022, -0.2, 0.2),
    7,
    m.dt
  );
  cloth.lift = THREE.MathUtils.damp(
    cloth.lift,
    THREE.MathUtils.clamp(-m.vertical * 0.012, -0.1, 0.12),
    7,
    m.dt
  );
  const bodyRotation = actor.body.getWorldQuaternion(new THREE.Quaternion());
  for (const { part, rest, low, high } of cloth.parts) {
    const local = part.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(bodyRotation);
    const positions = part.geometry.attributes.position,
      span = Math.max(0.01, high - low);
    const wind = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      const at = i * 3,
        x = rest[at],
        y = rest[at + 1],
        z = rest[at + 2],
        weight = Math.max(0, Math.min(1, (high - y) / span)),
        fold =
          Math.sin(x * 8 + m.clock * 3.1 + weight * 2) * (0.009 + Math.abs(cloth.trail) * 0.06);
      wind
        .set(cloth.turn - cloth.side, cloth.lift, cloth.trail + fold)
        .applyQuaternion(local)
        .multiplyScalar(weight * weight);
      positions.setXYZ(i, x + wind.x, y + wind.y, z + wind.z);
    }
    positions.needsUpdate = true;
    part.geometry.computeVertexNormals();
    part.geometry.computeBoundingSphere();
  }
}
