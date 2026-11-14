import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenaAttackSchedule } from '../src/modes/arena/survival-arena-attacks.js';
test('giants alternate full windups with a clear gap and never overlap lingering hazards',()=>{
 const make=()=>({arenaGiant:{state:{attack:null,hazards:[],nextAttack:0,recovery:0}}});
 const a=make(),b=make(),c=make(),enemies=[a,b,c],schedule=createArenaAttackSchedule();
 schedule.update(enemies,.05);assert(a.arenaGiant.allowAttack);assert(!b.arenaGiant.allowAttack);
 a.arenaGiant.state.attack={};schedule.update(enemies,.05);assert(enemies.every(e=>!e.arenaGiant.allowAttack));
 a.arenaGiant.state.attack=null;a.arenaGiant.state.hazards=[{}];schedule.update(enemies,.05);assert(enemies.every(e=>!e.arenaGiant.allowAttack));
 a.arenaGiant.state.hazards=[];schedule.update(enemies,.05);assert(enemies.every(e=>!e.arenaGiant.allowAttack));
 schedule.update(enemies,1);assert(b.arenaGiant.allowAttack);assert(!a.arenaGiant.allowAttack);
 b.arenaGiant.state.attack={};schedule.update(enemies,.05);b.arenaGiant.state.attack=null;schedule.update(enemies,1);assert(c.arenaGiant.allowAttack);
 c.dead=true;schedule.reset();schedule.update(enemies,.05);assert(a.arenaGiant.allowAttack);
});
