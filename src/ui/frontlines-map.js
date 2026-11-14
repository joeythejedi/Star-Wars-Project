import { layout } from './frontlines-layout.js';
import { squadMapMarkers } from '../combat/tactical-intel.js';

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
    ink.strokeStyle = '#39515a';
    ink.lineWidth = 0.5;
    for (let coordinate = 24; coordinate < size; coordinate += 48) {
      ink.beginPath();
      ink.moveTo(coordinate, 0);
      ink.lineTo(coordinate, size);
      ink.moveTo(0, coordinate);
      ink.lineTo(size, coordinate);
      ink.stroke();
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
    update(position, yaw, relays, uplink, mode, complete, hazardMarkers = [], squad = []) {
      context.drawImage(base, 0, 0);
      function dot(x, z, color, radius = 4) {
        const [a, b] = point(x, z);
        context.fillStyle = color;
        context.beginPath();
        context.arc(a, b, radius, 0, Math.PI * 2);
        context.fill();
      }
      function caption(x, z, text, color = '#e8d5a9', offset = -6) {
        if (!expanded) return;
        const [a, b] = point(x, z);
        context.fillStyle = color;
        context.font = '8px Arial';
        context.fillText(
          text,
          Math.min(size - 90, Math.max(3, a + 6)),
          Math.min(size - 5, Math.max(10, b + offset)),
          86
        );
      }
      for (const marker of hazardMarkers) {
        if (!Number.isFinite(marker.x) || !Number.isFinite(marker.z)) continue;
        if (!(marker.radius > 0) || !Number.isFinite(marker.radius)) continue;
        const [a, b] = point(marker.x, marker.z);
        const active = marker.phase === 'active';
        context.save();
        context.strokeStyle = active ? '#ff7566' : '#f9cc70';
        context.lineWidth = active ? 2.2 : 1.5;
        context.setLineDash(active ? [] : [3, 2]);
        context.beginPath();
        context.arc(a, b, marker.radius * 2.4, 0, Math.PI * 2);
        context.stroke();
        context.restore();
      }
      if (mode === 'defence') {
        dot(uplink.position.x, uplink.position.z, '#f5c77c');
        caption(uplink.position.x, uplink.position.z, 'UPLINK');
      } else if (mode !== 'elimination')
        relays.forEach((relay, index) => {
          if (!relay.active) return;
          dot(relay.group.position.x, relay.group.position.z, '#f5c77c');
          caption(relay.group.position.x, relay.group.position.z, `NODE ${index + 1}`);
        });
      for (const [index, feature] of landmarks.entries()) {
        dot(feature.position.x, feature.position.z, '#7ed9df', 2.5);
        // Put landmark names below objective labels and stagger nearby names.
        caption(
          feature.position.x,
          feature.position.z,
          feature.name.slice(0, 24),
          '#b7e7e7',
          8 + (index % 2) * 12
        );
      }
      dot(...layout.exit, complete ? '#8deab6' : '#6f817c', 5);
      caption(...layout.exit, complete ? 'EXTRACT' : 'EXIT LOCKED', '#b4e7c9');
      for (const ally of squadMapMarkers(squad)) {
        dot(ally.x, ally.z, ally.down ? '#ffb27d' : '#c5b5ff', ally.down ? 4 : 3);
        if (ally.down) {
          const [x, z] = point(ally.x, ally.z);
          context.strokeStyle = '#ffb27d';
          context.lineWidth = 1.4;
          context.beginPath();
          context.arc(x, z, 6.5, 0, Math.PI * 2);
          context.stroke();
        }
        caption(ally.x, ally.z, ally.name.slice(0, 16), ally.down ? '#ffd3a8' : '#e1dcff');
      }
      if (expanded) {
        context.fillStyle = '#e4f4f6';
        context.font = 'bold 11px Arial';
        context.fillText('N', size - 17, 14);
        context.beginPath();
        context.moveTo(size - 13, 18);
        context.lineTo(size - 13, 26);
        context.strokeStyle = '#e4f4f6';
        context.lineWidth = 1.5;
        context.stroke();
      }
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
