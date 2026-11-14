import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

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
    `--user-data-dir=${process.env.RUNNER_TEMP || '/tmp'}/outer-rim-presentation-${process.pid}`,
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
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
    window.reviewAudio=[];const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){reviewAudio.push(this.src);return play.call(this)};
    window.reviewPanners=[];const Context=window.AudioContext;
    window.AudioContext=class extends Context {createPanner(){const p=super.createPanner();reviewPanners.push(p);return p;}};
  `,
  });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Page.navigate', {
    url: `${baseURL}/kaiju.html?beast=geonosian-queen&saber=shaakti&blaster=rex&difficulty=training&quality=performance`,
  });
  await waitFor(() =>
    evaluate(
      `document.getElementById('briefing')?.open && !!document.getElementById('deploy')?.onclick`
    )
  );
  await evaluate(`document.getElementById('deploy').focus();true`);
  const deploy = await evaluate(
    `(()=>{const r=document.getElementById('deploy').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`
  );
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    ...deploy,
    button: 'left',
    clickCount: 1,
  });
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    ...deploy,
    button: 'left',
    clickCount: 1,
  });
  console.log('Deployed presentation fixture');
  await waitFor(() =>
    evaluate(
      `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');return s.status==='playing'})()`
    )
  );
  await evaluate(
    `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');s.transition=0;s.nextAttack=999;s.player.invulnerable=999;s.recovery=20;s.recoveryFrom='royal-screech';s.hazards=[];s.minions=[];Object.assign(s.player,{x:s.targets[0].x,z:s.targets[0].z});return true})()`
  );
  const hold = async (code, keyName, keyCode) =>
    send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code,
      key: keyName,
      windowsVirtualKeyCode: keyCode,
    });
  const release = async (code, keyName, keyCode) =>
    send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code,
      key: keyName,
      windowsVirtualKeyCode: keyCode,
    });
  await hold('KeyF', 'f', 70);
  await waitFor(() =>
    evaluate(
      `!document.getElementById('interaction').hidden && document.getElementById('interaction-progress').value>.1`
    )
  );
  const holdUI = await evaluate(
    `(()=>{const r=document.getElementById('interaction').getBoundingClientRect();return {top:r.top,middle:r.x+r.width/2,width:innerWidth}})()`
  );
  assert(
    holdUI.top < 250 && Math.abs(holdUI.middle - holdUI.width / 2) < 10,
    'Held interaction stays near top centre'
  );
  await waitFor(() =>
    evaluate(
      `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');return s.completed===1})()`
    )
  );
  await release('KeyF', 'f', 70);
  await waitFor(() => evaluate(`reviewAudio.some(s=>s.includes('gong-complete.mp3'))`));
  assert.equal(
    await evaluate(`reviewAudio.some(s=>s.includes('terminal-start.mp3'))`),
    false,
    'Physical gongs must not use terminal beeps'
  );
  console.log('Native F hold, top-centre progress and distinct gong completion passed');
  // Exercise an actual personal ability, then check pause/reset ownership.
  await evaluate(
    `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');const {stepKaiju,hitKaijuTarget}=await import('./src/modes/kaiju/kaiju-simulation.js');for(const target of s.targets.filter(t=>!t.done)){s.recovery=20;s.recoveryFrom='royal-screech';Object.assign(s.player,{x:target.x,z:target.z});for(let i=0;i<33;i++)stepKaiju(s,{interact:true},.05);}s.recovery=20;while(s.phase===0)hitKaijuTarget(s,'weak',120);s.transition=0;s.holdingF=false;s.team.saber.hp=100;s.team.saber.cooldown=0;s.team.saber.energy=100;s.recovery=0;return true})()`
  );
  await delay(150);
  console.log(
    'Healing fixture',
    await evaluate(
      `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');return {status:s.status,phase:s.phase,transition:s.transition,health:s.team.saber.hp,role:s.config.saber}})()`
    )
  );
  await hold('KeyE', 'e', 69);
  await waitFor(() =>
    evaluate(
      `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');return s.team.saber.cooldown>0})()`
    )
  );
  await release('KeyE', 'e', 69);
  await waitFor(() =>
    evaluate(
      `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');return s.team.saber.hp>100 && s.abilityVisual?.healing===true})()`
    )
  );
  assert.match(
    await evaluate(`document.getElementById('ability-effect-saber').textContent`),
    /ACTIVE/
  );
  await key('Escape', 'Escape', 27);
  await waitFor(() => evaluate(`document.getElementById('pause-menu').open`));
  const paused = await evaluate(
    `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');return [s.time,s.abilityVisual.elapsed,s.team.saber.hp]})()`
  );
  await delay(250);
  assert.deepEqual(
    await evaluate(
      `(async()=>{const {encounter:s}=await import('./src/modes/kaiju/kaiju.js');return [s.time,s.abilityVisual.elapsed,s.team.saber.hp]})()`
    ),
    paused,
    'Pause freezes health and effect clocks'
  );
  await evaluate(`document.getElementById('resume').click();true`);
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1440, 900],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await delay(200);
    const overlaps = await evaluate(
      `(()=>{const a=document.querySelector('.boss-bar').getBoundingClientRect(),b=document.querySelector('header>div').getBoundingClientRect();return Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)})()`
    );
    assert.equal(overlaps, false, `Health/controls overlap at ${width}`);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`browser-review/presentation-${width}.png`, Buffer.from(shot.data, 'base64'));
  }
  console.log('Personal healing, paused effect clocks and three laptop HUD layouts passed');
  // A real media element is routed through the same positional voice controller as gameplay.
  await evaluate(
    `(async()=>{const {createVoiceAudio}=await import('./src/audio/voice-audio.js');window.reviewVoice=createVoiceAudio({hero:'rex'});reviewVoice.setListener({x:0,y:0,z:0},{x:0,y:0,z:-1});window.reviewTimer=setInterval(()=>reviewVoice.update(.05,{active:true}),50);return true})()`
  );
  await key('ShiftLeft', 'Shift', 16);
  await evaluate(`reviewVoice.emit('death',{speaker:'enemy-droid',position:{x:-6,y:1,z:-4}});true`);
  await waitFor(() =>
    evaluate(
      `reviewPanners.some(p=>p.positionX.value===-6&&p.panningModel==='HRTF') && reviewAudio.some(s=>s.includes('/enemy-droid.mp3'))`
    )
  );
  await evaluate(`reviewVoice.reset('rex');reviewVoice.emit('arrival');true`);
  await waitFor(() =>
    evaluate(
      `reviewPanners.some(p=>p.positionX.value===0&&p.positionZ.value===-1) && reviewAudio.some(s=>s.includes('/rex.mp3'))`
    )
  );
  await evaluate(`reviewVoice.dispose();clearInterval(reviewTimer);true`);
  console.log('Real positional voice playback and centred narration passed');
  assert.deepEqual(errors, [], 'No browser exceptions or console errors');
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    [],
    'No failed assets'
  );
  console.log('Presentation regression review passed');
} finally {
  socket?.close();
  chrome.kill();
}
