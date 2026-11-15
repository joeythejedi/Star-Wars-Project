import { THREE } from '../../world/geometry/frontlines-primitives.js';
import { consolidateRig } from '../../characters/models/frontlines-models.js';
export function buildSpaceSite(kind = 'relay') {
  const root = new THREE.Group(),
    hull = new THREE.MeshStandardMaterial({ color: '#97a8ae', metalness: 0.5, roughness: 0.65 }),
    trim = new THREE.MeshStandardMaterial({
      color: kind === 'transport' ? '#995643' : '#637b95',
      metalness: 0.35,
      roughness: 0.65,
    }),
    glow = new THREE.MeshBasicMaterial({ color: kind === 'pod' ? '#8ae1ff' : '#e3c887' });
  const part = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    root.add(o);
    return o;
  };
  const box = (w, h, d, x = 0, y = 0, z = 0, m = hull) =>
    part(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  if (kind === 'relay' || kind === 'station') {
    box(7, 4, 7);
    part(new THREE.CylinderGeometry(1.3, 2, 9, 10), trim, 0, 5, 0);
    const dish = part(
      new THREE.SphereGeometry(3.5, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hull,
      0,
      9,
      0
    );
    dish.rotation.x = 0.5;
    for (const sign of [-1, 1]) {
      box(9, 0.3, 6, sign * 8, 0, 0, trim);
      for (let i = 0; i < 5; i++) box(0.12, 0.04, 5, sign * (4 + i * 1.6), 0.2, 0, glow);
    }
    if (kind === 'station') root.scale.setScalar(1.5);
  } else if (kind === 'transport') {
    box(8, 5, 17);
    box(6, 3, 5, 0, 2, -10, trim);
    for (const side of [-1, 1]) {
      box(4, 6, 12, side * 5, 0, 1, trim);
      part(new THREE.CircleGeometry(1.2, 10), glow, side * 4, 0, 9);
    }
    for (let z = -5; z < 8; z += 4) box(8.2, 0.25, 0.4, 0, 2.6, z, glow);
  } else if (kind === 'pod') {
    const pod = part(new THREE.CapsuleGeometry(1.2, 3, 5, 12), hull);
    pod.rotation.z = Math.PI / 2;
    for (const x of [-1, 0, 1])
      part(new THREE.TorusGeometry(1.24, 0.12, 5, 12), glow, x, 0, 0).rotation.y = Math.PI / 2;
    const beacon = part(new THREE.OctahedronGeometry(1, 0), glow, 0, 4, 0);
    beacon.name = 'PodBeacon';
    beacon.userData.dynamic = true;
  }
  root.name = 'SpaceSite_' + kind;
  consolidateRig(root);
  return root;
}
export function createSpacePowerArt(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const surface = new THREE.MeshBasicMaterial({
    color: '#90ddff',
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    toneMapped: false,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008, 6, 64), surface);
  root.add(ring);
  ring.rotation.x = Math.PI / 2;
  const crosses = Array.from({ length: 5 }, (_, i) => {
    const group = new THREE.Group();
    root.add(group);
    for (const [x, y] of [
      [1, 0.25],
      [0.25, 1],
    ])
      group.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(x, y, 0.15),
          new THREE.MeshBasicMaterial({
            color: '#a5ffc3',
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
          })
        )
      );
    return group;
  });
  const buzz = new THREE.Group();
  scene.add(buzz);
  const bugMetal = new THREE.MeshStandardMaterial({
      color: '#788890',
      metalness: 0.6,
      roughness: 0.5,
    }),
    bugLight = new THREE.MeshBasicMaterial({ color: '#f8cc79' });
  for (let i = 0; i < 6; i++) {
    const bug = new THREE.Group();
    bug.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), bugMetal));
    for (let blade = 0; blade < 3; blade++) {
      const saw = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 4, 8), bugLight);
      const a = (blade * Math.PI * 2) / 3;
      saw.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0);
      bug.add(saw);
    }
    buzz.add(bug);
  }
  return {
    update(s) {
      const power = s.power;
      root.position.set(s.player.x, s.player.y, s.player.z);
      root.visible = !!power;
      const ion = power?.kind === 'ion',
        repair = power?.kind === 'repair';
      surface.color.set(repair ? '#98ffc6' : power?.kind === 'overdrive' ? '#ffcc75' : '#91cfff');
      ring.visible = ion || power?.kind === 'overdrive';
      const scale = ion
        ? 2 + (1 - power.remaining) * 88
        : power?.kind === 'overdrive'
          ? 5 + Math.sin(s.time * 12) * 0.2
          : 6;
      ring.scale.setScalar(Math.max(0.1, scale));
      surface.opacity = ion ? Math.max(0, power.remaining) * 0.7 : 0.55;
      crosses.forEach((c, i) => {
        c.visible = repair;
        const a = s.time * 2 + (i * Math.PI * 2) / 5;
        c.position.set(Math.cos(a) * 5, Math.sin(a * 2) * 2, Math.sin(a) * 5);
      });
      const t = s.buzz && [...s.targets, ...s.enemies].find((t) => t.id === s.buzz.id && !t.dead);
      buzz.visible = !!t;
      if (t) {
        buzz.position.set(t.x, t.y, t.z);
        buzz.children.forEach((b, i) => {
          const a = s.time * 5 + (i * Math.PI) / 3;
          b.position.set(Math.cos(a) * 4, Math.sin(a * 1.7) * 3, Math.sin(a) * 4);
          b.rotation.set(a, a, a);
        });
      }
    },
    root,
    buzz,
  };
}
