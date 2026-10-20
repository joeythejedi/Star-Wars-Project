import { drawHeroDetails } from './character-art.js';

const TAU = Math.PI * 2;
const outfits = {
  plo: '#88745b',
  anakin: '#66554a',
  obiwan: '#c7b797',
  maul: '#38323e',
  ahsoka: '#905d4b',
  rex: '#c9dce5',
  padme: '#dfdfd5',
  ventress: '#534052',
  dooku: '#594a3e',
  plagueis: '#343a46',
};
const skins = {
  plo: '#bd8249',
  maul: '#c95b4e',
  ahsoka: '#eaa06c',
  ventress: '#d4d5d0',
  plagueis: '#aeb6a9',
};
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function ellipse(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}
function blade(c, from, to, color, effects) {
  c.lineCap = 'round';
  c.strokeStyle = color;
  c.lineWidth = 6;
  c.shadowColor = color;
  c.shadowBlur = effects ? 13 : 0;
  c.beginPath();
  c.moveTo(...from);
  c.lineTo(...to);
  c.stroke();
  c.shadowBlur = 0;
  c.strokeStyle = '#efffff';
  c.lineWidth = 2;
  c.stroke();
}
function arm(c, from, elbow, hand, color) {
  c.strokeStyle = '#101b27';
  c.lineWidth = 10;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(...from);
  c.lineTo(...elbow);
  c.lineTo(...hand);
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = 7;
  c.stroke();
  ellipse(c, ...hand, 4, 4, '#bfa58b');
}

export function drawHero(c, s, hero, m, { effects = true } = {}) {
  const swinging = s.swing > 0,
    progress = swinging ? Math.max(0, Math.min(1, 1 - s.swing / 0.22)) : 0;
  const direction = s.combo % 2 ? 1 : -1,
    arc = hero.id === 'dooku' ? 0.65 : hero.id === 'maul' && s.stance === 'precision' ? 0.9 : 2.7;
  const attack = swinging ? direction * (-arc / 2 + ease(progress) * arc) : -0.25;
  const windup = s.heavy > 0 ? Math.min(1, s.heavy / 0.45) : 0;
  const gait = Math.sin(s.walkPhase || 0) * Math.min(1, (s.motionSpeed || 0) / 180);
  const jump = s.dash > 0 ? Math.sin(Math.min(1, s.dash / 0.32) * Math.PI) * 12 : 0;
  c.save();
  ellipse(c, s.x + 4, s.y + 10, 24 - jump * 0.3, 13 - jump * 0.15, '#0008');
  c.translate(s.x, s.y - jump);
  c.rotate(s.angle);
  if (s.invulnerable > 0) {
    c.strokeStyle = hero.color + '55';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(0, 0, 24, 19, 0, 0, TAU);
    c.stroke();
  }
  const twist = swinging ? Math.sin(progress * Math.PI) * direction * 0.2 : -windup * 0.16;
  c.rotate(twist);
  for (const side of [-1, 1]) {
    const stride = gait * side * 7;
    ellipse(c, -17 + stride, side * 10, 12, 6, '#101825');
    c.strokeStyle = '#87939855';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-23 + stride, side * 10);
    c.lineTo(-14 + stride, side * 10);
    c.stroke();
  }
  const cloth = c.createLinearGradient(-24, -20, 15, 18);
  cloth.addColorStop(0, outfits[hero.id]);
  cloth.addColorStop(1, '#18202b');
  c.fillStyle = cloth;
  c.beginPath();
  c.moveTo(10, -15);
  c.lineTo(-19, -20);
  c.quadraticCurveTo(-31 - gait * 3, 0, -19, 20);
  c.lineTo(10, 15);
  c.closePath();
  c.fill();
  c.strokeStyle = '#dce5dd40';
  c.lineWidth = 1;
  c.stroke();
  c.strokeStyle = '#111b28';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-10, -17);
  c.lineTo(-10, 17);
  c.stroke();
  c.strokeStyle = '#c0b49355';
  c.lineWidth = 1;
  c.stroke();
  const grip = s.block ? 20 : 22 + Math.sin(attack) * 4;
  arm(c, [1, -14], [10, -19], [grip, -9], outfits[hero.id]);
  arm(c, [1, 14], [8, 22], [grip, 10], outfits[hero.id]);
  if (hero.id === 'rex') {
    c.fillStyle = '#487fa6';
    c.fillRect(-16, -17, 6, 34);
    c.fillStyle = '#b6cbd4';
    c.fillRect(-13, -8, 11, 16);
  }
  const face = c.createRadialGradient(-3, -4, 1, 1, 1, 13);
  face.addColorStop(0, s.hit > 0 ? '#fff2d4' : skins[hero.id] || '#d8b69a');
  face.addColorStop(1, hero.id === 'maul' ? '#67323c' : '#68574e');
  ellipse(c, 1, 0, 12, 11, face);
  if (hero.id === 'rex') {
    ellipse(c, 1, 0, 12, 12, '#c9d9df');
    c.fillStyle = '#4b83b0';
    c.fillRect(-9, -3, 21, 6);
    c.fillStyle = '#102333';
    c.fillRect(7, -8, 4, 16);
  }
  drawHeroDetails(c, s);
  c.rotate(-twist);
  if (
    s.mountedTurret === null &&
    !m.forceOnly &&
    !s.saber &&
    !['blaster', 'siphon'].includes(hero.combatStyle)
  ) {
    const angle = s.block ? 1.1 : windup ? -1.5 - windup * 0.6 : attack;
    c.save();
    c.rotate(angle);
    const reach = hero.id === 'dooku' ? (swinging ? 110 : 82) : swinging ? 85 : 66;
    blade(c, [23, 9], [reach, 9], hero.color, effects);
    if (m.doubleBlade) blade(c, [3, 9], [swinging ? -76 : -57, 9], hero.color, effects);
    if (['ahsoka', 'ventress'].includes(hero.id))
      blade(
        c,
        [20, -13],
        [swinging ? 70 : 49, -13],
        hero.id === 'ahsoka' ? '#a5edb6' : hero.color,
        effects
      );
    c.strokeStyle = '#a8b7be';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(m.doubleBlade ? 2 : 16, 9);
    c.lineTo(24, 9);
    c.stroke();
    c.strokeStyle = '#263743';
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }
  if (s.mountedTurret === null && hero.combatStyle === 'blaster') {
    for (const y of hero.id === 'rex' ? [-11, 11] : [-2]) {
      const recoil = s.muzzle > 0 ? -4 : 0;
      c.fillStyle = '#172a38';
      c.fillRect(16 + recoil, y - 4, 23, 8);
      c.fillStyle = '#9fb5c1';
      c.fillRect(31 + recoil, y - 2, 9, 4);
    }
  }
  if (hero.combatStyle === 'siphon' && s.lightning > 0) {
    ellipse(c, 22, -8, 5, 4, '#d2bdff');
    ellipse(c, 22, 8, 5, 4, '#d2bdff');
  }
  if (s.riposte > 0) {
    c.strokeStyle = '#c2edff';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, 24, -1.5, 1.5);
    c.stroke();
  }
  c.restore();
}
