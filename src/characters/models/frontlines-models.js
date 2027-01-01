import { buildCommando } from './commando-model.js';
import { softenActorPart } from './actor-geometry.js';
import { refineSpecialistHelmet } from './detailed-helmets.js';
import { refineHeroSilhouette } from './character-refinement.js';
import { addSpecialistDetails } from './specialist-details.js';
import { installCharacterFace } from './character-face.js';
import { tailoredHeroDetails } from './character-surfaces.js';
import { hasGuardSaber } from '../runtime/hero-guard.js';
import { markCloth } from '../animation/character-secondary-motion.js';
import { dressCloneWarsHero } from './clone-wars-models.js';
import { dressTarfful } from './tarfful-model.js';
import { dressVader } from './vader-model.js';
import { dressHuntersWitchesHero } from './hunters-witches-models.js';
import { dressFrontierHero } from './frontier-art.js';
import { heroes } from '../definitions/hero-catalog.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';

export function ellipsoid(parent, surface, size, position, segments = 16) {
  // Spend the most segments on head-sized curves. Small fittings free up
  // triangles for the silhouette without changing the animated hierarchy.
  const radius = Math.max(...size);
  const width =
    segments !== 16
      ? segments
      : radius < 0.07
        ? 10
        : radius < 0.14
          ? 12
          : radius >= 0.2 && radius < 0.8
            ? 22
            : 16;
  const rows = width >= 22 ? 16 : width <= 12 ? 8 : 12;
  const part = mesh(new THREE.SphereGeometry(1, width, rows), surface, parent, ...position);
  part.scale.set(...size);
  return part;
}
export function rod(parent, surface, start, end, radius = 0.04, endRadius = radius) {
  const a = new THREE.Vector3(...start),
    b = new THREE.Vector3(...end),
    delta = b.clone().sub(a);
  const part = mesh(
    new THREE.CylinderGeometry(
      endRadius,
      radius,
      delta.length(),
      Math.max(radius, endRadius) >= 0.085 && Math.max(radius, endRadius) < 0.4 ? 16 : 10
    ),
    surface,
    parent
  );
  part.position.copy(a.add(b).multiplyScalar(0.5));
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return part;
}
export function panel(parent, surface, outline, depth, position) {
  const shape = new THREE.Shape();
  outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.018,
    bevelSegments: 2,
    steps: 1,
  });
  return mesh(geometry, surface, parent, ...position);
}
const wear = new Map();
function makeWear(cloth) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#d2d2d2';
  context.fillRect(0, 0, 128, 128);
  let seed = 973;
  for (let i = 0; i < 1600; i++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % 128;
    seed = (seed * 16807) % 2147483647;
    const y = seed % 128;
    context.fillStyle = i % 3 ? '#ffffff12' : '#00000018';
    context.fillRect(x, y, cloth ? 1 : 1 + (i % 5), 1);
  }
  if (cloth) {
    context.strokeStyle = '#00000012';
    for (let x = 0; x < 128; x += 3) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, 128);
      context.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export function wornMaterial(color, metalness = 0, cloth = false) {
  // Clones share a Three.Source and GPU upload but can be disposed per actor.
  if (!wear.has(cloth)) wear.set(cloth, makeWear(cloth));
  const texture = wear.get(cloth).clone();
  return material(color, {
    map: texture,
    bumpMap: texture,
    bumpScale: cloth ? 0.018 : 0.009,
    metalness,
    roughness: cloth ? 0.95 : 0.46,
  });
}
function rifleEffects(weapon, silver) {
  const muzzleFlash = mesh(
    new THREE.SphereGeometry(0.09, 8, 6),
    new THREE.MeshBasicMaterial({
      color: '#bdf5ff',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    weapon,
    0,
    0.04,
    -0.62
  );
  muzzleFlash.name = 'muzzle-flash';
  muzzleFlash.scale.set(0.65, 0.65, 2.8);
  muzzleFlash.visible = false;
  muzzleFlash.userData.noCombat = true;
  const powerCell = box(weapon, silver, [0.09, 0.16, 0.1], [0, -0.12, 0.01]);
  powerCell.userData.dynamic = true;
  box(
    powerCell,
    material('#73dafa', { emissive: '#3bbfff', emissiveIntensity: 1 }),
    [0.045, 0.025, 0.105],
    [0, -0.025, 0]
  );
  return { muzzleFlash, powerCell };
}
export function buildHero(kind, scene) {
  const root = new THREE.Group(),
    body = new THREE.Group();
  // Rotate acrobatics about the waist without moving the collision root or camera.
  const flipPivot = new THREE.Group(),
    modelOffset = new THREE.Group();
  flipPivot.position.y = 1.1;
  modelOffset.position.y = -1.1;
  root.add(flipPivot);
  flipPivot.add(modelOffset);
  modelOffset.add(body);
  scene.add(root);
  if (kind === 'commandos') {
    const { steel, ...rig } = buildCommando(body, { rod, wornMaterial });
    const effects = rifleEffects(rig.weapon, steel);
    finishActorRig(body);
    addContactShadow(root);
    return {
      root,
      flipPivot,
      body,
      ...rig,
      ...effects,
      kind,
      weaponGripY: -0.35,
      isForce: false,
      phase: 0,
      hp: 100,
      cooldown: 0,
      stun: 0,
      dead: false,
    };
  }
  const yoda = kind === 'yoda' || kind === 'yaddle',
    rex = [
      'rex',
      'cody',
      'wolffe',
      'echo',
      'crosshair',
      'fives',
      'hunter',
      'tech',
      'wrecker',
    ].includes(kind),
    ahsoka = kind === 'ahsoka',
    obiwan = kind === 'obiwan',
    maul = kind === 'maul',
    dooku = kind === 'dooku',
    ventress = kind === 'ventress',
    plagueis = kind === 'plagueis',
    sidious = kind === 'sidious',
    plo = kind === 'plo',
    padme = kind === 'padme';
  const white = wornMaterial('#e3e6df', 0.23),
    blue = wornMaterial('#3c6e9e', 0.18),
    black = wornMaterial('#1c2127', 0.1),
    cloth = wornMaterial(
      yoda
        ? '#c5b994'
        : padme
          ? '#d4d3c4'
          : obiwan
            ? '#c6b799'
            : ahsoka
              ? '#65404a'
              : ventress
                ? '#4a3442'
                : plagueis || sidious
                  ? '#16171e'
                  : '#38312d',
      0,
      true
    ),
    leather = wornMaterial('#352a25', 0.05, true),
    skin = material(
      yoda
        ? '#8eaa6e'
        : maul
          ? '#b64336'
          : ventress
            ? '#c5c7c2'
            : sidious
              ? '#b9b4aa'
              : plagueis
                ? '#929e9e'
                : ahsoka
                  ? '#c77c4d'
                  : '#c3987c',
      { roughness: 0.8 }
    );
  const surface = rex ? white : cloth;
  // Rounded torso with separate armour/robe layers, instead of a rectangular body.
  const chest = mesh(
    new THREE.CylinderGeometry(0.37, 0.27, 0.68, 20),
    rex ? black : cloth,
    body,
    0,
    1.58,
    0
  );
  chest.scale.z = 0.65;
  ellipsoid(body, black, [0.29, 0.17, 0.19], [0, 1.13, 0]);
  const neck = mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.18, 12),
    rex ? black : skin,
    body,
    0,
    2.0,
    0
  );
  const head = new THREE.Group();
  head.position.set(0, 2.23, 0);
  body.add(head);
  if (rex) {
    ellipsoid(head, white, [0.285, 0.315, 0.265], [0, 0.025, 0], 24);
    panel(
      head,
      white,
      [
        [-0.27, 0.12],
        [-0.23, -0.25],
        [0, -0.31],
        [0.23, -0.25],
        [0.27, 0.12],
      ],
      0.08,
      [0, 0, -0.24]
    );
    // Phase-II brow, T visor, cheek vents and blue Captain Rex markings.
    panel(
      head,
      black,
      [
        [-0.25, 0.08],
        [-0.23, -0.005],
        [-0.065, -0.035],
        [-0.045, -0.22],
        [0.045, -0.22],
        [0.065, -0.035],
        [0.23, -0.005],
        [0.25, 0.08],
      ],
      0.012,
      [0, 0, -0.335]
    );
    for (const side of [-1, 1]) {
      const cheek = panel(
        head,
        white,
        [
          [0, 0.03],
          [0.14, -0.01],
          [0.13, -0.17],
          [0, -0.23],
        ],
        0.025,
        [side * 0.095, -0.06, -0.32]
      );
      cheek.rotation.y = side * -0.2;
      for (let i = 0; i < 3; i++)
        box(head, black, [0.035, 0.014, 0.015], [side * (0.16 + i * 0.025), -0.16, -0.35]);
      ellipsoid(head, white, [0.075, 0.13, 0.1], [side * 0.26, -0.08, -0.02]);
      panel(
        head,
        blue,
        [
          [-0.045, 0],
          [0, 0.1],
          [0.04, 0.02],
          [0.02, -0.04],
        ],
        0.01,
        [side * 0.13, 0.15, -0.25]
      );
    }
    box(head, blue, [0.075, 0.51, 0.02], [0, 0.04, -0.276]);
    ellipsoid(head, blue, [0.05, 0.3, 0.26], [0, 0.07, 0.03]);
    rod(head, black, [0.31, -0.01, 0.02], [0.31, 0.48, 0.02], 0.025);
    box(head, black, [0.12, 0.06, 0.1], [0.27, 0.49, -0.02]);
    panel(
      body,
      white,
      [
        [-0.35, 0.28],
        [-0.3, -0.15],
        [-0.09, -0.26],
        [0.09, -0.26],
        [0.3, -0.15],
        [0.35, 0.28],
      ],
      0.1,
      [0, 1.64, -0.23]
    );
    box(body, blue, [0.61, 0.1, 0.025], [0, 1.7, -0.35]);
    for (const side of [-1, 1])
      ellipsoid(body, white, [0.15, 0.2, 0.08], [side * 0.16, 1.25, -0.2]);
    box(body, white, [0.48, 0.49, 0.13], [0, 1.6, 0.22]);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        box(body, black, [0.13, 0.028, 0.02], [side * 0.14, 1.48 + i * 0.08, 0.3]);
    for (const side of [-1, 1]) {
      const kama = panel(
        body,
        black,
        [
          [-0.15, 0.1],
          [-0.22, -0.48],
          [0.15, -0.46],
          [0.15, 0.1],
        ],
        0.025,
        [side * 0.26, 1.02, 0.08]
      );
      kama.rotation.y = side * 0.35;
      markCloth(kama, 'kama');
    }
  } else if (plo) {
    const orange = wornMaterial('#b98048'),
      mask = wornMaterial('#869ca0', 0.65);
    ellipsoid(head, orange, [0.28, 0.34, 0.26], [0, 0, 0], 24);
    for (const side of [-1, 1]) {
      const brow = ellipsoid(head, orange, [0.13, 0.16, 0.13], [side * 0.18, 0.16, -0.07]);
      brow.rotation.z = side * -0.4;
      ellipsoid(head, black, [0.12, 0.08, 0.075], [side * 0.14, 0.02, -0.25]);
      const lens = mesh(
        new THREE.TorusGeometry(0.085, 0.025, 8, 16),
        mask,
        head,
        side * 0.14,
        0.02,
        -0.31
      );
      lens.scale.x = 1.25;
      rod(head, mask, [side * 0.12, -0.13, -0.28], [side * 0.24, -0.19, -0.12], 0.055);
      mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.2, 10), mask, head, side * 0.22, -0.19, -0.12);
      rod(head, orange, [side * 0.27, 0.08, 0], [side * 0.32, -0.04, -0.05], 0.045);
    }
    ellipsoid(head, mask, [0.13, 0.13, 0.1], [0, -0.14, -0.28]);
    for (let i = 0; i < 4; i++)
      box(head, black, [0.15, 0.015, 0.015], [0, -0.2 + i * 0.035, -0.37]);
    box(body, wornMaterial('#c4b79a'), [0.32, 0.5, 0.045], [0, 1.64, -0.25]);
  } else {
    ellipsoid(head, skin, plagueis ? [0.18, 0.43, 0.19] : [0.23, 0.3, 0.23], [0, 0, 0], 24);
    ellipsoid(head, skin, [0.185, 0.15, 0.19], [0, -0.16, -0.035]);
    ellipsoid(head, skin, [0.045, 0.085, 0.07], [0, -0.02, -0.224]);
    for (const side of [-1, 1]) {
      ellipsoid(head, skin, [0.045, 0.075, 0.045], [side * 0.23, -0.025, 0]);
      ellipsoid(head, material('#ece5d7'), [0.045, 0.015, 0.009], [side * 0.086, 0.035, -0.225]);
      ellipsoid(head, material('#5e7e8b'), [0.012, 0.013, 0.008], [side * 0.086, 0.035, -0.234]);
      rod(head, leather, [side * 0.035, 0.085, -0.22], [side * 0.14, 0.09, -0.19], 0.018);
    }
    rod(head, material('#8c6154'), [-0.06, -0.14, -0.205], [0.06, -0.14, -0.205], 0.009);
    if (kind === 'anakin')
      rod(head, material('#c0a28d'), [0.11, 0.13, -0.211], [0.09, -0.01, -0.235], 0.006);
    if (ahsoka) {
      const ivory = wornMaterial('#e4ded2'),
        stripe = wornMaterial('#496b87');
      for (const side of [-1, 1]) {
        const horn = mesh(
          new THREE.ConeGeometry(0.13, 0.5, 16),
          ivory,
          head,
          side * 0.15,
          0.38,
          0.04
        );
        horn.rotation.z = side * -0.18;
        stripedTail(
          head,
          [
            [side * 0.2, 0.18, 0.03],
            [side * 0.26, -0.2, 0.12],
            [side * 0.22, -0.58, 0.15],
          ],
          0.11
        );
      }
      stripedTail(
        head,
        [
          [0, 0.13, 0.22],
          [0, -0.28, 0.3],
          [0, -0.75, 0.32],
        ],
        0.13
      );
      panel(
        head,
        ivory,
        [
          [-0.13, 0.15],
          [0, 0.06],
          [0.13, 0.15],
          [0, 0.23],
        ],
        0.01,
        [0, 0, -0.235]
      );
      for (const side of [-1, 1])
        panel(
          head,
          ivory,
          [
            [-0.04, 0.06],
            [0, 0],
            [0.04, 0.06],
          ],
          0.01,
          [side * 0.13, -0.025, -0.22]
        );
    } else if (maul || ventress || plagueis) {
      if (maul) {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          const horn = mesh(
            new THREE.ConeGeometry(0.035, 0.14, 10),
            material('#d2c7a7'),
            head,
            Math.sin(a) * 0.19,
            0.24 + Math.cos(a) * 0.02,
            Math.cos(a) * 0.16
          );
          horn.rotation.z = -Math.sin(a) * 0.5;
        }
        for (const side of [-1, 1]) {
          panel(
            head,
            black,
            [
              [-0.04, 0.19],
              [0.025, 0.02],
              [0.07, -0.14],
              [-0.01, -0.1],
            ],
            0.012,
            [side * 0.09, 0, -0.225]
          );
          panel(
            head,
            black,
            [
              [-0.055, 0.04],
              [0.055, 0.04],
              [0.025, -0.11],
              [-0.035, -0.07],
            ],
            0.01,
            [side * 0.16, 0.03, -0.17]
          );
        }
      } else if (ventress) {
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++)
            rod(
              head,
              black,
              [side * 0.1, 0.14 - i * 0.035, -0.21],
              [side * 0.18, 0.13 - i * 0.035, -0.16],
              0.007
            );
      } else {
        head.position.y = 2.32;
        ellipsoid(head, skin, [0.11, 0.18, 0.15], [0, -0.22, -0.1]);
      }
    } else if (yoda) {
      head.scale.setScalar(1.35);
      for (const side of [-1, 1]) {
        const ear = ellipsoid(head, skin, [0.38, 0.09, 0.055], [side * 0.45, 0.02, 0]);
        ear.rotation.z = side * 0.18;
        rod(
          head,
          material('#697f54'),
          [side * 0.08, 0.15, -0.21],
          [side * 0.19, 0.11, -0.19],
          0.018
        );
      }
    } else {
      const hair = wornMaterial(
        dooku ? '#b7b5a9' : padme ? '#433029' : obiwan ? '#7b5138' : '#493428',
        0,
        true
      );
      ellipsoid(head, hair, [0.25, 0.19, 0.245], [0, 0.19, 0.035]);
      for (let i = 0; i < (obiwan ? 9 : 13); i++) {
        const angle = (i / (obiwan ? 9 : 13)) * Math.PI * 2;
        const lock = ellipsoid(
          head,
          hair,
          [0.07, 0.15, 0.075],
          [Math.sin(angle) * 0.19, 0.08 + Math.cos(angle) * 0.04, Math.cos(angle) * 0.18 + 0.04]
        );
        lock.rotation.z = Math.sin(angle) * 0.35;
      }

      if (padme) {
        ellipsoid(head, hair, [0.18, 0.17, 0.15], [0, 0.08, 0.23]);
      }
      if (obiwan || dooku) {
        const beard = wornMaterial(dooku ? '#c0beb2' : '#845c40');
        ellipsoid(head, beard, [0.19, 0.14, 0.1], [0, -0.16, -0.15]);
        ellipsoid(head, skin, [0.045, 0.07, 0.07], [0, -0.02, -0.224]);
      }
    }
    if (
      !ahsoka &&
      !padme &&
      ![
        'tarfful',
        'aayla',
        'aurra',
        'vizsla',
        'bossk',
        'tambor',
        'poggle',
        'hondo',
        'bokatan',
        'durge',
        'hk47',
      ].includes(kind)
    )
      for (const side of [-1, 1]) {
        const tabard = panel(
          body,
          leather,
          [
            [-0.1, 0.4],
            [-0.13, -0.73],
            [0.13, -0.73],
            [0.11, 0.4],
          ],
          0.025,
          [side * 0.18, 1.52, -0.235]
        );
        tabard.rotation.z = side * -0.11;
      }
    if (
      ![
        'tarfful',
        'aayla',
        'aurra',
        'vizsla',
        'bossk',
        'tambor',
        'poggle',
        'hondo',
        'bokatan',
        'durge',
        'hk47',
      ].includes(kind)
    ) {
      const skirt = mesh(
        new THREE.CylinderGeometry(
          0.27,
          padme ? 0.28 : ahsoka ? 0.31 : 0.39,
          padme ? 0.16 : ahsoka ? 0.43 : 0.68,
          14,
          1,
          true
        ),
        cloth,
        body,
        0,
        0.9,
        0
      );
      skirt.scale.z = 0.72;
      for (let i = 0; i < 8; i++)
        rod(body, leather, [(i - 3.5) * 0.08, 1.1, 0.19], [(i - 3.5) * 0.1, 0.56, 0.25], 0.008);
    }
  }
  const belt = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16), leather, body, 0, 1.13, 0);
  belt.scale.z = 0.75;
  box(body, material('#9d9b94', { metalness: 0.7 }), [0.13, 0.09, 0.035], [0, 1.14, -0.25]);
  for (const side of [-1, 1])
    for (let i = 0; i < 2; i++)
      box(body, rex ? white : leather, [0.1, 0.13, 0.08], [side * (0.14 + i * 0.11), 1.12, -0.21]);
  const legs = [],
    arms = [],
    knees = [],
    elbows = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.18, 1.02, 0);
    body.add(leg);
    legs.push(leg);
    const thigh = mesh(
      new THREE.CapsuleGeometry(rex ? 0.115 : 0.13, 0.25, 5, 12),
      rex ? white : leather,
      leg,
      0,
      -0.2,
      0
    );
    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    leg.add(knee);
    knees.push(knee);
    ellipsoid(knee, rex ? white : leather, [0.12, 0.12, 0.09], [0, 0, -0.07]);
    mesh(new THREE.CapsuleGeometry(0.1, 0.24, 5, 12), rex ? white : black, knee, 0, -0.2, 0);
    ellipsoid(knee, black, [0.12, 0.09, 0.23], [0, -0.47, -0.09]);
    if (rex) box(knee, blue, [0.07, 0.22, 0.02], [0, -0.19, -0.105]);
    const arm = new THREE.Group();
    arm.position.set(side * 0.39, 1.84, 0);
    body.add(arm);
    arms.push(arm);
    ellipsoid(arm, surface, [0.145, 0.16, 0.15], [side * 0.04, -0.04, 0]);
    mesh(new THREE.CapsuleGeometry(0.095, 0.2, 4, 12), surface, arm, 0, -0.22, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.39, 0);
    arm.add(elbow);
    elbows.push(elbow);
    ellipsoid(elbow, black, [0.09, 0.08, 0.1], [0, 0, 0]);
    mesh(new THREE.CapsuleGeometry(0.095, 0.19, 4, 12), rex ? white : leather, elbow, 0, -0.15, 0);
    ellipsoid(
      elbow,
      rex || (kind === 'anakin' && side === 1) ? black : skin,
      [0.085, 0.1, 0.09],
      [0, -0.36, -0.01]
    );
    const glove = rex || (kind === 'anakin' && side === 1) ? black : skin;
    for (let finger = 0; finger < 3; finger++) {
      const grip = mesh(
        new THREE.CapsuleGeometry(0.021, 0.07, 3, 8),
        glove,
        elbow,
        0,
        -0.325 - finger * 0.025,
        -0.075
      );
      grip.rotation.z = Math.PI / 2;
    }
    const thumb = mesh(
      new THREE.CapsuleGeometry(0.024, 0.065, 3, 8),
      glove,
      elbow,
      -side * 0.066,
      -0.335,
      -0.045
    );
    thumb.rotation.z = side * 0.6;
    if (rex) {
      ellipsoid(arm, blue, [0.17, 0.1, 0.185], [side * 0.04, -0.01, 0]);
      box(elbow, blue, [0.11, 0.12, 0.02], [0, -0.16, -0.105]);
    }
  }
  if (kind === 'echo') {
    [arms[0], arms[1]] = [arms[1], arms[0]];
    [elbows[0], elbows[1]] = [elbows[1], elbows[0]];
  }
  const weapon = new THREE.Group();
  arms[1].add(weapon);
  weapon.position.set(0, -0.74, -0.06);
  let blade, muzzleFlash, powerCell;
  const silver = material('#959c9f', { metalness: 0.85, roughness: 0.25 });
  if (kind === 'durge') {
    const tissue = material('#9c685e', { roughness: 0.7 });
    const lashes = new THREE.Group();
    lashes.name = 'durge-primary-tendrils';
    weapon.add(lashes);
    for (let i = 0; i < 5; i++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3((i - 2) * 0.045, 0, 0),
        new THREE.Vector3((i - 2) * 0.12, 0.08, -0.65),
        new THREE.Vector3((i - 2) * 0.16, Math.sin(i) * 0.15, -1.4),
        new THREE.Vector3((i - 2) * 0.14, 0.1, -2.35),
      ]);
      mesh(new THREE.TubeGeometry(curve, 18, 0.035 + i * 0.004, 5, false), tissue, lashes);
    }
  } else if (
    (heroes[kind].force || heroes[kind].melee) &&
    (!['lightning', 'ichor'].includes(heroes[kind].weapon) || plagueis)
  ) {
    rod(weapon, silver, [0, 0, 0.13], [0, 0, -0.2], 0.045);
    for (let i = 0; i < 5; i++)
      rod(weapon, black, [-0.028, 0, 0.08 - i * 0.04], [-0.028, 0, 0.06 - i * 0.04], 0.022);
    rod(weapon, silver, [0, 0, -0.2], [0, 0, -0.28], 0.065);
    blade = rod(
      weapon,
      material('#d4f5ff', {
        emissive: plagueis ? '#ff3030' : heroes[kind].color,
        emissiveIntensity: 4,
      }),
      [0, 0, -0.28],
      [0, 0, -2.05],
      0.025
    );
    const halo = rod(
      weapon,
      new THREE.MeshBasicMaterial({
        color: plagueis ? '#ff4545' : heroes[kind].color,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
      [0, 0, -0.28],
      [0, 0, -2.05],
      0.065
    );
    halo.castShadow = false;
    weapon.add(new THREE.PointLight(heroes[kind].color, 1.5, 3));
  } else if (!heroes[kind].force) {
    box(weapon, black, [0.12, 0.15, 0.38], [0, 0.02, -0.12]);
    rod(weapon, silver, [0, 0.04, -0.26], [0, 0.04, -0.57], 0.035);
    box(weapon, black, [0.1, 0.16, 0.12], [0, -0.1, 0.01]);
    box(weapon, black, [0.06, 0.05, 0.18], [0, 0.12, -0.12]);
    // The holster remains part of Rex's equipment even while the paired pistols are drawn.
    box(body, black, [0.12, 0.3, 0.13], [-0.31, 0.9, 0.01]);
  }
  if (!heroes[kind].force && !heroes[kind].melee) {
    ({ muzzleFlash, powerCell } = rifleEffects(weapon, silver));
  }
  let offhand = null;
  if (
    ahsoka ||
    ventress ||
    kind === 'krell' ||
    kind === 'rex' ||
    kind === 'cadbane' ||
    kind === 'jango' ||
    kind === 'bokatan'
  ) {
    offhand = weapon.clone(true);
    arms[0].add(offhand);
    offhand.scale.setScalar(ventress || kind === 'cadbane' || kind === 'jango' ? 0.95 : 0.72);
    offhand.rotation.y = Math.PI;
  }
  if (maul) {
    rod(weapon, silver, [0, 0, 0.1], [0, 0, 0.35], 0.05);
    rod(
      weapon,
      material('#ffded9', { emissive: heroes.maul.color, emissiveIntensity: 4 }),
      [0, 0, 0.35],
      [0, 0, 2.0],
      0.028
    );
    rod(
      weapon,
      new THREE.MeshBasicMaterial({
        color: heroes.maul.color,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
      [0, 0, 0.35],
      [0, 0, 2.0],
      0.065
    );
  }
  if (sidious) {
    const hood = mesh(
      new THREE.SphereGeometry(0.39, 24, 16, 0, Math.PI),
      cloth,
      head,
      0,
      0.08,
      0.03
    );
    hood.scale.y = 1.15;
    for (let i = 0; i < 4; i++)
      rod(
        head,
        leather,
        [-0.13, 0.08 + i * 0.035, -0.225],
        [0.13, 0.08 + i * 0.035, -0.225],
        0.006
      );
    rod(weapon, silver, [0, 0, 0.1], [0, 0, -0.2], 0.05);
    blade = rod(
      weapon,
      material('#ffe4e4', { emissive: '#ff3030', emissiveIntensity: 3 }),
      [0, 0, -0.24],
      [0, 0, -1.8],
      0.03
    );
    rod(
      weapon,
      new THREE.MeshBasicMaterial({
        color: '#ff4545',
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      }),
      [0, 0, -0.24],
      [0, 0, -1.8],
      0.08
    );
    weapon.visible = false;
  }
  if (dooku || plagueis || sidious) {
    const cape = panel(
      body,
      wornMaterial(dooku ? '#5a483a' : '#22262c', 0, true),
      [
        [-0.38, 0.4],
        [-0.51, -1.15],
        [0.51, -1.15],
        [0.38, 0.4],
      ],
      0.015,
      [0, 1.6, 0.24]
    );
    cape.rotation.x = -0.08;
    markCloth(cape);
  }
  if (obiwan)
    for (const arm of arms) {
      ellipsoid(arm, white, [0.16, 0.14, 0.17], [0, -0.02, 0]);
      ellipsoid(arm, white, [0.1, 0.19, 0.11], [0, -0.53, 0]);
    }
  let forceBarrier;
  if (kind === 'talzin') {
    forceBarrier = mesh(
      new THREE.SphereGeometry(1.35, 24, 16),
      new THREE.MeshBasicMaterial({
        color: kind === 'talzin' ? '#77e591' : '#ad9cff',
        transparent: true,
        opacity: 0.17,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      root,
      0,
      1.25,
      0
    );
    forceBarrier.visible = false;
    forceBarrier.userData.noCombatCollision = true;
    const lattice = mesh(
      new THREE.IcosahedronGeometry(1.37, 1),
      new THREE.MeshBasicMaterial({
        color: kind === 'talzin' ? '#b4f3bc' : '#d1c4ff',
        transparent: true,
        opacity: 0.3,
        wireframe: true,
        depthWrite: false,
      }),
      forceBarrier
    );
    lattice.castShadow = false;
  }
  dressFrontierHero(kind, head, body, arms, weapon);
  dressTarfful(kind, head, body, arms, weapon);
  dressVader(kind, head, body, arms);
  dressHuntersWitchesHero(kind, head, body, arms, weapon);
  if (hasGuardSaber(kind)) weapon.visible = false;
  dressCloneWarsHero(kind, head, body, arms, weapon, blade, offhand);
  elbows[1].add(weapon);
  weapon.position.y = -0.35;
  if (offhand) {
    elbows[0].add(offhand);
    offhand.position.set(0, -0.35, -0.06);
  }

  if (yoda) {
    modelOffset.scale.setScalar(0.48);
    flipPivot.position.y = 0.53;
    modelOffset.position.y = -0.53;
  }
  refineSpecialistHelmet(kind, head);
  refineHeroSilhouette(kind, { head, body, arms });
  tailoredHeroDetails(kind, head, body);
  const face = installCharacterFace(kind, head);
  addSpecialistDetails(kind, { root, body, head, weapon, arms });
  finishActorRig(body);
  addContactShadow(root);
  return {
    root,
    flipPivot,
    body,
    head,
    face,
    hat: head.getObjectByName('embo-hat'),
    weaponGripY: -0.35,
    arms,
    legs,
    knees,
    elbows,
    weapon,
    muzzleFlash,
    powerCell,
    forceBarrier,
    kind,
    blade,
    offhand,
    isForce: heroes[kind].force || heroes[kind].melee,
    phase: 0,
    hp: 100,
    cooldown: 0,
    stun: 0,
    dead: false,
  };
}

// Apply the modelling pass before merging and skinning. Scenery also uses
// consolidateRig and must retain its original edges and collision bounds.
export function finishActorRig(root) {
  root.traverse(softenActorPart);
  consolidateRig(root);
}

// Merge rigid details by material within each joint, retaining the articulated hierarchy.
export function consolidateRig(parent) {
  for (const child of [...parent.children]) if (child.isGroup) consolidateRig(child);
  const buckets = new Map();
  for (const child of parent.children)
    if (
      child.isMesh &&
      !child.isInstancedMesh &&
      !child.isSkinnedMesh &&
      !child.children.length &&
      !Array.isArray(child.material) &&
      child.geometry.attributes.normal &&
      child.geometry.attributes.uv &&
      !child.userData.dynamic &&
      !child.material.isShaderMaterial &&
      !child.material.vertexColors &&
      !child.material.transparent
    ) {
      const list = buckets.get(child.material) || [];
      list.push(child);
      buckets.set(child.material, list);
    }
  for (const [surface, parts] of buckets) {
    if (parts.length < 2) continue;
    // Keep shared vertices indexed. Expanding each triangle here used to make
    // large temporary JS arrays and duplicate normals and UVs at every joint.
    let vertices = 0,
      elements = 0;
    for (const { geometry: g } of parts) {
      vertices += g.attributes.position.count;
      elements += g.index?.count ?? g.attributes.position.count;
    }
    const geometry = new THREE.BufferGeometry();
    const indices = vertices < 65535 ? new Uint16Array(elements) : new Uint32Array(elements);
    for (const name of ['position', 'normal', 'uv']) {
      const size = name === 'uv' ? 2 : 3;
      geometry.setAttribute(
        name,
        new THREE.BufferAttribute(new Float32Array(vertices * size), size)
      );
    }
    let offset = 0,
      cursor = 0;
    for (const part of parts) {
      part.updateMatrix();
      const g = part.geometry.clone().applyMatrix4(part.matrix);
      for (const [name, attribute] of Object.entries(geometry.attributes))
        attribute.array.set(g.attributes[name].array, offset * attribute.itemSize);
      const count = g.index?.count ?? g.attributes.position.count;
      for (let i = 0; i < count; i++) indices[cursor++] = offset + (g.index ? g.index.getX(i) : i);
      offset += g.attributes.position.count;
      g.dispose();
      parent.remove(part);
      part.geometry.dispose();
    }
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    const batch = mesh(geometry, surface, parent);
    batch.castShadow = parts.some((part) => part.castShadow);
    batch.receiveShadow = parts.some((part) => part.receiveShadow);
  }
}

let contactMap;
function makeContactMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d'),
    gradient = context.createRadialGradient(32, 32, 4, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(0,0,0,.5)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}
export function addContactShadow(root, radius = 0.55) {
  contactMap ??= makeContactMap();
  const shadow = mesh(
    new THREE.PlaneGeometry(radius * 3, radius * 3),
    new THREE.MeshBasicMaterial({
      map: contactMap.clone(),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
    root,
    0,
    0.025,
    0
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.castShadow = shadow.receiveShadow = false;
  shadow.userData.noCombatCollision = true;
  shadow.name = 'ContactShadow';
  root.userData.contactShadow = shadow;
}

function stripedTail(parent, points, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geometry = new THREE.TubeGeometry(curve, 32, radius, 12, false),
    positions = geometry.attributes.position,
    uv = geometry.attributes.uv,
    colors = [];
  const white = new THREE.Color('#e2ded4'),
    blue = new THREE.Color('#486c89');
  for (let i = 0; i < positions.count; i++) {
    const t = uv.getX(i),
      center = curve.getPointAt(t),
      factor = 1 - t * 0.58;
    const point = new THREE.Vector3()
      .fromBufferAttribute(positions, i)
      .sub(center)
      .multiplyScalar(factor)
      .add(center);
    positions.setXYZ(i, point.x, point.y, point.z);
    const band =
      Math.sin((t + Math.sin(uv.getY(i) * Math.PI * 2) * 0.025) * Math.PI * 10) > 0 ? white : blue;
    colors.push(band.r, band.g, band.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  mesh(geometry, material('#ffffff', { vertexColors: true, roughness: 0.7 }), parent);
}
