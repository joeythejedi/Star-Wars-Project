import {navigate} from './world.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function updateSquad(s,input,dt,{move,lineBlocked}){
 if(s.heroId!=='rex')return;
 if(input.command){const orders=['advance','defend','focus','suppress'];s.squadOrder=input.command==='cycle'?orders[(orders.indexOf(s.squadOrder)+1)%orders.length]:input.command;s.squadAnchor={x:s.x,y:s.y};s.focusPoint=input.aim?{...input.aim}:{x:s.x+Math.cos(s.angle)*200,y:s.y+Math.sin(s.angle)*200};s.events.push('squad-order');}
 const active=s.squadTime>0||s.veteranSupport;
 if(!active){s.squad=[];return;}
 for(const unit of s.squad){if(unit.hp<=0)continue;unit.invulnerable=Math.max(0,unit.invulnerable-dt);unit.cooldown=Math.max(0,unit.cooldown-dt);
  const targets=s.enemies.filter(e=>!e.dead);const focus=['focus','suppress'].includes(s.squadOrder)?s.focusPoint||s:s;const target=targets.sort((a,b)=>dist(a,focus)-dist(b,focus))[0];if(target&&s.squadOrder==='suppress'&&!lineBlocked(unit,target,s.obstacles)&&dist(unit,target)<480){target.suppressed=.3;}
  const anchor=s.squadOrder==='defend'?s.squadAnchor||s:s.squadOrder==='advance'&&target?{x:target.x-Math.cos(Math.atan2(target.y-s.y,target.x-s.x))*150,y:target.y-Math.sin(Math.atan2(target.y-s.y,target.x-s.x))*150}:s;
  const desired={x:anchor.x+(unit.side||1)*42,y:anchor.y+30},a=Math.atan2(desired.y-unit.y,desired.x-unit.x);if(dist(unit,desired)>12)navigate(unit,desired,s,dt,185,move,12);
  if(target){unit.angle=Math.atan2(target.y-unit.y,target.x-unit.x);if(dist(target,unit)<480&&!lineBlocked(unit,target,s.obstacles)&&!unit.cooldown){s.bullets.push({x:unit.x,y:unit.y,vx:Math.cos(unit.angle)*560,vy:Math.sin(unit.angle)*560,friendly:true,life:1.2,damage:s.squadDamage||18,color:'#9bcfff'});unit.cooldown=s.squadOrder==='focus'?.55:.8;}}
 }
}
export function callSquad(s,names=[]){s.squad=(names.length?names:['Trooper One','Trooper Two']).slice(0,3).map((name,i)=>({name,x:s.x+(i%2?-1:1)*35,y:s.y+30,hp:90,maxHp:90,invulnerable:.5,cooldown:.2,side:i%2?-1:1,angle:s.angle}));}
export function enemyTactics(s,e,target,dt,{move,lineBlocked}){
 if(e.kind==='commander'){e.commandClock=Math.max(0,(e.commandClock??3)-dt);if(!e.commandClock){s.spawnClock=Math.min(s.spawnClock,.15);e.commandClock=5;s.events.push('reinforcement-order');}}
 if(e.melee||e.windup)return;
 if(e.kind==='commando'){const a=Math.atan2(e.y-target.y,e.x-target.x)+dt*(e.id%2?1:-1)*1.5;const p={x:target.x+Math.cos(a)*190,y:target.y+Math.sin(a)*190};const heading=Math.atan2(p.y-e.y,p.x-e.x);move(e,Math.cos(heading)*dt*95,Math.sin(heading)*dt*95,s.obstacles,15);return;}
 e.coverClock=Math.max(0,(e.coverClock||0)-dt);
 if(!e.coverClock&&(e.kind==='sniper'||e.hp/e.maxHp<.6)){const points=s.obstacles.flatMap(r=>[{x:r.x-23,y:r.y-23},{x:r.x+r.w+23,y:r.y-23},{x:r.x-23,y:r.y+r.h+23},{x:r.x+r.w+23,y:r.y+r.h+23}]);e.coverPoint=points.filter(p=>dist(p,target)>130&&!lineBlocked(p,target,s.obstacles)).sort((a,b)=>dist(a,e)-dist(b,e))[0];e.coverClock=3;}
 if(e.coverPoint&&dist(e,e.coverPoint)>18){const a=Math.atan2(e.coverPoint.y-e.y,e.coverPoint.x-e.x);navigate(e,e.coverPoint,s,dt,100,move,15);}
 else if(lineBlocked(e,target,s.obstacles)){const a=e.angle+(e.id%2?Math.PI/2:-Math.PI/2);move(e,Math.cos(a)*dt*95,Math.sin(a)*dt*95,s.obstacles,15);}
}
