// Compatibility for old imported links; no standalone Hunt can be configured or resumed.
import { storyTrails } from '../../story/story-trails.js';
import { freeplayURL } from '../../story/frontlines-campaign.js';
import { getMission } from '../../story/campaign.js';
export function renderHuntMenu(parent) {
  const message = document.createElement('p');
  message.textContent =
    'Standalone Hunt has been retired. Play the character field assignments in Story or Freeplay instead. Your old survey records have been retained.';
  parent.append(message);
  for (const t of storyTrails) {
    const link = document.createElement('a');
    link.textContent = t.title;
    link.href = freeplayURL(getMission(t.id));
    parent.append(link);
  }
}
