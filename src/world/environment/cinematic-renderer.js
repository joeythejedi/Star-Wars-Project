import { readQol } from '../../ui/qol-preferences.js';
import { THREE } from '../geometry/frontlines-primitives.js';

// Work in linear light until the final display pass. The world is drawn once,
// so animated rigs, transparent effects and shadows never need a second scene.
const vertexShader = `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

const reduceLight = `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 stepSize;
uniform bool first;
vec3 readLight(vec2 uv) {
  vec3 c = texture2D(source, uv).rgb;
  if (!first) return c;
  float peak = max(c.r, max(c.g,c.b));
  // Soft knee keeps dim surfaces dark and gives coloured emitters a halo.
  return min(c,vec3(12.)) * smoothstep(.52,1.65,peak);
}
void main(){
  vec2 d = stepSize;
  vec3 light = readLight(vUv)*4.;
  light += readLight(vUv+d)+readLight(vUv-d);
  light += readLight(vUv+vec2(d.x,-d.y))+readLight(vUv+vec2(-d.x,d.y));
  gl_FragColor = vec4(light*.125,1.);
}`;

const finish = `
varying vec2 vUv;
uniform sampler2D source, depthMap, nearGlow, midGlow, farGlow;
uniform vec2 pixel;
uniform float zNear,zFar,projectionScale,strength;
float distanceAt(vec2 uv){
  float depth=texture2D(depthMap,uv).r;
  return zNear*zFar/(zFar-depth*(zFar-zNear));
}
// Opposite samples cancel on a slope. Reject distant silhouettes so they
// cannot leave a dark outline on the sky or another wall across the set.
float valley(vec2 delta,float z,float span){
  vec2 gap=z-vec2(distanceAt(vUv+delta),distanceAt(vUv-delta));
  vec2 angle=gap*inversesqrt(gap*gap+span*span);
  angle*=1.-smoothstep(vec2(.35),vec2(1.3),abs(gap));
  return max(0., angle.x+angle.y-.09);
}
float occlusion(){
  float z=distanceAt(vUv);
  if(z>48.) return 1.;
  float scale=clamp(projectionScale*.32/z,4.,28.);
  vec2 r=pixel*scale;
  float span=z*scale/projectionScale;
  float shade=valley(vec2(r.x*.34,0.),z,span*.34)+valley(vec2(0.,r.y*.34),z,span*.34)
     +valley(r*vec2(.62,.62),z,span*.88)+valley(r*vec2(.62,-.62),z,span*.88);
  return 1.-min(.48,shade*.165)*(1.-smoothstep(22.,48.,z));
}
void main(){
  vec3 center = texture2D(source,vUv).rgb;
  vec3 alongX = texture2D(source,vUv-vec2(pixel.x,0.)).rgb+texture2D(source,vUv+vec2(pixel.x,0.)).rgb;
  vec3 alongY = texture2D(source,vUv-vec2(0.,pixel.y)).rgb+texture2D(source,vUv+vec2(0.,pixel.y)).rgb;
  vec3 avg=(alongX+alongY)*.25;
  // Lightly blend high contrast subpixel edges. Preserve material detail elsewhere.
  float edge=length(center-avg)/(.17+length(center+avg));
  vec3 surface=mix(center,avg,.42*smoothstep(.15,.65,edge));
  vec3 halo=texture2D(nearGlow,vUv).rgb*.14 + texture2D(midGlow,vUv).rgb*.19 + texture2D(farGlow,vUv).rgb*.24;
  vec3 c=surface*occlusion()+halo*strength;
  vec2 p=(vUv-.5)*2.;
  c*=1.-.17*smoothstep(.39,1.9,dot(p,p));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  vec3 display=gl_FragColor.rgb;
  float luma=dot(display,vec3(.2126,.7152,.0722));
  display=mix(vec3(luma),display,1.07);
  display+=vec3(-.016,.006,.026)*4.*luma*(1.-luma)*(1.-smoothstep(.08,.55,luma));
  gl_FragColor.rgb=max(vec3(0.),display);
  #include <colorspace_fragment>
}`;

function createPasses(renderer) {
  const world = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  const glow = Array.from(
    { length: 5 },
    () =>
      new THREE.WebGLRenderTarget(1, 1, {
        type: THREE.HalfFloatType,
        depthBuffer: false,
      })
  );
  function shader(fragmentShader, values) {
    const uniforms = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, { value }])
    );
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
  }
  const reduce = shader(reduceLight, { source: null, stepSize: new THREE.Vector2(), first: false });
  const output = shader(finish, {
    source: world.texture,
    depthMap: world.depthTexture,
    nearGlow: glow[0].texture,
    midGlow: glow[2].texture,
    farGlow: glow[4].texture,
    pixel: new THREE.Vector2(),
    zNear: 0,
    zFar: 0,
    projectionScale: 0,
    strength: 0,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), reduce);
  quad.frustumCulled = false;
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    dispose() {
      for (const resource of [world, ...glow, reduce, output, quad.geometry]) resource.dispose();
    },
    draw(scene, camera, w, h, strength) {
      world.setSize(w, h);
      renderer.setRenderTarget(world);
      renderer.render(scene, camera);
      quad.material = reduce;
      let input = world;
      for (const target of glow) {
        target.setSize(Math.max(1, input.width >> 1), Math.max(1, input.height >> 1));
        reduce.uniforms.first.value = input === world;
        reduce.uniforms.source.value = input.texture;
        reduce.uniforms.stepSize.value.set(0.9 / input.width, 0.9 / input.height);
        renderer.setRenderTarget(target);
        renderer.render(quad, flat);
        input = target;
      }
      const u = output.uniforms;
      u.pixel.value.set(1 / w, 1 / h);
      u.zNear.value = camera.near;
      u.zFar.value = camera.far;
      u.projectionScale.value = camera.projectionMatrix.elements[5] * h * 0.5;
      u.strength.value = strength;
      quad.material = output;
      renderer.setRenderTarget(null);
      renderer.render(quad, flat);
    },
  };
}

export function cinematicRenderer(renderer, strength = 1) {
  const supported =
    readQol().cinematicLight !== false && renderer.extensions.has('EXT_color_buffer_float');
  let passes,
    failed = false;
  function release() {
    passes?.dispose();
    passes = null;
  }
  renderer.domElement.addEventListener('webglcontextlost', release);
  return {
    // Cap intermediate buffers on high-DPI displays while keeping native UI resolution.
    render(scene, camera, enabled = true) {
      const { width, height } = renderer.domElement;
      if (enabled && supported && !failed && width > 0 && height > 0) {
        try {
          passes ??= createPasses(renderer);
          const scale = Math.min(1, Math.sqrt(4200000 / (width * height)));
          passes.draw(
            scene,
            camera,
            Math.round(width * scale),
            Math.round(height * scale),
            strength
          );
          return;
        } catch (error) {
          renderer.setRenderTarget(null);
          failed = true;
          console.warn('Switched to direct rendering', error);
        }
      }
      release();
      renderer.render(scene, camera);
    },
    dispose() {
      renderer.domElement.removeEventListener('webglcontextlost', release);
      release();
    },
  };
}
