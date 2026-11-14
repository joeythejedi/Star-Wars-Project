import { huntById } from '../modes/trails/hunt-content.js';
export const storyTrails = [
  {
    id: 'story-hunter-ravine',
    hero: 'hunter',
    side: 'light',
    contract: 'vanqor-gundark',
    title: 'Brothers beyond the claw marks',
    finish: 'rescue',
    person: 'Stranded clone scout',
    briefing:
      'Follow a gundark’s trail to a missing scout. Read three fresh signs, free the pinned clone, then extract. Avoid provoking background wildlife.',
    findings: [
      'Fresh handprints cross a clone patrol’s boot tracks.',
      'A broken branch conceals a torn Republic harness.',
      'The scout beacon is still transmitting. Free the trapped survivor.',
    ],
  },
  {
    id: 'story-barriss-sled',
    hero: 'barriss',
    side: 'light',
    contract: 'hoth-wampa',
    title: 'A pulse beneath the snow',
    finish: 'medical',
    person: 'Injured survey medic',
    briefing:
      'Follow tracks along an abandoned sled route. Find the injured medic and stabilise them with F or your own medical E, then extract. This is an earlier wartime field archive.',
    findings: [
      'The tracks pass a scattered survey party’s sled marks.',
      'Bloodied insulation suggests a survivor, not an abandoned camp.',
      'The medic is alive. Stabilise them before signalling recovery.',
    ],
  },
  {
    id: 'story-bossk-basin',
    hero: 'bossk',
    side: 'dark',
    contract: 'tatooine-krayt',
    title: 'The poacher’s false trail',
    finish: 'bounty',
    person: 'Poacher captain',
    briefing:
      'Follow dragon furrows and a missing shipment’s trail. Find the poacher hiding behind the wildlife scare, defeat the captain, then extract with the evidence. The dragon is not your target.',
    findings: [
      'A cargo sledge follows the dragon furrows.',
      'The shed scale was moved to conceal boot marks.',
      'The tracks end at the poacher’s hideout. Defeat the captain.',
    ],
  },
];
export const storyTrailFor = (id) => storyTrails.find((t) => t.id === id) || null;
export const storyTrailChapters = storyTrails.map((t) => {
  const h = huntById(t.contract);
  return {
    id: t.id,
    hero: t.hero,
    storyField: true,
    optional: true,
    act: 'FIELD ARCHIVE',
    title: t.title,
    location: h.planet,
    era: 'Clone Wars · Earlier original field assignment',
    mode: 'recovery',
    reward: 3,
    health: 100,
    attack: 13,
    count: 0,
    deadline: 0,
    difficulty: 2,
    backdrop: 'forest',
    enemy: t.finish === 'bounty' ? 'Poacher security detail' : 'Hostile search patrol',
    briefing: t.briefing,
    victory:
      t.finish === 'medical'
        ? 'The medic is stable. The recovery team follows your signal through the snow.'
        : t.finish === 'bounty'
          ? 'The captain is defeated. The recovered shipment exposes the poaching route.'
          : 'The scout is free. His recovered patrol beacon guides the rescue team home.',
    deployment: {
      planet: h.world,
      mode: 'recovery',
      label:
        t.finish === 'bounty'
          ? 'Track the poacher and recover the evidence'
          : t.finish === 'medical'
            ? 'Find and stabilise the missing medic'
            : 'Find and free the missing scout',
      briefing: t.briefing,
      seconds: 2.5,
      deadline: 0,
      foes: t.finish === 'bounty' ? ['security', 'sniper'] : ['droid', 'commando'],
      enemyFaction: t.finish === 'bounty' ? 'independent' : 'separatist',
    },
  };
});
export const storyTrailEntries = (side) =>
  storyTrails
    .filter((t) => t.side === side)
    .map((t) => ({
      chapter: t.id,
      year: 'RECOVERED FIELD ARCHIVE · EARLIER CLONE WARS',
      title: t.title,
      text: t.briefing,
      next: 'Continue through the recovered field assignments.',
    }));
export function storyTrailContract(id) {
  const t = storyTrailFor(id);
  if (!t) return null;
  const h = huntById(t.contract);
  return {
    ...h,
    clues: [...h.clues.slice(0, 2), t.finish === 'bounty' ? 'Poacher hideout' : t.person],
    findings: t.findings,
  };
}
