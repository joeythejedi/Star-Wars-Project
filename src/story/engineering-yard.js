import { THREE, material, box, mesh } from '../world/geometry/frontlines-primitives.js';
// The receiver geometry teaches the solution. Existing relay flags own completion/checkpoints.
export function createEngineeringYard(scene, relays, obstacles, chapter, api) {
  const enabled = chapter === 'story-tech-1',
    nodes = [],
    originals = [],
    colliders = [],
    meshes = [];
  const metal = material('#647775'),
    dark = material('#293d3d'),
    closed = material('#ab7c54');
  let time = 0;
  if (enabled)
    relays.forEach((relay, i) => {
      const visibility = relay.group.children.map((o) => [o, o.visible]);
      visibility.forEach(([o]) => (o.visible = false));
      const collider = obstacles.find(
        (o) =>
          o.relay &&
          Math.abs(o.x - relay.group.position.x) < 0.1 &&
          Math.abs(o.z - relay.group.position.z) < 0.1
      );
      originals.push({ visibility, collider, disabled: collider?.disabled });
      if (collider) collider.disabled = true;
      const root = new THREE.Group();
      root.name = 'engineering-power-coupler';
      root.position.copy(relay.group.position);
      scene.add(root);
      const goal = [2, 0, 1][i],
        angles = [-0.9, 0, 0.9],
        outputs = angles.map(
          (angle, n) =>
            new THREE.Vector3(Math.sin(angle) * 6, n === goal ? 1.8 : 0.6, -Math.cos(angle) * 6)
        );
      box(root, metal, [2, 1.3, 2], [0, 0.65, 0]);
      const drum = new THREE.Group();
      root.add(drum);
      drum.position.y = 1.6;
      mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.5, 12), dark, drum);
      box(drum, metal, [0.65, 0.4, 1.5], [0, 0, -0.7]);
      const light = material('#dfb66d', { emissive: '#c59a50', emissiveIntensity: 1 });
      mesh(new THREE.SphereGeometry(0.16, 10, 8), light, drum, 0, 0, -1.5);
      const receivers = outputs.map((p, n) => {
        const receiver = new THREE.Group();
        receiver.position.copy(p);
        root.add(receiver);
        box(
          receiver,
          n === goal ? metal : dark,
          [1.2, n === goal ? 3.6 : 0.7, 1.1],
          [0, n === goal ? 0 : -0.25, 0]
        );
        const port = mesh(
          new THREE.TorusGeometry(0.38, 0.09, 6, 16),
          n === goal ? light : closed,
          receiver,
          0,
          0,
          0.61
        );
        if (n === goal) {
          for (const side of [-1, 1])
            box(receiver, light, [0.12, 1.3, 0.1], [side * 0.2, 0.75, 0.6]);
        } else {
          for (const side of [-1, 1])
            box(receiver, closed, [0.8, 0.1, 0.1], [0, 0, 0.65]).rotation.z = (side * Math.PI) / 4;
        }
        const obstacle = {
          x: root.position.x + p.x,
          z: root.position.z + p.z,
          w: 0.6,
          d: 0.55,
          h: n === goal ? 3.6 : 0.7,
        };
        obstacles.push(obstacle);
        colliders.push(obstacle);
        return port;
      });
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 1.6, 0),
        outputs[0],
      ]);
      const beam = new THREE.Line(
        geometry,
        new THREE.LineBasicMaterial({ color: '#edba69', transparent: true, opacity: 0.8 })
      );
      root.add(beam);
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        o.userData.noMovementCollision = true;
        o.userData.noCombatCollision = true;
        if (o.isMesh) meshes.push(o);
      });
      const o = { x: root.position.x, z: root.position.z, w: 1, d: 1, h: 1.85 };
      obstacles.push(o);
      colliders.push(o);
      nodes.push({
        relay,
        root,
        goal,
        outputs,
        angles,
        drum,
        beam,
        light,
        receivers,
        orientation: (goal + 1) % 3,
      });
    });
  function draw(n) {
    n.drum.rotation.y = -n.angles[n.orientation];
    const p = n.outputs[n.orientation],
      a = n.beam.geometry.attributes.position;
    a.setXYZ(0, 0, 1.6, 0);
    a.setXYZ(1, p.x, p.y, p.z);
    a.needsUpdate = true;
    n.beam.geometry.computeBoundingSphere();
    const connected = !n.relay.active;
    n.light.color.set(connected ? '#83e7cf' : '#dfb66d');
    n.light.emissive.copy(n.light.color);
    n.beam.material.color.copy(n.light.color);
  }
  function restore() {
    for (const n of nodes) {
      n.orientation = n.relay.active ? (n.goal + 1) % 3 : n.goal;
      draw(n);
    }
  }
  restore();
  function connect(n) {
    n.orientation = n.goal;
    api.complete(n.relay);
    draw(n);
    api.sound();
  }
  return {
    enabled,
    meshes,
    has: (r) => enabled && nodes.some((n) => n.relay === r),
    prompt: (r) => `F · Turn ${r.name} toward the tall receiver`,
    tap(r) {
      const n = nodes.find((n) => n.relay === r);
      if (!n || !r.active) return false;
      n.orientation = (n.orientation + 1) % 3;
      if (n.orientation === n.goal) connect(n);
      else {
        draw(n);
        api.notice('CIRCUIT OPEN · OUTPUT POINTS AT A CAPPED SOCKET');
        api.sound();
      }
      return true;
    },
    assist(p, clear) {
      const n = nodes
        .filter(
          (n) => n.relay.active && n.root.position.distanceTo(p) < 10 && clear(p, n.root.position)
        )
        .sort((a, b) => a.root.position.distanceTo(p) - b.root.position.distanceTo(p))[0];
      if (!n) return null;
      connect(n);
      return n.root.position.clone().add(new THREE.Vector3(0, 1.6, 0));
    },
    restored: restore,
    reset() {
      time = 0;
      restore();
    },
    update(dt) {
      if (dt <= 0) return;
      time += dt;
      for (const n of nodes) n.beam.material.opacity = 0.75 + Math.sin(time * 6) * 0.12;
    },
    dispose() {
      const gs = new Set(),
        ms = new Set([metal, dark, closed]);
      for (const n of nodes) {
        n.root.traverse((o) => {
          if (o.geometry) gs.add(o.geometry);
          if (o.material) ms.add(o.material);
        });
        n.root.removeFromParent();
      }
      gs.forEach((g) => g.dispose());
      ms.forEach((m) => m.dispose());
      for (const o of colliders) {
        const i = obstacles.indexOf(o);
        if (i >= 0) obstacles.splice(i, 1);
      }
      for (const { visibility, collider, disabled } of originals) {
        visibility.forEach(([o, v]) => (o.visible = v));
        if (collider) collider.disabled = disabled;
      }
    },
  };
}
