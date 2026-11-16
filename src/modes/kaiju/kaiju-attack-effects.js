import { drawWalkerAttack } from './kaiju-walker-effects.js';
import { drawKaijuThreat } from './kaiju-threats.js';
import { shockwaveRadius, shockwaveHalfWidth } from './kaiju-shockwaves.js';
import { orientKaijuWarning } from './kaiju-telegraphs.js';
import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';
import { attackBeat } from './kaiju-choreography.js';
const clamp = (v) => Math.max(0, Math.min(1, v));
const translucent = (color, opacity) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
const defaultTools = { THREE, material, mesh };
function createBeam(group, a, b, radius, mat, tools) {
  const { THREE, mesh } = tools;
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b),
    delta = end.clone().sub(start);
  const m = mesh(new THREE.CylinderGeometry(radius, radius * 0.8, delta.length(), 8), mat, group);
  m.position.copy(start.add(end).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return m;
}
// Physical attack objects use the exact warning deadline used by damage. No damage disks.
export function drawKaijuAttack(s, h, parent, tools = defaultTools) {
  const { THREE, mesh, material } = tools;
  const beam = (group, a, b, radius, mat) => createBeam(group, a, b, radius, mat, tools);
  drawKaijuThreat(s, h, parent, tools);
  if (drawWalkerAttack(s, h, parent, tools)) return;
  const beat = attackBeat(h),
    active = beat.active;
  const name = h.attackName || s.attack?.name || 'shockwave';
  const from = [s.boss.x, Math.min(24, s.beast.height * 0.72), s.boss.z + s.beast.bodyRadius * 0.7];
  const goal = h.end ? [h.end.x, 0.7, h.end.z] : [h.x, 0.5, h.z];
  const travel = clamp((h.age / Math.max(0.001, h.warning) - 0.25) / 0.75);
  const projectiles =
    h.falling || h.acid || h.mud || ['rock', 'debris', 'collapse', 'boulder-roar'].includes(name);
  if (projectiles) {
    const falling = h.falling && name !== 'rock';
    const start = falling ? [h.x, 34, h.z] : from;
    const color = h.egg ? '#d8c69b' : h.acid ? '#9bc85a' : h.mud ? '#796044' : s.beast.ground;
    if (!active) {
      const p = start.map((v, i) => v + (goal[i] - v) * travel);
      if (!falling) p[1] += Math.sin(travel * Math.PI) * 8;
      const rock = mesh(
        h.egg
          ? new THREE.SphereGeometry(1.1, 12, 8)
          : h.acid
            ? new THREE.SphereGeometry(0.75, 10, 8)
            : new THREE.DodecahedronGeometry(Math.max(0.9, h.radius * 0.5)),
        material(color),
        parent,
        ...p
      );
      if (h.egg) rock.scale.set(0.8, 1.3, 0.8);
      rock.rotation.set(h.age * 3, h.id, h.age * 2);
      // A small moving shadow communicates a falling object's arrival without an attack circle.
      for (let i = 0; i < 3; i++) {
        const shard = mesh(
          new THREE.DodecahedronGeometry(0.15 + i * 0.06),
          material(color),
          parent,
          p[0] + Math.sin(i * 2) * 0.6,
          p[1] + 1 + i,
          p[2] - i * 0.4
        );
        shard.rotation.x = h.age * 6;
      }
    } else if (h.acid) {
      const pool = mesh(
        new THREE.SphereGeometry(1, 12, 8),
        translucent(color, 0.65),
        parent,
        h.x,
        0.13,
        h.z
      );
      pool.scale.set(h.radius, 0.14, h.radius);
      for (let i = 0; i < 5; i++)
        mesh(
          new THREE.SphereGeometry(0.3, 8, 6),
          translucent('#c6dd85', 0.35),
          parent,
          h.x + Math.sin(i * 2) * h.radius * 0.6,
          0.5 + ((h.age + i) % 1.5),
          h.z + Math.cos(i * 2) * h.radius * 0.6
        );
    } else
      for (let i = 0; i < 6; i++) {
        const t = clamp((h.age - h.warning) / 0.5),
          angle = i * 2.4;
        const stone = mesh(
          new THREE.DodecahedronGeometry(0.35 + (i % 2) * 0.35),
          material(color),
          parent,
          h.x + Math.sin(angle) * h.radius * t,
          0.3 + Math.sin(t * Math.PI) * 2,
          h.z + Math.cos(angle) * h.radius * t
        );
        stone.rotation.set(t * 3, i, t * 5);
      }
    return;
  }
  if (h.shape === 'line') {
    const start = [h.x, 0.6, h.z],
      end = [h.end.x, 0.6, h.end.z];
    if (h.web || h.tongue || h.tentacle) {
      const p = clamp(h.age / h.warning),
        extension = active ? 1 : p * p;
      const tip = start.map((v, i) => v + (end[i] - v) * extension);
      const raised = (1 - beat.strike) * 6;
      start[1] = h.tongue || h.web ? from[1] : 1;
      tip[1] += raised;
      beam(
        parent,
        start,
        tip,
        h.tentacle ? 0.65 : h.tongue ? 0.4 : 0.14,
        material(h.web ? '#e2ddcc' : h.tongue ? '#b16e78' : s.beast.color)
      );
    } else if (h.timber) {
      // The attached tree club is animated by the hand; splinters mark the actual ground contact.
      if (active)
        for (let i = 0; i < 7; i++) {
          const t = i / 6;
          beam(
            parent,
            [h.x + (h.end.x - h.x) * t - 1, 0.15, h.z + (h.end.z - h.z) * t],
            [h.x + (h.end.x - h.x) * t + 1, 0.6, h.z + (h.end.z - h.z) * t + 1],
            0.12,
            material('#a27a4c')
          );
        }
    } else if (h.water || name === 'blizzard') {
      const length = Math.hypot(h.end.x - h.x, h.end.z - h.z),
        middle = [(h.x + h.end.x) / 2, 1, (h.z + h.end.z) / 2];
      const wave = mesh(
        new THREE.BoxGeometry(length, active ? 2 : 0.5 + beat.wind, h.radius * 2),
        translucent(h.water ? '#a4dfed' : '#dcebf0', active ? 0.6 : 0.22),
        parent,
        ...middle
      );
      wave.rotation.y = -Math.atan2(h.end.z - h.z, h.end.x - h.x);
      wave.position.y += Math.sin(h.age * 9) * 0.2;
    } else if (h.ion) {
      if (active)
        beam(
          parent,
          from,
          end,
          0.18,
          material('#ffe6a0', { emissive: '#ff9c31', emissiveIntensity: 2 })
        );
      else
        mesh(
          new THREE.SphereGeometry(0.5 + beat.wind, 12, 8),
          material('#ffc671', { emissive: '#ff9c31' }),
          parent,
          ...from
        );
    } else if (active) impactDust(s, h, parent, tools);
    return;
  }
  if (h.conductor) {
    if (active)
      for (let i = 0; i < 7; i++)
        beam(
          parent,
          [h.x + Math.sin(i * 7) * 0.7, i * 5, h.z],
          [h.x + Math.sin((i + 1) * 7) * 0.7, (i + 1) * 5, h.z],
          0.15,
          material('#bdedff', { emissive: '#8adfff', emissiveIntensity: 2 })
        );
    else
      mesh(
        new THREE.SphereGeometry(1 + beat.wind, 12, 8),
        translucent('#a9daed', 0.5),
        parent,
        h.x,
        30,
        h.z
      );
    return;
  }
  if (h.gravity) {
    const vortex = mesh(
      new THREE.TorusGeometry(Math.max(1, h.radius * (1 - beat.wind * 0.6)), 0.35, 8, 32),
      translucent('#b68cdd', 0.65),
      parent,
      h.x,
      0.7,
      h.z
    );
    vortex.rotation.set(Math.PI / 2 + Math.sin(h.age) * 0.1, 0, h.age * 3);
    for (let i = 0; i < 5; i++)
      mesh(
        new THREE.DodecahedronGeometry(0.35),
        material(s.beast.ground),
        parent,
        h.x + Math.sin(h.age * 3 + i) * 3,
        1 + i * 0.4,
        h.z + Math.cos(h.age * 3 + i) * 3
      );
    return;
  }
  if (h.travellingWave) {
    drawTravellingWave(h, parent, tools);
    return;
  }
  if (
    h.shape === 'ring' ||
    (h.shape === 'cone' && ['royal-screech', 'roar', 'sonic-hiss'].includes(name))
  ) {
    const radius = active ? h.radius : Math.max(1, (h.inner || h.radius * 0.25) * beat.wind);
    const energy = [
      'royal-screech',
      'sith-pulse',
      'ion-bloom',
      'sonic-hiss',
      'roar',
      'pull',
    ].includes(name);
    const color = energy ? '#b6a3e7' : s.beast.ground;
    const wave = mesh(
      new THREE.TorusGeometry(
        radius,
        active ? 0.5 : 0.18,
        8,
        64,
        h.shape === 'cone' ? h.spread * 2 : Math.PI * 2
      ),
      translucent(color, active ? 0.85 : 0.35),
      parent,
      h.x,
      active ? 0.6 : 0.3,
      h.z
    );
    wave.rotation.x = Math.PI / 2;
    if (h.shape === 'cone') {
      wave.geometry.rotateZ(-h.spread);
      orientKaijuWarning(wave, h);
    }
    if (energy && h.shape === 'cone') {
      for (let i = 0; i < 4; i++) {
        const fraction = active
          ? 1 - i * 0.12
          : Math.max(0.04, Math.min(1, h.age / h.warning)) * (1 - i * 0.12);
        const sound = mesh(
          new THREE.TorusGeometry(
            Math.max(0.2, h.radius * fraction),
            0.13 + i * 0.035,
            6,
            80,
            h.spread * 2
          ),
          translucent(active ? '#ffddbb' : '#f6ce85', 0.75 - i * 0.12),
          parent,
          h.x,
          1.2 + Math.min(16, s.beast.height * 0.65) * (1 - fraction) + i * 0.8,
          h.z
        );
        // Build each visible sound arc with the same world bearing as the danger fan.
        const a = sound.geometry.attributes.position;
        for (let v = 0; v < a.count; v++) {
          const x = a.getX(v),
            y = a.getY(v),
            z = a.getZ(v),
            start = h.angle - h.spread;
          a.setXYZ(
            v,
            Math.sin(start) * x + Math.cos(start) * y,
            z,
            Math.cos(start) * x - Math.sin(start) * y
          );
        }
        a.needsUpdate = true;
        sound.geometry.computeBoundingSphere();
        sound.name = 'sonic-wavefront';
      }
    }
    if (active)
      for (let i = 0; i < 18; i++) {
        const angle =
          h.shape === 'cone'
            ? h.angle - h.spread + (i / 17) * h.spread * 2
            : (i * Math.PI * 2) / 18;
        const r = (h.inner || 1) + ((i * 0.618) % 1) * (h.radius - (h.inner || 1));
        mesh(
          new THREE.DodecahedronGeometry(0.4, 0),
          translucent(color, 0.65),
          parent,
          h.x + Math.sin(angle) * r,
          0.4 + Math.sin(i + h.age * 15) * 0.3,
          h.z + Math.cos(angle) * r
        );
      }
    return;
  }
  if (active) impactDust(s, h, parent, tools);
}
function impactDust(s, h, parent, tools = defaultTools) {
  const { THREE, mesh } = tools;
  const fraction = clamp((h.age - h.warning) / Math.max(0.01, h.duration));
  const x = h.end ? (h.x + h.end.x) / 2 : h.x,
    z = h.end ? (h.z + h.end.z) / 2 : h.z;
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.4,
      r = fraction * h.radius;
    const puff = mesh(
      new THREE.DodecahedronGeometry(0.5 + fraction),
      translucent(s.beast.ground, 0.55 * (1 - fraction)),
      parent,
      x + Math.sin(angle) * r,
      0.2 + Math.sin(fraction * Math.PI) * 1.8,
      z + Math.cos(angle) * r
    );
    puff.scale.y = 0.7;
  }
}

function drawTravellingWave(h, parent, tools = defaultTools) {
  const { THREE, mesh } = tools;
  const active = h.age >= h.warning;
  const wind = clamp(h.age / h.warning);
  const radius = active ? Math.max(0.08, shockwaveRadius(h)) : 0.8 + wind * 0.35;
  // A dark silhouette remains readable on snow; the warm crest stands out on dark rock.
  const layers = active
    ? [
        [0, shockwaveHalfWidth, '#302a36', 0.85, 0.18],
        [0, 0.29, '#ffb534', 1, 0.42],
        [0, 0.1, '#fff3c0', 1, 0.65],
        [-0.9, 0.25, '#ffcb62', 0.25, 0.18],
      ]
    : [[0, 0.12 + wind * 0.1, '#ffbd46', 0.45 + wind * 0.45, 0.25]];
  for (const [offset, width, color, opacity, height] of layers) {
    if (radius + offset < 0.08) continue;
    const wave = mesh(
      new THREE.TorusGeometry(radius + offset, width, 8, 128),
      translucent(color, opacity),
      parent,
      h.x,
      height,
      h.z
    );
    wave.rotation.x = Math.PI / 2;
    wave.scale.z = 0.5;
    wave.name = offset === 0 && width === 0.29 ? 'shockwave-crest' : 'shockwave-trail';
  }
}
