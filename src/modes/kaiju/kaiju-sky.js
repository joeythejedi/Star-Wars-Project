import { skylight } from '../../world/environment/skylight.js';
import { orbitalSky } from '../../world/environment/orbital-sky.js';
import { landscape, addHorizon } from '../../world/environment/landscape.js';

export function createKaijuSky(scene, beast) {
  const { upper, horizon, cover, solar, moon } = landscape(beast);
  const sky =
    beast.biome === 'asteroid' ? orbitalSky(824) : skylight(upper, horizon, cover, solar, moon);
  sky.userData.noCameraCollision = true;
  scene.add(sky);
  addHorizon(scene, beast, beast.radius + 33);
  return sky;
}
