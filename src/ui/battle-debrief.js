import { arenaReportRows } from '../modes/arena/arena-report.js';
import { summarizeSquad } from './battle-debrief-summary.js';

export function renderBattleDebrief(root, battle) {
  const { stats, elapsed, kills, hp, maxHp, objectives, won } = battle;
  root.replaceChildren();
  root.className = 'debrief';
  const title = document.createElement('h3');
  title.textContent = battle.practice
    ? 'Practice report'
    : battle.arena
      ? 'Arena run report'
      : 'Battle report';
  const table = document.createElement('dl');
  const accuracy = stats.shots
    ? `${Math.round(Math.min(1, (stats.blasterHits || 0) / stats.shots) * 100)}%`
    : '—';
  for (const [name, value] of [
    ['Mission time', `${Math.floor(elapsed / 60)}m ${Math.floor(elapsed % 60)}s`],
    ['Hostiles neutralised', kills],
    ...(battle.practice
      ? [['Health damage', battle.arena.damage]]
      : battle.arena
        ? arenaReportRows(battle.arena)
        : [['Objectives secured', objectives]]),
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
  if (battle.arena && !battle.practice) {
    const build = document.createElement('p');
    build.className = 'arena-build-report';
    build.textContent = `Final build: ${battle.arena.build.join(' · ') || 'No upgrades collected'}`;
    root.append(build);
  }
  if (!battle.arena && battle.consequences?.length) {
    const consequences = document.createElement('ul');
    consequences.className = 'debrief-consequences';
    for (const text of battle.consequences) {
      const item = document.createElement('li');
      item.textContent = text;
      consequences.append(item);
    }
    root.append(consequences);
  }
  const squad = summarizeSquad(battle.squad);
  if (squad.members.length) {
    const heading = document.createElement('h4');
    heading.textContent = `Squad condition · ${squad.ready} ready, ${squad.down} down, ${squad.lost} lost`;
    const roster = document.createElement('ul');
    roster.className = 'debrief-squad';
    for (const member of squad.members) {
      const item = document.createElement('li');
      item.dataset.status = member.status;
      item.textContent = `${member.name} · ${
        {
          ready: 'On their feet',
          down: 'Down at mission end',
          lost: 'Lost in action',
        }[member.status]
      }`;
      roster.append(item);
    }
    root.append(heading, roster);
  }
  if (commendations.length) {
    const badges = document.createElement('p');
    badges.className = 'commendations';
    badges.textContent = commendations.join(' · ');
    root.append(badges);
  }
}
