import { buildWalkerCreature, animateWalker } from './kaiju-walker-model.js';
import { applyKaijuReactions, clearKaijuReactionOffsets } from './kaiju-reactions.js';
import {
  sampleKaijuWeight,
  applyKaijuWeight,
  createKaijuFeet,
  clearKaijuGrounding,
  applyKaijuGrounding,
} from './kaiju-weight.js';
import { buildQueenCreature, animateQueen } from './kaiju-queen-world.js';
import { registerArm, resetAttackJoints, animateAttack } from './kaiju-choreography.js';
import {
  wildsCreatureIds,
  buildWildsCreature,
  animateWildsCreature,
} from './kaiju-wilds-models.js';
import {
  frontierCreatureIds,
  buildFrontierCreature,
  animateFrontierCreature,
} from './kaiju-frontier-models.js';
import {
  expandedCreatureIds,
  buildExpandedCreature,
  animateExpandedCreature,
} from './kaiju-expansion-models.js';
import { kaijuSurface } from './kaiju-surface.js';
import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';
import { finishActorRig } from '../../characters/models/frontlines-models.js';
const mainSphere = new THREE.SphereGeometry(1, 22, 16);
const sphere = new THREE.SphereGeometry(1, 16, 12);
const detailSphere = new THREE.SphereGeometry(1, 9, 6);
const clawGeometry = new THREE.ConeGeometry(1, 1, 8);
function ellipsoid(parent, mat, at, scale) {
  const size = Math.max(...scale);
  const shape = size < 1.2 ? detailSphere : size >= 3 ? mainSphere : sphere;
  const m = mesh(shape.clone(), mat, parent, ...at);
  m.scale.set(...scale);
  return m;
}
function joint(parent, at) {
  const j = new THREE.Group();
  j.position.set(...at);
  parent.add(j);
  return j;
}
function segment(parent, mat, a, b, radius, end = radius * 0.8) {
  const av = new THREE.Vector3(...a),
    bv = new THREE.Vector3(...b),
    d = bv.clone().sub(av);
  const m = mesh(new THREE.CylinderGeometry(end, radius, d.length(), 10), mat, parent);
  m.position.copy(av.add(bv).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
function spike(parent, mat, at, size, rotation = [0, 0, 0]) {
  const m = mesh(clawGeometry.clone(), mat, parent, ...at);
  m.scale.set(...size);
  m.rotation.set(...rotation);
  return m;
}
function mouth(parent, mats, at, width, height, teeth = 12) {
  const j = joint(parent, at);
  const lower = joint(j, [0, -height * 0.1, -width * 0.15]);
  j.lowerJaw = lower;
  ellipsoid(
    lower,
    mats.skin,
    [0, -height * 0.65, width * 0.25],
    [width * 0.9, height * 0.3, width * 0.35]
  );
  ellipsoid(j, mats.dark, [0, 0, 0], [width, height, width * 0.35]);
  ellipsoid(
    lower,
    mats.flesh,
    [0, -height * 0.4, width * 0.37],
    [width * 0.8, height * 0.25, width * 0.25]
  );
  for (let i = 0; i < teeth; i++) {
    const x = ((i + 0.5) / teeth - 0.5) * width * 1.7;
    spike(
      j,
      mats.bone,
      [x, height * 0.65, width * 0.27],
      [(width / teeth) * 0.72, height * (i % 3 === 0 ? 0.8 : 0.5), (width / teeth) * 0.45],
      [Math.PI, 0, 0]
    );
    spike(
      lower,
      mats.bone,
      [x, -height * 0.6, width * 0.4],
      [(width / teeth) * 0.65, height * 0.45, (width / teeth) * 0.4]
    );
  }
  return j;
}
function eyes(parent, mats, y, z, separation, size, four = false) {
  for (const side of [-1, 1])
    for (let i = 0; i < (four ? 2 : 1); i++) {
      const x = side * (separation + i * size * 2.4);
      ellipsoid(parent, mats.dark, [x, y + i * size, z], [size * 1.5, size * 1.2, size]);
      ellipsoid(parent, mats.eye, [x, y + i * size, z + size * 0.7], [size, size, size * 0.5]);
      ellipsoid(
        parent,
        mats.dark,
        [x, y + i * size, z + size],
        [size * 0.3, size * 0.8, size * 0.15]
      );
      ellipsoid(
        parent,
        mats.glint,
        [x - size * 0.25, y + size * 0.35 + i * size, z + size * 1.1],
        [size * 0.18, size * 0.18, size * 0.12]
      );
    }
}
function tube(parent, mat, points, radius) {
  return mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
      28,
      radius,
      8,
      false
    ),
    mat,
    parent
  );
}
export function buildKaiju(beast, scene, surfaceSize) {
  const root = joint(scene, [0, 0, -7]),
    body = joint(root, [0, 0, 0]);
  const color = new THREE.Color(beast.color);
  const texture = kaijuSurface(beast.id, surfaceSize);
  const mats = {
    skin: material(beast.color, { roughness: 0.91, ...texture }),
    shade: material(color.clone().multiplyScalar(0.7), texture),
    light: material(color.clone().lerp(new THREE.Color('#eee0ba'), 0.22), texture),
    bone: material('#d1c5a1'),
    dark: material('#181a19'),
    flesh: material('#713b3a'),
    eye: material('#f4bb4f', { emissive: '#cc6508', emissiveIntensity: 0.7 }),
    glint: material('#ffffff'),
    metal: material('#4d555d', { metalness: 0.7 }),
  };
  const arms = [],
    legs = [],
    tails = [],
    heads = [],
    restraints = [],
    horns = [],
    harness = [];
  let jaw, head;
  const hand = (parent, at, size, fingers = 4) => {
    const h = joint(parent, at);
    ellipsoid(h, mats.skin, [0, 0, 0], [size * 0.8, size * 0.45, size]);
    for (let i = 0; i < fingers; i++) {
      const x = (i - (fingers - 1) / 2) * size * 0.48;
      segment(h, mats.skin, [x, 0, size * 0.5], [x * 1.2, -size * 0.3, size * 1.5], size * 0.2);
      spike(
        h,
        mats.bone,
        [x * 1.2, -size * 0.3, size * 1.7],
        [size * 0.15, size * 0.6, size * 0.16],
        [Math.PI / 2, 0, 0]
      );
    }
    return h;
  };
  const longArm = (side, y, length, thickness, x = 3) => {
    const shoulder = joint(body, [side * x, y, 0]);
    arms.push(shoulder);
    ellipsoid(shoulder, mats.skin, [0, 0, 0], [thickness * 1.3, thickness * 1.4, thickness]);
    segment(shoulder, mats.skin, [0, 0, 0], [side * 1.5, -length * 0.5, 0.6], thickness);
    const elbow = joint(shoulder, [side * 1.5, -length * 0.5, 0.6]);
    ellipsoid(elbow, mats.shade, [0, 0, 0], [thickness, thickness, thickness]);
    segment(
      elbow,
      mats.skin,
      [0, 0, 0],
      [side, -length * 0.4, 1.1],
      thickness * 0.9,
      thickness * 0.65
    );
    const h = hand(elbow, [side, -length * 0.43, 1.4], thickness * 1.05);
    registerArm(shoulder, elbow, h);
    return { shoulder, elbow, hand: h };
  };
  const footLeg = (side, y, length, x, z = 0, thickness = 1) => {
    const l = joint(body, [side * x, y, z]);
    legs.push(l);
    ellipsoid(l, mats.skin, [0, -length * 0.25, 0], [thickness * 1.2, length * 0.45, thickness]);
    const knee = joint(l, [0, -length * 0.5, 0]);
    segment(knee, mats.skin, [0, 0, 0], [side * 0.3, -length * 0.35, 0.4], thickness * 0.8);
    const foot = hand(knee, [side * 0.3, -length * 0.44, 0.8], thickness * 0.95, 3);
    registerArm(l, knee, foot);
  };
  const tail = (points, radius) => {
    const t = joint(body, points[0]);
    tails.push(t);
    const origin = points[0];
    tube(
      t,
      mats.skin,
      points.map((p) => p.map((v, i) => v - origin[i])),
      radius
    );
    return t;
  };
  if (beast.id === 'atst') {
    ({ head, jaw } = buildWalkerCreature(beast, { body, mats, arms, legs, heads, joint }));
  } else if (beast.id === 'geonosian-queen') {
    ({ head, jaw } = buildQueenCreature(beast, {
      body,
      mats,
      joint,
      ellipsoid,
      segment,
      mouth,
      eyes,
      longArm,
      legs,
      heads,
      tails,
    }));
  } else if (wildsCreatureIds.has(beast.id)) {
    ({ head, jaw } = buildWildsCreature(beast, {
      body,
      mats,
      arms,
      legs,
      tails,
      heads,
      joint,
      ellipsoid,
      segment,
      spike,
      tube,
      mouth,
      eyes,
      longArm,
      footLeg,
      hand,
    }));
  } else if (frontierCreatureIds.has(beast.id)) {
    ({ head, jaw } = buildFrontierCreature(beast, {
      body,
      mats,
      arms,
      legs,
      tails,
      heads,
      joint,
      ellipsoid,
      segment,
      spike,
      tube,
      mouth,
      eyes,
      longArm,
      footLeg,
      hand,
    }));
  } else if (expandedCreatureIds.has(beast.id)) {
    ({ head, jaw } = buildExpandedCreature(beast, {
      body,
      mats,
      arms,
      legs,
      tails,
      heads,
      joint,
      ellipsoid,
      segment,
      spike,
      tube,
      mouth,
      eyes,
      longArm,
      footLeg,
      hand,
      tail,
    }));
  } else if (['gorog', 'rancor', 'wampa'].includes(beast.id)) {
    const gorog = beast.id === 'gorog',
      wampa = beast.id === 'wampa';
    const h = gorog ? 29 : wampa ? 8 : 12,
      unit = h / 12;
    body.scale.setScalar(unit);
    ellipsoid(body, mats.skin, [0, 6.9, 0], [3.1, 3.7, 2.1]);
    ellipsoid(body, mats.light, [0, 6.5, 1.6], [2.1, 2.7, 0.7]);
    ellipsoid(body, mats.shade, [0, 8.7, -1], [3.4, 2.3, 2]);
    footLeg(-1, 3.2, 3, 1.4, 0, 1.05);
    footLeg(1, 3.2, 3, 1.4, 0, 1.05);
    for (const side of [-1, 1]) {
      const a = longArm(side, 8.5, gorog ? 7.8 : wampa ? 5.7 : 7, 1.15, 2.9);
      if (gorog) {
        const cuff = joint(a.elbow, [0, 0, 0]);
        restraints.push(cuff);
        mesh(
          new THREE.TorusGeometry(1.23, 0.22, 8, 16),
          mats.metal,
          cuff,
          side * 0.8,
          -2.1,
          0.8
        ).rotation.x = Math.PI / 2;
        for (let i = 0; i < 4; i++) {
          const c = mesh(
            new THREE.TorusGeometry(0.33, 0.11, 6, 10),
            mats.metal,
            cuff,
            side * 0.8,
            -2.5 - i * 0.5,
            0.8
          );
          c.rotation.y = ((i % 2) * Math.PI) / 2;
        }
      }
    }
    head = joint(body, [0, 10.1, 1]);
    heads.push(head);
    ellipsoid(head, mats.skin, [0, 0, 0], [2.1, 1.9, 1.8]);
    ellipsoid(head, mats.shade, [0, -0.25, 1.35], [1.7, 1.1, 1]);
    jaw = mouth(head, mats, [0, -0.75, 1.95], 1.35, 0.85, gorog ? 14 : 10);
    eyes(head, mats, 0.65, 1.5, 0.95, 0.23);
    ellipsoid(head, mats.skin, [0, 0.35, 1.8], [0.7, 0.45, 0.6]);
    for (const side of [-1, 1]) {
      ellipsoid(head, mats.dark, [side * 0.3, 0.25, 2.32], [0.15, 0.12, 0.08]);
      ellipsoid(head, mats.shade, [side, 0.98, 1.5], [0.8, 0.26, 0.4]);
      if (wampa)
        tube(
          head,
          mats.bone,
          [
            [side * 1.7, 0.9, 0],
            [side * 2.5, 0.3, 0.1],
            [side * 2.5, -0.5, 0.6],
          ],
          0.3
        );
    }
    if (!gorog && !wampa) {
      // The rancor's low, broad skull, protruding jaw and hunched shoulders distinguish it from the Gorog.
      head.position.set(0, 9.1, 2.3);
      head.scale.set(1.25, 1.12, 1.2);
      ellipsoid(body, mats.shade, [0, 8, -1.8], [3.6, 2.7, 2]);
      for (const side of [-1, 1]) {
        tube(
          head,
          mats.bone,
          [
            [side * 1.15, -1.3, 1.7],
            [side * 1.55, -0.65, 2.2],
            [side * 1.45, -0.1, 2.4],
          ],
          0.25
        );
        ellipsoid(head, mats.shade, [side * 1.55, -0.35, 1.1], [0.8, 0.9, 0.65]);
        for (let i = 0; i < 7; i++)
          ellipsoid(
            body,
            mats.shade,
            [side * (2.5 + Math.sin(i) * 0.3), 4 + i * 0.65, 0.8],
            [0.25 + (i % 2) * 0.12, 0.25, 0.25]
          );
      }
    }
    if (gorog) {
      for (const side of [-1, 1]) {
        tube(
          head,
          mats.shade,
          [
            [side * 1.3, 1, -0.6],
            [side * 2.7, 2, -1],
            [side * 3.2, 2.9, -0.3],
            [side * 2.8, 3.5, 0.4],
          ],
          0.5
        );
        tube(
          head,
          mats.bone,
          [
            [side * 1.1, -1.1, 1.9],
            [side * 1.6, -0.5, 2.2],
            [side * 1.7, 0.3, 2],
          ],
          0.25
        );
        ellipsoid(head, mats.shade, [side * 1.5, -0.2, 0.9], [0.8, 1, 1]);
        for (let i = 0; i < 5; i++)
          ellipsoid(
            head,
            mats.shade,
            [side * (0.3 + i * 0.28), 1.2 + Math.sin(i) * 0.1, 0.9],
            [0.28, 0.6, 0.5]
          );
      }
      for (let i = 0; i < 7; i++)
        ellipsoid(body, mats.shade, [0, 4.5 + i * 0.65, -2.1], [1.5, 0.55, 0.7]);
    }
    for (let i = 0; i < 12; i++)
      spike(
        body,
        mats.bone,
        [Math.sin(i * 1.9) * 2.2, 5.5 + i * 0.36, -1.7],
        [0.25, gorog ? 0.7 : 0.5, 0.25],
        [-0.7, 0, 0]
      );
    if (wampa) {
      for (let i = 0; i < 160; i++) {
        const a = i * 2.39996,
          y = 3.5 + ((i % 30) / 30) * 6;
        spike(
          body,
          i % 3 ? mats.skin : mats.light,
          [Math.cos(a) * 2.8, y, Math.sin(a) * 2],
          [0.22, 0.8, 0.28],
          [0.4, a, 2.8]
        );
      }
    } else {
      // Irregular plates, sagging folds and old scars break up the huge torso surface.
      for (let i = 0; i < 48; i++) {
        const a = i * 2.39996,
          y = 4.1 + (i % 15) * 0.37;
        ellipsoid(
          body,
          i % 3 ? mats.skin : mats.shade,
          [Math.cos(a) * 2.85, y, Math.sin(a) * 1.9],
          [0.34, 0.22, 0.28]
        );
      }
      for (let i = 0; i < 5; i++)
        segment(body, mats.flesh, [-1.4 + i * 0.28, 7.6, 2.1], [-0.9 + i * 0.28, 6.3, 2.25], 0.045);
    }
  } else if (beast.id === 'acklay') {
    ellipsoid(body, mats.skin, [0, 5, 0], [2.4, 2.3, 4]);
    ellipsoid(body, mats.shade, [0, 5.9, -0.7], [2.7, 2, 3.4]);
    for (let i = 0; i < 5; i++) ellipsoid(body, mats.light, [0, 6.8, 1.5 - i], [2.1, 0.35, 0.48]);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const l = joint(body, [side * 1.8, 5, (i - 1) * 2.5]);
        legs.push(l);
        const a = [side * (4 + (i % 2)), 3, (i - 1) * 3];
        segment(l, mats.skin, [0, 0, 0], a, 0.65, 0.4);
        const knee = joint(l, a);
        ellipsoid(knee, mats.light, [0, 0, 0], [0.8, 0.8, 0.8]);
        segment(knee, mats.skin, [0, 0, 0], [side * 1.3, -7.8, 1], 0.5, 0.08);
        const tip = joint(knee, [side * 1.3, -8, 1]);
        spike(tip, mats.bone, [0, 0, 0], [0.25, 1.6, 0.25], [Math.PI, 0, 0]);
        registerArm(l, knee, tip);
      }
    head = joint(body, [0, 6.6, 3.3]);
    heads.push(head);
    ellipsoid(head, mats.skin, [0, 0, 0], [1.9, 2.2, 1.4]);
    for (const side of [-1, 1])
      spike(head, mats.skin, [side * 1.5, 1.5, -0.4], [0.6, 2.8, 0.6], [0, 0, -side * 0.45]);
    jaw = mouth(head, mats, [0, -0.8, 1], 1.1, 0.7);
    eyes(head, mats, 0.3, 1.2, 1.1, 0.22);
  } else if (beast.id === 'zillo') {
    ellipsoid(body, mats.skin, [0, 10, -0.5], [3.1, 7, 2.5]);
    footLeg(-1, 5.5, 5.4, 2, 0, 1.35);
    footLeg(1, 5.5, 5.4, 2, 0, 1.35);
    for (const side of [-1, 1]) longArm(side, 13, 10.2, 0.85, 2.7);
    const third = longArm(0.35, 15.2, 11, 0.8, 0);
    third.shoulder.position.z = 2;
    segment(body, mats.skin, [0, 15, 0], [0, 22, 2], 1.8, 1.2);
    head = joint(body, [0, 23.4, 2]);
    heads.push(head);
    ellipsoid(head, mats.skin, [0, 0, 0], [2.2, 2.6, 1.8]);
    jaw = mouth(head, mats, [0, -0.5, 1.5], 1.4, 1.1, 16);
    eyes(head, mats, 0.8, 1.6, 1.15, 0.22);
    for (let i = 0; i < 9; i++) {
      const y = 4 + i * 2.1;
      ellipsoid(
        body,
        mats.shade,
        [0, y, -2.1 + Math.max(0, y - 15) * 0.25],
        [3 - Math.max(0, y - 12) * 0.14, 1.3, 0.65]
      );
      spike(body, mats.bone, [0, y + 0.5, -2.7], [0.4, 1.4, 0.4], [-0.8, 0, 0]);
    }
    tail(
      [
        [0, 4, -2],
        [2, 2, -8],
        [8, 1, -14],
        [14, 0.5, -13],
      ],
      1.25
    );
    for (let i = 0; i < 7; i++)
      spike(
        head,
        mats.bone,
        [(i - 3) * 0.55, 2.2 - Math.abs(i - 3) * 0.2, -0.4],
        [0.22, 1.8, 0.3],
        [-0.5, 0, 0]
      );
  } else if (['krayt', 'reek', 'nexu'].includes(beast.id)) {
    const krayt = beast.id === 'krayt',
      nexu = beast.id === 'nexu';
    const length = krayt ? 11 : nexu ? 5 : 6;
    ellipsoid(body, mats.skin, [0, 4.1, -1], [krayt ? 3.8 : 3, nexu ? 2 : 2.8, length]);
    ellipsoid(body, mats.light, [0, 2.6, 0], [2.5, 1.1, length * 0.75]);
    for (const side of [-1, 1])
      for (let i = 0; i < (krayt ? 5 : 2); i++)
        footLeg(side, 3.5, 3.2, krayt ? 3 : 2.3, krayt ? -8 + i * 4 : -3 + i * 5, nexu ? 0.7 : 1.1);
    head = joint(body, [0, 4.8, length * 0.8]);
    heads.push(head);
    ellipsoid(head, mats.skin, [0, 0, 0], [krayt ? 2.5 : 2.4, 2.2, krayt ? 3.6 : 2.3]);
    jaw = mouth(
      head,
      mats,
      [0, -0.75, krayt ? 3 : 2],
      nexu ? 2.2 : 1.7,
      nexu ? 1.2 : 0.9,
      nexu ? 20 : 14
    );
    eyes(head, mats, 0.6, krayt ? 2.7 : 1.9, nexu ? 0.7 : 1.55, 0.25, nexu);
    if (beast.id === 'reek') {
      for (const side of [-1, 1]) {
        const horn = joint(head, [0, 0, 0]);
        horns.push(horn);
        tube(
          horn,
          mats.bone,
          [
            [side * 1.9, 0.5, 0],
            [side * 3.1, 1.2, 1],
            [side * 3.3, 2.5, 2.1],
          ],
          0.5
        );
      }
      spike(head, mats.bone, [0, 0.4, 2.9], [0.55, 2.9, 0.55], [Math.PI / 2 - 0.5, 0, 0]);
      for (let i = 0; i < 3; i++) {
        const beltGroup = joint(body, [0, 0, 0]);
        harness.push(beltGroup);
        const belt = mesh(
          new THREE.TorusGeometry(2.7, 0.22, 8, 20),
          mats.metal,
          beltGroup,
          0,
          4,
          -3 + i * 3
        );
        belt.scale.x = 1.12;
      }
    } else {
      for (let i = 0; i < 22; i++)
        spike(
          body,
          i % 2 ? mats.shade : mats.bone,
          [Math.sin(i * 2.4) * 2, 6 + Math.sin(i) * 0.5, -length + (i * length * 2) / 22],
          [0.3, nexu ? 1.7 : 1, 0.4],
          [-0.5, 0, 0]
        );
      for (const side of [-1, 1])
        spike(head, mats.skin, [side * 1.9, 2, -0.8], [0.8, 1.7, 0.65], [-0.4, 0, -side * 0.25]);
    }
    const t = tail(
      [
        [0, 4, -length],
        [3, 3, -length - 5],
        [5, 2.4, -length - 10],
        [1, 2, -length - 14],
      ],
      krayt ? 1.25 : 0.45
    );
    if (nexu)
      for (const side of [-1, 1])
        tube(
          t,
          mats.skin,
          [
            [1, -2, -14],
            [1 + side * 2, -1.5, -16],
            [side * 3, -1, -17],
          ],
          0.22
        );
  } else if (beast.id === 'sarlacc') {
    const rim = mesh(new THREE.TorusGeometry(8.2, 1.8, 12, 48), mats.skin, body, 0, -0.5, 0);
    rim.rotation.x = Math.PI / 2;
    const cavity = mesh(
      new THREE.CylinderGeometry(7.8, 2, 5, 48, 1, true),
      mats.flesh,
      body,
      0,
      -1.5,
      0
    );
    cavity.material.side = THREE.DoubleSide;
    ellipsoid(body, mats.dark, [0, -1.8, 0], [7.5, 0.4, 7.5]);
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2,
          r = 7.2 - ring * 1.2;
        const tooth = spike(
          body,
          mats.bone,
          [Math.sin(a) * r, -0.1 - ring * 0.6, Math.cos(a) * r],
          [0.2, 1.8, 0.25]
        );
        tooth.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(-Math.sin(a), -0.7, -Math.cos(a)).normalize()
        );
      }
    head = joint(body, [0, 2, 0]);
    heads.push(head);
    for (const side of [-1, 1]) {
      const beak = ellipsoid(head, mats.bone, [side * 1.1, 0, 0], [1.1, 3.2, 1.8]);
      beak.rotation.z = -side * 0.3;
      segment(head, mats.flesh, [side * 0.4, 2, 0.7], [side * 0.6, -1.4, 0.7], 0.2);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const t = joint(body, [Math.sin(a) * 6, 0, Math.cos(a) * 6]);
      tails.push(t);
      tube(
        t,
        mats.skin,
        [
          [0, 0, 0],
          [Math.sin(a) * 4, 3, Math.cos(a) * 4],
          [Math.sin(a) * 7, 7 + (i % 3), Math.cos(a) * 7],
          [Math.sin(a) * 5, 9 + (i % 3), Math.cos(a) * 5],
        ],
        0.45
      );
      for (let j = 0; j < 4; j++)
        ellipsoid(
          t,
          mats.flesh,
          [Math.sin(a) * (2 + j), 2 + j, Math.cos(a) * (2 + j)],
          [0.3, 0.4, 0.3]
        );
    }
  } else if (beast.id === 'exogorth') {
    for (let i = 0; i < 12; i++) {
      ellipsoid(
        body,
        i % 2 ? mats.skin : mats.shade,
        [0, -2 + i * 1.7, -8 + i * 0.4],
        [10 - i * 0.14, 2.6, 8 - i * 0.1]
      );
    }
    head = joint(body, [0, 17, -3]);
    heads.push(head);
    ellipsoid(head, mats.skin, [0, 0, 0], [9, 7.5, 7]);
    jaw = mouth(head, mats, [0, -0.8, 5.8], 7.6, 4.2, 22);
    for (const side of [-1, 1]) {
      const eyeStalk = joint(head, [side * 6, 5, 0]);
      arms.push(eyeStalk);
      segment(eyeStalk, mats.skin, [0, 0, 0], [side * 2, 3, 1], 0.8, 0.5);
      ellipsoid(eyeStalk, mats.eye, [side * 2, 3.2, 1.5], [0.8, 0.9, 0.6]);
    }
    for (let i = 0; i < 38; i++)
      ellipsoid(
        body,
        mats.shade,
        [Math.sin(i * 2.4) * 8, 2 + (i % 10) * 1.5, -7 + Math.cos(i * 2.4) * 5],
        [0.8, 0.6, 0.5]
      );
  }
  // Batch rigid detail inside each animated joint; silhouettes retain articulated limbs.
  finishActorRig(root);
  return {
    root,
    body,
    arms,
    legs,
    tails,
    heads,
    jaw,
    beast,
    restraints,
    horns,
    harness,
    surfaces: mats,
    restScale: body.scale.clone(),
    feet: createKaijuFeet(legs, root),
  };
}
export function animateKaiju(rig, state, dt) {
  clearKaijuGrounding(rig);
  clearKaijuReactionOffsets(rig);
  resetAttackJoints(rig);
  rig.body.rotation.y = 0;
  rig.body.scale.copy(rig.restScale);
  const weight = sampleKaijuWeight(rig, state, dt);
  rig.defeatTime = state.status === 'won' ? (rig.defeatTime || 0) + dt : 0;
  const t = state.time,
    a = state.attack,
    recovery = state.recovery > 0,
    moving =
      a && ['charge', 'shield-ram', 'swoop', 'burrow', 'leap', 'pounce', 'decoys'].includes(a.name);
  rig.restraints.forEach(
    (cuff, i) =>
      (cuff.visible = state.phase === 0 || (state.phase === 1 && !state.targets[i]?.done))
  );
  rig.horns.forEach((horn, i) => (horn.visible = state.phase < 2 || !state.targets[i]?.done));
  rig.harness.forEach((belt, i) => (belt.visible = state.phase === 0 && !state.targets[i]?.done));
  if (rig.beast.id === 'exogorth' && state.phase === 2) {
    const frost = state.completed / state.beast.phases[2].count;
    rig.surfaces.skin.color.set(rig.beast.color).lerp(new THREE.Color('#b2d7e4'), frost * 0.8);
    rig.surfaces.skin.roughness = 0.9 - frost * 0.5;
  }
  rig.root.position.set(state.boss.x, 0, state.boss.z);
  // Stationary pits face the entrance; mobile creatures turn deliberately, without root roll.
  const target = rig.beast.stationary ? 0 : state.bossYaw;
  const delta = Math.atan2(
    Math.sin(target - rig.root.rotation.y),
    Math.cos(target - rig.root.rotation.y)
  );
  rig.root.rotation.y += delta * (1 - Math.exp(-dt * (rig.beast.height > 20 ? 2.8 : 4)));
  rig.body.position.y =
    Math.sin(t * 1.1) * 0.12 +
    (moving && ['leap', 'pounce', 'decoys', 'swoop'].includes(a.name)
      ? Math.sin(Math.min(1, a.age / a.duration) * Math.PI) * 6
      : 0);
  if (a?.name === 'burrow')
    rig.body.position.y -=
      Math.sin(Math.min(1, a.age / a.duration) * Math.PI) * rig.beast.height * 0.8;
  rig.recoveryBlend = THREE.MathUtils.damp(rig.recoveryBlend || 0, recovery ? 1 : 0, 10, dt);
  rig.body.rotation.x = rig.recoveryBlend * 0.12;
  rig.body.rotation.z = Math.sin(t * 0.7) * 0.015;
  if (rig.beast.id === 'gorog' && state.phase === 1) {
    rig.body.position.y -= 1.2;
    rig.body.rotation.x += 0.06;
  }
  if (state.status === 'won') {
    const fall = Math.min(1, rig.defeatTime / 3),
      ease = fall * fall * (3 - 2 * fall);
    if (['sarlacc', 'krayt', 'exogorth'].includes(rig.beast.id)) {
      rig.body.position.y -= ease * (rig.beast.id === 'exogorth' ? 7 : 9);
      rig.body.rotation.x = rig.beast.id === 'exogorth' ? ease * 0.24 : 0;
    } else if (rig.beast.id === 'gorog') {
      rig.body.rotation.x = -ease * 0.65;
      rig.body.position.z = -ease * 9;
    } else if (rig.beast.id === 'acklay') {
      rig.body.position.y -= ease * 3.2;
      rig.legs.forEach((leg, i) => (leg.rotation.z = (i < 3 ? 1 : -1) * ease * 0.7));
    } else if (rig.beast.id === 'zillo') {
      rig.body.position.y -= ease * 3;
      rig.body.rotation.x = ease * 0.4;
    } else {
      rig.body.rotation.z = ease * 1.05;
      rig.body.position.y -= ease * 1.2;
    }
  }
  rig.arms.forEach((arm, i) => {
    const slam = a && ['fist', 'double-fist', 'triple-claw', 'claw', 'leg-stab'].includes(a.name);
    const delay = a?.name === 'double-fist' ? i * 0.55 : a?.name === 'triple-claw' ? i * 0.35 : 0;
    const swingTime = a ? Math.max(0, a.age / state.difficulty.tempo - delay) : 0;
    const raised = Math.min(1, swingTime / 1.1);
    const descent = Math.max(0, Math.min(1, (swingTime - 1.1) / 0.45));
    const committed = a?.name !== 'fist' || i === state.attackIndex % Math.max(1, rig.arms.length);
    arm.rotation.x =
      slam && committed
        ? -raised * 1.4 + descent * 1.55
        : recovery
          ? 0.2
          : Math.sin(t * 1.5 + i * 2) * 0.09;
    arm.rotation.z = a?.name === 'sweep' ? Math.sin(a.age * 3) * 0.7 : Math.sin(t + i) * 0.035;
  });
  rig.legs.forEach((leg, i) => {
    leg.rotation.y = 0;
    leg.rotation.x =
      moving && weight.speed > 0.15
        ? Math.sin(weight.phase + i * 2) * 0.5
        : Math.sin(t * 1.4 + i) * 0.025;
    if (state.status !== 'won')
      leg.rotation.z = a?.name === 'leg-stab' ? Math.sin(a.age * 5 + i) * 0.18 : 0;
  });
  if (rig.beast.id === 'acklay' && state.status !== 'won') {
    [0, 4, 2].forEach((legIndex, counter) => {
      if (state.phase > 0 || state.targets[counter]?.done)
        rig.legs[legIndex].rotation.z += legIndex < 3 ? 0.35 : -0.35;
    });
    rig.body.position.y -= state.phase * 0.6;
  }
  rig.tails.forEach((tail, i) => {
    tail.rotation.y =
      Math.sin(t * 1.5 + i * 1.5) * (a?.name === 'tail' || a?.name === 'tentacle' ? 0.7 : 0.12);
    tail.rotation.z = Math.sin(t * 1.2 + i) * 0.08;
  });
  rig.heads.forEach((head) => {
    head.rotation.x = recovery
      ? 0.3
      : a?.name === 'bite' || a?.name === 'pull'
        ? -0.15
        : Math.sin(t * 0.8) * 0.035;
  });
  animateExpandedCreature(rig, state, dt);
  animateFrontierCreature(rig, state);
  animateWildsCreature(rig, state);
  if (rig.jaw?.lowerJaw) {
    rig.jaw.scale.y = 1;
    rig.jaw.lowerJaw.rotation.x =
      recovery || a?.name === 'pull' ? 0.35 : 0.05 + Math.sin(t * 2) * 0.025;
  }
  animateQueen(rig, state);
  applyKaijuWeight(rig, state);
  animateAttack(rig, state);
  animateWalker(rig, state);
  applyKaijuGrounding(rig, state);
  applyKaijuReactions(rig, state, dt);
}
