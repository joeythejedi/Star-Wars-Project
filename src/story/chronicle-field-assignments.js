// Appended after every existing fleet entry, preserving saved chapter positions.
export const chronicleFieldAssignments = [
  {
    id: 'field-signal-courier',
    hero: 'sabine',
    side: 'light',
    world: 'chronicle-lothal-court',
    title: 'A message in colour',
    kind: 'escort',
    briefing:
      'Guide a stranded Rebel runner through the relay courtyard. Clear pursuit squads and bring the codes to extraction.',
    chronicleAddition: true,
    person: 'Relay runner',
    foes: ['imperial-signal-trooper', 'imperial-pursuit-scout', 'storm-breacher'],
  },
  {
    id: 'field-canyon-cargo',
    hero: 'sabine',
    side: 'light',
    world: 'chronicle-atollon-camp',
    title: 'Nothing left for the Empire',
    kind: 'flag',
    briefing:
      'Recover two supply caches and carry them back to the concealed transport. An interception squad waits on each return.',
    chronicleAddition: true,
    flags: 2,
    foes: ['imperial-signal-trooper', 'imperial-pursuit-scout', 'storm-breacher'],
  },
  {
    id: 'field-forge-frequencies',
    hero: 'bokatan',
    side: 'light',
    world: 'chronicle-mandalore-forge',
    title: 'Clan frequencies',
    kind: 'capture',
    briefing:
      'Reclaim three forge transmitters in any order. Clear each court, raise its clan signal and hold off the response.',
    chronicleAddition: true,
    foes: ['imperial-signal-trooper', 'imperial-pursuit-scout', 'storm-breacher'],
  },
  {
    id: 'field-waterworks-watch',
    hero: 'bastila',
    side: 'light',
    world: 'chronicle-dantooine-waterworks',
    title: 'The aqueduct watch',
    kind: 'waves',
    briefing:
      'An earlier Legends field archive. Survive three attacks while enclave keepers evacuate through the waterworks.',
    chronicleAddition: true,
    waves: 3,
    foes: ['imperial-signal-trooper', 'imperial-pursuit-scout', 'storm-breacher'],
  },
  {
    id: 'field-dxun-recovery',
    hero: 'satele',
    side: 'light',
    world: 'chronicle-dxun-ruins',
    title: 'Survey team extraction',
    kind: 'escort',
    briefing:
      'Find the missing survey keeper and escort them across the ruined landing court. Clear the ambush before the final approach.',
    chronicleAddition: true,
    person: 'Survey keeper',
    foes: ['imperial-signal-trooper', 'imperial-pursuit-scout', 'storm-breacher'],
  },
  {
    id: 'field-lothal-cells',
    hero: 'ahsoka',
    side: 'light',
    world: 'chronicle-lothal-court',
    title: 'Cells of resistance',
    kind: 'flag',
    briefing:
      'Carry two recovered power cells to the Rebel departure beacon. Secure the return lane before lifting each cell.',
    chronicleAddition: true,
    flags: 2,
    foes: ['imperial-signal-trooper', 'imperial-pursuit-scout', 'storm-breacher'],
  },
  {
    id: 'field-atollon-perimeter',
    hero: 'rex',
    side: 'light',
    world: 'chronicle-atollon-camp',
    title: 'The hidden perimeter',
    kind: 'waves',
    briefing:
      'Hold three perimeter attacks long enough for the canyon camp to disappear. The final patrol brings a breaching squad.',
    chronicleAddition: true,
    waves: 3,
    foes: ['imperial-signal-trooper', 'imperial-pursuit-scout', 'storm-breacher'],
  },
  {
    id: 'field-storm-conduits',
    hero: 'nihilus',
    side: 'dark',
    world: 'chronicle-trayus-court',
    title: 'Conduits of the storm',
    kind: 'capture',
    briefing:
      'Seize the three outer conduits of a rival circle in any order. Keep the court clear while each conduit aligns.',
    chronicleAddition: true,
    foes: ['hunger-disciple', 'storm-cult-adept', 'relic-retrieval-droid'],
  },
  {
    id: 'field-resonance-carriers',
    hero: 'nihilus',
    side: 'dark',
    world: 'chronicle-dantooine-waterworks',
    title: 'The resonance carriers',
    kind: 'flag',
    briefing:
      'Recover two resonance cases from the abandoned maintenance court. Return each to the departure transmitter.',
    chronicleAddition: true,
    flags: 2,
    foes: ['hunger-disciple', 'storm-cult-adept', 'relic-retrieval-droid'],
  },
  {
    id: 'field-jungle-rearguard',
    hero: 'marr',
    side: 'dark',
    world: 'chronicle-dxun-ruins',
    title: 'The jungle rearguard',
    kind: 'waves',
    briefing:
      'An original Legends archive. Withstand three rival retrieval teams while your expedition withdraws from the ruins.',
    chronicleAddition: true,
    waves: 3,
    foes: ['hunger-disciple', 'storm-cult-adept', 'relic-retrieval-droid'],
  },
  {
    id: 'field-forge-defector',
    hero: 'vizsla',
    side: 'dark',
    world: 'chronicle-mandalore-forge',
    title: 'A keeper with a price',
    kind: 'escort',
    briefing:
      'Extract a willing forge defector before the rival clan intercepts them. The evacuation route stays open after the fight.',
    chronicleAddition: true,
    person: 'Forge defector',
    foes: ['hunger-disciple', 'storm-cult-adept', 'relic-retrieval-droid'],
  },
  {
    id: 'field-trayus-seals',
    hero: 'traya',
    side: 'dark',
    world: 'chronicle-trayus-court',
    title: 'The empty seals',
    kind: 'capture',
    briefing:
      'Reclaim the three outer seals of a deserted academy court. Suppress rival disciples before each seal can stabilize.',
    chronicleAddition: true,
    foes: ['hunger-disciple', 'storm-cult-adept', 'relic-retrieval-droid'],
  },
  {
    id: 'field-geonosis-wing',
    hero: 'anakin',
    side: 'light',
    world: 'geonosis',
    title: 'A corridor through the foundries',
    kind: 'flight',
    operation: 'geonosis',
    briefing:
      'Fly a full Geonosis sortie: defend the station, escort its transport and break the capital blockade. Flight stages are checkpoints.',
    chronicleAddition: true,
    craft: 'delta7',
  },
  {
    id: 'field-coruscant-screen',
    hero: 'obiwan',
    side: 'light',
    world: 'coruscant',
    title: 'The orbital screen',
    kind: 'flight',
    operation: 'coruscant',
    briefing:
      'Protect the orbital station, cover the transport and engage the capital ship above Coruscant. Cleared stages survive defeat.',
    chronicleAddition: true,
    craft: 'delta7',
  },
  {
    id: 'field-ilum-relief',
    hero: 'plo',
    side: 'light',
    world: 'ilum-sanctuary-front',
    title: 'The sanctuary relief column',
    kind: 'frontline',
    operation: 'ilum-sanctuary-relief',
    briefing:
      'Secure a frozen landing post, escort the relief carrier and defeat the commander. Each secured sector remains a checkpoint.',
    chronicleAddition: true,
  },
  {
    id: 'field-gunga-relief',
    hero: 'kit',
    side: 'light',
    world: 'gunga-bubble-front',
    title: 'A passage beneath the lake',
    kind: 'frontline',
    operation: 'gunga-bubble-line',
    briefing:
      'Capture the bubble-city approach, escort the carrier and break the command position. Return through the Story briefing after the operation.',
    chronicleAddition: true,
  },
].map((a) => ({
  ...a,
  era:
    ['sabine', 'rex', 'ahsoka'].includes(a.hero) && a.world.startsWith('chronicle-')
      ? 'Rebellion archive · original field assignment'
      : ['bastila', 'satele', 'nihilus', 'marr', 'traya'].includes(a.hero)
        ? 'Old Republic · Legends · original field assignment'
        : 'Republic archive · original field assignment',
  ...(['bastila', 'satele'].includes(a.hero)
    ? { foes: ['sith-acolyte', 'sith-rifleman', 'assassin-probe'] }
    : {}),
}));
