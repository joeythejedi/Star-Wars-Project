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
    `--user-data-dir=${process.env.RUNNER_TEMP || '/tmp'}/outer-rim-frontline-${process.pid}`,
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
      const source = readFileSync(new URL('../src/game/geonosis.js', import.meta.url), 'utf8')
        .replaceAll(
          'renderer.render(scene, camera);',
          'if(window.reviewRender)renderer.render(scene,camera);'
        )
        .replace(
          '  const missionHUD = createMissionHUD();',
          "window.frontlineReview={scene,camera,renderer,layout,relays,enemies,squad,get field(){return frontlineField},get battle(){return frontlineBattle},get run(){return frontlineRun},get state(){return state},get actor(){return actor},get energy(){return energy},tick(){scene.updateMatrixWorld(true);frame(previous+40)},prepare(){arrivalScene.skip();moments.skip();missionEnding.skip();resumeProtection=999;},moveTo(p){actor.root.position.copy(p);velocityY=0;jumps=0;updateCamera(1)},clear(){for(const e of enemies)for(let i=0;i<3;i++)if(!e.dead)damageEnemy(e,100000,{guardResolved:true});},lose(){resumeProtection=0;harm(maxHp*2,actor.root.position.clone().add(new THREE.Vector3(3,0,0)),true);},fireBolt,saveCheckpoint,sameMapCheckpoint(){mission.title='Frontline Assault';return saveCheckpoint()}};const missionHUD = createMissionHUD();"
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

  const coreRecords = () =>
    evaluate(
      `(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/fleet-v1|campaign-v2|arena-record|kaiju-clash-v1|3d-checkpoint-v2|3d-record|hunts-v1/.test(k)).map(([k,v])=>{if(k==='outer-rim-fleet-v1'){const f=JSON.parse(v);for(const field of ['hero','shipHeroes','revision','side','story'])delete f[field];return[k,f]}return[k,v]})))()`
    );
  await navigate('/hub.html?panel=frontline');
  await waitFor(() => evaluate(`!!document.getElementById('frontline-launch')`), 90000);
  assert.equal(await evaluate(`document.getElementById('frontline-operation').options.length`), 6);
  assert.equal(
    await evaluate(`document.getElementById('frontline-hero').options.length`),
    await evaluate(
      `import('./src/characters/definitions/hero-catalog.js').then(m=>Object.keys(m.heroes).length)`
    )
  );
  await evaluate(
    `(()=>{for(const[k,v]of Object.entries({operation:'ryloth-relief',hero:'maul',difficulty:'nightmare'})){const e=document.getElementById('frontline-'+k);e.value=v;e.dispatchEvent(new Event('change'));}return true})()`
  );
  await click('#frontline-launch');
  await waitFor(() => evaluate(`!!window.frontlineReview`), 90000);
  const operationURL = await evaluate('location.href');
  await navigate('/geonosis.html?hero=maul&planet=ryloth-canal-front&combatDifficulty=nightmare');
  await waitFor(() => evaluate(`!!window.frontlineReview`), 90000);
  if (await evaluate(`frontlineReview.state==='menu'`)) await click('#deploy');
  assert(
    await evaluate(
      `(()=>{frontlineReview.prepare();frontlineReview.tick();return frontlineReview.sameMapCheckpoint()})()`
    )
  );
  const before = await coreRecords();
  await send('Page.navigate', { url: operationURL });
  await waitFor(() => evaluate(`!!window.frontlineReview`), 90000);
  assert(await evaluate(`document.getElementById('resume-checkpoint').hidden`));
  if (await evaluate(`frontlineReview.state==='menu'`)) await click('#deploy');
  await evaluate(`frontlineReview.prepare();frontlineReview.tick();true`);
  assert.equal(await evaluate(`frontlineReview.battle.stage`), 0);
  assert.equal(await evaluate(`frontlineReview.squad.members.length`), 3);
  assert.equal(await evaluate(`frontlineReview.saveCheckpoint()`), false);
  await evaluate(
    `(()=>{const r=frontlineReview;r.clear();r.moveTo(r.field.posts[0].position.clone().add({x:0,y:0,z:1}));for(let i=0;i<310;i++){r.prepare();r.tick()}return true})()`
  );
  assert.equal(await evaluate(`frontlineReview.run.stage`), 1);
  await send('Page.reload');
  await waitFor(() => evaluate(`!!window.frontlineReview`), 90000);
  if (await evaluate(`frontlineReview.state==='menu'`)) await click('#deploy');
  await evaluate(`frontlineReview.prepare();frontlineReview.tick();true`);
  assert.equal(await evaluate(`frontlineReview.battle.stage`), 1);
  await evaluate(
    `(()=>{const r=frontlineReview;r.clear();r.moveTo(r.field.carrier.root.position.clone().add({x:4,y:0,z:0}));r.battle.damageCarrier(120);r.tick();return true})()`
  );
  assert.match(
    await evaluate(`document.querySelector('.primary-waypoint:not([hidden])')?.textContent || ''`),
    /CARRIER/i
  );
  const damaged = await evaluate(`frontlineReview.field.carrier.hp`);
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    code: 'KeyF',
    key: 'f',
    windowsVirtualKeyCode: 70,
  });
  const power = await evaluate(`frontlineReview.energy`);
  await key('KeyE', 'e', 69);
  assert.equal(await evaluate(`frontlineReview.energy`), power, 'F locks the personal ability');
  await evaluate(`for(let i=0;i<30;i++)frontlineReview.tick();true`);
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    code: 'KeyF',
    key: 'f',
    windowsVirtualKeyCode: 70,
  });
  assert(await evaluate(`frontlineReview.field.carrier.hp>${damaged}`));
  assert(
    await evaluate(
      `document.getElementById('encounter-health').textContent.includes('supply carrier')`
    )
  );
  await key('Escape', 'Escape', 27);
  const paused = await evaluate(
    `({hp:frontlineReview.field.carrier.hp,p:frontlineReview.field.carrier.root.position.toArray()})`
  );
  await evaluate(`for(let i=0;i<30;i++)frontlineReview.tick();true`);
  assert.deepEqual(
    await evaluate(
      `({hp:frontlineReview.field.carrier.hp,p:frontlineReview.field.carrier.root.position.toArray()})`
    ),
    paused
  );
  await click('#resume');
  await evaluate(`frontlineReview.prepare();frontlineReview.lose();true`);
  assert.equal(await evaluate(`frontlineReview.state`), 'ended');
  assert.equal(await evaluate(`frontlineReview.run.stage`), 1);
  await click('#retry');
  assert.equal(await evaluate(`frontlineReview.battle.stage`), 1);
  assert.equal(await evaluate(`frontlineReview.field.carrier.hp`), 1000);
  await evaluate(
    `(()=>{const r=frontlineReview;r.prepare();r.clear();r.moveTo(r.field.carrier.root.position.clone().add({x:4,y:0,z:0}));r.renderer.render(r.scene,r.camera);return true})()`
  );
  let screenshot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('browser-review/frontline-carrier.png', Buffer.from(screenshot.data, 'base64'));
  await evaluate(
    `(()=>{const r=frontlineReview;for(let i=0;i<1500&&r.battle.stage===1;i++){r.prepare();r.clear();r.moveTo(r.field.carrier.root.position.clone().add({x:4,y:0,z:0}));r.tick()}return true})()`
  );
  assert.equal(await evaluate(`frontlineReview.run.stage`), 2);
  assert(await evaluate(`frontlineReview.enemies.some(e=>e.duelHero==='rex')`));
  await evaluate(
    `(()=>{const r=frontlineReview;r.clear();r.moveTo(r.field.posts[1].position.clone().add({x:0,y:0,z:1}));for(let i=0;i<100;i++){r.prepare();r.tick()}r.prepare();return true})()`
  );
  assert.equal(await evaluate(`frontlineReview.run.stage`), 3);
  assert.equal(
    await evaluate(`document.getElementById('result-label').textContent`),
    'FRONT SECURED'
  );
  assert.equal(
    await evaluate(
      `JSON.parse(localStorage.getItem('outer-rim-frontlines-v1')).records['ryloth-relief:dark:nightmare'].clears`
    ),
    1
  );
  assert.deepEqual(
    await coreRecords(),
    before,
    'Frontline Assault preserves ordinary checkpoints and both story routes'
  );
  screenshot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('browser-review/frontline-result.png', Buffer.from(screenshot.data, 'base64'));
  await click('#choose');
  await waitFor(() => evaluate(`!!document.getElementById('frontline-launch')`), 90000);
  assert.equal(await evaluate(`document.getElementById('frontline-hero').value`), 'maul');
  assert(await evaluate(`location.search.includes('shipHero=maul')`));
  assert.deepEqual(
    await coreRecords(),
    before,
    'Returning with the actual hero preserves campaign progression'
  );
  assert.deepEqual(errors, [], 'No browser errors');
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    [],
    'No missing game assets'
  );
  console.log(
    'Frontline lifecycle passed: setup, capture/reload, repair/F lock, pause, defeat/retry, full escort, rival finale, single record, ship return and checkpoint/story isolation'
  );
} finally {
  socket?.close();
  chrome.kill();
}
