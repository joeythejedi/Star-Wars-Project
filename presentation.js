const TAU = Math.PI * 2;
function ellipse(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}
export function drawLighting(c, s, hero, low = false) {
  c.save();
  const shade = c.createRadialGradient(450, 265, 170, 450, 265, 570);
  shade.addColorStop(0, '#02061000');
  shade.addColorStop(1, '#020610aa');
  c.fillStyle = shade;
  c.fillRect(0, 0, 900, 560);
  c.globalCompositeOperation = 'screen';
  const glow = (x, y, r, color) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, '#00000000');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  glow(s.x, s.y, 120, hero.color + '18');
  if (!low) {
    for (const r of s.relays || []) glow(r.x, r.y, 85, r.progress >= 1 ? '#72ddad18' : '#ffbc6b20');
    for (const f of s.fires || []) glow(f.x, f.y, 120, '#ff953b35');
    if (s.lightning > 0) glow(s.x, s.y, 190, '#a98aff33');
  }
  c.restore();
}
export function drawMaterials(c, w, palette, time) {
  const metal = w.door || !['desert', 'canyon', 'jungle', 'village', 'witch'].includes(palette);
  c.save();
  c.fillStyle = '#00000035';
  c.fillRect(w.x + 9, w.y + 12, w.w, w.h);
  const face = c.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
  face.addColorStop(0, metal ? '#566d7f' : '#8d7962');
  face.addColorStop(0.18, metal ? '#293e50' : '#685946');
  face.addColorStop(1, metal ? '#172939' : '#3d3b37');
  c.fillStyle = face;
  c.fillRect(w.x, w.y, w.w, w.h);
  c.strokeStyle = metal ? '#9db5c04a' : '#c4ac7b55';
  c.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
  c.fillStyle = '#d9edee33';
  c.fillRect(w.x + 2, w.y + 2, w.w - 4, 3);
  c.fillStyle = '#0007';
  c.fillRect(w.x + 2, w.y + w.h - 7, w.w - 4, 6);
  for (let x = w.x + 12; x < w.x + w.w - 8; x += 28) {
    c.fillStyle = '#070f183f';
    c.fillRect(x, w.y + 11, 13, Math.max(2, w.h - 24));
    c.fillStyle = '#9cb5bf22';
    c.fillRect(x, w.y + 11, 1, Math.max(2, w.h - 24));
  }
  if (metal && w.w > 45) {
    c.fillStyle = '#9ed3d8';
    c.fillRect(w.x + w.w - 18, w.y + 7, 8, 2);
    c.fillStyle = '#4b8a94';
    c.fillRect(w.x + 7, w.y + w.h - 12, 12, 3);
  }
  if (w.door) {
    c.strokeStyle = '#cad5ca44';
    for (let y = w.y + 12; y < w.y + w.h - 8; y += 18) {
      c.beginPath();
      c.moveTo(w.x + 4, y);
      c.lineTo(w.x + w.w - 4, y);
      c.stroke();
    }
    c.fillStyle = '#e8c184';
    c.fillRect(w.x + w.w / 2 - 2, w.y + w.h / 2 - 5, 4, 10);
  }
  if (w.hp < w.maxHp) {
    const ratio = w.hp / w.maxHp;
    c.strokeStyle = '#070b14';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(w.x + w.w * 0.35, w.y + 4);
    c.lineTo(w.x + w.w * 0.5, w.y + w.h * 0.4);
    c.lineTo(w.x + w.w * 0.4, w.y + w.h * 0.7);
    c.stroke();
    c.fillStyle = '#ffd2a9';
    c.fillRect(w.x, w.y - 4, w.w * ratio, 2);
  }
  c.restore();
}
export function drawGroundDepth(c, s, m, t, low = false) {
  c.save();
  const outdoor = ['desert', 'canyon', 'jungle', 'village', 'witch', 'crystal'].includes(
    m.backdrop
  );
  if (outdoor) {
    for (let i = 0; i < 9; i++) {
      const x = (i * 277 + 70) % 900,
        y = (i * 131 + 40) % 560;
      ellipse(c, x + 15, y + 20, 45 + (i % 3) * 13, 14, '#020a1319');
      if (['jungle', 'village', 'witch'].includes(m.backdrop)) {
        c.strokeStyle = '#172a2c60';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x - 20, y);
        c.quadraticCurveTo(x + 30, y - 10, x + 55, y + 25);
        c.stroke();
      } else if (m.backdrop === 'crystal') {
        c.fillStyle = '#a6e0ec0c';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 16, y - 38);
        c.lineTo(x + 38, y);
        c.fill();
      }
    }
  } else {
    for (let x = 85; x < 900; x += 180) {
      c.fillStyle = '#7fa7bf0c';
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 85, 0);
      c.lineTo(x + 230, 560);
      c.lineTo(x + 190, 560);
      c.fill();
      c.fillStyle = '#b6d9dd55';
      c.fillRect(x, 9, 65, 2);
    }
  }
  if (!low && ['village', 'jungle', 'witch'].includes(m.backdrop)) {
    c.strokeStyle = '#96cbd012';
    for (let i = 0; i < 4; i++) {
      const x = 165 + i * 190,
        y = 510 + (i % 2) * 15;
      c.beginPath();
      c.ellipse(x, y, 30 + ((t * 12 + i * 9) % 45), 5 + ((t * 3 + i * 2) % 10), 0, 0, TAU);
      c.stroke();
    }
  }
  c.restore();
}
export function drawAnimatedLimbs(c, s, hero) {
  const pace = Math.min(1, (s.motionSpeed || 0) / 160),
    phase = s.walkPhase || 0;
  for (const side of [-1, 1]) {
    const stride = Math.sin(phase + side) * 7 * pace;
    c.fillStyle = '#111c29';
    c.beginPath();
    c.ellipse(-18 + stride, side * 11, 12, 6, -side * 0.15, 0, TAU);
    c.fill();
    c.fillStyle = ['rex', 'padme'].includes(hero.id) ? '#a1b5c3' : '#72685e';
    c.beginPath();
    c.ellipse(6 - stride * 0.3, side * 17, 13, 6, side * 0.28, 0, TAU);
    c.fill();
    c.strokeStyle = '#d4dfd122';
    c.beginPath();
    c.moveTo(1, side * 17);
    c.lineTo(11, side * 17);
    c.stroke();
  }
}
export class CombatPresentation {
  constructor() {
    this.trails = [];
    this.rings = [];
    this.ghosts = [];
    this.sparks = [];
    this.clock = 0;
  }
  update(s, events, dt, effects) {
    this.clock += dt;
    for (const a of [this.trails, this.rings, this.ghosts, this.sparks])
      for (const p of a) p.life -= dt;
    this.trails = this.trails.filter((p) => p.life > 0);
    this.rings = this.rings.filter((p) => p.life > 0);
    this.ghosts = this.ghosts.filter((p) => p.life > 0);
    this.sparks = this.sparks.filter((p) => p.life > 0);
    if (!effects || s.kind) {
      this.trails = [];
      this.rings = [];
      this.ghosts = [];
      this.sparks = [];
      return;
    }
    if (events.includes('perfect-parry') || events.includes('enemy-down')) {
      const origin = events.includes('perfect-parry') ? s : s.lastDefeat;
      if (origin)
        for (let i = 0; i < 10; i++) {
          const angle = (i * TAU) / 10 + this.clock;
          this.sparks.push({
            x: origin.x,
            y: origin.y,
            vx: Math.cos(angle) * (45 + i * 8),
            vy: Math.sin(angle) * (45 + i * 8),
            life: 0.32,
            age: 0,
          });
        }
    }
    for (const p of this.sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 55 * dt;
      p.age += dt;
    }
    this.sparks = this.sparks.slice(-60);
    if (s.swing > 0) {
      const angle = s.angle - 1.4 + (1 - s.swing / 0.22) * 2.8;
      this.trails.push({
        x: s.x,
        y: s.y,
        angle,
        life: 0.15,
        double: s.heroId === 'maul',
        color:
          s.heroId === 'maul'
            ? '#ff786e'
            : ['ahsoka', 'anakin', 'obiwan'].includes(s.heroId)
              ? '#91dbff'
              : '#dba9f7',
      });
    }
    if (events.includes('dash')) this.ghosts.push({ x: s.x, y: s.y, angle: s.angle, life: 0.22 });
    if (events.includes('perfect-parry') || events.includes('guard-broken'))
      this.rings.push({
        x: s.x,
        y: s.y,
        life: 0.35,
        color: events.includes('perfect-parry') ? '#d4f2ff' : '#ffcb8b',
      });
    if (events.includes('enemy-down')) {
      const e = s.lastDefeat || s.enemies.filter((e) => e.dead).at(-1);
      if (e) this.rings.push({ x: e.x, y: e.y, life: 0.3, color: '#ffc692' });
    }
    this.trails = this.trails.slice(-18);
    this.rings = this.rings.slice(-10);
    this.ghosts = this.ghosts.slice(-6);
  }
  draw(c) {
    c.save();
    c.globalCompositeOperation = 'screen';
    for (const p of this.sparks) {
      c.globalAlpha = p.life / 0.32;
      c.strokeStyle = '#ffe2b1';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
      c.stroke();
    }
    for (const p of this.trails) {
      c.globalAlpha = (p.life / 0.15) * 0.3;
      c.strokeStyle = p.color;
      c.lineWidth = 7;
      c.beginPath();
      c.arc(p.x, p.y, 76, p.angle - 0.2, p.angle + 0.2);
      c.stroke();
      if (p.double) {
        c.beginPath();
        c.arc(p.x, p.y, 65, p.angle + Math.PI - 0.2, p.angle + Math.PI + 0.2);
        c.stroke();
      }
    }
    for (const p of this.rings) {
      c.globalAlpha = p.life / 0.35;
      c.strokeStyle = p.color;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(p.x, p.y, (1 - p.life / 0.35) * 52 + 12, 0, TAU);
      c.stroke();
    }
    for (const p of this.ghosts) {
      c.globalAlpha = (p.life / 0.22) * 0.2;
      ellipse(c, p.x, p.y, 20, 13, '#9cddff');
    }
    c.restore();
  }
}
