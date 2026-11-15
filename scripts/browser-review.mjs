import { kaijus } from '../src/modes/kaiju/kaiju-content.js';
import { cloneWarsCharacters } from '../src/characters/definitions/clone-wars-roster.js';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const baseURL = process.env.BROWSER_REVIEW_URL || 'http://127.0.0.1:3000';
const chrome = spawn(
  process.env.CHROME_BIN || 'google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--remote-allow-origins=*',
    '--remote-debugging-port=9229',
    `--user-data-dir=${process.env.RUNNER_TEMP || '/tmp'}/outer-rim-browser-${process.pid}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(task, timeout = 45000) {
  const deadline = Date.now() + timeout;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await task();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await delay(250);
  }
  throw lastError || new Error('Browser review timed out');
}
let socket;
try {
  await waitFor(async () => (await fetch(baseURL)).ok);
  const target = await waitFor(async () => {
    const response = await fetch('http://127.0.0.1:9229/json/new?about:blank', { method: 'PUT' });
    return response.ok ? response.json() : null;
  });
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const pending = new Map();
  const errors = [];
  const missingResources = [];
  let serial = 0;
  socket.addEventListener('message', (event) => {
    const packet = JSON.parse(event.data);
    if (packet.method === 'Runtime.exceptionThrown')
      errors.push(packet.params.exceptionDetails.text);
    if (
      packet.method === 'Log.entryAdded' &&
      packet.params.entry.level === 'error' &&
      packet.params.entry.source !== 'network'
    )
      errors.push(packet.params.entry.text);
    if (packet.method === 'Network.responseReceived' && packet.params.response.status >= 400)
      missingResources.push({
        status: packet.params.response.status,
        url: packet.params.response.url,
      });
    const task = pending.get(packet.id);
    if (!task) return;
    pending.delete(packet.id);
    if (packet.error) task.reject(new Error(packet.error.message));
    else task.resolve(packet.result);
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++serial;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const response = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
    return response.result.value;
  };
  const key = async (code, keyName, virtualKeyCode) => {
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code,
      key: keyName,
      windowsVirtualKeyCode: virtualKeyCode,
    });
    await send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code,
      key: keyName,
      windowsVirtualKeyCode: virtualKeyCode,
    });
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  mkdirSync('browser-review', { recursive: true });
  // The main landing page shares hub.js but must also boot independently of hub.html.
  for (const entry of ['/', '/index.html', '/hub.html']) {
    await send('Page.navigate', { url: `${baseURL}${entry}` });
    await waitFor(() =>
      evaluate(`
      !!document.getElementById('ship-help')?.onclick &&
      !!document.getElementById('player-saves')?.onclick &&
      !!document.getElementById('ship-name')?.textContent &&
      document.getElementById('hub-error').hidden
    `)
    );
    await evaluate('document.getElementById("ship-help").click(); true');
    assert.equal(await evaluate('document.getElementById("ship-dialog").open'), true);
    await evaluate(
      'document.getElementById("close-dialog").click(); document.getElementById("player-saves").click(); true'
    );
    assert.equal(await evaluate('document.getElementById("ship-dialog").open'), true);
  }
  console.log(
    'Ship entry points: root, index.html and hub.html boot with working help and save controls'
  );
  const batch = process.env.BROWSER_REVIEW_BATCH;
  const reviewedCharacters =
    batch === 'existing'
      ? cloneWarsCharacters.slice(0, 10)
      : batch === 'continuation'
        ? cloneWarsCharacters.slice(10)
        : cloneWarsCharacters;
  for (const [planet, width, height, character] of [
    ['utapau', 1366, 768],
    ['teth', 1440, 900],
    ...reviewedCharacters.map((c, i) => [c.world, i % 2 ? 1440 : 1366, i % 2 ? 900 : 768, c.id]),
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', {
      url: character
        ? `${baseURL}/geonosis.html?practiceChapter=story-${character}-1`
        : `${baseURL}/geonosis.html?planet=${planet}&hero=rex`,
    });
    await waitFor(() =>
      evaluate(`
      !!document.getElementById('deploy')?.onclick &&
      !document.getElementById('briefing').hidden &&
      document.getElementById('error').hidden
    `)
    );
    assert.equal(
      await evaluate('document.getElementById("theatre-name").textContent.trim().length > 0'),
      true
    );
    await evaluate('document.getElementById("deploy").click(); true');
    // The insertion cinematic hides the HUD until the player skips or finishes it.
    for (let attempt = 0; attempt < 6; attempt++) {
      if (await evaluate('!document.getElementById("hud").hidden')) break;
      await key('Enter', 'Enter', 13);
      await delay(300);
    }
    await waitFor(() => evaluate('!document.getElementById("hud").hidden'));
    await waitFor(() => evaluate('document.getElementById("battlefield").width > 0'));
    await delay(5000);
    assert.equal(
      await evaluate('!document.getElementById("objective").textContent.includes("undefined")'),
      true,
      `${planet}: objective HUD must not show an undefined label`
    );
    for (let attempt = 0; attempt < 4; attempt++) {
      if (await evaluate('document.getElementById("tactical-map").classList.contains("expanded")'))
        break;
      await key('Enter', 'Enter', 13);
      await delay(300);
      await key('KeyM', 'm', 77);
      await delay(400);
    }
    assert.equal(
      await evaluate('document.getElementById("tactical-map").classList.contains("expanded")'),
      true,
      `${planet}: M should open the map during gameplay`
    );
    assert.equal(await evaluate('document.getElementById("map-canvas").width'), 240);
    assert.equal(
      await evaluate('document.querySelector(".map-legend").textContent.includes("Green")'),
      true
    );
    assert.equal(
      await evaluate(
        'getComputedStyle(document.getElementById("tactical-map")).display !== "none"'
      ),
      true
    );
    assert.equal(
      await evaluate(
        'Array.from(document.querySelectorAll(".map-legend")).some((node) => node.textContent.includes("Violet"))'
      ),
      true,
      'the expanded map explains squad and casualty markers'
    );
    const debrief = await evaluate(`
      (async () => {
        const { renderBattleDebrief } = await import('/src/ui/battle-debrief.js');
        const root = document.createElement('div');
        renderBattleDebrief(root, {
          stats: { shots: 3, blasterHits: 2, parries: 0, damageTaken: 10 },
          elapsed: 60, kills: 2, hp: 70, maxHp: 100, objectives: 1, won: true,
          squad: [
            { name: 'Rook' },
            { name: 'Medic', down: true },
            { name: 'Heavy', dead: true, down: true },
          ],
        });
        return root.querySelector('.debrief-squad')?.textContent || '';
      })()
    `);
    assert(debrief.includes('Medic · Down at mission end'));
    assert(debrief.includes('Heavy · Lost in action'));
    const screenshot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(
      `browser-review/${planet}-${width}x${height}.png`,
      Buffer.from(screenshot.data, 'base64')
    );
    await key('Escape', 'Escape', 27);
    await waitFor(() => evaluate('!document.getElementById("pause-panel").hidden'));
    await evaluate('document.getElementById("resume").click(); true');
    await waitFor(() => evaluate('document.getElementById("pause-panel").hidden'));
    console.log(
      `${planet}: deployed, expanded tactical map, paused and resumed at ${width}x${height}`
    );
  }
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Page.navigate', { url: `${baseURL}/hub.html?player=1&side=light` });
  await waitFor(() =>
    evaluate(`
      typeof document.getElementById('ship-help')?.onclick === 'function' &&
      document.getElementById('ship-view')?.width > 300 &&
      !document.getElementById('ship-dialog').open &&
      document.getElementById('hub-error').hidden
    `)
  );
  await evaluate('document.getElementById("ship-help").click(); true');
  await waitFor(() => evaluate('document.getElementById("ship-dialog").open'));
  await evaluate(`
    Array.from(document.querySelectorAll('#dialog-content button'))
      .find((button) => button.textContent === 'Mission advisers').click();
    true
  `);
  const savedBeforeConversation = await evaluate('JSON.stringify({ ...localStorage })');
  await evaluate(`
    Array.from(document.querySelectorAll('#dialog-content button'))
      .find((button) => button.textContent.includes('Satine')).click();
    true
  `);
  assert.equal(
    await evaluate('document.getElementById("dialog-heading").textContent.includes("Satine")'),
    true
  );
  assert.equal(
    await evaluate(
      `(async()=>{const {nextAdviserMission}=await import('./src/ui/mission-advisers.js');const f=await import('./src/story/fleet-state.js');const s=f.loadFleet(),chapter=nextAdviserMission(s,f.storyFor(s));const text=document.querySelector('.crew-response').textContent;return !!chapter&&text.includes(chapter.title)&&text.includes(chapter.location)})()`
    ),
    true
  );
  await evaluate(`
    Array.from(document.querySelectorAll('#dialog-content button'))
      .find((button) => button.textContent === 'Life aboard').click();
    true
  `);
  assert.equal(
    await evaluate(
      'document.querySelector(".crew-response").textContent.includes("Recorded diplomatic archive")'
    ),
    true
  );
  assert.equal(await evaluate('JSON.stringify({ ...localStorage })'), savedBeforeConversation);
  const crewScreenshot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(
    'browser-review/crew-briefing-1366x768.png',
    Buffer.from(crewScreenshot.data, 'base64')
  );
  console.log(
    'Ship hub: opened crew directory, viewed Satine mission hologram briefing, changed topic, no save write'
  );
  await send('Page.navigate', { url: `${baseURL}/hub.html?panel=bossBattle` });
  await waitFor(() => evaluate('!!document.getElementById("boss-hero")'));
  const bossCatalog = await evaluate(`(async()=>{
    const [{heroes},{planets},{randomFighterChoices},{bossDifficulties}]=await Promise.all([
      import('./src/characters/definitions/hero-catalog.js'),import('./src/world/catalog/frontlines-content.js'),import('./src/modes/boss-battle/boss-battle-rules.js'),import('./src/modes/boss-battle/boss-battle-difficulty.js')
    ]);
    return {fighters:[...Object.keys(heroes),...randomFighterChoices.map(c=>c[0])].sort(),maps:['random',...planets.map(p=>p.id)].sort(),difficulties:['random',...bossDifficulties.map(d=>d.id)].sort()};
  })()`);
  for (const [select, expected] of [
    ['hero', bossCatalog.fighters],
    ['enemy', bossCatalog.fighters],
    ['planet', bossCatalog.maps],
    ['difficulty', bossCatalog.difficulties],
  ])
    assert.deepEqual(
      await evaluate(
        `Array.from(document.getElementById('boss-${select}').options,o=>o.value).sort()`
      ),
      expected,
      `Complete boss ${select} catalog`
    );
  assert.equal(await evaluate('document.getElementById("boss-arena").options.length'), 4);
  const duelHero = batch === 'continuation' ? 'echo' : 'anakin';
  const duelEnemy = batch === 'continuation' ? 'bossk' : 'maul';
  await send('Page.navigate', {
    url: `${baseURL}/geonosis.html?bossBattle=${duelEnemy}&hero=${duelHero}&planet=naboo&combatDifficulty=medium&rounds=3&hub=light`,
  });
  await waitFor(() =>
    evaluate(
      '!!document.getElementById("deploy").onclick && document.body.classList.contains("boss-battle")'
    )
  );
  await evaluate('document.getElementById("deploy").click(); true');
  await waitFor(() =>
    evaluate(
      '!document.getElementById("hud").hidden && !!document.querySelector("#duel-score img")'
    )
  );
  assert.equal(await evaluate('document.querySelectorAll("#duel-score img").length'), 2);
  assert.equal(
    await evaluate('document.getElementById("duel-score").textContent.includes("FIRST TO 2")'),
    true
  );
  await evaluate('document.getElementById("pause").click(); true');
  await waitFor(() => evaluate('!document.getElementById("pause-panel").hidden'));
  await evaluate('document.getElementById("resume").click(); true');
  assert.equal(await evaluate('document.getElementById("pause-panel").hidden'), true);
  console.log(
    `Boss Battle: complete selectors, ${duelHero} versus ${duelEnemy}, best-of-three HUD and pause/resume passed`
  );
  await send('Page.navigate', { url: `${baseURL}/hub.html?panel=kaijuClash` });
  await waitFor(() => evaluate('!!document.getElementById("kaiju-beast")'));
  assert.equal(
    await evaluate('document.getElementById("kaiju-beast").options.length'),
    kaijus.length
  );
  assert.equal(await evaluate('document.getElementById("kaiju-difficulty").options.length'), 4);
  assert.equal(
    await evaluate(`(async () => {
    const { isSaberHero } = await import('./src/modes/boss-battle/boss-battle-rules.js');
    const { isKaijuRangedHero: isBlasterHero } = await import('./src/modes/kaiju/kaiju-abilities.js');
    return [...document.getElementById('kaiju-saber').options].every(o => o.value === 'random' || isSaberHero(o.value)) &&
      [...document.getElementById('kaiju-blaster').options].every(o => o.value === 'random' || isBlasterHero(o.value));
  })()`),
    true
  );
  for (const kaiju of batch === 'continuation' ? ['wampa', 'gundark'] : ['gorog', 'roggwart']) {
    const beforeKaiju = await evaluate(
      'JSON.stringify([localStorage.getItem("outer-rim-campaign-v2"), localStorage.getItem("outer-rim-fleet-v1")])'
    );
    await send('Page.navigate', {
      url: `${baseURL}/kaiju.html?beast=${kaiju}&difficulty=training&quality=performance`,
    });
    await waitFor(() =>
      evaluate(
        '!!document.getElementById("deploy").onclick && document.getElementById("briefing").open'
      )
    );
    assert.equal(await evaluate('document.getElementById("fatal").hidden'), true);
    await evaluate('document.getElementById("deploy").click(); true');
    await waitFor(() =>
      evaluate(`(async () => {
    const { encounter } = await import('./src/modes/kaiju/kaiju.js');
    return encounter.status === 'playing' && encounter.transition <= 0;
  })()`)
    );
    await send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      button: 'left',
      buttons: 1,
      x: 683,
      y: 500,
      clickCount: 1,
    });
    await send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      button: 'left',
      buttons: 0,
      x: 683,
      y: 500,
      clickCount: 1,
    });
    assert.equal(
      await evaluate(
        '(async () => (await import("./src/modes/kaiju/kaiju.js")).encounter.primaryActions > 0)()'
      ),
      true,
      'Short pointer clicks must fire between render frames'
    );
    assert.equal(await evaluate('document.querySelectorAll("#team .hero-card").length'), 2);
    assert.equal(await evaluate('document.querySelectorAll("#phase-track span").length'), 3);
    assert.equal(await evaluate('document.querySelectorAll("#phase-dividers i").length'), 2);
    assert.equal(
      await evaluate(`(async () => {
    const { encounter, world } = await import('./src/modes/kaiju/kaiju.js');
    const active = document.querySelector('.hero-card.active'), partner = document.querySelector('.hero-card:not(.active)');
    return world.viewMode === 'grounded' && world.camera.position.y - encounter.player.y < 4 &&
      active.getBoundingClientRect().width > partner.getBoundingClientRect().width &&
      getComputedStyle(partner.querySelector('.active-meters')).display === 'none';
  })()`),
      true,
      'Grounded view, active telemetry and compact partner health must be preserved'
    );
    const kaijuScreenshot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(
      `browser-review/kaiju-${kaiju}-1366x768.png`,
      Buffer.from(kaijuScreenshot.data, 'base64')
    );
    await evaluate('document.getElementById("pause").click(); true');
    assert.equal(await evaluate('document.getElementById("pause-menu").open'), true);
    const pausedKaijuTime = await evaluate(
      '(async () => (await import("./src/modes/kaiju/kaiju.js")).encounter.time)()'
    );
    await delay(200);
    assert.equal(
      await evaluate('(async () => (await import("./src/modes/kaiju/kaiju.js")).encounter.time)()'),
      pausedKaijuTime
    );
    await evaluate('document.getElementById("resume").click(); true');
    assert.equal(await evaluate('document.getElementById("pause-menu").open'), false);
    await evaluate(
      'document.getElementById("pause").click(); document.getElementById("retry").click(); true'
    );
    await waitFor(() =>
      evaluate(`(async () => {
    const { encounter } = await import('./src/modes/kaiju/kaiju.js');
    return document.getElementById('briefing').open && encounter.status === 'briefing' && encounter.phase === 0;
  })()`)
    );
    assert.equal(
      await evaluate(
        'JSON.stringify([localStorage.getItem("outer-rim-campaign-v2"), localStorage.getItem("outer-rim-fleet-v1")])'
      ),
      beforeKaiju
    );
    console.log(
      `Kaiju Clash: ${kaijus.length} encounters, filtered team, ${kaiju} rendering, pointer attack, pause, retry and campaign isolation passed`
    );
  }
  assert.deepEqual(errors, [], 'No uncaught browser exceptions or console errors');
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    [],
    'No missing game assets or other failed page resources'
  );
  console.log('Browser review passed with no gameplay errors or missing assets.');
} finally {
  socket?.close();
  chrome.kill();
}
