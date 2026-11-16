import { THREE, material, box, mesh } from '../../world/geometry/frontlines-primitives.js';
export function dressGrappleHunter(enemy) {
  const metal = material('#444c51'),
    copper = material('#b18b69');
  const arm = enemy.arms?.[1] || enemy.body;
  enemy.grappleMount = box(arm, metal, [0.22, 0.28, 0.5], [0, -0.2, -0.15]);
  mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10),
    copper,
    enemy.body,
    0.38,
    1.45,
    0.34
  ).rotation.z = Math.PI / 2;
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1, 6),
    new THREE.MeshBasicMaterial({ color: '#35414c' })
  );
  const tracer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 1, 6),
    new THREE.MeshBasicMaterial({ color: '#ffb169' })
  );
  tracer.position.x = 0.04;
  cable.add(tracer);
  cable.name = 'hunter-grapple-cable';
  cable.visible = false;
  cable.frustumCulled = false;
  cable.traverse((o) => {
    o.userData.dynamic = true;
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
  });
  cable.userData.start = new THREE.Vector3(0.4, 1.7, -0.25);
  cable.userData.end = new THREE.Vector3();
  cable.userData.delta = new THREE.Vector3();
  cable.userData.up = new THREE.Vector3(0, 1, 0);
  enemy.root.add(cable);
  enemy.grappleCable = cable;
}
export function poseHunterGrapple(enemy) {
  const cable = enemy.grappleCable,
    target = enemy.castTarget;
  if (!cable) return;
  cable.visible =
    !enemy.dead && !!enemy.grappleCast && !!target && (enemy.castTime > 0 || enemy.grappleTime > 0);
  if (!cable.visible) return;
  const dx = target.x - enemy.root.position.x,
    dz = target.z - enemy.root.position.z,
    yaw = enemy.root.rotation.y;
  const { start, end, delta, up } = cable.userData;
  if (enemy.grappleMount) {
    enemy.grappleMount.getWorldPosition(start);
    enemy.root.worldToLocal(start);
  }
  end.set(
    Math.cos(yaw) * dx - Math.sin(yaw) * dz,
    target.y - enemy.root.position.y,
    Math.sin(yaw) * dx + Math.cos(yaw) * dz
  );
  delta.copy(end).sub(start);
  const length = Math.max(0.001, delta.length());
  cable.position.copy(start).add(end).multiplyScalar(0.5);
  cable.quaternion.setFromUnitVectors(up, delta.normalize());
  cable.scale.set(1, length, 1);
  cable.children[0].material.color.set(enemy.grappleTime > 0 ? '#ffe0a6' : '#ffb169');
}
