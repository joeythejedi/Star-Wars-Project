import { THREE } from '../../world/geometry/frontlines-primitives.js';

// BoxGeometry already has three distinct face normals at each corner. Move
// those vertices apart and bridge them, reusing the 24 vertices, original
// UVs and axial normals. The broad faces stay flat while highlights roll
// around the bevel. Build the topology only once for all actors.
function beveledIndices() {
  const unit = new THREE.BoxGeometry();
  const { position, normal } = unit.attributes;
  const corners = Array.from({ length: 8 }, () => []);
  const points = [];
  const indices = Array.from(unit.index.array);
  for (let i = 0; i < position.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(position, i);
    const n = new THREE.Vector3().fromBufferAttribute(normal, i);
    const corner = (p.x > 0 ? 1 : 0) | (p.y > 0 ? 2 : 0) | (p.z > 0 ? 4 : 0);
    const axis = n.x ? 0 : n.y ? 1 : 2;
    corners[corner][axis] = i;
    points.push(p.addScaledVector(n, 0.1));
  }
  function triangle(a, b, c) {
    const ab = points[b].clone().sub(points[a]);
    const ac = points[c].clone().sub(points[a]);
    if (ab.cross(ac).dot(points[a]) > 0) indices.push(a, b, c);
    else indices.push(a, c, b);
  }
  corners.forEach((corner, i) => {
    triangle(...corner);
    for (let axis = 0; axis < 3; axis++) {
      const bit = 1 << axis;
      if (i & bit) continue;
      const other = corners[i | bit];
      const a = (axis + 1) % 3,
        b = (axis + 2) % 3;
      triangle(corner[a], corner[b], other[a]);
      triangle(other[a], corner[b], other[b]);
    }
  });
  unit.dispose();
  return indices;
}
const bevel = beveledIndices();

export function softenActorPart(part) {
  const g = part.geometry,
    m = part.material;
  if (
    !part.isMesh ||
    !m?.isMeshStandardMaterial ||
    m.transparent ||
    part.userData.dynamic ||
    g.attributes.position?.version
  )
    return;
  if (g.type === 'CylinderGeometry') return bevelRims(g);
  if (g.type !== 'BoxGeometry' || g.index?.count !== 36) return;
  const { width, height, depth } = g.parameters;
  const small = Math.min(width, height, depth),
    large = Math.max(width, height, depth);
  if (small < 0.028 || large < 0.105) return;
  const cut = Math.min(small * 0.18, large * 0.06, 0.065);
  const { position, normal } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    for (let axis = 0; axis < 3; axis++) {
      if (normal.getComponent(i, axis)) continue;
      const v = position.getComponent(i, axis);
      position.setComponent(i, axis, v - Math.sign(v) * cut);
    }
  }
  position.needsUpdate = true;
  g.clearGroups();
  g.setIndex(bevel);
}

// Closed cylinders duplicate the two perimeter rings for the cap normals.
// Inset the caps and shorten the wall, leaving open cloth and cones alone.
function bevelRims(g) {
  const {
    height,
    radiusTop,
    radiusBottom,
    radialSegments: n,
    heightSegments,
    thetaLength,
  } = g.parameters;
  const radius = Math.min(radiusTop, radiusBottom);
  if (
    height < 0.1 ||
    radius < 0.095 ||
    heightSegments !== 1 ||
    thetaLength !== 2 * Math.PI ||
    g.groups.length !== 3
  )
    return;
  const edge = Math.min(height * 0.13, radius * 0.14, 0.032);
  const indices = Array.from(g.index.array);
  const p = g.attributes.position;
  for (const end of [0, 1]) {
    const wall = end * (n + 1);
    const cap = indices[g.groups[end + 1].start + end];
    const scale = 1 - edge / (end ? radiusBottom : radiusTop);
    for (let j = 0; j <= n; j++) {
      const a = wall + j,
        b = cap + j;
      p.setY(a, p.getY(a) + (end ? edge : -edge));
      p.setXYZ(b, p.getX(b) * scale, p.getY(b), p.getZ(b) * scale);
      if (j === n) break;
      if (end) indices.push(a, b, a + 1, a + 1, b, b + 1);
      else indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  p.needsUpdate = true;
  g.clearGroups();
  g.setIndex(indices);
}
