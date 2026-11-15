export function buildSecondFighter(k, kind) {
  const { root, hull, trim, dark, light, part, box, pod, ball, wing, engine } = k;
  if (kind === 'vwing') {
    pod(0, 0, 0, 0.5, 4.4);
    ball([0, 0.4, -0.6], [0.43, 0.4, 0.9]);
    for (const s of [-1, 1]) {
      wing(
        [
          [s * 0.5, 0],
          [s * 2.9, -1],
          [s * 3.2, 1.4],
          [s * 0.6, 1.4],
        ],
        0.18
      );
      const fin = box([0.14, 2.5, 1.4], [s * 2.4, 0.1, 0.4], trim);
      fin.rotation.z = s * 0.25;
      pod(s * 1.1, 0, 1.5, 0.35, 2);
      engine(s * 1.1, 0, 3, 0.28);
    }
  } else if (kind === 'hmp') {
    ball([0, 0, 0.2], [1.8, 0.6, 1.9], hull);
    ball([0, 0.15, -1.5], [0.65, 0.4, 0.65]);
    wing(
      [
        [-1, -0.5],
        [-4.3, -0.4],
        [-4.5, 2.2],
        [-0.7, 1.5],
      ],
      0.35
    );
    wing(
      [
        [1, -0.5],
        [4.3, -0.4],
        [4.5, 2.2],
        [0.7, 1.5],
      ],
      0.35
    );
    for (const s of [-1, 1]) {
      pod(s * 3.6, 0, 0.5, 0.45, 3);
      engine(s * 3.6, 0, 2.6, 0.4);
      for (let i = 0; i < 3; i++) pod(s * (2 + i * 0.55), -0.45, 0.5, 0.13, 1.8, dark);
    }
  } else if (kind === 'mantis') {
    box([1.6, 1.2, 3.3], [0, 0, 0.3]);
    ball([0, 0.45, -1.4], [0.8, 0.5, 0.9]);
    for (const s of [-1, 1]) {
      box([2.7, 0.23, 0.8], [s * 1.9, 0, 0.7], trim);
      pod(s * 3.1, 0, 0.5, 0.6, 4.6);
      engine(s * 3.1, 0, 3.8, 0.5);
      box([0.18, 1.7, 1.7], [s * 3.2, 0.7, 0.6], trim);
    }
    box([0.14, 1.3, 1.3], [0, 0.9, 1.2], trim);
  } else if (kind === 'fury') {
    hull.color.set('#5f6774');
    trim.color.set('#6f3948');
    pod(0, 0, 0, 0.6, 5);
    ball([0, 0.35, -0.8], [0.5, 0.5, 1.1]);
    for (const s of [-1, 1]) {
      wing(
        [
          [s * 0.6, -1],
          [s * 4, -2.2],
          [s * 3.4, 2],
          [s * 0.5, 1.4],
        ],
        0.22
      );
      const fin = box([0.14, 1.7, 2.8], [s * 2.7, 0.6, 0.1], trim);
      fin.rotation.z = -s * 0.4;
      pod(s * 1.2, 0, 1.7, 0.4, 2.3);
      engine(s * 1.2, 0, 3.5, 0.35);
    }
  } else return false;
  return true;
}
export function buildSecondCapital(k, kind) {
  const { hull, trim, dark, light, box, pod, wing, part } = k;
  if (!['hammerhead', 'thranta', 'terminus', 'valor'].includes(kind)) return false;
  if (kind === 'hammerhead' || kind === 'thranta') {
    const big = kind === 'hammerhead';
    box([big ? 20 : 18, 14, 100], [0, 0, 0]);
    box([big ? 58 : 44, 14, 14], [0, 0, big ? -45 : -38], trim);
    box([16, 12, 20], [0, 16, big ? -44 : -25]);
    box([21, 2, 14], [0, 23, big ? -44 : -25], trim);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++)
        box([1, 0.4, 3], [s * (big ? 10.2 : 9.2), 6, -32 + i * 10], light);
      pod(s * 8, 0, 54, 3, 8, dark);
    }
  } else {
    wing(
      [
        [-20, 48],
        [-15, -12],
        [-3, -60],
        [3, -60],
        [15, -12],
        [20, 48],
      ],
      14,
      hull,
      [0, 7, 0]
    );
    box([16, 12, 20], [0, 16, kind === 'valor' ? 10 : -5]);
    box([22, 2, 14], [0, 23, kind === 'valor' ? 10 : -5], trim);
    for (const s of [-1, 1]) {
      box([14, 10, 34], [s * 20, 0, 29], trim);
      pod(s * 8, 0, 54, 3.2, 8, dark);
      for (let i = 0; i < 8; i++) box([1, 0.4, 2], [s * 18, 7, -27 + i * 9], light);
    }
  }
  // Engine faces are generated with the shared geometry constructor supplied by the kit.
  for (const s of [-1, 1]) box([4, 4, 0.2], [s * 8, 0, 58.1], light);
  return true;
}
