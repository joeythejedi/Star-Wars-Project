import { THREE, box, material, mesh } from '../../world/geometry/frontlines-primitives.js';

export function props(scene) {
  const pad = new THREE.Group();
  scene.add(pad);
  box(pad, material('#293240'), [0.22, 0.29, 0.035], [0, 0, 0]);
  box(pad, material('#78cdf7', { emissive: '#158ace' }), [0.18, 0.23, 0.008], [0, 0, 0.02]);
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
        return table.position.clone().add(new THREE.Vector3(0, 0.92, 0));
      }
      const person = people[names.indexOf(name)];
      if (!person) return;
      return person.hand.localToWorld(new THREE.Vector3(0, -0.34, 0));
    }
    const end = anchor(stage.holder),
      start = anchor(stage.from) || end;
    if (!end) return;
    const pass = THREE.MathUtils.smoothstep(t, 0.25, 0.76);
    object.visible = true;
    object.position.copy(start).lerp(end, pass);
    if (stage.from !== stage.holder) object.position.y += Math.sin(pass * Math.PI) * 0.18;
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
      !['Shoulder', 'Close-up', 'Tracking', 'Two shot', 'Low angle'].includes(shot.camera)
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
