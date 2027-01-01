import { THREE, mesh } from '../../world/geometry/frontlines-primitives.js';

// Cross sections run from bottom to top. Smaller powers square off the sides.
// Each row gives height, half width, half depth, centre Z and optional front dip.
export function shell(parent, surface, position, rows, power = 0.75, sides = 16) {
  const vertices = [],
    uv = [],
    indices = [];
  const round = (v) => Math.sign(v) * Math.pow(Math.abs(v), power);
  rows.forEach(([y, w, d, z = 0, dip = 0], row) => {
    for (let i = 0; i <= sides; i++) {
      const a = ((i % sides) * 2 * Math.PI) / sides;
      vertices.push(
        round(Math.sin(a)) * w,
        y - dip * Math.max(0, Math.cos(a)),
        z - round(Math.cos(a)) * d
      );
      uv.push(i / sides, row / (rows.length - 1));
      if (row && i < sides) {
        const upper = row * (sides + 1) + i,
          lower = upper - sides - 1;
        indices.push(lower, upper, lower + 1, lower + 1, upper, upper + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  smoothRings(g, sides);
  return mesh(g, surface, parent, ...position);
}

// Keep the UV seam, but shade both copies of each seam vertex together.
function smoothRings(geometry, sides) {
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  const first = new THREE.Vector3(),
    last = new THREE.Vector3();
  for (let i = 0; i < normals.count; i += sides + 1) {
    first
      .fromBufferAttribute(normals, i)
      .add(last.fromBufferAttribute(normals, i + sides))
      .normalize();
    first.toArray(normals.array, i * 3);
    first.toArray(normals.array, (i + sides) * 3);
  }
}

export function sweep(parent, surface, points, startRadius, endRadius, steps = 10, sides = 8) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(path, steps, 1, sides, false);
  const positions = g.attributes.position,
    point = new THREE.Vector3(),
    center = new THREE.Vector3();
  for (let row = 0; row <= steps; row++) {
    const t = row / steps;
    path.getPointAt(t, center);
    for (let i = 0; i <= sides; i++) {
      const j = row * (sides + 1) + i;
      point
        .fromBufferAttribute(positions, j)
        .sub(center)
        .multiplyScalar(THREE.MathUtils.lerp(startRadius, endRadius, t))
        .add(center);
      positions.setXYZ(j, point.x, point.y, point.z);
    }
  }
  smoothRings(g, sides);
  return mesh(g, surface, parent);
}

export function plate(parent, surface, position, outline, depth, bevel = 0.009) {
  const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
  });
  g.translate(0, 0, -depth / 2);
  return mesh(g, surface, parent, ...position);
}
