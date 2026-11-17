import { smallFieldNotes } from './small-batch-field-notes.js';
import { secondDiscoveries } from './second-expansion-discoveries.js';
export const discoveryKey = 'outer-rim-field-discoveries-v1';
export const discoveries = [
  {
    id: 'kamino-night-shift',
    planet: 'kamino',
    title: 'The night shift',
    prop: 'helmet',
    color: '#8acbdf',
    text: 'A maintenance log lists three repairs to the same nursery window. The last entry reads: “Storm shutters first. The cadets should be able to sleep.” Someone has left a dry clone helmet beside the repair kit.',
  },
  {
    id: 'ryloth-water-route',
    planet: 'ryloth',
    title: 'A route for water',
    prop: 'canisters',
    color: '#daaa6e',
    text: 'A Twi’lek supply tag marks a shaded route between cisterns. The heavy canisters are reserved for families who cannot make the climb. The route is drawn around the checkpoints, not through them.',
  },
  {
    id: 'felucia-growers-lamp',
    planet: 'felucia',
    title: 'The grower’s lamp',
    prop: 'garden',
    color: '#c0a5eb',
    text: 'Tiny seedlings grow beneath a patched lamp. A hand-drawn chart pairs each plant with a different fungal glow. The grower has crossed out the harvest date and written: “Leave these for next season.”',
  },
  {
    id: 'kashyyyk-returning-path',
    planet: 'kashyyyk',
    title: 'The returning path',
    prop: 'ribbons',
    color: '#b2d893',
    text: 'Woven strips mark the way back to the village. One strip is newer than the rest, tied low enough for a child to reach. A small carving shows a transport beside a tree: a promise to return, rather than a tally of victories.',
  },
  {
    id: 'naboo-ferry-tools',
    planet: 'naboo',
    title: 'The last ferry',
    prop: 'tools',
    color: '#d6c79b',
    text: 'A ferry mechanic’s case contains a repaired impeller and an unfinished passenger list. Every name has a seat beside it. A note on the lid says: “Keep the launch ready. There may still be someone on the far bank.”',
  },
  {
    id: 'geonosis-workers-mark',
    planet: 'geonosis',
    title: 'A worker’s mark',
    prop: 'tablet',
    color: '#d6a078',
    text: 'A worn clay tally sits beside a factory tool. Its marks record rest intervals and water deliveries, not production totals. Beneath the official stamp, a worker has scratched a second route out of the foundry.',
  },
];
discoveries.push(
  ...[
    {
      id: 'exp-discovery-1',
      planet: 'exp-dagobah-bog',
      title: 'Dagobah survey beacon',
      prop: 'beacon',
      color: '#b7cc82',
      text: 'A battered beacon records the depth of the bog after each storm. Its last operator marked a strip of solid ground with a single instruction: leave a safe path for whoever comes next.',
    },
    {
      id: 'exp-discovery-2',
      planet: 'exp-scarif-causeway',
      title: 'Dockworker manifest',
      prop: 'manifest',
      color: '#8dcfd7',
      text: 'A cargo manifest lists medicine between crates of spare couplings. Someone has moved the medicine to the first shuttle, despite a supervisor’s demand that freight leave in numerical order.',
    },
    {
      id: 'exp-discovery-3',
      planet: 'exp-sullust-refinery',
      title: 'Refinery safety ledger',
      prop: 'tablet',
      color: '#dcaa77',
      text: 'The ledger counts safe shifts rather than output. A foreman has circled a failing coolant valve and stopped the line. A second hand has written: the lost hour was worth it.',
    },
    {
      id: 'exp-discovery-4',
      planet: 'exp-corellia-tram',
      title: 'Corellian tram token',
      prop: 'token',
      color: '#c2ba8b',
      text: 'A worn transit token has been drilled for a cord. On its reverse a mechanic has scratched a home platform number. Even in a yard of starships, someone is saving the fare for a short ride home.',
    },
    {
      id: 'exp-discovery-5',
      planet: 'exp-jedha-court',
      title: 'Pilgrim lamp',
      prop: 'lamp',
      color: '#dfc58a',
      text: 'The lamp’s shade is patched with wire from several worlds. Its keeper has left oil for the next traveller. A small inscription asks only that the flame be passed on.',
    },
    {
      id: 'exp-discovery-6',
      planet: 'exp-mon-cala-coral',
      title: 'Mon Cala tide chart',
      prop: 'chart',
      color: '#85d4cc',
      text: 'A tide chart maps the quiet water around a young coral nursery. The marked route takes longer, but keeps transport wakes away from the fragile growth.',
    },
    {
      id: 'exp-discovery-7',
      planet: 'exp-temple-cloister',
      title: 'Cloister medic ledger',
      prop: 'manifest',
      color: '#a4dbc1',
      text: 'The medic records a patient’s favourite song beside each treatment. The final page has no names at all, only a request for more blankets and a reminder to let the ward sleep.',
    },
    {
      id: 'exp-discovery-8',
      planet: 'exp-council-arboretum',
      title: 'Arboretum seed archive',
      prop: 'seeds',
      color: '#bdd89c',
      text: 'Each seed capsule carries the name of the gardener who donated it. One empty compartment is labelled for a world whose growing season has not yet returned.',
    },
    {
      id: 'exp-discovery-9',
      planet: 'exp-ruusan-camp',
      title: 'Ruusan courier satchel',
      prop: 'satchel',
      color: '#d0ac83',
      text: 'The dispatch inside this satchel never reached its commander. Beneath the military seal is a letter to a sibling, asking whether the orchard survived the winter.',
    },
    {
      id: 'exp-discovery-10',
      planet: 'exp-malachor-academy',
      title: 'Malachor lesson fragment',
      prop: 'fragment',
      color: '#b7a2d1',
      text: 'A student has copied the same lesson three times. Each copy has more questions in the margin. The last line asks whether obedience without understanding can ever be called learning.',
    },
    {
      id: 'exp-discovery-11',
      planet: 'dathomir',
      title: 'Hunter charm',
      prop: 'charm',
      color: '#a5bc91',
      text: 'A knotted charm holds a smooth river stone. A hunter’s marks count safe returns, not kills. The newest knot has been tied with a different thread.',
    },
    {
      id: 'exp-discovery-12',
      planet: 'mandalore',
      title: 'Foundling keepsake',
      prop: 'token',
      color: '#9fc6d2',
      text: 'A small engraved plate bears the outline of a home that no longer stands. Its owner has added a second mark beside it: a door opening into a new place.',
    },
    {
      id: 'exp-discovery-13',
      planet: 'utapau',
      title: 'Lift inspector log',
      prop: 'tools',
      color: '#c5b19c',
      text: 'An inspector has replaced a fraying lift cable before the next passenger shift. A note records a child’s thank-you drawing as the only payment worth keeping.',
    },
    {
      id: 'exp-discovery-14',
      planet: 'ilum',
      title: 'Sanctuary compass',
      prop: 'compass',
      color: '#b8d9ed',
      text: 'The compass needle turns toward the crystal caverns, but its case contains a simpler guide: remember the way back. A faded cord suggests many journeys through the snow.',
    },
    {
      id: 'exp-discovery-15',
      planet: 'rodia',
      title: 'Wetland field kit',
      prop: 'canisters',
      color: '#a6cc8b',
      text: 'A field kit holds water samples from three recovering pools. The keeper has left the fourth bottle empty, waiting for the first returning insects of the next season.',
    },
    {
      id: 'exp-discovery-16',
      planet: 'tatooine-lars-homestead',
      title: 'Farm apprentice warning',
      prop: 'tablet',
      color: '#dab88f',
      text: 'An apprentice’s tablet lists shade stops between distant moisture towers. The final warning is underlined twice: leave water at the shelter, even when you think nobody will follow.',
    },
  ]
);
discoveries.push(
  ...secondDiscoveries,
  {
    id: 'chronicle-discovery-1',
    planet: 'chronicle-lothal-court',
    title: 'Paint under the panel',
    prop: 'token',
    color: '#b0c2bf',
    text: 'Layers of bright paint hide a small Rebel route mark. Someone has carefully left the local delivery lane out of the patrol map. A tiny arrow points towards the kitchens, where the runners still bring supper.',
  },
  {
    id: 'chronicle-discovery-2',
    planet: 'chronicle-atollon-camp',
    title: 'Canyon listening post',
    prop: 'chart',
    color: '#b0c2bf',
    text: 'The chart marks wind shadows where an engine can idle unheard. The camp has survived by listening before it moves. The watch officer has pencilled in a quiet departure route for the next supply run.',
  },
  {
    id: 'chronicle-discovery-3',
    planet: 'chronicle-mandalore-forge',
    title: 'A keeper\u2019s pattern',
    prop: 'tablet',
    color: '#b0c2bf',
    text: 'An armour pattern lists repairs beside each owner\u2019s name. The newest plate is unpainted, waiting for its wearer to choose a story.',
  },
  {
    id: 'chronicle-discovery-4',
    planet: 'chronicle-trayus-court',
    title: 'An unfinished warning',
    prop: 'fragment',
    color: '#b0c2bf',
    text: 'The final line of a warning has been scraped away. The remaining words describe a hunger that mistakes silence for obedience. A second hand has added a mark for the path back to the landing court.',
  },
  {
    id: 'chronicle-discovery-5',
    planet: 'chronicle-dantooine-waterworks',
    title: 'Aqueduct ledger',
    prop: 'manifest',
    color: '#b0c2bf',
    text: 'Even after the enclave\u2019s abandonment, someone returned to clear the water channels. Their last note asks the next visitor to leave the gate open.',
  },
  {
    id: 'chronicle-discovery-6',
    planet: 'chronicle-dxun-ruins',
    title: 'Rain-sealed survey notes',
    prop: 'compass',
    color: '#b0c2bf',
    text: 'The survey team recorded shelter, drinking water and a route around the dens. The ruin\u2019s grand inscriptions occupy only the last page.',
  }
);
discoveries.push({
  id: 'ordered-assembly-work-order',
  planet: 'ordered-geonosis-assembly',
  title: 'The postponed inspection',
  prop: 'manifest',
  color: '#cfad78',
  text: 'A foreman has crossed out the scheduled inspection three times. Each replacement order asks for a higher output from the same worn assemblies. Echo marks the dispatch codes for the fleet: stopping these lines will spare another settlement their next shipment.',
});
discoveries.push(...smallFieldNotes);
export function nextDiscovery(planet, known) {
  return (
    discoveries.find((d) => d.planet === planet && !known.includes(d.id)) ||
    discoveries.find((d) => d.planet === planet) ||
    null
  );
}
export function readDiscoveries(storage) {
  try {
    const data = JSON.parse(storage.getItem(discoveryKey) || '[]');
    return Array.isArray(data)
      ? data.filter((id, i) => discoveries.some((d) => d.id === id) && data.indexOf(id) === i)
      : [];
  } catch {
    return [];
  }
}
export function recordDiscovery(storage, id) {
  const known = readDiscoveries(storage);
  if (!discoveries.some((d) => d.id === id)) return known;
  if (!known.includes(id)) {
    known.push(id);
    storage.setItem(discoveryKey, JSON.stringify(known));
  }
  return known;
}
