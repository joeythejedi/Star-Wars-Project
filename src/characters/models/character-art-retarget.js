import { THREE } from '../../world/geometry/frontlines-primitives.js';
const identity = new THREE.Quaternion();
const jawAxis = new THREE.Vector3(1, 0, 0);
// Rest frames let imported bone axes differ from the procedural gameplay rig.
export function bindArtPresentation(actor, root, joints) {
  actor.root.updateMatrixWorld(true);
  root.updateWorldMatrix(true, true);
  const inverseArt = root.getWorldQuaternion(new THREE.Quaternion()).invert();
  const inverseLegacyBind = (actor.skin.bindParentQuaternion || identity).clone().invert();
  const legacy = new Map(actor.skin.skeleton.bones.map((b, i) => [b.name, { bone: b, index: i }]));
  const links = [];
  for (const [name, target] of joints) {
    const source = legacy.get(name);
    if (!source) continue;
    const restWorld = actor.skin.skeleton.boneInverses[source.index].clone().invert();
    const restQ = new THREE.Quaternion(),
      position = new THREE.Vector3(),
      scale = new THREE.Vector3();
    restWorld.decompose(position, restQ, scale);
    const restModelQ = inverseLegacyBind.clone().multiply(restQ);
    let parentRest;
    const parent = legacy.get(source.bone.parent?.name);
    if (parent) parentRest = actor.skin.skeleton.boneInverses[parent.index].clone().invert();
    else parentRest = actor.skin.bindParentMatrix?.clone() || new THREE.Matrix4();
    const localRest = parentRest.invert().multiply(restWorld),
      localPosition = new THREE.Vector3();
    localRest.decompose(localPosition, new THREE.Quaternion(), new THREE.Vector3());
    links.push({
      name,
      source: source.bone,
      target,
      sourceRestInverse: restModelQ.clone().invert(),
      sourceRestModel: restModelQ,
      targetRestModel: inverseArt
        .clone()
        .multiply(target.getWorldQuaternion(new THREE.Quaternion())),
      targetPosition: target.position.clone(),
      sourcePosition: localPosition,
      delta: new THREE.Quaternion(),
      parentQ: new THREE.Quaternion(),
      current: new THREE.Quaternion(),
      shift: new THREE.Vector3(),
    });
  }
  return {
    links,
    joints,
    root,
    inverseArt: new THREE.Quaternion(),
    inverseLegacy: new THREE.Quaternion(),
    scratch: new THREE.Quaternion(),
    sourceParent: new THREE.Quaternion(),
    targetParentInverse: new THREE.Quaternion(),
    jawBase: joints.get('Jaw')?.quaternion.clone(),
  };
}
export function artGripCorrection(presentation, side) {
  const link = presentation.links.find((l) => l.name === 'Hand_' + side);
  return link
    ? link.targetRestModel.clone().invert().multiply(link.sourceRestModel)
    : new THREE.Quaternion();
}
export function syncArtPresentation(actor) {
  const art = actor.authoredArt,
    p = art?.presentation;
  if (!p) return;
  const overlay =
    actor.performanceActive ||
    actor.presentationDefeat ||
    actor.dead ||
    actor.presentationAction ||
    actor.presentationControls?.working;
  if (overlay) {
    actor.flipPivot.updateWorldMatrix(true, true);
    p.inverseArt.copy(p.root.getWorldQuaternion(p.scratch)).invert();
    p.inverseLegacy.copy(actor.flipPivot.getWorldQuaternion(p.scratch)).invert();
    for (const link of p.links) {
      link.current.copy(p.inverseLegacy).multiply(link.source.getWorldQuaternion(p.scratch));
      link.delta.copy(link.current).multiply(link.sourceRestInverse).multiply(link.targetRestModel);
      link.parentQ.copy(p.inverseArt).multiply(link.target.parent.getWorldQuaternion(p.scratch));
      link.target.quaternion.copy(link.parentQ).invert().multiply(link.delta);
      if (link.name === 'Root' || link.name === 'Hips') {
        link.shift.copy(link.source.position).sub(link.sourcePosition);
        p.sourceParent
          .copy(p.inverseLegacy)
          .multiply(link.source.parent.getWorldQuaternion(p.scratch));
        p.targetParentInverse.copy(link.parentQ).invert();
        link.shift.applyQuaternion(p.sourceParent).applyQuaternion(p.targetParentInverse);
        link.target.position.copy(link.targetPosition).add(link.shift);
      }
      link.target.updateWorldMatrix(false, true);
    }
  }
  const jaw = p.joints.get('Jaw');
  if (jaw && p.jawBase)
    jaw.quaternion
      .copy(p.jawBase)
      .multiply(p.scratch.setFromAxisAngle(jawAxis, -(actor.face?.level || 0) * 0.24));
  for (const [i, side] of ['L', 'R'].entries()) {
    const lid = p.joints.get('Eyelid_' + side);
    if (lid) lid.scale.y = Math.max(0.001, actor.face?.lids[i]?.scale.y || 0.001);
  }
}
