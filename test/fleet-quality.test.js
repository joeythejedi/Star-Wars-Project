import test from 'node:test';import assert from 'node:assert/strict';import {favourites,toggle,select,stats} from '../fleet-quality.js';
function storage(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}}
const missions=[{id:'a',title:'Alpha',location:'Ryloth',hero:'rex',deployment:{}},{id:'b',title:'Beta',location:'Geonosis',hero:'yoda',deployment:{boss:true}}];
test('favourites toggle and persist',()=>{const s=storage();assert.deepEqual([...toggle('a',s)],['a']);assert(favourites(s).has('a'));assert.equal(toggle('a',s).size,0)});
test('mission search and filters',()=>{assert.deepEqual(select(missions,{query:'rylo'}).map(x=>x.id),['a']);assert.deepEqual(select(missions,{type:'boss'}).map(x=>x.id),['b']);assert.deepEqual(select(missions,{hero:'rex'}).map(x=>x.id),['a']);assert.deepEqual(select(missions,{only:true},new Set(['b'])).map(x=>x.id),['b'])});
test('recent and alphabetical sorting',()=>{assert.deepEqual(select(missions,{sort:'recent'},new Set(),[{chapter:'b',at:100}]).map(x=>x.id),['b','a']);assert.deepEqual(select([...missions].reverse(),{sort:'title'}).map(x=>x.id),['a','b'])});
test('deployment summary including empty history',()=>{assert.deepEqual(stats([]),{total:0,wins:0,losses:0,rate:0});assert.equal(stats([{won:true},{won:false},{won:true}]).rate,67)});
