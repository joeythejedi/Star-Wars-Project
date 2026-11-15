import { buildRepublicGunship } from '../../story/fleet-models.js';
import { THREE, box, material, mesh } from '../geometry/frontlines-primitives.js';

export function createDeploymentTransports(scene, planet, canLand = () => true) {
  const arrivals = [];
  const indoor = ['venator', 'invisible-hand', 'ilum', 'geonosis-foundry'].includes(planet);
  function arrive(point, kind) {
    if (indoor || arrivals.length >= 4 || !canLand(point)) return;
    const republic = kind === 'clone' || kind.startsWith('clone-');
    const root = new THREE.Group();
    scene.add(root);
    const hull = material(republic ? '#bec7c7' : '#998d6e', { metalness: 0.5, roughness: 0.6 }),
      dark = material('#26333e'),
      trim = material(republic ? '#8e4c43' : '#554e3f');
    if (republic) {
      root.add(buildRepublicGunship());
    } else {
      const saucer = mesh(new THREE.SphereGeometry(1, 16, 8), hull, root, 0, 0, 0);
      saucer.scale.set(2.4, 0.7, 3);
      box(root, trim, [10, 0.3, 2], [0, 0.1, 0]);
      for (const s of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.7, 12), dark, root, s * 3.8, -0.3, 0);
        box(root, dark, [0.2, 0.2, 2.5], [s * 2, 0, -2]);
      }
    }
    const exhaust = [];
    for (const s of [-1, 1]) {
      const glow = mesh(
        new THREE.ConeGeometry(0.35, 1.8, 10),
        new THREE.MeshBasicMaterial({ color: '#91e5ff', transparent: true, opacity: 0.65 }),
        root,
        s * 1.2,
        -1.1,
        1
      );
      glow.rotation.z = Math.PI;
      exhaust.push(glow);
    }
    root.traverse((o) => {
      o.userData.noCombatCollision = true;
      o.castShadow = false;
    });
    arrivals.push({ root, point: point.clone(), time: 0, exhaust });
    root.position.copy(point).add(new THREE.Vector3(0, 24, 12));
  }
  function reset() {
    for (const a of arrivals) {
      scene.remove(a.root);
      a.root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    }
    arrivals.length = 0;
  }
  function update(dt) {
    for (let i = arrivals.length - 1; i >= 0; i--) {
      const a = arrivals[i];
      a.time += dt;
      const t = a.time;
      a.root.position.copy(a.point);
      a.root.position.y += t < 1.5 ? 24 - (t / 1.5) * 19 : t < 2.5 ? 5 : 5 + (t - 2.5) * 10;
      a.root.position.z += t < 1.5 ? 12 * (1 - t / 1.5) : t > 2.5 ? (t - 2.5) * 6 : 0;
      a.exhaust.forEach((e) => (e.scale.y = 1 + Math.sin(t * 30) * 0.2));
      if (t > 6) {
        scene.remove(a.root);
        a.root.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        arrivals.splice(i, 1);
      }
    }
  }
  return {
    arrive,
    reset,
    update,
    get active() {
      return arrivals.length;
    },
  };
}
