import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const baseURL = process.env.BROWSER_REVIEW_URL || 'http://127.0.0.1:3000';
const reservation = createServer();
await new Promise((resolve) => reservation.listen(0, '127.0.0.1', resolve));
const debugPort = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const chrome = spawn(
  process.env.CHROME_BIN || 'google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--remote-allow-origins=*',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${process.env.RUNNER_TEMP || '/tmp'}/outer-rim-hunt-${process.pid}`,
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
    const response = await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, {
      method: 'PUT',
    });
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
    if (packet.method === 'Fetch.requestPaused') {
      const request = packet.params;
      const name = new URL(request.request.url).pathname.endsWith('/kaiju.js')
        ? 'kaiju.js'
        : 'geonosis.js';
      let source = readFileSync(new URL('../' + name, import.meta.url), 'utf8');
      if (name === 'geonosis.js')
        source = source
          .replace(
            'renderer.render(scene, camera);',
            'if(window.reviewRender)renderer.render(scene,camera);'
          )
          .replace(
            '  const missionHUD = createMissionHUD();',
            `window.huntReview={scene,camera,renderer,relays,layout,get run(){return huntRun},get state(){return state},tick(){frame(previous+40)},prepare(){arrivalScene.skip();moments.skip();missionEnding.skip();},moveTo(p){actor.root.position.copy(p);velocityY=0;jumps=0;},saveCheckpoint};const missionHUD = createMissionHUD();`
          );
      else
        source = source
          .replace(
            '    world.update(dt, voices.speech);',
            'if(window.reviewRender)world.update(dt,voices.speech);'
          )
          .replace(
            '  keepGameHostAwake();',
            'window.huntLairReview={tick(){frame(previous+40)},result};keepGameHostAwake();'
          );
      send('Fetch.fulfillRequest', {
        requestId: request.requestId,
        responseCode: 200,
        responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }],
        body: Buffer.from(source).toString('base64'),
      }).catch((e) => errors.push(e.message));
      return;
    }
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
    if (response.exceptionDetails)
      throw new Error(
        response.exceptionDetails.exception?.description || response.exceptionDetails.text
      );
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

  await send('Fetch.enable', {
    patterns: [
      { urlPattern: '*/geonosis.js', requestStage: 'Request' },
      { urlPattern: '*/kaiju.js', requestStage: 'Request' },
    ],
  });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.requestAnimationFrame=()=>1;',
  });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const click = async (selector) => {
    const p = await evaluate(
      `(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`
    );
    for (const type of ['mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
  };
  const navigate = async (path) => {
    await send('Page.navigate', { url: baseURL + path });
  };

  const coreRecords = () =>
    evaluate(
      `(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/fleet-v1|campaign-v2|arena-record|kaiju-clash-v1|3d-checkpoint-v2|3d-record/.test(k)).map(([k,v])=>{if(k==='outer-rim-fleet-v1'){const f=JSON.parse(v);delete f.hero;delete f.shipHeroes;delete f.revision;return[k,f]}return[k,v]})))()`
    );
  await navigate('/hub.html?panel=hunt');
  await waitFor(() => evaluate(`!!document.getElementById('hunt-launch')`), 90000);
  assert.equal(await evaluate(`document.getElementById('hunt-contract').options.length`), 3);
  await evaluate(
    `document.getElementById('hunt-contract').value='vanqor-gundark';document.getElementById('hunt-hero').value='hunter';document.getElementById('hunt-hero').dispatchEvent(new Event('change'));document.getElementById('hunt-partner').value='anakin';document.getElementById('hunt-difficulty').value='standard';true`
  );
  await click('#hunt-launch');
  await waitFor(() => evaluate(`!!window.huntReview`), 90000);
  const trailURL = await evaluate('location.href');
  // Create an ordinary checkpoint with the same map/hero/title to guard namespace ownership.
  await navigate('/geonosis.html?hero=hunter&planet=vanqor-ravine-trail&combatDifficulty=medium');
  await waitFor(() => evaluate(`!!window.huntReview`), 90000);
  await click('#deploy');
  assert(
    await evaluate(
      `(()=>{huntReview.prepare();huntReview.tick();return huntReview.saveCheckpoint()})()`
    )
  );
  const before = await coreRecords();
  await send('Page.navigate', { url: trailURL });
  await waitFor(() => evaluate(`!!window.huntReview`), 90000);
  await click('#deploy');
  await evaluate(`huntReview.prepare();huntReview.tick();true`);
  await evaluate(`huntReview.renderer.render(huntReview.scene,huntReview.camera);true`);
  assert(
    await evaluate(
      `document.querySelector('.operation-progress').textContent.includes('Fresh signs')`
    )
  );
  const surveyScreenshot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('browser-review/hunt-survey.png', Buffer.from(surveyScreenshot.data, 'base64'));
  assert.equal(await evaluate(`huntReview.run.stage`), 'trail');
  assert.equal(await evaluate(`huntReview.saveCheckpoint()`), false);
  async function clue(index = null) {
    await evaluate(
      `(()=>{huntReview.prepare();const r=${index === null ? 'huntReview.relays.find(r=>r.active)' : `huntReview.relays[${index}]`};huntReview.moveTo(r.group.position.clone().add({x:0,y:0,z:2}));huntReview.tick();return true})()`
    );
    await key('KeyF', 'f', 70);
    await evaluate(`huntReview.tick();huntReview.prepare();true`);
  }
  await clue(2);
  assert.equal(await evaluate(`huntReview.run.clues.filter(Boolean).length`), 1);
  assert.equal(await evaluate(`huntReview.run.clues[2]`), true);
  await send('Page.reload');
  await waitFor(() => evaluate(`!!window.huntReview`), 90000);
  await click('#deploy');
  await evaluate(`huntReview.prepare();huntReview.tick();true`);
  assert.equal(await evaluate(`huntReview.relays.filter(r=>!r.active).length`), 1);
  await clue();
  await clue();
  assert.equal(await evaluate(`huntReview.run.clues.filter(Boolean).length`), 3);
  await evaluate(
    `(()=>{const p=huntReview.relays[0].group.position.clone().set(huntReview.layout.exit[0],0,huntReview.layout.exit[1]);huntReview.moveTo(p);for(let i=0;i<12;i++){huntReview.tick();huntReview.prepare()}return true})()`
  );
  assert.equal(await evaluate(`huntReview.run.stage`), 'lair');
  assert.deepEqual(
    await coreRecords(),
    before,
    'Survey leaves ordinary checkpoints and other mode records intact'
  );
  await click('#choose');
  await waitFor(() => evaluate(`!!window.huntLairReview`), 90000);
  assert(
    await evaluate(
      `document.querySelector('#kaiju-hud header .eyebrow').textContent.includes('HUNT')`
    )
  );
  await click('#deploy');
  await evaluate(`for(let i=0;i<75;i++)huntLairReview.tick();true`);
  await key('Escape', 'Escape', 27);
  assert(await evaluate(`document.getElementById('pause-menu').open`));
  await click('#resume');
  await evaluate(
    `(async()=>{const{encounter:s}=await import('./kaiju.js');s.status='lost';huntLairReview.result();return true})()`
  );
  await click('#result-back');
  await waitFor(() => evaluate(`!!document.getElementById('hunt-resume')`), 90000);
  assert(await evaluate(`document.getElementById('hunt-resume').textContent.includes('lair')`));
  await click('#hunt-resume');
  await waitFor(() => evaluate(`!!window.huntLairReview`), 90000);
  await click('#deploy');
  await evaluate(
    `(async()=>{const sim=await import('./kaiju-simulation.js');const{encounter:s}=await import('./kaiju.js');for(let phase=0;phase<3;phase++){s.transition=0;s.attack=null;s.hazards=[];s.minions=[];s.completed=sim.currentPhase(s).count;s.targets.forEach(t=>t.done=true);s.recovery=20;s.phaseHp=10;sim.hitKaijuTarget(s,'weak',10000);if(s.phase===phase&&s.status==='playing')throw Error('Weak-point settlement stalled')}s.time=90;huntLairReview.result();return true})()`
  );
  const saved = await evaluate(`JSON.parse(localStorage.getItem('outer-rim-hunts-v1'))`);
  assert.equal(saved.run.stage, 'complete');
  assert.equal(saved.records['vanqor-gundark:standard'].clears, 1);
  assert.deepEqual(
    await coreRecords(),
    before,
    'Hunt leaves both campaigns, ordinary checkpoints and other simulator records intact'
  );
  const screenshot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('browser-review/hunt-lifecycle.png', Buffer.from(screenshot.data, 'base64'));
  assert.deepEqual(errors, [], 'No browser exceptions or console errors');
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    [],
    'No failed assets'
  );
  console.log(
    'Hunt lifecycle passed: setup, survey/reload, same-map checkpoint isolation, lair handoff, pause, defeat/ship/resume, three-phase settlement and separate record'
  );
} finally {
  socket?.close();
  chrome.kill();
}
