import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { createBattleCoordination } from '../src/combat/battle-coordination.js';
import { treatmentCompatible, treatmentVisible } from '../src/combat/support-care.js';
const unit=(kind,variant,x,z,hp=100,faction)=>{const root=new THREE.Group();root.position.set(x,0,z);return {kind,variant,hp,maxHp:100,faction,root};};
const api={safe:()=>true,clear:()=>true,direction:(a,b)=>b.clone().sub(a).normalize()};
test('wounded troops seek compatible support, healthy guards cover leaders, and withdrawal expires instead of hiding forever',()=>{
 const commander=unit('droid','commander',0,-10,25),guard=unit('heavy','heavy',2,-11),patient=unit('clone','clone-trooper',-4,-10,20,'republic'),medic=unit('clone','clone-medic',-6,-14,100,'republic');
 const enemies=[commander,guard,patient,medic],coord=createBattleCoordination(api),player=new THREE.Vector3();coord.update(enemies,player,0);
 assert.equal(patient.unitOrder.label,'WITHDRAWING TO MEDIC');assert.equal(coord.directive(patient).canFire,false);assert.equal(medic.unitOrder.label,'TREATMENT POSITION');assert.equal(guard.unitOrder.label,'COVERING RETREAT');
 const ready=patient.clinicReady;coord.update(enemies,player,0);assert.equal(patient.clinicReady,ready);coord.update(enemies,player,4);assert.notEqual(patient.unitOrder?.label,'WITHDRAWING TO MEDIC');
 coord.reset();coord.update(enemies,player,0);assert.equal(patient.unitOrder.label,'WITHDRAWING TO MEDIC');
});
test('repair/medical care respects physiology, life state, heroes and actual line of sight',()=>{
 const droid=unit('droid','droid',0,0,20),clone=unit('clone','clone-trooper',1,0,20,'republic'),repair=unit('droid','repair',0,-2),medic=unit('clone','clone-medic',0,-3,100,'republic');
 assert(treatmentCompatible(repair,droid));assert(!treatmentCompatible(repair,clone));assert(treatmentCompatible(medic,clone));assert(!treatmentCompatible(medic,droid));
 droid.hp=0;assert(!treatmentCompatible(repair,droid));clone.objectiveBoss=true;assert(!treatmentCompatible(medic,clone));assert.equal(treatmentVisible(repair,droid,()=>false),false);
 const elevated=unit('clone','clone-medic',0,-3,100,'republic');elevated.root.position.y=6;clone.objectiveBoss=false;const coord=createBattleCoordination(api);coord.update([clone,elevated],new THREE.Vector3(),0);assert(!clone.unitOrder);
});

test('treatment rendezvous uses a safe side when the ground behind a healer is blocked',()=>{
 const patient=unit('clone','clone-trooper',3,-10,20,'republic'),medic=unit('clone','clone-medic',0,-10,100,'republic');
 const coord=createBattleCoordination({...api,safe:p=>p.z>=-10});coord.update([patient,medic],new THREE.Vector3(),0);assert.equal(patient.unitOrder.point.z,-10);assert.equal(Math.abs(patient.unitOrder.point.x),2);
});
