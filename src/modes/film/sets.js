import { surfaceFinish } from '../../world/environment/surface-finish.js';
import { setObjects } from './vehicles.js';
import { dressWorld, worlds } from './worlds.js';
import { addExtras } from './extras.js';
import { extraCount } from './crowd-cues.js';
import { dressSpace } from './room-sets.js';
import { layoutOf } from './spaces.js';
import { THREE, material, mesh, box } from '../../world/geometry/frontlines-primitives.js';
import { hash } from './screenplay.js';

// One deterministic set per location, built on demand. Keep the foreground free for the camera.
export function setStage(scene, setting, onReady) {
  const { place, roomLayout } = setting,
    weather = setting.sky || setting.weather,
    light = setting.light || setting.weather;
  let seed = hash((setting.room || setting.label).replace(/\s*[-—–].*$/, '') + place);
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const special = worlds.includes(place),
    busy = extraCount(setting) > 0;
  const cavern = place === 'Cavern';
  const night =
      ['Cantina', 'Lava fields'].includes(place) ||
      cavern ||
      light === 'Night' ||
      place === 'Orbit',
    dusk = light === 'Sunset' && !night;
  const haze = weather === 'Rain' || weather === 'Mist' || weather === 'Snow';
  const warm =
    ['Spaceport', 'Cantina', 'Lava fields'].includes(place) ||
    place === 'Temple' ||
    place === 'Desert' ||
    place === 'Palace';
  const interior = ['Starship', 'Palace', 'Laboratory'].includes(place);
  const horizon = night
    ? '#28385c'
    : haze
      ? '#96b1c6'
      : dusk
        ? '#ff9962'
        : warm
          ? '#ffda99'
          : '#b7e2f8';
  const sky = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      low: { value: new THREE.Color(horizon) },
      high: {
        value: new THREE.Color(night ? '#040416' : haze ? '#394664' : dusk ? '#242252' : '#2162a0'),
      },
      sun: { value: night || haze ? 0 : 1 },
      stars: { value: haze || light === 'Day' ? 0 : 1 },
    },
    vertexShader: `varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;
   uniform vec3 low,high;
   uniform float sun,stars;
   float rand(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.54);}
   float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),mix(rand(i+vec2(0.,1.)),rand(i+1.),f.x),f.y);
   }
   void main(){
     vec3 d=normalize(dir);
     vec2 uv=vec2(atan(d.x,-d.z),d.y);
     float cloud=noise(uv*vec2(6.,36.))*0.6+noise(uv*vec2(20.,115.))*0.25+noise(uv*vec2(52.,210.))*0.15;
     float h=clamp(d.y*2.7,0.,1.);
     vec3 c=mix(low,high,smoothstep(0.,1.,h));
     c+=smoothstep(0.49,0.86,cloud)*(0.5-h)*low*sun;
     float radius=distance(uv,vec2(.15,.067));
     c+=vec3(1.,.54,.14)*exp(-radius*11.)*sun+vec3(2.,1.5,.85)*(1.-smoothstep(.038,.04,radius))*sun;
     vec2 cell=uv*245.;
     c+=vec3(stars*step(.988,rand(floor(cell)))*(1.-smoothstep(.03,.24,length(fract(cell)-.5)))*smoothstep(.02,.28,d.y));
     vec2 p=uv-vec2(-.263,.173);
     float r=length(p);
     if(r<.096){
       float light=dot(normalize(vec3(p,sqrt(.096*.096-r*r))),normalize(vec3(.92,-.4,-.21)));
       vec3 planet=high*.62+vec3(1.,.78,.58)*max(light,0.)*(.38+.18*cloud)+vec3(.69,.68,.88)*pow(r/.096,16.)*.43;
       c=mix(c,planet,.74*smoothstep(.08,.19,d.y));
     }
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
   }`,
  });
  const dome = mesh(new THREE.SphereGeometry(95, 44, 28), sky, scene);
  dome.renderOrder = 2;
  scene.fog = new THREE.FogExp2(
    horizon,
    interior ? 0.015 : weather === 'Mist' ? 0.084 : haze ? 0.049 : 0.026
  );
  const key = new THREE.DirectionalLight(dusk || warm ? '#ffdbad' : '#daf2ff', night ? 1.8 : 2.32);
  key.position.set(-3, 5, 3);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 23 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.022;
  const rim = new THREE.DirectionalLight(dusk ? '#ff8c3e' : '#5bcafa', 3.8);
  rim.position.set(2, 2, -5);
  scene.add(key, rim, new THREE.HemisphereLight('#c6d7ff', '#725663', night ? 0.92 : 1.27));
  const metal = material('#243046', { metalness: 0.35, roughness: 0.42 }),
    edge = material('#485169', { metalness: 0.28, roughness: 0.36 }),
    soil = material(warm ? '#ac7452' : '#384b48'),
    stone = material(warm ? '#846353' : '#626578'),
    gold = material('#ac7644'),
    snow = material('#dfecfb');
  const line = new THREE.MeshBasicMaterial({ color: warm ? '#ffca74' : '#92e6ff' }),
    amber = new THREE.MeshBasicMaterial({ color: '#ff9a48' });
  line.color.multiplyScalar(2.7);
  amber.color.multiplyScalar(2.4);
  const blocks = new Map(),
    matrix = new THREE.Matrix4();
  function block(m, x, y, z, w, h, d) {
    if (!blocks.has(m)) blocks.set(m, []);
    blocks.get(m).push([x, y, z, w, h, d]);
  }
  const rock = (m, x, y, z, w, h, d) => {
    const b = mesh(new THREE.DodecahedronGeometry(1, 0), m, scene, x, y, z);
    b.scale.set(w, h, d);
    b.rotation.y = random() * 4;
    return b;
  };
  if (roomLayout) {
    if (roomLayout.door !== 'None' && layoutOf(setting) !== 'Passage') {
      for (const sign of [-1, 1]) block(edge, sign * 0.99, 1.4, -3.4, 0.16, 2.8, 0.28);
      block(metal, 0, 2.8, -3.4, 2.16, 0.2, 0.28);
      if (roomLayout.door === 'Closed') block(metal, 0, 1.4, -3.4, 1.9, 2.8, 0.2);
    }
    if (roomLayout.lamp === 'On') {
      block(line, 0, 2.75, -3.2, 1.6, 0.05, 0.12);
      const lamp = new THREE.PointLight('#fac894', 8, 6);
      lamp.position.set(0, 2.68, -2.9);
      scene.add(lamp);
    } else key.intensity *= 0.45;
    if (roomLayout.table !== 'None') {
      const x = { Left: -1.6, Right: 1.6 }[roomLayout.table] || 0;
      block(edge, x, 0.73, 0.6, 0.85, 0.09, 0.64);
      block(metal, x, 0.36, 0.6, 0.24, 0.7, 0.26);
    }
  }
  const city = place === 'City',
    deck = city || interior || place === 'Orbit',
    ruin = place === 'Temple',
    cold = place === 'Ice field' || weather === 'Snow';
  const moving = [];
  const space = layoutOf(setting);
  const enclosed = ['Quarters', 'Passage', 'Reactor', 'Archive', 'Gallery', 'Infirmary'].includes(
    space
  );
  const palette = {
    'Lava fields': '#382c33',
    'Ocean platform': '#788da3',
    Spaceport: '#bd956f',
    Swamp: '#3e4836',
    Cantina: '#533739',
  };
  const ground = special
    ? material(palette[place])
    : (cold ? snow : deck ? metal : ruin ? stone : soil).clone();
  const depth = special ? 17 : deck ? (busy ? 18 : 11) : 95;
  const plated = deck || ['Cantina', 'Spaceport', 'Ocean platform'].includes(place);
  const tileSize = plated ? 4 : 8;
  const surface = plated
    ? 'deck'
    : ['Highlands', 'Forest', 'Swamp'].includes(place)
      ? 'moss'
      : ['Desert', 'Ice field'].includes(place)
        ? 'gravel'
        : 'stone';
  surfaceFinish(ground, surface, 93 / tileSize, depth / tileSize);
  if (onReady) ground.addEventListener('surfaceReady', onReady);
  block(ground, 0, -0.13, special ? -1 : deck && !busy ? 2 : 0, 93, 0.26, depth);
  if (deck || ruin) {
    for (let i = -9; i <= 9; i++) {
      block(ruin ? gold : edge, i * 1.4, 0.003, 0, 0.013, 0.005, 7);
      if (i % 2 === 0) block(edge, 0, 0.003, i * 0.7, 18, 0.005, 0.014);
    }
    for (const s of [-1, 1]) block(ruin ? gold : line, 0, 0.009, s * 2.26, 22, 0.01, 0.024);
  }
  if (!enclosed && (city || place === 'Orbit' || interior)) {
    if (!busy) {
      block(edge, 0, 0.093, -3.39, 27, 0.21, 0.24);
      block(amber, 0, 0.208, -3.37, 27, 0.025, 0.13);
      for (let i = -9; i <= 9; i++) block(metal, i * 2, 0.344, -3.39, 0.1, 0.69, 0.13);
      block(edge, 0, 0.69, -3.39, 38, 0.052, 0.09);
    }
    if (place !== 'Orbit') {
      for (let i = 0; i < 145; i++) {
        const x = (random() - 0.5) * 66,
          z = (busy ? -11 : -6) - random() * 43;
        const y = 0.25 + random() ** 3 * 7 + Math.abs(x) * 0.112,
          w = 0.63 + random() * 1.9;
        block(i % 3 ? metal : edge, x, y / 2 - 4, z, w, y + 8, w);
        block(metal, x, y + 0.25, z, w * 0.7, 0.5, w * 0.7);
        if (i % 3 === 1) {
          block(edge, x, y + 1, z, 0.064, 1.42, 0.076);
          block(amber, x, y + 1.75, z, 0.082, 0.096, 0.088);
        }
        for (let j = 0; j < 17; j++) {
          if (random() > 0.45)
            block(
              i % 4 ? amber : line,
              x + (random() - 0.5) * w * 0.4,
              y - j * 0.32 - 0.1,
              z + w / 2 + 0.012,
              w * (0.08 + random() * 0.46),
              0.047,
              0.02
            );
        }
      }
    }
    // Continue the skyline around the sides so reverse angles never see the end of the deck.
    if (city)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 48; i++) {
          const x = s * (9 + (i % 4) * 5),
            z = 16 - i * 0.67,
            h = 2 + ((i * 19) % 11) * 0.57;
          block(metal, x, h / 2 - 3, z, 1.84, h + 6, 2.4);
          for (let j = 0; j < 10; j++)
            block(i % 2 ? line : amber, x - s * 0.93, h - 0.5 * j - 0.38, z, 0.02, 0.049, 0.79);
        }
      }
    for (let i = 0; i < 8; i++) {
      const craft = new THREE.Group();
      scene.add(craft);
      const size = place === 'Orbit' ? 3.2 : 1;
      craft.scale.setScalar(size);
      box(craft, metal, [1.32, 0.19, 0.33], [0, 0, 0]);
      box(craft, edge, [0.54, 0.145, 0.27], [-0.13, 0.134, 0]);
      box(craft, edge, [0.61, 0.061, 0.58], [0, 0.064, 0]);
      box(craft, amber, [0.35, 0.04, 0.03], [0.21, 0.054, 0.17]);
      box(craft, line, [0.08, 0.11, 0.32], [-0.66, 0, 0]);
      craft.position.set(0, 1.3 + random() * 5, -9 - random() * 10);
      moving.push((t) => (craft.position.x = ((t * (1 + (i % 3)) * 1.3 + i * 7.77) % 41) - 20));
    }
  }
  if (interior || ruin) {
    const palace = place === 'Palace';
    const surface = ruin || palace ? stone : metal;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = s * (ruin ? 3.36 : 3.86),
          z = 3 - i * 2.21;
        const height = ruin && random() < 0.29 ? 2.1 : 5.1;
        block(surface, x, height / 2, z, 0.68, height, 0.68);
        for (const h of [0.2, 0.55, height - 0.35])
          block(warm ? gold : edge, x, h, z, 0.88, 0.16, 0.81);
        block(line, x - s * 0.35, height / 2, z, 0.026, height * 0.59, 0.148);
        if (!ruin) block(surface, 0, 4.33, z, 8, 0.35, 0.66);
      }
      if (!ruin) {
        block(surface, s * 4.45, 2, 0, 0.18, 5, 18);
        block(line, s * 2.43, 4.12, -1, 0.075, 0.031, 11);
        if (!enclosed && space !== 'Bridge' && space !== 'Cargo bay') {
          block(edge, s * 2.59, 0.48, -2.7, 1.26, 0.96, 0.65);
          for (let j = 0; j < 7; j++)
            block(j % 3 ? line : amber, s * 2.59 + 0.15 * j - 0.43, 0.78, -2.37, 0.07, 0.08, 0.022);
        }
        if (place === 'Laboratory' && space === 'Infirmary') {
          mesh(
            new THREE.CylinderGeometry(0.49, 0.49, 2.56, 18),
            material('#5aefff', { transparent: true, opacity: 0.63, emissive: '#047491' }),
            scene,
            s * 2.59,
            2.24,
            -2.7
          );
          block(metal, s * 2.59, 3.62, -2.7, 1.06, 0.2, 1.06);
        }
      }
      if (ruin || palace) {
        const flag = material('#963938');
        block(flag, s * 2, 3.67, -5.7, 0.95, 3.67, 0.06);
        block(gold, s * 2, 2.05, -5.65, 0.95, 0.08, 0.02);
        block(surface, s * 2.3, 0.58, -2.6, 0.43, 1.16, 0.43);
        const flame = rock(amber, s * 2.3, 1.35, -2.6, 0.162, 0.371, 0.167);
        moving.push((t) => (flame.scale.y = 0.32 + Math.sin(t * 11) * 0.06));
        const light = new THREE.PointLight('#ff7325', 4, 3.52);
        light.position.set(s * 2.3, 1.4, -2.6);
        scene.add(light);
      }
    }
    if (ruin || palace) {
      for (let j = 0; j < 6; j++) block(surface, 0, 0.13 * j, -3.3 - j * 0.6, 6.8, 0.18, 0.63);
      block(surface, 0, 2.45, -7.24, 10, 5, 0.6);
      mesh(new THREE.TorusGeometry(1.24, 0.046, 6, 48), amber, scene, 0, 2.43, -6.88);
      block(gold, 0, 2.36, -6.9, 0.124, 2.6, 0.25);
    }
  }
  if (special)
    dressWorld({
      scene,
      place,
      space,
      key,
      rim,
      block,
      rock,
      line,
      edge,
      metal,
      gold,
      amber,
      random,
      moving,
    });
  else if (cavern) {
    scene.fog = new THREE.FogExp2('#172036', weather === 'Mist' ? 0.11 : 0.048);
    scene.background = new THREE.Color('#0a0f1d');
    dome.visible = false;
    key.intensity = 1.45;
    rim.color.set('#a0dfff');
    rim.intensity = 2.3;
    const quartz = material('#5bd4dc', { emissive: '#0a666f', roughness: 0.25 });
    block(metal, 0, 6.2, -4, 19, 0.66, 27);
    block(metal, 0, 2, -13, 18, 10, 1);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 13; i++) {
        const x = side * (6 + random() * 1.3),
          z = 5 - i * 1.45;
        rock(i % 2 ? metal : edge, x, 2, z, 2 + random(), 3.9 + random(), 2.1);
        rock(i % 2 ? edge : stone, x * 0.58, 5.73, z, 2.9, 1.45, 1.88);
        if (z > -3.35) continue;
        rock(stone, x * 0.52, 0, z, 1.25, random() * 1.83, 1.36);
        const spike = mesh(
          new THREE.ConeGeometry(0.16 + random() * 0.5, 1 + random() * 2.6, 7),
          edge,
          scene,
          x * 0.33,
          4.6,
          z
        );
        spike.rotation.z = Math.PI + random() * 0.21;
      }
      for (let i = 0; i < 14; i++) {
        const h = 0.4 + random() * 1.32;
        const crystal = mesh(
          new THREE.ConeGeometry(0.064 + random() * 0.109, h, 5),
          quartz,
          scene,
          side * (2.36 + random() * 0.76),
          h / 2,
          -2.2 - random() * 2.3
        );
        crystal.rotation.z = side * (random() - 0.55);
      }
      for (let i = 0; i < 14; i++)
        rock(
          i % 2 ? stone : edge,
          side * (0.22 + random() * 2.13),
          0,
          -3.3 - random() * 2,
          0.17 + random() * 0.38,
          random() * 0.46,
          random() * 0.51
        );
      // A receding line of reinforced arches behind the cast.
      for (let j = 0; j < 3; j++) {
        const z = -4 - j * 3.9;
        block(metal, side * 1.87, 1.75, z, 0.37, 3.5, 0.55);
        block(gold, side * 1.87, 2.55, z, 0.41, 0.37, 0.61);
        block(amber, side * 1.87, 2.55, z + 0.324, 0.14, 0.18, 0.032);
        if (side === 1) block(metal, 0, 3.36, z, 4.1, 0.45, 0.55);
      }
      const lamp = new THREE.PointLight(side === 1 ? '#ffa34b' : '#61e3ff', 8, 6.5);
      lamp.position.set(side * 2.15, 1.68, -1.96);
      scene.add(lamp);
    }
  } else if (!deck) {
    for (let i = 0; i < 32; i++) {
      const x = random() * 82 - 41,
        y = 3 + random() * 11,
        z = -18 - random() * 24;
      const hill = mesh(
        new THREE.ConeGeometry(7 + random() * 6, y, 7),
        warm ? stone : edge,
        scene,
        x,
        y / 2 - 0.4,
        z
      );
      if (cold)
        mesh(
          new THREE.ConeGeometry(hill.geometry.parameters.radius * 0.43, y * 0.43, 7),
          snow,
          scene,
          x,
          y * 0.79 - 0.32,
          z
        );
    }
    const leaves = material('#175058'),
      bark = material('#51372f'),
      grass = material('#668469');
    for (let i = 0; i < 122; i++) {
      const x = random() * 35 - 17.5,
        z = 3 - random() * 25;
      if (z > (busy ? -9 : -4) && Math.abs(x) < (busy ? 7 : 4.3)) continue;
      const r = 0.12 + random();
      if (place === 'Forest') {
        block(bark, x, 2.4, z, 0.49 * r, 4.8, 0.47 * r);
        for (let j = 0; j < 3; j++)
          mesh(
            new THREE.ConeGeometry((1.93 - j * 0.34) * r, 2.9, 8),
            cold ? snow : leaves,
            scene,
            x,
            2.3 + j * 1.35,
            z
          );
      } else if (warm || cold || i % 6 === 0)
        rock(cold ? snow : warm ? soil : stone, x, 0, z, r * 1.82, r * 1.76, r * 1.6);
      else block(grass, x, 0.17, z, 0.048, r, 0.09);
    }
  }
  dressSpace({ scene, setting, block, moving, metal, edge, stone, gold, line, amber, random });
  moving.push(setObjects(scene, setting));
  const animateExtras = addExtras(scene, setting, random);
  if (animateExtras) moving.push(animateExtras);
  if (place !== 'Cantina' && !enclosed && ['Rain', 'Snow'].includes(weather)) {
    const rain = weather === 'Rain',
      count = rain ? 890 : 480,
      positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++)
      positions.set([random() * 14 - 7, random() * 9, random() * 10 - 7], i * 3);
    if (rain) {
      const drops = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.006, 0.22, 0.006),
        new THREE.MeshBasicMaterial({ color: '#b8e0ff', transparent: true, opacity: 0.46 }),
        count
      );
      for (let i = 0; i < count; i++)
        drops.setMatrixAt(i, matrix.makeTranslation(...positions.subarray(i * 3, i * 3 + 3)));
      scene.add(drops);
      drops.rotation.z = 0.12;
      const second = drops.clone();
      scene.add(second);
      moving.push((t) => {
        drops.position.y = -((t * 9.6) % 9);
        second.position.y = drops.position.y + 8.935;
      });
    } else {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const flakes = new THREE.Points(
          geo,
          new THREE.PointsMaterial({ color: '#ffffff', size: 0.033 })
        ),
        more = flakes.clone();
      scene.add(flakes, more);
      moving.push((t) => {
        flakes.position.y = -((t * 0.78) % 9);
        more.position.y = flakes.position.y + 9;
        more.position.x = flakes.position.x = Math.sin(t) * 0.34;
      });
    }
  }
  // Light the remembered set in camera so the same look survives export.
  if (setting.flashback) {
    key.color.lerp(new THREE.Color('#ffdaaa'), 0.46);
    rim.color.lerp(new THREE.Color('#ffbd81'), 0.65);
    scene.fog?.color.lerp(new THREE.Color('#e5b68b'), 0.24);
  }
  for (const [surface, items] of blocks) {
    const group = new THREE.InstancedMesh(new THREE.BoxGeometry(), surface, items.length);
    group.receiveShadow = surface === ground;
    items.forEach(([x, y, z, w, h, d], i) =>
      group.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z))
    );
    scene.add(group);
  }
  // Only the performers added after set construction cast shadows.
  scene.traverse((item) => {
    if (item.isMesh) item.castShadow = false;
  });
  return (t, shot, local, part) => moving.forEach((update) => update(t, shot, local, part));
}
