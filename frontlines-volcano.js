import { registerScenery } from './frontlines-collision.js';
import { layout } from './frontlines-layout.js';
import { THREE, material, mesh, box } from './frontlines-primitives.js';
import { rod } from './frontlines-models.js';
export function createVolcano(scene, planet, obstacles = []) {
  if (planet.id !== 'mustafar') return { animate() {} };
  const group = new THREE.Group();
  scene.add(group);
  const lavaMaterial = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 cell = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(cell), hash(cell + vec2(1., 0.)), f.x),
                   mix(hash(cell + vec2(0., 1.)), hash(cell + vec2(1., 1.)), f.x), f.y);
      }
      void main() {
        vec2 p = vUv * 80. + vec2(time * .035, -time * .05);
        float crustNoise = (noise(p) + noise(p * 2.1) * .5 + noise(p * 4.3) * .25) / 1.75;
        float cracks = 1. - smoothstep(.035, .15, abs(crustNoise - .5));
        float pulse = .5 + .35 * sin(time * .7 + crustNoise * 17.);
        vec3 hot = mix(vec3(1., .17, .012), vec3(1., .72, .14), pulse);
        vec3 crust = vec3(.075, .025, .018) + crustNoise * vec3(.07, .025, .01);
        gl_FragColor = vec4(mix(crust, hot, pow(cracks, .7)), 1.);
      }
    `,
  });
  const sea = mesh(new THREE.PlaneGeometry(420, 420), lavaMaterial, group, 0, -7.2, 0);
  sea.rotation.x = -Math.PI / 2;
  sea.userData.noCombatCollision = true;
  const stone = material('#342e2c', { roughness: 1 }),
    steel = material('#4d5355', { metalness: 0.7 }),
    glow = material('#fc7a22', { emissive: '#ff4a08', emissiveIntensity: 3 });
  for (let i = 0; i < 22; i++) {
    const angle = (i * Math.PI * 2) / 22,
      radius = 68 + (i % 4) * 12,
      h = 12 + (i % 5) * 7;
    mesh(
      new THREE.ConeGeometry(9 + (i % 5), h, 9),
      stone,
      group,
      Math.sin(angle) * radius,
      h / 2 - 7,
      Math.cos(angle) * radius - 10
    );
    if (i % 3 === 0) {
      const fall = mesh(
        new THREE.PlaneGeometry(1.5, h),
        lavaMaterial,
        group,
        Math.sin(angle) * radius,
        h / 2 - 7,
        Math.cos(angle) * radius - 9
      );
      fall.rotation.y = -angle;
      fall.userData.noCombatCollision = true;
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 39;
    for (let i = 0; i < 4; i++) {
      const z = 18 - i * 17;
      mesh(new THREE.CylinderGeometry(3, 3.8, 9, 18), steel, group, x, 4, z);
      mesh(new THREE.TorusGeometry(3.1, 0.16, 8, 24), glow, group, x, 6, z).rotation.x =
        Math.PI / 2;
      rod(group, steel, [x, 7, z], [x, 7, z - 17], 0.6);
      rod(group, steel, [x, 1, z], [side * 29, 1, z], 0.4);
      box(group, stone, [5, 1, 5], [x, -0.5, z]);
    }
  }
  for (const x of [-23, 23]) {
    box(group, steel, [1, 17, 1], [x, 8, -43]);
    rod(group, steel, [x, 15, -43], [0, 16, -43], 0.3);
    box(group, steel, [7, 4, 5], [x, 12, -43]);
    mesh(new THREE.ConeGeometry(2, 3, 12), glow, group, x, 9, -43).rotation.z = Math.PI;
  }
  for (const [x, z] of [
    [-20, -10],
    [20, -18],
    [0, -42],
  ]) {
    const light = new THREE.PointLight('#ff6c20', 22, 48, 2);
    light.position.set(x, -3, z);
    scene.add(light);
  }
  const skiffs = [];
  for (let i = 0; i < 3; i++) {
    const root = new THREE.Group();
    root.userData.dynamic = true;
    group.add(root);
    box(root, steel, [5, 0.6, 4], [0, 0, 0]);
    for (const side of [-1, 1]) box(root, glow, [0.2, 0.15, 3.5], [side * 2.3, 0.4, 0]);
    skiffs.push(root);
  }
  const sparks = new THREE.BufferGeometry(),
    data = [];
  for (let i = 0; i < 240; i++)
    data.push(Math.sin(i * 7.1) * 58, (i % 20) - 5, Math.cos(i * 4.7) * 58 - 8);
  sparks.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
  const embers = new THREE.Points(
    sparks,
    new THREE.PointsMaterial({ color: '#ffb24c', size: 0.12, transparent: true, opacity: 0.8 })
  );
  group.add(embers);
  registerScenery(group, obstacles, layout, { clearObjectives: true });
  return {
    animate(time) {
      lavaMaterial.uniforms.time.value = time;
      embers.position.y = (time * 1.2) % 8;
      for (let i = 0; i < skiffs.length; i++)
        skiffs[i].position.set(
          60 + Math.sin(time * 0.13 + i * 2) * 8,
          -4 + Math.sin(time * 0.6 + i) * 0.15,
          -12 + i * 17
        );
    },
  };
}
