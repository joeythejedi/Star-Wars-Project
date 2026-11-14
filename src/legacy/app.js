import { hasUnlimitedLives, campaignLifeLabel } from '../story/campaign.js';
import { missionThumb, installArtworkViewer, installImageFallbacks } from '../ui/image-ui.js';
installImageFallbacks();
installArtworkViewer();
import { locationGallery } from '../ui/location-art.js';
import { portraitFor, portraitAlt } from '../ui/portraits.js';
import { reportText } from '../ui/field-guide.js';
import { commendations } from '../story/commendations.js';
import {
  heroes,
  chapters,
  cleanProgress,
  storyConsequences,
  getMission,
  getDifficulty,
} from '../story/campaign.js';
const $ = (id) => document.getElementById(id);
function showView(view) {
  for (const name of ['campaign', 'journal', 'codex']) {
    $(`${name}-view`).hidden = name !== view;
    $(`${name}-tab`).classList.toggle('nav-active', name === view);
    $(`${name}-tab`).setAttribute('aria-current', name === view ? 'page' : 'false');
  }
  document.dispatchEvent(new CustomEvent('outer-rim-view', { detail: view }));
}
$('campaign-tab').onclick = () => showView('campaign');
$('journal-tab').onclick = () => {
  renderJournal();
  showView('journal');
};
$('codex-tab').onclick = () => showView('codex');
$('help-button').onclick = () => $('campaign-guide').showModal();
function tick() {
  $('clock').textContent = new Date().toISOString().slice(11, 19) + ' UTC';
}
tick();
setInterval(tick, 1000);
const entries = [
  {
    id: 'grievous',
    label: 'CANON-INSPIRED / SEPARATIST COMMAND',
    name: 'General Grievous',
    subtitle: 'The cyborg general',
    copy: 'Six 3D chapters follow original Separatist encounters on Geonosis, Naboo, Kamino, Malastare, Kashyyyk and Utapau. Four separately animated lightsabers support close combat. E activates six seconds of invulnerable spinning defense. Grievous has no Force-assisted double jump. His established death at Obi-Wan’s hands on Utapau remains permanent.',
    source:
      'The Clone Wars · ARC Troopers; Revenge of the Sith. Other playable raids are original side encounters, not claims of new canonical victories.',
  },
  {
    id: 'plo',
    label: 'CANON-INSPIRED / WOLFPACK',
    name: 'Plo Koon',
    subtitle: 'We are not expendable',
    copy: 'A nine-chapter rescue campaign follows the Wolfpack from Abregado to Plo’s final Cato Neimoidia patrol. His blue saber, placed Force shelter, ally rally and shelter extension reward holding an evacuation position. Five 3D chapters mix with rescue flight, a refugee escort and a recorder-splicing mission. His mask and goggles support his Kel Dor physiology. A successful patrol cannot prevent his death during Order 66.',
    source:
      'Rising Malevolence; The Lost One; Revenge of the Sith. The supply, relief and local rescue encounters are original side stories; they do not replace established episodes.',
  },
  {
    id: 'rex',
    label: 'CANON-INSPIRED / 501ST LEGION',
    name: 'Captain Rex',
    subtitle: 'A good soldier chooses',
    copy: 'Rex’s six core chapters and a droid-splicing side mission follow original side encounters around Christophsis, Rishi, Saleucami, Umbara, Fives’s warning and Anaxes. He uses dual DC-17 pistols, equipment-powered squad cover fire and a field medkit. Hevy, Waxer and Fives remain dead after their established losses; Echo’s rescue and decision to join the Bad Batch remain intact.',
    source:
      'The Clone Wars film; Rookies; The Deserter; Umbara arc; Orders; The Bad Batch arc. The local mission layouts and support mechanics are original gameplay.',
  },
  {
    id: 'obiwan',
    label: 'CANON-INSPIRED / JEDI MASTER',
    name: 'Obi-Wan Kenobi',
    subtitle: 'Patience becomes an opening',
    copy: 'A defensive campaign from Ryloth to Utapau and the final Mustafar confrontation. Blocks prime saber ripostes and guard drains less Force. The missions keep Even Piell’s death, Satine’s murder and Grievous’s eventual blaster defeat in their established places. A disarmed Mandalore passage uses Force and debris.',
    source:
      'Innocents of Ryloth; Landing at Point Rain; The Citadel arc; The Lawless; Revenge of the Sith. Auxiliary routes and objective layouts are invented.',
  },
  {
    id: 'dooku',
    label: 'CANON-INSPIRED / SEPARATIST PERSPECTIVE',
    name: 'Count Dooku',
    subtitle: 'A precision that cannot save him',
    copy: 'Dooku uses a narrow, longer-reaching saber strike and a forward lightning ability. His story includes Serenno, captivity on Florrum, the betrayal of Ventress, the Pyke investigation and the Invisible Hand. The final gameplay phase ends in his established death at Anakin’s hands; a successful phase does not create an alternate escape.',
    source:
      'Dooku Captured; The Gungan General; Nightsisters; The Lost One; Revenge of the Sith. Serenno and local control encounters are original side stories.',
  },
  {
    id: 'ventress',
    label: 'CANON-INSPIRED / INDEPENDENT HUNTER',
    name: 'Asajj Ventress',
    subtitle: 'No one’s apprentice',
    copy: 'Ventress uses paired sabers and a dash that restores vitality when it hits opponents. Five core chapters and a droid-splicing side mission cover her survival after Dooku’s betrayal, the devastation of Dathomir, Quarzite and independent work culminating in assistance to Ahsoka. Local victories do not prevent the Nightsister massacre or undo Ahsoka’s choice to leave the Order.',
    source:
      'Nightsisters; Massacre; Bounty; To Catch a Jedi. The refuge beacon, freight workers, ledger and courier encounters are original supporting gameplay.',
  },
  {
    id: 'padme',
    label: 'CANON-INSPIRED / REPUBLIC SENATOR',
    name: 'Padmé Amidala',
    subtitle: 'Courage without the Force',
    copy: 'Padmé investigates corruption, pursues peace, and faces threats that cannot be solved by a Jedi’s blade. Her campaign draws from Senate Spy, Hostage Crisis, and Heroes on Both Sides. She uses a blaster and gadgets, never a lightsaber or Force abilities. These missions take place before her fixed death in Revenge of the Sith.',
    source:
      'The Clone Wars: Senate Spy (S2 E4); Hostage Crisis (S1 E22); Heroes on Both Sides (S3 E10). The local terminal, escort, and extraction encounters are original fan gameplay around the episode events.',
  },
  {
    id: 'ahsoka',
    label: 'CANON-INSPIRED / THE INDEPENDENT PATH',
    name: 'Ahsoka Tano',
    subtitle: 'More than a Jedi’s apprentice',
    copy: 'Ahsoka serves as Anakin’s Padawan, survives captivity on Wasskah, leaves the Jedi Order after being cleared of the Temple bombing, and later returns to help on Mandalore. Her own path follows those episodes through the rescue of Rex during Order 66. Her decision to leave the Order is not reset between chapters.',
    source:
      'Defenders of Peace; Padawan Lost / Wookiee Hunt; To Catch a Jedi / The Wrong Jedi; Old Friends Not Forgotten; Shattered.',
  },
  {
    id: 'plagueis',
    label: 'WHAT IF? / SEPARATE INVENTED UNIVERSE',
    name: 'Darth Plagueis',
    subtitle: 'What if the master survived?',
    copy: 'This campaign imagines that Plagueis survived Sidious’s betrayal and lived into the Clone Wars. That is an alternate-history premise, not current canon. The vault, foundry, confrontation, and vitality-siphon ability are invented for this game. His events never change a death or outcome in the canon-based paths.',
    source:
      'The rivalry is informed by Palpatine’s account in Revenge of the Sith. This is not an episode adaptation or a retelling of the Legends novel Darth Plagueis. The campaign’s events and powers are original What If? fiction.',
  },
  {
    id: 'anakin',
    label: 'THE REPUBLIC',
    name: 'Anakin Skywalker',
    subtitle: 'From Padawan to general',
    copy: 'Anakin begins the Clone Wars as Obi-Wan Kenobi’s Padawan. Knighted during the war, he becomes a Jedi General and leads the 501st Legion alongside Captain Rex. Ahsoka Tano becomes his Padawan. His campaign follows selected battlefronts from Geonosis through his duel with Dooku in Revenge of the Sith.',
    source: 'Attack of the Clones; The Clone Wars film and series; Revenge of the Sith.',
  },
  {
    id: 'maul',
    label: 'THE SHADOW COLLECTIVE',
    name: 'Maul',
    subtitle: 'A return late in the war',
    copy: 'Believed dead after Naboo, Maul survives on Lotho Minor until Savage Opress finds him. Mother Talzin restores him on Dathomir. He later builds the Shadow Collective, seizes Mandalore, and suffers defeat at Sidious’s hands. At the end of the war, Ahsoka defeats and captures him during the Siege of Mandalore. His campaign starts only after his return.',
    source:
      'The Clone Wars: Brothers; Revenge; Revival; Eminence–The Lawless; The Phantom Apprentice. The events between his captivity and return to Mandalore are covered in Darth Maul—Son of Dathomir.',
  },
];
$('codex-view').innerHTML =
  `<section class="codex-intro"><p class="eyebrow">CONTEXT / CHARACTERS / CONTINUITY</p><h1>The Holocron.</h1><p>Canon-inspired chronicles and a separate What If? universe. A guide to where our original encounters fit—and where they stop.</p></section><div class="lore-grid">${entries.map((entry) => `<article class="lore-card"><button type="button" class="portrait-art" data-open-art="${entry.name}" aria-label="View ${entry.name} portrait"><img src="${portraitFor(entry.id)}" alt="${portraitAlt(entry.id, entry.name)}"><span>View portrait ↗</span></button><div><p class="eyebrow">${entry.label}</p><h2>${entry.name}</h2><h3>${entry.subtitle}</h3><p>${entry.copy}</p><details><summary>Source context</summary><p>${entry.source}</p></details></div></article>`).join('')}</div>${locationGallery()}<section class="continuity-note portrait-credits"><p class="eyebrow">PORTRAIT SOURCES</p><p>Film portraits, live-action promotional images and credited community illustrations cover all eleven heroes, including a live-action Plo Koon portrait. Sources include the public <a href="https://github.com/agdnicholson/starwars-characters">Star Wars Characters collection</a>, the Ahsoka image collection and SWCCG Players Committee card imagery. Star Wars imagery © its respective owners, including Lucasfilm/Disney. No open image licence was established. <a href="assets/portraits/CREDITS.md">Image credits</a> · <a href="assets/portraits/sources.json">Exact sources</a>. Ventress artwork is credited to Adam Fisher; Plagueis artwork to Merton Antal. <a href="assets/locations/CREDITS.md">Landscape credits</a>.</p></section><section class="continuity-note"><p class="eyebrow">HOW TO READ THIS CAMPAIGN</p><h2>Small battles. Established history.</h2><p>The Clone Wars run from 22 to 19 BBY, between Attack of the Clones and Revenge of the Sith. This game’s combat encounters, enemy statistics, dialogue, and training system are original fan creations. The surrounding events follow the films and The Clone Wars series. Briefings distinguish invented side encounters from established events; winning does not rewrite the characters’ canonical fates.</p><p>The ten canon-inspired characters have separate paths, enemies, and starting points. Maul does not join Anakin at Geonosis. Plagueis is playable only in a clearly labeled, invented What If? universe in which he survived. That universe cannot rewrite the canon record. The Rebel-era mission console has been retired from this version. Cleared missions cannot be replayed; named deaths are retained in the campaign record.</p></section>`;

let journalProgress = cleanProgress(null);
try {
  journalProgress = cleanProgress(JSON.parse(localStorage.getItem('outer-rim-campaign-v2')));
} catch {
  /* Storage may be restricted. */
}
document.addEventListener('outer-rim-progress', (event) => {
  journalProgress = cleanProgress(event.detail);
  if (!$('journal-view').hidden) renderJournal();
});
function renderJournal() {
  const progress = journalProgress,
    facts = storyConsequences(progress);
  $('journal-view').innerHTML =
    `<section class="codex-intro"><p class="eyebrow">PERMANENT RECORD / ${progress.resolve === 0 ? 'CAMPAIGN LOST' : progress.epilogue ? 'CHRONICLE SEALED' : 'CAMPAIGN ACTIVE'}</p><h1>The war remembers.</h1><p>${progress.completed.length} chapters cleared. ${progress.failures.length} missions lost. ${campaignLifeLabel(progress)} · ${getDifficulty(progress.difficulty).name} difficulty. These are records of past events, not replayable missions.</p></section><div class="journal-paths">${heroes.map((hero) => `<section class="journal-path"><div class="journal-hero"><img src="${portraitFor(hero.id)}" alt=""><div><p class="eyebrow">${hero.title}</p><h2>${hero.name}</h2></div></div><div class="journal-entries" id="journal-${hero.id}"></div></section>`).join('')}</div><section class="operation-records"><p class="eyebrow">ADVENTURES / SAVED CHECKPOINTS</p>${
      Object.entries(progress.operations || {})
        .map(
          ([id, r]) =>
            `<article><h3>${getMission(id).title}</h3><p>${r.failed ? 'OPERATION FAILED' : r.finished ? 'OPERATION COMPLETE' : `CHECKPOINT ${r.stage + 1} / ${getMission(id).stages.length}`} · ${r.choice ? getMission(id).choices[r.choice].name : 'No permanent choice yet'}</p><p>${r.survivors.length ? 'Survivors: ' + r.survivors.join(', ') : ''}${r.casualties?.length ? ' · Permanent losses: ' + r.casualties.join(', ') : ''}</p></article>`
        )
        .join('') || '<p>No operation checkpoints yet.</p>'
    }</section><section class="journal-losses"><p class="eyebrow">THE COST OF FAILURE</p><div id="journal-losses"></div></section><section class="continuity-note"><p class="eyebrow">ESTABLISHED CONSEQUENCES</p><div id="journal-facts"></div></section>`;
  for (const hero of heroes) {
    const entries = chapters.filter((c) => c.hero === hero.id && progress.completed.includes(c.id));
    if (!entries.length) {
      const p = document.createElement('p');
      p.className = 'journal-empty';
      p.textContent = 'No completed chapters in this path yet.';
      $(`journal-${hero.id}`).append(p);
    }
    for (const chapter of entries) {
      const article = document.createElement('article');
      article.innerHTML =
        missionThumb(chapter, 'journal-chapter-image') +
        '<p class="eyebrow"></p><h3></h3><p class="journal-story"></p>';
      article.querySelector('.eyebrow').textContent = `${chapter.location} / ${chapter.era}`;
      article.querySelector('h3').textContent = chapter.title;
      const approach = progress.approaches[chapter.id],
        mission = getMission(chapter.id, approach?.routeId);
      article.querySelector('.journal-story').textContent = [
        approach?.assisted ? 'Accessibility assists were active.' : '',
        approach?.woundedRescued ? 'An unnamed wounded trooper was evacuated.' : '',
        approach?.routeId === 'moving-shuttle' && approach?.dialogueChoice === 'route'
          ? 'The cargo manifest was surrendered for a twelve-second local ceasefire.'
          : approach?.dialogueChoice
            ? 'Local contact choice: ' +
              (approach.dialogueChoice === 'shelter' ? 'treatment shelter.' : 'service route.')
            : '',
        approach?.rescued ? `${approach.rescued} people escorted to safety.` : '',
        approach?.integrity ? `Protected objective integrity: ${approach.integrity}.` : '',
        approach?.deflections ? `${approach.deflections} aimed bolts returned.` : '',
        approach
          ? `Approach: ${mission.routeName}. ${mission.routeOutcome} ${mission.stealth ? (approach.alarm ? 'Alarm raised.' : 'No alarm raised.') : ''}`
          : '',
        chapter.victory,
      ]
        .filter(Boolean)
        .join(' ');
      if (approach?.report) {
        const metrics = document.createElement('p');
        metrics.className = 'mission-metrics';
        metrics.textContent = reportText(approach.report);
        article.append(metrics);
      }
      if (approach?.commendations?.length) {
        const badges = document.createElement('p');
        badges.className = 'commendation-badges';
        badges.textContent = approach.commendations
          .map((id) => '✦ ' + commendations[id].name)
          .join(' · ');
        article.append(badges);
      }
      $(`journal-${hero.id}`).append(article);
    }
  }
  if (!progress.failures.length)
    $('journal-losses').textContent = hasUnlimitedLives(progress.difficulty)
      ? 'No missions lost. Story mode has unlimited lives.'
      : 'No missions lost. Guard your remaining lives.';
  progress.failures.forEach((failure, index) => {
    const chapter = chapters.find((c) => c.id === failure.chapterId),
      p = document.createElement('p');
    p.textContent = `Loss ${index + 1}: ${chapter.title} — ${failure.reason === 'deadline' ? 'the deadline expired' : failure.reason === 'withdrawal' ? 'the deployed mission was abandoned' : failure.reason === 'objective' ? 'the protected objective was lost' : 'your champion was overwhelmed'}. ${hasUnlimitedLives(progress.difficulty) ? 'Unlimited lives; no campaign life lost.' : 'One campaign life lost.'}`;
    p.insertAdjacentHTML('afterbegin', missionThumb(chapter, 'loss-image'));
    $('journal-losses').append(p);
  });
  if (!facts.length)
    $('journal-facts').textContent =
      'Major canonical consequences will be recorded as the story advances.';
  for (const fact of facts) {
    const p = document.createElement('p'),
      strong = document.createElement('strong');
    strong.textContent = `${fact.universe === 'plagueis-what-if' ? '[PLAGUEIS WHAT IF?] ' : '[CANON] '}${fact.name}: ${fact.status}. `;
    p.append(strong, document.createTextNode(fact.detail));
    $('journal-facts').append(p);
  }
}
