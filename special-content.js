const missions = [
  [
    'anakin-landing',
    'anakin',
    'lander',
    'GEONOSIS LANDING ZONE',
    'Through the crosswind',
    'Guide a damaged auxiliary shuttle to three field pads. Manage descent, fuel and landing gear. This original supply run does not replace the disastrous canonical landing.',
    'Three supply teams receive their cargo. The wider battle continues.',
    'desert',
  ],
  [
    'obiwan-landing',
    'obiwan',
    'lander',
    'RYLOTH RELIEF PLATEAU',
    'A gentle arrival',
    'Land a relief shuttle at three exposed pads. Slow horizontal and vertical velocity before contact. This is an original relief flight.',
    'The medical cargo reaches the plateau.',
    'village',
  ],
  [
    'ahsoka-fleet',
    'ahsoka',
    'fleet',
    'RYLOTH AUXILIARY CORRIDOR',
    'The corridor commander',
    'Command three escort corvettes around a supply transport. Issue movement and focus orders, and destroy the blockade relay. This original side encounter does not rewrite the Ryloth battle.',
    'The auxiliary transport crosses the corridor.',
    'flagship',
  ],
  [
    'dooku-fleet',
    'dooku',
    'fleet',
    'SEPARATIST FREIGHT CORRIDOR',
    'The convoy gambit',
    'Direct three automated escorts against a pirate relay. Protect an unmanned logistics transport. This local shipment changes no canonical battle or death.',
    'The Separatist shipment reaches its destination.',
    'flagship',
  ],
  [
    'padme-overwatch',
    'padme',
    'overwatch',
    'NABOO CIVILIAN DEPARTURE',
    'A steady hand',
    'Use a scoped security blaster from a fixed position to stop ten attacking droids. Green silhouettes are evacuees. Padmé has no Force powers. This is an original evacuation side story.',
    'The civilian departure lane holds.',
    'city',
  ],
  [
    'rex-overwatch',
    'rex',
    'overwatch',
    'OUTER RIM EVACUATION RIDGE',
    'One lane open',
    'Cover a local evacuation with a scoped DC-series blaster. Identify droids, steady your aim and reload between waves. This is an original clone support operation.',
    'The surviving evacuees reach their transport. Named canonical casualties remain dead.',
    'canyon',
  ],
  [
    'ventress-recon',
    'ventress',
    'recon',
    'BOUNTY HUNTER SENSOR POST',
    'A signal worth stealing',
    'Identify three authentic courier signatures among decoys. Frequencies of 40–60 kHz are authentic. Scan, cool the receiver and avoid the sweeping tracker. This is an original bounty investigation.',
    'The local courier data becomes evidence for a bounty.',
    'undercity',
  ],
  [
    'plagueis-recon',
    'plagueis',
    'recon',
    'HIDDEN OBSERVATORY',
    'Echoes of the apprentice',
    'In his separate What If universe, Plagueis searches for three authentic 40–60 kHz signals. Scan and upload them without allowing the tracker to isolate his observatory.',
    'Three transmitters are identified in this invented universe alone.',
    'temple',
  ],
  [
    'maul-holotactics',
    'maul',
    'holotactics',
    'SHADOW COLLECTIVE PLANNING ROOM',
    'Pieces on a smaller board',
    'Win a turn-based holographic skirmish using a sentinel, striker and scout. These are simulation pieces in an original strategy exercise, not resurrected characters.',
    'Maul completes a local planning exercise. Mandalore’s established history is unchanged.',
    'throne',
  ],
  [
    'obiwan-holotactics',
    'obiwan',
    'holotactics',
    'REPUBLIC BRIEFING CHAMBER',
    'The patient move',
    'Defeat a simulated opposition team with three holographic pieces. Consider movement, cover and the enemy reply. This original strategy exercise changes no canonical events.',
    'The simulated position is solved and the briefing concludes.',
    'temple',
  ],
];
export const specialChapters = missions.map(
  ([id, hero, game, location, title, briefing, victory, backdrop]) => ({
    id,
    hero,
    game,
    location,
    title,
    briefing,
    victory,
    backdrop,
    mode: 'special',
    optional: true,
    act: 'SIDE',
    era:
      hero === 'plagueis'
        ? 'WHAT IF? · Original surveillance experiment'
        : 'During the Clone Wars · Original side encounter',
    enemy:
      game === 'holotactics'
        ? 'Holographic opposing pieces'
        : game === 'recon'
          ? 'Tracker sweeps and false signals'
          : game === 'lander'
            ? 'Crosswinds and landing hazards'
            : 'Automated hostile units',
    reward: 4,
    difficulty: 2,
    count: 0,
    deadline: game === 'fleet' ? 180 : game === 'holotactics' ? 240 : 150,
    universe: hero === 'plagueis' ? 'plagueis-what-if' : 'canon',
    objective: {
      lander:
        'Land at all three pads: gear down, horizontal speed under 45, descent speed under 65.',
      fleet: 'Protect the transport until it crosses the board and destroy the hostile relay.',
      overwatch: 'Disable ten droids while keeping the civilian convoy intact.',
      recon: 'Scan and upload three 40–60 kHz signals before trace reaches 100%.',
      holotactics: 'Defeat all three opposing pieces. Each action permits one enemy reply.',
    }[game],
  })
);
export const specialControls = {
  lander:
    'W / up: thrust · A/D: lateral jets · S: descend · E: landing gear · Space: braking thrusters · Land slowly on the lit pad',
  fleet:
    'WASD or mouse: cursor · Space: select friendly · Q: select all · F: movement / formation order · R: focus target · E: repair selected ship (35 energy)',
  overwatch:
    'Mouse / drag or WASD: aim · Space / click: fire · R: reload (5 rounds) · Shift: steady scope · Do not hit green evacuees',
  recon:
    'Mouse / drag or WASD: receiver aim · Hold Space: scan · F: upload · E: two frequency pulses · Authentic: 40–60 kHz',
  holotactics:
    'WASD or mouse: board cursor · Space: select piece · F: move / attack · E: repair selected piece (two charges) · One action per turn',
};
