import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { GLTFLoader } from '../vendor/three/addons/GLTFLoader.js';
import { clone } from '../vendor/three/addons/SkeletonUtils.js';
import { inspectCharacterArt, characterClips } from '../src/characters/models/character-art-contract.js';
import { createActor, animateActor } from '../src/characters/models/shared-character-actors.js';
import { bindArtPresentation, syncArtPresentation } from '../src/characters/models/character-art-retarget.js';
import { updateCharacterSkin } from '../src/characters/models/character-skin.js';
import { poseCharacterDance, clearCharacterDance } from '../src/characters/animation/character-dances.js';
import { characterAbilityGesture } from '../src/characters/animation/character-presentation.js';
import { animateCharacterFace } from '../src/characters/models/character-face.js';
import { animateCharacterArt } from '../src/characters/models/character-assets.js';
const paint = new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document = {createElement:()=>({getContext:()=>paint})};
globalThis.self = globalThis;
const manifest=JSON.parse(readFileSync(new URL('../assets/models/manifest.json',import.meta.url)));
const models=new Map();
for(const id of ['anakin','obiwan','ahsoka','maul']) {
 const entry=manifest.characters[id];
 const raw=readFileSync(new URL('../'+entry.file,import.meta.url));
 models.set(id,{raw,entry,gltf:await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')});
}
test('four original showcase assets meet skin, geometry, clip and cache contracts',()=>{
 for(const [id,{raw,entry,gltf}] of models){
  assert.equal(createHash('sha256').update(raw).digest('hex'),entry.sha256,id);
  const report=inspectCharacterArt(gltf);assert(report.valid,JSON.stringify(report));
  assert(report.triangles<35000&&report.materials<=16&&report.joints===29);
  assert(report.height>=1.9&&report.height<=2.2);
  assert.deepEqual(report.clips,characterClips);
  assert(raw.length<1_400_000);
  for(const clip of gltf.animations){
   const root=clone(gltf.scene),mix=new THREE.AnimationMixer(root),a=mix.clipAction(clip).play();
   for(let i=0;i<21;i++){
    mix.setTime(clip.duration*i/20);root.updateMatrixWorld(true);
    root.traverse(o=>assert([...o.matrixWorld.elements].every(Number.isFinite),id+clip.name));
    assert(root.getObjectByName('Root').position.length()<.001,'game owns root travel');
   }
   a.stop();mix.uncacheRoot(root);
  }
 }
});
test('separate skeletons preserve dances, personal E, jaw and blinking without moving the game capsule',()=>{
 for(const [id,{gltf}]of models){
  const actor=createActor(id,new THREE.Scene(),{authored:false}),root=clone(gltf.scene),other=clone(gltf.scene),joints=new Map();
  root.traverse(o=>{if(o.isBone)joints.set(o.name,o)});
  const presentation=bindArtPresentation(actor,root,joints);root.position.y=-1.1;actor.flipPivot.add(root);
  actor.authoredArt={root,presentation,mixer:new THREE.AnimationMixer(root),clips:gltf.animations,action:null,name:'',time:null};
  const capsule=actor.root.position.clone(),otherQ=other.getObjectByName('Shoulder_R').quaternion.clone();
  animateActor(actor,0,0);updateCharacterSkin(actor);
  const before=joints.get('Shoulder_R').quaternion.clone();
  poseCharacterDance(actor,id,'arrival',.9);updateCharacterSkin(actor);
  assert(before.angleTo(joints.get('Shoulder_R').quaternion)>.02,id+' dance');
  clearCharacterDance(actor);characterAbilityGesture(actor,1);
  for(let i=0;i<20;i++){animateActor(actor,1+i*.02,0);updateCharacterSkin(actor)}
  assert(joints.get('Shoulder_R').quaternion.angleTo(before)>.01,id+' E');
  assert.deepEqual(actor.root.position,capsule);
  assert.deepEqual(other.getObjectByName('Shoulder_R').quaternion.toArray(),otherQ.toArray());
  assert(actor.face,id+' speech rig');
  for(let i=0;i<10;i++)animateCharacterFace(actor,.05,{speaker:id,level:.8});syncArtPresentation(actor);
  assert(joints.get('Jaw').quaternion.angleTo(presentation.jawBase)>.1);
  const speech=joints.get('Jaw').quaternion.clone();animateCharacterFace(actor,0,{speaker:id,level:0});syncArtPresentation(actor);assert.deepEqual(joints.get('Jaw').quaternion.toArray(),speech.toArray());
  let blink=false;for(let i=0;i<100;i++){animateCharacterFace(actor,.05);syncArtPresentation(actor);blink ||=joints.get('Eyelid_L').scale.y>.5}assert(blink);
 }
});
test('consecutive saber strikes resample actual swing progress, not leftover clip time',()=>{
 for(const [id,{gltf}]of models){
  const root=clone(gltf.scene),actor={kind:id,blade:true,artChain:1,authoredArt:{root,mixer:new THREE.AnimationMixer(root),clips:gltf.animations,name:'',time:null}};
  animateCharacterArt(actor,1,0,.1,false,-1);assert.equal(actor.authoredArt.name,'Light1');
  animateCharacterArt(actor,1.02,0,.95,false,-1);assert(actor.authoredArt.action.time<.03);
  actor.artChain=2;animateCharacterArt(actor,1.04,0,.5,false,-1);assert.equal(actor.authoredArt.name,'Light2');
 }
});
test('runtime instances have independent fade materials and skeletons; releasing one keeps shared geometry usable',async()=>{
 const {loadCharacterArt,releaseCharacterArtIn}=await import('../src/characters/models/character-assets.js');
 const previous=globalThis.fetch;globalThis.fetch=async url=>new Response(readFileSync(new URL('../'+String(url).split('?')[0],import.meta.url)));
 try{
  const scene=new THREE.Scene(),a=createActor('anakin',scene,{authored:false}),b=createActor('anakin',scene,{authored:false});
  loadCharacterArt(a);loadCharacterArt(b);assert.deepEqual(await Promise.all([a.artReady,b.artReady]),[true,true]);
  let ma,mb;a.authoredArt.root.traverse(o=>{if(o.isSkinnedMesh)ma=o});b.authoredArt.root.traverse(o=>{if(o.isSkinnedMesh)mb=o});
  assert.equal(ma.geometry,mb.geometry);assert.notEqual(ma.material,mb.material);assert.notEqual(ma.skeleton,mb.skeleton);
  let geometryDisposed=0,materialDisposed=0;ma.geometry.addEventListener('dispose',()=>geometryDisposed++);ma.material.addEventListener('dispose',()=>materialDisposed++);
  releaseCharacterArtIn(a.root);assert.equal(a.authoredArt,null);assert.equal(materialDisposed,1);assert.equal(geometryDisposed,0);assert(b.authoredArt.root.parent);assert.equal(a.weapon.parent,a.wrists[1]);
  releaseCharacterArtIn(a.root);assert.equal(materialDisposed,1);releaseCharacterArtIn(scene);assert.equal(b.authoredArt,null);
  const pending=createActor('maul',scene,{authored:false});loadCharacterArt(pending);releaseCharacterArtIn(pending.root);assert.equal(await pending.artReady,false);assert.equal(pending.authoredArt,undefined);
 }finally{globalThis.fetch=previous;}
});
