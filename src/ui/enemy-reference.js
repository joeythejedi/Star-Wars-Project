import { drawEnemyTorso } from '../legacy/characters/character-art.js';

export function renderEnemyReferences(root, discovered) {
  for (const entry of root.querySelectorAll('[data-enemy-reference]')) {
    const kind = entry.dataset.enemyReference;
    if (!discovered.includes(kind)) continue;
    const canvas = document.createElement('canvas');
    canvas.width = 112;
    canvas.height = 88;
    canvas.className = 'enemy-reference';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${kind} silhouette`);
    const c = canvas.getContext('2d');
    c.fillStyle = '#0b1b29';
    c.fillRect(0, 0, 112, 88);
    c.translate(56, 44);
    c.scale(1.25, 1.25);
    drawEnemyTorso(
      c,
      { kind, id: 1, angle: 0, windup: 0, flash: 0, stun: 0 },
      { id: 'reference' },
      0
    );
    entry.prepend(canvas);
  }
}
