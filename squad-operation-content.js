export const squadOperations = {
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
