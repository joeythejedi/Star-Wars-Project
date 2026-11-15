import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createOffscreenThreats } from '../src/combat/offscreen-threats.js';
import { createSoundCaptions, publishSoundCaption } from '../src/audio/sound-captions.js';
function node(){return {children:[],style:{},setAttribute(){},append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},remove(){}};}
test('long-running threat and caption HUDs reuse stable DOM rather than allocate each frame',()=>{
 const previous=globalThis.document;
 const document=new EventTarget();let created=0;
 document.createElement=()=>{created++;return node()};document.body=node();globalThis.document=document;
 try {
  const camera=new THREE.PerspectiveCamera(60,1,0.1,100);camera.lookAt(0,0,-1);camera.updateMatrixWorld();
  const hud=createOffscreenThreats(),listener={x:0,z:0}, threats=[{position:{x:-8,z:8},name:'A'},{position:{x:8,z:8},name:'B'}];
  for(let i=0;i<2000;i++)hud.update(true,listener,camera,threats);
  const root=document.body.children[0];assert.equal(root.children.length,2);assert.equal(created,3);
  hud.update(true,listener,camera,[]);assert(root.children.every(n=>n.hidden));
  hud.update(false,listener,camera,threats);assert(root.hidden);
  const captions=createSoundCaptions();publishSoundCaption('Incoming slam',{x:0,z:10});captions.update(.01,true,listener,{x:0,z:-1});
  const after=created;for(let i=0;i<100;i++)captions.update(.001,true,listener,{x:0,z:-1});assert.equal(created,after);
  captions.update(3,true,listener,{x:0,z:-1});assert(document.body.children[1].hidden);
  captions.dispose();hud.dispose();
 } finally {if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
