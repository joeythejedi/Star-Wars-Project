import { getMission, heroes, getDifficulty, missionDeadline } from './campaign.js';
const W = 900, H = 560;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function random(s) { s.seed = (s.seed * 1664525 + 1013904223) >>> 0; return s.seed / 4294967296; }
export function createFlight(heroId, chapterId, level = 0, routeId, difficultyId = 'standard') {
 const mission = getMission(chapterId, routeId), hero = heroes.find(h => h.id === heroId);
 if (!Number.isInteger(level)||level<0||level>3||!hero || mission.hero !== heroId || mission.mode !== 'flight') throw new Error('Invalid flight mission');
 const maxHp = 180 + level * 25;
 return {kind:'flight',stats:{shots:0,hits:0,damageTaken:0},shotsFired:0,boostFuel:100,boosting:false,flareCooldown:0,enemyMissiles:[],lockTarget:null,lockProgress:0,enemySerial:0, difficultyId:getDifficulty(difficultyId).id, heroId, chapterId, routeId:mission.routeId, level, status:'active', hp:maxHp, maxHp, force:100, heat:0, overheated:false, x:450, y:440, angle:-Math.PI/2, time:0, cooldown:0, missileCooldown:0, dashCooldown:0, roll:0, invulnerable:0, block:false, hit:0, kills:0, deflections:0, manualAim:false, alarm:false, relays:[], enemies:[], bullets:[], missiles:[], asteroids:[], particles:[], events:[], spawnClock:1, rockClock:2.5, seed:7311, convoy:{x:450,y:370,hp:180,maxHp:180}, targets:mission.flightGoal==='strike'?[{subsystem:'weapons',x:230,y:105,hp:170,maxHp:170},{subsystem:'shield',x:450,y:65,hp:200,maxHp:200},{subsystem:'engines',x:670,y:105,hp:170,maxHp:170}]:[], ionActive:false, ionY:210, repairClock:0 };
}
function burst(s,x,y,color) { for(let i=0;i<12;i++){const a=random(s)*Math.PI*2;s.particles.push({x,y,vx:Math.cos(a)*(50+random(s)*120),vy:Math.sin(a)*(50+random(s)*120),life:.6,color});} }
function hurt(s, damage,angle=0) { damage=Math.ceil(damage*getDifficulty(s.difficultyId).incoming); if(s.invulnerable>0)return; s.stats.damageTaken+=damage;s.damageAngle=angle;s.hp=Math.max(0,s.hp-damage);s.invulnerable=.5;s.hit=.2;s.events.push('hit'); if(!s.hp){s.status='lost';s.failureReason='vitality';} }
function damageTarget(s,target,damage) {if(target.subsystem&&target.subsystem!=='shield'&&s.targets.some(t=>t.subsystem==='shield'&&!t.dead))damage*=.65; target.hp-=damage;burst(s,target.x,target.y,'#ffc189'); if(target.hp<=0&&!target.dead){target.dead=true;s.kills++;s.force=Math.min(100,s.force+5);s.events.push('enemy-down');} }
export function stepFlight(s,input,elapsed) {
 if(s.status!=='active')return s;
 const dt=clamp(elapsed,0,.05),m=getMission(s.chapterId,s.routeId),difficulty=getDifficulty(s.difficultyId);s.time+=dt;s.events=[];
 if(s.time>=missionDeadline(m,s.difficultyId)){s.status='lost';s.failureReason='deadline';return s;}
 for(const key of ['cooldown','missileCooldown','dashCooldown','roll','invulnerable','hit','repairClock','flareCooldown'])s[key]=Math.max(0,s[key]-dt);
 s.force=Math.min(100,s.force+dt*7);s.heat=Math.max(0,s.heat-dt*24);if(s.heat<35)s.overheated=false;
 s.interacting=!!input.interact;
 let dx=s.interacting?0:input.x||0,dy=s.interacting?0:input.y||0,length=Math.hypot(dx,dy);if(length>1){dx/=length;dy/=length;}
 if(!s.interacting&&input.dash&&!s.dashCooldown){s.roll=.4;s.invulnerable=.5;s.dashCooldown=1.8;s.events.push('dash');}
 s.boosting=!!input.boost&&!s.interacting&&s.boostFuel>2;s.boostFuel=clamp(s.boostFuel+dt*(s.boosting?-27:12),0,100);
 if(input.flare&&!s.flareCooldown&&s.force>=15){s.force-=15;s.flareCooldown=8;for(const missile of s.enemyMissiles)missile.life=0;s.events.push('parry');}
 const speed=s.roll>0?530:s.boosting?490:265;s.x=clamp(s.x+dx*speed*dt,25,W-25);s.y=clamp(s.y+dy*speed*dt,35,H-25);
 s.manualAim=!!input.aim;s.angle=input.aim?Math.atan2(input.aim.y-s.y,input.aim.x-s.x):-Math.PI/2;
 s.block=!s.interacting&&!!input.block&&s.force>5;if(s.block)s.force=Math.max(0,s.force-dt*12);
 const candidate=input.aim?[...s.enemies,...s.targets].filter(t=>!t.dead&&dist(t,input.aim)<65).sort((a,b)=>dist(a,input.aim)-dist(b,input.aim))[0]:null;if(candidate&&candidate===s.lockTarget)s.lockProgress=Math.min(1,s.lockProgress+dt/ .85);else{s.lockTarget=candidate||null;s.lockProgress=0;}
 if(input.attack&&!s.cooldown&&!s.overheated){
  s.shotsFired+=2;s.stats.shots+=2;s.cooldown=.14;s.heat=Math.min(100,s.heat+9);if(s.heat>=100){s.overheated=true;s.events.push('overheat');}
  for(const side of [-1,1])s.bullets.push({x:s.x+Math.cos(s.angle+Math.PI/2)*side*9,y:s.y+Math.sin(s.angle+Math.PI/2)*side*9,vx:Math.cos(s.angle)*650,vy:Math.sin(s.angle)*650,friendly:true,life:1.5,damage:14+s.level*2});
  s.events.push('swing');
 }
 if(input.special&&s.force>=35&&!s.missileCooldown){
  const target=s.lockProgress>=1?s.lockTarget:null;
  if(target){s.stats.shots++;s.force-=35;s.missileCooldown=3;s.missiles.push({x:s.x,y:s.y,angle:s.angle,target,life:4});s.events.push('force');}
 }
 if(input.interact&&m.flightGoal==='escort'&&dist(s,s.convoy)<110&&!s.repairClock&&s.force>=25&&s.convoy.hp<s.convoy.maxHp){s.force-=25;s.convoy.hp=Math.min(s.convoy.maxHp,s.convoy.hp+25);s.repairClock=5;s.events.push('heal');}
 s.spawnClock-=dt;s.rockClock-=dt;
 if(s.spawnClock<=0&&s.enemies.length<(difficulty.id==='nightmare'?9:difficulty.id==='story'?5:7)){const x=80+random(s)*740;s.enemySerial++;s.enemies.push({ace:s.enemySerial%3===0,missileClock:5,x,y:-25,hp:Math.round(42*difficulty.enemyHealth),maxHp:Math.round(42*difficulty.enemyHealth),phase:random(s)*7,cooldown:.7+random(s),dead:false});s.spawnClock=(m.flightGoal==='escort'?1.4:1.8)*difficulty.pressure*(s.reinforcementScale||1)*(s.targets.some(t=>t.subsystem==='engines'&&t.dead)?1.5:1);}
 if(s.rockClock<=0){s.asteroids.push({x:50+random(s)*800,y:-35,r:18+random(s)*15,hp:45,vx:(random(s)-.5)*45,vy:75+random(s)*65});s.rockClock=2.8;}
 for(const e of s.enemies){if(e.dead)continue;if(e.ace){e.missileClock-=dt;if(e.missileClock<=0){s.enemyMissiles.push({x:e.x,y:e.y,angle:Math.atan2(s.y-e.y,s.x-e.x),warning:.9,life:5});e.missileClock=6;s.events.push('alarm');}}e.y+=dt*75*difficulty.enemySpeed;e.x+=Math.sin(s.time*1.4+e.phase)*dt*65;e.cooldown-=dt;
  if(e.cooldown<=0){const target=m.flightGoal==='escort'&&random(s)>.4?s.convoy:s,a=Math.atan2(target.y-e.y,target.x-e.x);s.bullets.push({x:e.x,y:e.y,vx:Math.cos(a)*260,vy:Math.sin(a)*260,friendly:false,life:4,damage:12});e.cooldown=(1.5+random(s))*difficulty.pressure*(s.reinforcementScale||1);}
  if(dist(e,s)<30){hurt(s,22,Math.atan2(e.y-s.y,e.x-s.x));e.dead=true;burst(s,e.x,e.y,'#ffad87');}
 }
 for(const t of s.targets){if(t.dead)continue;t.cooldown=(t.cooldown||1)-dt;if(t.cooldown<=0){const a=Math.atan2(s.y-t.y,s.x-t.x);for(const spread of [-.2,0,.2])s.bullets.push({x:t.x,y:t.y,vx:Math.cos(a+spread)*225,vy:Math.sin(a+spread)*225,friendly:false,life:4,damage:14});t.cooldown=s.targets.some(t=>t.subsystem==='weapons'&&t.dead)?3.8:2.2;}}
 for(const missile of s.missiles){missile.life-=dt;if(!missile.target.dead){const a=Math.atan2(missile.target.y-missile.y,missile.target.x-missile.x);missile.angle+=clamp(turn(missile.angle,a),-dt*5,dt*5);}missile.x+=Math.cos(missile.angle)*dt*430;missile.y+=Math.sin(missile.angle)*dt*430;if(!missile.target.dead&&dist(missile,missile.target)<30){s.stats.hits++;damageTarget(s,missile.target,95+s.level*12);missile.life=0;}}
 for(const missile of s.enemyMissiles){missile.life-=dt;if(missile.warning>0){missile.warning-=dt;continue;}const a=Math.atan2(s.y-missile.y,s.x-missile.x);missile.angle+=clamp(turn(missile.angle,a),-dt*2,dt*2);missile.x+=Math.cos(missile.angle)*dt*270;missile.y+=Math.sin(missile.angle)*dt*270;if(dist(missile,s)<25){if(s.roll<=0)hurt(s,30,missile.angle+Math.PI);missile.life=0;}}s.enemyMissiles=s.enemyMissiles.filter(m=>m.life>0);
 for(const rock of s.asteroids){rock.x+=rock.vx*dt;rock.y+=rock.vy*dt;if(dist(rock,s)<rock.r+17){hurt(s,26,Math.atan2(rock.y-s.y,rock.x-s.x));rock.hp=0;burst(s,rock.x,rock.y,'#b4a49a');}}
 for(const b of s.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  if(b.friendly){for(const t of [...s.enemies,...s.targets,...s.asteroids])if(!t.dead&&t.hp>0&&dist(b,t)<(t.r || (t.maxHp>100?30:21))){s.stats.hits++;damageTarget(s,t,b.damage);b.life=0;break;}}
  else if(dist(b,s)<22){if(s.block&&s.force>=5){s.force-=5;s.events.push('parry');burst(s,b.x,b.y,'#9fd9ff');}else hurt(s,b.damage,Math.atan2(-b.vy,-b.vx));b.life=0;}
  else if(m.flightGoal==='escort'&&dist(b,s.convoy)<34){s.convoy.hp=Math.max(0,s.convoy.hp-Math.ceil(b.damage*difficulty.incoming));b.life=0;burst(s,s.convoy.x,s.convoy.y,'#f7b18c');}
 }
 s.ionActive=m.ionStorm&&s.time%12>8.7&&s.time%12<10.7;
 if(s.ionActive&&Math.abs(s.y-s.ionY)<28){hurt(s,30);s.force=Math.max(0,s.force-25*dt);}
 for(const p of s.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
 s.bullets=s.bullets.filter(b=>b.life>0&&b.x>-30&&b.x<W+30&&b.y>-30&&b.y<H+30);s.missiles=s.missiles.filter(b=>b.life>0);s.enemies=s.enemies.filter(e=>!e.dead&&e.y<H+35);s.asteroids=s.asteroids.filter(r=>r.hp>0&&r.y<H+40);s.particles=s.particles.filter(p=>p.life>0).slice(-180);
 if(s.status==='active'){
  if(m.flightGoal==='escort'&&s.convoy.hp<=0){s.status='lost';s.failureReason='objective';}
  else if(m.flightGoal==='escort'&&s.time>=60)s.status='won';
  else if(m.flightGoal==='strike'&&s.targets.every(t=>t.dead))s.status='won';
 }
 return s;
}
export function flightObjective(s){const m=getMission(s.chapterId,s.routeId);return m.flightGoal==='escort'?`Protect the transport · ${Math.max(0,Math.ceil(60-s.time))}s · Integrity ${s.convoy.hp}/${s.convoy.maxHp}`:`Disable the capital-ship batteries · ${s.targets.filter(t=>t.dead).length}/${s.targets.length}`;}
function ship(ctx,x,y,angle,color,scale=1,type='fighter'){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle+Math.PI/2);ctx.scale(scale,scale);
 ctx.fillStyle='#87c7ff';ctx.shadowColor='#6aaaff';ctx.shadowBlur=10;ctx.fillRect(-8,18,5,15);ctx.fillRect(3,18,5,15);ctx.shadowBlur=0;
 ctx.fillStyle=color;ctx.strokeStyle='#dce9f166';ctx.lineWidth=1.3;ctx.beginPath();
 if(type==='bomber'){ctx.moveTo(-19,25);ctx.lineTo(-19,-20);ctx.lineTo(-11,-20);ctx.lineTo(-11,6);ctx.lineTo(-5,6);ctx.lineTo(-5,-28);ctx.lineTo(5,-28);ctx.lineTo(5,6);ctx.lineTo(11,6);ctx.lineTo(11,-20);ctx.lineTo(19,-20);ctx.lineTo(19,25);}else if(type==='transport'){ctx.moveTo(-20,24);ctx.lineTo(-24,-18);ctx.lineTo(0,-33);ctx.lineTo(24,-18);ctx.lineTo(20,24);}else{ctx.moveTo(0,-28);ctx.lineTo(9,-6);ctx.lineTo(25,22);ctx.lineTo(7,15);ctx.lineTo(0,20);ctx.lineTo(-7,15);ctx.lineTo(-25,22);ctx.lineTo(-9,-6);}
 ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#ffffff18';ctx.fillRect(-2,-22,4,36);ctx.strokeStyle='#10233499';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-13,16);ctx.lineTo(-6,4);ctx.moveTo(13,16);ctx.lineTo(6,4);ctx.stroke();ctx.fillStyle='#16334a';ctx.beginPath();ctx.ellipse(0,-3,5,10,0,0,Math.PI*2);ctx.fill();ctx.restore();
}
export function drawFlight(ctx,s,aim){
 const m=getMission(s.chapterId,s.routeId),color=heroes.find(h=>h.id===s.heroId).color;
 ctx.fillStyle='#080f1c';ctx.fillRect(0,0,W,H);
 const nebula=ctx.createRadialGradient(220,140,10,220,140,600);nebula.addColorStop(0,'#294c6533');nebula.addColorStop(1,'#10142400');ctx.fillStyle=nebula;ctx.fillRect(0,0,W,H);
 for(let i=0;i<110;i++){const x=(i*193+31)%W,y=(i*139+s.time*(18+i%3*15))%H;ctx.fillStyle=i%3?'#7294b088':'#dbeeff';ctx.fillRect(x,y,1+i%2,2+i%3);}
 ctx.save();ctx.beginPath();ctx.arc(795,65,172,0,Math.PI*2);ctx.clip();const planet=ctx.createRadialGradient(715,0,12,800,70,185);planet.addColorStop(0,'#759aa8');planet.addColorStop(.5,'#35536e');planet.addColorStop(1,'#0c182c');ctx.fillStyle=planet;ctx.fillRect(620,0,280,240);ctx.fillStyle='#91b3a025';for(let i=0;i<8;i++){ctx.beginPath();ctx.ellipse(730+i*19,35+i*22,35+i%3*12,12,-.45,0,Math.PI*2);ctx.fill();}const night=ctx.createLinearGradient(700,0,870,120);night.addColorStop(0,'#02081400');night.addColorStop(1,'#020814cc');ctx.fillStyle=night;ctx.fillRect(620,0,280,240);ctx.restore();ctx.strokeStyle='#9ecbdc33';ctx.lineWidth=3;ctx.beginPath();ctx.arc(795,65,174,0,Math.PI*2);ctx.stroke();
 if(m.flightGoal==='strike'){
  ctx.fillStyle='#263746';ctx.beginPath();ctx.moveTo(100,0);ctx.lineTo(800,0);ctx.lineTo(730,130);ctx.lineTo(170,130);ctx.closePath();ctx.fill();ctx.strokeStyle='#64849b77';ctx.stroke();
  for(const t of s.targets){ctx.fillStyle=t.dead?'#222932':'#66798b';ctx.fillRect(t.x-25,t.y-20,50,40);ctx.fillStyle=t.dead?'#bb8059':'#e68c7f';ctx.beginPath();ctx.arc(t.x,t.y,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#c58a7b';ctx.fillRect(t.x-30,t.y-30,60*Math.max(0,t.hp/t.maxHp),4);ctx.fillStyle='#bdd5e3';ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText(t.subsystem.toUpperCase(),t.x,t.y+34);ctx.textAlign='left';}
 }
 if(m.ionStorm){const phase=s.time%12;if(phase>7){ctx.fillStyle=s.ionActive?'#a2c9ff44':'#b3c9e812';ctx.fillRect(0,s.ionY-28,W,56);ctx.strokeStyle=s.ionActive?'#c7e5ff':'#789abf';ctx.setLineDash(s.ionActive?[]:[10,10]);ctx.beginPath();ctx.moveTo(0,s.ionY);ctx.lineTo(W,s.ionY);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#b5d8f8';ctx.font='10px monospace';ctx.fillText(s.ionActive?'ION DISCHARGE':'ION CANNON CHARGING',25,s.ionY-38);}}
 if(m.flightGoal==='escort'){ship(ctx,s.convoy.x,s.convoy.y,-Math.PI/2,'#95aeb8',1.1,'transport');ctx.fillStyle='#314857';ctx.fillRect(s.convoy.x-35,s.convoy.y+44,70,5);ctx.fillStyle='#a8e1be';ctx.fillRect(s.convoy.x-35,s.convoy.y+44,70*s.convoy.hp/s.convoy.maxHp,5);ctx.fillStyle='#93c7aa';ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText('TRANSPORT · HOLD F NEARBY TO REPAIR',s.convoy.x,s.convoy.y+65);ctx.textAlign='left';}
 for(const r of s.asteroids){ctx.fillStyle='#756b64';ctx.strokeStyle='#a08b7844';ctx.beginPath();for(let i=0;i<7;i++){const a=i/7*Math.PI*2,rad=r.r*(i%2?.85:1);if(i===0)ctx.moveTo(r.x+Math.cos(a)*rad,r.y+Math.sin(a)*rad);else ctx.lineTo(r.x+Math.cos(a)*rad,r.y+Math.sin(a)*rad);}ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#b6a49333';ctx.beginPath();ctx.ellipse(r.x-r.r*.25,r.y-r.r*.2,r.r*.4,r.r*.22,-.5,0,Math.PI*2);ctx.fill();}
 for(const missile of s.enemyMissiles){ctx.strokeStyle=missile.warning>0?'#efca8f':'#f28e7e';ctx.lineWidth=3;ctx.beginPath();ctx.arc(missile.x,missile.y,missile.warning>0?18:7,0,Math.PI*2);ctx.stroke();if(missile.warning>0){ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(missile.x,missile.y);ctx.lineTo(s.x,s.y);ctx.stroke();ctx.setLineDash([]);}}
 if(s.lockTarget){ctx.strokeStyle=s.lockProgress>=1?'#a5e5b9':'#ecc995';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.lockTarget.x,s.lockTarget.y,39,-Math.PI/2,-Math.PI/2+Math.PI*2*s.lockProgress);ctx.stroke();}
 for(const e of s.enemies)ship(ctx,e.x,e.y,Math.PI/2,'#927772',.75);
 for(const missile of s.missiles){ctx.strokeStyle='#ffc37c';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(missile.x,missile.y);ctx.lineTo(missile.x-Math.cos(missile.angle)*15,missile.y-Math.sin(missile.angle)*15);ctx.stroke();}
 for(const b of s.bullets){ctx.strokeStyle=b.friendly?'#89d8ff':'#ff8b7a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.025,b.y-b.vy*.025);ctx.stroke();}
 ship(ctx,s.x,s.y,s.angle,s.hit>0?'#fff':color,s.roll>0?.8:1,s.heroId==='anakin'?'bomber':'fighter');
 if(s.block){ctx.strokeStyle='#9ac9ff99';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,35,0,Math.PI*2);ctx.stroke();}
 if(aim){ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.arc(aim.x,aim.y,9,0,Math.PI*2);ctx.moveTo(aim.x-16,aim.y);ctx.lineTo(aim.x+16,aim.y);ctx.moveTo(aim.x,aim.y-16);ctx.lineTo(aim.x,aim.y+16);ctx.stroke();}
 for(const p of s.particles){ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3);}ctx.globalAlpha=1;
 if(s.hit>0){ctx.strokeStyle='#f5a28f';ctx.lineWidth=5;ctx.beginPath();ctx.arc(s.x,s.y,45,(s.damageAngle||0)-.4,(s.damageAngle||0)+.4);ctx.stroke();}
 ctx.fillStyle='#a6bed3';ctx.font='10px monospace';ctx.fillText(m.location+' // FLIGHT CONTROL',24,30);
 ctx.fillStyle='#1e3346';ctx.fillRect(24,H-30,150,5);ctx.fillStyle=s.overheated?'#f3a182':'#e8c788';ctx.fillRect(24,H-30,150*s.heat/100,5);ctx.font='8px monospace';ctx.fillText(s.overheated?'CANNONS OVERHEATED — RELEASE FIRE':'CANNON HEAT',24,H-40);
}
