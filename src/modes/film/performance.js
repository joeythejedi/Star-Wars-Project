import { THREE, box, material, mesh } from '../../world/geometry/frontlines-primitives.js';

// Two-link reach in shoulder space. Both hands aim at opposite edges of
// the same prop. Clamp the distance for performers with shorter arms.
function reach(person, target, weight, limb = person.limbs[0]) {
  const { arm, elbow } = limb;
  const down = new THREE.Vector3(0, -1, 0);
  const direction = arm.parent.worldToLocal(target.clone()).sub(arm.position);
  const a = elbow.position.length(),
    b = 0.34;
  const distance = THREE.MathUtils.clamp(
    direction.length(),
    Math.abs(a - b) + 0.001,
    a + b - 0.001
  );
  direction.normalize();
  const bend = down.clone().addScaledVector(direction, -down.dot(direction)).normalize();
  const along = (distance * distance + a * a - b * b) / (2 * distance);
  const joint = direction
    .clone()
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
  const upper = new THREE.Quaternion().setFromUnitVectors(
    elbow.position.clone().normalize(),
    joint.clone().normalize()
  );
  const forearm = direction
    .multiplyScalar(distance)
    .sub(joint)
    .normalize()
    .applyQuaternion(upper.clone().invert());
  arm.quaternion.slerp(upper, weight);
  elbow.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(down, forearm), weight);
}
// Choose the nearer shoulder on each rig. Both performers use the same
// world-space point, so the contact survives changes of stature and camera.
export function attend(helper, other, action, t, settling) {
  if (!helper || !other || helper === other || helper.down > 0.5) return;
  const weight =
    THREE.MathUtils.smoothstep(t, settling ? 0.57 : 0.08, settling ? 0.78 : 0.39) *
    (1 - THREE.MathUtils.smoothstep(t, 0.83, 1));
  if (!weight) return;
  function shoulders(person) {
    return person.limbs.map((limb) => ({
      limb,
      point: limb.arm.getWorldPosition(new THREE.Vector3()),
    }));
  }
  let nearest;
  for (const a of shoulders(helper))
    for (const b of shoulders(other)) {
      const distance = a.point.distanceTo(b.point);
      if (!nearest || distance < nearest.distance) nearest = { a, b, distance };
    }
  if (!nearest || nearest.distance > 1.62) return;
  const { a, b } = nearest;
  if (action === 'Take hand') {
    const middle = a.point.clone().lerp(b.point, 0.5);
    middle.y -= other.down > 0.5 ? 0.03 : 0.32;
    middle.z += 0.16;
    reach(other, middle, weight, b.limb);
    reach(helper, middle, weight, a.limb);
  } else {
    const collar = b.point.clone().lerp(other.eye, 0.29);
    collar.y += 0.055;
    reach(helper, collar, weight, a.limb);
  }
}
function meetHands(people, names, stage, t) {
  const left = people[names.indexOf(stage.from)],
    right = people[names.indexOf(stage.holder)];
  if (!left || !right || left === right || left.down || right.down) return;
  const getShoulder = (p) => p.limbs[0].arm.getWorldPosition(new THREE.Vector3());
  const a = getShoulder(left),
    b = getShoulder(right);
  const middle = a.clone().lerp(b, 0.5);
  middle.y -= 0.13;
  middle.z += 0.055;
  const blend =
    THREE.MathUtils.smoothstep(t, 0.15, 0.465) * (1 - THREE.MathUtils.smoothstep(t, 0.59, 0.85));
  for (const [person, origin] of [
    [left, a],
    [right, b],
  ]) {
    const edge = origin.clone().sub(middle).normalize().multiplyScalar(0.104);
    reach(person, middle.clone().add(edge), blend);
  }
}
export function props(scene) {
  const pad = new THREE.Group();
  scene.add(pad);
  box(pad, material('#293240'), [0.22, 0.29, 0.035], [0, 0, 0]);
  box(pad, material('#78cdf7', { emissive: '#158ace' }), [0.18, 0.23, 0.008], [0, 0, 0.02]);
  const ink = new THREE.MeshBasicMaterial({ color: '#b1faff' });
  for (let i = 0; i < 6; i++)
    box(pad, ink, [0.1 + (i % 3) * 0.025, 0.006, 0.003], [-0.015, 0.083 - i * 0.028, 0.026]);
  box(pad, ink, [0.035, 0.01, 0.003], [0.05, -0.087, 0.026]);
  const crystal = mesh(
    new THREE.OctahedronGeometry(0.09),
    material('#8edbfe', { emissive: '#246dcd' }),
    scene,
    0,
    0,
    0
  );
  crystal.scale.y = 1.65;
  const canister = mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.24, 16),
    material('#db864b', { metalness: 0.4 }),
    scene,
    0,
    0,
    0
  );
  const table = new THREE.Group();
  scene.add(table);
  box(table, material('#4b5262'), [0.85, 0.09, 0.64], [0, 0.73, 0]);
  box(table, material('#393e48'), [0.24, 0.7, 0.26], [0, 0.36, 0]);
  const objects = { Datapad: pad, Crystal: crystal, Canister: canister };
  return (stage, people, names, t, room) => {
    for (const prop of [pad, crystal, canister, table]) prop.visible = false;
    if (!stage || !Object.hasOwn(objects, stage.kind)) return;
    const object = objects[stage.kind];
    function anchor(name) {
      if (name === '@table') {
        table.visible = !room?.table || room.table === 'None';
        table.position.set({ Left: -1.6, Right: 1.6 }[room?.table] || 0, 0, 0.6);
        return table.position
          .clone()
          .add(
            new THREE.Vector3(0, object === pad ? 0.805 : object === crystal ? 0.925 : 0.895, 0)
          );
      }
      const person = people[names.indexOf(name)];
      if (!person) return;
      return person.hand.localToWorld(new THREE.Vector3(0, -0.34, 0));
    }
    meetHands(people, names, stage, t);
    const end = anchor(stage.holder),
      start = anchor(stage.from) || end;
    if (!end) return;
    const tableMove = stage.holder === '@table' || stage.from === '@table';
    const pass = tableMove
      ? THREE.MathUtils.smoothstep(t, 0.25, 0.76)
      : THREE.MathUtils.smoothstep(t, 0.46, 0.59);
    object.visible = true;
    object.position.copy(start).lerp(end, pass);
    if (tableMove && stage.from !== stage.holder)
      object.position.y += Math.sin(pass * Math.PI) * 0.1;
    const inHand =
      (stage.from === '@table' ? 0 : 1) * (1 - pass) + (stage.holder === '@table' ? 0 : 1) * pass;
    object.position.y += 0.081 * inHand;
    object.position.z += 0.097 * inHand;
    object.rotation.set(
      object === pad ? -1.52 + 1.31 * inHand : -0.12,
      0.28 * Math.sin(t * Math.PI),
      0
    );
    return object.position;
  };
}

export function facePartner(person, target) {
  if (!target || !person.gaze) return;
  const delta = target.root.position.clone().sub(person.root.position);
  const angle = Math.atan2(delta.x, delta.z) - person.root.rotation.y;
  person.head.rotation.y +=
    person.gaze * THREE.MathUtils.clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -0.43, 0.43);
  person.head.rotation.x +=
    person.pitchSign *
    person.gaze *
    THREE.MathUtils.clamp(Math.atan2(person.eye.y - target.eye.y, delta.length()), -0.48, 0.48);
}
// Try nearby angles if the line between the lens and the face hits a set piece
// or a supporting performer. Keep the chosen side for the remainder of the shot.
export function clearView() {
  const ray = new THREE.Raycaster();
  let previous, shift;
  return (shot, camera, scene, lead, people) => {
    if (
      !lead ||
      ![
        'Shoulder',
        'Close-up',
        'Tracking',
        'Handheld',
        'Push in',
        'Two shot',
        'Low angle',
      ].includes(shot.camera)
    )
      return;
    if (previous !== shot) {
      previous = shot;
      shift = null;
      scene.updateMatrixWorld(true);
      const target = lead.head.getWorldPosition(new THREE.Vector3());
      const obstacles = scene.children.filter(
        (c) =>
          c !== lead.root && c.visible && (c.isGroup || c.isMesh) && !c.material?.isShaderMaterial
      );
      const origin = camera.position.clone();
      for (const [x, y] of [
        [0, 0],
        [0.58, 0.22],
        [-0.58, 0.22],
        [0, 0.67],
        [1, 0.46],
        [-1, 0.46],
      ]) {
        const from = origin.clone().add(new THREE.Vector3(x, y, 0));
        ray.set(from, target.clone().sub(from).normalize());
        ray.far = from.distanceTo(target) - 0.14;
        if (
          !ray
            .intersectObjects(obstacles, true)
            .some((hit) => hit.object.visible && hit.object.material?.opacity > 0.4)
        ) {
          shift = { x, y };
          break;
        }
      }
    }
    if (shift && (shift.x || shift.y)) {
      camera.position.x += shift.x;
      camera.position.y += shift.y;
      camera.lookAt(lead.head.getWorldPosition(new THREE.Vector3()));
    }
  };
}
