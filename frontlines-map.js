import { layout } from './frontlines-layout.js';

export function createTacticalMap(canvas, terrain, obstacles) {
  const size = 240;
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const base = document.createElement('canvas');
  base.width = base.height = size;
  const ink = base.getContext('2d');
  const point = (x, z) => [(x + 50) * 2.4, (z + 55) * 2.4];
  function refresh() {
    ink.fillStyle = '#080f18';
    ink.fillRect(0, 0, size, size);
    for (let x = -49; x < 49; x += 1)
      for (let z = -54; z < 44; z += 1) {
        if (terrain.floorAt(x, z, 0.2) === null) continue;
        ink.fillStyle = '#293e48';
        const [a, b] = point(x, z);
        ink.fillRect(a, b, 2.5, 2.5);
      }
    ink.fillStyle = '#74817e';
    for (const o of obstacles) {
      if (o.disabled || o.relay || o.uplink || (o.minY || 0) > 3) continue;
      const [x, z] = point(o.x - o.w, o.z - o.d);
      ink.fillRect(x, z, o.w * 4.8, o.d * 4.8);
    }
  }
  refresh();
  let landmarks = [];
  let expanded = false;
  const toggle = () => {
    expanded = !expanded;
    canvas.parentElement.classList.toggle('expanded', expanded);
  };
  return {
    toggle,
    setLandmarks(value) {
      landmarks = value;
    },
    refresh,
    update(position, yaw, relays, uplink, mode, complete) {
      context.drawImage(base, 0, 0);
      function dot(x, z, color, radius = 4) {
        const [a, b] = point(x, z);
        context.fillStyle = color;
        context.beginPath();
        context.arc(a, b, radius, 0, Math.PI * 2);
        context.fill();
      }
      if (mode === 'defence') dot(uplink.position.x, uplink.position.z, '#f5c77c');
      else if (mode !== 'elimination')
        for (const relay of relays)
          if (relay.active) dot(relay.group.position.x, relay.group.position.z, '#f5c77c');
      for (const feature of landmarks) {
        dot(feature.position.x, feature.position.z, '#7ed9df', 2.5);
        if (expanded) {
          const [x, z] = point(feature.position.x, feature.position.z);
          context.fillStyle = '#b7e7e7';
          context.font = '7px Arial';
          context.fillText(feature.name.slice(0, 24), x + 4, z - 4);
        }
      }
      dot(...layout.exit, complete ? '#8deab6' : '#6f817c', 5);
      const [x, z] = point(position.x, position.z);
      context.save();
      context.translate(x, z);
      context.rotate(-yaw);
      context.fillStyle = '#e6faff';
      context.beginPath();
      context.moveTo(0, -7);
      context.lineTo(5, 5);
      context.lineTo(0, 2);
      context.lineTo(-5, 5);
      context.closePath();
      context.fill();
      context.restore();
    },
  };
}
