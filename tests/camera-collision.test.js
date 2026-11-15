import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { constrainCamera, cameraCollisionRadius } from '../src/combat/battle-targeting.js';
const obstacle=(x,y,z,w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial());m.position.set(x,y,z);m.updateMatrixWorld();return m;};
test('camera footprint catches thin walls and lower corner cover while preserving the borrowed ray limits',()=>{
 const ray=new THREE.Raycaster();ray.near=.1;ray.far=42;const target=new THREE.Vector3(),desired=new THREE.Vector3(0,0,6);
 constrainCamera(target,desired,[obstacle(0,0,3,8,8,.1)],ray);assert(desired.z<2.8);assert.equal(ray.near,.1);assert.equal(ray.far,42);
 const corner=new THREE.Vector3(0,0,6);constrainCamera(target,corner,[obstacle(.17,-.17,3,.08,.08,.1)],ray);assert(corner.z<3,'diagonal lower camera footprint must collide');
 const open=new THREE.Vector3(0,0,6);constrainCamera(target,open,[],ray);assert.equal(open.z,6);
 const normal=new THREE.PerspectiveCamera(65,16/9,.1,100),wide=new THREE.PerspectiveCamera(65,6,.1,100);assert(cameraCollisionRadius(wide)>cameraCollisionRadius(normal));
});
