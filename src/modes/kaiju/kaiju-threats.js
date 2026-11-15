import { canSaberGuard } from '../../characters/runtime/hero-guard.js';
import { shockwaveRadius, shockwaveHalfWidth } from './kaiju-shockwaves.js';
import { THREE, mesh } from '../../world/geometry/frontlines-primitives.js';
const lineMaterial = (color) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    toneMapped: false,
  });
const defaultTools = { THREE, mesh };
function createEdge(parent, a, b, color, width, tools) {
  const { THREE, mesh } = tools;
  const delta = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z),
    length = delta.length();
  if (length < 0.001) return;
  const m = mesh(
    new THREE.CylinderGeometry(width, width, length, 5),
    lineMaterial(color),
    parent,
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    (a.z + b.z) / 2
  );
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  m.name = 'attack-boundary';
  m.castShadow = false;
  m.receiveShadow = false;
}
function createArc(parent, h, r, color, width, start, span, tools) {
  const { THREE, mesh } = tools;
  if (r < 0.1) return;
  const m = mesh(
    new THREE.TorusGeometry(r, width, 5, 80, span),
    lineMaterial(color),
    parent,
    h.x,
    0.12,
    h.z
  );
  // Author arc directly in XZ so the simulation's atan2(x,z) bearing cannot be mirrored.
  const positions = m.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      y = positions.getY(i),
      z = positions.getZ(i);
    positions.setXYZ(
      i,
      Math.sin(start) * x + Math.cos(start) * y,
      z,
      Math.cos(start) * x - Math.sin(start) * y
    );
  }
  positions.needsUpdate = true;
  m.geometry.computeBoundingSphere();
  m.name = 'attack-boundary';
  m.castShadow = false;
  m.receiveShadow = false;
}
export function drawKaijuThreat(s, h, parent, tools = defaultTools) {
  const edge = (parent, a, b, color, width = 0.1) => createEdge(parent, a, b, color, width, tools);
  const arc = (parent, h, r, color, width, start = 0, span = Math.PI * 2) =>
    createArc(parent, h, r, color, width, start, span, tools);
  const active = h.age >= h.warning,
    color = active ? '#ff5e4e' : '#ffc65c',
    shadow = '#221b2d';
  const wind = Math.max(0, Math.min(1, h.age / Math.max(0.001, h.warning)));
  if (h.travellingWave) return;
  if (h.shape === 'line') {
    const dx = h.end.x - h.x,
      dz = h.end.z - h.z,
      len = Math.hypot(dx, dz) || 1,
      ox = (-dz / len) * h.radius,
      oz = (dx / len) * h.radius;
    for (const side of [-1, 1]) {
      const a = { x: h.x + side * ox, y: 0.13, z: h.z + side * oz },
        b = { x: h.end.x + side * ox, y: 0.13, z: h.end.z + side * oz };
      edge(parent, a, b, shadow, 0.2);
      edge(parent, { ...a, y: 0.25 }, { ...b, y: 0.25 }, color);
    }
  } else {
    const cone = h.shape === 'cone',
      start = cone ? h.angle - h.spread : 0,
      span = cone ? h.spread * 2 : Math.PI * 2;
    for (const r of [h.radius, ...(h.inner ? [h.inner] : [])]) {
      arc(parent, h, r, shadow, 0.23, start, span);
      arc(parent, { ...h, x: h.x, z: h.z }, r, color, 0.1, start, span);
    }
    if (cone)
      for (const angle of [h.angle - h.spread, h.angle + h.spread]) {
        const a = { x: h.x, y: 0.2, z: h.z },
          b = { x: h.x + Math.sin(angle) * h.radius, y: 0.2, z: h.z + Math.cos(angle) * h.radius };
        edge(parent, a, b, shadow, 0.2);
        edge(parent, { ...a, y: 0.3 }, { ...b, y: 0.3 }, color);
        const height = Math.min(14, Math.max(4, s.beast.height * 0.6));
        edge(parent, { x: a.x, y: height, z: a.z }, { x: b.x, y: 3, z: b.z }, color, 0.1);
        for (const f of [0.35, 0.65, 1]) {
          const x = a.x + (b.x - a.x) * f,
            z = a.z + (b.z - a.z) * f;
          edge(parent, { x, y: 0.2, z }, { x, y: height * (1 - f) + 3, z }, color, 0.055);
        }
      }
  }
  // Closing vertical chevrons indicate time-to-impact without filling the entire floor.
  if (!active) {
    const x = h.end ? (h.x + h.end.x) / 2 : h.x,
      z = h.end ? (h.z + h.end.z) / 2 : h.z;
    for (const side of [-1, 1]) {
      const a = { x: x + side * (0.6 + 1 - wind), y: 0.7 + (1 - wind) * 2, z },
        b = { x, y: 0.4 + (1 - wind) * 2, z };
      edge(parent, a, b, color, 0.085);
    }
  }
}
function threatDistance(h, p) {
  const dx = p.x - h.x,
    dz = p.z - h.z,
    d = Math.hypot(dx, dz);
  if (h.shape === 'line' && h.end) {
    const x = h.end.x - h.x,
      z = h.end.z - h.z;
    const t = Math.max(0, Math.min(1, (dx * x + dz * z) / Math.max(0.001, x * x + z * z)));
    return Math.max(0, Math.hypot(dx - x * t, dz - z * t) - h.radius);
  }
  if (h.shape === 'cone') {
    const difference = Math.abs(
      Math.atan2(Math.sin(Math.atan2(dx, dz) - h.angle), Math.cos(Math.atan2(dx, dz) - h.angle))
    );
    return Math.max(
      0,
      d - h.radius,
      d * Math.sin(Math.min(Math.PI / 2, Math.max(0, difference - h.spread)))
    );
  }
  return Math.max(0, d - h.radius, (h.inner || 0) - d);
}
export function kaijuAttackReadout(s) {
  const player = s.player || { x: 0, z: 0 };
  const hazards = s.hazards
    .filter((h) => h.age < h.warning + h.duration)
    .map((h) => {
      const d = Math.hypot(player.x - h.x, player.z - h.z);
      if (h.travellingWave && shockwaveRadius(h) > d + shockwaveHalfWidth) return null;
      const remaining = h.travellingWave
        ? Math.max(
            0,
            h.warning +
              Math.max(
                0,
                Math.min(1, (d - (h.inner || 0)) / Math.max(0.001, h.radius - (h.inner || 0)))
              ) *
                h.duration -
              h.age
          )
        : Math.max(0, h.warning - h.age);
      const distance = threatDistance(h, player);
      return { h, remaining, distance, relevance: distance <= 0.65 ? 0 : distance < 8 ? 1 : 2 };
    })
    .filter(Boolean)
    .sort(
      (a, b) => a.relevance - b.relevance || a.remaining - b.remaining || a.distance - b.distance
    );
  if (!hazards.length) return null;
  const { h, remaining } = hazards[0],
    active = remaining === 0;
  const dodge = h.jumpable
    ? 'JUMP the ground impact'
    : h.shape === 'cone'
      ? 'DODGE SIDEWAYS out of the fan'
      : h.shape === 'line'
        ? 'MOVE OFF the marked lane'
        : 'MOVE OUT of the marked area';
  return {
    name: (h.attackName || s.attack?.name || 'attack').replaceAll('-', ' ').toUpperCase(),
    remaining,
    active,
    counter:
      h.parryable &&
      canSaberGuard(s.config?.[s.beast?.phases?.[s.phase]?.role], s.player?.blasterMode)
        ? `${dodge} · or timed saber guard`
        : dodge,
    progress: Math.min(1, h.age / Math.max(0.001, h.warning)),
  };
}
