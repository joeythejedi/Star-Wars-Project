import { THREE } from '../geometry/frontlines-primitives.js';
export function environmentLighting(setting) {
  const key = setting.biome;
  if (['volcanic', 'lava'].includes(key) || ['mustafar', 'vader-fortress'].includes(setting.id))
    return {
      fill: '#a9c6ef',
      intensity: 0.85,
      position: [24, 18, 30],
      bounce: '#ff632c',
      bounceIntensity: 0.55,
      exposure: 1.18,
    };
  if (['ocean', 'coast'].includes(key) || setting.id === 'kamino')
    return {
      fill: '#c5eaff',
      intensity: 0.65,
      position: [24, 28, -30],
      exposure: 1.08,
      environment: 0.6,
    };
  if (['ice', 'cave', 'tundra'].includes(key) || setting.id === 'ilum')
    return { fill: '#b3dcff', intensity: 0.7, position: [20, 20, -30], exposure: 1.05 };
  if (key === 'alien' || key === 'swamp' || setting.id === 'umbara')
    return { fill: '#83b5d0', intensity: 0.55, position: [20, 16, -25], exposure: 1.12 };
  return null;
}
// One non-shadow-casting fill separates silhouettes without adding dynamic shadow passes.
export function applyEnvironmentLighting(scene, renderer, setting) {
  const profile = environmentLighting(setting);
  if (!profile) return null;
  const root = new THREE.Group();
  root.name = 'environment-bounce';
  scene.add(root);
  const fill = new THREE.DirectionalLight(profile.fill, profile.intensity);
  fill.position.set(...profile.position);
  root.add(fill);
  if (profile.bounce) {
    const bounce = new THREE.DirectionalLight(profile.bounce, profile.bounceIntensity);
    bounce.position.set(0, -12, 8);
    root.add(bounce);
  }
  renderer.toneMappingExposure = profile.exposure;
  if (scene.environment && profile.environment) scene.environmentIntensity = profile.environment;
  return root;
}
