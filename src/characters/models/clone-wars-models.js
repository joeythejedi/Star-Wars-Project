import { dressEraHero } from './old-republic-models.js';
import { clothMaterial } from './character-surfaces.js';
import { dressReinforcementHero } from './clone-wars-reinforcement-models.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { cloneWarsById } from '../definitions/clone-wars-roster.js';

const oval = (parent, mat, scale, pos) => {
  const part = mesh(new THREE.SphereGeometry(1, 16, 12), mat, parent, ...pos);
  part.scale.set(...scale);
  return part;
};
const tube = (parent, mat, points, radius) =>
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
      14,
      radius,
      8,
      false
    ),
    mat,
    parent
  );

export function dressCloneWarsHero(kind, head, body, arms, weapon, blade, offhand) {
  if (dressEraHero(kind, head, body, arms, weapon)) return;
  if (kind === 'wrecker') {
    body.scale.set(1.18, 1.06, 1.12);
    const armor = material('#353e3f'),
      red = material('#ab5140'),
      skin = material('#b7967f'),
      pale = material('#dad7bd');
    body.traverse((o) => {
      if (
        o.isMesh &&
        o.material?.color &&
        ['e3e6df', '3c6e9e'].includes(o.material.color.getHexString())
      )
        o.material = armor;
    });
    for (const child of [...head.children]) {
      child.traverse((o) => o.geometry?.dispose());
      head.remove(child);
    }
    oval(head, skin, [0.28, 0.34, 0.25], [0, 0, 0]);
    for (const side of [-1, 1]) {
      box(body, red, [0.14, 0.33, 0.06], [side * 0.23, 1.62, -0.27]);
      oval(arms[side < 0 ? 0 : 1], armor, [0.25, 0.3, 0.26], [0, -0.08, 0]);
    }
    box(head, pale, [0.09, 0.035, 0.025], [-0.115, 0.035, -0.25]);
    const scar = box(head, red, [0.018, 0.29, 0.02], [-0.12, 0.04, -0.257]);
    scar.rotation.z = 0.18;
    box(head, armor, [0.08, 0.027, 0.025], [0.115, 0.08, -0.25]);
    box(body, armor, [0.69, 0.55, 0.22], [0, 1.45, -0.25]);
    for (const side of [-1, 1]) box(body, pale, [0.11, 0.07, 0.025], [side * 0.1, 1.59, -0.377]);
    box(body, pale, [0.09, 0.13, 0.025], [0, 1.48, -0.377]);
    box(body, red, [0.34, 0.15, 0.24], [0, 1.1, -0.3]);
    box(body, armor, [0.44, 0.56, 0.24], [0, 1.42, 0.29]);
    return true;
  }
  if (kind === 'tech') {
    const pale = material('#aab2a4'),
      dark = material('#303d3c'),
      skin = material('#c1b09a'),
      red = material('#9a4d42'),
      glass = material('#91d5da', { emissive: '#416c70', emissiveIntensity: 0.4 });
    body.traverse((o) => {
      if (o.isMesh && o.material?.color) {
        const h = o.material.color.getHexString();
        if (['e3e6df', '3c6e9e'].includes(h)) o.material = pale;
      }
    });
    for (const part of [...head.children]) {
      part.traverse((o) => o.geometry?.dispose());
      head.remove(part);
    }
    oval(head, skin, [0.235, 0.31, 0.23], [0, 0, 0]);
    oval(head, dark, [0.25, 0.18, 0.24], [0, 0.21, 0.03]);
    for (const side of [-1, 1]) {
      mesh(new THREE.TorusGeometry(0.094, 0.023, 6, 16), dark, head, side * 0.11, 0.04, -0.232);
      oval(head, glass, [0.076, 0.063, 0.015], [side * 0.11, 0.04, -0.247]);
      box(head, pale, [0.032, 0.075, 0.18], [side * 0.23, 0.03, -0.05]);
      box(body, red, [0.1, 0.35, 0.055], [side * 0.2, 1.61, -0.26]);
      box(body, dark, [0.21, 0.3, 0.13], [side * 0.3, 1.07, -0.13]);
    }
    box(head, dark, [0.07, 0.025, 0.03], [0, 0.04, -0.25]);
    box(body, pale, [0.43, 0.48, 0.22], [0, 1.6, 0.32]);
    box(body, dark, [0.2, 0.35, 0.09], [0, 1.6, 0.46]);
    box(arms[0], dark, [0.24, 0.22, 0.3], [0, -0.27, 0]);
    box(arms[0], glass, [0.16, 0.03, 0.18], [0, -0.145, -0.02]);
    for (let i = 0; i < 3; i++) box(body, pale, [0.05, 0.3, 0.07], [-0.34 + i * 0.07, 1.13, -0.21]);
    box(weapon, dark, [0.16, 0.18, 0.24], [0, 0.03, -0.27]);
    return;
  }
  if (kind === 'hunter') {
    const dark = material('#303a3e'),
      red = material('#a44e43'),
      skin = material('#b68a70'),
      metal = material('#a6b4b3', { metalness: 0.7 });
    body.traverse((o) => {
      if (o.isMesh && o.material?.color) {
        const h = o.material.color.getHexString();
        if (['e3e6df', '3c6e9e'].includes(h)) o.material = dark;
      }
    });
    for (const part of [...head.children]) {
      part.traverse((o) => o.geometry?.dispose());
      head.remove(part);
    }
    oval(head, skin, [0.235, 0.31, 0.225], [0, 0, 0]);
    oval(head, dark, [0.25, 0.23, 0.23], [0, 0.17, 0.07]);
    for (const side of [-1, 1]) {
      oval(head, dark, [0.09, 0.31, 0.13], [side * 0.2, -0.1, 0.12]);
      oval(head, material('#201d1c'), [0.044, 0.025, 0.023], [side * 0.105, 0.055, -0.219]);
      box(head, dark, [0.11, 0.025, 0.026], [side * 0.1, 0.105, -0.225]).rotation.z = side * 0.15;
      box(body, red, [0.16, 0.39, 0.06], [side * 0.21, 1.63, -0.26]);
      box(arms[side < 0 ? 0 : 1], red, [0.25, 0.13, 0.28], [0, -0.18, 0]);
    }
    oval(head, material('#64594f'), [0.105, 0.15, 0.016], [0.12, -0.06, -0.225]);
    oval(head, material('#292c2c'), [0.035, 0.035, 0.016], [0.12, 0.01, -0.241]);
    for (let i = 0; i < 3; i++)
      box(head, dark, [0.014, 0.065, 0.016], [0.07 + i * 0.035, -0.15, -0.232]);
    box(head, red, [0.46, 0.085, 0.09], [0, 0.16, -0.205]);
    for (const x of [-0.2, -0.14])
      box(head, red, [0.045, 0.33, 0.025], [x, -0.03, 0.26]).rotation.z = -0.2;
    box(body, dark, [0.26, 0.52, 0.17], [-0.3, 1.01, 0.08]);
    const knife = new THREE.Group();
    knife.name = 'hunter-knife';
    arms[0].add(knife);
    knife.position.set(0, -0.74, -0.03);
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), dark, knife);
    box(knife, metal, [0.19, 0.035, 0.07], [0, -0.12, 0]);
    mesh(new THREE.ConeGeometry(0.065, 0.48, 4), metal, knife, 0, -0.37, 0).rotation.z = Math.PI;
    knife.visible = false;
    box(weapon, dark, [0.12, 0.14, 0.55], [0, 0.04, -0.35]);
    return;
  }
  if (kind === 'fives') {
    const blue = material('#397aa7'),
      black = material('#25313c'),
      white = material('#dce2dc');
    for (const side of [-1, 1]) {
      box(head, blue, [0.055, 0.24, 0.025], [side * 0.16, -0.04, -0.275]);
      box(body, black, [0.18, 0.43, 0.12], [side * 0.33, 1.6, 0.06]);
      box(body, blue, [0.22, 0.38, 0.07], [side * 0.17, 1.6, -0.25]);
      box(body, black, [0.28, 0.55, 0.07], [side * 0.27, 0.87, 0.17]);
    }
    box(arms[0], black, [0.24, 0.19, 0.31], [0, -0.28, 0]);
    box(
      arms[0],
      material('#74dfff', { emissive: '#2d799a', emissiveIntensity: 1 }),
      [0.12, 0.025, 0.2],
      [0, -0.17, -0.02]
    );
    box(body, white, [0.38, 0.14, 0.12], [0, 1.38, -0.25]);
    return;
  }
  if (dressReinforcementHero(kind, head, body, arms, weapon, offhand)) return;
  const c = cloneWarsById[kind];
  if (!c) return;
  const skin = material(c.skin),
    cloth = clothMaterial(c.cloth),
    dark = material('#20262c'),
    white = material('#e4dfce'),
    metal = material('#9da7ab', { metalness: 0.65, roughness: 0.4 });
  // Preserve animated joints and replace only the default human face and costume surfaces.
  body.traverse((o) => {
    if (o.isMesh && o.material?.color) {
      const hex = o.material.color.getHexString();
      if (hex === '38312d') o.material = cloth;
      if (hex === 'c3987c') o.material = skin;
      if (kind === 'cody' && hex === '3c6e9e') o.material = material('#bd7f39', { metalness: 0.2 });
    }
  });
  for (const part of [...head.children]) {
    part.traverse((o) => o.geometry?.dispose());
    head.remove(part);
  }
  if (kind === 'barriss') {
    oval(head, cloth, [0.3, 0.39, 0.29], [0, 0.03, 0.09]);
    oval(head, skin, [0.235, 0.31, 0.235], [0, 0, 0]);
    for (const side of [-1, 1]) {
      oval(head, dark, [0.035, 0.022, 0.018], [side * 0.1, 0.05, -0.225]);
      box(head, dark, [0.09, 0.018, 0.02], [side * 0.105, 0.105, -0.227]).rotation.z = side * 0.15;
      for (let j = 0; j < 3; j++)
        box(
          head,
          dark,
          [0.035, 0.035, 0.012],
          [side * (0.12 + j * 0.013), -0.025 - j * 0.055, -0.215 + j * 0.008]
        ).rotation.z = Math.PI / 4;
    }
    box(body, cloth, [0.35, 0.4, 0.2], [-0.32, 1.1, 0.05]);
    box(body, metal, [0.21, 0.07, 0.04], [-0.32, 1.12, -0.07]);
    box(body, metal, [0.07, 0.21, 0.04], [-0.32, 1.12, -0.075]);
    box(arms[0], dark, [0.23, 0.16, 0.29], [0, -0.3, 0]);
    box(
      arms[0],
      material('#7fecab', { emissive: '#49aa78', emissiveIntensity: 0.7 }),
      [0.13, 0.025, 0.18],
      [0, -0.21, -0.02]
    );
    return;
  }
  const helmet = kind === 'cody' || kind === 'vizsla';
  oval(
    head,
    helmet ? material(kind === 'cody' ? '#e0e3dd' : '#426784', { metalness: 0.35 }) : skin,
    [0.245, kind === 'trench' ? 0.28 : 0.31, 0.235],
    [0, 0, 0]
  );
  if (helmet) {
    const visor = material('#101b24', { metalness: 0.6 });
    box(head, visor, [0.4, 0.075, 0.045], [0, 0.055, -0.225]);
    box(head, visor, [0.07, 0.22, 0.045], [0, -0.08, -0.235]);
    box(head, metal, [0.56, 0.045, 0.3], [0, 0.16, -0.12]);
    for (const side of [-1, 1]) {
      box(head, metal, [0.06, 0.2, 0.1], [side * 0.255, -0.08, 0]);
      box(
        body,
        kind === 'cody' ? white : material('#426784'),
        [0.25, 0.38, 0.08],
        [side * 0.16, 1.65, -0.28]
      );
      oval(
        arms[side === -1 ? 0 : 1],
        kind === 'cody' ? white : material('#426784'),
        [0.22, 0.18, 0.22],
        [0, -0.02, 0]
      );
    }
    if (kind === 'cody') {
      box(head, material('#c5883e'), [0.09, 0.08, 0.12], [0, 0.23, -0.18]);
      box(body, dark, [0.25, 0.34, 0.15], [0.32, 1.08, 0.02]);
    } else {
      for (const arm of arms) box(arm, metal, [0.23, 0.26, 0.24], [0, -0.3, 0]);
      box(arms[0], dark, [0.08, 0.08, 0.3], [0, -0.31, -0.18]);
      // Twin-nozzle jetpack, a distinct Mandalorian silhouette; flame is the active gadget.
      box(body, dark, [0.48, 0.52, 0.2], [0, 1.65, 0.3]);
      for (const side of [-1, 1])
        mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.65, 10), metal, body, side * 0.2, 1.65, 0.43);
      mesh(new THREE.ConeGeometry(0.09, 0.3, 10), metal, body, 0, 2.03, 0.42);
      if (blade) blade.material = new THREE.MeshBasicMaterial({ color: '#10131b' });
      // Flat black blade with a luminous white edge rather than a normal coloured saber.
      const edge = box(
        weapon,
        new THREE.MeshBasicMaterial({ color: '#eefaff' }),
        [0.115, 0.018, 1.65],
        [0, 0, -1.15]
      );
      box(
        weapon,
        new THREE.MeshBasicMaterial({ color: '#11131b' }),
        [0.087, 0.026, 1.59],
        [0, -0.018, -1.13]
      );
      edge.userData.noCombat = true;
    }
  } else {
    for (const side of [-1, 1]) {
      oval(
        head,
        dark,
        [kind === 'kit' ? 0.082 : 0.043, kind === 'kit' ? 0.09 : 0.028, 0.025],
        [side * 0.105, 0.045, -0.223]
      );
      if (kind === 'trench')
        for (const y of [-0.075, 0.14])
          oval(head, material('#d8a467'), [0.04, 0.035, 0.025], [side * 0.16, y, -0.22]);
    }
    oval(head, skin, [0.048, 0.07, 0.045], [0, -0.02, -0.23]);
  }
  if (kind === 'mace') {
    box(body, material('#d0bda0'), [0.13, 0.6, 0.035], [-0.13, 1.57, -0.27]).rotation.z = -0.3;
    for (const side of [-1, 1])
      box(arms[side === -1 ? 0 : 1], material('#876d51'), [0.25, 0.12, 0.26], [0, -0.23, 0]);
    box(weapon, material('#d0ae57', { metalness: 0.8 }), [0.12, 0.09, 0.06], [0, 0, -0.17]);
  }
  if (kind === 'aayla') {
    for (const side of [-1, 1])
      tube(
        head,
        skin,
        [
          [side * 0.17, 0.15, 0.1],
          [side * 0.3, -0.15, 0.22],
          [side * 0.3, -0.57, 0.27],
          [side * 0.19, -0.95, 0.2],
        ],
        0.105
      );
    box(head, material('#453c33'), [0.46, 0.1, 0.27], [0, 0.18, -0.05]);
    box(body, skin, [0.39, 0.18, 0.035], [0, 1.36, -0.27]);
    for (const side of [-1, 1])
      box(arms[side === -1 ? 0 : 1], skin, [0.24, 0.3, 0.24], [0, -0.08, 0]);
  }
  if (kind === 'kit') {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        x = Math.cos(a) * 0.2,
        z = Math.sin(a) * 0.16 + 0.08;
      tube(
        head,
        skin,
        [
          [x, 0.17, z],
          [x * 1.6, -0.1, z + 0.15],
          [x * 1.7, -0.5, z + 0.18],
          [x * 1.25, -0.83, z + 0.06],
        ],
        0.064
      );
    }
    box(head, dark, [0.12, 0.016, 0.025], [0, -0.15, -0.225]);
  }
  if (kind === 'kiadi') {
    oval(head, skin, [0.225, 0.37, 0.205], [0, 0.32, 0.01]);
    oval(head, white, [0.21, 0.16, 0.11], [0, -0.2, -0.17]);
    for (const side of [-1, 1])
      tube(
        head,
        white,
        [
          [side * 0.19, -0.08, -0.12],
          [side * 0.2, -0.28, -0.13],
          [side * 0.1, -0.4, -0.12],
        ],
        0.065
      );
    box(head, white, [0.28, 0.03, 0.045], [0, 0.11, -0.23]);
  }
  if (kind === 'luminara') {
    mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.48, 10), dark, head, 0, 0.4, 0.04);
    oval(head, dark, [0.3, 0.36, 0.21], [0, 0.1, 0.12]);
    for (const side of [-1, 1]) box(head, dark, [0.08, 0.42, 0.1], [side * 0.22, -0.12, 0.04]);
    for (let i = 0; i < 5; i++)
      box(
        head,
        dark,
        [0.026, 0.026, 0.012],
        [(i - 2) * 0.05, -0.16 + Math.abs(i - 2) * 0.018, -0.235]
      ).rotation.z = Math.PI / 4;
    mesh(new THREE.CylinderGeometry(0.25, 0.5, 1.2, 16), cloth, body, 0, 0.91, 0.03);
  }
  if (kind === 'shaakti') {
    for (const side of [-1, 1]) {
      const horn = mesh(
        new THREE.ConeGeometry(0.16, 0.66, 12),
        white,
        head,
        side * 0.19,
        0.49,
        0.04
      );
      horn.rotation.z = -side * 0.18;
      tube(
        head,
        white,
        [
          [side * 0.2, 0.12, 0.04],
          [side * 0.29, -0.25, 0.05],
          [side * 0.27, -0.72, -0.04],
          [side * 0.16, -1.16, -0.09],
        ],
        0.12
      );
      for (let i = 0; i < 4; i++)
        oval(
          head,
          material('#465d7e'),
          [0.122, 0.045, 0.13],
          [side * (0.27 - i * 0.018), -0.23 - i * 0.21, 0.02 - i * 0.025]
        );
      oval(head, white, [0.08, 0.11, 0.022], [side * 0.115, 0.03, -0.232]);
      oval(head, dark, [0.043, 0.028, 0.022], [side * 0.105, 0.045, -0.265]);
    }
    oval(head, white, [0.05, 0.09, 0.025], [0, 0.17, -0.21]);
  }
  if (kind === 'aurra') {
    oval(head, material('#923b29'), [0.16, 0.16, 0.15], [0, 0.3, 0.05]);
    tube(
      head,
      material('#923b29'),
      [
        [0, 0.4, 0.07],
        [0.03, 0.65, 0.12],
        [0.04, 0.68, 0.3],
        [0.05, 0.38, 0.43],
      ],
      0.065
    );
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.47, 6), metal, head, 0.14, 0.49, -0.02);
    for (const side of [-1, 1])
      box(arms[side === -1 ? 0 : 1], skin, [0.23, 0.3, 0.23], [0, -0.1, 0]);
  }
  if (kind === 'trench') {
    for (const side of [-1, 1]) {
      tube(
        head,
        metal,
        [
          [side * 0.1, 0.17, 0.05],
          [side * 0.25, 0.32, 0.05],
          [side * 0.33, 0.4, -0.02],
        ],
        0.025
      );
      tube(
        head,
        skin,
        [
          [side * 0.11, -0.14, -0.2],
          [side * 0.23, -0.25, -0.3],
          [side * 0.08, -0.3, -0.36],
        ],
        0.045
      );
      for (let row = 0; row < 2; row++) {
        const g = new THREE.Group();
        body.add(g);
        g.position.set(side * 0.28, 1.57 - row * 0.25, 0.1);
        g.userData.performanceLimb = side < 0 ? 0 : 1;
        tube(
          g,
          cloth,
          [
            [0, 0, 0],
            [side * 0.28, -0.12, 0.02],
            [side * 0.31, -0.42, -0.17],
          ],
          0.075
        );
        oval(g, skin, [0.09, 0.11, 0.1], [side * 0.31, -0.43, -0.17]);
      }
    }
    box(body, metal, [0.23, 0.07, 0.03], [0.12, 1.7, -0.29]);
  }
  if (kind === 'cody' || kind === 'aurra') {
    const length = kind === 'aurra' ? 1.25 : 0.95;
    box(weapon, dark, [0.12, 0.17, length], [0, 0.04, -0.45]);
    mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.65, 8),
      metal,
      weapon,
      0,
      0.04,
      -length
    ).rotation.x = Math.PI / 2;
    if (kind === 'aurra') box(weapon, metal, [0.09, 0.09, 0.34], [0, 0.19, -0.43]);
    const flash = weapon.getObjectByName('muzzle-flash');
    if (flash) flash.position.z = -length - 0.35;
  }
  body.userData.cloneWarsCharacter = kind;
}
