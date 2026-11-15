import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { wornMaterial, consolidateRig } from '../../characters/models/frontlines-models.js';
export const sideRoutePlans = {
  kamino: {
    name: 'Outer maintenance walk',
    spans: [
      [-13.5, 20, 29, 4],
      [-27, 9, 4, 24],
    ],
  },
  mustafar: {
    name: 'Northern refinery crossing',
    spans: [
      [-24, -27.5, 4, 17],
      [-12, -35, 26, 4],
    ],
  },
  anaxes: { name: 'Loading-bay overlook', spans: [] },
};
export function createMapSideRoutes(scene, planet, terrain, obstacles, layout, api = {}) {
  const plan = sideRoutePlans[planet.id];
  if (!plan) return { meshes: [], update() {}, dispose() {} };
  const root = new THREE.Group();
  root.name = 'map-side-route';
  scene.add(root);
  const flip = layout.mirrored ? -1 : 1,
    kamino = planet.id === 'kamino';
  const deck = wornMaterial(kamino ? '#aabfce' : '#655851', kamino ? 0.4 : 0.65),
    metal = material(kamino ? '#d0dfe6' : '#4b4642', { metalness: 0.65 }),
    light = material(kamino ? '#82e9ff' : '#ffc276', {
      emissive: kamino ? '#42aec7' : '#b95c22',
      emissiveIntensity: 1.2,
    }),
    dark = material('#263642');
  const surfaces = plan.spans.map(([x, z, w, d]) => ({
    x: x * flip,
    z,
    w,
    d,
    sideRoute: planet.id,
  }));
  const ownedObstacles = new Set();
  for (const surface of surfaces) terrain.addSurface(surface);
  for (const s of surfaces) {
    box(root, deck, [s.w, 0.5, s.d], [s.x, -0.25, s.z]);
    const alongX = s.w > s.d,
      length = alongX ? s.w : s.d,
      width = alongX ? s.d : s.w;
    for (const side of [-1, 1])
      for (let offset = -length / 2 + 1; offset < length / 2; offset += 2) {
        const x = s.x + (alongX ? offset : (side * width) / 2),
          z = s.z + (alongX ? (side * width) / 2 : offset),
          outX = x + (alongX ? 0 : side * 0.8),
          outZ = z + (alongX ? side * 0.8 : 0);
        if (terrain.floorAt(outX, outZ, 0.1) !== null) continue;
        box(root, metal, alongX ? [1.9, 0.11, 0.1] : [0.1, 0.11, 1.9], [x, 1, z]);
        box(root, metal, [0.08, 1, 0.08], [x, 0.5, z]);
        box(root, light, alongX ? [1.8, 0.035, 0.07] : [0.07, 0.035, 1.8], [x, 0.045, z]);
        const obstacle = {
          x,
          z,
          w: alongX ? 0.97 : 0.08,
          d: alongX ? 0.08 : 0.97,
          minY: 0,
          h: 1.1,
          sideRoute: true,
        };
        obstacles.push(obstacle);
        ownedObstacles.add(obstacle);
      }
  }
  let overlook = null;
  if (planet.id === 'anaxes' && api.vantage)
    for (const [x, z] of [
      [-34, 12],
      [-34, -22],
      [34, 12],
      [34, -22],
      [-34, 0],
      [34, 0],
    ]) {
      overlook = api.addVantage?.(x * flip, z, 5.5);
      if (overlook) break;
    }
  const mover = new THREE.Group();
  mover.userData.noCombatCollision = true;
  root.add(mover);
  let cable = null;
  if (kamino) {
    box(mover, metal, [3, 0.45, 1.5], [0, 0, 0]);
    box(mover, dark, [1.2, 0.5, 0.8], [0.2, 0.45, 0]);
    for (const side of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 12), dark, mover, side * 1.15, -0.3, 0);
      box(mover, light, [0.5, 0.08, 0.5], [side * 1.15, -0.68, 0]);
    }
  } else if (planet.id === 'mustafar') {
    box(root, dark, [30, 0.3, 0.4], [-12 * flip, 12, -35]);
    box(mover, metal, [2.2, 1.5, 1.8], [0, 0, 0]);
    box(mover, light, [1.8, 0.16, 1.85], [0, 0.6, 0]);
    box(mover, dark, [0.09, 5, 0.09], [0, 2.5, 0]);
  } else {
    for (const x of [52, 64]) box(root, metal, [1.2, 12, 1.2], [x * flip, 6, 10]);
    box(root, metal, [14, 0.8, 1.3], [58 * flip, 12, 10]);
    box(mover, dark, [0.35, 0.8, 0.35], [0, 0, 0]);
    mesh(new THREE.TorusGeometry(0.55, 0.12, 7, 16, Math.PI * 1.5), metal, mover, 0, -0.6, 0);
    cable = box(mover, dark, [0.06, 1, 0.06], [0, 2, 0]);
    cable.userData.dynamic = true;
  }
  consolidateRig(root);
  const meshes = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (p.userData.noCombatCollision) return;
    meshes.push(o);
  });
  let clock = 0;
  const update = (dt) => {
    clock += dt;
    if (kamino)
      mover.position.set(
        (-13.5 + Math.sin(clock * 0.22) * 10) * flip,
        -6 + Math.sin(clock * 0.7) * 0.25,
        20
      );
    else if (planet.id === 'mustafar') {
      mover.position.set((-12 + Math.sin(clock * 0.18) * 11) * flip, 7, -35);
      mover.rotation.z = Math.sin(clock * 0.5) * 0.025;
    } else {
      const y = 7 + Math.sin(clock * 0.3) * 2;
      mover.position.set((58 + Math.sin(clock * 0.2) * 4) * flip, y, 10);
      if (cable) {
        cable.scale.y = 12 - y;
        cable.position.y = (12 - y) / 2;
      }
    }
  };
  update(0);
  scene.updateMatrixWorld(true);
  return {
    meshes,
    surfaces,
    overlook,
    name: plan.name,
    update,
    dispose() {
      for (const surface of surfaces) terrain.removeSurface(surface);
      const geometries = new Set(),
        materials = new Set([deck, metal, light, dark]),
        textures = new Set();
      root.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.material) materials.add(o.material);
      });
      geometries.forEach((g) => g.dispose());
      for (const m of materials) {
        for (const t of Object.values(m)) if (t?.isTexture) textures.add(t);
        m.dispose();
      }
      textures.forEach((t) => t.dispose());
      root.removeFromParent();
      for (let i = obstacles.length - 1; i >= 0; i--)
        if (ownedObstacles.has(obstacles[i])) obstacles.splice(i, 1);
    },
  };
}
