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
    `--user-data-dir=${process.env.RUNNER_TEMP || '/tmp'}/outer-rim-arena-${process.pid}`,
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
    if (packet.method === 'Runtime.exceptionThrown') {
      const d = packet.params.exceptionDetails;
      const detail = d.exception?.description || d.text;
      console.error(detail, d.url, d.lineNumber);
      errors.push(detail);
    }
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
      let source = readFileSync(new URL('../src/game/geonosis.js', import.meta.url), 'utf8');
      source = source
        .replaceAll(
          "cinema.render(scene, camera, preferences.quality === 'high');",
          'if(window.reviewRender)renderer.render(scene,camera);'
        )
        .replace(
          '  const missionHUD = createMissionHUD();',
          `window.arenaReview={scene,camera,renderer,enemies,arenaRun,damageEnemy,harm,spawn,releaseActor,clearTransient,get state(){return state},get actor(){return actor},get ammo(){return ammo},tick(){frame(previous+40)}};const missionHUD = createMissionHUD();`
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
    patterns: [{ urlPattern: '*/geonosis.js', requestStage: 'Request' }],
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
  await navigate('/arena.html');
  await waitFor(() => evaluate(`!!document.querySelector('#hero option[value="crosshair"]')`));
  await evaluate(
    `for(const[id,value]of [['hero','crosshair'],['map','geonosis'],['difficulty','easy']]){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('change'));}true`
  );
  await send('Page.reload');
  await waitFor(() => evaluate(`document.getElementById('hero')?.value==='crosshair'`));
  assert.equal(await evaluate(`document.getElementById('map').value`), 'geonosis');
  assert.equal(await evaluate(`document.getElementById('difficulty').value`), 'easy');
  const storyBefore = await evaluate(
    `(async()=>{const{loadFleet}=await import('./src/story/fleet-state.js');return loadFleet().stories})()`
  );
  await click('#arena-launch');
  await waitFor(() => evaluate(`!!window.arenaReview`), 90000);
  if (await evaluate(`arenaReview.state==='menu'`)) await click('#deploy');
  await evaluate(`for(let i=0;i<100;i++)arenaReview.tick();true`);
  assert.equal(await evaluate(`arenaReview.state`), 'playing');
  const memory = await evaluate(`(async()=>{
    const r=arenaReview,{createArenaGiant,prepareArenaGiant}=await import('./src/modes/arena/survival-arena-giant.js'),{kaijus}=await import('./src/modes/kaiju/kaiju-content.js');
    r.clearTransient();r.renderer.render(r.scene,r.camera);const baseline={...r.renderer.info.memory},samples=[];
    for(let i=0;i<4;i++){
      const e={},beast=kaijus.find(k=>k.id===(i%2?'rancor':'gorog'));
      const prepared=prepareArenaGiant(beast,r.scene,r.camera,r.renderer,false);
      r.enemies.push(e);
      e.arenaGiant=createArenaGiant(r.scene,beast,'crosshair',{x:0,z:-12},{prepared,camera:r.camera,player:()=>({position:r.actor.root.position,velocity:0,guard:false}),harm:()=>{}});
      e.root=e.arenaGiant.rig.root;e.skin=null;e.hp=e.maxHp=1200;
      for(let n=0;n<8;n++)e.arenaGiant.update(e,.04);
      r.renderer.render(r.scene,r.camera);r.clearTransient();r.renderer.render(r.scene,r.camera);samples.push({...r.renderer.info.memory});
    }
    return {baseline,samples};
  })()`);
  assert(
    memory.samples.every(
      (s) =>
        s.geometries <= memory.baseline.geometries + 2 && s.textures <= memory.baseline.textures + 2
    ),
    'Giant cleanup must release GPU geometry and textures'
  );

  assert.equal(await evaluate(`arenaReview.ammo`), 5);
  assert.equal(
    await evaluate(`getComputedStyle(document.querySelector('#hud .mission')).display`),
    'none'
  );
  let reward = false;
  for (let n = 0; n < 400; n++) {
    reward = await evaluate(
      `(()=>{for(const e of [...arenaReview.enemies])if(!e.dead)arenaReview.damageEnemy(e,1000000,{guardResolved:true});for(let i=0;i<12;i++)arenaReview.tick();return arenaReview.arenaRun.phase==='upgrade'})()`
    );
    if (reward) break;
  }
  assert(reward, 'Third wave reaches an upgrade break');
  assert.equal(
    await evaluate(`document.querySelectorAll('.arena-rewards[open] [data-perk]').length`),
    3
  );
  assert(await evaluate(`document.querySelector('.arena-rewards').textContent.includes('Choose')`));
  await click('.arena-rewards [data-perk]');
  await evaluate(`for(let i=0;i<100;i++)arenaReview.tick();true`);
  assert.equal(await evaluate(`arenaReview.arenaRun.wave`), 4);
  await key('Escape', 'Escape', 27);
  await evaluate(`arenaReview.tick();true`);
  assert.equal(await evaluate(`arenaReview.state`), 'paused');
  assert(await evaluate(`!!document.querySelector('#pause-panel .voice-settings')`));
  await click('#resume');
  await evaluate(
    `arenaReview.tick();arenaReview.harm(100000,arenaReview.actor.root.position.clone().addScalar(10),true);true`
  );
  assert.equal(await evaluate(`arenaReview.state`), 'ended');
  const record = await evaluate(`localStorage.getItem('outer-rim-arena-records-v1')`);
  assert(Object.values(JSON.parse(record)).some((r) => r.waves >= 1));
  await click('#retry');
  assert.equal(await evaluate(`arenaReview.arenaRun.wave`), 1);
  await evaluate(
    `for(let i=0;i<100;i++)arenaReview.tick();arenaReview.renderer.render(arenaReview.scene,arenaReview.camera);true`
  );
  const screenshot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('browser-review/arena-lifecycle.png', Buffer.from(screenshot.data, 'base64'));
  await send('Page.reload');
  await waitFor(() => evaluate(`!!window.arenaReview`), 90000);
  assert.equal(await evaluate(`localStorage.getItem('outer-rim-arena-records-v1')`), record);
  if (await evaluate(`arenaReview.state==='menu'`)) await click('#deploy');
  await evaluate(`for(let i=0;i<100;i++)arenaReview.tick();true`);
  await key('Escape', 'Escape', 27);
  await evaluate(`arenaReview.tick();true`);
  await click('#return-ship');
  await waitFor(() => evaluate(`!!document.querySelector('#home-link')?.textContent`), 90000);
  const storyAfter = await evaluate(
    `(async()=>{const{loadFleet}=await import('./src/story/fleet-state.js');return loadFleet().stories})()`
  );
  assert.deepEqual(storyAfter, storyBefore, 'Arena leaves both story routes unchanged');
  assert.deepEqual(errors, [], 'No browser exceptions or console errors');
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    [],
    'No failed assets'
  );
  console.log(
    'Arena lifecycle passed: setup/reload, deployment, wave/reward, pause, defeat/retry, record reload, menu return and story isolation'
  );
} finally {
  socket?.close();
  chrome.kill();
}
