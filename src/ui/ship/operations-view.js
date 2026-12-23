import { node, button } from './ship-dom.js';
import { readSpaceOperations } from '../../modes/starfighter/space-records.js';
import { readFrontlines } from '../../modes/frontline/frontline-records.js';
import { spaceOperation } from '../../modes/starfighter/space-content.js';
import { frontlineById } from '../../modes/frontline/frontline-content.js';
import { getMission } from '../../story/campaign.js';

export function operationsView(parent, state, next, actions) {
  const list = node('section', null, 'service-grid');
  const add = (title, goal, label, action) => {
    const card = node('article', null, 'service-card');
    card.append(node('h3', title), node('p', goal), button(label, action));
    list.append(card);
  };
  if (state.pending) {
    const mission = getMission(state.pending.chapter, state.pending.routeId);
    add(
      mission.title,
      'Deployment in progress · ' + mission.routeName,
      'Deployment options',
      actions.briefing
    );
  } else if (next)
    add(
      'Chapter ' + (state.story.step + 1) + ' · ' + next.title,
      next.text || next.next,
      'Story briefing',
      actions.briefing
    );
  try {
    const ground = readFrontlines(localStorage).run,
      flight = readSpaceOperations(localStorage).run;
    if (ground && ground.stage < 3)
      add(
        frontlineById(ground.config.operation).name,
        'Sector ' +
          (ground.stage + 1) +
          '/3 · ' +
          ['Capture the post', 'Escort the carrier', 'Break the command position'][ground.stage],
        'Frontline checkpoint',
        actions.frontline
      );
    if (flight && flight.stage < 3) {
      const operation = spaceOperation(flight.config.operation);
      add(
        operation.name,
        'Stage ' + (flight.stage + 1) + '/3 · ' + operation.stages[flight.stage],
        'Flight checkpoint',
        actions.space
      );
    }
    const arena = JSON.parse(localStorage.getItem('outer-rim-hunger-games-save-v1'));
    if (arena?.version === 1 && !arena.finished && Array.isArray(arena.tributes))
      add(
        'Hunger Games · stage ' + arena.round,
        arena.tributes.filter((t) => t.alive).length + ' tributes remain · manual save',
        'Open arena',
        () => {
          location.href = 'hunger-games.html';
        }
      );
  } catch {
    list.append(node('p', 'Some local checkpoints could not be read.'));
  }
  if (!list.children.length) list.append(node('p', 'No pending deployments.'));
  parent.append(list);
}
