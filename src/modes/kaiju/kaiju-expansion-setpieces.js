import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
export function createExpansionSetpieces(scene, state) {
  const root = new THREE.Group();
  scene.add(root);
  const steel = material('#53606b', { metalness: 0.55 }),
    glow = new THREE.LineBasicMaterial({ color: state.beast.accent });
  const doors = [],
    lines = [];
  let phase = -1;
  const addLine = () => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const line = new THREE.Line(geometry, glow);
    root.add(line);
    lines.push(line);
    return line;
  };
  return {
    update(dt) {
      if (phase !== state.phase) {
        phase = state.phase;
        if (state.beast.id === 'rathtar' && phase === 2)
          for (const target of state.targets) {
            const a = Math.atan2(target.x, target.z),
              g = new THREE.Group();
            root.add(g);
            g.position.set(
              Math.sin(a) * (state.beast.radius + 8),
              0,
              Math.cos(a) * (state.beast.radius + 8)
            );
            g.rotation.y = a;
            for (const side of [-1, 1]) box(g, steel, [0.5, 9, 1], [side * 4, 4.5, 0]);
            box(g, steel, [8.5, 0.5, 1], [0, 9, 0]);
            const panel = box(g, steel, [7.5, 7, 0.5], [0, 12, 0]);
            doors.push({ panel, target });
          }
        if (state.beast.id === 'mythosaur' && phase === 0) state.targets.forEach(addLine);
        if (state.beast.id === 'roggwart' && phase === 0) state.targets.slice(1).forEach(addLine);
      }
      for (const door of doors) {
        const desired = door.target.done ? 3.5 : 12;
        door.panel.position.y += (desired - door.panel.position.y) * Math.min(1, dt * 5);
      }
      if (state.beast.id === 'mythosaur')
        lines.forEach((line, i) => {
          const t = state.targets[i];
          line.visible = phase === 0 && !!t?.done;
          if (!line.visible) return;
          const side = i % 2 ? -1 : 1,
            angle = state.bossYaw;
          const end = new THREE.Vector3(
            state.boss.x + side * 5 * Math.cos(angle) + 10 * Math.sin(angle),
            8,
            state.boss.z + 10 * Math.cos(angle) - side * 5 * Math.sin(angle)
          );
          const values = line.geometry.attributes.position.array;
          values.set([t.x, 2, t.z], 0);
          values.set(end.toArray(), 3);
          line.geometry.attributes.position.needsUpdate = true;
          line.geometry.computeBoundingSphere();
        });
      if (state.beast.id === 'roggwart')
        lines.forEach((line, i) => {
          line.visible = phase === 0 && state.targets[i]?.done;
          if (!line.visible) return;
          const a = state.targets[i],
            b = state.targets[i + 1];
          line.geometry.attributes.position.array.set([a.x, 0.15, a.z, b.x, 0.15, b.z]);
          line.geometry.attributes.position.needsUpdate = true;
          line.geometry.computeBoundingSphere();
        });
    },
    root,
  };
}
