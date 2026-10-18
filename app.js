const $ = id => document.getElementById(id);
function showView(view) {
  for (const name of ['campaign', 'codex']) {
    $(`${name}-view`).hidden = name !== view;
    $(`${name}-tab`).classList.toggle('nav-active', name === view);
    $(`${name}-tab`).setAttribute('aria-current', name === view ? 'page' : 'false');
  }
  document.dispatchEvent(new CustomEvent('outer-rim-view', { detail: view }));
}
$('campaign-tab').onclick = () => showView('campaign');
$('codex-tab').onclick = () => showView('codex');
$('help-button').onclick = () => $('campaign-guide').showModal();
function tick() { $('clock').textContent = new Date().toISOString().slice(11, 19) + ' UTC'; }
tick(); setInterval(tick, 1000);
const entries = [
  { id: 'anakin', label: 'THE REPUBLIC', name: 'Anakin Skywalker', subtitle: 'From Padawan to general', copy: 'Anakin begins the Clone Wars as Obi-Wan Kenobi’s Padawan. Knighted during the war, he becomes a Jedi General and leads the 501st Legion alongside Captain Rex. Ahsoka Tano becomes his Padawan. His campaign follows selected battlefronts from Geonosis through his duel with Dooku in Revenge of the Sith.', source: 'Attack of the Clones; The Clone Wars film and series; Revenge of the Sith.' },
  { id: 'maul', label: 'THE SHADOW COLLECTIVE', name: 'Maul', subtitle: 'A return late in the war', copy: 'Believed dead after Naboo, Maul survives on Lotho Minor until Savage Opress finds him. Mother Talzin restores him on Dathomir. He later builds the Shadow Collective, seizes Mandalore, and suffers defeat at Sidious’s hands. At the end of the war, Ahsoka defeats and captures him during the Siege of Mandalore. His campaign starts only after his return.', source: 'The Clone Wars: Brothers; Revenge; Revival; Eminence–The Lawless; The Phantom Apprentice. The events between his captivity and return to Mandalore are covered in Darth Maul—Son of Dathomir.' },

];
$('codex-view').innerHTML = `<section class="codex-intro"><p class="eyebrow">CONTEXT / CHARACTERS / CONTINUITY</p><h1>The Holocron.</h1><p>The stories behind the battles. A guide to where our original encounters fit—and where they stop.</p></section><div class="lore-grid">${entries.map(entry => `<article class="lore-card"><img src="assets/${entry.id}.svg" alt="Stylized illustration of ${entry.name}"><div><p class="eyebrow">${entry.label}</p><h2>${entry.name}</h2><h3>${entry.subtitle}</h3><p>${entry.copy}</p><details><summary>Source context</summary><p>${entry.source}</p></details></div></article>`).join('')}</div><section class="continuity-note"><p class="eyebrow">HOW TO READ THIS CAMPAIGN</p><h2>Small battles. Established history.</h2><p>The Clone Wars run from 22 to 19 BBY, between Attack of the Clones and Revenge of the Sith. This game’s combat encounters, enemy statistics, dialogue, and training system are original fan creations. The surrounding events follow the films and The Clone Wars series. Briefings distinguish invented side encounters from established events; winning does not rewrite the characters’ canonical fates.</p><p>Anakin and Maul have separate paths, enemies, and starting points. Maul cannot join Anakin at Geonosis, and pre-war figures are not placed into Clone Wars battles. The Rebel-era mission console has been retired from this version. Cleared missions cannot be replayed; named deaths are retained in the campaign record.</p></section>`;
