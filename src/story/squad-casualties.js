import { THREE, mesh } from '../world/geometry/frontlines-primitives.js';

export const squadRules = {
  easy: { count: 3, health: 1, damage: 1 },
  medium: { count: 2, health: 0.85, damage: 0.85 },
  hard: { count: 1, health: 0.7, damage: 0.7 },
  nightmare: { count: 1, health: 0.5, damage: 0.5 },
};
export function casualtyMarker(unit) {
  const surface = new THREE.MeshBasicMaterial({
    color: '#6fdc83',
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = mesh(new THREE.RingGeometry(0.65, 0.82, 48), surface, unit.root, 0, 0.09, 0);
  ring.rotation.x = -Math.PI / 2;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const texture = new THREE.CanvasTexture(canvas);
  const label = mesh(
    new THREE.PlaneGeometry(1.25, 0.625),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    unit.root,
    0,
    1.6,
    0
  );
  label.onBeforeRender = (_renderer, _scene, camera) => {
    label.quaternion.copy(unit.root.quaternion).invert().multiply(camera.quaternion);
  };
  for (const part of [ring, label]) {
    part.userData.dynamic = true;
    part.userData.noCombatCollision = true;
    part.userData.noMovementCollision = true;
  }
  let last = '';
  return {
    update() {
      ring.visible = label.visible = unit.down && !unit.dead;
      if (!ring.visible) return;
      const fraction = Math.max(0, Math.min(1, unit.bleedout / 5));
      surface.color.setHSL(fraction * 0.33, 0.85, 0.58);
      ring.geometry.setDrawRange(0, Math.max(1, Math.ceil(fraction * 48)) * 6);
      const text = unit.reviving
        ? `${Math.max(0, 2.5 - unit.reviveProgress).toFixed(1)}s +`
        : `${unit.bleedout.toFixed(1)}s`;
      const color = '#' + surface.color.getHexString();
      if (last === text + color) return;
      last = text + color;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 128, 64);
      ctx.fillStyle = '#0b1725dd';
      ctx.fillRect(0, 10, 128, 44);
      ctx.font = 'bold 30px Arial';
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.fillText(text, 64, 43);
      texture.needsUpdate = true;
    },
  };
}
