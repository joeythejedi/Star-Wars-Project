import { cloudMap } from './skylight.js';

// All patterns are in metres, independently of the size and UVs of the
// underlying mesh. Project onto geometry so actors and UI remain unaffected.
const patterns = {
  submerged: `
    vec2 current=metres*.046;
    float tide=texture2D(pattern,current+vec2(t,0.)).r;
    float crossTide=texture2D(pattern,current.yx*1.36-vec2(.7*t,.3*t)).r;
    float net=1.-smoothstep(.018,.16,abs(.57*tide+.43*crossTide-.47));
    float beam=texture2D(pattern,metres*vec2(.012,.002)+.12*t).r;
    diffuseColor.rgb*=.74+beam*.84;
    diffuseColor.rgb+=vec3(.035,.31,.33)*beam*(.11+net*.72);
  `,
  canopy: `
    float leaf=texture2D(pattern,metres*.037+t*.3).r;
    float openSky=texture2D(pattern,metres*.009+t*.06).r;
    float sunlit=smoothstep(.22,.65,.65*openSky+.35*leaf);
    diffuseColor.rgb*=mix(vec3(.46,.6,.66),vec3(1.16,1.1,.96),sunlit);
  `,
  coast: `
    float sand=texture2D(pattern,metres*.038).r;
    float dune=sin(metres.y*10.+metres.x*1.16+sand*5.);
    diffuseColor.rgb*=.79+.33*sand+.066*dune;
    float stripe=abs(abs(metres.x)-8.);
    float path=1.-smoothstep(.0,.65,stripe);
    diffuseColor.rgb*=1.-.48*path;
    float dash=step(.22,fract(metres.y*.32))*step(stripe,.12)*smoothstep(.28,.55,sand);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.66,.24),dash);
  `,
  glacier: `
    float frost=texture2D(pattern,metres*.016).r;
    float vein=texture2D(pattern,metres*.057+frost*.04).r;
    float crack=1.-smoothstep(.0,.036,abs(frost+.18*vein-.54));
    diffuseColor.rgb*=mix(vec3(.53,.79,1.),vec3(1.24,1.26,1.25),smoothstep(.19,.62,frost));
    diffuseColor.rgb+=vec3(.12,.27,.35)*crack*(1.-vein);
  `,
  basin: `
    float dust=texture2D(pattern,metres*.006).r;
    float wind=texture2D(pattern,metres*vec2(.009,.058)+dust*.1).r;
    diffuseColor.rgb*=mix(vec3(.53,.39,.27),vec3(1.28,1.23,1.22),wind*.36+dust*.64);
  `,
  metal: `
    float stain=texture2D(pattern,metres*.013).r;
    float band=abs(fract(metres.x*.08)-.5);
    float aisle=1.-smoothstep(.01,.035,band);
    diffuseColor.rgb*=.68+.58*stain-.23*aisle;
  `,
};

export function groundLight(material, kind) {
  const effect =
    patterns[kind] || patterns[kind === 'mist' ? 'canopy' : kind === 'caldera' ? 'basin' : 'metal'];
  const tile = cloudMap();
  const time = { value: 0 };
  const key = material.customProgramCacheKey(),
    compile = material.onBeforeCompile;
  if (
    (effect === patterns.canopy || effect === patterns.submerged) &&
    !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
    material.onBeforeRender = () => {
      time.value = performance.now() * 0.000009;
    };
  material.addEventListener('dispose', () => tile.dispose());
  material.customProgramCacheKey = () => key + '-ground-' + kind;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.pattern = { value: tile };
    shader.uniforms.flowTime = time;
    shader.vertexShader =
      'varying vec3 groundCoord;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      groundCoord=(modelMatrix*vec4(transformed,1.)).xyz;
    `
      );
    shader.fragmentShader =
      'varying vec3 groundCoord; uniform sampler2D pattern; uniform float flowTime;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      {
        vec2 metres=groundCoord.xz;
        float t=flowTime;
        ${effect}
      }
    `
      );
  };
  return material;
}
