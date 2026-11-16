import { sourceFile } from './source-files.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createGameServer } from '../server.js';
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(task, timeout = 30000) {
  const end = Date.now() + timeout;
  let error;
  while (Date.now() < end) {
    try {
      const v = await task();
      if (v) return v;
    } catch (e) {
      error = e;
    }
    await delay(100);
  }
  throw error || Error('Arena map review timed out');
}
async function browser() {
  const reservation = createServer();
  await new Promise((r) => reservation.listen(0, '127.0.0.1', r));
  const port = reservation.address().port;
  await new Promise((r) => reservation.close(r));
  const process = spawn(
    globalThis.process.env.CHROME_BIN || 'google-chrome',
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=/tmp/outer-rim-online-${globalThis.process.pid}-${port}`,
      'about:blank',
    ],
    { stdio: 'ignore', detached: true }
  );
  const target = await until(async () => {
    const r = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    return r.ok ? r.json() : null;
  });
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.addEventListener('open', r, { once: true });
    ws.addEventListener('error', j, { once: true });
  });
  let serial = 0;
  const pending = new Map(),
    errors = [],
    missing = [];
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++serial;
      const timeout = setTimeout(() => {
        pending.delete(id);
        reject(Error('CDP timeout: ' + method));
      }, 45000);
      pending.set(id, {
        resolve: (v) => {
          clearTimeout(timeout);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timeout);
          reject(e);
        },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
  ws.addEventListener('message', (e) => {
    const p = JSON.parse(e.data);
    if (p.method === 'Runtime.exceptionThrown')
      errors.push(
        p.params.exceptionDetails.exception?.description || p.params.exceptionDetails.text
      );
    if (
      p.method === 'Log.entryAdded' &&
      p.params.entry.level === 'error' &&
      p.params.entry.source !== 'network'
    )
      errors.push(p.params.entry.text);
    if (
      p.method === 'Network.responseReceived' &&
      p.params.response.status >= 400 &&
      !p.params.response.url.endsWith('favicon.ico')
    )
      missing.push(p.params.response.url);
    if (p.method === 'Fetch.requestPaused') {
      const req = p.params,
        name = new URL(req.request.url).pathname.split('/').at(-1);
      let source = readFileSync(sourceFile(name), 'utf8');
      if (name === 'geonosis.js')
        source = source
          .replaceAll(
            'renderer.render(scene, camera);',
            'if(window.reviewRender)renderer.render(scene,camera);'
          )
          .replace(
            '  const missionHUD = createMissionHUD();',
            `globalThis.groundReview={get state(){return state},get hp(){return hp},get energy(){return energy},get elapsed(){return elapsed},get enemies(){return enemies},relays,get actor(){return actor},get pending(){return reinforcements.pending},open:beginFieldChallenge, tick(){frame(previous+40)},prepare(){arrivalScene.skip();moments.skip();resumeProtection=999;sortie.reset(false,mission,[]);for(const e of enemies)if(!e.dead)damageEnemy(e,100000,{guardResolved:true});},moveToRelay(){actor.root.position.copy(relays[0].group.position);velocityY=0;}};const missionHUD = createMissionHUD();`
          );
      if (name === 'field-challenges.js')
        source = source.replace(
          '  return {\n    async open',
          `  globalThis.fieldReview={get data(){return data},get elapsed(){return elapsed},get kind(){return kind},get paused(){return paused},tick(n=1){for(let i=0;i<n;i++)frame(previous+40)}};\n  return {\n    async open`
        );
      send('Fetch.fulfillRequest', {
        requestId: req.requestId,
        responseCode: 200,
        responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }],
        body: Buffer.from(source).toString('base64'),
      }).catch((e) => errors.push(e.message));
      return;
    }
    const task = pending.get(p.id);
    if (task) {
      pending.delete(p.id);
      if (p.error) task.reject(Error(p.error.message));
      else task.resolve(p.result);
    }
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Page.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const click = async (selector) => {
    const pos = await until(() =>
      evaluate(
        `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e||e.hidden||e.disabled)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return r.width>0&&r.height>0?{x:r.x+r.width/2,y:r.y+r.height/2}:null})()`
      )
    );
    for (const type of ['mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, ...pos, button: 'left', clickCount: 1 });
  };
  const set = async (selector, value) =>
    evaluate(
      `(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`
    );
  const key = (type, code, key, windowsVirtualKeyCode) =>
    send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode });
  return {
    errors,
    missing,
    evaluate,
    send,
    click,
    set,
    key,
    async load(url) {
      await send('Page.navigate', { url });
      await until(() => evaluate(`document.readyState==='complete'`), 90000);
    },
    async screenshot(name) {
      const s = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync('browser-review/' + name + '.png', Buffer.from(s.data, 'base64'));
    },
    close() {
      ws.close();
      try {
        globalThis.process.kill(-process.pid, 'SIGKILL');
      } catch {
        process.kill();
      }
    },
  };
}

const server = createGameServer();
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
const page = await browser();
mkdirSync('browser-review', { recursive: true });
const press = async (code, key, number) => {
  await page.key('keyDown', code, key, number);
  await page.key('keyUp', code, key, number);
};
const ticks = (n) => page.evaluate(`fieldReview.tick(${n});true`);
const ground = (n) =>
  page.evaluate(`for(let i=0;i<${n};i++){groundReview.prepare();groundReview.tick()}true`);
const clickCanvas = async (x, y, release = true) => {
  const p = await page.evaluate(
    `(()=>{const c=document.querySelector('.field-challenge canvas');const r=c.getBoundingClientRect();return {x:r.left+${x}/c.width*r.width,y:r.top+${y}/c.height*r.height}})()`
  );
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p });
  await page.send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    ...p,
    button: 'left',
    clickCount: 1,
  });
  if (release)
    await page.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      ...p,
      button: 'left',
      clickCount: 1,
    });
  return p;
};
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.requestAnimationFrame=()=>1;window.reviewRender=false;',
  });
  await page.send('Fetch.enable', {
    patterns: [
      { urlPattern: '*/geonosis.js', requestStage: 'Request' },
      { urlPattern: '*/field-challenges.js', requestStage: 'Request' },
    ],
  });
  const launch = async (chapter) => {
    await page.load(base + '/hub.html');
    await until(
      () => page.evaluate("typeof document.getElementById('ship-help')?.onclick==='function'"),
      90000
    );
    const url = await page.evaluate(
      `(async()=>{const {freeplayURL}=await import('./src/story/frontlines-campaign.js');const {getMission}=await import('./src/story/campaign.js');localStorage.setItem('outer-rim-chronicle-v1','unrelated-classic-sentinel');return freeplayURL(getMission('${chapter}'),'master',17)})()`
    );
    await page.load(base + '/' + url);
    await until(
      () => page.evaluate("!!window.groundReview&&!!document.getElementById('deploy')?.onclick"),
      90000
    );
    await page.click('#deploy');
    await until(() => page.evaluate("groundReview.state==='playing'"), 90000);
    await ground(1);
    await page.evaluate('groundReview.moveToRelay();true');
    const snapshot = await page.evaluate(
      '({hp:groundReview.hp,energy:groundReview.energy,elapsed:groundReview.elapsed})'
    );
    await page.key('keyDown', 'KeyF', 'f', 70);
    await ground(30);
    await page.key('keyUp', 'KeyF', 'f', 70);
    await until(
      () =>
        page.evaluate(
          "groundReview.state==='challenge'&&!document.getElementById('field-begin').disabled"
        ),
      90000
    );
    assert.equal(
      await page.evaluate('fieldReview.kind'),
      {
        'story-hunter-2': 'cargo',
        'story-fives-2': 'valves',
        'story-anakin-2': 'holo-battle',
        'story-tech-2': 'memory',
        'story-echo-2': 'frequency',
        'story-padme-2': 'timing',
        'story-sabine-1': 'signal',
        'story-sabine-2': 'manifest',
        'story-jocasta-1': 'breaker',
        'story-nihilus-2': 'cipher',
        'story-marr-2': 'reactor',
        'story-zannah-2': 'patrol',
      }[chapter]
    );
    assert(await page.evaluate('groundReview.relays[0].active'));
    // Snapshot after the hold: the complete 3D battle must freeze from this moment onward.
    return page.evaluate(
      '({hp:groundReview.hp,energy:groundReview.energy,elapsed:groundReview.elapsed})'
    );
  };
  for (const chapter of [
    'story-hunter-2',
    'story-fives-2',
    'story-anakin-2',
    'story-tech-2',
    'story-echo-2',
    'story-padme-2',
    'story-sabine-1',
    'story-sabine-2',
    'story-jocasta-1',
    'story-nihilus-2',
    'story-marr-2',
    'story-zannah-2',
  ].filter(
    (chapter) =>
      (!process.env.FIELD_REVIEW_IDS ||
        process.env.FIELD_REVIEW_IDS.split(',').includes(chapter)) &&
      (!process.env.FIELD_REVIEW_CHRONICLE ||
        [
          'story-sabine-1',
          'story-sabine-2',
          'story-jocasta-1',
          'story-nihilus-2',
          'story-marr-2',
          'story-zannah-2',
        ].includes(chapter))
  )) {
    const frozen = await launch(chapter);
    const before = await page.evaluate(
      "JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.includes('audio')&&!k.includes('music'))))"
    );
    await page.click('#field-begin');
    await ticks(1);
    // Real pause input freezes this minigame and all surrounding 3D clocks.
    await press('KeyP', 'p', 80);
    const clock = await page.evaluate('fieldReview.elapsed');
    await ticks(80);
    await ground(80);
    assert.equal(await page.evaluate('fieldReview.elapsed'), clock);
    assert.deepEqual(
      await page.evaluate(
        '({hp:groundReview.hp,energy:groundReview.energy,elapsed:groundReview.elapsed})'
      ),
      frozen
    );
    await press('KeyP', 'p', 80);
    assert.equal(await page.evaluate('fieldReview.paused'), false);
    const kind = await page.evaluate('fieldReview.kind');
    await page.screenshot('field-' + kind);
    if (['signal', 'manifest', 'breaker', 'cipher'].includes(kind)) {
      const inputs =
        kind === 'signal'
          ? [5, 6, 7, 8, 4]
          : kind === 'cipher'
            ? [3, 6, 2]
            : kind === 'breaker'
              ? [1, 2, 3]
              : [1, 3, 2, 1];
      for (const n of inputs) {
        await press('Digit' + n, String(n), 48 + n);
        await ticks(1);
      }
      if (kind === 'breaker') await press('Enter', 'Enter', 13);
      await ticks(2);
    }
    if (kind === 'reactor') {
      for (const n of [1, 1, 1, 3, 3, 3]) {
        await press('Digit' + n, String(n), 48 + n);
        await ticks(1);
      }
    }
    if (kind === 'patrol') {
      for (const dir of ['Up', 'Right', 'Right', 'Up', 'Up', 'Up', 'Right', 'Right']) {
        await press('Arrow' + dir, 'Arrow' + dir, 0);
        await ticks(1);
      }
    }
    if (kind === 'cargo') {
      await page.screenshot('field-cargo');
      for (const dir of [
        'right',
        'up',
        'down',
        'right',
        'right',
        'up',
        'right',
        'down',
        'up',
        'right',
        'right',
        'down',
      ]) {
        const code = { right: 'ArrowRight', left: 'ArrowLeft', up: 'ArrowUp', down: 'ArrowDown' }[
          dir
        ];
        await press(
          code,
          code,
          { ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40 }[code]
        );
        await ticks(1);
      }
    }
    if (kind === 'valves') {
      const targets = await page.evaluate('fieldReview.data.terminal.targets');
      for (let i = 0; i < 3; i++) await clickCanvas(200 + i * 200, 65 + (1 - targets[i]) * 255);
      await page.screenshot('field-valves');
      await ticks(51);
    }
    if (kind === 'holo-battle') {
      assert.equal(await page.evaluate('fieldReview.data.battle.state.chapterId'), 'geonosis');
      const start = await page.evaluate('fieldReview.data.battle.state.x');
      await page.key('keyDown', 'KeyD', 'd', 68);
      await ticks(10);
      await page.key('keyUp', 'KeyD', 'd', 68);
      assert.notEqual(await page.evaluate('fieldReview.data.battle.state.x'), start);
      await page.screenshot('field-holo-battle');
      await page.key('keyDown', 'Space', ' ', 32);
      for (let i = 0; i < 800 && (await page.evaluate("groundReview.state==='challenge'")); i++) {
        await page.evaluate(
          `(()=>{const s=fieldReview.data.battle.state;for(const e of s.enemies)if(!e.dead){e.x=s.x+55;e.y=s.y;e.hp=Math.min(e.hp,20);e.stun=5;}fieldReview.tick();return true})()`
        );
      }
      await page.key('keyUp', 'Space', ' ', 32);
      assert.equal(await page.evaluate('fieldReview.data.battle.state.status'), 'won');
    }
    if (kind === 'memory') {
      for (let round = 0; round < 3; round++) {
        await ticks(145);
        await page.screenshot('field-memory-' + round);
        const sequence = await page.evaluate(
          'fieldReview.data.terminal.sequence.slice(0,fieldReview.data.terminal.length)'
        );
        for (const i of sequence) await press('Digit' + (i + 1), String(i + 1), 49 + i);
        await ticks(1);
      }
    }
    if (kind === 'frequency') {
      for (let round = 0; round < 3; round++) {
        const target = await page.evaluate(
          'fieldReview.data.terminal.targets[fieldReview.data.terminal.round]'
        );
        const p = await clickCanvas(80 + target * 640, 210, false);
        await ticks(19);
        await page.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          ...p,
          button: 'left',
          clickCount: 1,
        });
        if (round === 0) await page.screenshot('field-frequency');
      }
    }
    if (kind === 'timing') {
      for (let round = 0; round < 3; round++) {
        await page.evaluate(
          'for(let i=0;i<100&&Math.abs(fieldReview.data.terminal.phase-fieldReview.data.terminal.center)>.025;i++)fieldReview.tick();true'
        );
        if (round === 0) await page.screenshot('field-timing');
        await press('Space', ' ', 32);
        await ticks(1);
      }
    }
    assert.equal(await page.evaluate('groundReview.state'), 'playing', kind + ' returns to 3D');
    assert(await page.evaluate('groundReview.relays[0].challengeComplete'));
    assert.equal(await page.evaluate('groundReview.hp'), frozen.hp);
    assert.equal(
      await page.evaluate(
        "JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.includes('audio')&&!k.includes('music'))))"
      ),
      before,
      'No minigame can write either campaign save'
    );
    console.log(chapter + ': native F, ' + kind + ', pause, completion and save isolation passed');
  }
  // Original grid: explain the rules, undo/reset, then follow current-board hints through real keys.
  await launch('story-tech-2');
  await press('Escape', 'Escape', 27);
  await page.evaluate("groundReview.open(groundReview.relays[0],'puzzle');true");
  await page.click('#field-begin');
  await ticks(1);
  const original = await page.evaluate('fieldReview.data.lights');
  await press('Digit1', '1', 49);
  await ticks(1);
  await press('KeyU', 'u', 85);
  assert.deepEqual(await page.evaluate('fieldReview.data.lights'), original);
  await press('Digit2', '2', 50);
  await ticks(1);
  const clock = await page.evaluate('fieldReview.elapsed');
  await press('KeyR', 'r', 82);
  assert.deepEqual(await page.evaluate('fieldReview.data.lights'), original);
  assert.equal(await page.evaluate('fieldReview.elapsed'), clock, 'Reset does not reset the clock');
  for (let i = 0; i < 3; i++) await press('KeyH', 'h', 72);
  assert.match(
    await page.evaluate("document.getElementById('field-hint-copy').textContent"),
    /Try square/
  );
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await page.screenshot('field-grid-hints');
  for (let i = 0; i < 9 && (await page.evaluate("groundReview.state==='challenge'")); i++) {
    await press('KeyH', 'h', 72);
    const square = await page.evaluate('fieldReview.data.hintIndex+1');
    await press('Digit' + square, String(square), 48 + square);
    await ticks(1);
  }
  assert.equal(await page.evaluate('groundReview.state'), 'playing');
  // Abort carries no penalty; a real timeout retains the existing half-health/ambush rules.
  await launch('story-echo-2');
  const hp = await page.evaluate('groundReview.hp');
  await press('Escape', 'Escape', 27);
  assert.equal(await page.evaluate('groundReview.hp'), hp);
  assert.equal(await page.evaluate('groundReview.relays[0].challengeComplete'), false);
  await page.evaluate("groundReview.open(groundReview.relays[0],'frequency');true");
  await page.click('#field-begin');
  await ticks(1001);
  assert.equal(await page.evaluate('groundReview.state'), 'playing');
  assert.equal(await page.evaluate('groundReview.hp'), hp / 2);
  assert(await page.evaluate('groundReview.pending>0'));
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
  console.log(
    'Grid hints/undo/reset, abort/retry and timeout penalty passed. Travel, clocks, memory answers and combat targets are controlled fixtures; inputs and resolution are production code.'
  );
} finally {
  page.close();
  server.online.close();
  await new Promise((r) => server.close(r));
}
