import { dressEraBoss } from '../characters/era-boss-models.js';
import { storyBosses, prepareBoss } from './frontlines-bosses.js';
import { buildGrievous } from '../characters/frontlines-grievous.js';
import { cloneVariants, buildCloneEnemy } from '../characters/frontlines-clones.js';
import { enemyVariants, decorateVariant } from './frontlines-variants.js';
import { buildHero } from '../characters/frontlines-models.js';
import { THREE, material, mesh, box } from '../world/frontlines-primitives.js';
import {
  ellipsoid,
  rod,
  panel,
  wornMaterial,
  consolidateRig,
  addContactShadow,
} from '../characters/frontlines-models.js';

function shieldMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new THREE.Color('#568fff') } },
    vertexShader: `varying vec3 vNormal; varying vec3 vView; void main(){vec4 p=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vView=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform vec3 tint;varying vec3 vNormal;varying vec3 vView;void main(){float edge=pow(1.-abs(dot(normalize(vNormal),normalize(vView))),2.6);gl_FragColor=vec4(tint,.035+edge*.5);}`,
  });
}
function createBaseEnemy(kind, scene) {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  scene.add(root);
  const dark = wornMaterial('#30383d', 0.55),
    tan = wornMaterial('#c4ad80', 0.35),
    steel = wornMaterial('#687982', 0.7),
    copper = wornMaterial('#8c7456', 0.65),
    red = material('#e96f46', { emissive: '#c63e21', emissiveIntensity: 2 });
  const skin = ['droid', 'sniper', 'rocket', 'stap', 'security'].includes(kind) ? tan : steel;
  const legs = [],
    arms = [],
    knees = [],
    weapon = new THREE.Group();
  const joint = (parent, x, y, z, r = 0.09) => ellipsoid(parent, dark, [r, r, r], [x, y, z]);
  function limb(x, y, thickness, length, front = 0) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, front);
    body.add(pivot);
    joint(pivot, 0, 0, 0, thickness * 1.3);
    rod(pivot, skin, [0, 0, 0], [0, -length, 0], thickness);
    return pivot;
  }
  if (kind === 'probe') {
    ellipsoid(body, steel, [0.48, 0.32, 0.48], [0, 1.7, 0]);
    for (const side of [-1, 1]) {
      ellipsoid(body, red, [0.08, 0.08, 0.04], [side * 0.18, 1.75, -0.45]);
      rod(body, dark, [side * 0.3, 1.55, 0], [side * 0.6, 0.8, -0.1], 0.045);
    }
    rod(body, steel, [0, 1.9, 0], [0, 2.6, 0], 0.02);
    arms.push(new THREE.Group(), new THREE.Group());
    legs.push(new THREE.Group(), new THREE.Group());
    root.userData.flying = true;
  } else if (kind === 'droideka') {
    // Curved armoured back, high sensor stalk and three radial, two-section legs.
    const arch = mesh(
      new THREE.TorusGeometry(0.68, 0.13, 10, 24, Math.PI * 1.45),
      copper,
      body,
      0,
      1.25,
      0.22
    );
    arch.rotation.y = Math.PI / 2;
    arch.rotation.z = -0.65;
    ellipsoid(body, dark, [0.28, 0.44, 0.25], [0, 1.16, 0.17]);
    for (let i = 0; i < 6; i++) {
      const plate = ellipsoid(
        body,
        copper,
        [0.37, 0.17, 0.12],
        [0, 0.72 + i * 0.17, 0.48 + Math.sin(i * 0.5) * 0.08]
      );
      plate.rotation.x = -0.35 + i * 0.08;
    }
    rod(body, copper, [0, 1.4, 0.2], [0, 1.93, -0.23], 0.08);
    ellipsoid(body, copper, [0.21, 0.15, 0.18], [0, 1.95, -0.28]);
    for (const side of [-1, 1]) {
      rod(body, copper, [side * 0.12, 1.96, -0.28], [side * 0.23, 2.09, -0.39], 0.035);
      ellipsoid(body, red, [0.065, 0.055, 0.045], [side * 0.12, 1.94, -0.43]);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const leg = new THREE.Group();
      leg.position.set(0, 0.77, 0.12);
      leg.rotation.y = a;
      body.add(leg);
      rod(leg, copper, [0, 0, 0], [0, -0.18, 0.62], 0.065);
      joint(leg, 0, -0.18, 0.62, 0.1);
      rod(leg, dark, [0, -0.18, 0.62], [0, -0.7, 0.94], 0.05);
      box(leg, copper, [0.15, 0.07, 0.32], [0, -0.72, 0.99]);
      legs.push(leg);
    }
    for (const side of [-1, 1]) {
      rod(body, copper, [side * 0.2, 1.5, 0.12], [side * 0.72, 1.38, -0.11], 0.065);
      const arm = new THREE.Group();
      arm.position.set(side * 0.73, 1.38, -0.12);
      body.add(arm);
      arms.push(arm);
      ellipsoid(arm, copper, [0.17, 0.19, 0.25], [0, 0, 0]);
      for (const y of [-0.1, 0.1]) {
        rod(arm, dark, [0, y, 0], [0, y, -0.94], 0.055);
        rod(arm, copper, [0, y, -0.42], [0, y, -0.72], 0.075);
      }
    }
    const shield = mesh(new THREE.SphereGeometry(1.43, 28, 20), shieldMaterial(), body, 0, 1.1, 0);
    shield.castShadow = false;
    shield.receiveShadow = false;
    root.userData.shield = shield;
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.8, 0);
    body.add(wheel);
    ellipsoid(wheel, copper, [0.57, 0.68, 0.68], [0, 0, 0]);
    for (const x of [-0.38, 0, 0.38]) {
      const band = mesh(new THREE.TorusGeometry(0.63, 0.045, 8, 28), dark, wheel, x, 0, 0);
      band.rotation.y = Math.PI / 2;
    }
    wheel.visible = false;
    root.userData.wheel = wheel;
  } else if (kind === 'spider') {
    ellipsoid(body, steel, [0.83, 0.65, 0.72], [0, 1.05, 0]);
    const band = mesh(new THREE.TorusGeometry(0.73, 0.055, 8, 24), dark, body, 0, 1.05, 0);
    band.rotation.x = Math.PI / 2;
    ellipsoid(body, red, [0.18, 0.15, 0.08], [0, 1.25, -0.69]);
    rod(body, dark, [0, 1.0, -0.6], [0, 0.95, -1.7], 0.085);
    rod(body, steel, [0, 0.95, -1.2], [0, 0.95, -1.6], 0.12);
    rod(body, steel, [0, 1.6, 0.15], [0, 2.5, 0.15], 0.035);
    ellipsoid(body, dark, [0.14, 0.06, 0.14], [0, 2.5, 0.15]);
    for (const side of [-1, 1])
      for (const front of [-1, 1]) {
        const leg = new THREE.Group();
        leg.position.set(side * 0.55, 0.95, front * 0.45);
        body.add(leg);
        legs.push(leg);
        rod(leg, steel, [0, 0, 0], [side * 0.65, 0.04, front * 0.25], 0.1);
        joint(leg, side * 0.65, 0.04, front * 0.25, 0.15);
        rod(leg, dark, [side * 0.65, 0.04, front * 0.25], [side * 0.95, -0.88, front * 0.5], 0.065);
        box(leg, steel, [0.24, 0.1, 0.4], [side * 0.95, -0.9, front * 0.5]);
      }
    arms.push(new THREE.Group(), new THREE.Group());
  } else {
    const heavy = kind === 'heavy',
      thin = ['droid', 'sniper', 'rocket', 'stap', 'security'].includes(kind),
      commando = kind === 'commando',
      human = kind === 'umbaran' || kind === 'mandalorian';
    if (thin) {
      const torso = mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.65, 8), tan, body, 0, 1.48, 0);
      torso.scale.z = 0.65;
      box(body, tan, [0.36, 0.55, 0.2], [0, 1.53, 0.25]);
      for (let i = 0; i < 3; i++) box(body, dark, [0.25, 0.035, 0.02], [0, 1.4 + i * 0.1, 0.36]);
      rod(body, dark, [0, 1.78, 0], [0, 2.1, -0.035], 0.055);
      ellipsoid(body, tan, [0.14, 0.16, 0.33], [0, 2.2, -0.12]);
      panel(
        body,
        tan,
        [
          [-0.11, 0.05],
          [-0.075, -0.09],
          [0.075, -0.09],
          [0.11, 0.05],
        ],
        0.32,
        [0, 2.18, -0.47]
      );
      for (const side of [-1, 1])
        box(body, dark, [0.025, 0.043, 0.03], [side * 0.075, 2.21, -0.48]);
      rod(body, tan, [0.19, 1.8, 0.27], [0.19, 2.42, 0.27], 0.018);
      if (kind === 'sniper') {
        box(body, material('#706860'), [0.36, 0.12, 0.2], [0, 1.75, -0.1]);
        ellipsoid(body, red, [0.055, 0.045, 0.03], [0.11, 2.23, -0.43]);
      }
    } else if (heavy) {
      ellipsoid(body, steel, [0.55, 0.56, 0.34], [0, 1.54, 0]);
      panel(
        body,
        steel,
        [
          [-0.49, 0.32],
          [-0.33, -0.36],
          [0.33, -0.36],
          [0.49, 0.32],
        ],
        0.12,
        [0, 1.6, -0.24]
      );
      for (const side of [-1, 1])
        ellipsoid(body, steel, [0.24, 0.25, 0.29], [side * 0.51, 1.85, 0]);
      ellipsoid(body, dark, [0.17, 0.14, 0.12], [0, 2.0, -0.12]);
      ellipsoid(body, red, [0.045, 0.035, 0.03], [-0.2, 1.9, -0.355]);
      box(body, dark, [0.35, 0.27, 0.24], [0, 1.08, 0]);
    } else {
      ellipsoid(body, skin, [0.31, 0.42, 0.19], [0, 1.5, 0]);
      panel(
        body,
        commando ? dark : steel,
        [
          [-0.29, 0.3],
          [-0.23, -0.25],
          [0.23, -0.25],
          [0.29, 0.3],
        ],
        0.07,
        [0, 1.56, -0.16]
      );
      rod(body, dark, [0, 1.87, 0], [0, 2.05, 0], 0.065);
      ellipsoid(body, human ? material('#858392') : steel, [0.215, 0.27, 0.19], [0, 2.21, 0]);
      panel(
        body,
        dark,
        [
          [-0.19, 0.08],
          [-0.13, -0.14],
          [0.13, -0.14],
          [0.19, 0.08],
        ],
        0.02,
        [0, 2.21, -0.18]
      );
      for (const side of [-1, 1])
        ellipsoid(
          body,
          human ? material('#a0d5bd', { emissive: '#45785c' }) : material('#d7ddd9'),
          [0.045, 0.025, 0.02],
          [side * 0.1, 2.23, -0.218]
        );
      if (commando) {
        rod(body, steel, [-0.13, 2.4, -0.1], [0.13, 2.4, -0.1], 0.018);
        box(body, steel, [0.085, 0.12, 0.035], [0, 2.15, -0.22]);
      }
    }
    box(body, dark, [thin ? 0.25 : 0.4, 0.12, 0.23], [0, 1.06, 0]);
    for (const side of [-1, 1]) {
      const leg = limb(side * (heavy ? 0.24 : 0.16), 1.0, thin ? 0.048 : 0.1, 0.42);
      legs.push(leg);
      const knee = new THREE.Group();
      knee.position.y = -0.43;
      leg.add(knee);
      knees.push(knee);
      joint(knee, 0, 0, 0, thin ? 0.065 : 0.11);
      rod(knee, skin, [0, 0, 0], [0, -0.43, 0], thin ? 0.04 : 0.085);
      box(knee, skin, [thin ? 0.14 : 0.2, 0.09, thin ? 0.35 : 0.4], [0, -0.45, -0.07]);
      const arm = limb(
        side * (heavy ? 0.59 : 0.37),
        1.83,
        thin ? 0.045 : heavy ? 0.15 : 0.09,
        0.64
      );
      arms.push(arm);
      if (!thin) {
        ellipsoid(arm, skin, [heavy ? 0.18 : 0.12, 0.17, 0.15], [0, -0.04, 0]);
        ellipsoid(arm, skin, [heavy ? 0.16 : 0.095, 0.19, 0.11], [0, -0.48, 0]);
      }
      joint(arm, 0, -0.66, 0, thin ? 0.06 : 0.095);
    }
    arms[1].add(weapon);
    weapon.position.set(0, -0.65, -0.04);
    if (kind === 'boss') {
      rod(weapon, dark, [0, 0, -1.3], [0, 0, 1.3], 0.038);
      for (const z of [-1.22, 1.22]) {
        rod(weapon, steel, [0, 0, z - 0.1], [0, 0, z + 0.1], 0.075);
        mesh(
          new THREE.TorusGeometry(0.13, 0.025, 6, 12),
          material('#bb91e9', { emissive: '#9237ef', emissiveIntensity: 3 }),
          weapon,
          0,
          0,
          z
        );
      }
      panel(
        body,
        wornMaterial('#8e897b', 0, true),
        [
          [-0.38, 0.5],
          [-0.49, -1.0],
          [0.48, -1.0],
          [0.36, 0.5],
        ],
        0.015,
        [0, 1.55, 0.22]
      );
    } else if (commando) {
      panel(
        weapon,
        material('#a5b2b9', { metalness: 0.8 }),
        [
          [-0.035, 0.1],
          [-0.05, -0.75],
          [0, -0.95],
          [0.05, -0.75],
          [0.035, 0.1],
        ],
        0.025,
        [0, 0, -0.05]
      );
    } else if (heavy) {
      for (const x of [-0.06, 0.06]) rod(weapon, dark, [x, 0.03, 0.1], [x, 0.03, -0.5], 0.035);
    } else {
      box(weapon, dark, [0.12, 0.14, 0.55], [0, 0, -0.18]);
      rod(weapon, dark, [0, 0.03, -0.3], [0, 0.03, kind === 'sniper' ? -1.3 : -0.75], 0.035);
      box(weapon, dark, [0.08, 0.12, 0.15], [0, -0.1, 0]);
      if (kind === 'sniper') rod(weapon, steel, [0, 0.15, -0.2], [0, 0.15, -0.6], 0.045);
    }
    if (kind === 'mandalorian') {
      const armor = material('#5a5d64', { metalness: 0.45 }),
        visor = material('#171b21');
      ellipsoid(body, armor, [0.27, 0.31, 0.25], [0, 2.22, 0]);
      box(body, visor, [0.42, 0.08, 0.04], [0, 2.24, -0.245]);
      box(body, visor, [0.065, 0.24, 0.04], [0, 2.13, -0.25]);
      for (const side of [-1, 1])
        mesh(
          new THREE.ConeGeometry(0.04, 0.13, 8),
          material('#a98e6a'),
          body,
          side * 0.16,
          2.52,
          -0.07
        );
      box(body, dark, [0.48, 0.5, 0.24], [0, 1.61, 0.3]);
    }
    if (human) {
      box(body, steel, [0.45, 0.55, 0.19], [0, 1.6, 0.24]);
      for (const side of [-1, 1])
        rod(body, dark, [side * 0.15, 2.05, -0.07], [side * 0.22, 1.72, -0.23], 0.03);
    }
  }
  if (kind === 'rocket') {
    for (const part of [...weapon.children]) {
      weapon.remove(part);
      part.geometry?.dispose();
    }
    rod(weapon, steel, [0, 0, 0.35], [0, 0, -1.05], 0.12);
    rod(weapon, dark, [0, 0, -0.85], [0, 0, -1.12], 0.16);
    box(weapon, dark, [0.05, 0.12, 0.28], [0, 0.15, -0.35]);
    box(body, material('#c9b353'), [0.32, 0.1, 0.19], [0, 1.76, -0.15]);
    for (const side of [-1, 1])
      rod(body, dark, [side * 0.2, 1.2, 0.35], [side * 0.2, 1.85, 0.35], 0.08);
  }
  if (kind === 'stap') {
    box(body, steel, [0.9, 0.15, 0.52], [0, 0.34, -0.1]);
    panel(
      body,
      steel,
      [
        [-0.15, 0],
        [-0.3, 0.75],
        [0, 1.4],
        [0.3, 0.75],
        [0.15, 0],
      ],
      0.18,
      [0, 0.35, -0.6]
    );
    for (const side of [-1, 1]) {
      rod(body, dark, [side * 0.15, 0.35, -0.1], [side * 0.4, 1.25, -0.45], 0.055);
      rod(body, steel, [side * 0.45, 0.8, -0.65], [side * 0.45, 0.8, -1.1], 0.065);
      const fan = mesh(
        new THREE.TorusGeometry(0.22, 0.07, 8, 16),
        dark,
        body,
        side * 0.55,
        0.6,
        -0.3
      );
      fan.rotation.x = Math.PI / 2;
      ellipsoid(
        body,
        material('#78c5ef', { emissive: '#28679f', emissiveIntensity: 1 }),
        [0.1, 0.04, 0.1],
        [side * 0.55, 0.56, -0.3]
      );
    }
    root.userData.flying = true;
  }
  consolidateRig(body);
  addContactShadow(root, kind === 'droideka' || kind === 'spider' ? 1 : 0.5);
  if (kind === 'droideka')
    root.userData.deployedParts = body.children.filter(
      (part) => part !== root.userData.wheel && part !== root.userData.shield
    );
  return {
    root,
    body,
    arms,
    legs,
    knees,
    weapon,
    kind,
    phase: Math.random() * 6,
    hp:
      {
        probe: 55,
        security: 50,
        mandalorian: 85,
        rocket: 70,
        stap: 90,
        boss: 260,
        heavy: 115,
        droideka: 160,
        commando: 75,
        sniper: 45,
        spider: 150,
        umbaran: 65,
      }[kind] || 45,
    cooldown: 0,
    stun: 0,
    dead: false,
    shield: kind === 'droideka' ? 90 : 0,
    shieldDelay: 0,
    telegraph: 0,
    rolling: false,
    fallVelocity: 0,
  };
}

export function createEnemy(kind, scene) {
  if (storyBosses[kind]) {
    const config = storyBosses[kind];
    const enemy =
      config.hero === 'grievous'
        ? buildGrievous(scene)
        : config.hero
          ? buildHero(config.hero, scene)
          : createBaseEnemy(config.base, scene);
    if (config.hero !== 'grievous') enemy.kind = 'boss';
    dressEraBoss(enemy, kind);
    return prepareBoss(enemy, kind);
  }
  if (cloneVariants[kind]) return buildCloneEnemy(kind, scene);
  const variant = enemyVariants[kind];
  let enemy;
  if (kind === 'fallen-anakin') {
    enemy = buildHero('anakin', scene);
    Object.assign(enemy, {
      kind: 'boss',
      shield: 0,
      shieldDelay: 0,
      telegraph: 0,
      fallVelocity: 0,
      rolling: false,
      cooldown: 0,
    });
  } else if (variant?.eraUnit) enemy = buildHero(variant.hero, scene);
  else enemy = createBaseEnemy(variant?.base || kind, scene);
  decorateVariant(enemy, kind);
  if (enemy.kind === 'droideka')
    enemy.root.userData.deployedParts = enemy.body.children.filter(
      (part) => part !== enemy.root.userData.wheel && part !== enemy.root.userData.shield
    );
  enemy.maxHp = enemy.hp;
  return enemy;
}
