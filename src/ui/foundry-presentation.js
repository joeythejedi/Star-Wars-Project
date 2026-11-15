import { THREE, box, mesh, material } from '../world/geometry/frontlines-primitives.js';
import { rod } from '../characters/models/frontlines-models.js';

export function createFoundryLava(root) {
  const surface = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float time;varying vec2 vUv;
      float field(vec2 p){return sin(p.x*1.7+sin(p.y*2.3)+time*.24)*sin(p.y*1.2+cos(p.x*.9)-time*.16);}
      void main(){vec2 p=vUv*34.;float n=field(p)+field(p*2.1)*.35+field(p*4.3)*.12;
        float veins=pow(1.-clamp(abs(n)*2.4,0.,1.),3.);float flow=smoothstep(-.5,.8,n);
        vec3 color=mix(vec3(.12,.025,.009),vec3(.85,.22,.025),flow)+vec3(1.,.5,.08)*veins*.8;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const lava = mesh(new THREE.PlaneGeometry(130, 140), surface, root, 0, -9, -8);
  lava.rotation.x = -Math.PI / 2;
  lava.userData.noCombatCollision = true;
  lava.castShadow = false;
  return surface;
}
function sign(root, text, sub, position, width = 6) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b272d';
  ctx.fillRect(0, 0, 768, 256);
  ctx.fillStyle = '#cda465';
  ctx.fillRect(20, 20, 12, 216);
  ctx.fillStyle = '#e7dec8';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(text, 55, 115);
  ctx.fillStyle = '#86c8d9';
  ctx.font = '26px sans-serif';
  ctx.fillText(sub, 55, 185);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const board = mesh(
    new THREE.PlaneGeometry(width, width / 3),
    new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: '#ffffff',
      emissiveIntensity: 0.3,
      roughness: 0.7,
    }),
    root,
    ...position
  );
  board.userData.noCombatCollision = true;
}
export function dressFoundry(root, door) {
  const copper = material('#885131', { metalness: 0.6, roughness: 0.7 }),
    trim = material('#c0a277', { metalness: 0.55 }),
    dark = material('#283238', { metalness: 0.7 });
  for (let x = -13; x <= 13; x += 2.9) {
    box(door, trim, [2.75, 4.3, 0.05], [x, 0, 0.355]);
    box(door, dark, [0.12, 4.3, 0.08], [x - 1.1, 0, 0.4]);
  }
  sign(door, 'NINE / ACCESS', 'AUTHORIZED ASSEMBLY CREW ONLY', [0, 1, 0.45], 8);
  for (const [text, sub, position] of [
    ['ASSEMBLY 09', 'PRESS WARNING / USE SIDE LANES', [-20, 8.5, 0]],
    ['REACTOR CORE', 'COOLANT RELEASE / EAST WALL', [29, 7, -38]],
  ])
    sign(root, text, sub, position, 10);
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = side * 59,
        z = 20 - i * 22;
      const rock = mesh(
        new THREE.CylinderGeometry(2, 8, 28 + (i % 3) * 9, 9, 8),
        material('#936348', { roughness: 1 }),
        root,
        x,
        1,
        z
      );
      rock.rotation.z = side * 0.12;
    }
  for (const x of [-34, -6]) {
    rod(root, copper, [x, 6, 8], [x, 6, -26], 0.45);
    for (let z = -24; z < 10; z += 4)
      mesh(new THREE.TorusGeometry(0.48, 0.07, 6, 12), dark, root, x, 6, z);
  }
  for (const [x, z, angle] of [
    [-25, 24, 0],
    [-26, -1, 0],
    [3, -18, Math.PI / 2],
    [30, 10, Math.PI],
  ]) {
    const stripe = box(
      root,
      new THREE.MeshBasicMaterial({ color: '#d4bd88' }),
      [0.28, 0.014, 3],
      [x, 0.03, z]
    );
    stripe.rotation.y = angle;
    stripe.userData.noCombatCollision = true;
    for (const side of [-1, 1]) {
      const arrow = box(
        root,
        new THREE.MeshBasicMaterial({ color: '#d4bd88' }),
        [0.18, 0.015, 1.4],
        [x + side * 0.4, 0.035, z - 1.1]
      );
      arrow.rotation.y = angle + side * 0.65;
      arrow.userData.noCombatCollision = true;
    }
  }
}

// A restrained panel texture gives large factory surfaces readable scale without
// extra meshes or downloaded assets. All maps share this original canvas source.
export function factoryMaterial(color, { floor = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d0d0d0';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#888888';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, 250, 250);
  ctx.strokeStyle = '#eeeeee';
  ctx.lineWidth = 1;
  ctx.strokeRect(6, 6, 244, 244);
  for (let i = 0; i < 60; i++) {
    const y = 8 + i * 4;
    ctx.fillStyle = i % 3 ? '#ffffff08' : '#0000000c';
    ctx.fillRect(8, y, 240, 1);
  }
  ctx.fillStyle = '#707070';
  for (const x of [13, 243])
    for (const y of [13, 243]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  if (floor) {
    ctx.strokeStyle = '#a0a0a0';
    ctx.lineWidth = 2;
    for (let y = 20; y < 240; y += 16)
      for (let x = 16; x < 240; x += 20) {
        const offset = (y / 16) % 2 ? 6 : 0;
        ctx.beginPath();
        ctx.moveTo(x + offset, y);
        ctx.lineTo(x + offset + 5, y - 5);
        ctx.stroke();
      }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(floor ? 4 : 2, floor ? 4 : 2);
  texture.anisotropy = 4;
  return material(color, {
    map: texture,
    bumpMap: texture,
    bumpScale: floor ? 0.025 : 0.012,
    metalness: floor ? 0.55 : 0.65,
    roughness: floor ? 0.7 : 0.5,
  });
}
