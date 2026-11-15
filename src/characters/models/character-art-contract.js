import { THREE } from '../../world/geometry/frontlines-primitives.js';

export const characterJoints = [
  'Root',
  'Hips',
  'Spine',
  'Head',
  ...['L', 'R'].flatMap((s) =>
    ['Shoulder', 'Forearm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].map((n) => `${n}_${s}`)
  ),
];
export const characterClips = [
  'Idle',
  'Walk',
  'Run',
  'Guard',
  'Hit',
  'Reload',
  'Light1',
  'Light2',
  'Light3',
  'Heavy',
  'Jump',
  'Fire',
];
export function inspectCharacterArt(gltf) {
  let triangles = 0,
    skinned = 0;
  const bones = new Set(),
    materials = new Set(),
    duplicateJoints = new Set();
  let finite = true,
    validSkin = true;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (
      ![...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(
        Number.isFinite
      )
    )
      finite = false;
    if (o.isBone) {
      if (bones.has(o.name)) duplicateJoints.add(o.name);
      bones.add(o.name);
    }
    if (o.isSkinnedMesh) skinned++;
    if (!o.isMesh) return;
    for (let parent = o; parent; parent = parent.parent) if (!parent.visible) return;
    for (const key of ['position', 'normal']) {
      const attribute = o.geometry.attributes[key];
      if (attribute && !attribute.array.every(Number.isFinite)) finite = false;
    }
    if (o.isSkinnedMesh) {
      const weights = o.geometry.attributes.skinWeight,
        indices = o.geometry.attributes.skinIndex;
      if (!weights || !indices) validSkin = false;
      else
        for (let i = 0; i < weights.count; i++) {
          const values = [weights.getX(i), weights.getY(i), weights.getZ(i), weights.getW(i)];
          if (
            values.some((v) => !Number.isFinite(v) || v < 0) ||
            Math.abs(values.reduce((a, b) => a + b, 0) - 1) > 0.02 ||
            [indices.getX(i), indices.getY(i), indices.getZ(i), indices.getW(i)].some(
              (v) => v >= o.skeleton.bones.length
            )
          )
            validSkin = false;
        }
    }
    triangles += (o.geometry.index?.count || o.geometry.attributes.position?.count || 0) / 3;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
  });
  const bounds = new THREE.Box3().setFromObject(gltf.scene, true),
    size = bounds.getSize(new THREE.Vector3());
  const clips = gltf.animations.map((c) => c.name),
    errors = [];
  if (!finite) errors.push('The model contains non-finite transforms or geometry.');
  if (!validSkin) errors.push('Repair skin weights and joint indices before importing.');
  if (duplicateJoints.size)
    errors.push(`Joint names must be unique: ${[...duplicateJoints].join(', ')}`);
  if (bones.size > 128) errors.push('Use at most 128 joints.');
  if (
    gltf.animations.some(
      (c) =>
        !Number.isFinite(c.duration) ||
        c.duration <= 0 ||
        c.tracks.some((t) => !t.values.every(Number.isFinite) || !t.times.every(Number.isFinite))
    )
  )
    errors.push('Repair invalid animation keyframes.');
  if (!Number.isFinite(size.y) || !Number.isFinite(bounds.min.y))
    errors.push('Invalid model bounds.');
  if (!skinned) errors.push('A skinned character mesh is required.');
  const missingJoints = characterJoints.filter((n) => !bones.has(n));
  const missingClips = characterClips.filter((n) => !clips.includes(n));
  if (missingJoints.length) errors.push(`Missing joints: ${missingJoints.join(', ')}`);
  if (missingClips.length) errors.push(`Missing clips: ${missingClips.join(', ')}`);
  if (size.y < 1.6 || size.y > 3.4) errors.push('Use metres; standing height must be 1.6–3.4 m.');
  if (Math.abs(bounds.min.y) > 0.25) errors.push('Place the feet at ground level (Y = 0).');
  if (triangles > 80000) errors.push('Reduce the model below 80,000 triangles.');
  if (materials.size > 32) errors.push('Use at most 32 materials.');
  return {
    valid: !errors.length,
    errors,
    triangles: Math.round(triangles),
    materials: materials.size,
    joints: bones.size,
    clips,
    height: Number(size.y.toFixed(2)),
  };
}
export function inspectGLBContainer(buffer) {
  if (buffer.byteLength > 12 * 1024 * 1024) throw new Error('Keep character GLBs below 12 MB.');
  const view = new DataView(buffer);
  if (
    buffer.byteLength < 20 ||
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== buffer.byteLength ||
    view.getUint32(16, true) !== 0x4e4f534a
  )
    throw new Error('Use a complete glTF 2.0 binary (.glb) file.');
  const length = view.getUint32(12, true);
  if (length > buffer.byteLength - 20) throw new Error('Invalid GLB JSON length.');
  const document = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
  for (const item of [...(document.buffers || []), ...(document.images || [])])
    if (item.uri && !item.uri.startsWith('data:'))
      throw new Error(
        'Embed textures and buffers in the GLB; external resource URLs are unsupported.'
      );
  return document;
}
