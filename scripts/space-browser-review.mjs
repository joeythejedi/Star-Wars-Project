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
    `--user-data-dir=${process.env.RUNNER_TEMP || '/tmp'}/outer-rim-space-${process.pid}`,
    'about:blank',
  ],
  { stdio: 'ignore', detached: true }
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
      if (filename === 'space.js')
        source = source
          .replaceAll('world.draw();', 'if(window.reviewRender)world.draw();')
          .replace(
            'keepGameHostAwake();',
            `window.flightReview={get sim(){return sim},get run(){return run},get world(){return world},get keys(){return [...keys]},tick(){frame(previous+40)}};keepGameHostAwake();`
          );
      if (filename === 'hub.js')
        source += `;window.shipReview={get world(){return world},tick(){frame(previous+40)}};`;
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
      userGesture: true,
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
    patterns: ['space.js', 'gamepad-controls.js', 'hub.js'].map((name) => ({
      urlPattern: '*/' + name,
      requestStage: 'Request',
    })),
  });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.reviewAudio=[];const NativeReviewAudio=window.Audio;window.Audio=function(...args){const a=new NativeReviewAudio(...args);reviewAudio.push(a);return a};window.Audio.prototype=NativeReviewAudio.prototype;window.requestAnimationFrame=()=>1;window.reviewPad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.reviewPad]});window.padNow=0;window.stepPad=()=>{window.controllerStep(window.padNow+=20)};`,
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
  const shot = async (name) => {
    await evaluate('flightReview.world.draw();true');
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`browser-review/space-${name}.png`, Buffer.from(r.data, 'base64'));
  };
  async function station(side) {
    await navigate('/hub.html?side=' + side);
    await waitFor(() => evaluate('!!window.shipReview?.world'), 90000);
    assert.equal(await evaluate(`shipReview.world.stations.filter(s=>s.id==='space').length`), 1);
    await evaluate(
      `document.querySelector('#ship-dialog').close();shipReview.world.focus('space');shipReview.tick();document.activeElement.blur();true`
    );
    assert(
      await evaluate(
        `(()=>{const safe=shipReview.world.safe,q=[[0,10]],seen=new Set(['0,10']);for(let i=0;i<q.length;i++){const[x,z]=q[i];if(Math.hypot(x+7,z-16)<3.5)return true;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,k=a+','+b;if(!seen.has(k)&&safe(a,b)){seen.add(k);q.push([a,b]);}}}return false;})()`
      ),
      'Station is reachable through actual deck blockers'
    );
    assert.equal(await evaluate('shipReview.world.near?.id'), 'space');
    await key('KeyF', 'f', 70);
    assert(
      await evaluate(
        `document.querySelector('#ship-dialog').open&&!!document.querySelector('#space-launch')`
      )
    );
  }
  await station('dark');
  await station('light');
  await evaluate(
    `document.getElementById('space-craft').value='strike';document.getElementById('space-difficulty').value='hard';true`
  );
  const story = await evaluate(`localStorage.getItem('outer-rim-fleet-v1')`);
  await evaluate(
    `localStorage.setItem('outer-rim-3d-checkpoint-v2','unrelated-story-checkpoint');true`
  );
  await click('#space-launch');
  await waitFor(() => evaluate('!!window.flightReview?.world'), 90000);
  if (
    await evaluate(
      `!document.getElementById('deploy-space').hidden&&!document.getElementById('space-panel').hidden`
    )
  )
    await click('#deploy-space');
  await evaluate('flightReview.tick();true');
  assert.equal(await evaluate('flightReview.sim.status'), 'playing');
  await waitFor(() =>
    evaluate(`reviewAudio.some(a=>a.src.includes('ship-engine.mp3')&&!a.paused&&a.readyState>=2)`)
  );
  await waitFor(() =>
    evaluate(
      `import('./src/audio/score-library.js').then(({scorePools})=>reviewAudio.some(a=>scorePools.flight.some(name=>a.src.endsWith('/'+name+'.mp3'))&&!a.paused&&a.readyState>=2))`
    )
  );

  assert.equal(
    await evaluate(`document.querySelector('.voice-settings').closest('#space-panel')!==null`),
    true
  );
  // Real standard controller input enters the production adapter, including neutral arming.
  await evaluate(
    `dispatchEvent(new Event('focus'));stepPad();reviewPad.axes[0]=.5;stepPad();for(let i=0;i<12;i++)flightReview.tick();true`
  );
  assert((await evaluate('flightReview.sim.player.yaw')) > 0.05);
  await evaluate(`reviewPad.axes[0]=0;stepPad();true`);
  await button(9);
  assert.equal(await evaluate('flightReview.sim.status'), 'paused');
  assert(
    await evaluate('reviewAudio.every(a=>a.paused)'),
    'Engine, music and pilot media pause with flight'
  );
  const paused = await evaluate('JSON.stringify(flightReview.sim)');
  await evaluate('for(let i=0;i<20;i++)flightReview.tick();true');
  assert.equal(await evaluate('JSON.stringify(flightReview.sim)'), paused);
  await shot('pause');
  await button(9);
  assert.equal(await evaluate('flightReview.sim.status'), 'playing');
  await evaluate(`reviewPad.axes[0]=0;reviewPad.axes[1]=0;stepPad();true`);
  // Retry a genuine incoming-projectile defeat, preserving the current secured stage.
  await evaluate(
    `const s=flightReview.sim,p=s.player;p.hp=1;p.shield=0;p.invulnerable=0;s.bolts.push({id:999,owner:'enemy',x:p.x,y:p.y,z:p.z-6,dir:{x:0,y:0,z:1},speed:160,damage:20,life:1});flightReview.tick();true`
  );
  assert.equal(await evaluate('flightReview.sim.status'), 'lost');
  assert.equal(await evaluate('flightReview.run.stage'), 0);
  await click('#retry-space');
  assert.equal(await evaluate('flightReview.sim.status'), 'playing');
  assert.equal(await evaluate('flightReview.run.losses'), 1);
  // This pilot supplies actual mouse/key events, never damages a target or advances a stage.
  const pilot = `(async()=>{
    const {spaceTargets}=await import('./src/modes/starfighter/space-combat.js'),held=new Set();
    const set=(code,on)=>{if(on&&!held.has(code)){dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));held.add(code);}else if(!on&&held.has(code)){dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}));held.delete(code);}};
    const mouse=new MouseEvent('mousedown',{button:0,bubbles:true});Object.defineProperty(mouse,'gamepad',{value:true});document.getElementById('space-view').dispatchEvent(mouse);
    let frames=0;for(;frames<9000&&flightReview.sim.status==='playing';frames++){
      const s=flightReview.sim,p=s.player,targets=spaceTargets(s);let t=targets.find(t=>t.id===s.selected)||targets[0];
      if(s.stage===1&&(Math.hypot(p.x-s.escort.x,p.y-s.escort.y,p.z-s.escort.z)>125||!t))t={x:s.escort.x,y:s.escort.y+15,z:s.escort.z-25};t||={x:0,y:0,z:0};
      const x=t.x-p.x,y=t.y-p.y,z=t.z-p.z,r=Math.hypot(x,y,z),a=Math.atan2(x,-z)-p.yaw,yaw=Math.atan2(Math.sin(a),Math.cos(a)),pitch=Math.asin(y/(r||1))-p.pitch;
      const e=new MouseEvent('mousemove',{bubbles:true});Object.defineProperties(e,{gamepad:{value:true},movementX:{value:yaw*.2/.002},movementY:{value:-pitch*.2/.002}});dispatchEvent(e);
      set('Space',r<90);set('KeyR',s.lockTime>1);set('KeyE',s.bolts.some(b=>b.owner==='enemy'&&b.guided&&Math.hypot(b.x-p.x,b.y-p.y,b.z-p.z)<160));flightReview.tick();
    }
    for(const code of held)dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}));dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true}));return {status:flightReview.sim.status,saved:flightReview.run.stage,frames};
  })()`;
  const first = await evaluate(pilot);
  assert.equal(first.status, 'secured');
  assert.equal(first.saved, 1);
  await shot('secured');
  await navigate('/space.html?run=' + (await evaluate('flightReview.run.id')));
  await waitFor(() => evaluate('!!window.flightReview?.world'), 90000);
  assert.equal(await evaluate('flightReview.sim.stage'), 1);
  if (
    await evaluate(
      `!document.getElementById('deploy-space').hidden&&!document.getElementById('space-panel').hidden`
    )
  )
    await click('#deploy-space');
  await evaluate('flightReview.tick();true');
  const laserVisibility = await evaluate(
    `(async()=>{const {THREE}=await import('./src/world/geometry/frontlines-primitives.js');const mouse=new MouseEvent('mousedown',{button:0,bubbles:true});Object.defineProperty(mouse,'gamepad',{value:true});document.getElementById('space-view').dispatchEvent(mouse);for(let i=0;i<8;i++)flightReview.tick();dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));const pool=flightReview.world.scene.getObjectByName('SpaceBoltPool');let calls=0;pool.onBeforeRender=()=>calls++;pool.boundingSphere=new THREE.Sphere(new THREE.Vector3(9000,9000,9000),.1);pool.frustumCulled=true;flightReview.world.draw();const hidden=calls;pool.frustumCulled=false;flightReview.world.draw();return {hidden,visible:calls,count:pool.count};})()`
  );
  assert.equal(laserVisibility.hidden, 0);
  assert(
    laserVisibility.visible > 0 && laserVisibility.count > 0,
    'Live escort lasers remain rendered despite obsolete bounds'
  );
  await shot('escort');
  const second = await evaluate(pilot);
  assert.equal(second.status, 'secured');
  assert.equal(second.saved, 2);
  await click('#continue-space');
  await evaluate('flightReview.tick();true');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await waitFor(() => evaluate('Math.abs(flightReview.world.camera.aspect-1440/900)<.001'));
  await evaluate('flightReview.tick();true');
  await shot('frigate');
  const finale = await evaluate(pilot);
  assert.equal(finale.status, 'won');
  assert.equal(finale.saved, 3);
  await shot('victory');
  assert.equal(
    await evaluate(
      `JSON.parse(localStorage.getItem('outer-rim-space-operations-v1')).records['light:strike:hard'].clears`
    ),
    1
  );
  assert.equal(await evaluate(`localStorage.getItem('outer-rim-fleet-v1')`), story);
  assert.equal(
    await evaluate(`localStorage.getItem('outer-rim-3d-checkpoint-v2')`),
    'unrelated-story-checkpoint'
  );
  await click('#space-back');
  await waitFor(() => evaluate('!!document.querySelector("#space-launch")'), 90000);
  // A blocked save pauses safely and the retry completes the pending transaction.
  await click('#space-launch');
  await waitFor(() => evaluate('!!window.flightReview?.world'), 90000);
  if (
    await evaluate(
      `!document.getElementById('deploy-space').hidden&&!document.getElementById('space-panel').hidden`
    )
  )
    await click('#deploy-space');
  await evaluate(
    `window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='outer-rim-space-operations-v1')throw Error('Review storage full');return originalSetItem.call(this,k,v)};true`
  );
  await key('Escape', 'Escape', 27);
  assert.equal(await evaluate('flightReview.sim.status'), 'paused');
  assert(await evaluate(`!document.getElementById('save-error').hidden`));
  await evaluate('Storage.prototype.setItem=originalSetItem;true');
  await click('#retry-save');
  assert(await evaluate(`!document.getElementById('resume').hidden`));
  await click('#resume');
  // Claiming the run elsewhere must not overwrite that new lease.
  await evaluate(
    `(async()=>{const {claimSpaceOperation}=await import('./src/modes/starfighter/space-records.js');claimSpaceOperation(localStorage,flightReview.run.id,'other-tab');})()`
  );
  await key('Escape', 'Escape', 27);
  assert(await evaluate(`!document.getElementById('save-error').hidden`));
  assert.equal(
    await evaluate(`JSON.parse(localStorage.getItem('outer-rim-space-operations-v1')).run.attempt`),
    'other-tab'
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    []
  );
  console.log(
    'Space review passed: both physical stations, controller/flight/pause, real defeat/retry, Hard flight through all stages, reload, records, ship return, save rejection and stale-tab protection'
  );
} finally {
  socket?.close();
  try {
    process.kill(-chrome.pid, 'SIGTERM');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}
