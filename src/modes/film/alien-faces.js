import { THREE, material, mesh } from '../../world/geometry/frontlines-primitives.js';

// All faces share the same eye/blink and speaking controls as the human rig.
// A tapered sweep gives lekku, antennae and horns a curved silhouette in profile.
function sweep(head, surface, points, radius, tip = 0.12) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const rings = 22,
    sides = 12;
  const shape = new THREE.TubeGeometry(path, rings, radius, sides, false);
  const positions = shape.attributes.position,
    point = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const centre = path.getPointAt(i / rings);
    const width = 1 - (1 - tip) * Math.pow(i / rings, 1.5);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      point.fromBufferAttribute(positions, k).sub(centre).multiplyScalar(width).add(centre);
      positions.setXYZ(k, point.x, point.y, point.z);
    }
  }
  shape.computeVertexNormals();
  mesh(shape, surface, head);
  if (tip > 0.1)
    mesh(new THREE.SphereGeometry(radius * tip, 10, 8), surface, head, ...points.at(-1));
}
export function alienFace(type, { head, skin, glass, gold, white, oval, joint, eyes, brows }) {
  const shade = material(skin.color.clone().multiplyScalar(0.53));
  const ridge = material(skin.color.clone().lerp(new THREE.Color('#fff0cf'), 0.16));
  const ink = material('#32202c');
  const sides = [-1, 1];
  function eye(s, x, y, z, w, h, iris = false) {
    const pivot = joint(head, s * x, y, z);
    pivot.rotation.y = s * (iris ? 0.27 : 0.46);
    eyes.push(pivot);
    oval(pivot, shade, 0, 0, -0.016, w * 1.16, h * 1.21, w * 0.58);
    oval(pivot, iris ? white : glass, 0, 0, 0, w, h, w * 0.6);
    if (iris) oval(pivot, glass, 0, 0, w * 0.48, w * 0.46, h, w * 0.2);
    oval(pivot, white, -0.26 * w, h * 0.35, w * 0.57, w * 0.132, w * 0.136, w * 0.072);
  }
  function mouth(y, z, w = 0.047) {
    return oval(head, ink, 0, y, z, w, 0.006, 0.008);
  }
  if (type === 'Bith') {
    oval(head, skin, 0, 0.238, -0.041, 0.277, 0.344, 0.249);
    oval(head, skin, 0, 0.067, 0.041, 0.199, 0.17, 0.184);
    for (const s of sides) {
      oval(head, skin, s * 0.082, 0.322, 0.036, 0.186, 0.239, 0.191);
      eye(s, 0.141, 0.137, 0.179, 0.083, 0.092);
      oval(head, skin, s * 0.128, 0.01, 0.139, 0.092, 0.101, 0.084);
      for (let i = 0; i < 4; i++) {
        const x = 0.099 + i * 0.024;
        oval(
          head,
          shade,
          s * x,
          0.002,
          0.222 - Math.abs(i - 1.2) * 0.004,
          0.005,
          0.054 - i * 0.004,
          0.005
        ).rotation.z = s * 0.15;
      }
      sweep(
        head,
        ridge,
        [
          [s * 0.005, 0.558, 0.036],
          [s * 0.022, 0.528, 0.133],
          [s * 0.037, 0.41, 0.208],
          [s * 0.022, 0.268, 0.22],
        ],
        0.009
      );
      oval(head, shade, s * 0.022, 0.055, 0.221, 0.007, 0.012, 0.005);
    }
    oval(head, ridge, 0, -0.009, 0.214, 0.078, 0.052, 0.033);
    for (let i = -2; i <= 2; i++) oval(head, skin, i * 0.023, -0.014, 0.239, 0.015, 0.034, 0.014);
    return mouth(-0.013, 0.253, 0.051);
  }
  if (type === 'Muun') {
    oval(head, skin, 0, 0.255, -0.013, 0.181, 0.358, 0.187);
    oval(head, skin, 0, 0.08, 0.032, 0.146, 0.195, 0.135);
    oval(head, skin, 0, -0.05, 0.072, 0.108, 0.095, 0.096);
    for (const s of sides) {
      oval(head, ridge, s * 0.104, 0.078, 0.096, 0.058, 0.053, 0.043);
      eye(s, 0.071, 0.139, 0.15, 0.043, 0.017, true);
      brows.push(oval(head, skin, s * 0.074, 0.177, 0.127, 0.086, 0.027, 0.043));
      oval(head, shade, s * 0.016, 0.055, 0.164, 0.006, 0.016, 0.006).rotation.z = s * 0.18;
      for (let j = 0; j < 3; j++) {
        const y = 0.246 + 0.037 * j;
        sweep(
          head,
          shade,
          [
            [s * 0.002, y, 0.172],
            [s * 0.062, y + 0.006, 0.161],
            [s * 0.127, y + 0.024, 0.113],
          ],
          0.003
        );
      }
    }
    return mouth(-0.027, 0.165, 0.068);
  }
  oval(head, skin, 0, 0.125, -0.006, 0.196, 0.251, 0.185);
  oval(head, skin, 0, 0.045, 0.015, 0.161, 0.156, 0.159);
  if (type === 'Rodian') {
    for (const s of sides) {
      eye(s, 0.117, 0.124, 0.132, 0.074, 0.078);
      oval(head, skin, s * 0.21, 0.15, -0.06, 0.043, 0.132, 0.049).rotation.z = -s * 0.46;
      sweep(
        head,
        skin,
        [
          [s * 0.09, 0.28, 0],
          [s * 0.122, 0.37, 0],
          [s * 0.159, 0.423, 0.034],
        ],
        0.019,
        0.58
      );
      oval(head, skin, s * 0.159, 0.423, 0.034, 0.031, 0.031, 0.031);
    }
    for (let i = 0; i < 6; i++)
      oval(head, shade, 0, 0.364 - i * i * 0.002, -0.024 * i, 0.016, 0.046, 0.017);
    oval(head, skin, 0, -0.003, 0.172, 0.088, 0.079, 0.144);
    oval(head, ridge, 0, -0.01, 0.299, 0.056, 0.056, 0.026);
    return mouth(-0.01, 0.325, 0.034);
  }
  if (type === 'Nautolan') {
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI) / 10,
        x = Math.cos(a),
        z = -Math.sin(a);
      sweep(
        head,
        skin,
        [
          [x * 0.065, 0.25, -0.034],
          [x * 0.179, 0.308, z * 0.18],
          [x * 0.217, 0.117, z * 0.233 - 0.075],
          [x * 0.234, -0.155, z * 0.22 - 0.155],
          [x * 0.326, -0.47 - (i % 3) * 0.13, z * 0.22 - 0.18],
        ],
        0.059,
        0.31
      );
    }
    for (const s of sides) eye(s, 0.097, 0.106, 0.146, 0.065, 0.071);
    return mouth(-0.025, 0.162);
  }
  oval(head, skin, 0, 0.045, 0.169, 0.028, 0.041, 0.026);
  for (const s of sides) {
    eye(s, 0.074, 0.1, 0.163, 0.039, 0.02, true);
    brows.push(oval(head, ink, s * 0.074, 0.143, 0.165, 0.047, 0.009, 0.007));
    if (type === 'Zabrak') {
      for (let i = 0; i < 4; i++) {
        const a = 0.34 + i * 0.86,
          x = s * Math.sin(a),
          z = Math.cos(a);
        sweep(
          head,
          white,
          [
            [x * 0.11, 0.294, z * 0.11],
            [x * 0.15, 0.35, z * 0.144],
            [x * 0.18, 0.414, z * 0.146],
          ],
          0.036,
          0.015
        );
      }
      oval(head, shade, s * 0.121, 0.051, 0.137, 0.011, 0.057, 0.009).rotation.z = -s * 0.39;
    } else if (type === 'Togruta') {
      const blue = material('#33526b');
      sweep(
        head,
        blue,
        [
          [s * 0.086, 0.225, -0.012],
          [s * 0.152, 0.385, -0.028],
          [s * 0.15, 0.603, -0.064],
        ],
        0.106,
        0.02
      );
      sweep(
        head,
        white,
        [
          [s * 0.148, 0.204, -0.05],
          [s * 0.199, 0.018, 0.074],
          [s * 0.253, -0.198, 0.201],
          [s * 0.224, -0.552, 0.263],
        ],
        0.084,
        0.21
      );
      for (let i = 0; i < 3; i++) {
        oval(
          head,
          blue,
          s * (0.229 + i * 0.012),
          -0.1 - i * 0.116,
          0.158 + i * 0.041,
          0.072 - i * 0.014,
          0.031,
          0.073 - i * 0.013
        ).rotation.z = s * 0.24;
      }
      oval(head, white, s * 0.059, 0.201, 0.159, 0.018, 0.047, 0.012).rotation.z = -s * 0.53;
      oval(head, white, s * 0.11, 0.041, 0.138, 0.018, 0.034, 0.011).rotation.z = s * 0.65;
    } else {
      sweep(
        head,
        skin,
        [
          [s * 0.073, 0.24, -0.067],
          [s * 0.159, 0.201, -0.144],
          [s * 0.205, -0.037, -0.125],
          [s * 0.309, -0.216, -0.186],
          [s * 0.36, -0.524, -0.113],
          [s * 0.334, -0.851, -0.054],
        ],
        0.097,
        0.19
      );
      oval(head, gold, s * 0.192, 0.089, 0.009, 0.039, 0.064, 0.061);
    }
  }
  return mouth(-0.023, 0.162);
}
