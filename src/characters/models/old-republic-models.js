import { dressChronicleHero } from './chronicle-hero-models.js';
import { dressSecondHero } from './second-expansion-hero-models.js';
import { dressExpansionHero } from './expansion-hero-models.js';
import { eraById } from '../definitions/old-republic-content.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
// Distinct heads, equipment and articulated costumes; no changes to gameplay roots.
export function dressEraHero(kind, head, body, arms, weapon) {
  const c = eraById[kind];
  if (!c) return false;
  const steel = material('#39434c', { metalness: 0.7 }),
    trim = material('#a4a6a5', { metalness: 0.6 }),
    robe = material(c.cloth),
    skin = material(c.skin);
  body.traverse((o) => {
    if (o.isMesh && o.material?.color) {
      const h = o.material.color.getHexString();
      if (h === '38312d') o.material = robe;
      if (h === 'c3987c') o.material = skin;
    }
  });
  const oval = (parent, m, s, p) => {
    const v = mesh(new THREE.SphereGeometry(1, 16, 12), m, parent, ...p);
    v.scale.set(...s);
    return v;
  };
  if (['malgus', 'revan', 'hk47'].includes(kind))
    for (const child of [...head.children]) {
      child.removeFromParent();
      child.traverse((o) => o.geometry?.dispose());
    }
  if (dressChronicleHero(kind, head, body, arms, weapon)) return true;
  if (dressSecondHero(kind, head, body, arms, weapon)) return true;
  if (dressExpansionHero(kind, head, body, arms, weapon)) return true;
  if (kind === 'malgus') {
    oval(head, skin, [0.27, 0.33, 0.26], [0, 0, 0]);
    for (const side of [-1, 1])
      oval(head, material('#ca9c5c'), [0.065, 0.028, 0.035], [side * 0.105, 0.07, -0.245]);
    for (let i = 0; i < 5; i++) {
      const scar = box(
        head,
        material('#9d7772'),
        [0.018, 0.07, 0.018],
        [0.11 + i * 0.018, 0.24 - i * 0.04, -0.22]
      );
      scar.rotation.z = -0.4;
    }
    box(head, steel, [0.45, 0.24, 0.3], [0, -0.18, -0.2]);
    for (const side of [-1, 1]) {
      oval(head, steel, [0.13, 0.12, 0.13], [side * 0.26, -0.18, -0.1]);
      const tube = mesh(
        new THREE.TorusGeometry(0.22, 0.045, 7, 18, Math.PI),
        steel,
        body,
        side * 0.37,
        1.9,
        0.02
      );
      tube.rotation.y = Math.PI / 2;
      oval(arms[side < 0 ? 0 : 1], steel, [0.32, 0.18, 0.3], [0, 0.02, 0]);
    }
    for (let i = 0; i < 5; i++)
      box(head, trim, [0.025, 0.15, 0.03], [(i - 2) * 0.065, -0.18, -0.36]);
    box(body, steel, [0.78, 0.55, 0.33], [0, 1.55, -0.15]);
    box(body, material('#84323a'), [0.32, 0.48, 0.035], [0, 1.55, -0.33]);
    body.scale.set(1.14, 1.07, 1.1);
  } else if (kind === 'revan') {
    oval(head, robe, [0.33, 0.39, 0.31], [0, 0.02, 0.04]);
    box(head, material('#a19378', { metalness: 0.7 }), [0.45, 0.48, 0.15], [0, -0.02, -0.24]);
    box(head, material('#702b32'), [0.46, 0.1, 0.025], [0, 0.02, -0.33]);
    box(head, material('#14181e'), [0.37, 0.045, 0.03], [0, 0.025, -0.35]);
    for (const side of [-1, 1]) box(head, trim, [0.045, 0.4, 0.025], [side * 0.15, -0.01, -0.34]);
    const cloak = mesh(
      new THREE.CylinderGeometry(0.32, 0.57, 1.7, 16, 1, true, 0, Math.PI),
      robe,
      body,
      0,
      1.1,
      0.16
    );
    cloak.rotation.y = -Math.PI / 2;
    box(body, steel, [0.65, 0.45, 0.22], [0, 1.56, -0.18]);
    box(body, material('#6c4d39'), [0.66, 0.16, 0.43], [0, 1.13, 0]);
    for (const side of [-1, 1]) {
      const tabard = box(body, robe, [0.22, 0.65, 0.06], [side * 0.17, 0.75, -0.24]);
      tabard.rotation.z = side * 0.06;
    }
  } else if (kind === 'hk47') {
    const copper = material('#a8683e', { metalness: 0.7, roughness: 0.48 }),
      black = material('#252e32');
    box(head, copper, [0.4, 0.44, 0.3], [0, 0, 0]);
    box(head, copper, [0.27, 0.18, 0.39], [0, -0.23, -0.05]);
    for (const side of [-1, 1])
      oval(
        head,
        material('#ffe294', { emissive: '#ffc44d', emissiveIntensity: 2 }),
        [0.06, 0.045, 0.035],
        [side * 0.11, 0.02, -0.17]
      );
    for (let i = 0; i < 4; i++)
      box(head, black, [0.025, 0.09, 0.03], [(i - 1.5) * 0.05, -0.22, -0.25]);
    box(body, copper, [0.63, 0.65, 0.4], [0, 1.5, 0]);
    box(body, black, [0.38, 0.19, 0.04], [0, 1.55, -0.23]);
    for (const arm of arms) {
      oval(arm, copper, [0.22, 0.15, 0.2], [0, 0, 0]);
      box(arm, copper, [0.2, 0.35, 0.2], [0, -0.28, 0]);
    }
    for (const leg of body.children.filter(
      (o) => o.isGroup && Math.abs(o.position.y - 1.02) < 0.001
    )) {
      box(leg, copper, [0.2, 0.3, 0.22], [0, -0.2, -0.03]);
      for (const joint of leg.children.filter((o) => o.isGroup)) {
        oval(joint, steel, [0.13, 0.12, 0.12], [0, 0, 0]);
        box(joint, copper, [0.16, 0.32, 0.18], [0, -0.23, -0.03]);
      }
    }
    box(weapon, copper, [0.13, 0.18, 0.85], [0, 0, -0.5]);
    box(weapon, black, [0.09, 0.12, 0.45], [0, 0.13, -0.3]);
  } else {
    const hair = material(kind === 'quigon' ? '#604432' : '#49352e');
    oval(head, hair, [0.26, 0.14, 0.23], [0, 0.23, 0.02]);
    if (kind === 'quigon') {
      oval(head, hair, [0.23, 0.13, 0.055], [0, -0.18, -0.23]);
      oval(head, hair, [0.25, 0.32, 0.14], [0, -0.15, 0.18]);
      oval(head, hair, [0.12, 0.2, 0.1], [0, -0.35, 0.22]);
      box(head, material('#433b2c'), [0.22, 0.045, 0.13], [0, -0.26, 0.23]);
      box(body, robe, [0.57, 1.1, 0.26], [0, 1.12, 0.16]);
    } else {
      for (const side of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.22, 0.12, 0.07),
          new THREE.Vector3(side * 0.28, -0.15, 0.12),
          new THREE.Vector3(side * 0.22, -0.55, 0.14),
        ]);
        mesh(
          new THREE.TubeGeometry(curve, 12, kind === 'satele' ? 0.045 : 0.08, 7, false),
          hair,
          head
        );
      }
      box(
        body,
        material(kind === 'satele' ? '#a8b7bf' : '#d8c9aa'),
        [0.62, 0.35, 0.24],
        [0, 1.65, -0.08]
      );
      // The second emitter is a physical extension of the same articulated weapon.
      mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 1.7, 8),
        material(c.color, { emissive: c.color, emissiveIntensity: 3 }),
        weapon,
        0,
        0,
        0.9
      ).rotation.x = Math.PI / 2;
      box(weapon, trim, [0.1, 0.12, 0.42], [0, 0, 0.2]);
      for (const side of [-1, 1]) {
        oval(head, trim, [0.065, 0.04, 0.06], [side * 0.22, -0.42, 0.14]);
        if (kind === 'satele') {
          for (const y of [-0.3, -0.43])
            oval(head, trim, [0.052, 0.025, 0.05], [side * 0.24, y, 0.14]);
          box(arms[side < 0 ? 0 : 1], steel, [0.22, 0.28, 0.21], [0, -0.4, 0]);
        }
      }
      for (const z of [-0.25, 0.4]) {
        const emitter = mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12), trim, weapon, 0, 0, z);
        emitter.rotation.x = Math.PI / 2;
      }
    }
  }
  return true;
}
