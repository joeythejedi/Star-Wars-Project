import { skylight } from '../../world/environment/skylight.js';
import { orbitalSky } from '../../world/environment/orbital-sky.js';
import { landscape, addHorizon } from '../../world/environment/landscape.js';

export function createKaijuSky(scene, beast) {
  const profile = landscape(beast);
  const sky = beast.biome === 'asteroid' ? orbitalSky(824) : skylight(profile);
  sky.userData.noCameraCollision = true;
  scene.add(sky);
  addHorizon(scene, beast, beast.radius + 33, { heightAt: () => -0.1, radius: beast.radius });
  return sky;
}
