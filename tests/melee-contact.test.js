import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { meleeContactPoint, createMeleeContact } from '../src/combat/melee-contact.js';
import { reactToDamage } from '../src/combat/enemy-reactions.js';
test('melee contact lies on the facing body surface and works for very large targets',()=>{
 const player={x:0,y:0,z:0};const p=meleeContactPoint(player,{x:0,y:0,z:-3});assert.equal(p.z,-2.45);assert.equal(p.y,1.45);
 const giant=meleeContactPoint(player,{x:0,y:0,z:-10},8);assert.equal(giant.z,-3);assert.equal(giant.y,1.45);
 const enemy={kind:'heavy',root:new THREE.Group(),maxHp:100};reactToDamage(enemy,10,{},new THREE.Vector3(3,0,-2));assert.equal(enemy.reaction.side,1);reactToDamage(enemy,10,{},new THREE.Vector3(-3,0,2));assert.equal(enemy.reaction.side,-1);assert.equal(enemy.reaction.forward,1);
});
test('repeated contacts reuse a fixed burst pool, pause freezes it and reset/dispose release it',()=>{
 const scene=new THREE.Scene(),fx=createMeleeContact(scene),root=scene.children[0],geometries=root.children.map(c=>c.geometry);
 for(let i=0;i<1000;i++)fx.hit(new THREE.Vector3(1,1,-2),new THREE.Vector3(0,0,-1),i%2===0);
 assert.equal(root.children.length,10);assert.deepEqual(root.children.map(c=>c.geometry),geometries);
 fx.update(.04,true);const before=[...root.children[0].geometry.attributes.position.array];fx.update(5,false);assert(!root.visible);assert.deepEqual([...root.children[0].geometry.attributes.position.array],before);
 fx.update(.5,true);assert(root.children.every(c=>!c.visible));fx.reset();fx.dispose();assert.equal(scene.children.length,0);
});
