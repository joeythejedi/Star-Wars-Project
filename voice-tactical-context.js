// A tactical bark must describe the speaker's real action, not a random imagined one.
export function tacticalLineAllowed(text, enemy, player) {
  if (/reload|recharg/i.test(text) && !(enemy.reload > 0 || enemy.reloading)) return false;
  if (/rolling/i.test(text) && !enemy.rolling) return false;
  if (/deploying shield|shields up/i.test(text) && !(enemy.shield > 0 || enemy.deploying))
    return false;
  if (/flanking/i.test(text) && !['flank', 'flanking'].includes(enemy.tactic)) return false;
  if (/contact (front|left|right)/i.test(text)) {
    const p = enemy.root?.position || enemy,
      yaw = enemy.root?.rotation?.y || enemy.yaw || 0;
    const dx = player.x - p.x,
      dz = player.z - p.z;
    const front = -dx * Math.sin(yaw) - dz * Math.cos(yaw),
      right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const bearing = front > Math.abs(right) ? 'front' : right > 0 ? 'right' : 'left';
    if (!text.toLowerCase().includes('contact ' + bearing)) return false;
  }
  return true;
}
