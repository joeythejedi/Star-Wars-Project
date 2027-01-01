import { THREE as T } from '../../world/geometry/frontlines-primitives.js';
import { sweep } from '../../characters/models/sculpted-forms.js';

// Generate a tileable height/roughness map once per study. Ridged low-frequency
// noise breaks up the repeated scales, fine cuts catch light on painted parts.
function finishMap(hide) {
  const size = 512,
    canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d'),
    pixels = ctx.createImageData(size, size);
  let seed = 143;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = Float32Array.from({ length: size * size }, random);
  const at = (x, y) => (x & 511) + ((y & 511) << 9);
  for (let i = 0; i < noise.length; i++) {
    let value = 0;
    const x = i % size,
      y = i >> 9;
    for (let n = 32; n > 0; n >>= 1) {
      const u = x - (x % n),
        v = y - (y % n);
      const fx = (x - u) / n,
        fy = (y - v) / n;
      const a = noise[at(u, v)] * (1 - fx) + noise[at(u + n, v)] * fx;
      const b = noise[at(u, v + n)] * (1 - fx) + noise[at(u + n, v + n)] * fx;
      value += (a * (1 - fy) + b * fy - 0.5) * Math.sqrt(n);
    }
    const shade = hide
      ? 173 + Math.min(72, Math.abs(value) * 26) + random() * 12
      : 219 + value * 4 + random() * 12;
    pixels.data.fill(shade, i * 4, i * 4 + 3);
    pixels.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  if (!hide) {
    for (let i = 0; i < 1550; i++) {
      const x = random() * size,
        y = random() * size;
      ctx.strokeStyle = i % 3 ? '#221f1d67' : '#ffffffb0';
      ctx.lineWidth = 0.3 + random() * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + random() ** 3 * 19, y + (random() - 0.5) * 5);
      ctx.stroke();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function refineFace({ heads: [head], horns, jaw, surfaces }) {
  const { bone, shade, skin, eye, dark } = surfaces;
  eye.emissiveIntensity = 1.28;
  skin.color.set('#863c26');
  shade.color.set('#532d23');
  bone.color.set('#dec189');
  head.rotation.x = 0.085;
  jaw.lowerJaw.rotation.x = 0.129;
  // Preserve the two detachable horns. Each ring follows the existing
  // tube's own normals, so ribs stay perpendicular through the curve.
  for (const pivot of horns) {
    for (const part of pivot.children) {
      if (part.material !== bone) continue;
      const g = part.geometry;
      const { normal, position, uv } = g.attributes;
      const colors = [];
      for (let i = 0; i < position.count; i++) {
        const t = uv.getX(i);
        const depth =
          (1 - t) *
          (0.035 * Math.cos(t * 17 * Math.PI) + 0.018 * Math.sin(uv.getY(i) * Math.PI * 12));
        for (let j = 0; j < 3; j++) position.array[3 * i + j] += depth * normal.array[3 * i + j];
        const tone = 0.32 + 0.75 * Math.sqrt(t) + depth * 2.1;
        colors.push(tone, tone * (0.81 + t * 0.19), tone * (0.63 + t * 0.37));
      }
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
    }
  }
  for (const part of head.children) {
    if (part.material !== bone) continue;
    const { position } = part.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i);
      const tip = Math.max(0, -y - 0.53);
      position.setY(i, y + tip * (0.22 + 0.37 * Math.cos(x * 15)));
      position.setX(i, x + tip * 0.057 * Math.sin(x * 19));
    }
    part.geometry.computeVertexNormals();
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = 0.267 - i * 0.103;
      sweep(
        head,
        shade,
        [
          [s * 0.907, y, 1.964],
          [s * 1.235, y - 0.039, 1.86],
          [s * 1.676, y + 0.166, 1.528],
          [s * 1.966, y + 0.284, 1.07],
        ],
        0.072,
        0.016,
        16
      );
    }
    sweep(
      head,
      dark,
      [
        [s * 1.046, 0.441, 1.946],
        [s * 1.388, 0.649, 1.911],
        [s * 1.736, 0.867, 1.505],
      ],
      0.066,
      0.08
    );
    for (let i = 0; i < 3; i++) {
      sweep(
        head,
        shade,
        [
          [s * 0.249, 0.437 + i * 0.123, 2.841 - i * 0.193],
          [s * 0.728, 0.4 + i * 0.117, 2.656 - i * 0.199],
          [s * 0.976, 0.212 + i * 0.079, 2.39 - i * 0.212],
        ],
        0.086,
        0.025
      );
    }
    sweep(
      head,
      shade,
      [
        [0, -0.47, 3.156],
        [s * 0.611, -0.427, 3.096],
        [s * 1.072, -0.321, 2.836],
        [s * 1.403, -0.747, 1.816],
      ],
      0.143,
      0.046
    );
    for (let i = 0; i < 4; i++)
      sweep(
        jaw.lowerJaw,
        bone,
        [
          [s * (0.21 + i * 0.254), -0.42, 2.296 - i * 0.086],
          [s * (0.23 + i * 0.254), -0.199, 2.392 - i * 0.093],
          [s * (0.236 + i * 0.254), -0.069 - (i % 2) * 0.122, 2.36 - i * 0.103],
        ],
        0.102,
        0.004
      );
  }
}

// Estimate ambient occlusion once in the display pose. Rasterize a small depth
// buffer from several directions and accumulate visibility at mesh vertices.
// No per-frame shader pass, extra lights or downloads.
function bakeOcclusion(root, size) {
  const n = 192,
    depth = new Float32Array(n * n),
    parts = [];
  const centre = new T.Box3().setFromObject(root).getCenter(new T.Vector3());
  const p = new T.Vector3();
  root.traverseVisible((part) => {
    if (!part.isMesh || part.material.transparent || part.material.emissive?.getHex()) return;
    const g = part.geometry,
      { position, normal } = g.attributes;
    const points = [],
      normals = [],
      total = new Float32Array(position.count),
      shade = total.slice();
    const matrix = new T.Matrix3().getNormalMatrix(part.matrixWorld);
    for (let i = 0; i < position.count; i++) {
      points.push(
        new T.Vector3()
          .fromBufferAttribute(position, i)
          .applyMatrix4(part.matrixWorld)
          .sub(centre)
          .multiplyScalar(n / size)
      );
      normals.push(new T.Vector3().fromBufferAttribute(normal, i).applyMatrix3(matrix).normalize());
    }
    parts.push({
      g,
      points,
      normals,
      total,
      shade,
      projected: new Float32Array(position.count * 3),
    });
    part.material.vertexColors = true;
  });
  const up = new T.Vector3(0, 1, 0);
  for (let sample = 0; sample < 22; sample++) {
    const dir = new T.Vector3().setFromSphericalCoords(
      1,
      Math.acos(1 - (sample + 0.5) / 11),
      sample * 2.39996
    );
    const xAxis = new T.Vector3().crossVectors(up, dir).normalize(),
      yAxis = new T.Vector3().crossVectors(dir, xAxis);
    depth.fill(-Infinity);
    for (const { g, points, projected: a } of parts) {
      for (let i = 0; i < points.length; i++) {
        p.copy(points[i]);
        a[i * 3] = n / 2 + p.dot(xAxis);
        a[i * 3 + 1] = n / 2 + p.dot(yAxis);
        a[i * 3 + 2] = p.dot(dir);
      }
      const index = g.index?.array,
        count = index?.length ?? points.length;
      for (let i = 0; i < count; i += 3) {
        const j = 3 * (index ? index[i] : i),
          k = 3 * (index ? index[i + 1] : i + 1),
          l = 3 * (index ? index[i + 2] : i + 2);
        const x = a[j],
          y = a[j + 1],
          u = a[k] - x,
          v = a[k + 1] - y,
          w = a[l] - x,
          t = a[l + 1] - y;
        const det = u * t - v * w;
        if (Math.abs(det) < 0.001) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(x, a[k], a[l]))),
          x1 = Math.min(n - 1, Math.max(x, a[k], a[l]));
        const y0 = Math.max(0, Math.ceil(Math.min(y, a[k + 1], a[l + 1]))),
          y1 = Math.min(n - 1, Math.max(y, a[k + 1], a[l + 1]));
        for (let py = y0; py <= y1; py++)
          for (let px = x0; px <= x1; px++) {
            const b = ((px - x) * t - (py - y) * w) / det,
              c = ((py - y) * u - (px - x) * v) / det;
            if (b < 0 || c < 0 || b + c > 1) continue;
            const cell = py * n + px;
            depth[cell] = Math.max(
              depth[cell],
              a[j + 2] * (1 - b - c) + b * a[k + 2] + c * a[l + 2]
            );
          }
      }
    }
    for (const { normals, total, shade, projected: a } of parts) {
      for (let i = 0; i < normals.length; i++) {
        const weight = normals[i].dot(dir);
        if (weight <= 0) continue;
        total[i] += weight;
        const offset = depth[Math.round(a[i * 3]) + n * Math.round(a[i * 3 + 1])] - a[i * 3 + 2];
        if (offset > 1.15) shade[i] += weight;
      }
    }
  }
  for (const { g, total, shade } of parts) {
    const attr =
      g.attributes.color ?? new T.BufferAttribute(new Float32Array(total.length * 3).fill(1), 3);
    for (let i = 0; i < total.length; i++) {
      const visibility = 1 - (0.87 * shade[i]) / Math.max(0.001, total[i]);
      attr.setXYZ(
        i,
        attr.getX(i) * visibility,
        attr.getY(i) * visibility,
        attr.getZ(i) * visibility
      );
    }
    g.setAttribute('color', attr);
  }
}

export function surfaceStudy(rig, organic) {
  if (organic) refineFace(rig);
  const map = finishMap(organic);
  rig.root.traverseVisible((part) => {
    const m = part.material;
    if (!m?.isMeshStandardMaterial || m.emissive.getHex() || m.roughness < 0.2) return;
    m.map = m.bumpMap = m.roughnessMap = map;
    m.bumpScale = organic ? 0.115 : 0.0027;
    m.roughness = organic ? 0.85 : 0.64;
  });
  rig.root.updateMatrixWorld(true);
  bakeOcclusion(rig.root, organic ? 31 : 3.4);
}
