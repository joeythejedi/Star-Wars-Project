// Only narration drives physical events. A spoken prediction must not change the set.
export const effects = [
  'Automatic',
  'Normal',
  'Alarm',
  'Blackout',
  'Power restored',
  'Impact',
  'Hologram',
  'End hologram',
];
const objects = [
  ['Datapad', /\b(?:data[ -]?pad|tablet)\b/i],
  ['Crystal', /\b(?:crystal|gemstone)\b/i],
  ['Canister', /\b(?:canister|capsule|vial)\b/i],
];
const pickup =
  /\b(?:picked up|picks up|took|takes|grabbed|lifted|retrieved|collected|pulled out|held|holds|carried|clutched|examined|inspected|studied|read)\b/i;
const pass = /\b(?:gave|gives|handed|hands|passed|passes|offered|tossed|threw)\b/i;
const put =
  /\b(?:put|puts|placed|places|set|sets|laid|left)\b.*\b(?:table|counter|desk|console|bench)\b/i;
const cues = [
  [
    'End hologram',
    /\b(?:hologram|projection|holo[ -]?map)\b.{0,25}\b(?:faded|vanished|disappeared|shut down|went dark|dissolved)\b|\b(?:deactivated|switched off|shut off)\b.*\b(?:hologram|projection|holo[ -]?map)\b/i,
  ],
  [
    'Hologram',
    /\b(?:hologram|holo[ -]?map|holographic (?:map|projection|globe|display)|star map)\b/i,
  ],
  [
    'Power restored',
    /\b(?:power|lights?|electricity) (?:came back|came on|returned|flickered on|was restored|were restored)|\b(?:restored (?:the )?power|all clear|alarms? (?:stopped|fell silent)|turned (?:the )?lights on)\b/i,
  ],
  [
    'Blackout',
    /\b(?:blackout|power (?:cut out|failed|died|went out)|lights? (?:went out|shut off|died|went dark)|plunged into darkness|(?:switched|turned) (?:the )?lights off)\b/i,
  ],
  [
    'Alarm',
    /\b(?:red alert|alarms? (?:rang|sounded|blared|wailed|went off)|sirens? (?:wailed|sounded|blared)|emergency lights?|warning lights?)\b/i,
  ],
  [
    'Impact',
    /\b(?:explosion|exploded|detonated|erupted in sparks|sparks (?:flew|showered|rained|erupted)|blast shook|impact shook)\b/i,
  ],
];
export function effectIn(text) {
  return cues.find(([, rule]) => rule.test(text))?.[0];
}
export function propIn(text) {
  return objects.find(([, rule]) => rule.test(text))?.[0];
}
export function nextEffect(previous, shot, text) {
  const effect = shot.effect && shot.effect !== 'Automatic' ? shot.effect : effectIn(text);
  const before = previous?.light || 'Normal';
  const light =
    effect === 'Alarm' || effect === 'Blackout'
      ? effect
      : effect === 'Power restored' || effect === 'Normal'
        ? 'Normal'
        : before;
  const projected =
    effect === 'Hologram' ||
    (previous?.projected && !['Normal', 'End hologram', 'Blackout'].includes(effect));
  return { effect, before, light, projected: !!projected, wasProjected: !!previous?.projected };
}
export function nextProp(previous, shot, text) {
  if (shot.prop === 'None') return null;
  const mentioned = propIn(text);
  const kind = shot.prop || mentioned || previous?.kind;
  if (!kind) return null;
  const same = kind === previous?.kind;
  let holder = same ? previous.holder : shot.actor;
  let from = holder;
  if (!shot.prop && !shot.holder) {
    if (!mentioned && !/\bit\b/i.test(text))
      return previous && { ...previous, from: previous.holder };
    if (put.test(text)) holder = '@table';
    else if (pass.test(text) && shot.others?.length === 1) {
      from = shot.actor;
      holder = shot.others[0];
    } else if (pickup.test(text)) {
      holder = shot.actor;
      if (/\bfrom (?:the |a )?(?:table|counter|desk|console|bench)\b/i.test(text)) from = '@table';
    } else if (
      /\b(?:on|atop|rested on) (?:the |a )?(?:table|counter|desk|console|bench)\b/i.test(text)
    )
      from = holder = '@table';
    else if (!same) return previous && { ...previous, from: previous.holder };
    else if (!mentioned) return { ...previous, from: previous.holder };
  }
  holder = shot.holder || holder;
  return holder ? { kind, holder, from: from || holder } : null;
}
