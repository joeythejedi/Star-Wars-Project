import { worlds, crew, resolveMission } from './game.js';
const $ = id => document.getElementById(id);
const storageKey = 'outer-rim-missions-v1';
let history = [];
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(saved)) history = saved.filter(m => worlds.some(w => w.id === m.world) && Number.isFinite(m.credits) && m.credits >= 0 && m.credits <= 370 && typeof m.success === 'boolean' && Number.isFinite(m.date)).slice(0, 50);
} catch { /* Storage is optional in private or restricted browsers. */ }
let selected = worlds[0], chosenCrew = [], approach = null;
for (const world of worlds) {
  const button = document.createElement('button');
  button.className = 'planet-node'; button.id = `node-${world.id}`;
  button.style.cssText = `left:${world.x}%;top:${world.y}%;--planet-color:${world.color}`;
  button.setAttribute('aria-label', `Explore ${world.name}`);
  button.innerHTML = '<span class="planet-mini" aria-hidden="true"></span><span></span>';
  button.lastElementChild.textContent = world.name;
  button.addEventListener('click', () => selectWorld(world));
  $('planets').append(button);
}
function selectWorld(world) {
  selected = world;
  for (const w of worlds) { $(`node-${w.id}`).classList.toggle('active', w === world); $(`node-${w.id}`).setAttribute('aria-pressed', String(w === world)); }
  $('world-number').textContent = `${String(worlds.indexOf(world) + 1).padStart(2, '0')} / 06`;
  $('planet-art').className = `planet-large ${world.type}`;
  for (const [id, value] of Object.entries({ sector: world.sector.toUpperCase(), 'world-name': world.name, terrain: world.terrain, population: world.population, 'mission-title': world.mission, 'mission-description': world.description, reward: world.reward, risk: `${'▰'.repeat(world.risk)}${'▱'.repeat(4-world.risk)} RISK` })) $(id).textContent = value;
}
function updateStats() {
  $('credits').textContent = history.reduce((sum, m) => sum + m.credits, 0).toLocaleString();
  $('completed').textContent = history.filter(m => m.success).length;
  $('archive-count').textContent = String(history.length).padStart(2, '0');
}
function showArchive(visible) {
  $('map-view').hidden = visible; $('archive-view').hidden = !visible;
  $('map-tab').classList.toggle('nav-active', !visible); $('archive-tab').classList.toggle('nav-active', visible);
  if (!visible) return;
  $('archive-list').replaceChildren();
  if (!history.length) { const empty = document.createElement('div'); empty.className = 'empty'; empty.textContent = 'Your story is still unwritten. Prepare your first mission on the galaxy map.'; $('archive-list').append(empty); }
  for (const mission of history) {
    const world = worlds.find(w => w.id === mission.world);
    const item = document.createElement('article'); item.className = 'archive-item';
    item.innerHTML = '<span class="archive-icon" aria-hidden="true"></span><div><h3></h3><p></p></div><strong></strong>';
    item.querySelector('.archive-icon').textContent = mission.success ? '✦' : '↶';
    item.querySelector('h3').textContent = world.mission;
    item.querySelector('p').textContent = `${world.name} · ${mission.success ? 'Operation complete' : 'Crew extracted'} · ${new Date(mission.date).toLocaleDateString()}`;
    item.querySelector('strong').textContent = `+${mission.credits} CR`;
    $('archive-list').append(item);
  }
}
$('map-tab').onclick = $('back-map').onclick = () => showArchive(false);
$('archive-tab').onclick = () => showArchive(true);
$('help-button').onclick = () => $('help-dialog').showModal();
function updateLaunch() {
  const ready = chosenCrew.length === 2 && approach !== null;
  $('launch').disabled = !ready;
  $('launch-message').textContent = ready ? 'Crew standing by. You are cleared for departure.' : `${chosenCrew.length}/2 crew selected${approach === null ? ' · Choose an approach.' : ' · Approach confirmed.'}`;
}
$('plan-mission').onclick = () => {
  chosenCrew = []; approach = null;
  $('dialog-title').textContent = selected.mission;
  $('crew-grid').replaceChildren(); $('approaches').replaceChildren();
  for (const member of crew) {
    const button = document.createElement('button'); button.className = 'crew-card'; button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `<span class="crew-icon" aria-hidden="true">${member.symbol}</span><span><strong>${member.name}</strong><small>${member.role}</small></span>`;
    button.onclick = () => {
      if (chosenCrew.includes(member.id)) chosenCrew = chosenCrew.filter(id => id !== member.id);
      else if (chosenCrew.length < 2) chosenCrew.push(member.id);
      else { $('launch-message').textContent = 'Crew is full. Deselect a member to choose someone else.'; return; }
      button.setAttribute('aria-pressed', String(chosenCrew.includes(member.id))); updateLaunch();
    };
    $('crew-grid').append(button);
  }
  selected.approach.forEach((text, index) => {
    const label = document.createElement('label'); const radio = document.createElement('input');
    radio.type = 'radio'; radio.name = 'approach'; radio.value = index;
    radio.onchange = () => { approach = index; updateLaunch(); };
    label.append(radio, document.createTextNode(text)); $('approaches').append(label);
  });
  updateLaunch(); $('mission-dialog').showModal();
};
$('launch').onclick = () => {
  if (chosenCrew.length !== 2 || approach === null) return;
  const result = resolveMission(selected, chosenCrew, approach);
  history.unshift({ world: selected.id, credits: result.credits, success: result.success, date: Date.now() }); history = history.slice(0, 50);
  let saved = true;
  try { localStorage.setItem(storageKey, JSON.stringify(history)); } catch { saved = false; }
  updateStats(); $('mission-dialog').close();
  $('result-symbol').textContent = result.success ? '✦' : '↶';
  $('result-label').textContent = result.perfect ? 'EXEMPLARY OPERATION' : result.success ? 'MISSION ACCOMPLISHED' : 'TACTICAL WITHDRAWAL';
  $('result-title').textContent = result.success ? 'A spark of hope.' : 'Live to fly another day.';
  $('result-copy').textContent = (result.perfect ? 'The right crew. The right call. Your team completes the objective without a hitch, earning a 50-credit precision bonus.' : result.success ? 'Your team completes the objective and returns safely. Another small victory for the Alliance.' : 'The plan meets unexpected resistance. Your crew retreats safely, recovering 40 credits in salvage. Try a specialist or rethink your approach.') + (!saved ? ' Browser storage is unavailable; this session’s progress will not persist.' : '');
  $('result-reward').textContent = `+${result.credits} CR`;
  document.body.classList.add('launching'); setTimeout(() => document.body.classList.remove('launching'), 750);
  $('result-dialog').showModal();
};
$('continue').onclick = () => $('result-dialog').close();
for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
function tick() { $('clock').textContent = new Date().toISOString().slice(11, 19) + ' UTC'; }
tick(); setInterval(tick, 1000); selectWorld(selected); updateStats();
