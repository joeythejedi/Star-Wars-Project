import { THREE, box, mesh, material } from '../../world/geometry/frontlines-primitives.js';

import { surfaceFinish, planetLimb } from '../../world/environment/surface-finish.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';

// The former hub's runway markings now lead through a playable combat space.
// Keep the architecture beyond the boundary. Cover comes from the arena layout.
export function buildFlightDeck(scene, planet, profile) {
  const { rx, rz, height } = profile;
  const dark = planet.id === 'arena-obsidian';
  const group = new THREE.Group();
  group.name = 'flight-deck-' + planet.id;
  group.position.z = -5;
  scene.add(group);
  const trim = material('#121d28', { metalness: 0.34, roughness: 0.48 });
  const edge = material('#52616e', { metalness: 0.49 });
  const ivory = material('#c1d0d2');
  const paint = material(dark ? '#749c91' : '#bc813c');
  const white = new THREE.MeshBasicMaterial({ color: dark ? '#ff6e4a' : '#bee8ff' });
  const beam = (m, x, y, z, w, h, d) => box(group, m, [w, h, d], [x, y, z]);
  for (const s of [-1, 1]) {
    beam(trim, s * 2.47, 0.007, 0, 0.43, 0.021, 51);
    beam(paint, s * 2.17, 0.013, 0, 0.065, 0.022, 51);
    beam(ivory, s * 2.77, 0.013, 0, 0.04, 0.022, 51);
    for (let z = -24; z <= 24; z += 2) {
      beam(edge, s * 2.47, 0.02, z, 0.32, 0.013, 1.72);
      beam(trim, s * 2.47, 0.03, z, 0.22, 0.009, 1.59);
      beam(white, s * 2.47, 0.039, z, 0.064, 0.012, 0.59);
      if (z % 4 === 0)
        for (let i = 0; i < 5; i++)
          beam(paint, s * 2.965, 0.024, z + i * 0.185, 0.24, 0.014, 0.084).rotation.y = -s * 0.43;
    }

    const x = s * (rx + 1);
    beam(trim, x, height / 2, 0, 1, height, rz * 2 + 3);
    for (let i = -3; i <= 3; i++) {
      const z = (i * rz) / 3.55;
      beam(edge, x - s * 0.37, height / 2, z, 1.1, height, 1.6);
      beam(white, x - s * 0.96, height * 0.55, z, 0.12, height * 0.66, 0.24);
      beam(edge, 0, height, z, rx * 2 + 2, 1.3, 1.4);
      beam(white, s * rx * 0.49, height - 0.72, z, rx * 0.68, 0.12, 0.34);
      beam(paint, s * rx * 0.74, 0.019, z, rx * 0.39, 0.024, 0.16);
    }
    beam(white, s * rx, 0.02, 0, 0.22, 0.04, rz * 2);
    beam(white, 0, 0.02, s * rz, rx * 2, 0.04, 0.22);
    beam(edge, 0, 1.2, s * (rz + 1), rx * 2, 2.4, 1.2);
    beam(trim, 0, height - 1.6, s * (rz + 1), rx * 2, 3.2, 1.2);
    for (let i = -4; i <= 4; i++) beam(trim, (i * rx) / 4, height / 2, s * (rz + 1), 1, height, 1);
  }
  const floor = surfaceFinish(material(planet.ground), 'deck', rx / 3, rz / 3);
  beam(floor, 0, -0.14, 0, 2 * rx + 2, 0.26, 2 * rz + 2);
  beam(trim, 0, height + 1, 0, rx * 2 + 2, 1, rz * 2 + 2);
  const globe = mesh(
    new THREE.SphereGeometry(32, 48, 28),
    material(dark ? '#b56446' : '#4487b0', { emissive: dark ? '#401709' : '#13325a' }),
    group,
    dark ? -18 : 18,
    -15,
    -rz - 44
  );
  globe.castShadow = false;
  planetLimb(group, globe, dark ? '#ff9262' : '#a8e5ff');
  consolidateRig(group);
  group.traverse((o) => {
    o.userData.noMoveCollision = true;
    o.userData.noCombatCollision = true;
    // The overhead beams must not shadow the whole playing field.
    o.castShadow = false;
  });
  scene.userData.arenaScenery = group;
  return true;
}
