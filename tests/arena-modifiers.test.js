import test from 'node:test';
import assert from 'node:assert/strict';
import { modifyArenaWave, arenaRecordKey, arenaModifier } from '../src/modes/arena/arena-modifiers.js';
import { arenaWave } from '../src/modes/arena/survival-arena-rules.js';
import { readArenaSetup, arenaSetupURL } from '../src/modes/arena/arena-setup.js';
test('optional encounters preserve standard records and bounded distinct populations',()=>{
 const roster={troops:['droid'],heroes:['maul','vader'],kaijus:['gorog','wampa']};
 for(let wave=1;wave<=80;wave++) {
  const base=arenaWave(wave,roster,()=>0), original=JSON.stringify(base);
  assert.equal(modifyArenaWave(base,'standard',roster),base);
  for(const rule of ['rivals','beasts']) {
   const plan=modifyArenaWave(base,rule,roster,()=>0);
   assert.equal(plan.members.length,base.members.length);
   assert.equal(plan.health,base.health);assert.equal(plan.damage,base.damage);
   if(wave >= (rule==='rivals'?2:3))assert(plan.members.some(m=>m.type===(rule==='rivals'?'hero':'kaiju')));
  }
  assert.equal(JSON.stringify(base),original);
 }
 assert.equal(arenaRecordKey('rex','geonosis','hard'),'rex:geonosis:hard');
 assert.notEqual(arenaRecordKey('rex','geonosis','hard','rivals'),arenaRecordKey('rex','geonosis','hard'));
 assert.equal(arenaModifier('invalid').id,'standard');
 const url=new URL(arenaSetupURL('rex','geonosis','hard',true,'beasts'),'http://local');
 assert.equal(readArenaSetup(null,url.searchParams).modifier,'beasts');
});
