import { THREE, mesh } from '../../world/geometry/frontlines-primitives.js';
export function drawWalkerAttack(s, h, parent, tools = { THREE, mesh }) {
  const { THREE, mesh } = tools;
  if (s.beast.id !== 'atst' || !h.walker || h.attackName === 'atst-stomp') return false;
  const side = h.barrel || 1,
    cannon = h.attackName === 'atst-cannon',
    lateral = cannon ? side * 0.8 : 2.65,
    forward = cannon ? 3.7 : 0.75,
    yaw = s.bossYaw,
    from = new THREE.Vector3(
      s.boss.x + lateral * Math.cos(yaw) + forward * Math.sin(yaw),
      cannon ? 7 : 7.45,
      s.boss.z - lateral * Math.sin(yaw) + forward * Math.cos(yaw)
    ),
    to = new THREE.Vector3(h.end?.x ?? h.x, 0.6, h.end?.z ?? h.z);
  const progress = Math.max(0, Math.min(1, h.age / h.warning)),
    active = h.age >= h.warning;
  const glow = new THREE.MeshBasicMaterial({
    color: active ? '#fff2b4' : '#ff543d',
    transparent: true,
    opacity: active ? 0.9 : 0.25 + 0.6 * progress,
    depthWrite: false,
  });
  if (h.attackName === 'atst-cannon') {
    const charge = mesh(
      new THREE.SphereGeometry(0.1 + progress * 0.2, 8, 6),
      glow,
      parent,
      ...from.toArray()
    );
    charge.name = 'atst-cannon-charge';
    const along = Math.max(0, Math.min(1, (progress - 0.75) / 0.25)),
      head = from.clone().lerp(to, along),
      tail = from.clone().lerp(to, Math.max(0, along - 0.12)),
      delta = head.clone().sub(tail);
    const bolt = mesh(
      new THREE.CylinderGeometry(0.075, 0.1, Math.max(0.02, delta.length()), 8),
      glow,
      parent
    );
    bolt.position.copy(head.add(tail).multiplyScalar(0.5));
    bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    bolt.visible = progress > 0.75;
  } else {
    const point = from.clone().lerp(to, progress);
    point.y += Math.sin(progress * Math.PI) * 8;
    const shell = mesh(new THREE.SphereGeometry(0.32, 10, 8), glow, parent, ...point.toArray());
    shell.name = 'atst-grenade-shell';
    mesh(
      new THREE.TorusGeometry(0.34, 0.04, 6, 12),
      new THREE.MeshBasicMaterial({ color: '#59676f' }),
      shell
    );
  }
  const blast = mesh(new THREE.SphereGeometry(1, 12, 8), glow, parent, ...to.toArray());
  blast.visible = active;
  blast.scale.setScalar(Math.max(0.1, h.radius * Math.max(0, 1 - (h.age - h.warning) / 0.45)));
  return true;
}
