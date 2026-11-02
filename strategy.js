// Campaign resources are kept separate for canon and Plagueis's What If universe.
export const equipment = {
  none: { name: 'Travel light', cost: 0, text: 'No supplies spent.' },
  plating: { name: 'Reinforced armor', cost: 20, text: '+30 vitality / hull for this deployment.' },
  battery: { name: 'Reserve cell', cost: 15, text: 'Regenerate 1.5 extra energy per second.' },
  trauma: {
    name: 'Emergency patch',
    cost: 25,
    text: 'Automatically restores 45 vitality once below 30%.',
  },
  scanner: {
    name: 'Survey package',
    cost: 10,
    text: '30-second field scan: reveal recovery windows and deal 10% more ground damage.',
  },
};
export const contracts = {
  none: { name: 'Standard orders', text: 'No additional condition.' },
  careful: { name: 'Bring them home', text: 'Win with at least 60% vitality. +15 supplies.' },
  swift: {
    name: 'Before the window closes',
    text: 'Win using less than 65% of the deadline. +15 supplies.',
  },
  clean: {
    name: 'Quiet extraction',
    text: 'Win a stealth route without raising the alarm. +15 supplies.',
  },
  intel: { name: 'Information first', text: 'Collect the field intel and win. +15 supplies.' },
};
export const modifiers = {
  none: { name: 'Standard deployment', text: 'Unmodified conditions.' },
  elite: { name: 'Veteran garrison', text: 'Ground enemy vitality +25%. +10 supplies on victory.' },
  scarcity: {
    name: 'Supply drought',
    text: 'Ground medical stations unavailable; pickups restore half health. +10 supplies.',
  },
  urgency: {
    name: 'Closing window',
    text: 'Deadline shortened by 20%, with a survival-objective minimum. +10 supplies.',
  },
};
export const dispatches = [
  {
    id: 'relief',
    at: 1,
    title: 'An unmarked relief shipment',
    text: 'An original local quartermaster asks how to use a small reserve. This choice affects supplies, not canonical events.',
    choices: [
      {
        name: 'Release the stock to the front',
        reward: 20,
        text: 'The shipment joins your deployment pool.',
      },
      {
        name: 'Fund a mobile clinic',
        reward: 5,
        text: 'A clinic sends a medical team. Future emergency patches heal 15 more vitality.',
        benefit: 'clinic',
      },
    ],
  },
  {
    id: 'cipher',
    at: 3,
    title: 'A captured courier cipher',
    text: 'The cipher will expire. Your network can decode it or sell the hardware to fund repairs.',
    choices: [
      {
        name: 'Keep the reconnaissance',
        reward: 5,
        text: 'Survey packages now scan for 60 seconds.',
        benefit: 'cipher',
      },
      { name: 'Strip the hardware', reward: 30, text: 'The recovered parts replenish supplies.' },
    ],
  },
  {
    id: 'engineers',
    at: 6,
    title: 'Engineers at the perimeter',
    text: 'A local team offers a one-time repair allocation.',
    choices: [
      {
        name: 'Reinforce the armor stores',
        reward: 0,
        text: 'Reinforced armor now grants 45 extra vitality.',
        benefit: 'armor',
      },
      {
        name: 'Keep a flexible reserve',
        reward: 40,
        text: 'The supplies remain available for any equipment.',
      },
    ],
  },
];
export const sectors = [
  'Core relief lanes',
  'Outer Rim fronts',
  'Mandalore approaches',
  'Hidden sanctums',
];
export function universeFor(hero) {
  return hero === 'plagueis' ? 'whatif' : 'canon';
}
export function sectorFor(m) {
  if (m.hero === 'plagueis') return 3;
  if (/mandal|sundari|stygeon|zanbar/i.test(m.location + ' ' + m.id)) return 2;
  if (/coruscant|naboo|senate|raxus/i.test(m.location + ' ' + m.id)) return 0;
  return 1;
}
const int = (v, max = 100000) => (Number.isInteger(v) ? Math.max(0, Math.min(max, v)) : 0);
export function cleanStrategy(value = {}) {
  if (!value || typeof value !== 'object') value = {};
  const result = {
    accounts: {},
    loadouts: {},
    contract: 'none',
    modifier: 'none',
    support: {},
    archive: [],
    timelines: {},
  };
  for (const u of ['canon', 'whatif']) {
    const v = value.accounts?.[u] || {};
    result.accounts[u] = {
      spent: int(v.spent),
      contracts: Array.isArray(v.contracts)
        ? [
            ...new Set(v.contracts.filter((x) => typeof x === 'string' && /^[a-z0-9-]+$/.test(x))),
          ].slice(0, 120)
        : [],
      bonuses: int(v.bonuses),
      dispatch: {},
    };
    for (const d of dispatches)
      if ([0, 1].includes(v.dispatch?.[d.id])) result.accounts[u].dispatch[d.id] = v.dispatch[d.id];
  }
  for (const hero of [
    'plo',
    'anakin',
    'maul',
    'ahsoka',
    'obiwan',
    'padme',
    'rex',
    'ventress',
    'dooku',
    'plagueis',
  ])
    result.loadouts[hero] = Object.hasOwn(equipment, value.loadouts?.[hero])
      ? value.loadouts[hero]
      : 'none';
  if (Object.hasOwn(contracts, value.contract)) result.contract = value.contract;
  if (Object.hasOwn(modifiers, value.modifier)) result.modifier = value.modifier;
  for (let i = 0; i < 4; i++)
    result.support[i] = ['medical', 'recon', 'logistics'].includes(value.support?.[i])
      ? value.support[i]
      : 'medical';
  result.archive = Array.isArray(value.archive)
    ? [
        ...new Set(value.archive.filter((x) => typeof x === 'string' && /^[a-z0-9-]+$/.test(x))),
      ].slice(0, 120)
    : [];
  for (const [id, frames] of Object.entries(value.timelines || {}).slice(0, 120))
    if (/^[a-z0-9-]+$/.test(id) && Array.isArray(frames))
      result.timelines[id] = frames
        .slice(0, 180)
        .filter((f) => Array.isArray(f) && f.length === 5 && f.every(Number.isFinite))
        .map(([t, x, y, h, k]) => [
          int(Math.round(t), 1200),
          int(Math.round(x), 900),
          int(Math.round(y), 560),
          int(Math.round(h), 100),
          int(Math.round(k), 500),
        ]);
  return result;
}
export function balance(p, hero, chapters) {
  const u = universeFor(hero),
    a = p.strategy.accounts[u];
  const count = p.completed.filter(
    (id) => universeFor(chapters.find((c) => c.id === id)?.hero) === u
  ).length;
  const mail = dispatches.reduce((sum, d) => sum + (d.choices[a.dispatch[d.id]]?.reward || 0), 0);
  return Math.max(0, 40 + count * 25 + a.contracts.length * 15 + a.bonuses + mail - a.spent);
}
export function resolveDispatch(p, id, choice, chapters) {
  const d = dispatches.find((d) => d.id === id),
    u = universeFor(p.hero),
    a = p.strategy.accounts[u];
  const count = p.completed.filter(
    (id) => universeFor(chapters.find((c) => c.id === id)?.hero) === u
  ).length;
  if (!d || !d.choices[choice] || count < d.at || Object.hasOwn(a.dispatch, id) || !p.resolve)
    return false;
  a.dispatch[id] = choice;
  return true;
}
export function hasBenefit(p, hero, benefit) {
  const a = p.strategy.accounts[universeFor(hero)];
  return dispatches.some((d) => d.choices[a.dispatch[d.id]]?.benefit === benefit);
}
export function canEquip(p, hero, m) {
  return m.mode !== 'minigame' && m.mode !== 'special' && m.mode !== 'operation';
}
export function applyDeployment(p, s, m, chapters) {
  s.timeline = [[0, Math.round(s.x || 0), Math.round(s.y || 0), 100, 0]];
  s.timelineClock = 0;
  s.contract = p.strategy.contract;
  s.modifier = p.strategy.modifier;
  s.deadlineScale = s.modifier === 'urgency' ? 0.8 : 1;
  if (s.practice) {
    s.contract = 'none';
    s.modifier = 'none';
    s.deadlineScale = 1;
    return;
  }
  const id = canEquip(p, s.heroId, m) ? p.strategy.loadouts[s.heroId] || 'none' : 'none',
    e = equipment[id];
  s.equipmentId =
    balance(p, s.heroId, chapters) >= e.cost && !(id === 'scanner' && s.kind === 'flight')
      ? id
      : 'none';
  if (s.equipmentId !== id)
    s.equipmentNote =
      'Selected equipment could not be issued: insufficient supplies, or survey gear on a flight. No equipment charge.';
  s.equipmentCost = equipment[s.equipmentId].cost;
  if (s.equipmentId === 'plating') {
    const extra = hasBenefit(p, s.heroId, 'armor') ? 45 : 30;
    s.hp += extra;
    s.maxHp += extra;
  }
  if (s.equipmentId === 'scanner') s.scanTime = hasBenefit(p, s.heroId, 'cipher') ? 60 : 30;
  s.patchStrength = hasBenefit(p, s.heroId, 'clinic') ? 60 : 45;
  const sector = sectorFor(m),
    count = p.completed.filter((id) => {
      const c = chapters.find((c) => c.id === id);
      return c && sectorFor(c) === sector;
    }).length;
  s.sectorSupport =
    count >= 2 && (!s.kind || s.kind === 'flight') ? p.strategy.support[sector] : null;
  if (s.sectorSupport === 'medical' && canEquip(p, s.heroId, m)) {
    s.hp += 10;
    s.maxHp += 10;
  }
  if (s.sectorSupport === 'logistics') s.reinforcementScale = (s.reinforcementScale || 1) * 1.15;
  if (!s.kind && s.modifier === 'scarcity')
    for (const station of s.medStations) station.used = true;
  if (s.kind || !m.stealth) if (s.contract === 'clean') s.contract = 'none';
  if (s.kind && s.contract === 'intel') s.contract = 'none';
  if ((s.kind || m.mode === 'duel') && ['elite', 'scarcity'].includes(s.modifier))
    s.modifier = 'none';
}
export function consumeEquipment(p, s) {
  if (s.equipmentConsumed || s.practice) return;
  s.equipmentConsumed = true;
  p.strategy.accounts[universeFor(s.heroId)].spent += s.equipmentCost || 0;
}
function deploymentFrame(s) {
  // A result may omit telemetry. Do not invent a health sample or serialize NaN as null.
  if (!Number.isFinite(s.hp) || !Number.isFinite(s.maxHp) || s.maxHp <= 0) return null;
  const bounded = (n, max) => (Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0);
  return [
    bounded(s.time, 1200),
    bounded(s.x, 900),
    bounded(s.y, 560),
    bounded((s.hp / s.maxHp) * 100, 100),
    bounded(s.kills, 500),
  ];
}
export function stepDeployment(s, dt) {
  if (s.equipmentId === 'battery') s.force = Math.min(100, s.force + dt * 1.5);
  if (s.sectorSupport === 'recon' && !s.kind) s.scanTime = Math.max(s.scanTime || 0, 2);
  if (s.equipmentId === 'trauma' && !s.patchUsed && s.hp > 0 && s.hp < s.maxHp * 0.3) {
    s.patchUsed = true;
    s.hp = Math.min(s.maxHp, s.hp + s.patchStrength);
    s.events.push('heal');
  }
  s.timelineClock = (s.timelineClock || 0) + dt;
  if (s.timelineClock >= 2) {
    s.timelineClock = 0;
    s.timeline ??= [];
    const frame = deploymentFrame(s);
    if (s.timeline.length < 180 && frame) s.timeline.push(frame);
  }
}
export function settleDeployment(p, s, m, deadline) {
  const a = p.strategy.accounts[universeFor(s.heroId)],
    contract = s.contract;
  const met =
    contract === 'careful'
      ? s.hp >= s.maxHp * 0.6
      : contract === 'swift'
        ? s.time < deadline * 0.65
        : contract === 'clean'
          ? !s.alarm
          : contract === 'intel'
            ? s.intelFound > 0
            : false;
  if (met && !a.contracts.includes(m.id)) {
    a.contracts.push(m.id);
    s.contractAward = 15;
  }
  const bonus =
    (s.modifier && s.modifier !== 'none' ? 10 : 0) +
    (s.woundedRescued ? 10 : 0) +
    (s.dialogueReward || 0);
  a.bonuses += bonus;
  s.suppliesAward = 25 + (s.contractAward || 0) + bonus;
  const frames = Array.isArray(s.timeline)
    ? s.timeline.filter(
        (frame) => Array.isArray(frame) && frame.length === 5 && frame.every(Number.isFinite)
      )
    : [];
  const frame = deploymentFrame(s);
  if (frame) frames.push(frame);
  p.strategy.timelines[m.id] = frames.slice(-180);
  if (s.relicCollected && !p.strategy.archive.includes(s.relicId))
    p.strategy.archive.push(s.relicId);
}
export function deploymentDeadline(base, m, scale = 1) {
  const floor =
    m.mode === 'holdout' || m.survivalDuel
      ? 50
      : m.mode === 'flight' && m.flightGoal === 'escort'
        ? 65
        : 0;
  return Math.max(floor, Math.round(base * scale));
}
