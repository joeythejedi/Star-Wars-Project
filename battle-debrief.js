export function renderBattleDebrief(root, battle) {
  const { stats, elapsed, kills, hp, maxHp, objectives, won } = battle;
  root.replaceChildren();
  root.className = 'debrief';
  const title = document.createElement('h3');
  title.textContent = 'Field report';
  const table = document.createElement('dl');
  const accuracy = stats.shots
    ? `${Math.round(Math.min(1, (stats.blasterHits || 0) / stats.shots) * 100)}%`
    : '—';
  for (const [name, value] of [
    ['Mission time', `${Math.floor(elapsed / 60)}m ${Math.floor(elapsed % 60)}s`],
    ['Hostiles neutralised', kills],
    ['Objectives secured', objectives],
    ...(battle.support
      ? [
          [
            'Support objectives',
            `${['relay', 'rescue', 'power'].filter((k) => battle.support[k]).length} / 3`,
          ],
        ]
      : []),
    ['Blaster accuracy', accuracy],
    ['Precision hits', stats.precisionHits || 0],
    ['Perfect parries', stats.parries],
    ['Damage taken', Math.round(stats.damageTaken)],
    ['Vitality remaining', `${Math.round((Math.max(0, hp) / maxHp) * 100)}%`],
  ]) {
    const nameNode = document.createElement('dt'),
      valueNode = document.createElement('dd');
    nameNode.textContent = name;
    valueNode.textContent = value;
    table.append(nameNode, valueNode);
  }
  const commendations = [];
  if (won && stats.damageTaken === 0) commendations.push('Untouched');
  if (stats.parries >= 3) commendations.push('Parry specialist');
  if (stats.precisionHits >= 3) commendations.push('Precision shooter');
  root.append(title, table);
  if (battle.consequences?.length) {
    const consequences = document.createElement('ul');
    consequences.className = 'debrief-consequences';
    for (const text of battle.consequences) {
      const item = document.createElement('li');
      item.textContent = text;
      consequences.append(item);
    }
    root.append(consequences);
  }
  if (commendations.length) {
    const badges = document.createElement('p');
    badges.className = 'commendations';
    badges.textContent = commendations.join(' · ');
    root.append(badges);
  }
}
