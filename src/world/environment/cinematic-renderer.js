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
  return min(c,vec3(7.)) * smoothstep(.89,2.4,peak);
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
// Find the edge in compressed luminance so bright weapons do not dominate
// a dark silhouette. Blend along that edge only and reject out-of-range samples.
float brightness(vec3 c){
  float y=dot(c,vec3(.299,.587,.114));
  return y/(.25+y);
}
vec3 resolveEdges(){
  vec3 center=texture2D(source,vUv).rgb;
  vec2 d=.72*pixel;
  vec3 nw=texture2D(source,vUv+vec2(-d.x,d.y)).rgb;
  vec3 ne=texture2D(source,vUv+d).rgb;
  vec3 sw=texture2D(source,vUv-d).rgb;
  vec3 se=texture2D(source,vUv+vec2(d.x,-d.y)).rgb;
  vec4 y=vec4(brightness(nw),brightness(ne),brightness(sw),brightness(se));
  float mid=brightness(center);
  float lo=min(mid,min(min(y.x,y.y),min(y.z,y.w)));
  float hi=max(mid,max(max(y.x,y.y),max(y.z,y.w)));
  if(hi-lo<max(.04,.125*hi))
    return max(vec3(0.),center+.12*(center-(nw+ne+sw+se)*.25));
  vec2 dir=vec2(y.z+y.w-y.x-y.y,y.x+y.z-y.y-y.w);
  float bias=max(.015,dot(y,vec4(.024)));
  dir=pixel*clamp(dir/(min(abs(dir.x),abs(dir.y))+bias),-5.,5.);
  vec3 inner=.5*(texture2D(source,vUv+dir/6.).rgb+texture2D(source,vUv-dir/6.).rgb);
  vec3 outer=.5*inner+.25*(texture2D(source,vUv+dir*.5).rgb+texture2D(source,vUv-dir*.5).rgb);
  float value=brightness(outer);
  return mix(center,value<lo||value>hi ? inner : outer,.82);
}
void main(){
  vec3 surface=resolveEdges();
  vec3 halo=texture2D(nearGlow,vUv).rgb*.16 + texture2D(midGlow,vUv).rgb*.14 + texture2D(farGlow,vUv).rgb*.12;
  vec3 c=surface*occlusion()+halo*strength;
  vec2 p=(vUv-.5)*2.;
  c*=1.-.17*smoothstep(.39,1.9,dot(p,p));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  vec3 display=gl_FragColor.rgb;
  float luma=dot(display,vec3(.2126,.7152,.0722));
  float mid=4.*luma*(1.-luma);
  display=mix(vec3(luma),display,1.045);
  display+=mix(vec3(-.028,.014,.054),vec3(.025,.006,-.018),smoothstep(.06,.56,luma))*mid;
  display+=.075*mid*(luma-.36);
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

// Require sustained pressure. Ignore loading, pausing and background tabs.
// Recovery is deliberately slower to avoid visible resolution oscillation.
export function frameBudget() {
  let previous,
    scale = 1,
    stalled = 0,
    samples = 0,
    elapsed = 0,
    stable = 0;
  return {
    sample(now) {
      const dt = now - previous;
      previous = now;
      if (!(dt > 0) || dt > 2000 || globalThis.document?.hidden) {
        elapsed = samples = stable = stalled = 0;
        return scale;
      }
      // A struggling device should not have to present 45 more slow frames.
      stalled = dt > 80 ? stalled + 1 : 0;
      if (stalled >= 8 && scale > 0.7) {
        elapsed = samples = stable = stalled = 0;
        scale = 0.7;
        return scale;
      }
      elapsed += Math.min(dt, 80);
      if (++samples < 45) return scale;
      const ms = elapsed / samples;
      elapsed = samples = 0;
      if (ms > 24) scale = Math.max(0.7, Math.round(scale * 20 - 2) / 20);
      stable = ms < 18 ? stable + 1 : 0;
      if (stable >= 3) {
        stable = 0;
        scale = Math.min(1, scale + 0.05);
      }
      return scale;
    },
  };
}

// Opt in on the game URL. No GPU readback or frame-history allocation
// during normal play. Times include simulation and the browser's frame pacing.
function collectFrames(renderer) {
  let last,
    frames = [];
  const info = renderer.info,
    autoReset = info.autoReset;
  info.autoReset = false;
  return {
    tick(width, height) {
      const now = performance.now(),
        ms = now - last;
      last = now;
      if (ms > 0 && !document.hidden) frames.push(ms);
      if (frames.length === 120) {
        frames.sort((a, b) => a - b);
        console.info('Render stats', {
          width,
          height,
          medianMs: +((frames[59] + frames[60]) * 0.5).toFixed(1),
          p95Ms: +frames[113].toFixed(1),
          worstMs: +frames[119].toFixed(1),
          calls: info.render.calls,
          triangles: info.render.triangles,
          textures: info.memory.textures,
        });
        frames = [];
      }
      info.reset();
    },
    dispose() {
      info.autoReset = autoReset;
    },
  };
}

export function cinematicRenderer(renderer, strength = 1, adaptive = true) {
  const stats =
    new URLSearchParams(globalThis.location?.search).get('renderStats') === '1'
      ? collectFrames(renderer)
      : null;
  let budget = frameBudget();
  const supported =
    readQol().cinematicLight !== false && renderer.extensions.has('EXT_color_buffer_float');
  let passes,
    failed = false;
  function release() {
    if (passes) budget = frameBudget();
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
          const pressure = adaptive ? budget.sample(performance.now()) : 1;
          const scale = Math.min(1, Math.sqrt(4200000 / (width * height))) * pressure;
          const w = Math.max(1, Math.round(width * scale)),
            h = Math.max(1, Math.round(height * scale));
          scene.userData?.setShadowScale?.(pressure);
          stats?.tick(w, h);
          passes.draw(scene, camera, w, h, strength);
          return;
        } catch (error) {
          renderer.setRenderTarget(null);
          failed = true;
          console.warn('Switched to direct rendering', error);
        }
      }
      release();
      stats?.tick(width, height);
      renderer.render(scene, camera);
    },
    dispose() {
      stats?.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', release);
      release();
    },
  };
}
