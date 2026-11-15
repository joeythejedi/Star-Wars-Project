import { THREE, mesh } from '../../world/geometry/frontlines-primitives.js';
export function createAbilityShapes(parent) {
  const root = new THREE.Group();
  root.name = 'ability-families';
  parent.add(root);
  const surface = (color) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
  const energy = surface('#b1e8ff'),
    gold = surface('#ffd67b'),
    steel = surface('#62717c');
  const family = (name) => {
    const g = new THREE.Group();
    g.name = name;
    root.add(g);
    return g;
  };
  const blades = family('saber-ability-arcs'),
    beacon = family('deployed-field-emitter'),
    mark = family('tactical-target-brackets'),
    eye = family('premonition-eye'),
    force = family('force-pressure-ribbons');
  const arcs = Array.from({ length: 4 }, (_, i) => {
    const m = mesh(
      new THREE.TorusGeometry(1, 0.035, 6, 48, Math.PI * 1.15),
      surface(i % 2 ? '#75ffa2' : '#8bdaff'),
      blades
    );
    m.rotation.x = Math.PI / 2;
    return m;
  });
  mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.5, 8), steel, beacon, 0, 0.75, 0);
  mesh(new THREE.OctahedronGeometry(0.25), gold, beacon, 0, 1.7, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const leg = mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.9, 6),
      steel,
      beacon,
      Math.sin(a) * 0.3,
      0.35,
      Math.cos(a) * 0.3
    );
    leg.rotation.set(Math.cos(a) * 0.65, 0, -Math.sin(a) * 0.65);
  }
  const broadcast = [0.35, 0.65, 0.95].map((r) => {
    const m = mesh(new THREE.TorusGeometry(r, 0.025, 6, 32), gold, beacon, 0, 1.7, 0);
    m.rotation.x = Math.PI / 2;
    return m;
  });
  const field = mesh(new THREE.RingGeometry(0.97, 1, 64), gold, beacon, 0, 0.045, 0);
  field.rotation.x = -Math.PI / 2;
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      mesh(new THREE.BoxGeometry(0.45, 0.045, 0.04), energy, mark, x * 0.72, y * 0.9, 0);
      mesh(new THREE.BoxGeometry(0.045, 0.45, 0.04), energy, mark, x * 0.92, y * 0.7, 0);
    }
  const eyelid = mesh(new THREE.TorusGeometry(1, 0.035, 6, 48), gold, eye);
  eyelid.scale.y = 0.45;
  mesh(new THREE.SphereGeometry(0.14, 10, 8), gold, eye);
  const ribbons = Array.from({ length: 6 }, () =>
    mesh(new THREE.TorusGeometry(1, 0.035, 6, 40, Math.PI * 1.5), energy, force)
  );
  const direction = new THREE.Vector3(),
    up = new THREE.Vector3(0, 0, 1);
  const hide = () => {
    root.visible = false;
    for (const g of root.children) g.visible = false;
  };
  root.traverse((m) => {
    m.castShadow = m.receiveShadow = false;
    m.userData.noCollision = true;
    m.userData.noMoveCollision = true;
  });
  hide();
  return {
    root,
    hide,
    update(visual, spec, color) {
      hide();
      const kind = spec.kind,
        time = visual.elapsed,
        fade = Math.min(1, (1 - time / visual.duration) * 4);
      let group;
      energy.color.set(color || '#b1e8ff');
      energy.opacity = fade * 0.85;
      gold.opacity = fade * 0.75;
      if (['spin', 'sweep', 'strike', 'soresu'].includes(kind)) {
        group = blades;
        const spin = kind === 'spin' || kind === 'soresu';
        arcs.forEach((m, i) => {
          m.visible = spin || i < 2;
          m.material.color.set(kind === 'soresu' ? '#9ce3ff' : i % 2 ? '#75ffa2' : '#8bdaff');
          m.position.y = 0.7 + i * 0.3;
          m.scale.setScalar((spec.radius || spec.range || 3) * (spin ? 0.55 : 0.8));
          m.rotation.set(
            Math.PI / 2,
            spin ? 0.1 * Math.sin(time * 8 + i) : 0.12 * i,
            spin
              ? (visual.yaw || 0) + time * (kind === 'soresu' ? 3 : 13) + (i * Math.PI) / 2
              : -Math.PI / 2 - (visual.yaw || 0) - Math.PI * 0.575 + Math.sin(time * 8) * 0.25
          );
          m.material.opacity = fade * (0.45 + i * 0.1);
        });
      } else if (kind === 'beacon') {
        group = beacon;
        field.scale.setScalar(spec.radius || 4);
        field.material.opacity = fade * (0.3 + 0.12 * Math.sin(time * 7));
        broadcast.forEach((m, i) => {
          m.position.y = 1.7 + ((time * 0.7 + i * 0.25) % 0.8);
          m.scale.setScalar(0.8 + ((time + i * 0.3) % 1) * 0.7);
        });
      } else if (kind === 'mark' || kind === 'premonition') {
        group = kind === 'mark' ? mark : eye;
        const target = visual.target || visual.origin;
        const x = target.x - visual.origin.x,
          z = target.z - visual.origin.z;
        group.position.set(x, (target.y || 0) - (visual.origin.y || 0) + 1.4, z);
        group.rotation.y = Math.atan2(-x, -z);
        group.scale.setScalar(1 + 0.035 * Math.sin(time * 5));
      } else if (kind === 'push' || kind === 'pull') {
        group = force;
        energy.color.set('#c3e6ff');
        const target = visual.target || visual.origin;
        direction.set(
          target.x - visual.origin.x,
          (target.y || 1.2) - (visual.origin.y || 0) - 1.2,
          target.z - visual.origin.z
        );
        const reach = Math.min(spec.range || 13, direction.length());
        if (direction.lengthSq() < 0.01) direction.set(0, 0, -1);
        else direction.normalize();
        ribbons.forEach((m, i) => {
          let t = (time * 1.6 + i / 6) % 1;
          if (kind === 'pull') t = 1 - t;
          m.position.copy(direction).multiplyScalar(t * reach);
          m.position.y += 1.2;
          m.quaternion.setFromUnitVectors(up, direction);
          m.scale.setScalar(0.35 + t * 0.85);
        });
      }
      if (!group) return false;
      root.visible = group.visible = true;
      return true;
    },
  };
}
