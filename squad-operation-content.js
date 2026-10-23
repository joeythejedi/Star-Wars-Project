export const squadOperations = {
  anaxes: {
    title: 'Iron Rain · the armored column',
    intro:
      'Recover a stranded artillery observation team, seize the uplink and use a targeting designator to call strikes on an advancing armored column. Holding F to designate leaves you exposed; your squad must cover you.',
    controls: [
      'Recover the artillery authentication codes',
      'Connect the field battery uplink',
      'Designate the armored column',
    ],
    challenge: 'splice',
    defence: 0,
    boss: 'spider',
    finale: 'artillery',
    survivors: ['CT-4810 “Range” · Marksman', 'CT-7041 “Bulwark” · Heavy'],
    survivorKinds: ['clone-marksman', 'clone-heavy'],
    radio: [
      'Iron Rain: our spotters are cut off. Recover them and their battery codes.',
      'Battery codes confirmed. Connect the uplink before the armor reaches the depot.',
      'Fire support is online. Aim at an armored unit and hold F for a confirmed strike.',
    ],
  },
  ilum: {
    title: 'Prism Watch · the frozen archive',
    intro:
      'Droid raiders have trapped a Republic survey patrol in the ice galleries. Rescue them, reopen the archive and align three physical crystal relays to recover the survey records while a MagnaGuard hunts through the caves.',
    controls: [
      'Recover the survey lock sequence',
      'Reopen the frozen archive channel',
      'Align the crystal relay network',
    ],
    challenge: 'puzzle',
    defence: 0,
    boss: 'boss',
    finale: 'prisms',
    survivors: ['CT-5209 “Frost” · Medic', 'CT-8814 “Facet” · Engineer'],
    survivorKinds: ['clone-medic', 'clone-engineer'],
    radio: [
      'Prism Watch: two survey escorts are alive in the western gallery.',
      'Archive channel recovered. The final lock uses three directional crystal relays.',
      'Match each gold prism arm to its blue floor socket. Tap F once per quarter-turn, then release.',
    ],
  },
  'ord-mantell-train': {
    title: 'Dead Stop · the runaway express',
    intro:
      'A Separatist supply train is racing toward a destroyed bridge. Rescue its captured clone escorts, override the locomotive and reset three brake circuits in the correct order before the train runs out of track.',
    controls: [
      'Override freight security',
      'Unlock the emergency brake bus',
      'Stop the runaway train',
    ],
    challenge: 'precision',
    defence: 0,
    boss: 'commando',
    finale: 'brakes',
    survivors: ['CT-9326 “Rivet” · Engineer', 'CT-1764 “Sleeper” · Heavy'],
    survivorKinds: ['clone-engineer', 'clone-heavy'],
    radio: [
      'Dead Stop: the forward bridge is gone. Two clone escorts are still aboard.',
      'Security override accepted. Unlock the brake bus at the central carriage.',
      'Brake order: locomotive, rear carriage, middle carriage. Wrong circuits cost time. Move!',
    ],
  },
  ryloth: {
    title: 'Sundown · leave no one behind',
    intro:
      'A clone medic carries the last copies of a village evacuation manifest. Recover his patrol, break the canyon cordon and escort him to a waiting transport under live fire.',
    controls: [
      'Recover the village evacuation manifest',
      'Open the canyon evacuation route',
      'Escort the medic through the canyon',
    ],
    challenge: 'splice',
    defence: 0,
    boss: 'commander',
    finale: 'escort',
    survivors: ['CT-4452 “Flint” · Heavy', 'CT-8801 “Beacon”'],
    survivorKinds: ['clone-heavy', 'clone-trooper'],
    radio: [
      'Sundown Actual: two troopers are pinned near the village. Their medic is farther up the canyon.',
      'The manifest is safe. Open the evacuation route; Patch is waiting beyond the cordon.',
      'Patch needs cover all the way to the transport. His loss means the mission is lost.',
    ],
  },
  kashyyyk: {
    title: 'Timberfall · the canopy demolition',
    intro:
      'Separatist targeting equipment threatens a Wookiee evacuation route. Rescue a stranded demolition team, isolate the targeting array and plant three charges before racing back through the canopy. A surviving engineer plants faster and adds 20 seconds to the escape window.',
    controls: [
      'Recover the demolition authorization',
      'Isolate the targeting array',
      'Plant three canopy demolition charges',
    ],
    challenge: 'puzzle',
    defence: 0,
    boss: 'boss',
    finale: 'demolition',
    survivors: ['CT-6139 “Bark” · Heavy', 'CT-2470 “Fuse” · Engineer'],
    survivorKinds: ['clone-heavy', 'clone-engineer'],
    radio: [
      'Timberfall: a demolition team is cut off on the western longhouse. Bring them back into the fight.',
      'Authorization confirmed. Isolate the array before touching its demolition sockets.',
      'Three charges. The timer starts with the last one. Keep the route back to extraction clear.',
    ],
  },
  umbara: {
    title: 'Ghost Signal · the shielded command post',
    intro:
      'A Separatist signal network is concealing a command post in the dark. Recover the reconnaissance patrol, decode its bearings and shut down three shield transmitters while the defenders hunt you. Rescue a medic and a marksman to reinforce your team.',
    controls: [
      'Decode the reconnaissance intercept',
      'Locate the hidden command channel',
      'Disable the command shield network',
    ],
    challenge: 'precision',
    defence: 0,
    boss: 'commander',
    finale: 'network',
    survivors: ['CT-9037 “Glimmer” · Medic', 'CT-3661 “Scope” · Marksman'],
    survivorKinds: ['clone-medic', 'clone-marksman'],
    radio: [
      'Ghost Actual: two scouts survived the ambush. Their bearings are our only lead.',
      'Intercept decoded. The command channel is shielded by a distributed transmitter network.',
      'Three transmitters keep the command shield alive. Disable them, then take down the command unit.',
    ],
  },
  kamino: {
    title: 'Breakwater · the stranded squad',
    intro:
      'A transport has gone down on the storm decks. Recover its survivors, restore the shield grid and hold the landing pad for evacuation.',
    controls: [
      'Restore storm-shield power',
      'Synchronize landing beacons',
      'Hold the evacuation pad',
    ],
    challenge: 'precision',
    defence: 32,
    boss: 'commando',
    radio: [
      'Breakwater Actual: survivors are pinned on the west deck. Bring them home.',
      'Shield power is back. We need a clear landing signal before the next wave hits.',
      'Gunship inbound. Hold the beacon; your rescued troopers will cover the approach.',
    ],
  },
  felucia: {
    title: 'Green Lantern · a path through the spores',
    intro:
      'A medical patrol is missing in the root maze. Recover its clones, extract the antidote records and clear an escape corridor through the droid cordon.',
    controls: [
      'Recover the patrol’s antidote records',
      'Purge the spore pump',
      'Break the extraction cordon',
    ],
    challenge: 'splice',
    defence: 0,
    boss: 'crab',
    radio: [
      'Lantern Two: the patrol is alive. Find their transponders beyond the roots.',
      'The records are intact. Shut the pump before the medical evacuation passes through.',
      'A crab droid is holding the last corridor. Its armor opens after the charge.',
    ],
  },
  venator: {
    title: 'Last Watch · boarding alarm',
    intro:
      'Boarding droids have cut the hangar grid. Rescue the trapped deck crew, isolate the reactor feed and retake the launch-control station.',
    controls: [
      'Slice hangar lockdown controls',
      'Isolate the reactor feed',
      'Defend launch control',
    ],
    challenge: 'puzzle',
    defence: 24,
    boss: 'boss',
    radio: [
      'Bridge to Last Watch: boarding parties in the service galleries. Our deck crew is trapped.',
      'Lockdown released. Cut the reactor feed before the boarders seize the launch deck.',
      'Launch control is yours. Keep the boarders out while the crew evacuates.',
    ],
  },
};
