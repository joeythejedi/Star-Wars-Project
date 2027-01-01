import { THREE } from '../geometry/frontlines-primitives.js';
import { cloudMap } from './skylight.js';

// Broad swells displace vertices. A second, finer pair of currents perturbs
// the reflected sky without recalculating a grid of normals on the CPU.
export function waterSurface({ storm = false, lake = false } = {}) {
  const detail = cloudMap();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      detail: { value: detail },
      chop: { value: storm ? 1 : lake ? 0.09 : 0.28 },
      deep: { value: new THREE.Color(storm ? '#0c273b' : lake ? '#184658' : '#026676') },
      sky: { value: new THREE.Color(storm ? '#849aae' : '#c2eeff') },
    },
    vertexShader: `uniform float time,chop;
      varying vec3 world;
      varying vec2 slope;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        vec2 a=vec2(.18,.086), b=vec2(-.06,.32);
        float p=dot(world.xz,a)+time*1.35;
        float q=dot(world.xz,b)+time*1.71;
        world.y+=chop*(.54*sin(p)+.24*sin(q));
        slope=chop*(.54*a*cos(p)+.24*b*cos(q));
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `uniform float time,chop;
      uniform vec3 deep,sky;
      uniform sampler2D detail;
      varying vec3 world;
      varying vec2 slope;
      void main(){
        vec2 uv=world.xz*vec2(.018,.04);
        vec2 ripples=vec2(texture2D(detail,uv+time*.008).r,texture2D(detail,uv.yx*1.9-time*.012).r)-.5;
        vec3 view=normalize(cameraPosition-world);
        vec2 n=slope+ripples*(.23+.2*chop);
        vec3 normal=normalize(vec3(-n.x,1.,-n.y));
        float fresnel=pow(1.-max(0.,dot(view,normal)),4.);
        float shine=max(0.,dot(reflect(-view,normal),normalize(vec3(.42,.42,-.84))));
        vec3 colour=mix(deep*(1.+ripples.x*.5),sky,.07+.76*fresnel);
        colour+=vec3(1.,.92,.75)*pow(shine,150.)*1.7;
        colour+=vec3(.6,.83,.91)*smoothstep(.23,.36,length(n))*chop;
        colour=mix(colour,sky*.6,smoothstep(75.,220.,distance(world,cameraPosition)));
        gl_FragColor=vec4(colour,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  mat.addEventListener('dispose', () => detail.dispose());
  if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    mat.onBeforeRender = () => {
      mat.uniforms.time.value = performance.now() * 0.001;
    };
  return mat;
}
