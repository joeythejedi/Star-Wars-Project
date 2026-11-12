import { THREE, material, mesh } from './frontlines-primitives.js';

export function inSearchCone(eye, yaw, target, clear) {
  const dx = target.x - eye.x,
    dz = target.z - eye.z,
    d = Math.hypot(dx, dz);
  return (
    Math.abs((target.y || 0) - (eye.y || 0)) < 3 &&
    d <= 14 &&
    (d < 2.2 || (dx * -Math.sin(yaw) + dz * -Math.cos(yaw)) / d > Math.cos(Math.PI / 7)) &&
    clear(eye, target)
  );
}

// This authored solo encounter never replaces the required blue navigation marker.
export function createHunterTracking(scene, relays, chapter, api) {
  const enabled = chapter === 'story-hunter-1';
  const root = new THREE.Group();
  root.name = 'hunter-trail';
  let clock = 0,
    sentries = [];
  const tracks = [],
    beams = [];
  const clues = [
    'SCOUT BEACON · the patrol turned east',
    'SUPPLY HARNESS · the scouts were taken north',
    'TRANSMITTER · evacuation coordinates recovered',
  ];
  const amber = new THREE.MeshBasicMaterial({
    color: '#edbd64',
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const trackMat = material('#d2d0ac', { roughness: 1 });
  if (enabled) {
    scene.add(root);
    for (let i = 0; i < relays.length; i++) {
      const prints = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.15, 0.025, 0.4),
        trackMat,
        182
      );
      prints.name = `scout-tracks-${i}`;
      prints.count = 0;
      prints.frustumCulled = false;
      root.add(prints);
      tracks.push({ root: prints, relay: relays[i] });
      const stamp = new THREE.Object3D();
      const to = relays[i].group.position.clone();
      let at = i ? relays[i - 1].group.position.clone() : (api.start || api.player()).clone();
      // Navigate an outside waypoint before the clue; tracks cannot pass through cover.
      const flank = to.clone().add(new THREE.Vector3(i === 1 ? 9 : -9, 0, 2));
      const points = [flank, to];
      let count = 0;
      for (const goal of points)
        for (let n = 0; n < 180 && count < 90 && at.distanceTo(goal) > 2; n++) {
          const direction = api.direction(at, goal);
          if (direction.lengthSq() < 0.01) break;
          const next = at.clone().add(direction.normalize().multiplyScalar(1.5));
          if (!api.safe(next)) break;
          const yaw = Math.atan2(-direction.x, -direction.z);
          for (const side of [-1, 1]) {
            const offset = new THREE.Vector3(side * 0.19, 0.025, side * 0.22).applyAxisAngle(
              new THREE.Vector3(0, 1, 0),
              yaw
            );
            stamp.position.copy(next).add(offset);
            stamp.rotation.y = yaw;
            stamp.updateMatrix();
            prints.setMatrixAt(prints.count++, stamp.matrix);
          }
          at = next;
          if (++count >= 90) break;
        }
    }
    const vertices = [0, 0, 0];
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 7 + (i * Math.PI) / 35;
      vertices.push(Math.sin(a) * 14, -1.25, -Math.cos(a) * 14);
    }
    const indices = [];
    for (let i = 1; i <= 10; i++) indices.push(0, i, i + 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    for (let i = 0; i < 6; i++) {
      const beam = mesh(geometry, amber, root);
      beam.visible = false;
      beam.castShadow = beam.receiveShadow = false;
      beams.push(beam);
    }
    root.traverse((o) => {
      o.userData.noCombatCollision = true;
      o.userData.noMovementCollision = true;
    });
  }
  function alert(s) {
    if (s.trailAlerted || s.dead) return;
    s.trailAlerted = true;
    s.cooldown = 1.2;
    s.stun = 0;
    api.notice('PATROL ALERTED · BREAK SIGHT OR FIGHT THROUGH');
  }
  function bind() {
    sentries = api
      .enemies()
      .filter((e) => e.variant === 'trail-commando' && !e.dead)
      .slice(0, 6);
    for (const s of sentries) if (!Number.isFinite(s.trailYaw)) s.trailYaw = Math.PI;
  }
  return {
    enabled,
    reset() {
      if (!enabled) return;
      clock = 0;
      for (const relay of relays)
        for (const side of [-1, 1]) {
          const at = relay.group.position;
          const e = api.spawn(at.x + side * 3, at.z + 4, 'trail-commando');
          e.trailAlerted = false;
          e.trailYaw = Math.PI;
          e.root.rotation.y = e.trailYaw;
        }
      bind();
    },
    restored() {
      if (enabled) {
        clock = 0;
        bind();
      }
    },
    watching: (e) => enabled && e.variant === 'trail-commando' && !e.trailAlerted && !e.dead,
    noise(at) {
      if (enabled) for (const s of sentries) if (s.root.position.distanceTo(at) < 30) alert(s);
    },
    clue(relay) {
      if (enabled) api.notice(clues[relays.indexOf(relay)] || 'TRAIL CONFIRMED');
    },
    update(dt) {
      if (!enabled || dt <= 0) return;
      clock += dt;
      for (const t of tracks) t.root.visible = t.relay.active;
      sentries.forEach((s, i) => {
        const beam = beams[i];
        if (!s.dead && !s.trailAlerted) {
          s.root.rotation.y = s.trailYaw + Math.sin(clock * 0.55 + i) * 0.3;
          if (
            s.hp < s.maxHp ||
            inSearchCone(s.root.position, s.root.rotation.y, api.player(), api.clear)
          )
            alert(s);
        }
        beam.visible = !s.dead && !s.trailAlerted;
        beam.position.copy(s.root.position).add(new THREE.Vector3(0, 1.3, 0));
        beam.rotation.y = s.root.rotation.y;
      });
      for (let i = sentries.length; i < beams.length; i++) beams[i].visible = false;
    },
    dispose() {
      root.removeFromParent();
      const geometries = new Set();
      root.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
      });
      for (const g of geometries) g.dispose();
      amber.dispose();
      trackMat.dispose();
    },
  };
}
