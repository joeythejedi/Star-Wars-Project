import { missionAdviserText } from './mission-advisers.js';
export const crewTopics = [
  { id: 'assignment', label: 'Current assignment' },
  { id: 'deck', label: 'Life aboard' },
];

const crewLines = {
  yularen: {
    light: {
      assignment:
        'A fleet wins by bringing its crews home. Read the extraction plan before the first shot. I can bring up your current fleet orders.',
      deck: 'Recorded command archive: reconnaissance, logistics and a clear retreat route matter as much as the strength of a strike force.',
    },
  },
  satine: {
    light: {
      assignment:
        'A supply route is a lifeline. Keep the approaches open and bring the people through. My diplomatic archive offers optional relief simulations.',
      deck: 'Recorded diplomatic archive: peace requires hospitals, clean water and safe passage. A city is more than the ground on which armies fight.',
    },
  },
  rook: {
    light: {
      assignment:
        'I keep a reserve fireteam ready. Rally your people before crossing open ground; a rescue under fire is harder than a clean retreat.',
      deck: 'The clones have a quiet rule: nobody eats alone after a difficult sortie. Even the newest trooper gets a place at the table.',
    },
    dark: {
      assignment:
        'The simulator has live squad-loss drills. Watch the casualty clock and make the call before a rescue window closes.',
      deck: 'I train the opposing-force squads here. We keep the exercises honest, and nobody confuses a simulated defeat with a real casualty.',
    },
  },
  tala: {
    light: {
      assignment:
        'I have the approach vectors marked. Secure the landing zone and keep the extraction lane clear; I cannot set down through a firefight.',
      deck: 'Every pilot knows the sound of this ship’s engines. The deck plates tell me when the hyperdrive is running smoothly.',
    },
    dark: {
      assignment:
        'The exercise transports follow the same approach rules as a real gunship. Clear the marked landing area before calling extraction.',
      deck: 'The opposing-force deck is a flight simulator, but I still check every control before takeoff. Good habits survive a change of uniform.',
    },
  },
  officer: {
    light: {
      assignment:
        'Read the objective before deploying. A secured relay or defended uplink matters more than the number of droids left standing.',
      deck: 'The holotable tracks supplies, injuries and returning crews. The armoury can help, but no upgrade replaces a sound plan.',
    },
    dark: {
      assignment:
        'Our war-game objectives are deliberately strict. Protect the uplink, breach the route and finish the extraction; eliminating every guard is not always the task.',
      deck: 'I maintain the simulated command chain. Results stay separate from the Republic fleet’s actual campaign record.',
    },
  },
  nima: {
    light: {
      assignment:
        'I can keep a channel open to your team. Listen for a warning before the next reinforcement wave, and use cover when a sniper marks you.',
      deck: 'Messages arrive from a dozen systems at once. I archive the voices that made it home, not just the coordinates of their missions.',
    },
    dark: {
      assignment:
        'The training net deliberately injects false signals. Check the map and the objective marker before following a tempting diversion.',
      deck: 'The exercise comms are isolated from the fleet. A simulated alarm never changes the real story or its saved outcomes.',
    },
  },
};

function missionSituation(fleet) {
  const mission =
    typeof fleet?.missionTitle === 'string' && fleet.missionTitle.trim()
      ? fleet.missionTitle.trim()
      : 'the next deployment';
  if (fleet?.complete)
    return 'The fleet story is complete. Freeplay missions remain available without rewriting its outcome.';
  if (fleet?.pending)
    return `The deployment for ${mission} is still in progress; resume it or record a withdrawal before starting another.`;
  if (fleet?.lastWon === false)
    return `After the last setback, the next briefing is ${mission}. There is time to regroup.`;
  if (fleet?.lastWon === true) return `With the last crew home, the next briefing is ${mission}.`;
  return `The next briefing is ${mission}.`;
}

export function crewBriefing(person, fleet, topic = 'assignment') {
  const side = fleet?.side === 'dark' ? 'dark' : 'light';
  const lines = crewLines[person?.id]?.[side];
  if (!lines && !person?.missionLead) return null;
  const selected = crewTopics.some((entry) => entry.id === topic) ? topic : 'assignment';
  const mission = !fleet?.complete && missionAdviserText(person, fleet?.chapter);
  const update = fleet?.pending
    ? 'Deployment in progress. Resume it or record a withdrawal before starting another. '
    : fleet?.lastWon === false
      ? 'Regroup after the last setback. '
      : fleet?.lastWon === true
        ? 'The last crew is home. '
        : '';
  const text =
    selected === 'deck'
      ? person.missionLead
        ? `Recorded mission-lead projection: ${person.name}. Review the current assignment before deploying.`
        : lines.deck
      : mission
        ? update + mission
        : `${missionSituation(fleet)} ${lines?.assignment || 'Review the mission briefing before deploying.'}`;
  return { name: person.name, role: person.role, topic: selected, text };
}
