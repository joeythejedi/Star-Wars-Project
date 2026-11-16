import { dressReinforcementEnemy } from './reinforcement-enemy-models.js';
import { dressSecondEnemy } from './second-expansion-enemy-models.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { ellipsoid, rod } from './frontlines-models.js';
export function dressExpansionEnemy(e, c) {
  if (!c.expansionUnit) return;
  e.root.userData.eraVoice = c.voice;
  const plate = material(c.colour, { metalness: 0.4 }),
    dark = material('#28343a'),
    silver = material('#b0b9b9', { metalness: 0.7 }),
    glow = material(c.colour, { emissive: c.colour, emissiveIntensity: 0.6 });
  const head = e.head,
    gear = c.gear;
  if (head) {
    for (const child of [...head.children]) child.removeFromParent();
    if (gear === 'moncal') {
      const skin = material('#b78365');
      ellipsoid(head, skin, [0.38, 0.39, 0.36], [0, 0.04, 0.02]);
      ellipsoid(head, skin, [0.2, 0.14, 0.24], [0, -0.13, -0.17]);
      for (const s of [-1, 1]) {
        ellipsoid(head, skin, [0.12, 0.15, 0.1], [s * 0.27, 0.12, -0.08]);
        ellipsoid(head, dark, [0.07, 0.085, 0.06], [s * 0.29, 0.13, -0.15]);
      }
    } else if (['pyke', 'stunner'].includes(gear)) {
      ellipsoid(head, plate, [0.32, 0.38, 0.3], [0, 0.04, 0.01]);
      box(head, dark, [0.3, 0.16, 0.07], [0, -0.04, -0.26]);
      for (const s of [-1, 1]) ellipsoid(head, glow, [0.06, 0.06, 0.04], [s * 0.15, 0.13, -0.24]);
      rod(head, silver, [0, -0.14, -0.29], [0, -0.32, -0.23], 0.065);
    } else if (['training', 'aqua', 'loader'].includes(gear)) {
      box(head, plate, [gear === 'training' ? 0.42 : 0.48, 0.4, 0.3], [0, 0.02, 0]);
      box(head, dark, [0.37, 0.09, 0.05], [0, 0.06, -0.18]);
      for (const s of [-1, 1]) box(head, glow, [0.08, 0.05, 0.04], [s * 0.13, 0.06, -0.215]);
    } else {
      ellipsoid(head, plate, [0.32, 0.38, 0.3], [0, 0.02, 0]);
      box(head, dark, [0.41, 0.075, 0.05], [0, 0.075, -0.325]);
      box(head, dark, [0.24, 0.08, 0.07], [0, -0.13, -0.32]);
      if (['mando', 'sapper', 'shock', 'shore', 'scout', 'senate'].includes(gear))
        box(head, dark, [0.055, 0.23, 0.05], [0, -0.04, -0.335]);
      if (gear === 'senate') {
        for (let i = 0; i < 5; i++)
          box(head, plate, [0.05, 0.18 + i * 0.04, 0.045], [0, 0.37 + i * 0.03, 0.1 - i * 0.07]);
      }
      if (gear === 'ritual')
        mesh(new THREE.ConeGeometry(0.34, 0.7, 10, 1, true), dark, head, 0, 0.24, 0.05);
    }
  }
  if (['shock', 'shore', 'scout', 'mando', 'sapper', 'senate'].includes(gear)) {
    for (const [i, arm] of (e.arms || []).entries()) {
      ellipsoid(arm, plate, [0.23, 0.16, 0.24], [0, -0.02, 0]);
      box(arm, silver, [0.14, 0.27, 0.12], [0, -0.39, -0.08]);
      if (gear === 'shock') box(arm, glow, [0.24, 0.08, 0.26], [0, -0.08, 0]);
    }
    box(e.body, plate, [0.62, 0.32, 0.14], [0, 1.55, -0.21]);
  }
  if (['mando', 'sapper', 'scrap'].includes(gear)) {
    box(e.body, dark, [0.47, 0.65, 0.2], [0, 1.4, 0.35]);
    for (const s of [-1, 1]) {
      const can = mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.62, 8),
        plate,
        e.body,
        s * 0.27,
        1.4,
        0.39
      );
      if (gear === 'sapper')
        rod(e.body, silver, [s * 0.25, 1.6, 0.3], [s * 0.25, 2.25, 0.3], 0.065, 0.015);
    }
  }
  if (!['duelist', 'sentinel', 'guardian'].includes(c.role)) {
    // Equipment must describe the ranged controller, even when the source hero carries a saber.
    if (e.blade) e.blade.visible = false;
    if (e.darksaber) e.darksaber.visible = false;
    if (e.offhand) e.offhand.visible = false;
    e.blade = null;
    for (const child of [...e.weapon.children]) child.visible = false;
    box(e.weapon, dark, [0.15, 0.2, 0.65], [0, 0, -0.3]);
    rod(e.weapon, silver, [0, 0, -0.5], [0, 0, -0.95], 0.055);
    box(e.weapon, plate, [0.17, 0.06, 0.3], [0, 0.13, -0.25]);
    box(e.weapon, dark, [0.08, 0.23, 0.12], [0, -0.15, -0.1]);
    if (gear === 'sapper') {
      rod(e.weapon, plate, [0, 0.08, 0.25], [0, 0.08, -1], 0.12);
      mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12), silver, e.weapon, 0, 0.08, -1.01);
    }
    if (e.eraShield) {
      e.eraShield.scale.set(1.35, 1.35, 1);
      e.eraShield.position.z = -0.24;
      e.eraShield.material.transparent = true;
      e.eraShield.material.opacity = 0.72;
    }
  }
  if (['aqua', 'senate'].includes(gear)) {
    for (const child of [...e.weapon.children]) child.visible = false;
    rod(e.weapon, silver, [0, 0, 0.6], [0, 0, -2.3], 0.045);
    const tip = mesh(new THREE.ConeGeometry(0.1, 0.42, 8), glow, e.weapon, 0, 0, -2.5);
    tip.rotation.x = -Math.PI / 2;
  }
  if (gear === 'loader') {
    for (const arm of e.arms || []) {
      box(arm, plate, [0.36, 0.65, 0.35], [0, -0.3, 0]);
      for (const s of [-1, 1]) rod(arm, silver, [s * 0.15, -0.6, 0], [s * 0.2, -0.92, -0.25], 0.06);
    }
    box(e.body, plate, [0.95, 0.8, 0.6], [0, 1.3, 0.05]);
  }
  if (gear === 'archive') {
    for (const s of [-1, 1]) box(e.body, plate, [0.17, 0.9, 0.12], [s * 0.27, 1.25, -0.25]);
  }
  if (gear === 'stunner') {
    const ring = mesh(new THREE.TorusGeometry(0.16, 0.035, 5, 16), glow, e.weapon, 0, 0, -0.75);
    ring.name = 'ion-ring-emitter';
  }
  if (gear === 'scout') {
    rod(e.weapon, dark, [0, 0, -0.5], [0, 0, -1.6], 0.05);
    box(e.weapon, silver, [0.09, 0.1, 0.4], [0, 0.12, -0.55]);
  }
  if (c.frontierUnit) {
    if (c.role === 'rifle') {
      ellipsoid(head, material('#b59b65'), [0.48, 0.045, 0.42], [0, 0.24, 0]);
      rod(head, silver, [0.3, 0.15, 0], [0.3, 0.65, 0], 0.025);
      box(e.weapon, material('#7a5c3c'), [0.2, 0.17, 0.4], [0, -0.04, 0.13]);
    } else if (c.role === 'grenadier') {
      rod(e.weapon, plate, [0, 0.08, 0.35], [0, 0.08, -1.1], 0.14, 0.11);
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++)
          rod(
            e.body,
            silver,
            [side * 0.4, 1.25 + i * 0.14, 0.2],
            [side * 0.4, 1.25 + i * 0.14, 0.55],
            0.07
          );
    } else {
      box(e.body, material('#526e47'), [0.9, 1.1, 0.06], [0, 1.25, 0.4]);
      for (let i = 0; i < 5; i++)
        box(
          head,
          material(i % 2 ? '#7a8263' : '#42513e'),
          [0.06, 0.09, 0.08],
          [-0.2 + i * 0.1, 0.34, 0]
        );
      ellipsoid(e.weapon, glow, [0.075, 0.075, 0.04], [0, 0.16, -0.78]);
    }
  }
  dressSecondEnemy(e, c);
  dressReinforcementEnemy(e, c);
  e.root.userData.expansionGear = gear;
}
