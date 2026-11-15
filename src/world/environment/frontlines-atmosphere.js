import { registerScenery } from '../geometry/frontlines-collision.js';
import { layout as defaultLayout } from '../../ui/frontlines-layout.js';
import { THREE, material, mesh, box } from '../geometry/frontlines-primitives.js';
import { ellipsoid, consolidateRig, rod } from '../../characters/models/frontlines-models.js';

export function createAtmosphere(scene, planet, obstacles = [], layout = defaultLayout) {
  const night = planet.biome === 'alien',
    storm = planet.biome === 'ocean';
  const base = new THREE.Color(planet.sky),
    upper = base.clone().multiplyScalar(night ? 0.45 : storm ? 0.72 : 0.64),
    horizon = base.clone().lerp(new THREE.Color('#ead8bb'), night ? 0.04 : 0.22);
  if (planet.id === 'mustafar') {
    upper.set('#1c0a08');
    horizon.set('#8b321a');
  }
  const sky = mesh(
    new THREE.SphereGeometry(180, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        upper: { value: upper },
        horizon: { value: horizon },
        cloud: { value: planet.id === 'mustafar' ? 0.018 : storm ? 0.14 : 0.045 },
      },
      vertexShader: `varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 upper;uniform vec3 horizon;uniform float cloud;varying vec3 vDirection;void main(){vec3 d=normalize(vDirection);float t=pow(max(d.y,0.),.6);vec3 c=mix(horizon,upper,t);float bands=sin(d.x*16.+sin(d.z*23.))*sin(d.z*17.+d.y*41.);c+=vec3(bands*cloud*max(0.,1.-abs(d.y-.3)*2.));gl_FragColor=vec4(c,1.);}`,
    }),
    scene
  );
  sky.castShadow = sky.receiveShadow = false;
  sky.userData.noCombatCollision = true;
  sky.renderOrder = -10;
  const reflectionScene = new THREE.Scene();
  reflectionScene.background = base;
  reflectionScene.add(new THREE.HemisphereLight('#f1e9dc', '#3a404b', 2));
  const wall = material('#b8c1c4', { side: THREE.BackSide });
  box(reflectionScene, wall, [24, 18, 24], [0, 0, 0]);
  for (const [x, y, z] of [
    [0, 8, 0],
    [-10, 3, 0],
    [8, 2, -8],
  ]) {
    const panel = box(
      reflectionScene,
      new THREE.MeshBasicMaterial({ color: '#f1eadf' }),
      [7, 0.1, 6],
      [x, y, z]
    );
    panel.rotation.z = x * 0.07;
  }
  const haze = new THREE.Group();
  scene.add(haze);
  if (planet.biome === 'urban') {
    const pavement = mesh(
      new THREE.PlaneGeometry(52, 112),
      material('#687c88', { roughness: 0.72 }),
      haze,
      0,
      0.016,
      -8
    );
    pavement.rotation.x = -Math.PI / 2;
    const paint = material('#a6b2af');
    for (let z = -58; z < 43; z += 6) {
      box(haze, paint, [0.13, 0.008, 2.3], [0, 0.027, z]);
      for (const side of [-1, 1]) box(haze, paint, [0.09, 0.008, 5.8], [side * 14, 0.027, z]);
    }
    for (let x = -24; x <= 24; x += 6)
      box(haze, material('#425665'), [0.025, 0.008, 110], [x, 0.025, -8]);

    const blue = material('#6b8395', { metalness: 0.55 }),
      glass = material('#1d4659', { metalness: 0.75, roughness: 0.2 }),
      trim = material('#bcc4c4');
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = side * (64 + (i % 2) * 12),
          z = -65 + i * 20,
          h = 16 + (i % 3) * 9;
        box(haze, blue, [10, h, 11], [x, h / 2, z]);
        for (let y = 2; y < h; y += 3) {
          box(haze, glass, [10.1, 1.7, 11.1], [x, y, z]);
          box(haze, trim, [10.2, 0.12, 11.2], [x, y - 0.9, z]);
        }
        for (const edge of [-1, 1]) box(haze, trim, [0.3, h, 11.3], [x + edge * 4.6, h / 2, z]);
        const crown = mesh(new THREE.ConeGeometry(7, 5, 4), blue, haze, x, h + 2.5, z);
        crown.rotation.y = Math.PI / 4;
      }
  }
  if (planet.biome === 'monastery') {
    const stone = material('#9b877d'),
      dark = material('#544c55');
    for (const side of [-1, 1]) {
      const x = side * 48;
      const cliff = mesh(new THREE.CylinderGeometry(10, 17, 65, 9), stone, haze, x, -21, -20);
      cliff.rotation.z = side * 0.04;
      box(haze, stone, [15, 16, 18], [x, 8, -20]);
      for (let i = 0; i < 4; i++) {
        box(haze, dark, [1.3, 8, 0.2], [x + (i - 1.5) * 3, 7, -10.9]);
        rod(haze, stone, [x + (i - 1.5) * 3, 1, -10.5], [x + (i - 1.5) * 3, 14, -10.5], 0.28);
      }
      mesh(new THREE.ConeGeometry(12, 7, 4), stone, haze, x, 19.5, -20).rotation.y = Math.PI / 4;
      ellipsoid(haze, stone, [20, 3, 22], [x, -0.8, -20]);
    }
  }
  if (planet.biome === 'marsh') {
    const pipe = material('#5c6c61', { metalness: 0.6 });
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = side * (30 + (i % 2) * 7),
          z = -50 + i * 18;
        mesh(new THREE.CylinderGeometry(3.5, 3.5, 12 + i, 16), pipe, haze, x, 6, z);
        rod(haze, pipe, [x, 10, z], [x, 15, z], 0.45);
        rod(haze, pipe, [x, 15, z], [x - side * 6, 15, z], 0.45);
        const pool = mesh(
          new THREE.CircleGeometry(4 + (i % 2), 24),
          material('#4e6958', { metalness: 0.7, roughness: 0.22 }),
          haze,
          x - side * 3,
          0.025,
          z + 4
        );
        pool.rotation.x = -Math.PI / 2;
      }
  }
  registerScenery(haze, obstacles, layout, { clearObjectives: true });
  consolidateRig(haze);
  haze.traverse((object) => {
    object.userData.noCombatCollision = true;
  });
  return {
    reflectionScene,
    disposeReflection() {
      reflectionScene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    },
  };
}
