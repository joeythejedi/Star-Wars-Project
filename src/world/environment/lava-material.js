import { THREE } from '../geometry/frontlines-primitives.js';

export function createLavaMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 cell = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(cell), hash(cell + vec2(1., 0.)), f.x),
                   mix(hash(cell + vec2(0., 1.)), hash(cell + vec2(1., 1.)), f.x), f.y);
      }
      void main() {
        vec2 p = vUv * 80. + vec2(time * .035, -time * .05);
        float crustNoise = (noise(p) + noise(p * 2.1) * .5 + noise(p * 4.3) * .25) / 1.75;
        float cracks = 1. - smoothstep(.035, .15, abs(crustNoise - .5));
        float pulse = .5 + .35 * sin(time * .7 + crustNoise * 17.);
        vec3 hot = mix(vec3(1., .17, .012), vec3(1., .72, .14), pulse);
        vec3 crust = vec3(.075, .025, .018) + crustNoise * vec3(.07, .025, .01);
        gl_FragColor = vec4(mix(crust, hot, pow(cracks, .7)), 1.);
      }
    `,
  });
}
