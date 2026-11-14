import test from 'node:test';
import assert from 'node:assert/strict';
import { saberRhythm } from '../src/combat/saber-rhythms.js';
import { createSaberCombat } from '../src/combat/saber-combat.js';
import { createKaiju, beginKaiju, fireKaiju, currentHero } from '../src/modes/kaiju/kaiju-simulation.js';
test('six saber styles have distinct, bounded three-hit rhythms and slower committed finishers',()=>{
 const patterns=['anakin','ahsoka','maul','dooku','obiwan','vader'].map(hero=>[1,2,3].map(chain=>saberRhythm(hero,chain)));
 assert.equal(new Set(patterns.map(p=>p.map(b=>b.duration).join(','))).size,6);
 for(const pattern of patterns){assert(pattern[2].duration>pattern[0].duration);for(const beat of pattern){assert(beat.duration>=.28&&beat.duration<=.62);assert(beat.impactAt>0&&beat.impactAt<beat.duration);}}
 const saber=createSaberCombat({hero:()=> 'vader',notice(){}});const strike=saber.begin();assert.equal(strike.duration,saberRhythm('vader').duration);assert.equal(strike.guardDamage,18*1.4);
});
test('Kaiju native primary actions use the same authored rhythm and holding F still prevents a strike',()=>{
 const state=createKaiju({beast:'gundark',saber:'maul',difficulty:'training'});beginKaiju(state);state.transition=0;state.targets=[];state.minions=[];
 assert.equal(currentHero(state),'maul');assert(fireKaiju(state,null,0));const first=state.player.shot;assert(first>=saberRhythm('maul',1).duration+.03);assert(first<.5);
 state.player.shot=0;state.time+=.5;assert(fireKaiju(state,null,0));assert.equal(state.player.saberChain,2);
 state.player.shot=0;state.time+=.5;assert(fireKaiju(state,null,0));assert(state.player.shot>first);
 state.player.shot=0;state.holdingF=true;assert.equal(fireKaiju(state,null,0),false);
});
