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
  const pilot = `(async()=>{
    const{spaceTargets,spaceStage,spaceSegmentBox,spaceSegmentSphere}=await import('./src/modes/starfighter/space-combat.js'),held=new Set();let firing=false;
    const set=(code,on)=>{if(on&&!held.has(code)){dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));held.add(code);}else if(!on&&held.has(code)){dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}));held.delete(code);}};
    let frames=0;for(;frames<18000&&flightReview.sim.status==='playing';frames++){
      const s=flightReview.sim,p=s.player,kind=spaceStage(s),targets=spaceTargets(s);let avoiding=false;let real=['capital','strike','raid'].includes(kind)?targets.find(t=>t.tier!==undefined||t.kind):targets.find(t=>t.id===s.selected)||targets[0],t=real;
      if(kind==='rescue')t=targets[0]||s.pods.find(p=>!p.rescued);
      if(kind==='escort'&&(Math.hypot(p.x-s.escort.x,p.y-s.escort.y,p.z-s.escort.z)>120||!t))t={x:s.escort.x,y:s.escort.y+15,z:s.escort.z-25};
      if(kind==='capital'&&t&&s.solids.some(o=>o.kind==='sphere'?spaceSegmentSphere(p,t,o,o.radius)!==null:spaceSegmentBox(p,t,o)!==null)){avoiding=true;t={x:t.x,y:65,z:t.z+30};}
      t||={x:0,y:30,z:0};
      const x=t.x-p.x,y=t.y-p.y,z=t.z-p.z,r=Math.hypot(x,y,z),a=Math.atan2(x,-z)-p.yaw,yaw=Math.atan2(Math.sin(a),Math.cos(a)),pitch=Math.asin(y/(r||1))-p.pitch;
      const e=new MouseEvent('mousemove',{bubbles:true});Object.defineProperties(e,{gamepad:{value:true},movementX:{value:yaw*.2/.002},movementY:{value:-pitch*.2/.002}});dispatchEvent(e);
      const shoot=(kind!=='rescue'||targets.length)&&Math.abs(yaw)<.15&&Math.abs(pitch)<.15;
      if(!!shoot!==firing){const mouse=new MouseEvent(shoot?'mousedown':'mouseup',{button:0,bubbles:true});Object.defineProperty(mouse,'gamepad',{value:true});(shoot?document.getElementById('space-view'):window).dispatchEvent(mouse);firing=!!shoot;}
      if(real&&s.selected!==real.id){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',bubbles:true}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF',bubbles:true}));}
      set('Space',r<(avoiding?18:95));set('KeyR',s.lockTime>1);set('KeyE',p.hp<s.craft.hull-10);set('KeyT',s.bolts.some(b=>b.owner==='enemy'&&b.guided&&Math.hypot(b.x-p.x,b.y-p.y,b.z-p.z)<160));flightReview.tick();
    }
    for(const code of held)dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}));dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true}));return {status:flightReview.sim.status,saved:flightReview.run.stage,frames,hp:flightReview.sim.player.hp,time:flightReview.sim.time};
  })()`;
  for (const operation of process.env.SPACE_REVIEW_PART === 'abilities'
    ? []
    : process.env.SPACE_REVIEW_EXPANSION === '2'
      ? [
          'ossus-relief',
          'kaas-interdiction',
          'felucia-convoy',
          'ambria-survey',
          'kamino-archive',
          'coruscant-diplomatic',
          'naboo-relief',
          'bracca-salvage',
        ]
      : process.env.SPACE_REVIEW_EXPANSION
        ? [
            'scarif-courier',
            'moncala-relief',
            'corellia-breakout',
            'sullust-gauntlet',
            'kuat-staging',
            'balmorra-salvage',
            'ryloth-night',
            'coruscant-evacuation',
          ]
        : ['geonosis', 'kamino', 'ryloth', 'coruscant']) {
    await navigate('/hub.html?panel=space');
    await waitFor(() => evaluate('!!document.getElementById("space-launch")'), 90000);
    await evaluate(
      `document.getElementById('space-operation').value='${operation}';document.getElementById('space-craft').value='belbullab';document.getElementById('space-difficulty').value='easy';true`
    );
    await click('#space-launch');
    await waitFor(() => evaluate('!!window.flightReview?.world'), 90000);
    if (await evaluate(`!document.getElementById('space-panel').hidden`))
      await click('#deploy-space');
    for (let stage = 0; stage < 3; stage++) {
      await evaluate('flightReview.tick();true');
      if (stage === 0 || stage === 2) await shot(operation + '-' + stage);
      const report = await evaluate(pilot);
      console.log(operation, stage, report);
      assert.equal(report.status, stage === 2 ? 'won' : 'secured');
      assert.equal(report.saved, stage + 1);
      if (stage < 2) await click('#continue-space');
    }
    assert.equal(
      await evaluate(
        `JSON.parse(localStorage.getItem('outer-rim-space-operations-v1')).records['${operation}:light:belbullab:easy'].clears`
      ),
      1
    );
  }
  // Exercise all new personal E paths through production input and presentation.
  for (const craft of process.env.SPACE_REVIEW_EXPANSION === '2'
    ? ['vwing', 'hmp', 'mantis', 'fury']
    : process.env.SPACE_REVIEW_EXPANSION
      ? ['n1', 'arc170', 'trifighter', 'z95', 'v19', 'tieadvanced']
      : ['delta7', 'eta2', 'ywing', 'vulture', 'hyena', 'belbullab']) {
    await navigate('/hub.html?panel=space');
    await waitFor(() => evaluate('!!document.getElementById("space-launch")'), 90000);
    await evaluate(
      `document.getElementById('space-operation').value='rishi';document.getElementById('space-craft').value='${craft}';document.getElementById('space-difficulty').value='easy';true`
    );
    await click('#space-launch');
    await waitFor(() => evaluate('!!window.flightReview?.world'), 90000);
    if (await evaluate(`!document.getElementById('space-panel').hidden`))
      await click('#deploy-space');
    await evaluate(
      `const s=flightReview.sim,p=s.player,e=s.enemies[0];s.enemies.forEach(e=>e.cooldown=999);Object.assign(e,{x:0,y:8,z:95,hp:300,maxHp:300,stun:1});s.selected=e.id;if(['ywing','arc170'].includes(s.config.craft)){s.lock=e.id;s.lockTime=1.1;}if(['belbullab','tieadvanced','mantis'].includes(s.config.craft))p.hp-=40;true`
    );
    await evaluate(
      `dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true}));for(let i=0;i<4;i++)flightReview.tick();dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE',bubbles:true}));true`
    );
    assert(
      await evaluate(
        "flightReview.sim.craft.ability==='countermeasures'?flightReview.sim.player.flare>0:flightReview.sim.player.abilityCooldown>0"
      ),
      craft + ' E activated'
    );
    assert(await evaluate(`document.getElementById('ship-ability').textContent.includes('E ·')`));
    await shot('craft-' + craft);
    await key('Escape', 'Escape', 27);
    const paused = await evaluate('JSON.stringify(flightReview.sim)');
    await evaluate('for(let i=0;i<20;i++)flightReview.tick();true');
    assert.equal(await evaluate('JSON.stringify(flightReview.sim)'), paused);
  }
  await click('#resume');
  await evaluate(
    `flightReview.sim.player.hp-=40;flightReview.sim.player.abilityCooldown=0;flightReview.sim.player.energy=100;dispatchEvent(new Event('focus'));stepPad();true`
  );
  await button(4, 'flightReview.tick()');
  assert(await evaluate('flightReview.sim.player.abilityCooldown>0'));
  assert(await evaluate(`document.getElementById('ship-ability').textContent.startsWith('L1')`));
  await button(5, 'flightReview.tick()');
  assert(await evaluate('flightReview.sim.player.flare>8'));
  assert.deepEqual(errors, []);
  assert.deepEqual(
    missingResources.filter(({ url }) => !url.endsWith('/favicon.ico')),
    []
  );
  console.log(
    (process.env.SPACE_REVIEW_PART === 'abilities'
      ? 'Space abilities passed'
      : 'Space expansion passed') +
      ': new craft/personal powers, records, pause and laptop rendering; full run also covers all selected complete operations through flight inputs'
  );
} finally {
  socket?.close();
  try {
    process.kill(-chrome.pid, 'SIGTERM');
  } catch (e) {
    if (e.code !== 'ESRCH') throw e;
  }
}
