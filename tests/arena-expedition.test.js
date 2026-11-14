import test from 'node:test';
import assert from 'node:assert/strict';
import { expeditionWave, expeditionStages } from '../src/modes/arena/arena-expedition.js';
import { arenaRecordKey } from '../src/modes/arena/arena-modifiers.js';
test('archived expedition definitions retain their historical build to the Gorog finale',()=>{
 const rosters={troops:[...new Set(expeditionStages.flatMap(s=>s.troops))],heroes:['dooku','bossk'],kaijus:['rancor','gorog']};
 const plans=expeditionStages.map((s,i)=>expeditionWave(i+1,rosters));
 assert.equal(plans.length,6);assert.equal(new Set(plans.map(p=>p.doctrine)).size,6);
 assert(plans[1].members.some(m=>m.id==='repair'));
 assert(plans[2].members.some(m=>m.id==='dooku'));
 assert(plans[3].members.some(m=>m.id==='rancor'));
 assert(plans[5].members.some(m=>m.id==='gorog'));
 assert(plans.every(p=>p.members.length<=9&&p.health<=1.9&&p.damage<=2));
 assert.equal(expeditionWave(7,rosters),null);
 assert.notEqual(arenaRecordKey('rex','geonosis','easy','standard',true),arenaRecordKey('rex','geonosis','easy'));
});
