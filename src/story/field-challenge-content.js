export const fieldChallengeKinds = {
  cargo: [
    'Cargo docking controls',
    'WASD / arrows pushes crates onto the blue docking pads. Clear two bays. Crates cannot be pulled; R resets the current bay without resetting time.',
  ],
  valves: [
    'Coolant pressure balancing',
    'A / D selects a valve; W / S adjusts its level. Match all three blue bands together for two seconds. You can also click each gauge to set it.',
  ],
  splice: [
    'Droid slicing',
    'Route the signal from IN to OUT. Click tiles to rotate them, or use arrows and Space. Enter submits each connected layer.',
  ],
  flight: [
    'Starfighter interception',
    'A / D steers. Hold Space to fire. Destroy 8 fighters; dodge incoming fire.',
  ],
  precision: [
    'Stabilize the field regulator',
    'A / D moves the gold needle. Follow the blue band until stability fills.',
  ],
  maze: [
    'Service-tunnel escape',
    'WASD or arrows moves through the passage. Reach the green exit.',
  ],
  puzzle: [
    'Security light grid',
    'Turn all nine lights off. Each press toggles that square and its direct neighbors, not diagonals. Click or press 1–9. H offers hints, U undoes, R resets the grid.',
  ],
  duel: [
    'Close-quarters encounter',
    'A / D moves. J or left click strikes. Hold K to block the warned attack. Defeat the guard.',
  ],
  'holo-battle': [
    'Holotactical breach',
    'A short combat simulation from the 2D archive. WASD / arrows moves; mouse aims; hold left click, J or Space to attack. Right click / K guards. E uses the archived hero’s power. Clear the defenders.',
  ],
  memory: [
    'Restore the command sequence',
    'Watch the four numbered panels, then repeat their order. Click or press 1–4. Each round adds a signal. A mistake replays the same pattern.',
  ],
  frequency: [
    'Tune the comms relay',
    'A / D moves the gold needle; hold Space inside the blue band to lock a signal. Tune all three channels. You can also click the track and hold the mouse.',
  ],
  timing: [
    'Release the blast-door lock',
    'Press Space / Enter or click when the moving line enters the green band. Secure three pins. Release between presses; misses do not reset secured pins.',
  ],
};
export const sideChallengeTypes = [
  'splice',
  'flight',
  'precision',
  'maze',
  'puzzle',
  'duel',
  'holo-battle',
  'memory',
  'frequency',
  'timing',
  'cargo',
  'valves',
];
// Authored deployments: other chapters retain their specified first challenge.
export const storyTerminalChallenges = {
  'story-hunter-2': 'cargo',
  'story-fives-2': 'valves',
  'story-anakin-2': 'holo-battle',
  'story-tech-2': 'memory',
  'story-echo-2': 'frequency',
  'story-padme-2': 'timing',
};
