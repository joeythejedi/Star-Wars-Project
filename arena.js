import { heroes, getMission } from './campaign.js';
export const WIDTH = 900, HEIGHT = 560;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const layouts = {
 desert: [{ x: 235, y: 130, w: 100, h: 55 }, { x: 555, y: 365, w: 110, h: 55 }],
 crystal: [{ x: 210, y: 240, w: 75, h: 100 }, { x: 610, y: 190, w: 75, h: 100 }],
 jungle: [{ x: 230, y: 100, w: 70, h: 110 }, { x: 590, y: 345, w: 80, h: 100 }],
 witch: [{ x: 230, y: 135, w: 65, h: 95 }, { x: 600, y: 335, w: 65, h: 95 }],
 city: [{ x: 230, y: 130, w: 130, h: 45 }, { x: 535, y: 390, w: 130, h: 45 }],
 prison: [{ x: 200, y: 180, w: 80, h: 150 }, { x: 620, y: 230, w: 80, h: 150 }],
 foundry: [{ x: 220, y: 120, w: 70, h: 125 }, { x: 600, y: 320, w: 80, h: 125 }],
 temple: [{ x: 210, y: 150, w: 70, h: 110 }, { x: 620, y: 300, w: 70, h: 110 }],
 flagship: [{ x: 220, y: 120, w: 70, h: 70 }, { x: 610, y: 370, w: 70, h: 70 }],
 village: [{x:220,y:140,w:80,h:80},{x:600,y:340,w:80,h:80}],
 vault: [{x:215,y:155,w:85,h:120},{x:600,y:285,w:85,h:120}],
 undercity: [{x:190,y:180,w:95,h:115},{x:610,y:265,w:95,h:115}],
 frigate: [{ x: 230, y: 160, w: 85, h: 160 }, { x: 585, y: 160, w: 85, h: 160 }],
 canyon: [{ x: 200, y: 200, w: 130, h: 70 }, { x: 570, y: 310, w: 130, h: 70 }],
 throne: [{ x: 140, y: 100, w: 65, h: 120 }, { x: 695, y: 100, w: 65, h: 120 }],
 venator: [{ x: 220, y: 100, w: 70, h: 150 }, { x: 610, y: 320, w: 70, h: 150 }],
};
const relayLayouts = {
 christophsis: [{x:110,y:90},{x:785,y:270},{x:415,y:125}],
 umbara: [{x:140,y:375},{x:760,y:100},{x:500,y:150}],
 zygerria: [{x:110,y:130},{x:780,y:390},{x:440,y:85}],
 stygeon: [{x:115,y:100},{x:785,y:445},{x:450,y:190}],
 venator: [{x:110,y:370},{x:790,y:140},{x:450,y:80}],
};
const extractionPoints = { christophsis:{x:100,y:480}, umbara:{x:780,y:475}, zygerria:{x:450,y:495}, stygeon:{x:450,y:495}, venator:{x:780,y:475} };
export function createArena(heroId, chapterId, level = 0, routeId) {
 const hero = heroes.find(h => h.id === heroId), chapter = getMission(chapterId, routeId);
 if (!hero || !chapter || chapter.hero !== heroId || !Number.isInteger(level) || level < 0 || level > 3) throw new Error('Invalid arena setup');
 const maxHp = Math.round((hero.health * 1.6 + level * 20) * (chapter.vitalityScale || 1));
 return { heroId, chapterId, level, combo:0, guardTime:0, specialCooldown:0, decoyCooldown:0, crosscut:0, crosscutHits:[], saber:null, grenades:[], decoys:[], allies: chapter.mode === 'escort' ? [0,1,2].map(i=>({x:100+i*25,y:470,hp:100,maxHp:100,waypoint:0,safe:false,id:i,invulnerable:0})) : [], follow:true, useHeld:false, grabHeld:false, repairCooldown:0, beacon:chapter.protectObjective?{x:450,y:235,hp:240,maxHp:240,invulnerable:0}:null, barrels: [{x:350,y:300,vx:0,vy:0,held:false,dead:false},{x:745,y:340,vx:0,vy:0,held:false,dead:false}], heldBarrel:null, sweepX:0, sweepActive:false, routeId: chapter.routeId, manualAim: false, deflections: 0, alarm: false, strikes: [], artilleryClock: 2.5, breachActive: false, status: 'active', time: 0, hp: maxHp, maxHp, force: 100, x: 450, y: 420, angle: -Math.PI / 2, swing: 0, cooldown: 0, dash: 0, dashCooldown: 0, invulnerable: 0, push: 0, block: false, kills: 0, spawned: 0, spawnClock: 0, hit: 0, enemies: [], bullets: [], particles: [], pickups: [], relays: chapter.mode === 'sabotage' ? (chapter.relayPoints || relayLayouts[chapter.id] || []).map(relay => ({ ...relay, progress: 0 })) : [], obstacles: layouts[chapter.backdrop] || layouts.city, extraction: { ...(chapter.exit || extractionPoints[chapter.id] || { x: 450, y: 495 }) }, events: [], seed: chapterId.split('').reduce((sum, letter) => sum + letter.charCodeAt(0), 0) };
}
function random(state) { state.seed = (state.seed * 1664525 + 1013904223) >>> 0; return state.seed / 4294967296; }
function blocked(x, y, radius, obstacles) {
 return obstacles.some(rect => Math.hypot(x - clamp(x, rect.x, rect.x + rect.w), y - clamp(y, rect.y, rect.y + rect.h)) < radius);
}
function move(entity, dx, dy, obstacles, radius = 16) {
 const x = clamp(entity.x + dx, radius + 8, WIDTH - radius - 8), y = clamp(entity.y + dy, radius + 8, HEIGHT - radius - 8);
 if (!blocked(x, entity.y, radius, obstacles)) entity.x = x;
 if (!blocked(entity.x, y, radius, obstacles)) entity.y = y;
}
function lineBlocked(a,b,obstacles) { for(let i=1;i<12;i++){const t=i/12;if(blocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,1,obstacles))return true;} return false; }
function hurtAlly(state, ally, damage) { if(ally.invulnerable>0||ally.safe)return;ally.hp=Math.max(0,ally.hp-damage);ally.invulnerable=.5;sparks(state,ally.x,ally.y,'#ffbd94');state.events.push('objective-hit'); }
function explodeBarrel(state,barrel) { if(barrel.dead)return;barrel.dead=true;barrel.held=false;if(state.heldBarrel===barrel)state.heldBarrel=null;sparks(state,barrel.x,barrel.y,'#ffc089',30);for(const enemy of state.enemies)if(!enemy.dead&&distance(enemy,barrel)<115)hitEnemy(state,enemy,110,true);if(distance(state,barrel)<70)damagePlayer(state,26,0,true);for(const ally of state.allies)if(ally.hp>0&&!ally.safe&&distance(ally,barrel)<85)hurtAlly(state,ally,35);state.events.push('explosion'); }
function sparks(state, x, y, color, count = 8) {
 for (let i = 0; i < count; i++) { const a = random(state) * Math.PI * 2, speed = 40 + random(state) * 140; state.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: .35 + random(state) * .25, color }); }
}
function hitEnemy(state, enemy, damage, breakGuard = false) {
 if ((enemy.boss || enemy.kind === 'heavy') && enemy.guarding && !breakGuard) damage = Math.ceil(damage * .25);
 if (breakGuard && (enemy.boss || enemy.kind === 'heavy')) { enemy.guardBroken = 2; enemy.stun = .6; enemy.guarding = false; state.events.push('guard-broken'); }
 enemy.hp -= damage; enemy.flash = .15;
 if (getMission(state.chapterId, state.routeId).staggerOnStrike && enemy.boss && !enemy.guarding) enemy.stun = Math.max(enemy.stun || 0, .22);
 sparks(state, enemy.x, enemy.y, '#f8ca80');
 if (enemy.hp <= 0 && !enemy.dead) {
  if (getMission(state.chapterId, state.routeId).survivalDuel && enemy.boss) { enemy.hp = enemy.maxHp; enemy.stun = 1.4; state.events.push('stagger'); return; }
  enemy.dead = true; state.kills++; state.force = clamp(state.force + 8, 0, 100);
  state.events.push('enemy-down');
  if (state.kills % 3 === 0) state.pickups.push({ x: enemy.x, y: enemy.y });
 }
}
function damagePlayer(state, damage, sourceAngle, unblockable = false) {
 if (state.invulnerable > 0) return false;
 const hero = heroes.find(h=>h.id===state.heroId);
 if(!unblockable&&hero.combatStyle==='blaster'&&state.block)damage=Math.ceil(damage*.45);
 if (hero.combatStyle!=='blaster' && !unblockable && state.block && Math.abs(angleDiff(sourceAngle, state.angle)) < 1.8 && state.force > 3) { state.force = Math.min(100, Math.max(0, state.force - 3 + (getMission(state.chapterId, state.routeId).parryRecovery || 0))); if(hero.id==='anakin'&&state.guardTime<.22){state.force=Math.min(100,state.force+8);state.events.push('perfect-parry');}
 state.events.push('parry'); sparks(state, state.x, state.y, '#b2e4ff'); return true; }
 state.hp = Math.max(0, state.hp - damage); state.invulnerable = .35; state.hit = .2; state.events.push('hit');
 if (state.hp === 0) { state.status = 'lost'; state.failureReason = 'vitality'; }
 return false;
}
function spawnEnemy(state, chapter) {
 const boss = chapter.mode === 'duel';
 const points = [{ x: 80, y: 75 }, { x: 820, y: 75 }, { x: 820, y: 475 }, { x: 80, y: 475 }];
 const position = boss ? { x: 450, y: 140 } : points[state.spawned % points.length];
 const melee = boss || state.spawned % 3 === 2;
 const kind = boss ? 'boss' : state.spawned % 5 === 3 ? 'sniper' : state.spawned % 5 === 4 ? 'heavy' : melee ? 'melee' : 'gunner';
 const hp = boss ? 520 + chapter.difficulty * 90 : 30 + chapter.difficulty * 4 + (kind === 'heavy' ? 28 : 0);
 state.enemies.push({ ...position, id:state.spawned, hp, maxHp: hp, boss, melee:boss||kind==='melee', kind, cooldown: boss ? 1.1 : 1.3 + random(state), windup: 0, flash: 0, angle: chapter.stealth ? Math.PI / 2 : 0, anchorX: position.x, anchorY: position.y, phase: 1, guarding: false, guardBroken: 0, stun: 0 });
 state.spawned++;
}
export function stepArena(state, input, elapsed) {
 if (state.status !== 'active') return state;
 const dt = clamp(elapsed, 0, .05), chapter = getMission(state.chapterId, state.routeId), hero = heroes.find(h => h.id === state.heroId);
 state.events = []; state.time += dt;
 if (state.time >= chapter.deadline) { state.status = 'lost'; state.failureReason = 'deadline'; state.events.push('deadline'); return state; }
 for (const key of ['cooldown', 'dash', 'dashCooldown', 'invulnerable', 'swing', 'push', 'hit', 'repairCooldown', 'specialCooldown', 'decoyCooldown', 'crosscut']) state[key] = Math.max(0, state[key] - dt);
 state.force = Math.min(100, state.force + dt * 5);
 let mx = clamp(input.x || 0, -1, 1), my = clamp(input.y || 0, -1, 1), magnitude = Math.hypot(mx, my);
 if (magnitude > 1) { mx /= magnitude; my /= magnitude; }
 state.manualAim = !!input.aim;
 const nearest = state.enemies.filter(e => !e.dead).sort((a, b) => distance(a, state) - distance(b, state))[0];
 if (input.aim) state.angle = Math.atan2(input.aim.y - state.y, input.aim.x - state.x);
 else if (nearest && hero.combatStyle !== 'blaster') state.angle = Math.atan2(nearest.y - state.y, nearest.x - state.x);
 else if (magnitude) state.angle = Math.atan2(my, mx);
 state.block = !!input.block && !state.saber && (hero.combatStyle==='blaster'||state.force>3);
 state.guardTime=state.block?state.guardTime+dt:0;
 if (state.block&&hero.combatStyle!=='blaster') state.force = Math.max(0, state.force - dt * 8);
 if (input.dash && state.dashCooldown === 0) { state.dash = .18; state.invulnerable = .25; state.dashCooldown = chapter.dashRecovery || (hero.id==='padme'?.9:1.2); state.events.push('dash'); }
 const speed = state.dash > 0 ? 620 : state.block ? 120 : 215;
 if (state.dash > 0 && !magnitude) { mx = Math.cos(state.angle); my = Math.sin(state.angle); }
 move(state, mx * speed * dt, my * speed * dt, state.obstacles);
 if(input.grab&&!state.grabHeld) {
  if(hero.combatStyle==='blaster'){
   if(state.force>=20&&!state.decoyCooldown){state.force-=20;state.decoyCooldown=8;state.decoys.push({x:clamp(state.x+Math.cos(state.angle)*130,30,WIDTH-30),y:clamp(state.y+Math.sin(state.angle)*130,30,HEIGHT-30),hp:65,maxHp:65,invulnerable:0,life:7});state.events.push('decoy');}
  } else if(state.heldBarrel){const b=state.heldBarrel;b.held=false;b.thrown=true;b.vx=Math.cos(state.angle)*580;b.vy=Math.sin(state.angle)*580;state.heldBarrel=null;state.events.push('force');}
  else if(state.force>=10){const b=state.barrels.filter(b=>!b.dead&&!b.held&&!b.thrown&&distance(b,state)<155).sort((a,b)=>distance(a,state)-distance(b,state))[0];if(b){state.force-=10;b.held=true;state.heldBarrel=b;if(chapter.stealth)state.alarm=true;}}
 }
 state.grabHeld=!!input.grab;
 if (input.attack && state.cooldown === 0 && !state.block && !state.saber) {
  state.cooldown=hero.combatStyle==='blaster'?.22:hero.combatStyle==='siphon'?.4:chapter.attackSpeed||(hero.id==='ahsoka'?.22:.32);
  state.swing=.22;state.combo=(state.combo+1)%3;state.events.push('swing');
  if(chapter.stealth&&!state.alarm){state.alarm=true;state.events.push('alarm');}
  if(['blaster','siphon'].includes(hero.combatStyle)){
   state.bullets.push({x:state.x+Math.cos(state.angle)*26,y:state.y+Math.sin(state.angle)*26,vx:Math.cos(state.angle)*580,vy:Math.sin(state.angle)*580,friendly:true,life:1.5,damage:hero.attack+state.level*4,playerShot:true,color:hero.color});
  }else{
   for(const b of state.barrels)if(!b.dead&&!b.held&&distance(b,state)<85&&Math.abs(angleDiff(Math.atan2(b.y-state.y,b.x-state.x),state.angle))<1.2)explodeBarrel(state,b);
   const reach=chapter.forceOnly?175:92,arc=hero.id==='maul'?1.85:1.4;
   for(const enemy of state.enemies)if(!enemy.dead&&distance(enemy,state)<reach&&Math.abs(angleDiff(Math.atan2(enemy.y-state.y,enemy.x-state.x),state.angle))<arc)hitEnemy(state,enemy,Math.round(hero.attack*1.75+state.level*5+(hero.id==='ahsoka'&&state.combo===0?12:0)));
  }
 }
 const specialCost=hero.combatStyle==='blaster'?45:55;
 if(input.special&&state.force>=specialCost&&!state.specialCooldown&&!state.saber){
  if(chapter.stealth&&!state.alarm){state.alarm=true;state.events.push('alarm');}
  state.force-=specialCost;state.events.push('force');
  if(hero.combatStyle==='blaster'){
   state.specialCooldown=4;state.grenades.push({x:state.x,y:state.y,vx:Math.cos(state.angle)*330,vy:Math.sin(state.angle)*330,timer:.55});
  }else if(hero.combatStyle==='saber-throw'&&!chapter.forceOnly){
   state.saber={x:state.x,y:state.y,angle:state.angle,phase:'out',travel:0,life:3,hit:[]};state.specialCooldown=.5;
  }else if(hero.combatStyle==='dual-saber'&&!chapter.forceOnly){
   state.dash=.32;state.invulnerable=.4;state.crosscut=.4;state.crosscutHits=[];state.specialCooldown=2;
  }else{
   state.push=.45;let victims=0;
   for(const enemy of state.enemies)if(!enemy.dead&&distance(enemy,state)<230&&(hero.combatStyle!=='power'||Math.abs(angleDiff(Math.atan2(enemy.y-state.y,enemy.x-state.x),state.angle))<1.1)){
    hitEnemy(state,enemy,(hero.specialDamage*2+state.level*8)*(chapter.forceScale||1),true);victims++;
    const a=Math.atan2(enemy.y-state.y,enemy.x-state.x);move(enemy,Math.cos(a)*100,Math.sin(a)*100,state.obstacles);
   }
   if(hero.combatStyle==='siphon'&&victims)state.hp=Math.min(state.maxHp,state.hp+(hero.heal||25));
   state.bullets=state.bullets.filter(b=>distance(b,state)>230);
  }
 }
 if(state.saber){const saber=state.saber;saber.life-=dt;
  if(saber.phase==='return')saber.angle=Math.atan2(state.y-saber.y,state.x-saber.x);
  saber.x+=Math.cos(saber.angle)*dt*510;saber.y+=Math.sin(saber.angle)*dt*510;saber.travel+=dt*510;
  for(const enemy of state.enemies){const id=enemy.id+':'+saber.phase;if(!enemy.dead&&!saber.hit.includes(id)&&distance(saber,enemy)<38){hitEnemy(state,enemy,(52+state.level*7)*(chapter.forceScale||1),true);saber.hit.push(id);}}
  if(saber.phase==='out'&&(saber.travel>310||blocked(saber.x,saber.y,8,state.obstacles)||saber.x<20||saber.x>WIDTH-20||saber.y<20||saber.y>HEIGHT-20))saber.phase='return';
  if((saber.phase==='return'&&distance(saber,state)<25)||saber.life<=0){state.saber=null;state.events.push('saber-caught');}
 }
 if(state.crosscut>0)for(const enemy of state.enemies)if(!enemy.dead&&!state.crosscutHits.includes(enemy.id)&&distance(enemy,state)<75){hitEnemy(state,enemy,55+state.level*5,true);state.crosscutHits.push(enemy.id);}
 for(const grenade of state.grenades){grenade.x+=grenade.vx*dt;grenade.y+=grenade.vy*dt;grenade.timer-=dt;if(blocked(grenade.x,grenade.y,7,state.obstacles)){grenade.vx=0;grenade.vy=0;}if(grenade.timer<=0&&!grenade.dead){grenade.dead=true;sparks(state,grenade.x,grenade.y,'#b9dcff',25);for(const enemy of state.enemies)if(!enemy.dead&&distance(enemy,grenade)<120){hitEnemy(state,enemy,35,true);enemy.stun=2.5;}}}
 state.grenades=state.grenades.filter(g=>!g.dead);
 for(const decoy of state.decoys){decoy.life-=dt;decoy.invulnerable=Math.max(0,decoy.invulnerable-dt);}state.decoys=state.decoys.filter(d=>d.life>0&&d.hp>0);
 state.spawnClock -= dt;
 const alive = state.enemies.filter(e => !e.dead).length;
 const limit = chapter.stealth && !state.alarm ? 2 : chapter.mode === 'holdout' ? Infinity : chapter.count;
 if (state.spawned < limit && alive < (chapter.mode === 'duel' ? 1 : 4) && state.spawnClock <= 0) { spawnEnemy(state, chapter); state.spawnClock = chapter.mode === 'duel' ? 9999 : 1.7; }
 for (const enemy of state.enemies) {
  if (enemy.dead) continue;
  if (chapter.stealth && !state.alarm) {
   const lure=state.decoys.filter(d=>distance(d,enemy)<310).sort((a,b)=>distance(a,enemy)-distance(b,enemy))[0];
   if(lure)enemy.angle=Math.atan2(lure.y-enemy.y,lure.x-enemy.x);
   const a = Math.atan2(state.y - enemy.y, state.x - enemy.x), range = distance(enemy, state);
   if (range < 65 || (range < 205 && Math.abs(angleDiff(a, enemy.angle)) < .65 && !lineBlocked(enemy,state,state.obstacles))) { state.alarm = true; state.events.push('alarm'); }
   else { if(lure){if(distance(lure,enemy)>70)move(enemy,Math.cos(enemy.angle)*45*dt,Math.sin(enemy.angle)*45*dt,state.obstacles,15);}else enemy.angle = Math.PI / 2 + Math.sin(state.time * .45 + enemy.anchorX) * .6; continue; }
  }
  enemy.flash = Math.max(0, enemy.flash - dt); enemy.cooldown -= dt;
  enemy.guardBroken = Math.max(0, (enemy.guardBroken || 0) - dt);
  enemy.stun = Math.max(0, (enemy.stun || 0) - dt);
  enemy.phase = enemy.boss && enemy.hp < enemy.maxHp * .5 ? 2 : 1;
  enemy.guarding = (enemy.boss || enemy.kind === 'heavy') && !enemy.guardBroken && Math.floor(state.time / 2.5) % 3 === 1;
  if (enemy.stun > 0) continue;
  const vulnerable = [...state.decoys,...state.allies.filter(a=>a.hp>0&&!a.safe),...(state.beacon&&state.beacon.hp>0?[state.beacon]:[])].sort((a,b)=>distance(enemy,a)-distance(enemy,b))[0];
  const target = !enemy.boss&&vulnerable&&distance(enemy,vulnerable)<distance(enemy,state)+60 ? vulnerable : state;
  enemy.angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
  const range = distance(enemy, target), targetRange = enemy.melee ? 55 : enemy.kind === 'sniper' ? 380 : 230;
  if (range > targetRange && !enemy.windup) move(enemy, Math.cos(enemy.angle) * dt * (enemy.boss ? (enemy.phase === 2 ? 160 : 118) : 80), Math.sin(enemy.angle) * dt * (enemy.boss ? (enemy.phase === 2 ? 160 : 118) : 80), state.obstacles, 15);
  if (enemy.cooldown <= 0 && enemy.windup === 0) enemy.windup = enemy.melee ? .6 : enemy.kind === 'sniper' ? 1.1 : .45;
  if (enemy.windup > 0) {
   enemy.windup -= dt;
   if (enemy.windup <= 0) {
    enemy.windup = 0; enemy.cooldown = enemy.boss ? (enemy.phase === 2 ? .8 : 1.15) : 1.4 + random(state) * .7;
    if (enemy.boss && enemy.phase === 2 && chapter.id !== 'ahsoka') {
     // Dooku unleashes lightning; the Mandalorian challenger fires a wrist-blaster spread.
     for (const spread of [-.3, 0, .3]) state.bullets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(enemy.angle + spread) * 275, vy: Math.sin(enemy.angle + spread) * 275, life: 3, friendly: false, lightning: chapter.id === 'dooku' || chapter.id === 'plagueis-throne' });
    }
    if (enemy.melee) {
     if (distance(enemy, target) < (enemy.boss ? 115 : 80)) {if(target===state)damagePlayer(state,enemy.boss?23:13,Math.atan2(enemy.y-state.y,enemy.x-state.x));else hurtAlly(state,target,13);}
     sparks(state, enemy.x + Math.cos(enemy.angle) * 40, enemy.y + Math.sin(enemy.angle) * 40, '#ff7979', 4);
    } else state.bullets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(enemy.angle) * (enemy.kind==='sniper'?460:235), vy: Math.sin(enemy.angle) * (enemy.kind==='sniper'?460:235), life: 4, friendly: false, damage:enemy.kind==='sniper'?22:12 });
   }
  }
 }
 for (const bullet of state.bullets) {
  bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt; bullet.life -= dt;
  if (blocked(bullet.x, bullet.y, 3, state.obstacles)) bullet.life = 0;
  if(bullet.life<=0)continue;
  if(!bullet.friendly&&chapter.shieldZone&&distance(bullet,{x:450,y:420})<85&&state.force>2){state.force-=2;bullet.life=0;sparks(state,bullet.x,bullet.y,'#a5dfff',3);continue;}
  if (!bullet.friendly && distance(bullet, state) < 21) {
   const parry = damagePlayer(state, bullet.damage || 10 + chapter.difficulty, Math.atan2(-bullet.vy, -bullet.vx));
   if (parry && state.manualAim) { const a = state.angle; state.deflections++; bullet.vx = Math.cos(a) * 420; bullet.vy = Math.sin(a) * 420; bullet.friendly = true; bullet.x = state.x + Math.cos(a) * 28; bullet.y = state.y + Math.sin(a) * 28; }
   else bullet.life = 0;
  }
  if(!bullet.friendly&&bullet.life>0) for(const ally of [...state.decoys,...state.allies,...(state.beacon?[state.beacon]:[])])if(ally.hp>0&&!ally.safe&&distance(bullet,ally)<(ally===state.beacon?28:18)){hurtAlly(state,ally,bullet.damage||12);bullet.life=0;break;}
  if(bullet.friendly&&bullet.life>0)for(const barrel of state.barrels)if(!barrel.dead&&!barrel.held&&distance(bullet,barrel)<20){explodeBarrel(state,barrel);bullet.life=0;break;}
  if (bullet.friendly&&bullet.life>0) for (const enemy of state.enemies) if (!enemy.dead && distance(bullet, enemy) < 22) { hitEnemy(state, enemy, bullet.damage || (hero.id==='anakin'?55:40)); bullet.life = 0; break; }
 }
 state.bullets = state.bullets.filter(b => b.life > 0);
 for(const b of state.barrels){if(b.dead)continue;if(b.held){b.x=state.x+Math.cos(state.angle)*38;b.y=state.y+Math.sin(state.angle)*38;}else if(b.thrown){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<20||b.x>WIDTH-20||b.y<20||b.y>HEIGHT-20||blocked(b.x,b.y,14,state.obstacles)||state.enemies.some(e=>!e.dead&&distance(e,b)<30))explodeBarrel(state,b);}}
 for (const relay of state.relays) if (relay.progress < 1 && input.interact && distance(relay, state) < 60) relay.progress = Math.min(1, relay.progress + dt / 1.2);
 if(chapter.mode==='escort'){
  if(input.interact&&!state.useHeld&&state.allies.some(a=>a.hp>0&&!a.safe&&distance(a,state)<180))state.follow=!state.follow;
  const waypoints=[{x:110,y:300},{x:450,y:300},{x:790,y:300},{x:790,y:75}];
  for(const ally of state.allies){ally.invulnerable=Math.max(0,ally.invulnerable-dt);if(ally.hp<=0||ally.safe)continue;const waypoint=waypoints[ally.waypoint];if(state.follow&&distance(ally,state)<220&&waypoint){const a=Math.atan2(waypoint.y-ally.y,waypoint.x-ally.x);move(ally,Math.cos(a)*65*dt,Math.sin(a)*65*dt,state.obstacles,12);if(distance(ally,waypoint)<20)ally.waypoint++;}if(ally.waypoint>=waypoints.length)ally.safe=true;}
 }
 state.useHeld=!!input.interact;
 if(state.beacon){state.beacon.invulnerable=Math.max(0,state.beacon.invulnerable-dt);if(input.interact&&distance(state,state.beacon)<90&&state.force>=25&&!state.repairCooldown&&state.beacon.hp>0&&state.beacon.hp<state.beacon.maxHp){state.force-=25;state.beacon.hp=Math.min(state.beacon.maxHp,state.beacon.hp+35);state.repairCooldown=4;state.events.push('heal');}}
 if(chapter.hazard==='security-sweep'){const phase=state.time%9;state.sweepActive=phase>2&&phase<6;state.sweepX=80+Math.max(0,phase-2)/4*740;if(state.sweepActive&&Math.abs(state.x-state.sweepX)<20)damagePlayer(state,20,0,true);}
 if (chapter.hazard === 'artillery') {
  const silenced = chapter.mode === 'sabotage' && state.relays.every(r => r.progress >= 1);
  state.artilleryClock -= dt;
  if (!silenced && state.artilleryClock <= 0) {
   state.strikes.push({ x: clamp(state.x + (random(state) - .5) * 100, 70, WIDTH - 70), y: clamp(state.y + (random(state) - .5) * 100, 70, HEIGHT - 70), timer: 1.5, radius: 70 });
   state.artilleryClock = 3.0; state.events.push('artillery-warning');
  }
  for (const strike of state.strikes) { strike.timer -= dt; if (strike.timer <= 0 && !strike.exploded) { strike.exploded = true; sparks(state, strike.x, strike.y, '#ffc28a', 25); if (distance(strike, state) < strike.radius) damagePlayer(state, 34, 0, true); } }
  state.strikes = state.strikes.filter(strike => strike.timer > -.3);
 }
 if (chapter.hazard === 'breach') {
  const sealed = chapter.breachSealable && state.relays.some(r => r.progress >= 1);
  state.breachActive = !sealed && state.time % 10 >= 5;
  if (state.breachActive) { move(state, dt * 125, 0, state.obstacles); if (state.x > WIDTH - 45) damagePlayer(state, 18, 0, true); }
 }
 if (chapter.shieldZone && distance(state, { x:450, y:420 }) < 85) state.force = Math.min(100, state.force + dt * 12);
 for (const pickup of state.pickups) if (distance(pickup, state) < 30) { state.hp = Math.min(state.maxHp, state.hp + 30); state.force = Math.min(100, state.force + 20); pickup.used = true; state.events.push('heal'); }
 state.pickups = state.pickups.filter(p => !p.used);
 for (const particle of state.particles) { particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.life -= dt; }
 state.particles = state.particles.filter(p => p.life > 0).slice(-150);
 state.enemies = state.enemies.filter(e => !e.dead);
 if(state.status==='active'&&((state.beacon&&state.beacon.hp<=0)||(chapter.mode==='escort'&&state.allies.filter(a=>a.hp>0).length<2))){state.status='lost';state.failureReason='objective';}
 if (state.status === 'active') {
  if(chapter.mode==='escort'&&state.allies.filter(a=>a.safe).length>=2)state.status='won';
  if (chapter.survivalDuel && state.time >= 45) state.status = 'won';
  if (!chapter.survivalDuel && (chapter.mode === 'assault' || chapter.mode === 'duel') && state.kills >= chapter.count) state.status = 'won';
  if (chapter.mode === 'holdout' && state.time >= 45) state.status = 'won';
  if (chapter.mode === 'sabotage' && state.relays.every(r => r.progress >= 1) && distance(state, state.extraction) < 45) state.status = 'won';
 }
 return state;
}
export function objectiveText(state) {
 const chapter = getMission(state.chapterId, state.routeId);
 if(chapter.mode==='escort')return `Civilians safe: ${state.allies.filter(a=>a.safe).length}/2 required · ${state.follow?'FOLLOWING — stay close':'WAITING — tap USE nearby'} `;
 if(chapter.protectObjective)return `Protect the beacon · ${Math.max(0,Math.ceil(45-state.time))}s · Integrity ${state.beacon.hp}/${state.beacon.maxHp} · Hold USE nearby to repair`;
 if (chapter.survivalDuel) return `Survive the duel · ${Math.max(0, Math.ceil(45 - state.time))}s remaining · Ahsoka cannot be killed`;
 if (chapter.mode === 'holdout') return `Hold the line · ${Math.max(0, Math.ceil(45 - state.time))}s until extraction`;
 if (chapter.mode === 'sabotage') { const done = state.relays.filter(r => r.progress >= 1).length; return done === state.relays.length ? 'Relays down. Reach the green extraction marker!' : `Relays disabled: ${done}/${state.relays.length} · Stand nearby and hold F / USE`; }
 if (chapter.mode === 'duel') return `Duel · ${chapter.enemy}`;
 return `Hostiles neutralized: ${state.kills}/${chapter.count}`;
}
