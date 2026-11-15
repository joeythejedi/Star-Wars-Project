import { THREE, material, box } from '../geometry/frontlines-primitives.js';
import { ellipsoid, rod } from '../../characters/models/frontlines-models.js';
const colors = {
  kaminoan: ['#cedbd7', '#afc9d1'],
  twilek: ['#80b4c8', '#ce9b74', '#86b68d', '#b596bc'],
  rodian: ['#659d72', '#779c64'],
  pauan: ['#b6b5a5', '#c9c6b4'],
  utai: ['#bfa68e'],
  muun: ['#c2b9ad'],
  neimoidian: ['#8f9c83', '#8ca79d'],
  moncal: ['#bd7650', '#b69870'],
  quarren: ['#bc865e'],
  lurmen: ['#aa987d', '#b6a58b'],
  aleena: ['#74a6b2', '#8faca2'],
  sullustan: ['#b9a38d'],
  iktotchi: ['#b6a08c', '#be9885'],
  dug: ['#a78c74'],
  gran: ['#baad88'],
  skakoan: ['#a3b9ac'],
  felucian: ['#96ad78', '#c0a881'],
  umbaran: ['#c7c8c7'],
  weequay: ['#9b8972'],
  nikto: ['#a98c79', '#95a08c'],
  geonosian: ['#b89669'],
  gungan: ['#a8a581', '#c6b78a'],
  clone: ['#b28e73'],
};
export function residentShape(kind) {
  const height = {
    kaminoan: 3.1,
    pauan: 2.6,
    muun: 2.65,
    utai: 1.2,
    lurmen: 1.15,
    aleena: 0.95,
    dug: 1.15,
    geonosian: 2.2,
  };
  return {
    height: height[kind] || 1.85,
    neck: kind === 'kaminoan' ? 0.8 : kind === 'muun' ? 0.26 : 0.12,
  };
}
export function residentSkin(kind, index) {
  const palette = colors[kind] || ['#ba9679', '#8c6d56', '#d1b297', '#a9846d'];
  return palette[index % palette.length];
}
export function dressResident(body, kind, index, skin, cloth, dark, h) {
  const shape = residentShape(kind),
    head = new THREE.Group();
  head.name = `${kind}-head`;
  head.position.y = h;
  body.add(head);
  const oval = (size, p, mat = skin) => ellipsoid(head, mat, size, p);
  const eye = material('#1a2830'),
    light = material('#dfdfcd'),
    metal = material('#91a5aa', { metalness: 0.5 });
  const elongated = ['kaminoan', 'muun', 'pauan'].includes(kind);
  if (shape.neck > 0.2)
    rod(body, skin, [0, h - shape.neck - 0.22, 0], [0, h, 0], kind === 'kaminoan' ? 0.065 : 0.09);
  oval(
    kind === 'kaminoan'
      ? [0.17, 0.25, 0.29]
      : kind === 'moncal'
        ? [0.28, 0.25, 0.29]
        : kind === 'utai'
          ? [0.25, 0.2, 0.24]
          : [0.19, elongated ? 0.33 : 0.23, 0.19],
    [0, 0, 0]
  );
  const eyes = (spread = 0.12, y = 0.035, z = -0.17, size = 0.045) => {
    for (const side of [-1, 1]) oval([size, size * 1.25, 0.035], [side * spread, y, z], eye);
  };
  if (!['moncal', 'gran', 'gungan'].includes(kind))
    eyes(
      kind === 'kaminoan' ? 0.12 : 0.12,
      0.045,
      kind === 'kaminoan' ? -0.23 : -0.17,
      kind === 'kaminoan' ? 0.075 : 0.045
    );
  if (kind === 'twilek') {
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3(
        [
          [side * 0.14, 0.09, 0.08],
          [side * 0.24, -0.16, 0.18],
          [side * 0.22, -0.48, 0.23],
          [side * 0.15, -0.67, 0.16],
        ].map((p) => new THREE.Vector3(...p))
      );
      const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.075, 8, false), skin);
      head.add(tail);
      box(head, cloth, [0.085, 0.06, 0.18], [side * 0.18, 0.15, 0.02]);
    }
    box(head, dark, [0.35, 0.06, 0.04], [0, 0.16, -0.16]);
  }
  if (kind === 'kaminoan') {
    oval([0.22, 0.11, 0.36], [0, 0.17, 0.03]);
    oval([0.07, 0.025, 0.035], [0, -0.12, -0.255], dark);
    box(body, light, [0.4, 0.07, 0.3], [0, h - 0.95, 0]);
  }
  if (kind === 'pauan') {
    for (let i = -2; i <= 2; i++)
      rod(head, dark, [i * 0.055, 0.25, -0.16], [i * 0.055, -0.25, -0.16], 0.009);
    for (const s of [-1, 1]) oval([0.065, 0.14, 0.065], [s * 0.2, -0.04, 0]);
  }
  if (kind === 'muun') {
    oval([0.13, 0.18, 0.1], [0, -0.18, -0.09]);
    box(body, light, [0.1, 0.65, 0.035], [0, h * 0.59, -0.24]);
  }
  if (kind === 'rodian') {
    for (const s of [-1, 1]) {
      oval([0.09, 0.1, 0.065], [s * 0.15, 0.06, -0.15], eye);
      rod(head, skin, [s * 0.1, 0.18, 0], [s * 0.17, 0.37, 0.03], 0.035, 0.015);
    }
    rod(head, skin, [0, -0.06, -0.12], [0, -0.06, -0.34], 0.06, 0.04);
  }
  if (kind === 'neimoidian') {
    for (const s of [-1, 1])
      oval([0.085, 0.05, 0.04], [s * 0.12, 0.06, -0.18], material('#b29c5e'));
    oval([0.11, 0.04, 0.05], [0, -0.14, -0.19], dark);
    oval([0.25, 0.09, 0.22], [0, 0.3, 0], cloth);
  }
  if (kind === 'moncal') {
    for (const s of [-1, 1]) {
      oval([0.13, 0.13, 0.1], [s * 0.27, 0.03, -0.05]);
      oval([0.08, 0.08, 0.06], [s * 0.3, 0.03, -0.12], eye);
    }
    for (let i = 0; i < 5; i++) oval([0.035, 0.025, 0.012], [(i - 2) * 0.08, 0.16, -0.23], dark);
  }
  if (kind === 'quarren')
    for (const s of [-1.5, -0.5, 0.5, 1.5])
      rod(head, skin, [s * 0.07, -0.1, -0.14], [s * 0.11, -0.5, -0.22], 0.045, 0.018);
  if (['lurmen', 'aleena', 'sullustan'].includes(kind))
    for (const s of [-1, 1])
      oval([kind === 'lurmen' ? 0.2 : 0.13, 0.16, 0.07], [s * 0.25, 0.1, 0.01]);
  if (kind === 'lurmen') {
    oval([0.16, 0.12, 0.14], [0, -0.05, -0.18], light);
    rod(body, skin, [0, h * 0.4, 0.1], [0.3, h * 0.25, 0.7], 0.09, 0.025);
  }
  if (kind === 'aleena') {
    oval([0.21, 0.12, 0.17], [0, -0.09, -0.18]);
    for (const s of [-1, 1]) oval([0.09, 0.1, 0.04], [s * 0.12, 0.08, -0.17], eye);
  }
  if (kind === 'iktotchi')
    for (const s of [-1, 1])
      rod(head, skin, [s * 0.17, 0.18, 0], [s * 0.35, -0.16, 0.08], 0.095, 0.018);
  if (kind === 'gran')
    for (const s of [-1, 0, 1]) {
      rod(head, skin, [s * 0.12, 0.14, -0.1], [s * 0.2, 0.32, -0.22], 0.04);
      oval([0.07, 0.08, 0.065], [s * 0.2, 0.32, -0.23], eye);
    }
  if (kind === 'nikto')
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        rod(
          head,
          light,
          [s * 0.18, 0.14 - i * 0.11, 0],
          [s * 0.29, 0.17 - i * 0.11, 0.03],
          0.035,
          0.008
        );
  if (kind === 'weequay')
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        oval([0.055, 0.025, 0.025], [s * 0.17, 0.02 - i * 0.055, -0.14], dark);
  if (kind === 'skakoan') {
    oval([0.25, 0.28, 0.23], [0, 0.01, 0], metal);
    box(head, dark, [0.29, 0.08, 0.04], [0, 0.08, -0.23]);
    for (const s of [-1, 1])
      rod(body, dark, [s * 0.12, h - 0.2, -0.19], [s * 0.18, h * 0.6, -0.27], 0.045);
    box(body, metal, [0.38, 0.32, 0.1], [0, h * 0.59, -0.25]);
  }
  if (kind === 'umbaran') {
    oval(
      [0.23, 0.29, 0.22],
      [0, 0.02, 0.01],
      new THREE.MeshBasicMaterial({ color: '#a5c9d8', transparent: true, opacity: 0.2 })
    );
    box(head, dark, [0.24, 0.08, 0.06], [0, -0.13, -0.2]);
  }
  if (kind === 'felucian') {
    for (const s of [-1, 0, 1])
      rod(head, skin, [s * 0.08, 0.15, 0], [s * 0.21, 0.42, 0.04], 0.05, 0.015);
    oval([0.12, 0.15, 0.1], [0, -0.12, -0.14]);
  }
  if (kind === 'gungan') {
    for (const s of [-1, 1]) {
      rod(head, skin, [s * 0.13, 0.13, 0], [s * 0.18, 0.43, 0], 0.045);
      oval([0.07, 0.08, 0.055], [s * 0.18, 0.43, -0.03], eye);
      oval([0.12, 0.5, 0.04], [s * 0.25, -0.12, 0.12]);
    }
    oval([0.17, 0.1, 0.27], [0, -0.09, -0.23]);
  }
  if (kind === 'geonosian') {
    oval([0.12, 0.24, 0.1], [0, -0.04, -0.15]);
    for (const s of [-1, 1]) {
      rod(head, skin, [s * 0.09, 0.16, 0], [s * 0.17, 0.41, 0.03], 0.025, 0.008);
      const wing = ellipsoid(
        body,
        new THREE.MeshBasicMaterial({
          color: '#c4b69a',
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
        }),
        [0.52, 0.015, 0.77],
        [s * 0.32, h * 0.64, 0.5]
      );
      wing.rotation.z = s * 0.35;
    }
  }
  if (kind === 'dug') {
    oval([0.19, 0.13, 0.27], [0, -0.03, -0.22]);
    for (const s of [-1, 1]) {
      rod(body, skin, [s * 0.2, h * 0.74, 0], [s * 0.39, 0.12, -0.2], 0.09);
      oval([0.16, 0.075, 0.2], [s * 0.39, 0.1, -0.25]);
    }
  }
  // Distinct work clothing and small carried datapads, never weapons.
  if (index % 3 === 1) box(body, dark, [0.18, 0.24, 0.04], [0.26, h * 0.48, -0.08]);
  if (kind === 'clone') box(head, dark, [0.3, 0.04, 0.025], [0, 0.1, -0.175]);
  return head;
}
