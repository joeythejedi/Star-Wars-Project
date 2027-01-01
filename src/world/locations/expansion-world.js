import { battleSurface } from '../environment/battle-surface.js';
import { buildOrderedLocation } from './ordered-location-world.js';
import { buildChronicleWorld, dressChronicleCover } from './chronicle-world.js';
import { buildFrontierTheatre, dressFrontierCover } from './frontier-theatre-world.js';
import {
  dressSecondCover,
  buildSecondWorld,
  animateSecondWorld,
} from './second-expansion-world.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { rod, ellipsoid, consolidateRig } from '../../characters/models/frontlines-models.js';
import { expansionLocationById } from '../catalog/expansion-locations.js';
const cylinder = (root, surface, r, h, x, y, z, top = r) =>
  mesh(new THREE.CylinderGeometry(top, r, h, 12), surface, root, x, y, z);
export function dressExpansionCover(root, planet, x, z, w, d, h) {
  const p = expansionLocationById[planet.id];
  if (!p) return false;
  if (dressChronicleCover(root, p, x, z, w, d, h)) return true;
  if (dressSecondCover(root, p, x, z, w, d, h)) return true;
  if (dressFrontierCover(root, p, x, z, w, d, h)) return true;
  const main = material(p.ground, { roughness: 0.85 }),
    trim = material(['refinery', 'tram', 'causeway'].includes(p.theme) ? '#526574' : '#c4b99d'),
    dark = material('#283a39');
  box(root, main, [w, h, d], [x, h / 2, z]);
  if (p.theme === 'bog') {
    for (let i = -1; i <= 1; i++) {
      const o = box(root, dark, [w * 0.18, h * 0.8, d * 0.95], [x + i * w * 0.3, h * 0.48, z]);
      o.rotation.z = i * 0.06;
    }
    for (const side of [-1, 1])
      rod(
        root,
        main,
        [x + side * w * 0.35, 0.1, z],
        [x + side * w * 0.48, h * 0.7, z + d * 0.3],
        Math.min(w, d) * 0.11
      );
  } else if (p.theme === 'refinery') {
    for (const side of [-1, 1])
      cylinder(root, trim, 0.15, h * 0.9, x + side * w * 0.32, h * 0.5, z - d * 0.52);
    for (let i = 0; i < 3; i++)
      box(root, dark, [w * 0.8, 0.09, 0.05], [x, h * (0.3 + i * 0.23), z - d * 0.52]);
  } else if (['cloister', 'arboretum', 'pilgrim', 'coral'].includes(p.theme)) {
    box(root, trim, [w + 0.04, 0.12, d + 0.04], [x, h - 0.06, z]);
    for (const side of [-1, 1])
      box(root, dark, [0.12, h * 0.6, 0.04], [x + side * w * 0.32, h * 0.5, z - d * 0.51]);
    if (p.theme === 'arboretum')
      for (let i = -1; i <= 1; i++)
        ellipsoid(
          root,
          material('#607c50'),
          [w * 0.18, 0.18, d * 0.25],
          [x + i * w * 0.25, h + 0.12, z]
        );
  } else {
    for (let i = -1; i <= 1; i++)
      box(root, trim, [0.07, h * 0.85, d + 0.04], [x + i * w * 0.32, h * 0.5, z]);
    box(root, dark, [w * 0.8, 0.1, 0.03], [x, h * 0.55, z - d * 0.51]);
  }
  consolidateRig(root);
  return true;
}
export function buildExpansionWorld(scene, planet, { arena = false } = {}) {
  const p = expansionLocationById[planet.id];
  if (!p) return false;
  if (scene.userData.expansionScenery) return true;
  const root = new THREE.Group();
  root.name = 'expansion-location-' + p.id;
  root.userData.noMovementCollision = true;
  scene.add(root);
  const stone = material(p.ground),
    dark = material('#26383b'),
    trim = material('#b3ad91', { metalness: 0.25 }),
    green = material('#456849'),
    metal = material('#667c85', { metalness: 0.55 }),
    glow = material('#a9c8c5', { emissive: '#70aeb4', emissiveIntensity: 0.6 });
  const animations = [];
  const line = (r, width, surface, y = 0.025) => {
    const ring = mesh(new THREE.RingGeometry(r - width, r, 96), surface, root, 0, y, -5);
    ring.rotation.x = -Math.PI / 2;
    return ring;
  };
  if (p.theme === 'spice-depot') {
    const apron = mesh(
      new THREE.PlaneGeometry(p.rx * 2, p.rz * 2),
      battleSurface(p, p.rx * 2, p.rz * 2),
      root,
      0,
      0.012,
      -5
    );
    apron.castShadow = false;
    apron.rotation.x = -Math.PI / 2;
  } else if (!['bog', 'brotherhood'].includes(p.theme)) {
    const floor = mesh(
      new THREE.CircleGeometry(1, 96),
      battleSurface(p, p.rx * 2, p.rz * 2),
      root,
      0,
      0.012,
      -5
    );
    floor.castShadow = false;
    floor.scale.set(p.rx + 0.5, p.rz + 0.5, 1);
    floor.rotation.x = -Math.PI / 2;
    line(11, 0.12, trim);
  }
  if (arena) {
    // Match the authoritative ellipse/rectangle/octagon exactly, so the movement limit is visible.
    const perimeter = [];
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI) / 36,
        s = Math.sin(a),
        c = Math.cos(a),
        rect = 1 / Math.max(Math.abs(s), Math.abs(c));
      const f =
        p.shape === 'rectangle'
          ? rect
          : p.shape === 'octagon'
            ? Math.min(rect, 1.42 / (Math.abs(s) + Math.abs(c)))
            : 1;
      perimeter.push([s * f * (p.rx + 0.15), -5 + c * f * (p.rz + 0.15)]);
    }
    for (let i = 0; i < perimeter.length; i++) {
      const [x, z] = perimeter[i],
        [nx, nz] = perimeter[(i + 1) % perimeter.length];
      rod(root, trim, [x, 0.9, z], [nx, 0.9, nz], 0.055);
      rod(root, dark, [x, 0.12, z], [nx, 0.12, nz], 0.1);
      if (i % 3 === 0) {
        cylinder(root, metal, 0.11, 1.15, x, 0.575, z);
        box(root, glow, [0.15, 0.12, 0.15], [x, 1.15, z]);
      }
    }
  }
  buildOrderedLocation(root, p);
  buildChronicleWorld(root, p, animations);
  buildSecondWorld(root, p, animations);
  buildFrontierTheatre(root, p, animations);
  // Architecture is beyond the movement rectangle; only authored cover enters navigation.
  for (
    let i = 0;
    i < (p.secondPack || p.frontierPack || p.chroniclePack || p.orderedPack ? 0 : 16);
    i++
  ) {
    const a = (i * Math.PI) / 8,
      x = Math.sin(a) * (p.rx + 20),
      z = -5 + Math.cos(a) * (p.rz + 21);
    if (p.theme === 'bog') {
      const trunk = cylinder(root, dark, 2.2, 21, x, 10, z, 0.8);
      trunk.rotation.z = Math.sin(i) * 0.16;
      rod(root, dark, [x, 14, z], [x + Math.cos(a) * 9, 22, z + Math.sin(a) * 7], 1.2, 0.3);
      for (let n = 0; n < 3; n++)
        ellipsoid(root, green, [8, 3, 6], [x + Math.sin(n + i) * 4, 23 + n, z + Math.cos(n) * 4]);
    } else if (p.theme === 'causeway') {
      const trunk = cylinder(root, material('#8b8b69'), 0.45, 13, x, 6.3, z, 0.2);
      trunk.rotation.z = Math.sin(i) * 0.14;
      for (let n = 0; n < 6; n++) {
        const f = (n * Math.PI) / 3;
        rod(
          root,
          green,
          [x, 12.5, z],
          [x + Math.cos(f) * 5, 11.5, z + Math.sin(f) * 5],
          0.32,
          0.04
        );
      }
      if (i % 4 === 0) box(root, metal, [10, 8, 8], [x, 4, z]);
    } else if (p.theme === 'refinery') {
      cylinder(root, metal, 3.5, 18 + (i % 3) * 4, x, 9 + (i % 3) * 2, z, 2.4);
      cylinder(root, dark, 4, 0.7, x, 17 + (i % 3) * 4, z);
      rod(root, metal, [x - 5, 5, z], [x + 5, 5, z], 0.65);
    } else if (p.theme === 'tram') {
      box(root, metal, [10, 15 + (i % 4) * 3, 9], [x, 7.5 + (i % 4) * 1.5, z]);
      for (let n = 0; n < 4; n++) box(root, glow, [8, 0.2, 0.05], [x, 3 + n * 3, z - 4.6]);
    } else if (p.theme === 'coral') {
      cylinder(root, stone, 2.4, 12, x, 6, z, 1.1);
      for (let n = 0; n < 3; n++)
        rod(
          root,
          trim,
          [x, 6, z],
          [x + Math.sin(i + n) * 5, 12 + n * 2, z + Math.cos(i + n) * 4],
          0.7,
          0.15
        );
      ellipsoid(
        root,
        material('#6c9eac', { transparent: true, opacity: 0.24 }),
        [5, 3, 5],
        [x, 15, z]
      );
    } else if (p.theme === 'brotherhood') {
      const banner = new THREE.Group();
      banner.position.set(x, 0, z);
      root.add(banner);
      cylinder(banner, dark, 0.16, 12, 0, 6, 0);
      box(banner, material('#7c3b42'), [3, 5, 0.06], [1.5, 8, 0]);
      const tent = mesh(new THREE.ConeGeometry(6, 8, 4), material('#74645a'), root, x, 4, z + 8);
      tent.rotation.y = a;
    } else {
      const h = p.theme === 'academy' ? 22 : 15;
      cylinder(root, stone, 2, h, x, h / 2, z, 1.5);
      box(root, trim, [4, 0.5, 4], [x, h, z]);
      if (p.theme === 'academy') {
        const slab = box(root, dark, [7, 12, 3], [x + 6, 5, z]);
        slab.rotation.z = 0.3 * Math.sin(i);
      } else rod(root, trim, [x, 14, z], [x + Math.cos(a) * 8, 16, z - Math.sin(a) * 8], 0.65);
    }
  }
  if (p.theme === 'cloister') {
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        box(root, trim, [6, 0.6, 3], [side * 48, 0.3, -23 + i * 13]);
        box(root, glow, [4, 0.08, 2], [side * 48, 0.65, -23 + i * 13]);
        cylinder(root, metal, 0.1, 3, side * 51, 1.5, -23 + i * 13);
      }
  } else if (p.theme === 'arboretum') {
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = side * 49,
          z = -28 + i * 13;
        cylinder(root, trim, 3, 1, x, 0.5, z);
        cylinder(root, dark, 0.35, 5, x, 3, z, 0.2);
        ellipsoid(root, green, [3.7, 2.4, 3.2], [x, 6, z]);
      }
    const arch = mesh(new THREE.TorusGeometry(54, 0.8, 8, 64, Math.PI), metal, root, 0, 7, -10);
    arch.rotation.y = Math.PI / 2;
  } else if (p.theme === 'pilgrim') {
    for (const side of [-1, 1]) {
      const x = side * 49;
      for (let i = 0; i < 5; i++) {
        const pivot = new THREE.Group();
        pivot.position.set(x, 8, -27 + i * 13);
        root.add(pivot);
        const cloth = box(pivot, material(i % 2 ? '#a36e53' : '#c8ae75'), [4, 3, 0.04], [0, -1, 0]);
        animations.push({ kind: 'banner', root: pivot, phase: i + side });
        cylinder(root, dark, 0.09, 9, x - 2.1, 4.5, -27 + i * 13);
        const lamp = mesh(new THREE.SphereGeometry(0.25, 8, 6), glow, root, x, 1.5, -27 + i * 13);
        lamp.name = 'pilgrim-lamp';
      }
    }
  } else if (p.theme === 'academy') {
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++)
        rod(
          root,
          material('#79a875', { emissive: '#346942', emissiveIntensity: 0.8 }),
          [side * 47, 0.05, -38 + i * 13],
          [side * 49, 0.05, -32 + i * 13],
          0.06
        );
  }
  // Six authored background vignettes are separate from combat collision and navigation.
  if (p.theme === 'bog') {
    const positions = new Float32Array(48 * 3),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const motes = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: '#b9e6a7',
        size: 0.11,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    root.add(motes);
    motes.frustumCulled = false;
    animations.push({ kind: 'reeds', root: motes, positions });
    for (const side of [-1, 1])
      for (let i = 0; i < 24; i++)
        rod(
          root,
          green,
          [side * (50 + (i % 4)), 0, -35 + i * 3],
          [side * (50 + (i % 4)), 1.3 + (i % 3) * 0.3, -35 + i * 3],
          0.04,
          0.015
        );
  } else if (p.theme === 'causeway') {
    const loader = new THREE.Group();
    loader.position.set(-58, 0, -5);
    root.add(loader);
    box(loader, metal, [10, 1, 8], [0, 0.5, 0]);
    const arm = new THREE.Group();
    arm.position.set(0, 2, 0);
    loader.add(arm);
    rod(arm, metal, [0, 0, 0], [0, 7, 0], 0.6);
    rod(arm, trim, [0, 7, 0], [8, 7, 0], 0.4);
    rod(arm, dark, [8, 7, 0], [8, 3.5, 0], 0.045);
    box(arm, dark, [3, 3, 3], [8, 2, 0]);
    animations.push({ kind: 'loader', root: arm });
  } else if (p.theme === 'refinery') {
    for (const side of [-1, 1]) {
      const fan = new THREE.Group();
      fan.position.set(side * 54, 10, -10);
      root.add(fan);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5,
          b = box(fan, trim, [0.9, 5, 0.3], [Math.sin(a) * 2, Math.cos(a) * 2, 0]);
        b.rotation.z = -a;
      }
      animations.push({ kind: 'fan', root: fan, phase: side });
      const plume = mesh(
        new THREE.ConeGeometry(2, 8, 10),
        material('#aeb3b5', { transparent: true, opacity: 0.2, depthWrite: false }),
        root,
        side * 54,
        23,
        -10
      );
      animations.push({ kind: 'steam', root: plume, phase: side });
    }
  } else if (p.theme === 'tram') {
    for (const x of [-68, 68]) rod(root, metal, [x, 0.2, -58], [-x, 0.2, -58], 0.12);
    const car = new THREE.Group();
    root.add(car);
    for (let i = 0; i < 3; i++) {
      box(car, metal, [9, 3, 4], [i * 12, 2, -58]);
      box(car, material(['#a9774c', '#697b87', '#77856c'][i]), [7, 3, 3], [i * 12, 5, -58]);
    }
    animations.push({ kind: 'tram', root: car });
  } else if (p.theme === 'coral') {
    const positions = new Float32Array(40 * 3),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const bubbles = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: '#caf4fa',
        size: 0.25,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );
    root.add(bubbles);
    animations.push({ kind: 'bubbles', root: bubbles, positions });
    for (let i = 0; i < 16; i++) {
      const stalk = new THREE.Group();
      stalk.position.set((i % 2 ? 1 : -1) * 51, 0, -40 + i * 5);
      root.add(stalk);
      rod(stalk, green, [0, 0, 0], [0, 5 + (i % 4), 0], 0.16, 0.03);
      for (let j = 1; j < 4; j++)
        ellipsoid(stalk, green, [0.7, 0.1, 0.35], [Math.sin(j) * 0.5, j * 1.2, 0]);
      animations.push({ kind: 'kelp', root: stalk, phase: i });
    }
  }
  root.userData.animations = animations;
  consolidateRig(root);
  root.traverse((o) => (o.userData.noCombatCollision = true));
  scene.userData.expansionScenery = root;
  scene.userData.arenaScenery = root;
  return true;
}
export function animateExpansionWorld(scene, time) {
  animateSecondWorld(scene, time);
  for (const a of scene.userData.expansionScenery?.userData.animations || []) {
    if (a.frontierSignal)
      a.frontierSignal.material.emissiveIntensity = 0.6 + Math.sin(time * 2) * 0.3;
    else if (a.kind === 'plumes') a.root.material.uniforms.clock.value = time;
    else if (a.kind === 'banner') a.root.rotation.x = Math.sin(time * 1.8 + a.phase) * 0.09;
    else if (a.kind === 'loader') a.root.rotation.y = Math.sin(time * 0.22) * 0.6;
    else if (a.kind === 'fan') a.root.rotation.z = time * 0.8 * a.phase;
    else if (a.kind === 'steam') {
      a.root.scale.y = 1 + Math.sin(time * 0.7 + a.phase) * 0.12;
      a.root.material.opacity = 0.16 + 0.04 * Math.sin(time * 0.6 + a.phase);
    } else if (a.kind === 'tram') a.root.position.x = ((time * 3 + 60) % 180) - 90;
    else if (a.kind === 'kelp') a.root.rotation.z = Math.sin(time * 0.7 + a.phase) * 0.1;
    else if (a.kind === 'reeds' || a.kind === 'bubbles') {
      for (let i = 0; i < a.positions.length / 3; i++) {
        const side = i % 2 ? 1 : -1;
        a.positions[i * 3] = side * (49 + (i % 5) * 0.8) + Math.sin(time * 0.5 + i) * 0.3;
        a.positions[i * 3 + 1] =
          a.kind === 'bubbles'
            ? (time * (0.4 + (i % 3) * 0.12) + i * 0.7) % 16
            : 0.6 + (i % 4) * 0.6 + Math.sin(time + i) * 0.15;
        a.positions[i * 3 + 2] = -40 + ((i * 3.7) % 78);
      }
      a.root.geometry.attributes.position.needsUpdate = true;
    }
  }
}
