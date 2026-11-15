import { createTrailPaths } from '../../world/layouts/trail-path.js';
import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';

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
  const enabled = chapter === 'story-hunter-1' || chapter === 'hunt' || api.storyTrail === true;
  const patrols = chapter === 'story-hunter-1';
  const style = api.trail || null,
    legs = style?.legs === 4 ? 4 : 2,
    scale = style ? Math.max(1, Math.min(3, style.scale || 1)) : 1;
  const root = new THREE.Group();
  root.name = 'hunter-trail';
  let clock = 0,
    sentries = [];
  const tracks = [],
    beams = [];
  const clues = api.findings || [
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
  const trackMat = material(style?.color || '#d2d0ac', { roughness: 1 });
  if (enabled) {
    scene.add(root);
    const paths = createTrailPaths((x, z) => api.safe(new THREE.Vector3(x, 0, z)));
    for (let i = 0; i < relays.length; i++) {
      let footprintGeometry;
      if (style) {
        const paw = new THREE.Shape();
        paw.moveTo(-0.22, -0.5);
        paw.quadraticCurveTo(-0.44, -0.5, -0.43, -0.22);
        paw.quadraticCurveTo(-0.45, 0, -0.3, 0.1);
        paw.lineTo(-0.48, 0.3);
        paw.quadraticCurveTo(-0.55, 0.52, -0.4, 0.55);
        paw.quadraticCurveTo(-0.25, 0.55, -0.22, 0.35);
        paw.lineTo(-0.16, 0.18);
        paw.lineTo(-0.16, 0.5);
        paw.quadraticCurveTo(-0.14, 0.7, 0, 0.67);
        paw.quadraticCurveTo(0.16, 0.68, 0.16, 0.48);
        paw.lineTo(0.16, 0.18);
        paw.lineTo(0.24, 0.35);
        paw.quadraticCurveTo(0.28, 0.58, 0.43, 0.53);
        paw.quadraticCurveTo(0.58, 0.5, 0.48, 0.3);
        paw.lineTo(0.3, 0.05);
        paw.quadraticCurveTo(0.45, -0.1, 0.4, -0.3);
        paw.quadraticCurveTo(0.37, -0.5, 0.22, -0.5);
        paw.closePath();
        footprintGeometry = new THREE.ShapeGeometry(paw, 5);
        footprintGeometry.rotateX(-Math.PI / 2);
      } else footprintGeometry = new THREE.BoxGeometry(1, 0.025, 1);
      const prints = new THREE.InstancedMesh(
        footprintGeometry,
        trackMat,
        90 * (legs + (style?.drag ? 1 : 0))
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
      const first = paths.route(at, flank),
        second = paths.route(flank, to);
      const path = first && second ? [...first, ...second.slice(1)] : paths.route(at, to) || [];
      let count = 0,
        until = style ? 2.5 : 1.5;
      for (let n = 1; n < path.length && count < 90; n++) {
        const from = new THREE.Vector3(path[n - 1].x, 0, path[n - 1].z),
          target = new THREE.Vector3(path[n].x, 0, path[n].z);
        const direction = target.clone().sub(from),
          distance = direction.length();
        if (distance < 0.01) continue;
        direction.normalize();
        for (; until <= distance && count < 90; until += style ? 2.5 : 1.5) {
          const next = from.clone().addScaledVector(direction, until);
          const yaw = Math.atan2(-direction.x, -direction.z);
          for (let leg = 0; leg < legs; leg++) {
            const side = leg % 2 ? 1 : -1;
            const offset = new THREE.Vector3(
              side * (style ? 0.4 : 0.19) * scale,
              0.025,
              style && legs === 4 ? (leg < 2 ? -0.65 : 0.65) * scale : side * 0.22 * scale
            ).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
            stamp.position.copy(next).add(offset);
            stamp.rotation.y = yaw;
            stamp.scale.set((style ? 0.4 : 0.15) * scale, 1, (style ? 0.8 : 0.4) * scale);
            stamp.updateMatrix();
            prints.setMatrixAt(prints.count++, stamp.matrix);
          }
          if (style?.drag) {
            stamp.position.copy(next);
            stamp.position.y += 0.02;
            stamp.rotation.y = yaw;
            stamp.scale.set(0.2 * scale, 1, 2.8);
            stamp.updateMatrix();
            prints.setMatrixAt(prints.count++, stamp.matrix);
          }
          count++;
        }
        until -= distance;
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
    for (let i = 0; i < (patrols ? 6 : 0); i++) {
      const beam = mesh(geometry, amber, root);
      beam.visible = false;
      beam.castShadow = beam.receiveShadow = false;
      beams.push(beam);
    }
    if (!patrols) geometry.dispose();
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
      if (patrols)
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
    watching: (e) => patrols && e.variant === 'trail-commando' && !e.trailAlerted && !e.dead,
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
