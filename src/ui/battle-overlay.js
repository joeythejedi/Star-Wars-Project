import { signatureFor } from '../legacy/characters/hero-abilities.js';
export function drawBattleOverlay(c, s, m, hero, clock, effects) {
  if (s.kind === 'minigame' || s.kind === 'special') return;
  c.save();
  if (!s.kind) {
    const cooldown = s.dashCooldown || 0;
    if (cooldown > 0) {
      c.strokeStyle = '#8bc2db77';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(
        s.x,
        s.y,
        25,
        -Math.PI / 2,
        -Math.PI / 2 +
          Math.PI *
            2 *
            Math.min(1, cooldown / (signatureFor(s.heroId, m, s.disciplineId)?.cooldown || 1.2))
      );
      c.stroke();
    }
    const enemy = s.enemies.find((e) => e.boss && !e.dead);
    if (enemy) {
      c.fillStyle = '#070f1deb';
      c.fillRect(230, 52, 440, 45);
      c.fillStyle = '#33414f';
      c.fillRect(242, 83, 416, 3);
      c.fillStyle = '#e99b87';
      c.fillRect(242, 83, 416 * Math.max(0, enemy.hp / enemy.maxHp), 3);
      c.fillStyle = '#d8c19a';
      c.fillRect(242, 90, (416 * (enemy.posture || 0)) / 100, 2);
      c.font = '10px monospace';
      c.fillStyle = '#e7d9c8';
      c.textAlign = 'center';
      c.fillText(enemy.bossAction?.label || m.enemy.toUpperCase(), 450, 70);
      c.textAlign = 'left';
    }
  }
  if (s.hp < s.maxHp * 0.3) {
    const vignette = c.createRadialGradient(450, 280, 180, 450, 280, 570);
    vignette.addColorStop(0, '#772c2900');
    vignette.addColorStop(1, '#a14f3a32');
    c.fillStyle = vignette;
    c.fillRect(0, 0, 900, 560);
    c.fillStyle = '#f0b4a4';
    c.font = '9px monospace';
    c.fillText('CRITICAL VITALITY / FIND COVER', 25, 490);
  }
  c.restore();
}
