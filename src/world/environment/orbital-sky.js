import { THREE } from '../geometry/frontlines-primitives.js';
import { cloudMap } from './skylight.js';

// Direction-space samples keep the band of dust continuous when rolling or
// turning through the poles. Nearby stars still have flight parallax.
export function orbitalSky(seed, colour = '#466c89') {
  const phase = (seed % 997) / 997;
  const tint = new THREE.Color(colour);
  tint.multiplyScalar(0.24 / Math.max(0.05, tint.r, tint.g, tint.b));

  const noise = cloudMap();
  const shader = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      dust: { value: noise },
      phase: { value: phase },
      tint: { value: tint },
      moon: { value: new THREE.Vector3(-0.62 + phase * 0.46, 0.27 - 0.53 * phase, -1).normalize() },
      star: { value: new THREE.Vector3(-0.73, 0.46, -0.8).normalize() },
    },
    vertexShader: `varying vec3 direction;
     void main(){direction=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 direction;
     uniform sampler2D dust;
     uniform float phase;
     uniform vec3 tint,moon,star;
     void main(){
       vec3 v=normalize(direction);
       vec2 p=vec2(v.x+.4*v.z,v.y-.26*v.z)*.8+phase;
       float w=texture2D(dust,p*.29).r;
       float cloud=.52*w+.29*texture2D(dust,p*.85).r+.19*texture2D(dust,p*3.5).r;
       float plane=abs(v.y+.31*v.x+(phase-.47)*v.z+.32*(w-.5));
       float nebula=exp(-plane*5.)*smoothstep(.35,.76,cloud);
       vec3 dustColour=mix(tint,vec3(.03,.08,.21)+tint.brg*.68,smoothstep(.19,.81,w));
       vec3 c=vec3(.002,.004,.012)+dustColour*nebula*.81;
       float fine=texture2D(dust,p*9.).r;
       c+=tint*nebula*(fine-.5)*.39;
       vec2 cell=floor(v.xy*650.);
       float speck=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
       c+=vec3(.64,.76,1.)*smoothstep(.9986,1.,speck)*abs(v.z);
       float sunAngle=length(v-star);
       c+=vec3(1.,.74,.47)*(.13*exp(-sunAngle*5.)+2.4*exp(-sunAngle*43.)+6.*(1.-smoothstep(.009,.012,sunAngle)));
       // Analytic sphere in the same pass as the sky. The terminator faces
       // the system star and the airless moon masks stars behind it.
       vec3 d=(v-moon)/(.057+.089*phase);
       float r=length(d);
       if(r<1.09){
         vec3 n=normalize(d-moon*sqrt(max(0.,1.-r*r)));
         float rock=texture2D(dust,d.xy*.21).r*.35+texture2D(dust,d.xy*.83).r*.16;
         vec3 lit=vec3(.006,.01,.022)+(vec3(.78,.64,.5)+tint)*(.12+rock)*max(0.,dot(n,star));
         c=mix(c,lit,1.-smoothstep(.98,1.,r));
         c+=tint*.55*exp(-abs(1.-r)*42.);
       }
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
