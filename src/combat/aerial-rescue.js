import { consolidateRig } from '../characters/models/frontlines-models.js';
import { THREE, material, mesh, box } from '../world/geometry/frontlines-primitives.js';
import { buildBystander } from '../world/life/frontlines-life.js';
export function createAerialRescue(scene, relays, frontier, chapter) {
  const enabled = chapter === 'story-bokatan-1',
    scouts = [];
  if (enabled)
    for (const [index, relay] of relays.entries()) {
      const roof = frontier.addRescueRoof(index, [4.2, 4.8, 5.2][index]);
      if (!roof) continue; // Never elevate an objective into obstructing existing scenery.
      const scout = buildBystander(scene, 'human', index);
      scout.root.name = 'aerial-rescue-scout';
      scout.root.position.copy(relay.group.position).add(new THREE.Vector3(0, 0, -0.8));
      const beam = mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 10, 12, 1, true),
        material('#76deff', {
          emissive: '#4ba9d0',
          emissiveIntensity: 1,
          transparent: true,
          opacity: 0.15,
          depthWrite: false,
        }),
        scene,
        relay.group.position.x,
        roof.platform.height + 5,
        relay.group.position.z - 0.8
      );
      beam.userData.noCombatCollision = true;
      beam.castShadow = beam.receiveShadow = false;
      for (const child of relay.group.children) child.visible = child === relay.ring;
      relay.name = ['West rooftop scout', 'East rooftop scout', 'North rooftop scout'][index];
      const carrier = new THREE.Group(),
        steel = material('#496775', { metalness: 0.55 }),
        canopy = material('#98e7f5', { emissive: '#408ba8', emissiveIntensity: 0.6 }),
        dark = material('#253541');
      carrier.name = 'rescue-winch-carrier';
      box(carrier, steel, [1.8, 0.65, 3.5], [0, 0, 0]);
      box(carrier, dark, [4.4, 0.16, 1.5], [0, 0.1, 0.4]);
      box(carrier, canopy, [1.3, 0.24, 0.08], [0, 0.2, -1.78]);
      for (const side of [-1, 1]) {
        box(carrier, steel, [0.6, 0.65, 1.8], [side * 1.5, -0.1, 0.3]);
        const jet = mesh(
          new THREE.ConeGeometry(0.25, 0.7, 10),
          canopy,
          carrier,
          side * 1.5,
          -0.75,
          0.6
        );
        jet.rotation.z = Math.PI;
      }
      consolidateRig(carrier);
      const cable = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), dark, scene);
      cable.name = 'rescue-winch-cable';
      cable.castShadow = false;
      cable.userData.noCombatCollision = true;
      carrier.userData.noCombatCollision = true;
      scene.add(carrier);
      scouts.push({ relay, scout, beam, carrier, cable, height: roof.platform.height, elapsed: 0 });
    }
  const up = new THREE.Vector3(0, 1, 0),
    handPoint = new THREE.Vector3(),
    cableEnd = new THREE.Vector3(),
    delta = new THREE.Vector3();
  let clock = 0;
  return {
    enabled: enabled && scouts.length > 0,
    scouts,
    update(dt) {
      clock += dt;
      for (const s of scouts) {
        const rescued = !s.relay.active;
        s.elapsed = rescued ? Math.min(6, s.elapsed + dt) : 0;
        s.scout.root.visible = s.elapsed < 3;
        const boarded = rescued ? (Math.min(3, s.elapsed) / 3) ** 2 : 0;
        s.scout.root.position.y = s.height + boarded * 5.25;
        s.scout.root.position.z = s.relay.group.position.z - 0.8 - boarded * 6;
        const departure = Math.max(0, s.elapsed - 3),
          carrierY = s.height + 8 + departure * 2;
        s.carrier.visible = s.elapsed < 6;
        s.carrier.position.set(
          s.relay.group.position.x + departure * 7,
          carrierY,
          s.relay.group.position.z - 6.8
        );
        s.carrier.rotation.z = departure * 0.04;
        handPoint.copy(s.scout.root.position);
        handPoint.y += 2.4;
        cableEnd.copy(s.carrier.position);
        cableEnd.y -= 0.5;
        delta.subVectors(cableEnd, handPoint);
        s.cable.visible = s.elapsed < 3;
        s.cable.position.copy(handPoint).add(cableEnd).multiplyScalar(0.5);
        s.cable.scale.y = Math.max(0.2, delta.length());
        s.cable.quaternion.setFromUnitVectors(up, delta.normalize());
        s.scout.arms.forEach(
          (a, i) => (a.rotation.x = rescued ? 1.5 : i === 0 ? 2.1 + Math.sin(clock * 3) * 0.2 : 0.2)
        );
        s.beam.visible = !rescued || s.elapsed < 3;
        s.beam.material.opacity = rescued ? 0.22 : 0.12 + Math.sin(clock * 2) * 0.025;
      }
    },
    reset() {
      clock = 0;
      for (const s of scouts) {
        s.elapsed = 0;
        s.scout.root.position.y = s.height;
        s.scout.root.visible = true;
      }
    },
    restored() {
      for (const s of scouts) {
        s.elapsed = s.relay.active ? 0 : 6;
      }
      this.update(0);
    },
    dispose() {
      const geometries = new Set(),
        materials = new Set();
      for (const s of scouts)
        for (const root of [s.scout.root, s.beam, s.carrier, s.cable]) {
          root.traverse((o) => {
            if (o.geometry) geometries.add(o.geometry);
            if (o.material)
              for (const m of Array.isArray(o.material) ? o.material : [o.material])
                materials.add(m);
          });
          root.removeFromParent();
        }
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      scouts.length = 0;
    },
    skipChallenge(relay) {
      return scouts.some((s) => s.relay === relay);
    },
  };
}
