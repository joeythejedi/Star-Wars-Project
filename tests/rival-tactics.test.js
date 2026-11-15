import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../src/world/geometry/frontlines-primitives.js';
import { rivalTactic, rivalManoeuvre } from '../src/combat/rival-tactics.js';
import { prepareDuel, stepDuel } from '../src/modes/boss-battle/boss-battle-ai.js';
import { createSaberCombat } from '../src/combat/saber-combat.js';
test('character tactics distinguish pressure, patient duelling, range and wounded retreat',()=>{
 const pick=(hero,context)=>rivalManoeuvre(hero,context,()=>0);
 assert.equal(pick('maul',{distance:4,melee:true}),'rush');assert.equal(pick('vader',{distance:4,melee:true}),'advance');assert.equal(pick('dooku',{distance:4,melee:true}),'feint');
 assert.equal(pick('crosshair',{distance:8}),'retreat');assert.equal(pick('bossk',{distance:20,health:.3,recentHit:true}),'retreat');assert(rivalTactic('crosshair').range>rivalTactic('echo').range);assert(rivalTactic('jango').interval<rivalTactic('crosshair').interval);
});
test('counter guard has a cooldown, respects guard breaks and blocks frontal saber hits rather than just changing pose',()=>{
 assert.equal(prepareDuel({root:new THREE.Group()},'rex').maxGuard,0);
 const enemy=prepareDuel({kind:'obiwan',root:new THREE.Group()},'obiwan');enemy.signatureClock=99;
 const player=new THREE.Vector3(0,0,-3),api={player,direction:player.clone().normalize(),difficulty:'hard',playerAttacking:true,vector:(...n)=>new THREE.Vector3(...n),lineOfSight:()=>true,move(){},harm(){},fire(){},notice(){},pulse(){},warning(){},random:()=>0};
 stepDuel(enemy,.05,api);assert(enemy.duelGuard);assert(enemy.counterRest>2);
 const saber=createSaberCombat({player:()=>player,notice(){},pulse(){}});const guarded=saber.damage(enemy,{guardDamage:18},100);assert.equal(guarded,12);assert(enemy.guard<100);
 player.z=3;assert.equal(saber.damage(enemy,{guardDamage:18},100),100);
 enemy.guardBroken=1;api.playerAttacking=false;stepDuel(enemy,.05,api);assert(!enemy.duelGuard);assert.equal(saber.damage(enemy,{guardDamage:18},100),135);const cooldown=enemy.counterRest;api.playerAttacking=true;stepDuel(enemy,.05,api);assert(enemy.counterRest<cooldown);assert(!enemy.duelGuard);
});
