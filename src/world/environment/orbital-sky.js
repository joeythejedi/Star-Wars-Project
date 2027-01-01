import { THREE } from '../geometry/frontlines-primitives.js';
import { cloudMap } from './skylight.js';

// Direction-space samples keep the band of dust continuous when rolling or
// turning through the poles. Nearby stars still have flight parallax.
export function orbitalSky(seed) {
  const noise = cloudMap();
  const shader = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { dust: { value: noise }, phase: { value: (seed % 997) / 997 } },
    vertexShader: `varying vec3 direction;
     void main(){direction=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 direction;
     uniform sampler2D dust;
     uniform float phase;
     void main(){
       vec3 v=normalize(direction);
       vec2 p=vec2(v.x+.4*v.z,v.y-.26*v.z)*.8+phase;
       float w=texture2D(dust,p*.29).r;
       float cloud=.52*w+.29*texture2D(dust,p*.85).r+.19*texture2D(dust,p*3.5).r;
       float plane=abs(v.y+.31*v.x+(phase-.47)*v.z+.32*(w-.5));
       float nebula=exp(-plane*5.)*smoothstep(.35,.76,cloud);
       vec3 tint=mix(vec3(.045,.17,.41),vec3(.34,.08,.17),smoothstep(.19,.81,w));
       vec3 c=vec3(.002,.004,.012)+tint*nebula*.53;
       vec2 cell=floor(v.xy*650.);
       float star=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
       c+=vec3(.64,.76,1.)*smoothstep(.9986,1.,star)*abs(v.z);
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
  });
  shader.addEventListener('dispose', () => noise.dispose());
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), shader);
  sky.frustumCulled = false;
  sky.userData.noCombatCollision = sky.userData.noCameraCollision = true;
  sky.raycast = () => {};
  sky.renderOrder = 10;
  return sky;
}
