import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createCameraFade, cameraVisibility } from '../src/ui/camera-fade.js';
test('close-camera fade preserves opaque rendering, earlier shader hooks and actor transforms, then restores ownership',()=>{
 const root=new THREE.Group(),material=new THREE.MeshStandardMaterial(),mesh=new THREE.Mesh(new THREE.BoxGeometry(1,2,1),material);root.add(mesh);
 const earlier=shader=>{shader.uniforms.earlier={value:1}};material.onBeforeCompile=earlier;const cache=material.customProgramCacheKey;
 const actor={root,kind:'rex'},camera=new THREE.PerspectiveCamera(),fade=createCameraFade();camera.position.set(0,1.5,.8);fade.update(actor,camera,1);
 assert(fade.visibility<.1);assert.equal(material.transparent,false);assert.equal(material.opacity,1);assert.deepEqual(root.position.toArray(),[0,0,0]);
 const shader={uniforms:{},fragmentShader:'#include <common>\n#include <dithering_fragment>'};material.onBeforeCompile(shader);assert.equal(shader.uniforms.earlier.value,1);assert(shader.fragmentShader.includes('discard'));assert(shader.uniforms.playerVisibility.value<.1);
 camera.position.z=6;fade.update(actor,camera,1);assert(fade.visibility>.99);fade.dispose();assert.equal(material.onBeforeCompile,earlier);assert.equal(material.customProgramCacheKey,cache);
 assert.equal(cameraVisibility(6),1);assert.equal(cameraVisibility(.2),0);
});
