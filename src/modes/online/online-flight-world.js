import { addSpaceBackdrop } from '../starfighter/space-backdrop.js';
import { THREE } from '../../world/frontlines-primitives.js';
import { buildSpaceFighter } from '../starfighter/space-world.js';
import { buildExpandedCapital } from '../starfighter/space-expanded-art.js';
// Presentation only: all hits, movement, powers and respawns come from the room server.
export function createOnlineFlightWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor('#020611');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(65, 1, 1, 4000),
    rigs = new Map();
  scene.add(new THREE.HemisphereLight('#bfddff', '#22283a', 2));
  const sun = new THREE.DirectionalLight('#ffe0af', 3);
  sun.position.set(-100, 200, 50);
  scene.add(sun);
  const planetTexture = addSpaceBackdrop(scene, { id: 'rishi', seed: 6351 });
  const laserGeometry = new THREE.CylinderGeometry(0.28, 0.28, 7, 5),
    laserMaterial = new THREE.MeshBasicMaterial({ color: '#ff5265' }),
    friendlyMaterial = new THREE.MeshBasicMaterial({ color: '#70eaff' }),
    protonGeometry = new THREE.SphereGeometry(1.5, 8, 6),
    protonMaterial = new THREE.MeshBasicMaterial({ color: '#ffcc55' });
  const bolts = new Map(),
    labels = new Map();
  const labelRoot = document.getElementById('unit-labels');
  let renderEnabled = true;
  let latest,
    localId,
    received = 0,
    disposed = false;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  return {
    scene,
    camera,
    renderer,
    setQuality(level) {
      const low = level === true || level === 'low';
      renderer.setPixelRatio(low ? 0.75 : Math.min(devicePixelRatio, 1.25));
      resize();
    },
    snapshot(s, id) {
      latest = s;
      localId = id;
      received = performance.now();
    },
    frame(dt, input, pending, paused) {
      if (!latest || disposed) return;
      const me = latest.players.find((p) => p.id === localId);
      if (!me) return;
      for (const [i, p] of latest.players.entries()) {
        let rig = rigs.get(p.id);
        if (!rig) {
          rig = buildSpaceFighter(i ? 'dark' : 'light', p.craft);
          scene.add(rig);
          rigs.set(p.id, rig);
        }
        rig.visible = !p.dead;
        const target = new THREE.Vector3(p.x, p.y, p.z);
        rig.position.lerp(target, Math.min(1, dt * 18));
        rig.rotation.set(p.pitch, -p.yaw, Math.sin(input.yaw - p.yaw) * -0.35, 'YXZ');
      }
      for (const [i, c] of latest.capitals.entries()) {
        let rig = rigs.get(c.id);
        if (!rig) {
          rig = buildExpandedCapital(i ? 'dark' : 'light', i ? 'lucrehulk' : 'venator');
          scene.add(rig);
          rigs.set(c.id, rig);
        }
        rig.visible = !c.dead;
        rig.position.set(c.x, c.y, c.z);
        rig.rotation.y = i ? 0 : Math.PI;
      }
      const seen = new Set(),
        elapsed = paused ? 0 : Math.min(0.1, (performance.now() - received) / 1000);
      for (const b of latest.bolts) {
        seen.add(b.id);
        let mesh = bolts.get(b.id);
        if (!mesh) {
          mesh = new THREE.Mesh(
            b.kind === 'laser' ? laserGeometry : protonGeometry,
            b.kind === 'laser'
              ? b.owner === localId
                ? friendlyMaterial
                : laserMaterial
              : protonMaterial
          );
          mesh.frustumCulled = false;
          scene.add(mesh);
          bolts.set(b.id, mesh);
        }
        mesh.position.set(
          b.x + b.dx * b.speed * elapsed,
          b.y + b.dy * b.speed * elapsed,
          b.z + b.dz * b.speed * elapsed
        );
        if (b.kind === 'laser')
          mesh.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(b.dx, b.dy, b.dz)
          );
      }
      for (const [id, mesh] of bolts)
        if (!seen.has(id)) {
          scene.remove(mesh);
          bolts.delete(id);
        }
      const yaw = me.dead ? me.yaw : input.yaw,
        pitch = me.dead ? 0 : input.pitch,
        f = new THREE.Vector3(
          -Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          -Math.cos(yaw) * Math.cos(pitch)
        ),
        position = new THREE.Vector3(me.x, me.y, me.z);
      const cam = position
        .clone()
        .addScaledVector(f, -24)
        .add(new THREE.Vector3(0, 7, 0));
      camera.position.lerp(cam, 1 - Math.exp(-10 * dt));
      camera.lookAt(position.clone().addScaledVector(f, 100));
      camera.updateMatrixWorld();
      for (const target of [
        ...latest.capitals,
        ...latest.players.filter((p) => p.id !== localId),
      ]) {
        let label = labels.get(target.id);
        if (!label) {
          label = document.createElement('div');
          label.className = 'flight-marker';
          labelRoot.append(label);
          labels.set(target.id, label);
        }
        label.hidden = target.dead;
        if (target.dead) continue;
        const delta = new THREE.Vector3(target.x, target.y, target.z).sub(camera.position),
          behind = delta.dot(camera.getWorldDirection(new THREE.Vector3())) < 0;
        const screen = new THREE.Vector3(target.x, target.y, target.z).project(camera);
        const x = behind ? (delta.x > 0 ? 0.78 : -0.78) : Math.max(-0.78, Math.min(0.78, screen.x)),
          y = behind ? 0 : Math.max(-0.7, Math.min(0.7, screen.y));
        label.style.left = (x + 1) * 50 + '%';
        label.style.top = (1 - y) * 50 + '%';
        label.style.color = target.owner === localId ? '#7ceaff' : '#ff9c8d';
        label.textContent =
          (behind ? '◀ ' : '◇ ') +
          (target.radius
            ? target.owner === localId
              ? 'YOUR CAPITAL'
              : 'ENEMY CAPITAL'
            : 'OPPONENT') +
          ' · ' +
          Math.round(delta.length()) +
          'm';
      }
      if (renderEnabled) renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      window.removeEventListener('resize', resize);
      const geometries = new Set(),
        materials = new Set();
      scene.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          if (m) materials.add(m);
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      planetTexture.dispose();
      for (const label of labels.values()) label.remove();
      renderer.dispose();
    },
  };
}
