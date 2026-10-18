import { heroes, chapters, cleanProgress, storyConsequences, getMission } from './campaign.js';
const $ = id => document.getElementById(id);
function showView(view) {
  for (const name of ['campaign', 'journal', 'codex']) {
    $(`${name}-view`).hidden = name !== view;
    $(`${name}-tab`).classList.toggle('nav-active', name === view);
    $(`${name}-tab`).setAttribute('aria-current', name === view ? 'page' : 'false');
  }
  document.dispatchEvent(new CustomEvent('outer-rim-view', { detail: view }));
}
$('campaign-tab').onclick = () => showView('campaign');
$('journal-tab').onclick = () => { renderJournal(); showView('journal'); };
$('codex-tab').onclick = () => showView('codex');
$('help-button').onclick = () => $('campaign-guide').showModal();
function tick() { $('clock').textContent = new Date().toISOString().slice(11, 19) + ' UTC'; }
tick(); setInterval(tick, 1000);
const entries = [
  { id: 'padme', label: 'CANON-INSPIRED / REPUBLIC SENATOR', name: 'Padmé Amidala', subtitle: 'Courage without the Force', copy: 'Padmé investigates corruption, pursues peace, and faces threats that cannot be solved by a Jedi’s blade. Her campaign draws from Senate Spy, Hostage Crisis, and Heroes on Both Sides. She uses a blaster and gadgets, never a lightsaber or Force abilities. These missions take place before her fixed death in Revenge of the Sith.', source: 'The Clone Wars: Senate Spy (S2 E4); Hostage Crisis (S1 E22); Heroes on Both Sides (S3 E10). The local terminal, escort, and extraction encounters are original fan gameplay around the episode events.' },
  { id: 'ahsoka', label: 'CANON-INSPIRED / THE INDEPENDENT PATH', name: 'Ahsoka Tano', subtitle: 'More than a Jedi’s apprentice', copy: 'Ahsoka serves as Anakin’s Padawan, survives captivity on Wasskah, leaves the Jedi Order after being cleared of the Temple bombing, and later returns to help on Mandalore. Her own path follows those episodes through the rescue of Rex during Order 66. Her decision to leave the Order is not reset between chapters.', source: 'Defenders of Peace; Padawan Lost / Wookiee Hunt; To Catch a Jedi / The Wrong Jedi; Old Friends Not Forgotten; Shattered.' },
  { id: 'plagueis', label: 'WHAT IF? / SEPARATE INVENTED UNIVERSE', name: 'Darth Plagueis', subtitle: 'What if the master survived?', copy: 'This campaign imagines that Plagueis survived Sidious’s betrayal and lived into the Clone Wars. That is an alternate-history premise, not current canon. The vault, foundry, confrontation, and vitality-siphon ability are invented for this game. His events never change a death or outcome in the canon-based paths.', source: 'The rivalry is informed by Palpatine’s account in Revenge of the Sith. This is not an episode adaptation or a retelling of the Legends novel Darth Plagueis. The campaign’s events and powers are original What If? fiction.' },
  { id: 'anakin', label: 'THE REPUBLIC', name: 'Anakin Skywalker', subtitle: 'From Padawan to general', copy: 'Anakin begins the Clone Wars as Obi-Wan Kenobi’s Padawan. Knighted during the war, he becomes a Jedi General and leads the 501st Legion alongside Captain Rex. Ahsoka Tano becomes his Padawan. His campaign follows selected battlefronts from Geonosis through his duel with Dooku in Revenge of the Sith.', source: 'Attack of the Clones; The Clone Wars film and series; Revenge of the Sith.' },
  { id: 'maul', label: 'THE SHADOW COLLECTIVE', name: 'Maul', subtitle: 'A return late in the war', copy: 'Believed dead after Naboo, Maul survives on Lotho Minor until Savage Opress finds him. Mother Talzin restores him on Dathomir. He later builds the Shadow Collective, seizes Mandalore, and suffers defeat at Sidious’s hands. At the end of the war, Ahsoka defeats and captures him during the Siege of Mandalore. His campaign starts only after his return.', source: 'The Clone Wars: Brothers; Revenge; Revival; Eminence–The Lawless; The Phantom Apprentice. The events between his captivity and return to Mandalore are covered in Darth Maul—Son of Dathomir.' },

];
$('codex-view').innerHTML = `<section class="codex-intro"><p class="eyebrow">CONTEXT / CHARACTERS / CONTINUITY</p><h1>The Holocron.</h1><p>Canon-inspired chronicles and a separate What If? universe. A guide to where our original encounters fit—and where they stop.</p></section><div class="lore-grid">${entries.map(entry => `<article class="lore-card"><img src="assets/${entry.id}.svg" alt="Stylized illustration of ${entry.name}"><div><p class="eyebrow">${entry.label}</p><h2>${entry.name}</h2><h3>${entry.subtitle}</h3><p>${entry.copy}</p><details><summary>Source context</summary><p>${entry.source}</p></details></div></article>`).join('')}</div><section class="continuity-note"><p class="eyebrow">HOW TO READ THIS CAMPAIGN</p><h2>Small battles. Established history.</h2><p>The Clone Wars run from 22 to 19 BBY, between Attack of the Clones and Revenge of the Sith. This game’s combat encounters, enemy statistics, dialogue, and training system are original fan creations. The surrounding events follow the films and The Clone Wars series. Briefings distinguish invented side encounters from established events; winning does not rewrite the characters’ canonical fates.</p><p>Anakin, Maul, Ahsoka, and Padmé have separate canon-inspired paths, enemies, and starting points. Maul does not join Anakin at Geonosis. Plagueis is playable only in a clearly labeled, invented What If? universe in which he survived. That universe cannot rewrite the canon record. The Rebel-era mission console has been retired from this version. Cleared missions cannot be replayed; named deaths are retained in the campaign record.</p></section>`;

let journalProgress = cleanProgress(null);
try { journalProgress = cleanProgress(JSON.parse(localStorage.getItem('outer-rim-campaign-v2'))); } catch { /* Storage may be restricted. */ }
document.addEventListener('outer-rim-progress', event => { journalProgress = cleanProgress(event.detail); if (!$('journal-view').hidden) renderJournal(); });
function renderJournal() {
 const progress = journalProgress, facts = storyConsequences(progress);
 $('journal-view').innerHTML = `<section class="codex-intro"><p class="eyebrow">PERMANENT RECORD / ${progress.resolve === 0 ? 'CAMPAIGN LOST' : progress.epilogue ? 'CHRONICLE SEALED' : 'CAMPAIGN ACTIVE'}</p><h1>The war remembers.</h1><p>${progress.completed.length} chapters cleared. ${progress.failures.length} missions lost. ${progress.resolve} campaign lives remain. These are records of past events, not replayable missions.</p></section><div class="journal-paths">${heroes.map(hero => `<section class="journal-path"><div class="journal-hero"><img src="assets/${hero.id}.svg" alt=""><div><p class="eyebrow">${hero.title}</p><h2>${hero.name}</h2></div></div><div class="journal-entries" id="journal-${hero.id}"></div></section>`).join('')}</div><section class="journal-losses"><p class="eyebrow">THE COST OF FAILURE</p><div id="journal-losses"></div></section><section class="continuity-note"><p class="eyebrow">ESTABLISHED CONSEQUENCES</p><div id="journal-facts"></div></section>`;
 for (const hero of heroes) {
  const entries = chapters.filter(c => c.hero === hero.id && progress.completed.includes(c.id));
  if (!entries.length) { const p = document.createElement('p'); p.className = 'journal-empty'; p.textContent = 'No completed chapters in this path yet.'; $(`journal-${hero.id}`).append(p); }
  for (const chapter of entries) {
   const article = document.createElement('article'); article.innerHTML = '<p class="eyebrow"></p><h3></h3><p class="journal-story"></p>';
   article.querySelector('.eyebrow').textContent = `${chapter.location} / ${chapter.era}`;
   article.querySelector('h3').textContent = chapter.title;
   const approach = progress.approaches[chapter.id], mission = getMission(chapter.id, approach?.routeId);
   article.querySelector('.journal-story').textContent = [approach?.rescued?`${approach.rescued} people escorted to safety.`:'',approach?.integrity?`Protected objective integrity: ${approach.integrity}.`:'',approach?.deflections?`${approach.deflections} aimed bolts returned.`:'',approach ? `Approach: ${mission.routeName}. ${mission.routeOutcome} ${mission.stealth ? (approach.alarm ? 'Alarm raised.' : 'No alarm raised.') : ''}` : '', chapter.victory].filter(Boolean).join(' ');
   $(`journal-${hero.id}`).append(article);
  }
 }
 if (!progress.failures.length) $('journal-losses').textContent = 'No missions lost. Guard your remaining lives.';
 progress.failures.forEach((failure,index) => { const chapter = chapters.find(c => c.id === failure.chapterId), p = document.createElement('p'); p.textContent = `Loss ${index+1}: ${chapter.title} — ${failure.reason === 'deadline' ? 'the deadline expired' : failure.reason === 'withdrawal' ? 'the deployed mission was abandoned' : failure.reason === 'objective' ? 'the protected objective was lost' : 'your champion was overwhelmed'}. One campaign life lost.`; $('journal-losses').append(p); });
 if (!facts.length) $('journal-facts').textContent = 'Major canonical consequences will be recorded as the story advances.';
 for (const fact of facts) { const p = document.createElement('p'), strong = document.createElement('strong'); strong.textContent = `${fact.universe === 'plagueis-what-if' ? '[PLAGUEIS WHAT IF?] ' : '[CANON] '}${fact.name}: ${fact.status}. `; p.append(strong, document.createTextNode(fact.detail)); $('journal-facts').append(p); }
}
