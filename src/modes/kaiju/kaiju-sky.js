import { THREE, mesh } from '../../world/geometry/frontlines-primitives.js';
export function createKaijuSky(scene, beast) {
  const horizon = new THREE.Color(beast.sky),
    top = horizon.clone().multiplyScalar(0.48),
    warm = horizon.clone().lerp(new THREE.Color(beast.accent), 0.12);
  const sky = mesh(
    new THREE.SphereGeometry(230, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { horizon: { value: horizon }, upper: { value: top }, warm: { value: warm } },
      vertexShader:
        'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform vec3 horizon;uniform vec3 upper;uniform vec3 warm;varying vec3 direction;void main(){vec3 d=normalize(direction);float height=pow(max(0.,d.y),.55);vec3 c=mix(horizon,upper,height);float cloud=sin(d.x*15.+sin(d.z*13.))*sin(d.z*19.+d.y*25.);c=mix(c,warm,.08*cloud*max(0.,1.-abs(d.y-.3)*2.));gl_FragColor=vec4(c,1.);}',
    }),
    scene
  );
  sky.castShadow = sky.receiveShadow = false;
  sky.renderOrder = -10;
  sky.userData.noCombatCollision = true;
  sky.userData.noCameraCollision = true;
  sky.frustumCulled = false;
  return sky;
}
