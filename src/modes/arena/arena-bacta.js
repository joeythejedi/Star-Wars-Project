import { THREE } from '../../world/geometry/frontlines-primitives.js';

// One reusable pickup. It survives wave transitions but never follows a restarted run.
export function createBactaDrop(scene, floorAt, blocked) {
  const marker = new THREE.Group();
  const glow = new THREE.MeshBasicMaterial({ color: 0x75ffbc });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 6, 32), glow);
  ring.rotation.x = Math.PI / 2;
  marker.add(ring);
  const cross = new THREE.Group();
  const bar = new THREE.BoxGeometry(0.22, 0.83, 0.22);
  for (const angle of [0, Math.PI / 2]) {
    const arm = new THREE.Mesh(bar, glow);
    arm.rotation.z = angle;
    cross.add(arm);
  }
  marker.add(cross);
  marker.visible = false;
  scene.add(marker);
  let life = 0;
  return {
    reset() {
      marker.visible = false;
    },
    offer({ x, z }) {
      if (marker.visible || Math.random() >= 0.06) return;
      const y = floorAt(x, z, 0.5);
      if (y === null || blocked(x, z, 0.45, y)) return;
      marker.position.set(x, y + 0.12, z);
      marker.visible = true;
      life = 20;
    },
    collect(dt, player, injured) {
      if (!marker.visible) return false;
      life -= dt;
      cross.position.y = 1 + 0.12 * Math.sin(life * 4);
      cross.rotation.y += dt * 2;
      const taken = injured && marker.position.distanceToSquared(player) < 3.24;
      if (life <= 0 || taken) marker.visible = false;
      return taken;
    },
  };
}
