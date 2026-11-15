import { THREE, box, material } from '../world/geometry/frontlines-primitives.js';

export function dressHangar(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const runway = material('#cfaa62', { roughness: 0.65, metalness: 0.25 });
  const seam = material('#263340', { roughness: 0.5, metalness: 0.7 });
  const strip = new THREE.MeshBasicMaterial({ color: '#adebff' });
  // Flat deck markings do not add invisible movement obstructions.
  for (let z = -42; z < 40; z += 6) {
    for (const x of [-12, 12]) box(root, runway, [0.23, 0.012, 3.5], [x, 0.025, z]);
    box(root, seam, [80, 0.008, 0.045], [0, 0.018, z]);
  }
  for (const side of [-1, 1]) {
    for (let z = -38; z < 40; z += 10) {
      for (let i = 0; i < 7; i++)
        box(root, seam, [2.5, 0.012, 0.1], [side * 39, 0.025, z + i * 0.22]);
      box(root, strip, [0.16, 0.03, 2.4], [side * 18, 0.04, z]);
    }
    const lamp = new THREE.PointLight('#a7d9ff', 42, 35, 1.7);
    lamp.position.set(side * 23, 12, -10);
    root.add(lamp);
    for (let i = 0; i < 3; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 192;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#192b3b';
      ctx.fillRect(0, 0, 512, 192);
      ctx.fillStyle = '#f3ce87';
      ctx.fillRect(20, 20, 8, 150);
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText(`BAY 0${i + 1}`, 48, 86);
      ctx.font = '22px sans-serif';
      ctx.fillStyle = '#a6c5d9';
      ctx.fillText('FLIGHT OPERATIONS  →', 48, 135);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(8, 3),
        new THREE.MeshStandardMaterial({
          map: texture,
          emissiveMap: texture,
          emissive: '#ffffff',
          emissiveIntensity: 0.35,
          roughness: 0.6,
        })
      );
      sign.position.set(side * 43.15, 9, -28 + i * 28);
      sign.rotation.y = (-side * Math.PI) / 2;
      root.add(sign);
    }
  }
  const bayLight = new THREE.DirectionalLight('#9dbfff', 2.2);
  bayLight.position.set(0, 12, -48);
  bayLight.target.position.set(0, 0, 10);
  root.add(bayLight, bayLight.target);
  root.traverse((o) => {
    o.castShadow = false;
    o.userData.noCombatCollision = true;
  });
}

export function hangarVista() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#02050d');
  sky.addColorStop(1, '#172a49');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 256);
  let seed = 819;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 480; i++) {
    const size = i % 17 === 0 ? 1.7 : 0.8;
    ctx.fillStyle = i % 3 ? '#c7dcf0' : '#f0ce9a';
    ctx.globalAlpha = 0.25 + random() * 0.7;
    ctx.fillRect(random() * 1024, random() * 256, size, size);
  }
  ctx.globalAlpha = 1;
  const planet = ctx.createRadialGradient(750, 365, 80, 750, 365, 270);
  planet.addColorStop(0, '#1d3e58');
  planet.addColorStop(0.9, '#315b79');
  planet.addColorStop(0.98, '#8cb9d5');
  planet.addColorStop(1, '#294059');
  ctx.fillStyle = planet;
  ctx.beginPath();
  ctx.arc(750, 365, 270, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: '#ffffff',
    emissiveIntensity: 0.85,
    roughness: 1,
  });
}
