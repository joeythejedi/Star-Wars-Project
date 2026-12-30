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
  if (type === 'Mon Calamari') {
    oval(head, skin, 0, 0.165, -0.04, 0.254, 0.255, 0.247);
    oval(head, skin, 0, 0.018, 0.079, 0.186, 0.151, 0.179);
    const iris = material('#edb955');
    for (const s of sides) {
      oval(head, ridge, s * 0.195, 0.166, 0.063, 0.099, 0.124, 0.113);
      const pivot = joint(head, s * 0.22, 0.166, 0.139);
      eyes.push(pivot);
      pivot.rotation.y = s * 0.72;
      oval(pivot, iris, 0, 0, 0, 0.075, 0.083, 0.048);
      oval(pivot, ink, 0, 0, 0.037, 0.038, 0.047, 0.016);
      oval(pivot, white, -0.011, 0.024, 0.053, 0.009, 0.01, 0.006);
      for (let i = 0; i < 4; i++)
        oval(
          head,
          shade,
          s * (0.049 + 0.034 * i),
          0.366 - i * 0.019,
          0.114 + i * 0.006,
          0.012,
          0.009,
          0.012
        );
      for (let i = 0; i < 3; i++)
        oval(head, shade, s * 0.151, 0.026 - i * 0.027, 0.17, 0.033, 0.005, 0.012).rotation.y =
          s * 0.65;
    }
    oval(head, ridge, 0, -0.018, 0.231, 0.102, 0.034, 0.034);
    return mouth(-0.021, 0.264, 0.078);
  }
  if (type === 'Duros') {
    oval(head, skin, 0, 0.171, -0.026, 0.226, 0.27, 0.219);
    oval(head, skin, 0, 0.028, 0.032, 0.152, 0.166, 0.132);
    const red = material('#c73722', { emissive: '#450600' });
    for (const s of sides) {
      const pivot = joint(head, s * 0.103, 0.141, 0.156);
      eyes.push(pivot);
      pivot.rotation.y = s * 0.43;
      oval(pivot, shade, 0, 0, -0.012, 0.079, 0.081, 0.042);
      oval(pivot, red, 0, 0, 0, 0.069, 0.068, 0.046);
      oval(pivot, white, -0.016, 0.019, 0.045, 0.008, 0.011, 0.003);
      brows.push(oval(head, ridge, s * 0.088, 0.205, 0.15, 0.097, 0.024, 0.036));
      oval(head, shade, s * 0.018, 0.051, 0.165, 0.006, 0.011, 0.006);
    }
    return mouth(-0.021, 0.161, 0.075);
  }
  if (type === 'Trandoshan') {
    oval(head, skin, 0, 0.114, -0.033, 0.221, 0.235, 0.223);
    oval(head, skin, 0, 0.024, 0.123, 0.168, 0.112, 0.166);
    oval(head, shade, 0, -0.056, 0.107, 0.154, 0.084, 0.162);
    for (const s of sides) {
      eye(s, 0.156, 0.115, 0.116, 0.048, 0.05, true);
      brows.push(oval(head, ridge, s * 0.144, 0.177, 0.101, 0.099, 0.045, 0.084));
      oval(head, shade, s * 0.067, 0.064, 0.267, 0.018, 0.013, 0.008);
      for (let i = 0; i < 5; i++)
        oval(head, ridge, s * 0.135, 0.285 - 0.012 * i, 0.057 - 0.057 * i, 0.04, 0.053, 0.038);
      for (let i = 1; i <= 3; i++)
        mesh(
          new THREE.ConeGeometry(0.012, 0.037, 6),
          white,
          head,
          s * 0.032 * i,
          -0.038,
          0.282 - i * i * 0.0035
        ).rotation.z = Math.PI;
    }
    return mouth(-0.029, 0.277, 0.105);
  }
  if (type === 'Kel Dor') {
    oval(head, skin, 0, 0.135, -0.023, 0.199, 0.27, 0.193);
    oval(head, ink, 0, 0.004, 0.134, 0.117, 0.121, 0.109);
    oval(head, gold, 0, 0.002, 0.23, 0.079, 0.076, 0.029);
    for (let i = -2; i <= 2; i++)
      oval(head, glass, 0, 0.002 + i * 0.021, 0.257, 0.052 - Math.abs(i) * 0.007, 0.006, 0.005);
    for (const s of sides) {
      oval(head, ink, s * 0.099, 0.123, 0.131, 0.092, 0.073, 0.058);
      eye(s, 0.097, 0.123, 0.158, 0.071, 0.052);
      brows.push(oval(head, ridge, s * 0.101, 0.196, 0.098, 0.117, 0.04, 0.059));
      sweep(
        head,
        skin,
        [
          [s * 0.15, 0.203, 0.006],
          [s * 0.227, 0.164, -0.003],
          [s * 0.223, -0.044, 0.061],
          [s * 0.139, -0.094, 0.175],
        ],
        0.057,
        0.6
      );
      sweep(
        head,
        glass,
        [
          [s * 0.18, 0.105, 0.142],
          [s * 0.194, -0.031, 0.169],
          [s * 0.091, -0.028, 0.205],
        ],
        0.027,
        0.9
      );
      oval(head, gold, s * 0.172, 0.008, 0.178, 0.036, 0.051, 0.025);
    }
    return mouth(-0.066, 0.206, 0.025);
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
