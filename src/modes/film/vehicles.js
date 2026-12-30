import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { extraCount } from './crowd-cues.js';

// Vehicles and scenery live on the set, outside the named actor budget.
export function setObjects(scene, setting) {
  const objects = new Map();
  const busy = extraCount(setting) > 0;
  const hull = material('#bac0bd', { metalness: 0.42 }),
    steel = material('#506173', { metalness: 0.46 });
  const trim = material('#272c39'),
    glass = material('#103149', { metalness: 0.57, roughness: 0.13 });
  const accent = material('#b94724'),
    cargo = material('#ad7747');
  const cyan = new THREE.MeshBasicMaterial({ color: '#72eeff' });
  const orange = new THREE.MeshBasicMaterial({ color: '#ff8444' });
  const rubber = material('#181c29');
  function build(kind) {
    const g = new THREE.Group();
    g.name = kind;
    objects.set(kind, g);
    scene.add(g);
    if (['Freighter', 'Starfighter', 'Shuttle', 'Speeder'].includes(kind)) {
      const shadow = mesh(
        new THREE.CircleGeometry(1, 24),
        new THREE.MeshBasicMaterial({
          color: '#101426',
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
        }),
        scene
      );
      shadow.rotation.x = -Math.PI / 2;
      g.userData.shadow = shadow;
    }
    const panel = (m, x, y, z, w, h, d) => box(g, m, [w, h, d], [x, y, z]);
    const drum = (m, x, y, z, r, h) => mesh(new THREE.CylinderGeometry(r, r, h, 16), m, g, x, y, z);
    const pod = (m, x, y, z, w, h, d) => {
      const o = mesh(new THREE.SphereGeometry(1, 20, 12), m, g, x, y, z);
      o.scale.set(w, h, d);
      return o;
    };
    const crate = (x, y, z, m) => {
      panel(m, x, y, z, 0.87, 0.81, 0.86);
      for (const s of [-1, 1]) {
        panel(trim, x + s * 0.33, y, z, 0.076, 0.86, 0.9);
        panel(steel, x, y + s * 0.36, z, 0.93, 0.072, 0.93);
      }
      panel(rubber, x, y, z + 0.44, 0.39, 0.18, 0.026);
      panel(cyan, x - 0.067, y, z + 0.463, 0.18, 0.047, 0.017);
    };
    const nozzle = (x, y, z, r) => {
      drum(steel, x, y, z, r, r * 4.8).rotation.x = Math.PI / 2;
      for (const side of [-1, 1]) {
        drum(trim, x, y, z + side * r * 2.25, r * 1.07, r * 0.48).rotation.x = Math.PI / 2;
        drum(side > 0 ? glass : cyan, x, y, z + side * r * 2.52, r * 0.8, r * 0.12).rotation.x =
          Math.PI / 2;
      }
      panel(cyan, x, y + r, z, r * 0.29, 0.05, 2.2 * r);
    };
    switch (kind) {
      case 'Cargo crates':
        g.position.set(2.66, 0, -1.55);
        crate(0, 0.43, 0, cargo);
        crate(-0.91, 0.43, 0.13, steel);
        crate(-0.1, 1.294, 0.05, trim);
        break;
      case 'Fuel drums':
        g.position.set(-2.54, 0, -1.71);
        for (let i = 0; i < 3; i++) {
          const x = i * 0.645,
            z = (i % 2) * -0.32;
          drum(accent, x, 0.52, z, 0.31, 1.04);
          for (const y of [0.06, 0.33, 0.83, 1.01]) drum(trim, x, y, z, 0.326, 0.068);
          drum(hull, x, 0.62, z, 0.315, 0.147);
          drum(steel, x + 0.13, 1.075, z, 0.063, 0.068);
        }
        break;
      case 'Control console':
        g.position.set(1.32, 0, -1.03);
        g.rotation.y = -0.54;
        panel(steel, 0, 0.46, 0, 0.54, 0.92, 0.47);
        panel(trim, 0, 1, 0, 0.97, 0.17, 0.69);
        panel(trim, 0, 1.285, -0.24, 0.88, 0.59, 0.13).rotation.x = -0.19;
        panel(glass, 0, 1.29, -0.175, 0.79, 0.47, 0.04).rotation.x = -0.19;
        for (let i = 0; i < 6; i++) {
          panel(
            i === 2 ? orange : cyan,
            -0.14 + i * 0.018,
            1.43 - i * 0.052,
            -0.174 + i * 0.012,
            0.37 + i * 0.04,
            0.016,
            0.01
          );
          panel(i % 3 ? cyan : orange, i * 0.116 - 0.3, 1.1, 0.15, 0.09, 0.032, 0.076);
        }
        break;
      case 'Beacon':
        g.position.set(-3.12, 0, -1.23);
        drum(steel, 0, 0.41, 0, 0.19, 0.82);
        drum(trim, 0, 1.5, 0, 0.055, 1.65);
        for (const s of [-1, 1])
          panel(steel, s * 0.18, 0.33, 0, 0.085, 0.69, 0.08).rotation.z = s * 0.49;
        drum(hull, 0, 2.14, 0, 0.16, 0.61);
        drum(orange, 0, 2.46, 0, 0.139, 0.23);
        g.userData.signal = pod(orange, 0, 2.59, 0, 0.114, 0.114, 0.114);
        break;
      case 'Supply rack':
        g.position.set(3.24, 0, -2.37);
        for (const side of [-1, 1]) panel(steel, side * 0.68, 0.95, 0, 0.082, 1.9, 0.55);
        for (let i = 0; i < 3; i++) {
          panel(trim, 0, 0.19 + i * 0.67, 0, 1.43, 0.071, 0.55);
          for (let j = 0; j < 4; j++) {
            const x = j * 0.32 - 0.48,
              y = i * 0.67 + 0.42;
            drum((i + j) % 2 ? hull : cargo, x, y, 0, 0.13, 0.38);
            drum(steel, x, y + 0.202, 0, 0.072, 0.065);
          }
        }
        break;
      case 'Speeder':
        pod(accent, 0, 0.52, 0, 1.65, 0.28, 0.79);
        pod(steel, 0, 0.41, 0, 1.62, 0.2, 0.81);
        pod(glass, -0.33, 0.73, 0, 0.73, 0.375, 0.56);
        for (const s of [-1, 1]) {
          const engine = drum(trim, -0.83, 0.66, s * 0.65, 0.213, 1.18);
          engine.rotation.z = Math.PI / 2;
          drum(cyan, -1.44, 0.66, s * 0.65, 0.158, 0.053).rotation.z = Math.PI / 2;
          panel(orange, 1.5, 0.56, s * 0.24, 0.09, 0.102, 0.27);
        }
        break;
      default: {
        const fighter = kind === 'Starfighter',
          freight = kind === 'Freighter';
        const w = fighter ? 0.5 : freight ? 1.23 : 0.91;
        pod(hull, 0, 0.92, 0.15, w, 0.58, fighter ? 2.62 : 2.35);
        pod(glass, 0, 1.33, 0.79, w * 0.79, 0.478, 1.15);
        panel(steel, 0, 1.63, 0.61, 0.105, 0.241, 1.78).rotation.x = 0.17;
        panel(trim, 0, 0.83, -0.79, w * 1.81, 0.84, 2.51);
        for (const s of [-1, 1]) {
          const span = fighter ? 2.69 : freight ? 1.14 : 2.16;
          const x = s * (w + span * 0.36);
          const wing = panel(freight ? steel : hull, x, 0.89, -0.39, span, 0.172, 1.38);
          wing.rotation.z = s * (fighter ? 0.09 : freight ? 0 : 0.26);
          wing.rotation.y = s * 0.29;
          nozzle(s * (w + span * 0.63), freight ? 1.19 : 1.01, -0.94, freight ? 0.52 : 0.326);
          panel(accent, s * w * 0.68, 1.12, 0.77, 0.23, 0.128, 1.62);
          panel(orange, s * w * 0.48, 0.823, 2.2, 0.182, 0.095, 0.193);
          panel(steel, s * w * 0.75, 0.325, 0.34, 0.16, 0.646, 0.17);
          panel(rubber, s * w * 0.75, 0.068, 0.34, 0.33, 0.126, 0.57);
          if (freight) {
            for (let j = 0; j < 3; j++)
              crate(s * 1.21, 0.672, 1.08 - j * 0.93, j % 2 ? steel : cargo);
          } else {
            panel(
              accent,
              s * w * 0.74,
              1.52,
              -1.32,
              0.122,
              fighter ? 0.88 : 1.46,
              0.83
            ).rotation.z = -s * 0.31;
            if (fighter) panel(trim, s * 2.45, 1.02, 0.52, 0.095, 0.097, 2.94);
          }
        }
      }
    }
    return g;
  }
  return (time, shot) => {
    for (const obj of objects.values()) {
      obj.visible = false;
      if (obj.userData.shadow) obj.userData.shadow.visible = false;
    }
    const state = shot?.dressing;
    if (!state) return;
    for (const kind of state.props) {
      const prop = objects.get(kind) || build(kind);
      prop.visible = true;
      if (prop.userData.signal) prop.userData.signal.visible = Math.sin(time * 5) > 0;
    }
    if (!state.craft) return;
    const ship = objects.get(state.craft) || build(state.craft);
    const small = state.craft === 'Speeder';
    const pass = state.movement === 'Fly past';
    const t = THREE.MathUtils.clamp((time - shot.start) / shot.contentLength, 0, 1);
    const altitude =
      state.movement === 'Land'
        ? 1 - THREE.MathUtils.smoothstep(t, 0, 0.86)
        : state.movement === 'Take off'
          ? THREE.MathUtils.smoothstep(t, 0.1, 1)
          : 0;
    const side = state.side === 'Right' ? 1 : -1;
    const distance = busy ? 9 : small ? 3.25 : 4.83;
    ship.visible = true;
    ship.rotation.set(
      -altitude * 0.22,
      pass ? (small ? 0 : 1.57) : side * (small ? 0.32 : 1.01),
      pass ? 0.08 : 0
    );
    ship.position.set(
      pass ? t * 28 - 14 : side * (2.14 + altitude * 4),
      pass ? (small ? 0.12 : 2.97) : altitude * 6.5 + (small ? 0.05 * Math.sin(time * 2) : 0.01),
      -distance - altitude * 6
    );
    const shadow = ship.userData.shadow;
    if (shadow) {
      shadow.visible = altitude < 0.65 && (!pass || small);
      shadow.position.set(ship.position.x, 0.02, ship.position.z);
      shadow.scale.set(small ? 1.59 : 2.35, small ? 0.68 : 1.47, 1);
      shadow.material.opacity = 0.38 * (1 - altitude);
    }
  };
}
