import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../src/world/geometry/frontlines-primitives.js';
import {createEngineeringProbe} from '../src/combat/engineering-probe.js';
import {createEngineeringYard} from '../src/story/engineering-yard.js';
import {createEngineeringProbeVisuals} from '../src/characters/effects/engineering-probe-visuals.js';
import {abilityTargetInReach,castKaijuHero,updateKaijuHero} from '../src/modes/kaiju/kaiju-hero-abilities.js';
test('probe fires four bounded, cover-aware single-target pulses, suspends with F and never heals',()=>{
 const actor={root:new THREE.Group()},enemy={root:new THREE.Group(),hp:100,kind:'droid'};enemy.root.position.z=-4;
 let clear=true,shots=0;const controller=createEngineeringProbe({actor:()=>actor,enemies:()=>[enemy],yaw:()=>0,clear:()=>clear,damage:(e,n)=>e.hp-=n,probeShot:()=>shots++,notice(){}});
 controller.activate();controller.update(2,true);assert.equal(enemy.hp,100);assert.equal(controller.presentation().remaining,6);
 controller.update(.39,false);assert.equal(enemy.hp,100);controller.update(.02,false);assert.equal(enemy.hp,80);assert.equal(enemy.stun,.65);
 clear=false;controller.update(1.4,false);assert.equal(enemy.hp,80);clear=true;enemy.kind='clone-trooper';controller.update(1.4,false);assert.equal(enemy.hp,68);controller.update(1.4,false);assert.equal(enemy.hp,56);controller.update(10,false);assert.equal(shots,3);assert.equal(controller.presentation(),null);
 controller.activate();controller.reset();controller.update(10,false);assert.equal(shots,3);
});
test('physical power routing accepts any order, never completes a capped socket, supports one nearby remote repair and restores save flags',()=>{
 const scene=new THREE.Scene(),relays=[[-27,-5],[27,-18],[-4,-39]].map(([x,z])=>{const group=new THREE.Group();group.position.set(x,0,z);group.add(new THREE.Group());scene.add(group);return {group,active:true};}),obstacles=relays.map(r=>({relay:true,x:r.group.position.x,z:r.group.position.z,w:1,d:1,h:4}));let completions=0,sounds=0;
 const yard=createEngineeringYard(scene,relays,obstacles,'story-tech-1',{complete:r=>{assert(r.active);r.active=false;completions++;},sound:()=>sounds++,notice(){}});
 assert.equal(obstacles.length,15);assert(obstacles.slice(0,3).every(o=>o.disabled));assert.equal(yard.has(relays[2]),true);
 yard.tap(relays[2]);assert.equal(completions,0);yard.tap(relays[2]);assert.equal(completions,1);yard.tap(relays[2]);assert.equal(completions,1);
 const p=relays[0].group.position.clone().add(new THREE.Vector3(0,0,3));assert.equal(yard.assist(p,()=>false),null);assert(yard.assist(p,()=>true));assert.equal(completions,2);assert.equal(relays[1].active,true);
 yard.restored();const beam=scene.getObjectsByProperty('type','Line')[2],before=beam.material.opacity;yard.update(0);assert.equal(beam.material.opacity,before);
 yard.tap(relays[1]);assert.equal(completions,2);yard.tap(relays[1]);assert.equal(completions,3);assert(sounds>=5);
 yard.dispose();assert.equal(obstacles.length,3);assert(obstacles.every(o=>o.disabled===undefined));
 const absent=createEngineeringYard(scene,relays,obstacles,'story-tech-2',{complete:()=>assert.fail()});assert.equal(absent.enabled,false);assert.equal(absent.has(relays[0]),false);absent.dispose();
});
test('pooled probe follows the real bearer, shows only actual pulse targets and disposes all meshes',()=>{
 const scene=new THREE.Scene(),v=createEngineeringProbeVisuals(scene),event={hero:'tech',origin:{x:2,y:0,z:3},target:{x:5,y:1.6,z:6},elapsed:1,duration:6,probePulseAt:1};v.update(event);
 const probe=scene.getObjectByName('engineering-probe'),beam=scene.getObjectByName('probe-disruptor-beam');assert(probe.visible&&beam.visible);assert.equal(beam.geometry.attributes.position.getY(1),Math.fround(1.6));const count=scene.children.length;for(let i=0;i<50;i++)v.update({...event,elapsed:2});assert.equal(scene.children.length,count);assert.equal(beam.visible,false);v.update(null);assert.equal(probe.visible,false);v.dispose();assert.equal(scene.children.length,0);
});
test('Kaiju probe rechecks current direction and cover, chooses only one target and obeys armour gates',()=>{
 const s={player:{x:0,y:0,z:0,yaw:0},minions:[{id:'a',x:0,y:1,z:4,hp:100,warning:0},{id:'b',x:0,y:1,z:6,hp:100,warning:0}],scenery:[],beast:{phases:[{count:1}]},completed:0,phase:0,serial:0,status:'playing',effects:[]},health={hp:180};let hits=[];
 const api={weak:()=>({id:'weak',x:0,y:12,z:4}),exposed:()=>false,notice(){},hit:(_s,id,n)=>hits.push([id,n])};
 assert(castKaijuHero(s,'tech',health,api));updateKaijuHero(s,health,.3,{interact:true},api);assert.equal(hits.length,0);updateKaijuHero(s,health,.41,{},api);assert.deepEqual(hits,[['a',16]]);
 s.player.yaw=Math.PI;updateKaijuHero(s,health,1.4,{},api);assert.equal(hits.length,1);s.player.yaw=0;s.scenery=[{minX:-3,maxX:3,minY:0,maxY:10,minZ:1,maxZ:3}];updateKaijuHero(s,health,1.4,{},api);assert.equal(hits.length,1);
 assert(!abilityTargetInReach(s,{kind:'probe'},{x:0,y:30,z:1}));
});

test('Tech rival warns before deploying the same bounded probe and later pulses respect fresh cover',async()=>{
 const {prepareDuel,stepDuel}=await import('../src/modes/boss-battle/boss-battle-ai.js');
 const enemy=prepareDuel({root:new THREE.Group(),dead:false},'tech'),player=new THREE.Vector3(0,0,-4);let cover=false,harm=0,warnings=0;
 Object.assign(enemy,{signatureClock:0,cooldown:100,medkits:0,supportClock:100});
 const api={player,direction:new THREE.Vector3(0,0,-1),vector:(...p)=>new THREE.Vector3(...p),lineOfSight:()=>!cover,notice(){},pulse(){},warning:()=>warnings++,harm:n=>harm+=n,fire(){},displacePlayer(){},move(){}};
 stepDuel(enemy,.01,api);assert.equal(warnings,1);assert.equal(harm,0);assert.equal(enemy.castKind,'ion-probe');for(let i=0;i<40;i++)stepDuel(enemy,.04,api);assert(enemy.probeActive);assert.equal(harm,0);cover=true;for(let i=0;i<25;i++)stepDuel(enemy,.04,api);assert.equal(harm,0);cover=false;for(let i=0;i<150;i++)stepDuel(enemy,.04,api);assert(harm>0&&harm<=48);assert.equal(enemy.probeActive,null);
});
