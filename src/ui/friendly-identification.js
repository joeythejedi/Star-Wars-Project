import { THREE } from '../world/geometry/frontlines-primitives.js';
export function identifyFriendly(unit, name = unit.name || 'Friendly') {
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
      if (text !== previous) {
        previous = text;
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
        context.fillText(text, 68, 60);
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
