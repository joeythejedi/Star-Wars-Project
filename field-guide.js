export const enemyGuide = {
  spider: {
    name: 'Dwarf spider droid',
    counter:
      'Its beam locks before firing. Step sideways or interrupt the charge; cover stops the beam.',
  },
  mortar: {
    name: 'B1 mortar team',
    counter:
      'Three shells land across a marked area. Leave the entire targeting zone before the salvo.',
  },
  magnaguard: {
    name: 'MagnaGuard',
    counter:
      'Its electrostaff guard punishes light strikes. Use G, a disarm or Force to break the counter stance.',
  },
  gunner: {
    name: 'Line gunner',
    counter: 'Use cover, block aimed shots, or close during recovery.',
  },
  melee: { name: 'Staff fighter', counter: 'Leave its warning circle; punish the missed swing.' },
  heavy: { name: 'Armored heavy', counter: 'Heavy attacks, Force and EMPs break its guard.' },
  sniper: {
    name: 'Sniper',
    counter: 'Its line locks before firing. Sidestep after the aim settles.',
  },
  grenadier: {
    name: 'Grenadier',
    counter: 'Leave the marked blast circle; pressure its long cooldown.',
  },
  jetpack: {
    name: 'Jetpack fighter',
    counter: 'Track its lateral repositioning and avoid chasing directly.',
  },
  droideka: {
    name: 'Droideka',
    counter: 'EMP or a guard-breaking heavy attack interrupts its shield.',
  },
  commando: {
    name: 'Commando droid',
    counter: 'Watch flanks and the three-shot burst. Crouch before it sees you.',
  },
  repair: {
    name: 'Repair droid',
    counter: 'Remove this unit first to stop it healing nearby droids.',
  },
  disruptor: {
    name: 'Ion disruptor',
    counter: 'Guard or dodge ion rounds. Hits drain energy and jam abilities.',
  },
  commander: {
    name: 'Command unit',
    counter: 'Prioritize it to slow reinforcement orders and nearby attacks.',
  },
};
export function battleReport(s) {
  const stats = s.stats || {};
  return {
    shots: Math.max(0, Math.round(stats.shots || 0)),
    hits: Math.max(0, Math.round(stats.hits || 0)),
    damageTaken: Math.max(0, Math.round(stats.damageTaken || 0)),
    heavyAttacks: Math.max(0, Math.round(stats.heavyAttacks || 0)),
    parries: Math.max(0, Math.round(stats.parries || 0)),
    intel: Math.max(0, s.intelFound || 0),
    bombs: s.sideBombs?.filter((b) => b.done).length || 0,
  };
}
export function cleanReport(r) {
  if (!r || typeof r !== 'object') return null;
  const result = {};
  for (const k of ['shots', 'hits', 'damageTaken', 'heavyAttacks', 'parries', 'intel', 'bombs'])
    result[k] = Number.isFinite(r[k]) ? Math.max(0, Math.min(100000, Math.round(r[k]))) : 0;
  return result;
}
export function reportText(r) {
  if (!r) return '';
  return `${r.shots} shots · ${r.shots ? Math.min(100, Math.round((r.hits / r.shots) * 100)) : 0}% hit rate · ${r.damageTaken} damage taken · ${r.heavyAttacks} heavy attacks · ${r.parries} guards · ${r.intel} intel · ${r.bombs} bombs disarmed`;
}
