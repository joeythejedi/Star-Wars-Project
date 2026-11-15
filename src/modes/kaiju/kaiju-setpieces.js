import { createWildsSetpieces } from './kaiju-wilds-world.js';
import { createFrontierSetpieces } from './kaiju-frontier-world.js';
import { createExpansionSetpieces } from './kaiju-expansion-setpieces.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { currentPhase, weakPoint } from './kaiju-simulation.js';
// Persistent phase scenery: restraints, electrical grid, gate and coolant effects.
export function createKaijuSetpieces(scene, state) {
  const expansion = createExpansionSetpieces(scene, state);
  const frontier = createFrontierSetpieces(scene, state);
  const wilds = createWildsSetpieces(scene, state);
  const root = new THREE.Group();
  scene.add(root);
  const metal = material('#57616a', { metalness: 0.6 }),
    glow = new THREE.MeshBasicMaterial({
      color: state.beast.accent,
      transparent: true,
      opacity: 0.7,
    });
  const steelLines = [];
  function cable(a, b, color = '#77828b') {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color }));
    root.add(line);
    steelLines.push({ line, a, b });
    return line;
  }
  if (['gorog', 'zillo'].includes(state.beast.id)) {
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        cable([side * (state.beast.radius + 4), 25, -30 + i * 22], [side * 11, 5, -3]);
  }
  let gate = null;
  if (state.beast.id === 'rancor') {
    gate = new THREE.Group();
    root.add(gate);
    gate.position.set(0, 18, -2);
    for (let i = 0; i < 13; i++) box(gate, metal, [0.2, 14, 0.25], [-6 + i, 0, 0]);
    for (let i = 0; i < 3; i++) box(gate, metal, [13, 0.25, 0.4], [0, -6 + i * 6, 0]);
    gate.visible = false;
  }
  const weatherCount = 130,
    positions = new Float32Array(weatherCount * 3);
  const weather = new THREE.BufferGeometry();
  const ice = state.beast.biome === 'ice';
  for (let i = 0; i < weatherCount; i++) {
    positions[i * 3] = Math.sin(i * 23.1) * 46;
    positions[i * 3 + 1] = (i % 25) * 0.8;
    positions[i * 3 + 2] = Math.cos(i * 31.7) * 46;
  }
  weather.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(
    weather,
    new THREE.PointsMaterial({
      color: ice ? '#e8f8ff' : state.beast.accent,
      size: ice ? 0.13 : 0.08,
      transparent: true,
      opacity: ice ? 0.7 : 0.28,
      depthWrite: false,
    })
  );
  root.add(particles);
  const scorch = new THREE.Group();
  root.add(scorch);
  let phase = -1;
  const scars = new Map(),
    scarMaterial = new THREE.MeshBasicMaterial({
      color: '#192128',
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  const charge = mesh(new THREE.TorusGeometry(1, 0.1, 6, 32), glow, root);
  charge.visible = false;
  return {
    update(dt) {
      expansion.update(dt);
      frontier.update(dt);
      wilds.update(dt);
      const activeScars = new Set(state.scars.map((s) => s.id));
      for (const [id, mesh] of scars)
        if (!activeScars.has(id)) {
          mesh.geometry.dispose();
          mesh.removeFromParent();
          scars.delete(id);
        }
      for (const scar of state.scars)
        if (!scars.has(scar.id)) {
          const mark = mesh(
            new THREE.CircleGeometry(scar.radius * 0.85, 12),
            scarMaterial,
            root,
            scar.x,
            0.15,
            scar.z
          );
          mark.rotation.x = -Math.PI / 2;
          scars.set(scar.id, mark);
        }
      if (phase !== state.phase) {
        phase = state.phase;
        if (phase > 0) {
          const ring = mesh(
            new THREE.RingGeometry(9 + phase * 3, 9.3 + phase * 3, 64),
            new THREE.MeshBasicMaterial({
              color: '#18242b',
              transparent: true,
              opacity: 0.4,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
            scorch,
            0,
            0.035,
            -7
          );
          ring.rotation.x = -Math.PI / 2;
        }
      }
      for (const { line, a, b } of steelLines) {
        const array = line.geometry.attributes.position.array;
        array.set(a, 0);
        array.set([state.boss.x + b[0], b[1] + Math.sin(state.time) * 0.2, state.boss.z + b[2]], 3);
        line.geometry.attributes.position.needsUpdate = true;
        line.geometry.computeBoundingSphere();
        line.visible =
          state.status !== 'won' &&
          (state.beast.id === 'zillo' ? state.phase !== 1 : state.phase === 0 || state.phase === 2);
        line.material.color.set(state.phase === 2 ? state.beast.accent : '#77828b');
      }
      if (gate) {
        gate.visible = state.phase === 2 && state.completed > 0;
        const desired = gate.visible ? 7 : 18;
        gate.position.y += (desired - gate.position.y) * Math.min(1, dt * 5);
        gate.position.x = state.boss.x;
        gate.position.z = state.boss.z + 1;
      }
      const points = weather.attributes.position.array;
      for (let i = 0; i < weatherCount; i++) {
        points[i * 3 + 1] += dt * (ice ? -2.2 : 0.2);
        points[i * 3] += dt * (ice ? 1.5 : 0.15);
        if (points[i * 3 + 1] < 0) points[i * 3 + 1] = 22;
        if (points[i * 3 + 1] > 23) points[i * 3 + 1] = 0;
        if (points[i * 3] > 48) points[i * 3] = -48;
      }
      weather.attributes.position.needsUpdate = true;
      charge.visible =
        ['zillo', 'exogorth'].includes(state.beast.id) &&
        state.completed >= currentPhase(state).count;
      if (charge.visible) {
        const weak = weakPoint(state);
        charge.position.set(weak.x, weak.y, weak.z);
        charge.rotation.y = state.time * 4;
        charge.scale.setScalar(2 + Math.sin(state.time * 6) * 0.2);
      }
    },
    root,
  };
}
