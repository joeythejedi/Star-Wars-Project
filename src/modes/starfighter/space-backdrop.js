import { orbitalSky } from '../../world/environment/orbital-sky.js';
import { createNoise3D } from '../../../vendor/simplex-noise/simplex-noise.js';
import { noiseSeed } from '../../world/environment/seeded-noise.js';
import { planetLimb } from '../../world/environment/surface-finish.js';
import { addedPlanetSurface, addedPlanetPhase } from './space-content-expansion.js';
import { THREE } from '../../world/geometry/frontlines-primitives.js';
// Shared original planet texture and seeded starfield for offline and network flight.
export function addSpaceBackdrop(scene, operation) {
  scene.add(orbitalSky(operation.seed, operation.color));
  const stars = new THREE.BufferGeometry(),
    positions = [];
  let seed = operation.seed;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 1800; i++) {
    const a = random() * Math.PI * 2,
      y = random() * 2 - 1,
      r = 1000 + random() * 500;
    positions.push(
      Math.cos(a) * Math.sqrt(1 - y * y) * r,
      y * r,
      Math.sin(a) * Math.sqrt(1 - y * y) * r
    );
  }
  stars.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  scene.add(
    new THREE.Points(
      stars,
      new THREE.PointsMaterial({ color: '#c9d5e3', size: 1.7, sizeAttenuation: true, fog: false })
    )
  );
  const planetTexture = orbitalTexture(operation);
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(290, 48, 32),
    new THREE.MeshStandardMaterial({
      map: planetTexture,
      roughness: 1,
      emissiveMap: operation.id.startsWith('coruscant') ? planetTexture : null,
      emissive: operation.id.startsWith('coruscant') ? '#b99d7b' : '#000000',
      emissiveIntensity: 0.22,
    })
  );
  planet.position.set(610, -330, -770);
  scene.add(planet);
  if (operation.id === 'geonosis') {
    const rings = new THREE.Mesh(
      new THREE.RingGeometry(334, 497, 128),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 planeCoord;
          void main(){
            planeCoord=position.xy;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader: `varying vec2 planeCoord;
          void main(){
            float r=length(planeCoord);
            float belt=smoothstep(334.,348.,r)*(1.-smoothstep(464.,497.,r));
            belt*=smoothstep(.0,4.,abs(r-392.));
            float grain=.56+.19*sin(r*.21)+.12*sin(r*.61)+.08*sin(r*1.97);
            float light=.25+.66*smoothstep(-.34,.13,-planeCoord.x*.002+planeCoord.y*.001);
            gl_FragColor=vec4(vec3(.82,.57,.33)*light,belt*grain);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      })
    );
    rings.rotation.set(1.29, 0, -0.24);
    rings.position.copy(planet.position);
    scene.add(rings);
  }
  planetLimb(scene, planet, operation.id === 'sullust-gauntlet' ? '#fc9c61' : '#75caff');
  return planetTexture;
}

export function orbitalTexture(operation) {
  const noise = createNoise3D(noiseSeed(operation.seed));
  const planetCanvas = document.createElement('canvas');
  planetCanvas.width = 512;
  planetCanvas.height = 256;
  const phase = addedPlanetPhase(operation.id);
  const planetContext = planetCanvas.getContext('2d'),
    image = planetContext.createImageData(512, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      const latitude = (y / 255 - 0.5) * Math.PI,
        longitude = (x / 512) * Math.PI * 2,
        px = Math.cos(latitude) * Math.cos(longitude),
        py = Math.sin(latitude),
        pz = Math.cos(latitude) * Math.sin(longitude),
        sample = (f, offset = 0) => noise(px * f + offset, py * f, pz * f + phase),
        terrain =
          sample(2) * 0.92 +
          sample(5) * 0.46 +
          sample(12) * 0.24 +
          sample(33) * 0.11 +
          sample(80) * 0.055,
        land = terrain > 0.21,
        coast = terrain > 0.12,
        cloud =
          Math.max(
            0,
            sample(5, 37) +
              sample(14, 37) * 0.5 +
              sample(38, 37) * 0.33 +
              sample(82, 37) * 0.19 -
              0.12
          ) * 0.8,
        ice = Math.max(0, (Math.abs(py) - 0.87) * 6),
        mix = Math.min(0.8, cloud + ice),
        base =
          addedPlanetSurface(operation.id, terrain, land, coast) ||
          (operation.id === 'kamino'
            ? [32, 75, 111]
            : operation.id === 'geonosis'
              ? [145 + terrain * 20, 87 + terrain * 15, 53]
              : operation.id === 'ryloth'
                ? [125 + terrain * 18, 113 + terrain * 8, 89]
                : operation.id.startsWith('coruscant')
                  ? [100 + terrain * 12, 94 + terrain * 9, 83]
                  : land
                    ? [91 + terrain * 15, 113 + terrain * 10, 84]
                    : coast
                      ? [52, 104, 126]
                      : [25, 65, 99]),
        i = (y * 512 + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = base[c] * (1 - mix) + 220 * mix;
      if (operation.id.startsWith('coruscant')) {
        const road =
          Math.abs(Math.sin(longitude * 190)) < 0.13 || Math.abs(Math.sin(latitude * 190)) < 0.12;
        const c = road ? [185, 144, 72] : [43 + terrain * 8, 47 + terrain * 8, 57 + terrain * 8];
        for (let channel = 0; channel < 3; channel++) image.data[i + channel] = c[channel];
      }
      image.data[i + 3] = 255;
    }
  planetContext.putImageData(image, 0, 0);
  const planetTexture = new THREE.CanvasTexture(planetCanvas);
  planetTexture.colorSpace = THREE.SRGBColorSpace;
  return planetTexture;
}
