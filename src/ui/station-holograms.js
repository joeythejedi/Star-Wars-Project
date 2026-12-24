import { THREE, mesh, box } from '../world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../characters/models/frontlines-models.js';

export function createStationHologram(station, scene) {
  const root = new THREE.Group();
  root.name = `station-hologram-${station.id}`;
  root.position.set(station.x, station.id === 'transfer' ? 2.1 : 2, station.z);
  scene.add(root);
  const wire = new THREE.MeshBasicMaterial({ color: station.color, wireframe: true });
  const bright = new THREE.MeshBasicMaterial({ color: station.color });
  const ring = (radius, parent = root, thickness = 0.025) =>
    mesh(new THREE.TorusGeometry(radius, thickness, 6, 40), bright, parent);
  const rod = (parent, from, to, radius, surface = wire) => {
    const a = new THREE.Vector3(...from),
      b = new THREE.Vector3(...to),
      direction = b.clone().sub(a);
    const part = mesh(
      new THREE.CylinderGeometry(radius, radius, direction.length(), 8),
      surface,
      parent
    );
    part.position.copy(a.add(b).multiplyScalar(0.5));
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return part;
  };
  if (station.id === 'online') {
    for (const side of [-1, 1]) {
      mesh(new THREE.SphereGeometry(0.16, 10, 8), bright, root, side * 0.48, 0.65, 0);
      box(root, wire, [0.32, 0.65, 0.24], [side * 0.48, 0.18, 0]);
      rod(root, [side * 0.48, -0.12, 0], [side * 0.65, -0.55, 0], 0.06);
      rod(root, [side * 0.48, 0.3, 0], [side * 0.13, 0.28, 0], 0.04, bright);
      const orbit = ring(0.42);
      orbit.position.x = side * 0.48;
      orbit.rotation.x = Math.PI / 2;
    }
    rod(root, [-0.25, 0.9, 0], [0.25, 0.9, 0], 0.025, bright);
  } else if (station.id === 'filmCreator') {
    box(root, wire, [1.12, 0.7, 0.42], [0, -0.14, 0]);
    for (const side of [-1, 1]) {
      const reel = ring(0.29);
      reel.position.set(side * 0.315, 0.5, 0);
      rod(root, [side * 0.315, 0.5, -0.09], [side * 0.315, 0.5, 0.09], 0.09, bright);
    }
    const lens = mesh(new THREE.CylinderGeometry(0.3, 0.13, 0.36, 12), wire, root, 0.75, -0.1);
    lens.rotation.z = -Math.PI / 2;
    rod(root, [0, -0.48, 0], [0, -0.8, 0], 0.06, bright);
  } else if (station.id === 'space') {
    const craft = new THREE.Group();
    root.add(craft);
    craft.rotation.x = -0.3;
    const hull = mesh(new THREE.ConeGeometry(0.22, 1.5, 6), wire, craft);
    hull.rotation.x = -Math.PI / 2;
    box(craft, wire, [1.7, 0.12, 0.65], [0, 0, 0.2]);
    for (const side of [-1, 1]) {
      box(craft, bright, [0.07, 0.07, 0.8], [side * 0.7, 0, -0.1]);
      box(craft, wire, [0.12, 0.65, 0.6], [side * 0.7, 0.22, 0.25]);
    }
    const lock = ring(0.9);
    lock.rotation.y = Math.PI / 2;
    lock.rotation.z = 0.35;
    rod(root, [-0.5, 0.1, -0.8], [-0.5, 0.1, -1.2], 0.015, bright);
    rod(root, [0.5, 0.1, -0.8], [0.5, 0.1, -1.2], 0.015, bright);
  } else if (station.id === 'hunt') {
    const orbit = ring(0.8);
    orbit.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const paw = mesh(
        new THREE.SphereGeometry(0.19, 8, 6),
        wire,
        root,
        (i % 2 ? 1 : -1) * 0.28,
        0.2 + i * 0.12,
        (i - 1.5) * 0.25
      );
      paw.scale.set(0.7, 0.3, 1.4);
      for (let toe = 0; toe < 3; toe++)
        mesh(
          new THREE.ConeGeometry(0.04, 0.15, 5),
          bright,
          paw,
          (toe - 1) * 0.35,
          0,
          -1
        ).rotation.x = -Math.PI / 2;
    }
    mesh(new THREE.OctahedronGeometry(0.17), bright, root, 0, 0.95, 0);
  } else if (station.id === 'frontline') {
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 0.65;
      box(root, wire, [1.3, 0.08, 0.42], [0, 0.05, z]);
      box(root, bright, [0.045, 0.7, 0.045], [-0.4, 0.4, z]);
      box(root, bright, [0.4, 0.25, 0.025], [-0.2, 0.6, z]);
    }
    rod(root, [0.6, 0.2, 0.8], [0.6, 0.2, -0.8], 0.035, bright);
    mesh(new THREE.ConeGeometry(0.1, 0.3, 6), bright, root, 0.6, 0.2, -0.9).rotation.x =
      -Math.PI / 2;
  } else if (station.id === 'arena') {
    const bowl = mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.3, 24, 1, true), wire, root);
    ring(0.85).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      box(root, bright, [0.07, 0.45, 0.07], [Math.sin(a) * 0.72, 0.3, Math.cos(a) * 0.72]);
    }
    mesh(new THREE.OctahedronGeometry(0.22), bright, root, 0, 0.5, 0);
  } else if (station.id === 'kaijuClash') {
    const skull = mesh(new THREE.IcosahedronGeometry(0.55, 1), wire, root);
    skull.scale.set(1.15, 0.85, 0.85);
    for (const side of [-1, 1]) {
      const horn = mesh(new THREE.ConeGeometry(0.15, 0.55, 6), wire, root, side * 0.43, 0.48, 0);
      horn.rotation.z = -side * 0.4;
      mesh(
        new THREE.SphereGeometry(0.07, 6, 6),
        new THREE.MeshBasicMaterial({ color: '#e8ffe7' }),
        root,
        side * 0.2,
        0.06,
        0.43
      );
    }
  } else if (station.id === 'bossBattle') {
    for (const side of [-1, 1]) {
      const saber = new THREE.Group();
      root.add(saber);
      saber.rotation.z = side * 0.67;
      rod(saber, [side * 0.18, -0.6, 0], [side * 0.18, -0.24, 0], 0.085);
      rod(saber, [side * 0.18, -0.2, 0], [side * 0.18, 0.85, 0], 0.045, bright);
      box(saber, bright, [0.2, 0.035, 0.13], [side * 0.18, -0.22, 0]);
    }
  } else if (station.id === 'armoury') {
    const gear = new THREE.Group();
    root.add(gear);
    root.userData.rotor = gear;
    ring(0.44, gear, 0.07);
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const tooth = box(
        gear,
        wire,
        [0.21, 0.25, 0.18],
        [Math.sin(angle) * 0.55, Math.cos(angle) * 0.55, 0]
      );
      tooth.rotation.z = -angle;
    }
    rod(root, [0, -0.23, 0.2], [0, 0.25, 0.2], 0.035, bright);
    rod(root, [-0.16, 0.08, 0.2], [0, 0.25, 0.2], 0.035, bright);
    rod(root, [0.16, 0.08, 0.2], [0, 0.25, 0.2], 0.035, bright);
  } else if (station.id === 'freeplay') {
    mesh(new THREE.IcosahedronGeometry(0.42, 1), wire, root);
    const orbit = new THREE.Group();
    root.add(orbit);
    ring(0.78, orbit);
    orbit.rotation.x = 0.9;
    orbit.rotation.y = 0.35;
    mesh(new THREE.OctahedronGeometry(0.13), bright, orbit, 0.78, 0, 0);
    const second = ring(0.65);
    second.rotation.y = 1.1;
  } else if (station.id === 'briefing') {
    // A complete moving star map replaces the old seven unconnected planet meshes.
    const planets = [
      [-1.05, -0.2, 0],
      [-0.55, 0.26, 0.2],
      [0, 0, -0.1],
      [0.6, 0.3, 0.12],
      [1.05, -0.15, 0],
    ];
    for (const [i, position] of planets.entries()) {
      mesh(new THREE.IcosahedronGeometry(i === 2 ? 0.26 : 0.13, 1), wire, root, ...position);
      if (i) rod(root, planets[i - 1], position, 0.018, bright);
    }
    const destination = ring(0.37);
    destination.position.z = -0.1;
    const pointer = mesh(new THREE.ConeGeometry(0.12, 0.24, 4), bright, root, 0, 0.6, -0.1);
    pointer.rotation.z = Math.PI;
  } else if (station.id === 'transfer') {
    const craft = new THREE.Group();
    root.add(craft);
    craft.rotation.x = -0.12;
    const hull = mesh(new THREE.ConeGeometry(0.29, 1.25, 6), wire, craft);
    hull.rotation.x = Math.PI / 2;
    box(craft, wire, [1.5, 0.08, 0.48], [0, -0.05, -0.2]);
    box(craft, wire, [0.09, 0.45, 0.4], [0, 0.24, -0.4]);
    for (const side of [-1, 1]) {
      rod(craft, [side * 0.45, -0.05, -0.52], [side * 0.45, -0.05, 0.05], 0.12);
      mesh(new THREE.SphereGeometry(0.085, 8, 6), bright, craft, side * 0.45, -0.05, -0.57);
    }
    const jump = ring(0.85);
    jump.rotation.x = Math.PI / 2;
    jump.position.y = -0.35;
  }
  // Keep the projector art separate from collision and batch detail within its animated root.
  consolidateRig(root);
  root.traverse((part) => {
    if (part.isMesh) {
      part.castShadow = false;
      part.receiveShadow = false;
    }
  });
  root.userData.hoverY = root.position.y;
  root.userData.stationId = station.id;
  return root;
}
export function animateStationHologram(root, time) {
  root.rotation.y = ['bossBattle', 'briefing', 'armoury'].includes(root.userData.stationId)
    ? Math.sin(time * 0.65) * 0.32
    : time * 0.4;
  if (root.userData.rotor) root.userData.rotor.rotation.z = time * 0.5;
  root.position.y = root.userData.hoverY + Math.sin(time * 1.7) * 0.045;
}
