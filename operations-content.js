const make = (id, hero, title, mode, extra = {}) => ({
  id,
  hero,
  title,
  mode,
  universe: 'canon',
  act: 'OP',
  location: 'OUTER RIM / ORIGINAL SIDE OPERATION',
  enemy: 'Separatist security force',
  backdrop: 'foundry',
  difficulty: 2,
  count: 12,
  deadline: 125,
  objective: title,
  briefing: 'An original side encounter within a longer operation.',
  victory: 'The stage is secured.',
  ...extra,
});
export const operations = [
  make('rex-ember', 'rex', 'Operation Ember: no brother left behind', 'operation', {
    optional: true,
    reward: 8,
    location: 'KESH RELAY OUTPOST',
    backdrop: 'jungle',
    era: 'During the war · Original five-stage clone adventure',
    briefing:
      'Infiltrate an occupied relay, splice a captured droid, choose between rescuing a pinned fire team and seizing targeting intelligence, defend the extraction beacon, then fly the gunship out. Your choice and surviving original characters carry into later battles. Checkpoints preserve finished stages, not spent lives.',
    victory:
      'Operation Ember ends. The rescued, missing and lost members of the original fire team remain recorded. The wider Clone Wars continue.',
    choiceAfter: 1,
    choicePrompt: 'The reactor is failing. There is time for one detour.',
    choices: {
      rescue: {
        name: 'Rescue the fire team',
        description:
          'Escort Ivo, Kest and Venn. Survivors provide covering fire in later Rex missions. The targeting archive burns.',
      },
      intel: {
        name: 'Secure targeting intelligence',
        description:
          'Recover targeting keys. Later Rex operations face fewer reinforcements. The pinned fire team cannot be reached and is lost.',
      },
    },
    stages: [
      { mission: 'ember-entry' },
      { mission: 'ember-splice' },
      { rescue: 'ember-rescue', intel: 'ember-intel' },
      { mission: 'ember-defense' },
      { mission: 'ember-flight' },
    ],
  }),
  make('padme-lantern', 'padme', 'Glass Lantern: the cost of evidence', 'operation', {
    optional: true,
    reward: 7,
    location: 'NEUTRAL RELIEF STATION',
    backdrop: 'city',
    era: 'During the war · Original four-stage diplomatic adventure',
    briefing:
      'Negotiate docking access, repair a courier droid, choose between evacuating relief workers and preserving a corrupt supplier’s ledger, then hold a shuttle beacon. The workers are original characters; their fate and your evidence remain permanent.',
    victory:
      'The relief-station operation closes. Its people and evidence cannot both be recovered; the outcome is carried into Padmé’s later missions.',
    choiceAfter: 1,
    choicePrompt: 'A security purge is destroying the station. Choose what to save.',
    choices: {
      rescue: {
        name: 'Save the relief workers',
        description:
          'Escort Nara, Pell and Suri. Survivors provide a medical supply cache in later Padmé missions; the ledger is erased.',
      },
      intel: {
        name: 'Save the supplier’s ledger',
        description:
          'Decode the ledger. Later Padmé missions recharge equipment faster. The stranded workers are lost.',
      },
    },
    stages: [
      { mission: 'lantern-talk' },
      { mission: 'lantern-splice' },
      { rescue: 'lantern-rescue', intel: 'lantern-ledger' },
      { mission: 'lantern-extract' },
    ],
  }),
  make('maul-black-market', 'maul', 'Black Market: a debt in blood', 'operation', {
    optional: true,
    reward: 7,
    location: 'SHADOW COLLECTIVE FREIGHT MOON',
    backdrop: 'undercity',
    era: 'Late war · Original four-stage syndicate adventure',
    briefing:
      'Take the freight controls, confront a syndicate enforcer, choose between extracting a captive mechanic and stealing defense codes, then break out through a capital-ship screen. Your choice affects future Maul operations without changing established Mandalore events.',
    victory:
      'The freight moon is left behind. The mechanic’s fate and the stolen codes remain in Maul’s record; the Siege of Mandalore still unfolds as established.',
    choiceAfter: 1,
    choicePrompt: 'The enforcer has triggered a purge. One prize can leave with you.',
    choices: {
      rescue: {
        name: 'Extract the mechanic',
        description:
          'Open the captive route. Mechanic Lysa reaches your ship and repairs Maul’s future ground loadouts, adding vitality. Defense codes are destroyed.',
      },
      intel: {
        name: 'Steal the defense codes',
        description:
          'Decode the gunship network. Later Maul battles face fewer reinforcements. Lysa is lost in the purge.',
      },
    },
    stages: [
      { mission: 'market-nodes' },
      { mission: 'market-enforcer' },
      { rescue: 'market-mechanic', intel: 'market-codes' },
      { mission: 'market-flight' },
    ],
  }),
];
for (const operation of operations)
  operation.objective = `Complete all ${operation.stages.length} stages. Stage checkpoints and your route choice persist.`;
export const operationStages = [
  make('ember-entry', 'rex', 'Quiet feet, open channel', 'sabotage', {
    location: 'KESH RELAY / SERVICE TRENCH',
    backdrop: 'jungle',
    stealth: true,
    relayPoints: [
      { x: 110, y: 110 },
      { x: 450, y: 285 },
      { x: 780, y: 110 },
    ],
    objective: 'Disable three alarm relays and reach extraction. Attacking raises the alarm.',
  }),
  make('ember-splice', 'rex', 'Borrow the enemy’s eyes', 'minigame', {
    game: 'splice',
    backdrop: 'prison',
    objective: 'Connect and run three layers of the captured droid’s circuit.',
  }),
  make('ember-rescue', 'rex', 'The pinned fire team', 'escort', {
    backdrop: 'village',
    allyNames: ['Ivo', 'Kest', 'Venn'],
    objective:
      'Bring at least two members of the fire team to extraction. Losses persist after this stage.',
  }),
  make('ember-intel', 'rex', 'The targeting archive', 'decrypt', {
    backdrop: 'vault',
    objective:
      'Decode three targeting keys, then reach extraction. The fire team cannot be saved on this route.',
  }),
  make('ember-defense', 'rex', 'Keep the gunship’s beacon alive', 'holdout', {
    backdrop: 'desert',
    protectObjective: true,
    turretPoints: [{ x: 450, y: 330 }],
    objective: 'Keep the beacon intact for 45 seconds while the gunship approaches.',
  }),
  make('ember-flight', 'rex', 'Carry them through the storm', 'flight', {
    flightGoal: 'escort',
    ionStorm: true,
    objective: 'Protect the evacuation gunship for 60 seconds. Fly close and hold F to repair it.',
  }),
  make('lantern-talk', 'padme', 'Permission to dock', 'minigame', {
    game: 'diplomacy',
    backdrop: 'city',
    objective: 'Secure four commitments from the relief delegation.',
  }),
  make('lantern-splice', 'padme', 'A courier’s locked memory', 'minigame', {
    game: 'splice',
    backdrop: 'vault',
    objective: 'Splice three access layers in the courier droid.',
  }),
  make('lantern-rescue', 'padme', 'People over proof', 'escort', {
    backdrop: 'village',
    allyNames: ['Nara', 'Pell', 'Suri'],
    objective: 'Escort at least two relief workers to safety. Named losses stay recorded.',
  }),
  make('lantern-ledger', 'padme', 'The supplier’s last account', 'decrypt', {
    backdrop: 'vault',
    objective: 'Decode the supplier ledger and extract. The workers cannot be reached.',
  }),
  make('lantern-extract', 'padme', 'A light for the shuttle', 'holdout', {
    backdrop: 'city',
    protectObjective: true,
    objective: 'Defend the shuttle beacon for 45 seconds.',
  }),
  make('market-nodes', 'maul', 'Own the exchange', 'control', {
    backdrop: 'foundry',
    relayPoints: [
      { x: 110, y: 110 },
      { x: 450, y: 285 },
      { x: 790, y: 420 },
    ],
    objective: 'Capture three freight control nodes.',
  }),
  make('market-enforcer', 'maul', 'The broker’s champion', 'duel', {
    backdrop: 'throne',
    enemy: 'Syndicate electrostaff enforcer',
    count: 1,
    objective: 'Defeat the enforcer and force open the inner exchange.',
  }),
  make('market-mechanic', 'maul', 'A door for Lysa', 'sabotage', {
    backdrop: 'prison',
    relayPoints: [
      { x: 110, y: 100 },
      { x: 450, y: 400 },
      { x: 790, y: 100 },
    ],
    objective: 'Disable three cell locks and reach Lysa’s extraction door.',
  }),
  make('market-codes', 'maul', 'The guns are listening', 'decrypt', {
    backdrop: 'vault',
    objective: 'Decode three defense keys and leave before the purge.',
  }),
  make('market-flight', 'maul', 'Break the blockade', 'flight', {
    flightGoal: 'strike',
    objective: 'Destroy all three capital-ship batteries and escape the freight moon.',
  }),
].map((stage) => ({
  ...stage,
  era: 'Original operation stage · Clone Wars',
  reward: 0,
  operationStage: true,
}));
export function operationMission(operation, record = {}) {
  const entry = operation.stages[record.stage || 0];
  return entry?.mission || entry?.[record.choice] || null;
}
export function cleanOperationRecords(value, completed = []) {
  const records = {};
  for (const op of operations) {
    const v = value?.[op.id];
    if (!v || typeof v !== 'object') continue;
    const stage = Number.isInteger(v.stage)
      ? Math.max(0, Math.min(op.stages.length - 1, v.stage))
      : 0;
    const choice = Object.hasOwn(op.choices, v.choice) ? v.choice : null;
    const survivors = Array.isArray(v.survivors)
      ? [
          ...new Set(
            v.survivors.filter((n) =>
              (op.id === 'rex-ember'
                ? ['Ivo', 'Kest', 'Venn']
                : op.id === 'padme-lantern'
                  ? ['Nara', 'Pell', 'Suri']
                  : ['Lysa']
              ).includes(n)
            )
          ),
        ]
      : [];
    const casualties = Array.isArray(v.casualties)
      ? [
          ...new Set(
            v.casualties.filter((n) =>
              (op.id === 'rex-ember'
                ? ['Ivo', 'Kest', 'Venn']
                : op.id === 'padme-lantern'
                  ? ['Nara', 'Pell', 'Suri']
                  : ['Lysa']
              ).includes(n)
            )
          ),
        ]
      : [];
    const metrics = {};
    for (const key of ['shots', 'hits', 'damageTaken', 'heavyAttacks', 'parries', 'intel', 'bombs'])
      metrics[key] = Number.isFinite(v.metrics?.[key])
        ? Math.max(0, Math.min(100000, Math.round(v.metrics[key])))
        : 0;
    records[op.id] = {
      failed:
        choice === 'rescue' &&
        stage === op.choiceAfter + 1 &&
        ['rex', 'padme'].includes(op.hero) &&
        casualties.length >= 2,
      metrics,
      casualties,
      stage,
      choice: stage > op.choiceAfter ? choice : null,
      survivors:
        stage > op.choiceAfter + 1 || completed.includes(op.id)
          ? survivors.filter((n) => !casualties.includes(n))
          : [],
      alarm: v.alarm === true,
      finished: completed.includes(op.id),
    };
  }
  return records;
}
export function operationConsequences(records) {
  const facts = [];
  for (const op of operations) {
    const r = records?.[op.id];
    if (!r?.choice) continue;
    const names =
      op.id === 'rex-ember'
        ? ['Ivo', 'Kest', 'Venn']
        : op.id === 'padme-lantern'
          ? ['Nara', 'Pell', 'Suri']
          : ['Lysa'];
    for (const name of names) {
      const resolved = r.stage > op.choiceAfter + 1 || r.finished;
      facts.push({
        name,
        status:
          r.choice === 'intel'
            ? 'Lost in the purge'
            : r.failed
              ? r.casualties.includes(name)
                ? 'Dead'
                : 'Stranded · operation failed'
              : r.casualties?.includes(name)
                ? 'Dead'
                : !resolved
                  ? 'Rescue in progress'
                  : r.survivors.includes(name)
                    ? 'Alive · Rescued'
                    : 'Dead',
        detail:
          r.choice === 'intel'
            ? 'The intelligence route left no time to reach them. This original character does not return.'
            : r.failed
              ? 'The rescue operation failed. Recorded casualties cannot return, and this optional operation cannot be redeployed.'
              : !resolved
                ? 'The rescue route is chosen; their fate depends on the escort.'
                : r.survivors.includes(name)
                  ? 'Reached extraction. Their help is available in later missions.'
                  : 'Did not reach extraction. Later stages cannot restore them.',
      });
    }
    facts.push({
      name: op.title.split(':')[0] + ' intelligence',
      status:
        r.choice === 'intel'
          ? r.stage >= 3 || r.finished
            ? 'Secured'
            : 'Recovery in progress'
          : 'Destroyed',
      detail:
        r.choice === 'intel'
          ? 'Recovered targeting information reduces later pressure or supplies extra equipment.'
          : 'The rescue route left the archive to burn. Both rewards cannot be collected.',
    });
  }
  return facts;
}
