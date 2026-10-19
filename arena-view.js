import { drawMinigame } from './minigames.js';
import { getDiscipline } from './mastery.js';
import { heroes, getMission, getDifficulty } from './campaign.js';
import { WIDTH, HEIGHT, stepArena } from './arena.js';
import { drawFlight } from './flight.js';
const palettes = { desert: ['#30242a','#a4774f','#725a43'], crystal: ['#142936','#5da6b3','#365364'], jungle: ['#192829','#6f9a63','#355847'], witch: ['#24182c','#b25c8f','#57344d'], city: ['#182536','#7398c0','#3d536b'], foundry: ['#27232a','#e6a15e','#66574b'], prison: ['#18242e','#8babc2','#3e5265'], temple: ['#221a31','#b391da','#55476b'], flagship: ['#1a2333','#a2bdd8','#40516a'], venator: ['#1a2730','#9ab8cb','#3f5663'], frigate:['#152332','#7fa9bb','#3d5266'], canyon:['#342826','#d19462','#7f5b44'], throne:['#1c2638','#9cbfdd','#465d79'], village:['#23342c','#a0b27a','#50644a'], vault:['#29263a','#c2a4e0','#564a70'], undercity:['#1a2232','#b27ca6','#4f435d'] };
export class ArenaView {
 constructor(canvas, state, { update, finish, pause, simulate = stepArena, effectsEnabled = true }) {
  this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.state = state; this.simulate = simulate; this.effectsEnabled=effectsEnabled;this.hitStop=0;this.shake=0;this.visualClock=0;
  this.update = update; this.finish = finish; this.onPause = pause; this.keys = new Set(); this.taps = new Set(); this.aim = null; this.paused = false; this.stopped = false; this.last = null;
  this.abort = new AbortController(); const signal = this.abort.signal;
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const active = () => !this.stopped && !document.querySelector('dialog[open]') && !document.getElementById('campaign-view').hidden;
  window.addEventListener('keydown', event => {
   if (!active() || event.ctrlKey || event.metaKey || event.altKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
   const key = event.key.toLowerCase();
   if (key === 'p' || key === 'escape') { event.preventDefault(); if (!event.repeat) this.setPaused(!this.paused); return; }
   if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','q','e','f','r'].includes(key)) { event.preventDefault(); this.keys.add(key); if(!event.repeat)this.taps.add(key); }
  }, { signal });
  window.addEventListener('keyup', event => this.keys.delete(event.key.toLowerCase()), { signal });
  window.addEventListener('blur', () => this.setPaused(true), { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) this.setPaused(true); }, { signal });
  document.addEventListener('outer-rim-view', event => { if (event.detail !== 'campaign') this.setPaused(true); }, { signal });
  canvas.addEventListener('pointermove', event => {
   if (event.pointerType === 'touch' && event.buttons === 0) return;
   const rect = canvas.getBoundingClientRect(); this.aim = { x: (event.clientX - rect.left) / rect.width * WIDTH, y: (event.clientY - rect.top) / rect.height * HEIGHT };
  }, { signal });
  canvas.addEventListener('pointerleave', () => { this.keys.delete('mouse'); this.keys.delete('right'); }, { signal });
  canvas.addEventListener('pointerdown', event => { if (!active() || this.paused) return; event.preventDefault(); if (event.pointerType !== 'touch') {const key=event.button===2?'right':'mouse';this.keys.add(key);this.taps.add(key);} else { const rect = canvas.getBoundingClientRect(); this.aim = { x: (event.clientX - rect.left) / rect.width * WIDTH, y: (event.clientY - rect.top) / rect.height * HEIGHT }; } canvas.setPointerCapture(event.pointerId); }, { signal });
  canvas.addEventListener('pointerup', event => { this.keys.delete(event.button === 2 ? 'right' : 'mouse'); }, { signal });
  canvas.addEventListener('pointercancel', () => { this.keys.delete('mouse'); this.keys.delete('right'); }, { signal });
  canvas.addEventListener('contextmenu', event => event.preventDefault(), { signal });
  document.querySelectorAll('[data-control]').forEach(button => {
   const key = button.dataset.control;
   button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(event.pointerId); this.keys.add(key); this.taps.add(key); button.classList.add('held'); }, { signal });
   const release = () => { this.keys.delete(key); button.classList.remove('held'); };
   button.addEventListener('pointerup', release, { signal }); button.addEventListener('pointercancel', release, { signal });
   button.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.keys.add(key); if(!event.repeat)this.taps.add(key); } }, { signal });
   button.addEventListener('keyup', event => { if (event.key === 'Enter' || event.key === ' ') this.keys.delete(key); }, { signal });
   button.addEventListener('blur', release, { signal });
  });
  this.frame = this.frame.bind(this); this.raf = requestAnimationFrame(this.frame); this.update(state);
 }
 setPaused(value) { if (this.stopped) return; this.paused = value; this.keys.clear(); this.taps.clear(); document.querySelectorAll('[data-control]').forEach(b => b.classList.remove('held')); this.last = null; this.onPause(value); }
 destroy() { this.stopped = true; cancelAnimationFrame(this.raf); this.abort.abort(); this.keys.clear(); this.taps.clear(); }
 frame(timestamp) {
  if (this.stopped) return;
  const dt = this.last === null ? 0 : Math.min(.05, (timestamp - this.last) / 1000); this.last = timestamp;
  if (document.querySelector('dialog[open]') && !this.paused) this.setPaused(true);
  this.visualClock+=dt;this.shake=Math.max(0,this.shake-dt*25);this.hitStop=Math.max(0,this.hitStop-dt);
  if (!this.paused && this.hitStop===0) {
   const has = key => this.keys.has(key) || this.taps.has(key);
   const input = { x: Number(has('d') || has('arrowright')) - Number(has('a') || has('arrowleft')), y: Number(has('s') || has('arrowdown')) - Number(has('w') || has('arrowup')), aim: this.aim, attack: has(' ') || has('mouse'), block: has('shift') || has('right'), dash: has('q'), special: has('e'), interact: has('f'), grab: has('r') };
   this.simulate(this.state, input, dt); this.taps.clear(); this.update(this.state);
   if(this.effectsEnabled){if(this.state.events.includes('hit')||this.state.events.includes('explosion'))this.shake=3;if(this.state.events.includes('enemy-down')||this.state.events.includes('perfect-parry'))this.hitStop=.035;}
   if (this.state.status !== 'active') { this.draw(); this.finish(this.state); return; }
  }
  this.drawWithFeedback(); this.raf = requestAnimationFrame(this.frame);
 }
 drawWithFeedback(){const ctx=this.ctx;ctx.save();if(this.effectsEnabled&&this.shake>0)ctx.translate(Math.sin(this.visualClock*99)*this.shake,Math.cos(this.visualClock*87)*this.shake);this.draw();ctx.restore();}
 draw() {
  const ctx = this.ctx, s = this.state, chapter = getMission(s.chapterId, s.routeId), hero = heroes.find(h => h.id === s.heroId), palette = palettes[chapter.backdrop] || palettes.city;
  if(s.kind==='minigame'){drawMinigame(ctx,s);return;}
  if(s.kind==='flight'){drawFlight(ctx,s,this.aim);return;}
  if(!this.backdrop){this.backdrop=document.createElement('canvas');this.backdrop.width=WIDTH;this.backdrop.height=HEIGHT;paintBackdrop(this.backdrop.getContext('2d'),chapter,palette);}
  ctx.drawImage(this.backdrop,0,0);
  if (['sabotage','decrypt'].includes(chapter.mode)) {
   const ready = chapter.mode==='decrypt'?s.console.segments>=3:s.relays.every(r => r.progress >= 1);
   ctx.strokeStyle = ready ? '#94e3b5' : '#94e3b533'; ctx.lineWidth = 2; ctx.setLineDash([6,6]); ctx.strokeRect(s.extraction.x - 40, s.extraction.y - 30, 80, 60); ctx.setLineDash([]);
   ctx.fillStyle = ready ? '#94e3b5' : '#94e3b566'; ctx.font = '9px monospace'; ctx.textAlign = 'center'; ctx.fillText('EXTRACT', s.extraction.x, s.extraction.y + 46); ctx.textAlign = 'left';
  }
  if (chapter.shieldZone) { ctx.fillStyle='#8bcfff12'; ctx.strokeStyle='#8bcfff66'; ctx.lineWidth=2; ctx.beginPath();ctx.arc(450,420,85,0,Math.PI*2);ctx.fill();ctx.stroke(); }
  if (chapter.hazard === 'breach') { ctx.fillStyle=s.breachActive?'#ee9e7544':'#667f9a22';ctx.fillRect(WIDTH-28,60,28,HEIGHT-120); if(s.breachActive){ctx.strokeStyle='#c5e0f066';for(let i=0;i<12;i++){const y=70+i*35,x=(s.time*230+i*75)%WIDTH;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+40,y);ctx.stroke();}} }
  for (const strike of s.strikes) { ctx.strokeStyle=strike.exploded?'#ffe0a2':'#f7986d';ctx.fillStyle=strike.exploded?'#ffbc7944':'#ed764c18';ctx.lineWidth=2;ctx.beginPath();ctx.arc(strike.x,strike.y,strike.radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(strike.x-12,strike.y);ctx.lineTo(strike.x+12,strike.y);ctx.moveTo(strike.x,strike.y-12);ctx.lineTo(strike.x,strike.y+12);ctx.stroke(); }
  if(chapter.hazard==='security-sweep'){ctx.strokeStyle=s.sweepActive?'#fa9b83':'#8ba8be55';ctx.lineWidth=s.sweepActive?5:1;ctx.setLineDash(s.sweepActive?[]:[8,8]);ctx.beginPath();ctx.moveTo(s.sweepX,25);ctx.lineTo(s.sweepX,HEIGHT-25);ctx.stroke();ctx.setLineDash([]);}
  if(chapter.mode==='escort'){ctx.strokeStyle='#a8dfb266';ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(110,470);for(const point of chapter.escortWaypoints||[{x:110,y:300},{x:790,y:300},{x:790,y:75}])ctx.lineTo(point.x,point.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#b6efbc';ctx.strokeRect(750,40,80,60);ctx.fillStyle='#b6efbc';ctx.font='9px monospace';ctx.fillText('SAFE EXIT',757,31);}
  for (const rect of s.obstacles) {
   ctx.fillStyle = '#0005'; ctx.fillRect(rect.x + 7, rect.y + 9, rect.w, rect.h);
   ctx.fillStyle = palette[2]; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); ctx.strokeStyle = palette[1] + '66'; ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
   ctx.fillStyle = '#ffffff10'; ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, 5);
   ctx.strokeStyle = '#090e1644'; ctx.beginPath(); ctx.moveTo(rect.x + 8, rect.y + 10); ctx.lineTo(rect.x + rect.w - 8, rect.y + rect.h - 10); ctx.stroke();
  }
  for (const relay of s.relays) {
   const done = relay.progress >= 1; ctx.save(); ctx.translate(relay.x, relay.y);
   ctx.strokeStyle = relay.contested?'#ef9c86':done ? '#9fe0b6' : '#e9b872'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke();
   ctx.fillStyle = done ? '#254b3a' : '#584731'; ctx.fillRect(-13, -13, 26, 26); ctx.fillStyle = done ? '#a9e3c0' : '#f1c78a'; ctx.fillRect(-6, -6, 12, 12);
   if (!done && relay.progress > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 33, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * relay.progress); ctx.stroke(); }
   ctx.fillStyle = done ? '#9fe0b6' : '#e9b872'; ctx.font = '9px monospace'; ctx.textAlign = 'center'; ctx.fillText(chapter.mode==='control'?(done?'ALLY SUPPORT GUN':relay.contested?'CONTESTED — CLEAR HOSTILES':'HOLD F TO CAPTURE'):(done ? 'OFFLINE' : 'HOLD F / USE'), 0, 48); ctx.restore();
  }
  for(const bomb of s.enemyBombs){ctx.strokeStyle='#f4a085';ctx.fillStyle=bomb.exploded?'#ef976555':'#e5a17611';ctx.lineWidth=2;ctx.beginPath();ctx.arc(bomb.x,bomb.y,bomb.radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#f4b896';ctx.beginPath();ctx.arc(bomb.x,bomb.y,6,0,Math.PI*2);ctx.fill();}
  if(s.courier){const c=s.courier;ctx.fillStyle=c.slow>0?'#c7b7ea':'#bd91a8';ctx.beginPath();ctx.arc(c.x,c.y,11,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b59b6f';ctx.fillRect(c.x-11,c.y+7,22,16);ctx.strokeStyle='#eac994';ctx.setLineDash([4,6]);ctx.beginPath();ctx.arc(c.x,c.y,55,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.font='8px monospace';ctx.textAlign='center';ctx.fillStyle='#eac994';ctx.fillText('COURIER · TAP USE TO CATCH',c.x,c.y-24);ctx.textAlign='left';}
  if(s.console){const t=s.console;ctx.fillStyle='#274f67';ctx.fillRect(t.x-24,t.y-16,48,32);ctx.strokeStyle='#a3daf2';ctx.strokeRect(t.x-24,t.y-16,48,32);ctx.font='9px monospace';ctx.fillStyle='#b9dced';ctx.textAlign='center';ctx.fillText('ARCHIVE CONSOLE',t.x,t.y-28);ctx.textAlign='left';const x=230,y=HEIGHT-65,w=440;ctx.fillStyle='#091521ee';ctx.fillRect(x-12,y-27,w+24,63);if(t.segments<3){const center=[.5,.25,.75][t.segments],window=getDifficulty(s.difficultyId).decryptWindow;ctx.fillStyle='#182d41';ctx.fillRect(x,y,w,12);ctx.fillStyle='#7daacb';ctx.fillRect(x+(center-window)*w,y,window*2*w,12);ctx.fillStyle='#f1cd95';ctx.fillRect(x+(s.time*.45%1)*w-2,y-5,4,22);ctx.fillStyle='#abc9dc';ctx.font='9px monospace';ctx.fillText('TAP USE IN THE BLUE WINDOW · '+t.segments+'/3',x,y-10);}else{ctx.fillStyle='#b7e1bf';ctx.font='11px monospace';ctx.fillText('DECODE COMPLETE · REACH EXTRACTION',x+50,y+8);}}
  for(const barrel of s.barrels){if(barrel.dead)continue;ctx.save();ctx.translate(barrel.x,barrel.y);if(barrel.held){ctx.strokeStyle=hero.color;ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.stroke();}ctx.fillStyle='#85563b';ctx.fillRect(-12,-15,24,30);ctx.strokeStyle='#e6ae73';ctx.strokeRect(-12,-15,24,30);ctx.fillStyle='#f7c17c';ctx.fillRect(-6,-4,12,8);ctx.restore();}
  for(const ally of s.allies){if(!ally.hp)continue;ctx.fillStyle=ally.safe?'#b8edc0':'#a9c9d8';ctx.beginPath();ctx.arc(ally.x,ally.y,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4c798b';ctx.fillRect(ally.x-10,ally.y+7,20,14);ctx.fillStyle='#314c60';ctx.fillRect(ally.x-16,ally.y-21,32,4);ctx.fillStyle='#a8e4ba';ctx.fillRect(ally.x-16,ally.y-21,32*ally.hp/ally.maxHp,4);}
  if(s.beacon){const b=s.beacon;ctx.fillStyle='#243e56';ctx.fillRect(b.x-21,b.y-21,42,42);ctx.strokeStyle=b.hp>80?'#9fd8f0':'#f0a88d';ctx.lineWidth=2;ctx.strokeRect(b.x-21,b.y-21,42,42);ctx.beginPath();ctx.arc(b.x,b.y,34+Math.sin(s.time*3)*3,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#a6d9ef';ctx.fillRect(b.x-30,b.y-38,60*b.hp/b.maxHp,4);ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText('BEACON · HOLD USE TO REPAIR',b.x,b.y+50);ctx.textAlign='left';}
  for(const decoy of s.decoys){ctx.fillStyle='#7fcdff55';ctx.beginPath();ctx.arc(decoy.x,decoy.y-7,10,0,Math.PI*2);ctx.fill();ctx.fillRect(decoy.x-12,decoy.y+2,24,24);ctx.strokeStyle='#7fcdff66';ctx.beginPath();ctx.arc(decoy.x,decoy.y,25,0,Math.PI*2);ctx.stroke();}
  for(const g of s.grenades){ctx.fillStyle='#b9deed';ctx.beginPath();ctx.arc(g.x,g.y,6,0,Math.PI*2);ctx.fill();}
  if(s.saber){const saber=s.saber;ctx.save();ctx.translate(saber.x,saber.y);ctx.rotate(s.time*24);ctx.shadowBlur=15;ctx.shadowColor='#f47774';ctx.strokeStyle='#ffb2a1';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(chapter.doubleBlade?-40:0,0);ctx.lineTo(40,0);ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#5f6876';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(5,0);ctx.stroke();ctx.restore();}
  for (const p of s.pickups) { ctx.fillStyle = '#a7e8bc'; ctx.shadowColor = '#87ec9e'; ctx.shadowBlur = 12; ctx.fillRect(p.x - 9, p.y - 3, 18, 6); ctx.fillRect(p.x - 3, p.y - 9, 6, 18); ctx.shadowBlur = 0; }
  for (const enemy of s.enemies) {
   ctx.save(); ctx.translate(enemy.x, enemy.y);
   if (chapter.stealth && !s.alarm) {ctx.fillStyle='#e7c88618';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,205,enemy.angle-.65,enemy.angle+.65);ctx.closePath();ctx.fill();}
   if(enemy.kind==='sniper'&&enemy.windup>0){ctx.strokeStyle='#ee9b9555';ctx.lineWidth=1;ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(enemy.angle)*500,Math.sin(enemy.angle)*500);ctx.stroke();ctx.setLineDash([]);}
   if (enemy.windup > 0) { ctx.strokeStyle = '#f08a7488'; ctx.fillStyle = '#f08a7420'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, enemy.boss?115:enemy.melee?80:29, 0, Math.PI * 2); ctx.fill(); ctx.stroke();const progress=1-enemy.windup/(enemy.windupMax||1);ctx.strokeStyle='#ffd3a5';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,enemy.boss?115:enemy.melee?80:29,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);ctx.stroke(); }
   ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(3, 10, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
   if(enemy.jetTrail>0){ctx.fillStyle='#ffb46c99';ctx.beginPath();ctx.arc(-Math.cos(enemy.angle)*23,-Math.sin(enemy.angle)*23,13,0,Math.PI*2);ctx.fill();}
   if(enemy.kind==='droideka'&&enemy.guarding){ctx.fillStyle='#84b8dd22';ctx.strokeStyle='#9ed3fa99';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.fill();ctx.stroke();}
   if (enemy.guarding) { ctx.strokeStyle = '#c6d8eb'; ctx.lineWidth = 3; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(0,0,27,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]); }
   if (enemy.phase === 2) { ctx.strokeStyle = '#ed937966'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0,0,32,0,Math.PI*2); ctx.stroke(); }
   ctx.rotate(enemy.angle);
   const isClone = ['siege','venator','ahsoka-verdict','ahsoka-tribunal'].includes(chapter.id), isPirate = chapter.id === 'florrum';
   ctx.fillStyle = enemy.flash > 0 ? '#fff2c4' : enemy.boss ? '#443d43' : isClone ? '#c6cdd2' : chapter.id==='ahsoka-trandoshan' ? '#7a9461' : isPirate ? '#7d654e' : '#687b88';
   ctx.fillRect(-13, -15, 26, 30);if(enemy.kind==='droideka'){ctx.fillRect(10,-22,20,7);ctx.fillRect(10,15,20,7);}  ctx.fillStyle = enemy.boss && chapter.id === 'ahsoka' ? '#d78e63' : enemy.boss ? '#c5b6a4' : isClone ? '#a3b3be' : '#a5a799'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
   ctx.fillStyle = enemy.boss ? '#dedbd8' : isClone ? '#263746' : '#f18c76'; ctx.fillRect(4, -7, 6, 14);
   if (enemy.boss && ['dooku','plagueis-throne','ahsoka','mandalore','dooku-hand','obiwan-utapau'].includes(chapter.id)) { ctx.fillStyle = '#503939'; ctx.beginPath(); ctx.moveTo(-12,-15); ctx.lineTo(-29,-23); ctx.lineTo(-29,23); ctx.lineTo(-12,15); ctx.fill(); ctx.strokeStyle = ['ahsoka','dooku-hand'].includes(chapter.id) ? '#9cd8ff':chapter.id==='obiwan-utapau'?'#a8e6b1' : chapter.id === 'mandalore' ? '#e7edf3' : '#ff7377'; ctx.lineWidth = 4; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(10, 14); ctx.lineTo(64, 14); ctx.stroke(); if(chapter.id==='ahsoka'){ctx.beginPath();ctx.moveTo(9,-14);ctx.lineTo(50,-14);ctx.stroke();} if(chapter.id==='obiwan-utapau'){for(const blade of [-1,1]){ctx.strokeStyle=blade<0?'#91caff':'#a8e6b1';ctx.beginPath();ctx.moveTo(8,blade*20);ctx.lineTo(62,blade*35);ctx.stroke();}} if(chapter.id==='mandalore'){ctx.strokeStyle='#15171c';ctx.lineWidth=2;ctx.stroke();} ctx.shadowBlur = 0; }
   else { ctx.fillStyle = enemy.kind==='heavy'?'#35536c':enemy.kind==='melee'?'#9f86bb':'#18252e'; ctx.fillRect(9, -4, enemy.melee ? 26 : 20, 8); }
   ctx.restore();
   if(!enemy.boss&&['sniper','droideka','grenadier','jetpack','heavy'].includes(enemy.kind)){ctx.fillStyle='#a0b5c9';ctx.font='6px monospace';ctx.textAlign='center';ctx.fillText(enemy.kind.toUpperCase(),enemy.x,enemy.y+36);ctx.textAlign='left';}
   ctx.fillStyle = '#14202c'; ctx.fillRect(enemy.x - 22, enemy.y - 27, 44, 4); ctx.fillStyle = '#e58c83'; ctx.fillRect(enemy.x - 22, enemy.y - 27, 44 * Math.max(0, enemy.hp / enemy.maxHp), 4);
  }
  if(s.squadTime>0){for(const side of [-1,1]){const x=Math.max(28,Math.min(WIDTH-28,s.x+side*42)),y=Math.max(28,Math.min(HEIGHT-28,s.y+30));ctx.fillStyle='#b8cfe0';ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fill();ctx.fillStyle='#416e9c';ctx.fillRect(x-3,y-10,6,20);ctx.fillStyle='#111c2b';ctx.fillRect(x-8,y-2,16,4);}ctx.fillStyle='#a6cbef';ctx.font='9px monospace';ctx.fillText('SQUAD COVER '+Math.ceil(s.squadTime)+'s',s.x-48,s.y+57);}
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  if (s.dash > 0) { ctx.fillStyle = hero.color + '33'; ctx.fillRect(-60, -15, 60, 30); }
  ctx.globalAlpha = s.invulnerable > 0 && Math.floor(s.time * 18) % 2 ? .55 : 1;
  ctx.fillStyle = '#0007'; ctx.beginPath(); ctx.ellipse(3, 8, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
  const garment=['maul','plagueis'].includes(s.heroId)?'#3e3849':s.heroId==='ahsoka'?'#825950':s.heroId==='ventress'?'#4f354d':s.heroId==='dooku'?'#51433b':s.heroId==='obiwan'?'#c4b49a':s.heroId==='rex'?'#b8ccdf':s.heroId==='padme'?'#deddd3':'#776353';const cloth=ctx.createLinearGradient(-24,-20,15,18);cloth.addColorStop(0,garment);cloth.addColorStop(1,'#151923');ctx.fillStyle=cloth; ctx.beginPath(); ctx.moveTo(12,-16); ctx.lineTo(-23,-21); ctx.lineTo(-29,0); ctx.lineTo(-23,21); ctx.lineTo(12,16); ctx.closePath(); ctx.fill();
  const skin=s.hit>0?'#fff':s.heroId==='maul'?'#cc6557':s.heroId==='ahsoka'?'#eaa171':s.heroId==='ventress'?'#d9d6d0':s.heroId==='dooku'?'#c3ae9b':s.heroId==='plagueis'?'#b6bdb1':'#d5b298';const face=ctx.createRadialGradient(-4,-5,2,0,0,14);face.addColorStop(0,skin);face.addColorStop(1,s.heroId==='maul'?'#66323d':'#665249');ctx.fillStyle=face; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  if(s.riposte>0){ctx.strokeStyle='#bbecff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,19,0,Math.PI*2);ctx.stroke();}
  if (s.heroId === 'ahsoka') { ctx.strokeStyle='#c9d6dd';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-8,-12);ctx.lineTo(-18,-21);ctx.moveTo(-8,12);ctx.lineTo(-18,21);ctx.stroke(); }
  if(s.heroId==='rex'){ctx.fillStyle='#c4d5e5';ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4d85b6';ctx.fillRect(-12,-3,24,6);ctx.fillStyle='#102030';ctx.fillRect(1,-10,5,20);}
  if (s.heroId === 'maul') { ctx.fillStyle = '#1b1823'; ctx.fillRect(-4,-12,5,24); ctx.fillRect(-11,-3,22,5); }
  ctx.globalAlpha = 1;
  if (!chapter.forceOnly && !s.saber && !['blaster','siphon'].includes(hero.combatStyle)) {
   const swordAngle = s.swing > 0 ? -1.4 + (1 - s.swing / .22) * 2.8 : -.3;
   ctx.save(); ctx.rotate(swordAngle); ctx.shadowColor = hero.color; ctx.shadowBlur = 16; ctx.strokeStyle = hero.color; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(s.swing > 0 ? 88 : 62, 10); ctx.stroke(); if(chapter.doubleBlade){ctx.beginPath();ctx.moveTo(4,10);ctx.lineTo(s.swing>0?-80:-55,10);ctx.stroke();} if(['ahsoka','ventress'].includes(hero.id)){ctx.beginPath();ctx.moveTo(18,-12);ctx.lineTo(s.swing>0?72:48,-12);ctx.stroke();} ctx.shadowBlur = 0; ctx.strokeStyle = '#edfaff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  if(hero.combatStyle==='blaster'){if(hero.id==='rex'){ctx.fillStyle='#273b4c';ctx.fillRect(8,8,24,8);ctx.fillStyle='#bbcad1';ctx.fillRect(27,10,9,4);}ctx.fillStyle='#273b4c';ctx.fillRect(8,-5,29,10);ctx.fillStyle='#bbcad1';ctx.fillRect(31,-3,9,6);}
  if(hero.combatStyle==='siphon'){ctx.fillStyle=hero.color;ctx.shadowBlur=15;ctx.shadowColor=hero.color;ctx.beginPath();ctx.arc(20,0,5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
  if (s.block && hero.combatStyle!=='blaster') { ctx.strokeStyle = hero.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 30, -1.5, 1.5); ctx.stroke(); }
  ctx.restore();
  if(this.aim){ctx.strokeStyle=hero.color+'aa';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(this.aim.x,this.aim.y,10,0,Math.PI*2);ctx.moveTo(this.aim.x-17,this.aim.y);ctx.lineTo(this.aim.x-6,this.aim.y);ctx.moveTo(this.aim.x+6,this.aim.y);ctx.lineTo(this.aim.x+17,this.aim.y);ctx.moveTo(this.aim.x,this.aim.y-17);ctx.lineTo(this.aim.x,this.aim.y-6);ctx.moveTo(this.aim.x,this.aim.y+6);ctx.lineTo(this.aim.x,this.aim.y+17);ctx.stroke();}
  if(s.lightning>0){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);ctx.strokeStyle='#dbbaff';ctx.shadowColor='#ae77ff';ctx.shadowBlur=14;ctx.lineWidth=2;for(let branch=-1;branch<=1;branch++){ctx.beginPath();ctx.moveTo(20,branch*5);for(let j=1;j<=7;j++)ctx.lineTo(20+j*(s.heroId==='dooku'?(getDiscipline(s.heroId,s.disciplineId)?.lightningReach||230)/7:18),branch*j*6+Math.sin(s.time*80+j*5+branch)*9);ctx.stroke();}ctx.restore();}
  if (s.push > 0) { ctx.strokeStyle = hero.color + '88'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, (1 - s.push / .45) * (getDiscipline(s.heroId,s.disciplineId)?.siphonRadius||230), hero.combatStyle==='power'?s.angle-(getDiscipline(s.heroId,s.disciplineId)?.pushArc||1.1):0, hero.combatStyle==='power'?s.angle+(getDiscipline(s.heroId,s.disciplineId)?.pushArc||1.1):Math.PI*2); ctx.stroke(); }
  for (const bullet of s.bullets) { ctx.strokeStyle = bullet.friendly ? (bullet.color || '#b3eaff') : bullet.lightning ? '#c9a1ff' : '#ff9c73'; ctx.lineWidth = 3; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 9; ctx.beginPath(); ctx.moveTo(bullet.x, bullet.y); ctx.lineTo(bullet.x - bullet.vx * .04, bullet.y - bullet.vy * .04); ctx.stroke(); ctx.shadowBlur = 0; }
  for (const p of s.particles) { ctx.globalAlpha = Math.min(1, p.life * 3); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); } ctx.globalAlpha = 1;
  for(const text of s.texts){ctx.globalAlpha=Math.min(1,text.life*2);ctx.fillStyle=text.color;ctx.font=text.text.length>4?'bold 10px monospace':'bold 15px monospace';ctx.textAlign='center';ctx.fillText(text.text,text.x,text.y);ctx.textAlign='left';}ctx.globalAlpha=1;
  if(s.streak>1){ctx.fillStyle='#e4bf85';ctx.font='bold 12px monospace';ctx.fillText(s.streak+' TAKEDOWN STREAK',WIDTH-205,HEIGHT-30);ctx.fillStyle='#5a4932';ctx.fillRect(WIDTH-205,HEIGHT-22,150,3);ctx.fillStyle='#e4bf85';ctx.fillRect(WIDTH-205,HEIGHT-22,150*s.streakClock/4,3);}
  if (s.hit > 0) { ctx.strokeStyle = '#ef7777'; ctx.lineWidth = 10; ctx.strokeRect(0, 0, WIDTH, HEIGHT); }
  if (chapter.mode === 'duel' && s.enemies[0]) { const boss = s.enemies[0]; ctx.fillStyle = '#090f1ddd'; ctx.fillRect(230, 55, 440, 33); ctx.fillStyle = '#e28d89'; ctx.fillRect(240, 79, 420 * Math.max(0, boss.hp / boss.maxHp), 3); ctx.fillStyle = '#e3d6d4'; ctx.font = '11px monospace'; ctx.textAlign = 'center'; ctx.fillText(chapter.enemy.toUpperCase() + (boss.guarding ? ' · GUARDING — USE FORCE' : boss.phase === 2 ? ' · PHASE II' : ' · PHASE I'), 450, 71); ctx.textAlign = 'left'; }
 }
}

function paintBackdrop(ctx,chapter,palette){
  ctx.fillStyle = palette[0]; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(450, 220, 20, 450, 220, 520); glow.addColorStop(0, palette[1] + '22'); glow.addColorStop(1, '#060b1190'); ctx.fillStyle = glow; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.lineWidth = 1; ctx.strokeStyle = palette[1] + '14';
  for (let x = 0; x < WIDTH; x += 45) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke(); }
  for (let y = 0; y < HEIGHT; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke(); }
  for (let i = 0; i < 45; i++) { ctx.fillStyle = palette[1] + '20'; ctx.fillRect((i * 193 + 37) % WIDTH, (i * 97 + 21) % HEIGHT, 2, 2); }
  ctx.save();
  if(['desert','canyon'].includes(chapter.backdrop)){
   for(let i=0;i<70;i++){const x=(i*137+41)%WIDTH,y=(i*83+59)%HEIGHT;ctx.fillStyle=i%2?'#c6a17715':'#110e0b22';ctx.beginPath();ctx.ellipse(x,y,3+i%6,1+i%3,.3,0,Math.PI*2);ctx.fill();}
   for(let i=0;i<4;i++){ctx.strokeStyle='#1e181422';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(110+i*210,180+i%2*160,40,24,-.2,0,Math.PI*2);ctx.stroke();}
  }else if(['witch','jungle','village','swamp'].includes(chapter.backdrop)){
   for(let i=0;i<50;i++){const x=i%2?15+(i*61)%75:WIDTH-25-(i*71)%60,y=(i*77)%HEIGHT;ctx.fillStyle=i%3?'#294a3b55':'#77947622';ctx.beginPath();ctx.ellipse(x,y,15+i%20,8+i%14,.8,0,Math.PI*2);ctx.fill();}
  }else{
   ctx.strokeStyle='#b5d4e41a';ctx.lineWidth=2;for(let i=0;i<7;i++){ctx.strokeRect(55+i*120,55,90,32);ctx.strokeRect(55+i*120,HEIGHT-87,90,32);}
   if(['venator','frigate','flagship','prison','foundry'].includes(chapter.backdrop)){ctx.fillStyle='#9db9ca18';ctx.fillRect(35,95,WIDTH-70,3);ctx.fillRect(35,HEIGHT-98,WIDTH-70,3);for(let i=0;i<12;i++){ctx.fillStyle=i%2?'#9d86522b':'#10172155';ctx.fillRect(30+i*70,HEIGHT-42,35,8);}}
  }
  const shade=ctx.createRadialGradient(360,200,100,450,280,600);shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#03071177');ctx.fillStyle=shade;ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.restore();
  ctx.strokeStyle = palette[1] + '55'; ctx.lineWidth = 2; ctx.strokeRect(18, 18, WIDTH - 36, HEIGHT - 36);
  ctx.fillStyle = palette[1] + '60'; ctx.font = '10px monospace'; ctx.fillText(chapter.location + ' // ' + chapter.era.split(' · ')[0], 34, 44);
}
