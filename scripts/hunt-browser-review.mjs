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
      const name = new URL(request.request.url).pathname.endsWith('/src/modes/kaiju/kaiju.js')
        ? 'kaiju.js'
        : 'geonosis.js';
      let source = readFileSync(sourceFile(name), 'utf8');
      if (name === 'geonosis.js')
        source = source
          .replaceAll(
            'renderer.render(scene, camera);',
            'if(window.reviewRender)renderer.render(scene,camera);'
          )
          .replace(
            '  const missionHUD = createMissionHUD();',
            `window.huntReview={scene,camera,renderer,relays,layout,get trail(){return storyTrail},get actor(){return actor},enemies,hit:damageEnemy,get state(){return state},tick(){scene.updateMatrixWorld(true);frame(previous+40)},prepare(){arrivalScene.skip();moments.skip();missionEnding.skip();resumeProtection=999;sortie.restore({...sortie.snapshot(),phase:'operations',opening:0})},moveTo(p){actor.root.position.copy(p);velocityY=0;jumps=0;},saveCheckpoint};const missionHUD = createMissionHUD();`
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

  await navigate('/hub.html?panel=hunt');
  await waitFor(
    () => evaluate(`document.body.textContent.includes('Character field assignments')`),
    90000
  );
  assert(await evaluate(`!document.getElementById('hunt-launch')`));
  for (const [id, hero, difficulty] of [
    ['story-hunter-ravine', 'hunter', 'master'],
    ['story-barriss-sled', 'barriss', 'story'],
    ['story-bossk-basin', 'bossk', 'master'],
  ]) {
    const path =
      '/geonosis.html?' +
      new URLSearchParams({ practiceChapter: id, hero, difficulty, seed: '42' });
    await navigate(path);
    await waitFor(() => evaluate(`!!window.huntReview`), 90000);
    assert(await evaluate(`huntReview.trail.enabled`));
    await click('#deploy');
    await evaluate(`huntReview.prepare();huntReview.tick();true`);
    for (let i = 0; i < 3; i++) {
      await evaluate(
        `huntReview.prepare();huntReview.moveTo(huntReview.relays[${i}].group.position.clone().add({x:0,y:0,z:2}));huntReview.tick();true`
      );
      await key('KeyF', 'f', 70);
      await evaluate(`huntReview.tick();true`);
      if (i < 2)
        assert(
          await evaluate(`!huntReview.relays[${i}].active`),
          JSON.stringify(
            await evaluate(
              `({i:${i},state:huntReview.state,position:huntReview.actor.root.position.toArray(),relay:huntReview.relays[${i}].group.position.toArray(),objective:document.getElementById('objective').textContent,prompt:document.getElementById('prompt')?.textContent})`
            )
          )
        );
    }
    assert(await evaluate(`huntReview.relays[2].challengeComplete && huntReview.relays[2].active`));
    if (hero === 'barriss') {
      await key('KeyE', 'e', 69);
      await evaluate(`huntReview.tick();true`);
      assert(
        await evaluate(`huntReview.trail.patients[0].hp>=55`),
        'Personal medical E heals the actual mission patient'
      );
    }
    const pausedProgress = await evaluate(`huntReview.relays[2].progress`);
    await key('Escape', 'Escape', 27);
    assert.equal(await evaluate(`huntReview.state`), 'paused');
    await evaluate(`for(let i=0;i<10;i++)huntReview.tick();true`);
    assert.equal(await evaluate(`huntReview.relays[2].progress`), pausedProgress);
    await click('#resume');
    assert(
      await evaluate(`huntReview.saveCheckpoint()`),
      'Field assignments use ordinary checkpoints'
    );
    await send('Page.reload');
    await waitFor(() => evaluate(`!!window.huntReview`), 90000);
    await click('#resume-checkpoint');
    await evaluate(`huntReview.prepare();huntReview.tick();true`);
    assert(await evaluate(`huntReview.relays[2].challengeComplete`), 'Finale restored');
    if (hero === 'bossk') {
      assert.equal(
        await evaluate(`huntReview.enemies.filter(e=>e.variant==='boss-security'&&!e.dead).length`),
        1
      );
      await evaluate(
        `for(const e of huntReview.enemies)if(e.objectiveBoss)huntReview.hit(e,100000,{guardResolved:true});huntReview.tick();true`
      );
    } else {
      await evaluate(
        `huntReview.moveTo(huntReview.relays[2].group.position.clone().add({x:0,y:0,z:2}));true`
      );
      await send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        code: 'KeyF',
        key: 'f',
        windowsVirtualKeyCode: 70,
      });
      await evaluate(`for(let i=0;i<170;i++)huntReview.tick();true`);
      await send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        code: 'KeyF',
        key: 'f',
        windowsVirtualKeyCode: 70,
      });
    }
    assert(await evaluate(`huntReview.relays.every(r=>!r.active)`), 'Distinct finale completes');
    await evaluate(`huntReview.renderer.render(huntReview.scene,huntReview.camera);true`);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync('browser-review/' + id + '.png', Buffer.from(shot.data, 'base64'));
    await evaluate(
      `huntReview.moveTo(huntReview.actor.root.position.clone().set(huntReview.layout.exit[0],0,huntReview.layout.exit[1]));for(let i=0;i<30;i++)huntReview.tick();true`
    );
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code: 'KeyF',
      key: 'f',
      windowsVirtualKeyCode: 70,
    });
    await evaluate(`for(let i=0;i<250;i++){huntReview.tick();}true`);
    await send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code: 'KeyF',
      key: 'f',
      windowsVirtualKeyCode: 70,
    });
    console.log('Reviewed ' + id);
    assert.equal(
      await evaluate(`huntReview.state`),
      'ended',
      'Normal extraction, without Kaiju handoff'
    );
  }
  await navigate('/geonosis.html?hunt=old');
  await waitFor(() => evaluate(`!!window.huntReview`), 90000);
  assert(
    await evaluate(
      `document.getElementById('deploy').disabled && document.body.textContent.includes('retired')`
    )
  );
  await navigate('/kaiju.html?hunt=old');
  await waitFor(
    () => evaluate(`document.getElementById('fatal')?.textContent.includes('retired')`),
    90000
  );
  assert.deepEqual(errors, [], 'No browser exceptions or console errors');
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    [],
    'No failed assets'
  );
  console.log(
    'Story field assignments passed: retired station/deep link, all three native F trails, personal medical E, checkpoint reload, captain settlement and ordinary extraction. Combat damage and navigation are controlled fixtures.'
  );
} finally {
  socket?.close();
  chrome.kill();
}
