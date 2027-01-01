import { THREE } from './frontlines-primitives.js';
// Overlapping, uneven boughs share one draw call per crown so the camera
// can fade the entire tree as a unit when a duel moves behind it.
export function evergreen(seed) {
  const positions = [],
    colors = [];
  // Separate tapering boughs break the straight silhouette of a cone.
  // A dark core keeps the crown dense even when viewed from above.
  const leaf = (point, light) => {
    positions.push(...point);
    colors.push(light, light, light * 0.87);
  };
  for (let tier = 0; tier < 9; tier++) {
    const y = -0.4 + tier * 0.115;
    const radius = 1 - tier * 0.103;
    const count = 12 - Math.floor(tier * 0.65);
    for (let j = 0; j < count; j++) {
      const a = (j * Math.PI * 2) / count + tier * 0.83;
      const variance = Math.sin(18 * j + 41 * tier + seed);
      const length = radius * (0.9 + 0.24 * variance);
      const light = 0.65 + tier * 0.047 + variance * 0.16;
      function point(r, angle, h) {
        return [r * Math.sin(angle), y + h, r * Math.cos(angle)];
      }
      const top = point(0, 0, 0.25);
      const end = point(length, a, -0.06 + variance * 0.054);
      const left = point(0.64 * length, a - 0.48, 0.056),
        right = point(0.68 * length, a + 0.46, 0.039);
      const center = point(0.52 * length, a, 0.121);
      for (const [from, to] of [
        [top, left],
        [left, end],
        [end, right],
        [right, top],
      ]) {
        leaf(from, light * 0.62);
        leaf(to, light * 0.84);
        leaf(center, light * 1.18);
        leaf(to, light * 0.4);
        leaf(from, light * 0.45);
        leaf(point(0, 0, 0), light * 0.21);
      }
    }
  }
  const tree = new THREE.BufferGeometry();
  tree.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tree.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  tree.computeVertexNormals();
  return tree;
}

// One crossed tuft repeated around the clearing. Dark roots and bent tips
// give blades a readable silhouette without transparency or per-blade meshes.
export function grassTuft() {
  const vertices = [],
    colors = [];
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4,
      x = Math.sin(angle),
      z = Math.cos(angle);
    const r = 0.06 + 0.055 * (i % 5);
    const baseX = x * r,
      baseZ = z * r;
    vertices.push(
      baseX - z * 0.034,
      0,
      baseZ + x * 0.034,
      baseX + z * 0.034,
      0,
      baseZ - x * 0.034,
      baseX * 2.1,
      0.4 + 0.08 * (i % 6),
      baseZ * 2.1
    );
    colors.push(0.23, 0.26, 0.19, 0.28, 0.31, 0.24, 1.6, 1.35, 0.88);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape;
}

// Anchor each blade at its root. The phase depends on the world position
// of the clump, so gusts cross a field rather than moving it in lockstep.
export function swayGrass(layer) {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const clock = { value: 0 };
  layer.onBeforeRender = () => {
    clock.value = performance.now() * 0.001;
  };
  layer.material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = clock;
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 anchor=instanceMatrix[3].xz;
      float gust=sin(.38*anchor.x+.21*anchor.y-windTime*1.8)+.48*sin(.91*anchor.y+windTime*2.8);
      transformed.xz+=vec2(.24,.09)*gust*position.y*position.y;
    `
      );
  };
}

export function palmCrown() {
  const vertices = [],
    colors = [];
  const add = (p, t) => {
    vertices.push(...p);
    colors.push(0.38 + 0.6 * t, 0.44 + 0.64 * t, 0.29 + 0.28 * t);
  };
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      s = Math.sin(a),
      c = Math.cos(a);
    const length = 3.7 + (i % 5) * 0.7;
    function leaf(t, side) {
      const w = Math.sin(t * Math.PI) * side * (0.74 + 0.19 * Math.sin(45 * t + i));
      const r = length * t;
      return [
        s * r + c * w,
        t * (5 + (i % 4)) - t * t * (6.4 + (i % 3)) - Math.abs(w) * 0.52,
        c * r - s * w,
      ];
    }
    for (let j = 0; j < 8; j++) {
      const t = j / 8,
        u = (j + 1) / 8;
      for (const side of [-1, 1]) {
        add(leaf(t, 0), t);
        add(leaf(t, side), t * 0.7);
        add(leaf(u, 0), u);
        add(leaf(u, 0), u);
        add(leaf(t, side), t * 0.7);
        add(leaf(u, side), u * 0.7);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
