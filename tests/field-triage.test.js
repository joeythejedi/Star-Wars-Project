import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { triageTarget, applyAllyTriage } from '../src/combat/field-triage.js';
import { createReinforcementAbilities } from '../src/characters/abilities/clone-wars-reinforcement-abilities.js';
import { heroAbilitySpecs } from '../src/modes/kaiju/kaiju-abilities.js';
import { castKaijuHero } from '../src/modes/kaiju/kaiju-hero-abilities.js';
const unit=(hp=20,x=2)=>{const root=new THREE.Group();root.position.x=x;return {root,hp,maxHp:100,kind:'clone-trooper',down:false,dead:false};};
test('triage prioritizes living casualties, excludes machines, cover, range and ended bleed-outs, and caps aid',()=>{
 const caster=unit(80,0), wounded=unit(10), casualty=unit(0,3);Object.assign(casualty,{down:true,bleedout:2});
 const dead=unit(0,1);Object.assign(dead,{down:true,bleedout:0});const far=unit(1,11),machine=unit(1,1);machine.kind='droid';
 let target=triageTarget(caster,[wounded,casualty,dead,far,machine],()=>true);
 assert.equal(target.unit,casualty);assert.equal(target.amount,35);assert.equal(applyAllyTriage(target),35);assert.equal(casualty.down,false);assert.equal(casualty.bleedout,0);
 target=triageTarget(caster,[wounded,dead,far,machine],()=>false);assert.equal(target.self,true);assert.equal(target.amount,20);
 caster.hp=99;assert.equal(triageTarget(caster,[],()=>true).amount,1);
 caster.hp=1;caster.maxHp=40;assert.equal(triageTarget(caster,[],()=>true).amount,9.6);
 caster.hp=40;assert.equal(triageTarget(caster,[dead,far,machine],()=>true),null);
 casualty.down=true;casualty.bleedout=0;assert.equal(applyAllyTriage({...target,unit:casualty,self:false}),0);
});
test('Barriss activates exactly one medical transaction, without a passive regeneration buff',()=>{
 let casts=0;const notices=[];const c=createReinforcementAbilities({triage:()=>{casts++;return {success:true,name:'SCOUT'};},feedback(){},notice:t=>notices.push(t)});
 assert(c.activate('barriss'));assert.equal(casts,1);assert.match(notices[0],/SCOUT/);assert.equal(heroAbilitySpecs.barriss.heal,undefined);
});
test('Kaiju triage heals once, stays bounded and rejects full health without creating an effect',()=>{
 const s={player:{x:0,y:0,z:0,yaw:0},minions:[],phase:0,serial:0,status:'playing'}, health={hp:170};
 const api={weak:()=>({x:0,y:20,z:0}),exposed:()=>false,notice(){}};
 assert.equal(castKaijuHero(s,'barriss',health,api),true);assert.equal(health.hp,180);assert.equal(s.heroAbility.heal,undefined);assert.equal(s.abilityVisual.target.y,0);
 s.heroAbility=null;s.abilityVisual=null;assert.equal(castKaijuHero(s,'barriss',health,api),false);assert.equal(s.heroAbility,null);assert.equal(s.abilityVisual,null);
});

test('medical shelters own real cover, restore completed care from relay flags, freeze on pause and release resources',async()=>{
 const paint=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>paint})};
 const {createFieldHospital}=await import('../src/story/field-hospital.js');
 const scene=new THREE.Scene(), relays=[[-26,6],[26,-14],[-8,-40]].map(([x,z])=>{const group=new THREE.Group();group.position.set(x,0,z);group.add(new THREE.Group());scene.add(group);return {group,active:true};}),obstacles=relays.map(r=>({x:r.group.position.x,z:r.group.position.z,relay:true,w:1,d:1,h:4})),released=[];
 const h=createFieldHospital(scene,relays,obstacles,'story-barriss-1',u=>{u.friendlyTag.dispose();u.root.removeFromParent();released.push(u);});
 assert.equal(h.patients.length,3);assert(obstacles.slice(0,3).every(o=>o.disabled));assert.equal(obstacles.length,18);
 const patient=h.patients[2];assert(Math.abs(patient.skin.links.find(l=>l.node===patient.body).bone.rotation.x+Math.PI/2)<0.001);assert.equal(patient.weapon.visible,false);h.complete(relays[2]);relays[2].active=false;const before=patient.root.position.toArray();h.update(0);assert.deepEqual(patient.root.position.toArray(),before);h.update(2);assert(patient.root.position.x>relays[2].group.position.x+1.9);h.update(2);assert.equal(patient.down,false);assert.equal(patient.root.position.z,-45.8);
 h.restored();assert.equal(h.patients.length,2);assert.equal(patient.root.position.z,-45.8);assert.equal(patient.careTime,4);
 h.dispose();assert.equal(obstacles.length,3);assert(obstacles.every(o=>o.disabled===undefined));assert.equal(released.length,3);
 const absent=createFieldHospital(scene,relays,obstacles,'story-barriss-2',()=>assert.fail());assert.equal(absent.patients.length,0);absent.dispose();
});
