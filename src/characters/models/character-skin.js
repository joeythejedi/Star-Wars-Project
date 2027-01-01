import { syncArtPresentation } from './character-art-retarget.js';
import { finishCharacterPresentation } from '../animation/character-presentation.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';

// Bake the authored joint geometry into material-batched, bone-weighted meshes.
// Existing action poses drive these bones; weapons stay attached to the hand joints.
export function installCharacterSkin(actor) {
  if (!actor.flipPivot || !actor.elbows?.length || actor.skin) return;
  actor.spine = new THREE.Group();
  actor.spine.position.y = 1.25;
  actor.body.add(actor.spine);
  actor.pelvis = new THREE.Group();
  actor.pelvis.position.y = 1.02;
  actor.body.add(actor.pelvis);
  actor.root.updateMatrixWorld(true);
  for (const arm of actor.arms) actor.spine.attach(arm);
  if (actor.head) actor.spine.attach(actor.head);
  for (const leg of actor.legs) actor.pelvis.attach(leg);
  actor.wrists = actor.elbows.map((elbow, i) => {
    const wrist = new THREE.Group();
    wrist.position.y = -0.35;
    elbow.add(wrist);
    actor.root.updateMatrixWorld(true);
    const weapon = i ? actor.weapon : actor.offhand;
    if (weapon) wrist.attach(weapon);
    return wrist;
  });
  actor.ankles = actor.knees.map((knee) => {
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.47, -0.09);
    knee.add(ankle);
    return ankle;
  });
  actor.weaponGripY = 0;
  const parent = actor.flipPivot,
    mapping = new Map(),
    bones = [],
    links = [],
    buckets = new Map();
  actor.root.updateMatrixWorld(true);
  const inverseRoot = parent.matrixWorld.clone().invert();
  const excluded = new Set([actor.weapon, actor.offhand].filter(Boolean));
  const jointNames = new Map([
    [actor.body, 'Root'],
    [actor.spine, 'Spine'],
    [actor.pelvis, 'Hips'],
    [actor.head, 'Head'],
  ]);
  for (const [i, side] of ['L', 'R'].entries()) {
    for (const [parts, name] of [
      [actor.arms, 'Shoulder'],
      [actor.elbows, 'Forearm'],
      [actor.wrists, 'Hand'],
      [actor.legs, 'UpperLeg'],
      [actor.knees, 'LowerLeg'],
      [actor.ankles, 'Foot'],
    ])
      if (parts?.[i]) jointNames.set(parts[i], `${name}_${side}`);
  }
  function build(node, parentBone = null) {
    if (excluded.has(node)) return;
    const bone = new THREE.Bone();
    bone.name = jointNames.get(node) || `Aux_${bones.length}`;
    bone.position.copy(node.position);
    bone.quaternion.copy(node.quaternion);
    bone.scale.copy(node.scale);
    const basis = parentBone
      ? null
      : parent.matrixWorld.clone().invert().multiply(node.parent.matrixWorld);
    if (basis) {
      node.updateMatrix();
      bone.matrix
        .multiplyMatrices(basis, node.matrix)
        .decompose(bone.position, bone.quaternion, bone.scale);
    }
    if (parentBone) parentBone.add(bone);
    else parent.add(bone);
    const index = bones.length;
    bones.push(bone);
    mapping.set(node, index);
    links.push({ node, bone, basis });
    for (const child of node.children) if (child.isGroup) build(child, bone);
  }
  build(actor.body);
  function visit(node, joint = actor.body) {
    if (excluded.has(node)) return;
    if (mapping.has(node)) joint = node;
    if (
      node.isMesh &&
      !node.material.transparent &&
      !node.material.isShaderMaterial &&
      !node.userData.dynamic
    ) {
      const surface = node.material;
      if (Array.isArray(surface)) return;
      const geometry = node.geometry.clone();
      geometry.applyMatrix4(inverseRoot.clone().multiply(node.matrixWorld));
      const bucket = buckets.get(surface) || {
        position: [],
        faces: [],
        casts: false,
        normal: [],
        uv: [],
        color: [],
        indices: [],
        weights: [],
      };
      bucket.casts ||= node.castShadow;
      const base = bucket.position.length / 3;
      const count = geometry.index?.count ?? geometry.attributes.position.count;
      for (let i = 0; i < count; i++)
        bucket.faces.push(base + (geometry.index ? geometry.index.getX(i) : i));
      const local = joint.matrixWorld.clone().invert().multiply(parent.matrixWorld);
      const point = new THREE.Vector3();
      for (let i = 0; i < geometry.attributes.position.count; i++) {
        point.fromBufferAttribute(geometry.attributes.position, i).applyMatrix4(local);
        let first = mapping.get(joint),
          second = first,
          blend = 0;
        let side = actor.arms.indexOf(joint);
        if (side >= 0 && point.y < -0.27) {
          second = mapping.get(actor.elbows[side]) ?? first;
          blend = Math.min(0.35, (-point.y - 0.27) * 2.6);
        }
        side = actor.elbows.indexOf(joint);
        if (side >= 0 && point.y < -0.25) {
          second = mapping.get(actor.wrists[side]) ?? first;
          blend = Math.min(0.9, (-point.y - 0.25) * 8);
        }
        side = actor.knees.indexOf(joint);
        if (side >= 0 && point.y < -0.35) {
          second = mapping.get(actor.ankles[side]) ?? first;
          blend = Math.min(0.9, (-point.y - 0.35) * 6);
        }
        if (joint === actor.body && point.y > 1.18 && point.y < 2.05) {
          second = mapping.get(actor.spine) ?? first;
          blend = Math.min(1, (point.y - 1.18) * 3);
        }
        side = actor.legs.indexOf(joint);
        if (side >= 0 && point.y < -0.28) {
          second = mapping.get(actor.knees[side]) ?? first;
          blend = Math.min(0.35, (-point.y - 0.28) * 2.2);
        }
        if (
          joint === actor.body &&
          point.y < 1.02 &&
          point.y > 0.45 &&
          Math.abs(point.x) < 0.5 &&
          actor.kind !== 'rex'
        ) {
          second = mapping.get(actor.legs[point.x < 0 ? 0 : 1]) ?? first;
          blend = Math.min(0.2, (1.02 - point.y) * 0.4);
        }
        bucket.indices.push(first, second, 0, 0);
        bucket.weights.push(1 - blend, blend, 0, 0);
        const p = geometry.attributes.position,
          n = geometry.attributes.normal,
          uv = geometry.attributes.uv,
          c = geometry.attributes.color;
        bucket.position.push(p.getX(i), p.getY(i), p.getZ(i));
        bucket.normal.push(n.getX(i), n.getY(i), n.getZ(i));
        bucket.uv.push(uv?.getX(i) || 0, uv?.getY(i) || 0);
        bucket.color.push(c?.getX(i) ?? 1, c?.getY(i) ?? 1, c?.getZ(i) ?? 1);
      }
      buckets.set(surface, bucket);
      geometry.dispose();
      node.visible = false;
      node.userData.noCombatCollision = true;
    }
    for (const child of node.children) visit(child, joint);
  }
  visit(actor.body);
  actor.root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones),
    meshes = [];
  for (const [surface, data] of buckets) {
    const g = new THREE.BufferGeometry();
    for (const [key, values, size] of [
      ['position', data.position, 3],
      ['normal', data.normal, 3],
      ['uv', data.uv, 2],
      ['color', data.color, 3],
      ['skinWeight', data.weights, 4],
    ])
      g.setAttribute(key, new THREE.Float32BufferAttribute(values, size));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(data.indices, 4));
    g.setIndex(data.faces);
    const mesh = new THREE.SkinnedMesh(g, surface);
    mesh.castShadow = data.casts;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    parent.add(mesh);
    mesh.bind(skeleton);
    meshes.push(mesh);
  }
  actor.skin = {
    skeleton,
    meshes,
    links,
    bindParentQuaternion: parent.getWorldQuaternion(new THREE.Quaternion()),
    bindParentMatrix: parent.matrixWorld.clone(),
  };
}
export function updateCharacterSkin(actor) {
  finishCharacterPresentation(actor);
  if (!actor.skin) return;
  for (const { node, bone, basis } of actor.skin.links) {
    if (basis) {
      node.updateMatrix();
      bone.matrix
        .multiplyMatrices(basis, node.matrix)
        .decompose(bone.position, bone.quaternion, bone.scale);
    } else {
      bone.position.copy(node.position);
      bone.quaternion.copy(node.quaternion);
      bone.scale.copy(node.scale);
    }
    if (!node.visible) bone.scale.setScalar(0.0001);
  }
  syncArtPresentation(actor);
}
