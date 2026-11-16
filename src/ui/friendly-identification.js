import { THREE } from '../world/geometry/frontlines-primitives.js';
export function identifyFriendly(unit, name = unit.name || 'Friendly', { health = false } = {}) {
  if (unit.friendlyTag) return unit.friendlyTag;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const context = canvas.getContext('2d'),
    texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.name = 'friendly-identification';
  sprite.scale.set(1.55, 0.29, 1);
  sprite.position.y = 2.65;
  sprite.userData.noCombat = true;
  unit.root.add(sprite);
  let previous = '';
  const tag = {
    sprite,
    dispose() {
      texture.dispose();
      material.dispose();
      sprite.removeFromParent();
      unit.friendlyTag = null;
    },
    update(position) {
      const text = (unit.down ? 'REVIVE · ' : 'ALLY · ') + name;
      const identity = health ? `${text}|${Math.ceil(unit.hp)}|${unit.maxHp}` : text;
      if (identity !== previous) {
        previous = identity;
        context.clearRect(0, 0, 512, 96);
        context.fillStyle = '#102b3be8';
        context.fillRect(0, 0, 512, 96);
        context.fillStyle = '#9aebdf';
        context.beginPath();
        context.moveTo(12, 48);
        context.lineTo(32, 18);
        context.lineTo(52, 48);
        context.lineTo(32, 78);
        context.closePath();
        context.fill();
        context.font = '600 31px system-ui';
        context.fillStyle = '#efffff';
        context.fillText(text, 68, health ? 43 : 60);
        if (health) {
          const fraction = Math.max(0, Math.min(1, unit.hp / unit.maxHp));
          context.fillStyle = '#263d48';
          context.fillRect(68, 62, 410, 16);
          context.fillStyle = fraction < 0.3 ? '#ef947c' : '#91d5ac';
          context.fillRect(68, 62, 410 * fraction, 16);
        }
        texture.needsUpdate = true;
      }
      sprite.position.y = unit.down ? 1 : 2.65;
      const distance = position ? unit.root.position.distanceTo(position) : 0;
      sprite.visible = !unit.dead && distance < 30;
      material.opacity = Math.min(1, Math.max(0, (30 - distance) / 10));
    },
  };
  unit.friendlyTag = tag;
  tag.update();
  return tag;
}
