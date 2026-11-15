import { THREE } from '../../world/geometry/frontlines-primitives.js';
// One small reusable display per living minion, without altering its model materials.
export function createMinionFeedback() {
  const root = new THREE.Group(),
    bar = new THREE.Group();
  root.name = 'minion-feedback';
  root.add(bar);
  const make = (w, h, color) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthWrite: false })
    );
  const background = make(2.3, 0.25, '#151a22'),
    fill = make(2.2, 0.15, '#f79a63');
  bar.add(background, fill);
  fill.position.z = 0.01;
  const flash = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.47, 16),
    new THREE.MeshBasicMaterial({
      color: '#fff4cd',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  root.add(flash);
  let previous = 50,
    hitTime = 0;
  return {
    root,
    update(minion, player, camera, dt, height = 3) {
      const hit = minion.hp < previous;
      if (hit) hitTime = 0.22;
      else hitTime = Math.max(0, hitTime - dt);
      previous = minion.hp;
      root.position.set(minion.x, 0, minion.z);
      bar.position.y = height;
      bar.quaternion.copy(camera.quaternion);
      const fraction = Math.max(0, Math.min(1, minion.hp / (minion.maxHp || 50)));
      fill.scale.x = fraction;
      fill.position.x = -(1 - fraction) * 1.1;
      fill.material.color.set(hitTime > 0 ? '#ffffff' : '#f79a63');
      root.visible =
        minion.hp > 0 &&
        minion.warning <= 0 &&
        (fraction < 1 || Math.hypot(player.x - minion.x, player.z - minion.z) < 22);
      flash.visible = hitTime > 0;
      flash.position.y = Math.max(1, height * 0.55);
      flash.quaternion.copy(camera.quaternion);
      flash.scale.setScalar(1 + (1 - hitTime / 0.22) * 1.5);
      flash.material.opacity = hitTime / 0.22;
      return { fraction, hit, visible: root.visible };
    },
  };
}
