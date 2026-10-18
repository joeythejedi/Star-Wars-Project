import { heroes, chapters } from './campaign.js';
import { WIDTH, HEIGHT, stepArena, objectiveText } from './arena.js';
const palettes = { desert: ['#30242a','#a4774f','#725a43'], crystal: ['#142936','#5da6b3','#365364'], jungle: ['#192829','#6f9a63','#355847'], witch: ['#24182c','#b25c8f','#57344d'], city: ['#182536','#7398c0','#3d536b'], foundry: ['#27232a','#e6a15e','#66574b'], prison: ['#18242e','#8babc2','#3e5265'], temple: ['#221a31','#b391da','#55476b'], flagship: ['#1a2333','#a2bdd8','#40516a'], venator: ['#1a2730','#9ab8cb','#3f5663'] };
export class ArenaView {
 constructor(canvas, state, { update, finish, pause }) {
  this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.state = state;
  this.update = update; this.finish = finish; this.onPause = pause; this.keys = new Set(); this.aim = null; this.paused = false; this.stopped = false; this.last = null;
  this.abort = new AbortController(); const signal = this.abort.signal;
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const active = () => !this.stopped && !document.querySelector('dialog[open]') && !document.getElementById('campaign-view').hidden;
  window.addEventListener('keydown', event => {
   if (!active() || event.ctrlKey || event.metaKey || event.altKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
   const key = event.key.toLowerCase();
   if (key === 'p' || key === 'escape') { event.preventDefault(); if (!event.repeat) this.setPaused(!this.paused); return; }
   if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','q','e','f'].includes(key)) { event.preventDefault(); this.keys.add(key); }
  }, { signal });
  window.addEventListener('keyup', event => this.keys.delete(event.key.toLowerCase()), { signal });
  window.addEventListener('blur', () => this.setPaused(true), { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) this.setPaused(true); }, { signal });
  document.addEventListener('outer-rim-view', event => { if (event.detail !== 'campaign') this.setPaused(true); }, { signal });
  canvas.addEventListener('pointermove', event => {
   if (event.pointerType === 'touch') return;
   const rect = canvas.getBoundingClientRect(); this.aim = { x: (event.clientX - rect.left) / rect.width * WIDTH, y: (event.clientY - rect.top) / rect.height * HEIGHT };
  }, { signal });
  canvas.addEventListener('pointerleave', () => { this.aim = null; this.keys.delete('mouse'); this.keys.delete('right'); }, { signal });
  canvas.addEventListener('pointerdown', event => { if (!active() || this.paused) return; event.preventDefault(); if (event.pointerType !== 'touch') this.keys.add(event.button === 2 ? 'right' : 'mouse'); else this.keys.add('mouse'); canvas.setPointerCapture(event.pointerId); }, { signal });
  canvas.addEventListener('pointerup', event => { this.keys.delete(event.button === 2 ? 'right' : 'mouse'); }, { signal });
  canvas.addEventListener('pointercancel', () => { this.keys.delete('mouse'); this.keys.delete('right'); }, { signal });
  canvas.addEventListener('contextmenu', event => event.preventDefault(), { signal });
  document.querySelectorAll('[data-control]').forEach(button => {
   const key = button.dataset.control;
   button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(event.pointerId); this.keys.add(key); this.aim = null; button.classList.add('held'); }, { signal });
   const release = () => { this.keys.delete(key); button.classList.remove('held'); };
   button.addEventListener('pointerup', release, { signal }); button.addEventListener('pointercancel', release, { signal });
   button.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.keys.add(key); } }, { signal });
   button.addEventListener('keyup', event => { if (event.key === 'Enter' || event.key === ' ') this.keys.delete(key); }, { signal });
   button.addEventListener('blur', release, { signal });
  });
  this.frame = this.frame.bind(this); this.raf = requestAnimationFrame(this.frame); this.update(state);
 }
 setPaused(value) { if (this.stopped) return; this.paused = value; this.keys.clear(); document.querySelectorAll('[data-control]').forEach(b => b.classList.remove('held')); this.last = null; this.onPause(value); }
 destroy() { this.stopped = true; cancelAnimationFrame(this.raf); this.abort.abort(); this.keys.clear(); }
 frame(timestamp) {
  if (this.stopped) return;
  const dt = this.last === null ? 0 : Math.min(.05, (timestamp - this.last) / 1000); this.last = timestamp;
  if (!this.paused) {
   const has = key => this.keys.has(key);
   const input = { x: Number(has('d') || has('arrowright')) - Number(has('a') || has('arrowleft')), y: Number(has('s') || has('arrowdown')) - Number(has('w') || has('arrowup')), aim: this.aim, attack: has(' ') || has('mouse'), block: has('shift') || has('right'), dash: has('q'), special: has('e'), interact: has('f') };
   stepArena(this.state, input, dt); this.update(this.state);
   if (this.state.status !== 'active') { this.draw(); this.finish(this.state); return; }
  }
  this.draw(); this.raf = requestAnimationFrame(this.frame);
 }
 draw() {
  const ctx = this.ctx, s = this.state, chapter = chapters.find(c => c.id === s.chapterId), hero = heroes.find(h => h.id === s.heroId), palette = palettes[chapter.backdrop] || palettes.city;
  ctx.fillStyle = palette[0]; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(450, 220, 20, 450, 220, 520); glow.addColorStop(0, palette[1] + '22'); glow.addColorStop(1, '#060b1190'); ctx.fillStyle = glow; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.lineWidth = 1; ctx.strokeStyle = palette[1] + '14';
  for (let x = 0; x < WIDTH; x += 45) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke(); }
  for (let y = 0; y < HEIGHT; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke(); }
  for (let i = 0; i < 45; i++) { ctx.fillStyle = palette[1] + '20'; ctx.fillRect((i * 193 + 37) % WIDTH, (i * 97 + 21) % HEIGHT, 2, 2); }
  ctx.strokeStyle = palette[1] + '55'; ctx.lineWidth = 2; ctx.strokeRect(18, 18, WIDTH - 36, HEIGHT - 36);
  ctx.fillStyle = palette[1] + '60'; ctx.font = '10px monospace'; ctx.fillText(chapter.location + ' // ' + chapter.era.split(' · ')[0], 34, 44);
  if (chapter.mode === 'sabotage') {
   const ready = s.relays.every(r => r.progress >= 1);
   ctx.strokeStyle = ready ? '#94e3b5' : '#94e3b533'; ctx.lineWidth = 2; ctx.setLineDash([6,6]); ctx.strokeRect(410, 465, 80, 60); ctx.setLineDash([]);
   ctx.fillStyle = ready ? '#94e3b5' : '#94e3b566'; ctx.font = '9px monospace'; ctx.textAlign = 'center'; ctx.fillText('EXTRACT', 450, 546); ctx.textAlign = 'left';
  }
  for (const rect of s.obstacles) {
   ctx.fillStyle = '#0005'; ctx.fillRect(rect.x + 7, rect.y + 9, rect.w, rect.h);
   ctx.fillStyle = palette[2]; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); ctx.strokeStyle = palette[1] + '66'; ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
   ctx.fillStyle = '#ffffff10'; ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, 5);
   ctx.strokeStyle = '#090e1644'; ctx.beginPath(); ctx.moveTo(rect.x + 8, rect.y + 10); ctx.lineTo(rect.x + rect.w - 8, rect.y + rect.h - 10); ctx.stroke();
  }
  for (const relay of s.relays) {
   const done = relay.progress >= 1; ctx.save(); ctx.translate(relay.x, relay.y);
   ctx.strokeStyle = done ? '#9fe0b6' : '#e9b872'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke();
   ctx.fillStyle = done ? '#254b3a' : '#584731'; ctx.fillRect(-13, -13, 26, 26); ctx.fillStyle = done ? '#a9e3c0' : '#f1c78a'; ctx.fillRect(-6, -6, 12, 12);
   if (!done && relay.progress > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 33, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * relay.progress); ctx.stroke(); }
   ctx.fillStyle = done ? '#9fe0b6' : '#e9b872'; ctx.font = '9px monospace'; ctx.textAlign = 'center'; ctx.fillText(done ? 'OFFLINE' : 'HOLD F / USE', 0, 48); ctx.restore();
  }
  for (const p of s.pickups) { ctx.fillStyle = '#a7e8bc'; ctx.shadowColor = '#87ec9e'; ctx.shadowBlur = 12; ctx.fillRect(p.x - 9, p.y - 3, 18, 6); ctx.fillRect(p.x - 3, p.y - 9, 6, 18); ctx.shadowBlur = 0; }
  for (const enemy of s.enemies) {
   ctx.save(); ctx.translate(enemy.x, enemy.y);
   if (enemy.windup > 0) { ctx.strokeStyle = '#f08a7488'; ctx.fillStyle = '#f08a7420'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, enemy.melee ? 75 : 29, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
   ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(3, 10, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
   ctx.rotate(enemy.angle);
   const isClone = ['siege','venator'].includes(chapter.id), isPirate = chapter.id === 'florrum';
   ctx.fillStyle = enemy.flash > 0 ? '#fff2c4' : enemy.boss ? '#443d43' : isClone ? '#c6cdd2' : isPirate ? '#7d654e' : '#687b88';
   ctx.fillRect(-13, -15, 26, 30); ctx.fillStyle = enemy.boss ? '#c5b6a4' : isClone ? '#a3b3be' : '#a5a799'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
   ctx.fillStyle = enemy.boss ? '#dedbd8' : isClone ? '#263746' : '#f18c76'; ctx.fillRect(4, -7, 6, 14);
   if (enemy.boss && chapter.id === 'dooku') { ctx.fillStyle = '#503939'; ctx.beginPath(); ctx.moveTo(-12,-15); ctx.lineTo(-29,-23); ctx.lineTo(-29,23); ctx.lineTo(-12,15); ctx.fill(); ctx.strokeStyle = '#ff7377'; ctx.lineWidth = 4; ctx.shadowColor = '#ff454d'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(10, 14); ctx.lineTo(64, 14); ctx.stroke(); ctx.shadowBlur = 0; }
   else { ctx.fillStyle = '#18252e'; ctx.fillRect(9, -4, enemy.melee ? 26 : 20, 8); }
   ctx.restore();
   ctx.fillStyle = '#14202c'; ctx.fillRect(enemy.x - 22, enemy.y - 27, 44, 4); ctx.fillStyle = '#e58c83'; ctx.fillRect(enemy.x - 22, enemy.y - 27, 44 * Math.max(0, enemy.hp / enemy.maxHp), 4);
  }
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  if (s.dash > 0) { ctx.fillStyle = hero.color + '33'; ctx.fillRect(-60, -15, 60, 30); }
  ctx.globalAlpha = s.invulnerable > 0 && Math.floor(s.time * 18) % 2 ? .55 : 1;
  ctx.fillStyle = '#0007'; ctx.beginPath(); ctx.ellipse(3, 8, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = s.heroId === 'maul' ? '#26232d' : '#594b41'; ctx.beginPath(); ctx.moveTo(12,-16); ctx.lineTo(-23,-21); ctx.lineTo(-29,0); ctx.lineTo(-23,21); ctx.lineTo(12,16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = s.hit > 0 ? '#fff' : s.heroId === 'maul' ? '#b54f49' : '#bea18a'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  if (s.heroId === 'maul') { ctx.fillStyle = '#1b1823'; ctx.fillRect(-4,-12,5,24); ctx.fillRect(-11,-3,22,5); }
  ctx.globalAlpha = 1;
  if (!chapter.forceOnly) {
   const swordAngle = s.swing > 0 ? -1.4 + (1 - s.swing / .22) * 2.8 : -.3;
   ctx.save(); ctx.rotate(swordAngle); ctx.shadowColor = hero.color; ctx.shadowBlur = 16; ctx.strokeStyle = hero.color; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(s.swing > 0 ? 88 : 62, 10); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#edfaff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  if (s.block) { ctx.strokeStyle = hero.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 30, -1.5, 1.5); ctx.stroke(); }
  ctx.restore();
  if (s.push > 0) { ctx.strokeStyle = hero.color + '88'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, (1 - s.push / .45) * 230, 0, Math.PI * 2); ctx.stroke(); }
  for (const bullet of s.bullets) { ctx.strokeStyle = bullet.friendly ? '#b3eaff' : '#ff9c73'; ctx.lineWidth = 3; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 9; ctx.beginPath(); ctx.moveTo(bullet.x, bullet.y); ctx.lineTo(bullet.x - bullet.vx * .04, bullet.y - bullet.vy * .04); ctx.stroke(); ctx.shadowBlur = 0; }
  for (const p of s.particles) { ctx.globalAlpha = Math.min(1, p.life * 3); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); } ctx.globalAlpha = 1;
  if (s.hit > 0) { ctx.strokeStyle = '#ef7777'; ctx.lineWidth = 10; ctx.strokeRect(0, 0, WIDTH, HEIGHT); }
  if (chapter.mode === 'duel' && s.enemies[0]) { const boss = s.enemies[0]; ctx.fillStyle = '#090f1ddd'; ctx.fillRect(230, 55, 440, 33); ctx.fillStyle = '#e28d89'; ctx.fillRect(240, 79, 420 * Math.max(0, boss.hp / boss.maxHp), 3); ctx.fillStyle = '#e3d6d4'; ctx.font = '11px monospace'; ctx.textAlign = 'center'; ctx.fillText(chapter.enemy.toUpperCase(), 450, 71); ctx.textAlign = 'left'; }
 }
}
