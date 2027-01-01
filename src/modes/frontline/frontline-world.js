import { surfaceFinish } from '../../world/environment/surface-finish.js';
import { buildLandmarkWorld } from '../../world/locations/landmark-world.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { frontlineByWorld } from './frontline-content.js';
import { registerScenery } from '../../world/geometry/frontlines-collision.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
import { identifyFriendly } from '../../ui/friendly-identification.js';
export function buildFrontlineWorld(scene, planet, obstacles, layout) {
  const operation = frontlineByWorld(planet.id);
  if (!operation) return false;
  if (operation.landmark)
    return buildLandmarkWorld(scene, planet, obstacles, layout, operation.landmark);
  const root = new THREE.Group();
  root.name = 'frontline-theatre';
  scene.add(root);
  const stone = material(planet.ground),
    dark = material('#35433e'),
    metal = material('#8d9d8f', { metalness: 0.5 });
  const arid = ['desert', 'mesa'].includes(planet.biome);
  surfaceFinish(stone, arid ? 'rock' : 'deck', 2, 2);
  surfaceFinish(metal, 'deck', 1, 2);
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = side * 42,
        z = 29 - i * 18;
      if (planet.biome === 'desert') {
        const rock = mesh(new THREE.DodecahedronGeometry(1, 0), stone, root, x, 3 + (i % 2), z);
        rock.scale.set(5, 7 + (i % 2), 5);
        mesh(new THREE.CylinderGeometry(0.7, 1, 10, 10), metal, root, x - side * 5, 5, z);
      } else if (planet.biome === 'mesa') {
        box(root, stone, [7, 6 + (i % 2), 9], [x, 3, z]);
        box(root, dark, [7.3, 0.4, 9.3], [x, 6.2, z]);
        box(root, metal, [1.5, 2.3, 0.15], [x, 1.2, z + 4.6]);
      } else {
        for (const dx of [-2, 2])
          mesh(new THREE.CylinderGeometry(0.6, 0.8, 9, 12), stone, root, x + dx, 4.5, z);
        box(root, stone, [7, 1, 5], [x, 9, z]);
        box(root, dark, [6, 0.5, 4], [x, 0.25, z]);
      }
    }
  if (planet.biome === 'mesa')
    for (const side of [-1, 1])
      box(root, dark, [3, 0.05, 83], [side * 37, 0.03, -5]).userData.noMovementCollision = true;
  registerScenery(root, obstacles, layout);
  consolidateRig(root);
  return true;
}
export function createFrontlineField(scene, operation, relays, obstacles, side) {
  const roots = [],
    added = [],
    originals = [],
    posts = [],
    steel = material('#718984'),
    dark = material('#293b3b'),
    armor = material(side === 'light' ? '#c3cfbd' : '#9a8e72'),
    blue = new THREE.MeshBasicMaterial({
      color: '#80e6e4',
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
  relays.forEach((r) => {
    originals.push([r.group, r.group.visible]);
    r.group.visible = false;
    const o = obstacles.find(
      (o) =>
        o.relay &&
        Math.abs(o.x - r.group.position.x) < 0.1 &&
        Math.abs(o.z - r.group.position.z) < 0.1
    );
    if (o) {
      originals.push([o, o.disabled, 'disabled']);
      o.disabled = true;
    }
  });
  for (const [i, p] of [operation.post, operation.command].entries()) {
    const root = new THREE.Group();
    root.position.set(p[0], 0, p[1]);
    root.name = 'frontline-command-zone';
    scene.add(root);
    roots.push(root);
    posts.push(root);
    const circle = mesh(new THREE.RingGeometry(5.7, 6, 64), blue, root, 0, 0.04, 0);
    circle.rotation.x = -Math.PI / 2;
    circle.material = blue.clone();
    mesh(new THREE.CylinderGeometry(0.14, 0.2, 6, 10), steel, root, -4, 3, 0);
    const flag = box(root, armor, [2.5, 1.4, 0.06], [-2.75, 2, 0]);
    flag.name = 'frontline-banner';
    box(root, steel, [2, 1.2, 2], [-4, 0.6, 0]);
    const o = { x: p[0] - 4, z: p[1], w: 1, d: 1, h: 1.2 };
    obstacles.push(o);
    added.push(o);
    root.userData.flag = flag;
    root.userData.circle = circle;
    root.userData.secured = i === 0 ? false : null;
  }
  const root = new THREE.Group();
  root.name = 'frontline-supply-carrier';
  scene.add(root);
  roots.push(root);
  box(root, armor, [2.6, 0.95, 4.2], [0, 0.9, 0]);
  box(root, dark, [2.3, 0.25, 3.7], [0, 0.38, 0]);
  box(root, steel, [1.9, 0.55, 1.7], [0, 1.6, -0.9]);
  for (const side of [-1, 1])
    for (const z of [-1.4, 1.4]) {
      const pod = mesh(
        new THREE.CylinderGeometry(0.43, 0.48, 1, 10),
        steel,
        root,
        side * 1.25,
        0.45,
        z
      );
      pod.rotation.z = Math.PI / 2;
      mesh(
        new THREE.TorusGeometry(0.33, 0.045, 6, 16),
        blue,
        root,
        side * 1.78,
        0.45,
        z
      ).rotation.y = Math.PI / 2;
    }
  box(root, dark, [1.2, 0.2, 0.12], [0, 1.6, -1.81]);
  box(root, steel, [0.1, 1.2, 0.1], [0.75, 2, 0.3]);
  const repairLight = mesh(new THREE.SphereGeometry(0.24, 10, 8), blue, root, 1.6, 1.2, 0);
  repairLight.visible = false;
  const carrier = {
    root,
    name: side === 'light' ? 'Republic supply carrier' : 'Separatist supply carrier',
    kind: 'frontline-carrier',
    frontlineCarrier: true,
    ally: true,
    down: false,
    hp: 1000,
    maxHp: 1000,
  };
  identifyFriendly(carrier);
  const obstacle = {
    x: 0,
    z: 0,
    w: 1.4,
    d: 2.2,
    h: 2.15,
    minY: 0.35,
    disabled: true,
    frontlineCarrier: true,
  };
  obstacles.push(obstacle);
  added.push(obstacle);
  const cameraMeshes = [];
  root.traverse((o) => {
    o.userData.noCombatCollision = true;
    o.userData.noMovementCollision = true;
    if (o.isMesh) cameraMeshes.push(o);
  });
  return {
    carrier,
    posts,
    cameraMeshes,
    stage(n) {
      root.visible = n === 1;
      if (n === 1) {
        root.rotation.z = 0;
        blue.opacity = 0.7;
        carrier.friendlyTag.sprite.visible = true;
      }
      obstacle.disabled = n !== 1;
      for (const [i, p] of posts.entries()) {
        p.userData.secured = i === 0 ? n > 0 : n === 3;
        p.userData.circle.material.color.set(p.userData.secured ? '#82e4c4' : '#e6b87c');
        p.userData.flag.position.y = p.userData.secured ? 4.5 : 2;
      }
    },
    capture(ratio, secured) {
      const p = posts[secured ? 1 : 0];
      p.userData.flag.position.y = 2 + Math.max(0, Math.min(1, ratio)) * 2.5;
    },
    moveCarrier(p, yaw, dt = 0) {
      root.position.set(p.x, 0.25, p.z);
      const turn = Math.atan2(Math.sin(yaw - root.rotation.y), Math.cos(yaw - root.rotation.y));
      root.rotation.y += dt > 0 ? turn * (1 - Math.exp(-4 * dt)) : turn;
      if (dt > 0)
        root.rotation.z = THREE.MathUtils.lerp(
          root.rotation.z,
          THREE.MathUtils.clamp(-turn * 0.05, -0.07, 0.07),
          1 - Math.exp(-5 * dt)
        );
      const c = Math.abs(Math.cos(root.rotation.y)),
        s = Math.abs(Math.sin(root.rotation.y));
      Object.assign(obstacle, { x: p.x, z: p.z, w: 1.4 * c + 2.2 * s, d: 1.4 * s + 2.2 * c });
      carrier.friendlyTag.update();
      root.updateMatrixWorld(true);
    },
    disableCarrier() {
      blue.opacity = 0.05;
      root.rotation.z = 0.12;
      carrier.friendlyTag.sprite.visible = false;
    },
    repair(active, t) {
      if (!carrier.down) blue.opacity = 0.65 + Math.sin(t * 4) * 0.05;
      for (const [i, post] of posts.entries())
        post.userData.flag.rotation.z = Math.sin(t * 2 + i) * 0.015;
      repairLight.visible = active;
      repairLight.scale.setScalar(0.6 + Math.sin(t * 30) * 0.2);
    },
    dispose() {
      carrier.friendlyTag.dispose();
      const gs = new Set(),
        ms = new Set([steel, dark, armor, blue]);
      for (const root of roots) {
        root.traverse((o) => {
          if (o.geometry) gs.add(o.geometry);
          if (o.material) ms.add(o.material);
        });
        root.removeFromParent();
      }
      gs.forEach((g) => g.dispose());
      ms.forEach((m) => m.dispose());
      for (const o of added) {
        const i = obstacles.indexOf(o);
        if (i >= 0) obstacles.splice(i, 1);
      }
      for (const [o, v, key = 'visible'] of originals) o[key] = v;
    },
  };
}
