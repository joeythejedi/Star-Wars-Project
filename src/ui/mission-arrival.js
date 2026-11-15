import {
  poseCharacterDance,
  clearCharacterDance,
  performanceDurations,
  characterDances,
} from '../characters/animation/character-dances.js';
import { THREE, material, mesh, box } from '../world/geometry/frontlines-primitives.js';
import { buildRepublicGunship } from '../story/fleet-models.js';

const palettes = {
  kamino: ['#1c435b', '#467b99'],
  ilum: ['#9fbecb', '#e4e8e1'],
  mustafar: ['#302b2e', '#ac4423'],
  'vader-fortress': ['#302b2e', '#ac4423'],
  coruscant: ['#40454e', '#b09764'],
  kashyyyk: ['#254333', '#708854'],
  felucia: ['#375541', '#b2a069'],
  umbara: ['#171d35', '#514e6d'],
  geonosis: ['#87583a', '#c29b65'],
  ryloth: ['#74513d', '#b9a17c'],
  dathomir: ['#572f34', '#8c5d4b'],
};
function globeTexture(planet) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d'),
    pixels = context.createImageData(512, 256);
  const palette = palettes[planet.id] || [planet.ground, planet.sky];
  const rgb = (hex) => [16, 8, 0].map((shift) => (parseInt(hex.slice(1), 16) >> shift) & 255);
  const sea = rgb(palette[0]),
    land = rgb(palette[1]);
  const seed = [...planet.id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 9);
  const hash = (x, y, period) => {
    x = ((x % period) + period) % period;
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  function noise(x, y, period) {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      fx = x - ix,
      fy = y - iy,
      u = fx * fx * (3 - 2 * fx),
      v = fy * fy * (3 - 2 * fy);
    return THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(hash(ix, iy, period), hash(ix + 1, iy, period), u),
      THREE.MathUtils.lerp(hash(ix, iy + 1, period), hash(ix + 1, iy + 1, period), u),
      v
    );
  }
  function terrain(x, y) {
    let result = 0,
      weight = 0.54;
    for (let i = 0; i < 4; i++) {
      const scale = 2 ** i;
      result += noise(x * scale, y * scale, 8 * scale) * weight;
      weight *= 0.5;
    }
    return result;
  }
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      const u = (x / 512) * 8,
        v = (y / 256) * 4,
        base = terrain(u, v);
      const continents =
        planet.id === 'kamino' ? base * 0.35 : THREE.MathUtils.smoothstep(base, 0.37, 0.62);
      const cloudNoise = terrain(u + Math.sin(v * 2.4) * 0.7, v * 1.6 + 7);
      const clouds = THREE.MathUtils.smoothstep(cloudNoise, 0.53, 0.72) * 0.72;
      const index = (y * 512 + x) * 4;
      for (let c = 0; c < 3; c++) {
        let color = THREE.MathUtils.lerp(sea[c], land[c], continents) * (0.8 + base * 0.45);
        if (planet.id === 'mustafar' && Math.abs(base - 0.49) < 0.02) color = [236, 98, 34][c];
        pixels.data[index + c] = THREE.MathUtils.lerp(
          color,
          [226, 232, 235][c],
          planet.id === 'mustafar' ? clouds * 0.2 : clouds
        );
      }
      pixels.data[index + 3] = 255;
    }
  const scratch = document.createElement('canvas');
  scratch.width = 512;
  scratch.height = 256;
  scratch.getContext('2d').putImageData(pixels, 0, 0);
  context.drawImage(scratch, 0, 0, 1024, 512);
  if (planet.id === 'coruscant') {
    context.fillStyle = '#ffe1a0';
    context.globalAlpha = 0.7;
    for (let i = 0; i < 2400; i++)
      context.fillRect((i * 97 + seed) % 1024, (i * 43 + seed) % 512, 1 + (i % 3 === 0), 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export function createOrbitalView(planet, aspect = 16 / 9) {
  const orbit = new THREE.Scene();
  orbit.background = new THREE.Color('#030710');
  const orbitalCamera = new THREE.PerspectiveCamera(40, aspect, 0.1, 100);
  const globe = mesh(
    new THREE.SphereGeometry(2.5, 48, 32),
    new THREE.MeshStandardMaterial({
      map: globeTexture(
        planet.id === 'jedi-temple'
          ? { ...planet, id: 'coruscant' }
          : planet.id === 'dathomir-sanctuary'
            ? { ...planet, id: 'dathomir' }
            : planet.id === 'felucia-farmstead'
              ? { ...planet, id: 'felucia' }
              : planet
      ),
      roughness: 0.9,
    }),
    orbit,
    1,
    0,
    0
  );
  const atmosphere = mesh(
    new THREE.SphereGeometry(2.57, 40, 28),
    new THREE.MeshBasicMaterial({
      color: planet.sky,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
      depthWrite: false,
    }),
    orbit,
    1,
    0,
    0
  );
  orbit.add(new THREE.AmbientLight('#718295', 1.2));
  const sun = new THREE.DirectionalLight('#fff1db', 3);
  sun.position.set(-6, 4, 6);
  orbit.add(sun);
  const stars = new Float32Array(450 * 3);
  for (let i = 0; i < 450; i++) {
    stars[i * 3] = Math.sin(i * 83.7) * 30;
    stars[i * 3 + 1] = Math.cos(i * 37.9) * 20;
    stars[i * 3 + 2] = -15 - Math.abs(Math.sin(i * 21.3)) * 20;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  orbit.add(
    new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#b9c9df', size: 0.055 }))
  );
  return { scene: orbit, camera: orbitalCamera, globe };
}
export function createMissionArrival(scene, camera, planet, layout, api) {
  const { scene: orbit, camera: orbitalCamera, globe } = createOrbitalView(planet, camera.aspect);
  const panel = document.createElement('section');
  panel.className = 'mission-arrival';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Mission opening scene');
  panel.innerHTML =
    '<div class="arrival-top"></div><div class="arrival-caption"><p class="eyebrow"></p><h2></h2><p class="arrival-detail"></p></div><button type="button">Skip opening · Enter / click</button><div class="arrival-bottom"></div>';
  document.body.append(panel);
  let active = false,
    clock = 0,
    craft = null,
    units = [],
    anchor = null,
    done = null,
    preparationOnly = false;
  const indoor = ['ilum', 'invisible-hand', 'jedi-temple'].includes(planet.id);
  function disposeCraft() {
    if (!craft) return;
    scene.remove(craft);
    const geometries = new Set(),
      materials = new Set();
    craft.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) materials.add(o.material);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    craft = null;
  }
  function reset() {
    active = false;
    panel.hidden = true;
    units.forEach(({ unit, visible }) => {
      unit.root.visible = visible;
      clearCharacterDance(unit);
    });
    units = [];
    disposeCraft();
    done = null;
  }
  function skip() {
    if (!active) return;
    const callback = done;
    reset();
    callback?.();
  }
  panel.querySelector('button').onclick = skip;
  function start({
    hero,
    allies,
    title,
    separatist,
    onDone,
    preparationOnly: justPreparation = false,
  }) {
    reset();
    active = true;
    preparationOnly = justPreparation;
    clock = preparationOnly ? 3 : 0;
    done = onDone;
    anchor = hero.root.position.clone();
    units = [hero, ...allies].map((unit) => ({ unit, visible: unit.root.visible }));
    if (!indoor && !preparationOnly) units.forEach(({ unit }) => (unit.root.visible = false));
    panel.querySelector('.eyebrow').textContent = planet.name.toUpperCase();
    panel.querySelector('h2').textContent = title;
    panel.querySelector('.arrival-detail').textContent = 'APPROACHING THE OPERATION ZONE';
    panel.hidden = false;
    if (!indoor && !preparationOnly) {
      craft = new THREE.Group();
      craft.name = 'arrival-transport';
      scene.add(craft);
      if (!separatist) craft.add(buildRepublicGunship());
      else {
        const hull = material('#677c86', { metalness: 0.55 }),
          dark = material('#26333b');
        box(craft, hull, [2.8, 2.2, 5], [0, 0, 0]);
        box(craft, dark, [2.2, 0.65, 1.3], [0, 0.5, -2.1]);
        for (const side of [-1, 1]) {
          const wing = box(craft, hull, [0.2, 4, 3], [side * 2.1, 1, 0]);
          wing.rotation.z = side * 0.4;
          box(
            craft,
            material('#8dd5ec', { emissive: '#5399b1' }),
            [0.6, 0.5, 0.1],
            [side * 0.7, 0, 2.55]
          );
        }
      }
      craft.scale.setScalar(0.72);
      craft.rotation.y = layout.heading;
      craft.traverse((o) => (o.userData.noCombatCollision = true));
      craft.position.copy(anchor).add(new THREE.Vector3(0, 10, 4));
    }
  }
  function update(dt) {
    if (!active) return;
    clock += dt;
    globe.rotation.y = clock * 0.06;
    orbitalCamera.aspect = camera.aspect;
    orbitalCamera.updateProjectionMatrix();
    orbitalCamera.position.set(-0.5 + clock * 0.08, 0.5, 9.7);
    orbitalCamera.lookAt(0.7, 0, 0);
    if (clock >= 1.25) {
      const t = THREE.MathUtils.clamp((clock - 1.25) / 3.25, 0, 1),
        ease = t * t * (3 - 2 * t);
      panel.querySelector('.arrival-detail').textContent = indoor
        ? 'INSERTION · ' + layout.name.toUpperCase()
        : planet.id === 'ord-mantell-train'
          ? 'DROPPING ONTO THE REAR CARRIAGE'
          : 'TOUCHDOWN · ' + layout.name.toUpperCase();
      if (craft) {
        craft.position.copy(anchor).add(new THREE.Vector3(0, Math.max(1, 9 * (1 - t * 1.8)), 4));
        if (t > 0.55) units.forEach(({ unit, visible }) => (unit.root.visible = visible));
        if (t > 0.7) {
          craft.position.y += Math.pow((t - 0.7) * 12, 2);
          craft.position.z += Math.max(0, t - 0.7) * 20;
        }
      }
      const desired = anchor
        .clone()
        .add(
          new THREE.Vector3(
            THREE.MathUtils.lerp(-10, 0.4, ease),
            THREE.MathUtils.lerp(7, 2.7, ease),
            THREE.MathUtils.lerp(13, 6.4, ease)
          )
        );
      const target = anchor.clone().add(new THREE.Vector3(0, 1.5, 0));
      if (clock < 3) {
        api.camera(target, desired);
        camera.position.copy(desired);
        camera.lookAt(target);
      }
    }
    if (clock >= 3) {
      const player = units[0]?.unit;
      for (const { unit } of units) {
        if (unit.root.visible) poseCharacterDance(unit, unit.kind, 'arrival', clock - 3);
      }
      if (player) {
        panel.querySelector('.arrival-detail').textContent =
          `BATTLE PREPARATION · ${characterDances[player.kind]?.arrival.name || 'READY'}`;
        const desired = anchor.clone().add(new THREE.Vector3(4.5, 2.8, -5));
        const target = anchor.clone().add(new THREE.Vector3(0, 1.3, 0));
        api.camera(target, desired);
        camera.position.lerp(desired, Math.min(1, dt * 4));
        camera.lookAt(target);
      }
    }
    if (clock >= 3 + performanceDurations.arrival) skip();
  }
  return {
    presentation(show) {
      panel.hidden = !active || !show;
    },
    start,
    reset,
    skip,
    update,
    get active() {
      return active;
    },
    get clock() {
      return clock;
    },
    render(renderer) {
      if (!active || clock >= 1.25) return false;
      renderer.render(orbit, orbitalCamera);
      return true;
    },
  };
}
