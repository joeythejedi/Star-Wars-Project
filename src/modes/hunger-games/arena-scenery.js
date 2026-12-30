import { THREE, material } from '../../world/geometry/frontlines-primitives.js';
import { skylight } from '../../world/environment/skylight.js';
import { surfaceFinish } from '../../world/environment/surface-finish.js';

const zenith = {
  forest: '#286099',
  ice: '#3979ab',
  canyon: '#894538',
  ruins: '#296672',
  port: '#100f2c',
  forge: '#230f21',
};
// Overlapping, uneven boughs share one draw call per crown so the camera
// can fade the entire tree as a unit when a duel moves behind it.
export function evergreen(seed) {
  const positions = [],
    colors = [];
  for (let tier = 0; tier < 6; tier++) {
    const y = -0.43 + tier * 0.15;
    const radius = 1 - tier * 0.138;
    const apex = [0, y + 0.46, 0];
    const tips = [];
    for (let j = 0; j < 20; j++) {
      const angle = (j * Math.PI) / 10 + tier * 0.45;
      const variance = Math.sin(j * 32 + tier * 47 + seed);
      const r = radius * (j % 2 ? 0.66 : 1.08 + variance * 0.14);
      tips.push([
        r * Math.sin(angle),
        y + (j % 2 ? 0.05 : -0.045 + variance * 0.065),
        r * Math.cos(angle),
      ]);
    }
    for (let j = 0; j < 20; j++) {
      const a = tips[j],
        b = tips[(j + 1) % 20];
      positions.push(...a, ...b, ...apex, ...b, ...a, 0, y + 0.05, 0);
      for (const light of [0.61, 0.68, 1.1, 0.46, 0.46, 0.25]) {
        const tone = light + tier * 0.05;
        colors.push(tone, tone, tone * 0.95);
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
function grassTuft() {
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

function ridge() {
  const geometry = new THREE.DodecahedronGeometry(0.58, 1);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const taper = 1 - y;
    p.setXYZ(i, x * taper, y + 0.082 * Math.sin(28 * x + 37 * z), z * taper);
  }
  geometry.computeVertexNormals();
  return geometry;
}
export function arenaFloor(location, base) {
  const structure = location === 'port' || location === 'forge';
  const surface = structure
    ? 'deck'
    : ['forest', 'ruins'].includes(location)
      ? 'moss'
      : location === 'ice'
        ? 'gravel'
        : 'stone';
  return surfaceFinish(material(base), surface, 14, 14);
}
export function dressArena(terrain, location, sky) {
  const urban = location === 'port' || location === 'forge';
  const forest = location === 'forest' || location === 'ruins';
  const cold = location === 'ice';
  const upper = new THREE.Color(zenith[location]);
  const horizon = new THREE.Color(sky);
  if (!urban) horizon.lerp(new THREE.Color('#ffdfb4'), 0.33);
  terrain.add(skylight(upper, horizon, urban ? 0.28 : 0.74, urban ? 0 : 1));
  let seed = 831;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const mark = new THREE.Object3D();
  function layers(shape, color, count, place) {
    const layer = new THREE.InstancedMesh(shape, material(color), count);
    if (shape.hasAttribute('color')) layer.material.vertexColors = true;
    layer.receiveShadow = true;
    for (let i = 0; i < count; i++) {
      const a = ((i + rand()) * 2 * Math.PI) / count;
      const radius = 67 + rand() * 25;
      mark.position.set(Math.sin(a) * radius, 0, Math.cos(a) * radius);
      mark.rotation.set(0, a, 0);
      mark.scale.setScalar(1);
      place(mark, i);
      mark.updateMatrix();
      layer.setMatrixAt(i, mark.matrix);
      layer.setColorAt(i, new THREE.Color().setScalar(0.53 + rand() * 0.64));
    }
    terrain.add(layer);
    return layer;
  }
  layers(
    urban ? new THREE.BoxGeometry() : ridge(),
    urban ? '#28243d' : cold ? '#dbeffa' : forest ? '#465963' : '#a75033',
    72,
    (m) => {
      const height = urban ? 8 + rand() * 30 : 6 + rand() * 21;
      m.position.y = height * 0.39;
      m.scale.set(urban ? 4 + rand() * 7 : 23 + rand() * 19, height, urban ? 6 : 21);
      if (!urban) {
        // Leave room between the near slope and the playable boundary.
        m.position.addScaledVector(new THREE.Vector3(m.position.x, 0, m.position.z).normalize(), 9);
        m.rotation.z = (rand() - 0.5) * 0.63;
      }
    }
  );
  if (urban) {
    layers(new THREE.BoxGeometry(), '#ef905e', 140, (m) => {
      m.scale.set(0.23, rand() * 5 + 2, 0.23);
      m.position.multiplyScalar(0.91);
      m.position.y = rand() * 10 + 3;
    });
  }
  if (forest) {
    layers(evergreen(7), '#264445', 190, (m) => {
      m.position.multiplyScalar(0.91);
      m.position.y = 3;
      m.scale.set(2.1 + rand() * 2, 8 + rand() * 8, 3);
    });
    // Low grass only, with the main lanes and all eye lines kept clear.
    const grass = layers(grassTuft(), '#92a955', 3900, (m, i) => {
      const a = i * 2.4,
        r = Math.sqrt(rand()) * 54;
      m.position.set(Math.sin(a) * r, -0.185, Math.cos(a) * r);
      m.rotation.y = rand() * Math.PI * 2;
      const patch =
        0.55 + 0.22 * Math.sin(m.position.x * 0.6) + 0.19 * Math.cos(m.position.z * 0.55);
      m.scale.set(0.6 + rand() * 0.4, (0.19 + rand() * 0.44) * patch, 0.84);
    });
    grass.material.side = THREE.DoubleSide;
  }
  if (!urban)
    layers(
      new THREE.DodecahedronGeometry(1, 0),
      cold ? '#c8e2ef' : forest ? '#635f52' : '#964c2d',
      390,
      (m, i) => {
        const s = 0.05 + rand() ** 3 * 0.45,
          r = 5 + rand() * 49;
        m.position.set(Math.sin(i) * r, -0.13, Math.cos(i) * r);
        m.scale.set(s * 1.45, s * 0.72, s);
      }
    );
}
