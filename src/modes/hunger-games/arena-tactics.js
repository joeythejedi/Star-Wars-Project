// Era values are game balance choices. Affinities apply in either direction.
export const eras = {
  anakin: [
    ['Attack of the Clones', 88, { sidious: 0.04, obiwan: 0.86, padme: 0.96 }],
    ['The Clone Wars', 108, { sidious: 0.23, ahsoka: 0.96, rex: 0.95 }],
    ['Revenge of the Sith', 126, { sidious: 0.79, obiwan: 0.38, padme: 0.97 }],
  ],
  obiwan: [
    ['The Phantom Menace', 90, { quigon: 0.96 }],
    ['Attack of the Clones', 105, { anakin: 0.9 }],
    ['Revenge of the Sith', 118, { anakin: 0.67 }],
    ['Exile', 103, { vader: 0 }],
  ],
  ahsoka: [
    ['Padawan', 80, { anakin: 0.96 }],
    ['Siege of Mandalore', 105, { rex: 0.98, maul: 0.1 }],
    ['Rebels', 115, { sabine: 0.88, vader: 0 }],
  ],
  sidious: [
    ['Senator', 118, { maul: 0.88 }],
    ['Chancellor', 136, { dooku: 0.7 }],
    ['Emperor', 140, { vader: 0.8, dooku: 0 }],
  ],
  vader: [
    ['Mustafar', 123, { sidious: 0.87 }],
    ['Imperial enforcer', 132, { sidious: 0.65 }],
    ['Redemption', 111, { sidious: 0, obiwan: 0.7 }],
  ],
  yoda: [
    ['Jedi Council', 134, { mace: 0.95 }],
    ['Dagobah', 115, { obiwan: 0.96 }],
  ],
  maul: [
    ['Sith apprentice', 103, { sidious: 0.87 }],
    ['Mandalore', 113, { sidious: 0, savage: 0.95 }],
    ['Exile', 99, { sidious: 0, ahsoka: 0.36 }],
  ],
  dooku: [
    ['Jedi Master', 108, { yoda: 0.86, quigon: 0.98, sidious: 0.01 }],
    ['Separatist leader', 119, { sidious: 0.66, grievous: 0.89 }],
  ],
  rex: [
    ['Clone captain', 76, { anakin: 0.92 }],
    ['Order 66 survivor', 82, { ahsoka: 0.97 }],
    ['Rebels', 72, { sabine: 0.9 }],
  ],
  padme: [
    ['Queen', 57, { quigon: 0.93 }],
    ['Senator', 66, { anakin: 0.94, obiwan: 0.87 }],
  ],
  ventress: [
    ['Sith assassin', 94, { dooku: 0.89 }],
    ['Bounty hunter', 103, { dooku: 0, quinlan: 0.96 }],
  ],
  barriss: [
    ['Padawan', 79, { luminara: 0.96, ahsoka: 0.91 }],
    ['Fugitive', 89, { ahsoka: 0.02, luminara: 0.1 }],
  ],
  sabine: [
    ['Rebels', 74, { ahsoka: 0.65 }],
    ['Jedi apprentice', 91, { ahsoka: 0.97 }],
  ],
  bokatan: [
    ['Death Watch', 75, { vizsla: 0.97 }],
    ['Mandalore', 85, { ahsoka: 0.88, maul: 0 }],
  ],
  revan: [
    ['Sith Lord', 125, { bastila: 0.15 }],
    ['Redeemed', 129, { bastila: 0.96 }],
  ],
};

export const ratings = {
  crosshair: 72,
  sidious: 140,
  yoda: 134,
  vader: 132,
  anakin: 121,
  obiwan: 118,
  mace: 128,
  dooku: 119,
  ahsoka: 104,
  maul: 111,
  plagueis: 130,
  bane: 127,
  nihilus: 135,
  revan: 129,
  malgus: 123,
  traya: 121,
  satele: 118,
  marr: 118,
  grievous: 107,
  quigon: 101,
  shaakti: 94,
  aayla: 84,
  sifodyas: 87,
  jocasta: 69,
  kit: 96,
  plo: 103,
  commandos: 96,
  jango: 87,
  rex: 76,
  padme: 64,
};

// Defaults for familiar partners when neither era specifies a different relationship.
const partners = [
  ['anakin', 'ahsoka', 'rex'],
  ['anakin', 'padme'],
  ['anakin', 'obiwan'],
  ['obiwan', 'cody'],
  ['quigon', 'obiwan'],
  ['rex', 'fives', 'echo'],
  ['hunter', 'tech', 'wrecker', 'echo', 'crosshair'],
  ['plo', 'wolffe'],
  ['maul', 'savage'],
  ['luminara', 'barriss'],
  ['revan', 'bastila', 'hk47'],
  ['bane', 'zannah'],
  ['sidious', 'vader'],
  ['dooku', 'grievous'],
  ['talzin', 'ventress'],
  ['mace', 'depa'],
];
export function allianceChance(a, b) {
  const preference = (t) => eras[t.heroId]?.find(([name]) => name === t.era)?.[2];
  const preferences = [preference(a)?.[b.heroId], preference(b)?.[a.heroId]].filter(
    Number.isFinite
  );
  if (preferences.length) return Math.min(...preferences);
  if (
    a.heroId !== b.heroId &&
    partners.some((group) => group.includes(a.heroId) && group.includes(b.heroId))
  )
    return 0.9;
  return a.team !== 'independent' && a.team === b.team ? 0.7 : 0.04;
}

export function recordAlliances(state) {
  for (const t of state.tributes) {
    const peers =
      t.alive && t.alliance
        ? state.tributes
            .filter((o) => o !== t && o.alive && o.alliance === t.alliance)
            .map((o) => o.displayName)
        : [];
    const history = (t.allianceHistory ||= []);
    const last = history.at(-1);
    if (last && last.end == null) {
      if (last.id === t.alliance && last.members.join() === peers.join()) continue;
      last.end = state.round;
    }
    if (peers.length) history.push({ id: t.alliance, members: peers, start: state.round });
    else t.alliance = null;
  }
}

export const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function hungerGamesSectionForPosition(x, z, radius = 56) {
  const index = (v) =>
    Math.max(0, Math.min(2, Math.floor((((Number(v) || 0) + radius) * 3) / (2 * radius))));
  return index(z) * 3 + index(x) + 1;
}
export const sectionOf = (t) => hungerGamesSectionForPosition(t.x, t.z);
export function danger(state, point) {
  return state.environmentEvents?.some(
    (e) => e.expiresAtRound >= state.round && e.sections.includes(sectionOf(point))
  );
}

export function safeRoute(state, a, b) {
  const steps = Math.ceil(distanceBetween(a, b)) || 1;
  for (let i = 0; i <= steps; i++) {
    if (danger(state, { x: a.x + ((b.x - a.x) * i) / steps, z: a.z + ((b.z - a.z) * i) / steps }))
      return false;
  }
  return true;
}

export function localStep(state, actor, target, retreat = false) {
  const angle = Math.atan2(target.z - actor.z, target.x - actor.x) + (retreat ? Math.PI : 0);
  const range = Math.min(9 + actor.speed, retreat ? 16 : distanceBetween(actor, target));
  const choices = [];
  for (let i = 0; i < 16; i++) {
    const theta = angle + (i * Math.PI) / 8;
    const point = { x: actor.x + range * Math.cos(theta), z: actor.z + range * Math.sin(theta) };
    if (Math.hypot(point.x, point.z) > 53) continue;
    if (!danger(state, actor) && !safeRoute(state, actor, point)) continue;
    const score =
      (danger(state, point) ? -200 : 0) + (retreat ? 1 : -1) * distanceBetween(point, target);
    choices.push({ point, score });
  }
  return choices.sort((a, b) => b.score - a.score)[0]?.point || { x: actor.x, z: actor.z };
}

export const supplyNames = { bacta: 'Bacta spray', droids: 'Droid patrol' };
export function collectSupplies(state) {
  const finds = [];
  state.supplies = (state.supplies || []).filter((item) => {
    const actor = state.tributes
      .filter(
        (t) =>
          t.alive &&
          sectionOf(t) === item.section &&
          !danger(state, t) &&
          !item.tried?.includes(t.slot) &&
          (item.kind === 'bacta' ? t.hp < t.maxHp : !t.droids)
      )
      .sort((a, b) =>
        item.kind === 'bacta' ? a.hp / a.maxHp - b.hp / b.maxHp : b.power - a.power
      )[0];
    if (!actor) return true;
    let detail;
    const skilled =
      actor.power >= 100 ||
      [
        'tech',
        'rex',
        'echo',
        'hunter',
        'commandos',
        'sabine',
        'barriss',
        'tambor',
        'jango',
        'hk47',
        'grievous',
        'poggle',
      ].includes(actor.heroId);
    if (item.kind === 'bacta') {
      const heal = Math.min(
        actor.maxHp - actor.hp,
        Math.round(actor.maxHp * (actor.healer || skilled ? 0.42 : 0.24))
      );
      actor.hp += heal;
      actor.injured = actor.hp < actor.maxHp * 0.65;
      detail = 'uses bacta spray and recovers ' + heal + ' HP';
    } else if (skilled) {
      actor.droids = true;
      detail = 'activates a droid patrol (+15 power for the next battle)';
    } else {
      (item.tried ||= []).push(actor.slot);
      detail = 'cannot decode the patrol controls and leaves them behind';
    }
    finds.push({
      kind: 'discovery',
      participants: [actor.slot],
      text: actor.displayName + ' ' + detail + ' in section ' + item.section + '.',
    });
    return item.kind === 'droids' && !skilled;
  });
  return finds;
}
