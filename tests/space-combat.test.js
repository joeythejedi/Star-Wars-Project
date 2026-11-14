import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpaceCombat,stepSpaceCombat,advanceSpaceStage,setSpacePaused,spaceTargets,spaceLeadPoint,spaceSegmentSphere,spaceSegmentBox,spaceRules,spaceAsteroids,spaceCapitalSolids } from '../src/modes/starfighter/space-combat.js';
import { beginSpaceOperation,readSpaceOperations,claimSpaceOperation,saveSpaceStage,spaceLaunch,spaceURL,spaceConfig,spaceKey } from '../src/modes/starfighter/space-records.js';
import { buildSpaceFighter } from '../src/modes/starfighter/space-world.js';
const config={difficulty:'medium',craft:'interceptor',hub:'light',hero:'anakin'};
const memory=()=>{const m=new Map([['outer-rim-fleet-v1','story'],['outer-rim-battle-checkpoint-v1','checkpoint'],['outer-rim-arena-v1','arena']]);return {m,getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};
const step=(s,n,input={})=>{for(let i=0;i<n;i++)stepSpaceCombat(s,input,.05)};
const bullet=(s,from,dir,options={})=>s.bolts.push({id:999,owner:'player',...from,dir,speed:205,damage:80,life:3,...options});
test('space sorties lease a separate primitive bank, preserve stages on defeat, reject stale tabs and settle records exactly once',()=>{
 const store=memory(),r=beginSpaceOperation(store,config,'sortie');assert(spaceLaunch(store,new URL(spaceURL(r),'http://game.test').searchParams));
 const a=claimSpaceOperation(store,r.id,'attempt-a');assert.equal(a.attempt,'attempt-a');
 assert.throws(()=>saveSpaceStage(store,r.id,2,10,3,{attempt:a.attempt}));
 saveSpaceStage(store,r.id,1,20,4,{attempt:a.attempt});saveSpaceStage(store,r.id,1,30,5,{attempt:a.attempt,defeat:true});assert.equal(readSpaceOperations(store).run.stage,1);
 assert.equal(readSpaceOperations(store).run.losses,1);const b=claimSpaceOperation(store,r.id,'attempt-b');assert.throws(()=>saveSpaceStage(store,r.id,2,50,8,{attempt:a.attempt}));
 saveSpaceStage(store,r.id,2,80,10,{attempt:b.attempt});saveSpaceStage(store,r.id,3,120,15,{attempt:b.attempt});
 assert.equal(readSpaceOperations(store).records['light:interceptor:medium'].clears,1);assert.throws(()=>saveSpaceStage(store,r.id,3,121,16,{attempt:b.attempt}));
 assert.equal(store.m.get('outer-rim-fleet-v1'),'story');assert.equal(store.m.get('outer-rim-battle-checkpoint-v1'),'checkpoint');assert.equal(store.m.get('outer-rim-arena-v1'),'arena');
 assert.equal(spaceConfig({...config,craft:'__proto__'}),null);assert.equal(spaceConfig({...config,hero:'constructor'}),null);store.m.set(spaceKey,'{broken');assert.equal(readSpaceOperations(store).run,null);
});
test('real 3D steering, boost/brake, finite boundaries and paused inputs preserve all flight clocks',()=>{
 const s=createSpaceCombat(config);const start={...s.player};step(s,20,{yaw:.5,pitch:.3,boost:true});assert(s.player.x>start.x&&s.player.y>start.y);assert(s.player.energy<100);assert(s.player.speed>s.craft.speed);
 step(s,50,{brake:true});assert(s.player.speed<s.craft.speed*.2);assert.equal(s.player.energy,100);setSpacePaused(s,true);const before=JSON.stringify(s);step(s,20,{fire:true,torpedo:true,flare:true,boost:true});assert.equal(JSON.stringify(s),before);
 setSpacePaused(s,false);stepSpaceCombat(s,{yaw:NaN,pitch:Infinity,lookX:NaN},.05);for(const n of Object.values(s.player))assert(Number.isFinite(n));
 assert.throws(()=>createSpaceCombat({...config,difficulty:'constructor'}));assert.throws(()=>createSpaceCombat(config,3));
});
test('swept 3D shots hit physical fighters, respect asteroid cover and keep inactive frigate systems shielded',()=>{
 const s=createSpaceCombat(config),e=s.enemies[0];s.enemies=s.enemies.slice(0,1);Object.assign(e,{x:0,y:8,z:100,dir:{x:0,y:0,z:1},cooldown:99});
 bullet(s,{x:0,y:8,z:115},{x:0,y:0,z:-1});const events=[];for(let i=0;i<3;i++){step(s,1);events.push(...s.events)}assert(e.dead);assert.equal(s.status,'secured');assert.equal(events.filter(e=>e.type==='secured').length,1);
 const rock=spaceAsteroids[0],c=createSpaceCombat(config),target=c.enemies[0];c.enemies=[target];Object.assign(target,{x:rock.x,y:rock.y,z:rock.z-30,cooldown:99});bullet(c,{x:rock.x,y:rock.y,z:rock.z+30},{x:0,y:0,z:-1});step(c,10);assert.equal(target.hp,target.maxHp);
 const boss=createSpaceCombat(config,2),bridge=boss.targets.at(-1),hp=bridge.hp;bullet(boss,{x:0,y:20,z:-145},{x:0,y:0,z:-1});step(boss,5);assert.equal(bridge.hp,hp);assert.equal(spaceTargets(boss).length,2);
 assert.equal(spaceSegmentSphere({x:0,y:0,z:0},{x:0,y:0,z:100},{x:0,y:0,z:50},2),.48);assert.equal(spaceSegmentBox({x:100,y:100,z:100},{x:101,y:101,z:101},spaceCapitalSolids[0]),null);
});
test('target lock requires facing and clear range; torpedoes are finite; flares divert real incoming missiles',()=>{
 const s=createSpaceCombat(config),e=s.enemies[0];s.enemies=[e];Object.assign(e,{x:0,y:8,z:70,dir:{x:0,y:0,z:1},cooldown:99});step(s,25,{brake:true});assert(s.lockTime>=1);
 const ammo=s.player.torpedoes;step(s,1,{torpedo:true});assert.equal(s.player.torpedoes,ammo-1);assert(s.bolts.some(b=>b.guided&&b.owner==='player'));
 const p=s.player;bullet(s,{x:p.x,y:p.y,z:p.z-30},{x:0,y:0,z:1},{owner:'enemy',guided:true,target:'player',speed:60});step(s,1,{flare:true});assert(!s.bolts.some(b=>b.owner==='enemy'&&b.guided));assert(s.player.flare>8);
 const lead=spaceLeadPoint(p,e);assert(Object.values(lead).every(Number.isFinite));assert(lead.z>e.z);
});
test('escort waits when abandoned, moves through real 3D legs, takes projectile damage and completes only at the jump point',()=>{
 const s=createSpaceCombat(config,1);s.enemies.forEach(e=>e.dead=true);Object.assign(s.player,{x:400,y:0,z:300});step(s,20);assert.equal(s.escort.progress,0);
 for(let i=0;i<1000&&s.status==='playing';i++){Object.assign(s.player,{x:s.escort.x,y:s.escort.y+20,z:s.escort.z+30});s.enemies.forEach(e=>e.dead=true);step(s,1);}
 assert.equal(s.escort.progress,1);assert.equal(s.status,'secured');assert(advanceSpaceStage(s));assert.equal(s.stage,2);assert.equal(s.player.hp,s.craft.hull);assert.equal(s.player.torpedoes,4);
 const lost=createSpaceCombat(config,1);lost.enemies.forEach(e=>e.dead=true);lost.escort.hp=1;bullet(lost,{x:lost.escort.x,y:lost.escort.y,z:lost.escort.z+9},{x:0,y:0,z:-1},{owner:'enemy',damage:50});step(lost,2);assert.equal(lost.status,'lost');
});
test('capital tier gates open from actual impacts in any order within each pair; hull collisions cannot be flown through',()=>{
 const s=createSpaceCombat(config,2);for(let tier=0;tier<3;tier++){
  const targets=spaceTargets(s);assert(targets.every(t=>t.tier===tier));
  for(const t of [...targets].reverse()){const from={x:t.x,y:t.y+18,z:t.z};for(let i=0;i<8&&!t.dead;i++){bullet(s,from,{x:0,y:-1,z:0});step(s,3);}}
 }
 assert(s.targets.every(t=>t.dead));assert.equal(s.status,'won');
 const c=createSpaceCombat(config,2);Object.assign(c.player,{x:0,y:0,z:-125,yaw:0,pitch:0,invulnerable:0,speed:100});const hp=c.player.hp+c.player.shield;step(c,5);assert(c.player.hp+c.player.shield<hp);assert(c.player.z>-128);assert(c.events.every(e=>typeof e.type==='string'));
});
test('space difficulty changes combat pressure; all four faction/craft models are finite and remain bounded',()=>{
 assert(spaceRules.easy.enemies<spaceRules.nightmare.enemies);assert(spaceRules.easy.damage<spaceRules.nightmare.damage);
 for(const side of ['light','dark'])for(const craft of ['interceptor','strike']){const root=buildSpaceFighter(side,craft);let triangles=0;root.updateMatrixWorld(true);root.traverse(o=>{assert(o.matrixWorld.elements.every(Number.isFinite));if(o.geometry)triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});assert(triangles<15000);assert(root.children.length<12);}
});
test('a flight-input pilot can clear the complete operation on Medium and Hard without HP, damage or stage shortcuts',()=>{
 const normalize=a=>Math.atan2(Math.sin(a),Math.cos(a));
 for(const difficulty of ['medium','hard']){
  const s=createSpaceCombat({...config,difficulty,craft:'strike'});let frames=0,secured=0;
  while(!['won','lost'].includes(s.status)&&frames++<9000){
   if(s.status==='secured'){assert(advanceSpaceStage(s));secured++;}
   const p=s.player,targets=spaceTargets(s);let t=targets.find(t=>t.id===s.selected)||targets[0];
   if(s.stage===1&&(Math.hypot(p.x-s.escort.x,p.y-s.escort.y,p.z-s.escort.z)>125||!t))t={x:s.escort.x,y:s.escort.y+15,z:s.escort.z-25};
   t ||= {x:0,y:0,z:0};const x=t.x-p.x,y=t.y-p.y,z=t.z-p.z,range=Math.hypot(x,y,z),yaw=normalize(Math.atan2(x,-z)-p.yaw),pitch=Math.asin(y/(range||1))-p.pitch;
   stepSpaceCombat(s,{yaw:Math.max(-1,Math.min(1,yaw*4)),pitch:Math.max(-1,Math.min(1,pitch*4)),fire:Math.abs(yaw)<.12&&Math.abs(pitch)<.12,brake:range<90,torpedo:s.lockTime>1,flare:s.bolts.some(b=>b.owner==='enemy'&&b.guided&&Math.hypot(b.x-p.x,b.y-p.y,b.z-p.z)<160)},.05);
  }
  assert.equal(s.status,'won',difficulty);assert.equal(secured,2);assert(s.shots>30);assert(s.impacts>10);assert(s.time<450);assert(s.player.hp>0);
 }
});

test('destroyed capital systems silence their own guns while intact systems retain their warning clocks',()=>{
 const s=createSpaceCombat(config,2);s.targets[0].dead=true;s.targets[0].hp=0;s.turrets[0].aim={x:0,y:0,z:1};s.turrets[0].warning=.5;step(s,1);assert.equal(s.turrets[0].aim,null);assert.equal(s.turrets[0].warning,0);assert(s.turrets.slice(1).every(t=>t.cooldown>0));
});

test('simultaneous projectile hits settle defeat once and cannot count later damage after the fighter is lost',()=>{
 const s=createSpaceCombat(config),p=s.player;p.hp=1;p.shield=0;p.invulnerable=0;
 for(let i=0;i<5;i++)bullet(s,{x:p.x,y:p.y,z:p.z-6},{x:0,y:0,z:1},{id:100+i,owner:'enemy',damage:20});step(s,1);
 assert.equal(s.status,'lost');assert.equal(s.events.filter(e=>e.type==='defeat').length,1);assert.equal(s.damage,20);
});
