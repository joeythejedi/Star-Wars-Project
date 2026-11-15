// Ambient residents only: story heroes, clone detachments, enemies and escorts keep their roles.
const residents = {
  'p2-felucia-terraces': [['Cultivation keeper', 'felucian']],
  'p2-kamino-rotunda': [['Archive keeper', 'kaminoan']],
  'p2-coruscant-transit': [
    ['Diplomatic porter', 'human'],
    ['Transit mechanic', 'rodian'],
  ],
  'p2-ossus-library': [['Archive service droid', 'droid']],
  'p2-ambria-outpost': [['Survey service droid', 'droid']],
  'p2-kaas-citadel': [['Citadel service droid', 'droid']],
  'exp-dagobah-bog': [['Survey service droid', 'droid']],
  'exp-scarif-causeway': [
    ['Dockworker', 'human'],
    ['Port mechanic', 'rodian'],
  ],
  'exp-sullust-refinery': [
    ['Refinery inspector', 'sullustan'],
    ['Coolant service droid', 'droid'],
  ],
  'exp-corellia-tram': [
    ['Freight handler', 'human'],
    ['Tram mechanic', 'rodian'],
  ],
  'exp-jedha-court': [
    ['Pilgrim', 'human'],
    ['Courtyard attendant', 'twilek'],
  ],
  'exp-mon-cala-coral': [
    ['Tide engineer', 'moncal'],
    ['Coral keeper', 'quarren'],
  ],
  'exp-temple-cloister': [
    ['Temple healer', 'human'],
    ['Medical service droid', 'droid'],
  ],
  'exp-council-arboretum': [['Garden service droid', 'droid']],
  'exp-ruusan-camp': [['Field service droid', 'droid']],
  'exp-malachor-academy': [['Archive service droid', 'droid']],
  'coruscant-sacked-temple': [['Temple archive service droid', 'droid']],
  'dantooine-enclave-courts': [['Enclave gardener', 'human']],
  'taris-upper-transit': [
    ['Taris transit worker', 'human'],
    ['Taris commuter', 'twilek'],
  ],
  'tython-forge-approach': [['Forge survey droid', 'droid']],
  'narshaddaa-contract-docks': [
    ['Dockside Rodian porter', 'rodian'],
    ['Dockside Twi’lek mechanic', 'twilek'],
  ],
  'naboo-generator-galleries': [['Royal power service droid', 'droid']],
  'naboo-otoh-gunga': [
    ['Gungan transit keeper', 'gungan'],
    ['Gungan shield engineer', 'gungan'],
  ],
  'gunga-bubble-front': [['Gungan shelter keeper', 'gungan']],
  'tatooine-lars-homestead': [['Moisture-farm service droid', 'droid']],
  'coruscant-chancellor-office': [['Executive protocol droid', 'droid']],
  'ilum-jedi-sanctuary': [['Temple service droid', 'droid']],
  'ilum-sanctuary-front': [['Temple service droid', 'droid']],
  'naboo-theed-palace': [['Naboo palace attendant', 'human']],
  'theed-liberation-front': [['Naboo relief worker', 'human']],
  'naboo-palace-hangar': [
    ['Naboo hangar mechanic', 'human'],
    ['Royal astromech', 'droid'],
  ],
  'bracca-breaker-yard': [
    ['Human scrapper', 'human'],
    ['Rodian salvage mechanic', 'rodian'],
    ['Sullustan crane operator', 'sullustan'],
  ],
  kamino: [
    ['Kaminoan researcher', 'kaminoan'],
    ['Kaminoan medical technician', 'kaminoan'],
  ],
  ryloth: [
    ['Twi’lek resident', 'twilek'],
    ['Twi’lek market attendant', 'twilek'],
  ],
  rodia: [
    ['Rodian resident', 'rodian'],
    ['Rodian wetland keeper', 'rodian'],
  ],
  kashyyyk: [
    ['Wookiee villager', 'wookiee'],
    ['Wookiee canopy keeper', 'wookiee'],
  ],
  utapau: [
    ['Pau’an port official', 'pauan'],
    ['Utai maintenance worker', 'utai'],
  ],
  muunilinst: [
    ['Muun bank clerk', 'muun'],
    ['Muun archive attendant', 'muun'],
  ],
  'cato-neimoidia': [
    ['Neimoidian clerk', 'neimoidian'],
    ['Neimoidian trade attendant', 'neimoidian'],
  ],
  'moncala-galleries': [
    ['Mon Calamari gallery attendant', 'moncal'],
    ['Quarren maintenance worker', 'quarren'],
  ],
  'maridun-refuge': [
    ['Lurmen refuge resident', 'lurmen'],
    ['Lurmen gatherer', 'lurmen'],
  ],
  'aleen-relief': [
    ['Aleena relief worker', 'aleena'],
    ['Aleena canyon resident', 'aleena'],
  ],
  'sullust-relay': [
    ['Sullustan survey technician', 'sullustan'],
    ['Relay service droid', 'droid'],
  ],
  'iktotch-observatory': [
    ['Iktotchi observatory technician', 'iktotchi'],
    ['Iktotchi weather observer', 'iktotchi'],
  ],
  malastare: [
    ['Dug circuit mechanic', 'dug'],
    ['Gran circuit attendant', 'gran'],
  ],
  'skako-minor': [
    ['Skakoan refinery technician', 'skakoan'],
    ['Refinery service droid', 'droid'],
  ],
  felucia: [
    ['Felucian gatherer', 'felucian'],
    ['Felucian farm resident', 'felucian'],
  ],
  umbara: [
    ['Umbaran resident', 'umbaran'],
    ['Umbaran maintenance attendant', 'umbaran'],
  ],
  florrum: [
    ['Weequay salvage worker', 'weequay'],
    ['Nikto haven mechanic', 'nikto'],
  ],
  geonosis: [
    ['Geonosian hive worker', 'geonosian'],
    ['Assembly service droid', 'droid'],
  ],
  naboo: [
    ['Naboo resident', 'human'],
    ['Gungan wetland keeper', 'gungan'],
    ['Naboo gardener', 'human'],
  ],
  coruscant: [
    ['Coruscant commuter', 'human'],
    ['Rodian commuter', 'rodian'],
    ['Twi’lek courier', 'twilek'],
    ['Sullustan technician', 'sullustan'],
  ],
  'jedi-temple': [
    ['Temple archivist', 'human'],
    ['Twi’lek archive attendant', 'twilek'],
    ['Temple service droid', 'droid'],
  ],
  'nalhutta-canals': [
    ['Nikto dock worker', 'nikto'],
    ['Weequay canal mechanic', 'weequay'],
    ['Rodian dock attendant', 'rodian'],
  ],
  'ord-mantell-train': [
    ['Freight crew', 'human'],
    ['Rodian freight technician', 'rodian'],
  ],
  'dantooine-outpost': [
    ['Outpost farmer', 'human'],
    ['Twi’lek outpost settler', 'twilek'],
  ],
  saleucami: [
    ['Homestead settler', 'human'],
    ['Twi’lek homestead resident', 'twilek'],
  ],
  mandalore: [
    ['Mandalorian resident', 'human'],
    ['Mandalorian maintenance worker', 'human'],
  ],
  serenno: [
    ['Serenno resident', 'human'],
    ['Serenno estate gardener', 'human'],
  ],
  mygeeto: [
    ['Banking district worker', 'human'],
    ['Muun banking attendant', 'muun'],
  ],
  anaxes: [
    ['Shipyard engineer', 'human'],
    ['Shipyard service droid', 'droid'],
  ],
  teth: [
    ['Monastery attendant', 'human'],
    ['Monastery service droid', 'droid'],
  ],
  venator: [
    ['Clone deck technician', 'clone'],
    ['Hangar service droid', 'droid'],
  ],
  'concordia-foundry': [
    ['Mandalorian mine technician', 'human'],
    ['Mine maintenance droid', 'droid'],
  ],
  'metalorn-assembly': [['Assembly service droid', 'droid']],
  'skako-signal-vault': [['Vault service droid', 'droid']],
  'vader-fortress': [['Fortress maintenance droid', 'droid']],
  mustafar: [['Mining service droid', 'droid']],
  'invisible-hand': [['Non-combat service droid', 'droid']],
  christophsis: [
    ['Crystal district resident', 'human'],
    ['Rodian crystal technician', 'rodian'],
  ],
};
const aliases = {
  'kamino-annex': 'kamino',
  'utapau-basin': 'utapau',
  'mygeeto-interchange': 'mygeeto',
  'geonosis-catacombs': 'geonosis',
  'geonosis-spire-court': 'geonosis',
  'geonosis-foundry': 'geonosis',
  'felucia-farmstead': 'felucia',
  'umbara-command-court': 'umbara',
  'florrum-salvage': 'florrum',
  'florrum-pirate-haven': 'florrum',
  'anaxes-command': 'anaxes',
};
export function ambientResident(planet, index) {
  const pool = residents[aliases[planet] || planet];
  return pool ? pool[index % pool.length] : null;
}
export function backgroundPoint(x, z, layout) {
  const anchors = [layout.spawn, layout.exit, layout.uplink, ...layout.nodes];
  if (anchors.some(([a, b]) => Math.hypot(a - x, b - z) < 9)) return false;
  const segmentDistance = (a, b) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    const t = Math.max(
      0,
      Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))
    );
    return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
  };
  return (
    (Math.abs(x) > 22 || z < -26 || z > 26) &&
    [...layout.nodes, layout.uplink, layout.exit].every(
      (p) => segmentDistance(layout.spawn, p) > 4.5
    )
  );
}
