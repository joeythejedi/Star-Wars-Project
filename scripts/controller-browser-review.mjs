import { sourceFile } from './source-files.mjs';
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
    `--user-data-dir=${process.env.RUNNER_TEMP || '/tmp'}/outer-rim-controller-${process.pid}`,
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
      const filename = new URL(request.request.url).pathname.split('/').pop();
      let source = readFileSync(sourceFile(filename), 'utf8');
      if (filename === 'gamepad-controls.js')
        source = source
          .replace('previous = performance.now(),', 'previous = 0,')
          .replaceAll('requestAnimationFrame(frame);', 'window.controllerStep=frame;');
      if (filename === 'geonosis.js')
        source = source
          .replaceAll(
            'renderer.render(scene, camera);',
            'if(window.reviewRender)renderer.render(scene,camera);'
          )
          .replace(
            '  const missionHUD = createMissionHUD();',
            `window.controllerBattle={get actor(){return actor},get state(){return state},get energy(){return energy},get ammo(){return ammo},get yaw(){return yaw},get pitch(){return pitch},get fire(){return mouseDown},get aiming(){return aiming},get keys(){return [...keys]},tick(){scene.updateMatrixWorld(true);frame(previous+40)},prepare(){arrivalScene.skip();moments.skip();missionEnding.skip();resumeProtection=999;},clear(){for(const e of enemies)if(!e.dead)damageEnemy(e,100000,{guardResolved:true})}};const missionHUD = createMissionHUD();`
          );
      if (filename === 'hub.js')
        source += `;window.controllerShip={get world(){return world},tick(){frame(previous+40)}};`;
      if (filename === 'kaiju.js')
        source += `;window.controllerMonster={get state(){return encounter},get controls(){return controls()},get world(){return world},tick(){frame(previous+40)}};`;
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
    patterns: ['geonosis.js', 'gamepad-controls.js', 'hub.js', 'kaiju.js'].map((name) => ({
      urlPattern: '*/' + name,
      requestStage: 'Request',
    })),
  });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.requestAnimationFrame=()=>1;window.reviewPad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.reviewPad]});window.padNow=0;window.stepPad=()=>{window.controllerStep(window.padNow+=20)};`,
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

  const step = () => evaluate('stepPad();true');
  const button = async (index, tick = '') => {
    await evaluate(`reviewPad.buttons[${index}]={pressed:true,value:1};stepPad();${tick};true`);
    await evaluate(`reviewPad.buttons[${index}]={pressed:false,value:0};stepPad();true`);
  };
  await navigate('/hub.html?panel=frontline');
  await waitFor(() => evaluate(`!!window.controllerShip?.world && !!window.controllerStep`), 90000);
  await evaluate(`controllerShip.tick();dispatchEvent(new Event('focus'));stepPad();true`);
  await evaluate(`document.getElementById('frontline-difficulty').focus();true`);
  await button(15);
  assert.equal(await evaluate(`document.getElementById('frontline-difficulty').value`), 'hard');
  await button(14);
  assert.equal(await evaluate(`document.getElementById('frontline-difficulty').value`), 'medium');
  await button(1);
  await click('#ship-help');
  await evaluate(`controllerShip.tick();stepPad();true`);
  await evaluate(
    `document.querySelector('.controller-settings').open=true;document.getElementById('controller-deadzone').focus();true`
  );
  await button(15);
  assert.equal(
    await evaluate(`JSON.parse(localStorage.getItem('outer-rim-controller-v1')).deadzone`),
    0.28
  );
  await evaluate(
    `document.getElementById('controller-deadzone').value='0.18';document.getElementById('controller-deadzone').dispatchEvent(new Event('change'));true`
  );
  await button(1);
  assert.equal(await evaluate(`document.getElementById('ship-dialog').open`), false);
  const start = await evaluate(`controllerShip.world.actor.root.position.toArray()`);
  await evaluate(
    `reviewPad.axes[1]=-0.5;stepPad();for(let i=0;i<10;i++)controllerShip.tick();true`
  );
  const partial = await evaluate(`controllerShip.world.actor.root.position.toArray()`);
  await evaluate(
    `controllerShip.world.actor.root.position.fromArray(${JSON.stringify(start)});reviewPad.axes[1]=-1;stepPad();for(let i=0;i<10;i++)controllerShip.tick();true`
  );
  const full = await evaluate(`controllerShip.world.actor.root.position.toArray()`);
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  assert(
    distance(partial, start) > 0 && distance(full, start) > distance(partial, start) * 1.5,
    'Ship movement preserves stick magnitude'
  );
  await evaluate(`reviewPad.axes[1]=0;stepPad();true`);
  console.log('Controller ship menus, settings and analog movement passed');
  await navigate('/geonosis.html?hero=rex&planet=geonosis&practice=1');
  await waitFor(
    () => evaluate(`window.controllerBattle?.state==='menu' && !!window.controllerStep`),
    90000
  );
  await evaluate(
    `dispatchEvent(new Event('focus'));stepPad();document.getElementById('deploy').focus();true`
  );
  await button(0);
  await evaluate(
    `controllerBattle.prepare();controllerBattle.tick();controllerBattle.clear();stepPad();true`
  );
  assert.equal(await evaluate(`controllerBattle.state`), 'playing');
  const baseline = await evaluate(`controllerBattle.actor.root.position.toArray()`);
  await evaluate(
    `reviewPad.axes[1]=-0.5;stepPad();for(let i=0;i<15;i++)controllerBattle.tick();true`
  );
  const groundPartial = await evaluate(`controllerBattle.actor.root.position.toArray()`);
  await evaluate(
    `controllerBattle.actor.root.position.fromArray(${JSON.stringify(baseline)});reviewPad.axes[1]=-1;stepPad();for(let i=0;i<15;i++)controllerBattle.tick();true`
  );
  const groundFull = await evaluate(`controllerBattle.actor.root.position.toArray()`);
  assert(
    distance(groundFull, baseline) > distance(groundPartial, baseline) * 1.5,
    'Ground movement preserves stick magnitude'
  );
  await evaluate(
    `reviewPad.axes[1]=0;stepPad();reviewPad.buttons[3]={pressed:true,value:1};stepPad();reviewPad.buttons[4]={pressed:true,value:1};reviewPad.buttons[7]={pressed:true,value:1};stepPad();for(let i=0;i<4;i++)controllerBattle.tick();true`
  );
  assert.equal(
    await evaluate(`controllerBattle.energy`),
    100,
    'Holding triangle blocks ability energy spending'
  );
  assert.equal(await evaluate(`controllerBattle.ammo`), 24, 'Holding triangle blocks firing');
  await evaluate(
    `for(const i of [3,4,7])reviewPad.buttons[i]={pressed:false,value:0};stepPad();true`
  );
  await button(4);
  assert(await evaluate(`controllerBattle.energy<100`), 'L1 invokes the real personal ability');
  await evaluate(`reviewPad.axes[2]=0.6;stepPad();true`);
  const lookStart = await evaluate(`controllerBattle.yaw`);
  await step();
  const freeTurn = Math.abs((await evaluate(`controllerBattle.yaw`)) - lookStart);
  await evaluate(`reviewPad.buttons[6]={pressed:true,value:1};stepPad();true`);
  const aimedStart = await evaluate(`controllerBattle.yaw`);
  await step();
  const aimedTurn = Math.abs((await evaluate(`controllerBattle.yaw`)) - aimedStart);
  console.log('Look deltas', { freeTurn, aimedTurn });
  assert(Math.abs(aimedTurn / freeTurn - 0.5) < 0.01, 'L2 steadies look without snapping aim');
  await evaluate(`reviewPad.axes[2]=0;reviewPad.buttons[7]={pressed:true,value:1};stepPad();true`);
  assert.equal(await evaluate(`controllerBattle.fire && controllerBattle.aiming`), true);
  await evaluate(`dispatchEvent(new Event('blur'));stepPad();true`);
  assert.equal(
    await evaluate(
      `controllerBattle.fire || controllerBattle.aiming || controllerBattle.keys.length>0`
    ),
    false
  );
  await evaluate(`dispatchEvent(new Event('focus'));stepPad();true`);
  assert.equal(
    await evaluate(`controllerBattle.fire || controllerBattle.aiming`),
    false,
    'Refocus requires trigger release'
  );
  await evaluate(`for(const b of reviewPad.buttons){b.pressed=false;b.value=0}stepPad();true`);
  if (await evaluate(`controllerBattle.state==='paused'`)) await button(1);
  await button(9);
  assert.equal(await evaluate(`controllerBattle.state`), 'paused');
  await evaluate(
    `document.querySelector('.controller-settings').open=true;stepPad();document.getElementById('controller-deadzone').scrollIntoView({block:'center'});true`
  );
  await evaluate(`for(let i=0;i<15;i++)stepPad();true`);
  assert.match(
    await evaluate(`document.getElementById('current-controls').textContent`),
    /Left stick.*R2/
  );
  assert.match(await evaluate(`document.getElementById('pause-ability').textContent`), /L1/);
  const screenshot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('browser-review/controller-settings.png', Buffer.from(screenshot.data, 'base64'));
  await button(1);
  assert.equal(await evaluate(`controllerBattle.state`), 'playing');
  await evaluate(
    `reviewPad.buttons[7]={pressed:true,value:1};stepPad();reviewPad.connected=false;dispatchEvent(new Event('gamepaddisconnected'));stepPad();true`
  );
  assert.equal(await evaluate(`controllerBattle.fire`), false);
  await evaluate(`reviewPad.connected=true;stepPad();true`);
  assert.equal(
    await evaluate(`controllerBattle.fire`),
    false,
    'Reconnect requires trigger release'
  );
  await evaluate(`reviewPad.buttons[7]={pressed:false,value:0};stepPad();true`);
  console.log('Controller ground input, steady aim and disconnect safety passed');
  await navigate(
    '/kaiju.html?beast=gorog&blaster=rex&saber=anakin&difficulty=training&quality=performance'
  );
  await waitFor(
    () =>
      evaluate(
        `!!window.controllerMonster?.world && !!window.controllerStep && document.getElementById('briefing')?.open`
      ),
    90000
  );
  await evaluate(
    `dispatchEvent(new Event('focus'));stepPad();document.getElementById('deploy').focus();true`
  );
  await button(0);
  await evaluate(
    `controllerMonster.state.transition=0;controllerMonster.state.nextAttack=999;controllerMonster.tick();stepPad();true`
  );
  assert.equal(await evaluate(`controllerMonster.state.status`), 'playing');
  await evaluate(`reviewPad.axes[1]=-0.5;stepPad();true`);
  const controls = await evaluate(`controllerMonster.controls`);
  assert(
    Math.hypot(controls.x, controls.z) > 0 && Math.hypot(controls.x, controls.z) < 0.6,
    'Kaiju retains analog movement'
  );
  await evaluate(`reviewPad.axes[1]=0;stepPad();true`);
  await button(0, 'controllerMonster.tick()');
  assert(
    await evaluate(`controllerMonster.state.player.y>0 || controllerMonster.state.player.vy>0`),
    'Controller jumps in Kaiju'
  );
  await button(9);
  assert.equal(await evaluate(`controllerMonster.state.status`), 'paused');
  await button(1);
  assert.equal(await evaluate(`controllerMonster.state.status`), 'playing');
  assert.deepEqual(errors, [], 'No browser errors');
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    [],
    'No missing game assets'
  );
  console.log(
    'Controller review passed: menus/settings, analog ship/ground/Kaiju movement, deploy, aiming assistance, attack, pause, blur/disconnect/reconnect safety and prompts'
  );
} finally {
  socket?.close();
  chrome.kill();
}
