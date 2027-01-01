import { THREE } from '../geometry/frontlines-primitives.js';
import { grassTuft, palmCrown, swayGrass } from '../geometry/vegetation.js';
import { waterSurface } from './water-surface.js';
import { noiseSeed } from './seeded-noise.js';
import { cloudMap } from './skylight.js';

const still = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Decorations are batched separately from collidable architecture. Nothing
// in this layer changes the gameplay random stream or the navigation mesh.
export function dressLandscape(group, profile, setting, radius, surface, batch) {
  const { kind, climate, seed } = profile;
  const random = noiseSeed(seed ^ 17342);
  const solid = new THREE.MeshLambertMaterial();
  const luminous = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.6, 2.6) });
  if (kind === 'coast') {
    const high = setting.id === 'arena-scarif-gantries';
    const islands = [],
      trees = [],
      crowns = [];
    for (let i = 0; i < 23; i++) {
      const a = i * 2.4,
        r = radius + random() * 33,
        x = r * Math.sin(a),
        z = r * Math.cos(a);
      const h = 6 + random() * 15;
      islands.push(
        [x, h * 0.1 - (high ? 16 : 0), z, 18, h, 16, a, '#93845b'],
        [x, h * 0.51 - (high ? 16 : 0), z, 16, h * 0.66, 14, a, '#326644']
      );
    }
    if (!high) {
      // A rectangular channel surrounds the entire playable causeway.
      const shape = new THREE.Shape();
      shape.absarc(0, 0, 230, 0, 2 * Math.PI, false);
      const hole = new THREE.Path();
      hole.moveTo(-50, -39);
      hole.lineTo(-50, 39);
      hole.lineTo(50, 39);
      hole.lineTo(50, -39);
      hole.closePath();
      shape.holes.push(hole);
      const ocean = new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), waterSurface());
      ocean.position.set(0, 0.12, -5);
      ocean.rotation.x = -Math.PI / 2;
      group.add(ocean);
    }
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        x = Math.sin(a) * (high ? 82 : 62),
        z = Math.cos(a) * (high ? 82 : 54) - 5;
      const h = 10 + random() * 12,
        base = high ? -18 : 0;
      islands.push([x, base - 1, z, 10, 2.3, 9, a, '#ddbd82']);
      trees.push([x, base + h * 0.5, z, 0.39, h, 0.39, a, '#927455']);
      const size = 0.72 + random() * 0.6;
      crowns.push([x, base + h, z, size, size, size, a, random() > 0.5 ? '#66a446' : '#357547']);
    }
    batch(new THREE.IcosahedronGeometry(1, 1), solid, islands);
    batch(new THREE.CylinderGeometry(0.62, 1, 1, 7), solid, trees);
    batch(
      palmCrown(),
      new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      crowns
    );
  }
  if (kind === 'submerged' || kind === 'glacier' || kind === 'cavern') {
    const reef = kind === 'submerged',
      hive = climate === 'hive';
    const columns = [],
      tips = [];
    for (let i = 0; i < 36; i++) {
      const a = i * 2.4,
        r = radius - 12 + random() * 23;
      const x = r * Math.sin(a),
        z = r * Math.cos(a);
      const height = 9 + random() * 29;
      for (let j = 0; j < 5; j++) {
        const h = height * (1 - j * 0.15),
          w = h * (0.06 + random() * 0.12);
        const dx = x + Math.sin(j * 2) * j * 1.9,
          dz = z + Math.cos(j * 2) * j * 1.9;
        columns.push([
          dx,
          h * 0.5 - 3,
          dz,
          w,
          h,
          w,
          a,
          reef ? '#19555c' : hive ? '#5d3224' : '#8bbdda',
        ]);
        if (reef || hive)
          tips.push([
            dx,
            h - 3,
            dz,
            w * 1.45,
            w * 0.6,
            w * 1.45,
            a,
            hive ? '#ee7124' : i % 3 ? '#26bcbc' : '#e6a05f',
          ]);
      }
    }
    batch(new THREE.CylinderGeometry(reef ? 0.51 : 0.1, 1, 1, 5), solid, columns);
    if (tips.length) batch(new THREE.IcosahedronGeometry(), luminous, tips);
  }
  if (kind === 'hangar' || kind === 'orbit') {
    const ribs = [],
      strips = [];
    const stone = climate === 'sanctum';
    const light = stone ? '#ffc470' : '#70d3ff';
    for (let i = 0; i < 30; i++) {
      const a = (i * Math.PI) / 15,
        r = radius + 4 + random() * 7,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      const h = stone ? 31 : 19;
      ribs.push(
        [x, h * 0.5 - 4, z, 6, h, 9, a, stone ? '#8b6756' : '#273445'],
        [x, h - 4, z, 23, 2, 10, a, stone ? '#cca56f' : '#465b6d']
      );
      strips.push(
        [x - Math.sin(a) * 4.6, h * 0.51, z - Math.cos(a) * 4.6, 1, h * 0.47, 0.24, a, light],
        [x - Math.sin(a) * 5.1, h - 4, z - Math.cos(a) * 5.1, 15, 0.27, 0.24, a, light]
      );
    }
    batch(new THREE.BoxGeometry(), solid, ribs);
    batch(new THREE.BoxGeometry(), luminous, strips);
  }
  if (['caldera', 'works', 'depot'].includes(kind)) {
    const shafts = [],
      beacons = [],
      vents = [];
    for (let i = 0; i < 14; i++) {
      const a = ((i + random()) * Math.PI) / 7,
        r = radius + random() * 18;
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r,
        h = 13 + random() * 28;
      shafts.push([x, h * 0.5 - 5, z, 2, h + 10, 2, a, '#372e31']);
      for (const y of [h - 6, h - 3, h])
        beacons.push([x, y, z, 1.85, 0.38, 1.85, a, kind === 'caldera' ? '#ff5316' : '#f89643']);
      vents.push([x, h, z, 9 + random() * 11, 23 + random() * 24, 1, a, '#ffffff']);
    }
    batch(new THREE.CylinderGeometry(0.77, 1, 1, 8), solid, shafts);
    batch(new THREE.CylinderGeometry(1, 1, 1, 8), luminous, beacons);
    batch(new THREE.PlaneGeometry(), exhaust(kind === 'caldera'), vents).frustumCulled = false;
  }
  if (kind === 'skyline' && !['palatial', 'tempest'].includes(climate)) {
    const craft = [];
    for (let i = 0; i < 70; i++) {
      const lane = i % 10;
      craft.push([
        random() * 240 - 120,
        12 + lane * 3.75,
        0,
        0.93 + random() * 2,
        0.22,
        0.24,
        0,
        lane % 2 ? '#ff9c64' : '#91deff',
      ]);
    }
    const traffic = batch(new THREE.BoxGeometry(), luminous, craft);
    traffic.frustumCulled = false;
    const clock = { value: 0 };
    if (!still())
      traffic.onBeforeRender = () => {
        clock.value = performance.now() * 0.001;
      };
    luminous.onBeforeCompile = (shader) => {
      shader.uniforms.flightTime = clock;
      // Each light travels on a circular route outside the playable boundary.
      shader.vertexShader =
        'uniform float flightTime;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        float lane=mod(float(gl_InstanceID),10.);
        float a=instanceMatrix[3].x+flightTime*(.035+lane*.004)*mix(-1.,1.,mod(lane,2.));
        float r=82.+lane+position.z*.24;
        vec3 p=vec3(sin(a)*r,instanceMatrix[3].y+position.y*.22,cos(a)*r);
        p.xz+=vec2(cos(a),-sin(a))*position.x*instanceMatrix[0].x;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;`
        );
    };
  }
  if (!surface || setting.id === 'frontier-endor-bunker') return;
  const grass = kind === 'mist' || kind === 'canopy';
  const stones = kind === 'basin' || kind === 'glacier' || kind === 'caldera';
  if (!grass && !stones) return;
  const patches = [];
  const distance = surface.radius;
  const color = grass ? (kind === 'mist' ? '#946483' : '#7c9a48') : setting.ground;
  for (let i = 0; i < (grass ? 2100 : 420); i++) {
    const a = i * 2.4,
      r = Math.sqrt(random()) * distance;
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    const density =
      0.49 + 0.32 * Math.sin(x * 0.58 + Math.sin(z * 0.66)) + 0.22 * Math.cos(z * 0.39);
    if (density < 0.29) continue;
    const size = grass ? 0.28 + random() * 0.62 : 0.05 + random() ** 3 * 0.32;
    if (setting.id === 'sarlacc' && Math.hypot(x, z + 7) < 9) continue;
    const y = surface.heightAt(x, z);
    patches.push([x, y, z, size, size * density * (grass ? 0.9 : 0.43), size * 0.8, a, color]);
  }
  const layer = batch(
    grass ? grassTuft() : new THREE.IcosahedronGeometry(1),
    grass ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : solid,
    patches
  );
  layer.receiveShadow = true;
  if (grass) swayGrass(layer);
}

function exhaust(hot) {
  const map = cloudMap();
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, cloud: { value: map }, hot: { value: hot } },
    vertexShader: `varying vec2 v;
      void main(){
        v=uv;
        vec4 center=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        center.xy+=vec2((position.x+uv.y*.4)*length(instanceMatrix[0].xyz),uv.y*instanceMatrix[1].y);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader: `varying vec2 v;
      uniform sampler2D cloud;
      uniform float time;
      uniform bool hot;
      void main(){
        vec2 f=vec2(v.x,v.y-time*.063);
        float n=.7*texture2D(cloud,f*.22).r+.3*texture2D(cloud,f*.54).r;
        float width=.11+.35*v.y;
        float a=1.-smoothstep(.0,width,abs(v.x-.5+(n-.5)*.24));
        vec3 smoke=mix(vec3(.125,.116,.13),vec3(.37,.33,.31),n);
        if(hot)smoke+=vec3(1.,.22,.02)*exp(-v.y*9.);
        gl_FragColor=vec4(smoke,a*n*(1.-smoothstep(.04,.97,v.y))*.84);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  mat.addEventListener('dispose', () => map.dispose());
  if (!still())
    mat.onBeforeRender = () => {
      mat.uniforms.time.value = performance.now() * 0.001;
    };
  return mat;
}
