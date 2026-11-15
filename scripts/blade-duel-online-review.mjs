import { createBladeDuel } from '../src/combat/blade-duel-rules.js';
import { sourceFile } from './source-files.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createGameServer } from '../server.js';
import {
  chooseOnlinePerk,
  stepOnlineMatch,
  hurtOnline,
} from '../src/modes/online/online-simulation.js';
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
  throw error || Error('Online browser review timed out');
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
      if (name === 'hub.js') source += '\nglobalThis.onlineShipReview={get world(){return world}};';
      if (name === 'hub-world.js')
        source = source.replaceAll(
          'renderer.render(scene, camera);',
          'if(window.shipReviewRender)renderer.render(scene,camera);'
        );
      if (name === 'online.js')
        source +=
          '\nglobalThis.onlineReview={get room(){return room},get localId(){return localId},get world(){return world},client};';
      if (name === 'online-world.js' || name === 'online-flight-world.js')
        source = source.replace('renderEnabled = true', 'renderEnabled = false');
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
  await send('Fetch.enable', {
    patterns: [
      { urlPattern: '*/online.js', requestStage: 'Request' },
      { urlPattern: '*/online-world.js', requestStage: 'Request' },
      { urlPattern: '*/online-flight-world.js', requestStage: 'Request' },
      { urlPattern: '*/hub.js', requestStage: 'Request' },
      { urlPattern: '*/hub-world.js', requestStage: 'Request' },
    ],
  });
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
      await until(() => evaluate('!!globalThis.onlineReview'), 90000);
    },
    async screenshot(name) {
      await evaluate(
        'onlineReview.world?.renderer.render(onlineReview.world.scene,onlineReview.world.camera);true'
      );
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
let a, b, reviewRoom;
try {
  mkdirSync('browser-review', { recursive: true });
  a = await browser();
  b = await browser();
  await Promise.all([a.load(base + '/online.html'), b.load(base + '/online.html')]);
  await a.set('#player-name', 'Duel One');
  await b.set('#player-name', 'Duel Two');
  await a.click('#create-room');
  await until(() => a.evaluate('onlineReview.room?.code'));
  const code = await a.evaluate('onlineReview.room.code'),
    room = (reviewRoom = server.online.rooms.get(code));
  await b.set('#join-code', code);
  await b.click('#join-room');
  await until(() => b.evaluate('onlineReview.room?.players.length===2'));
  await a.set('#online-mode', 'duel');
  await a.set('#online-map', 'frontier-endor-bunker');
  await a.set('#lobby-hero', 'anakin');
  await b.set('#lobby-hero', 'obiwan');
  await until(() => room.seats[0].hero === 'anakin' && room.seats[1].hero === 'obiwan');
  await a.click('#ready');
  await b.click('#ready');
  await until(() => room.seats.every((p) => p.ready));
  await a.click('#start-match');
  await until(() => room.sim?.stage === 'combat');
  const sim = room.sim;
  await a.screenshot('online-blade-warmup');
  await b.screenshot('online-blade-warmup-b');
  for (const p of sim.players) {
    p.hp = p.maxHp = 400;
    p.y = 0;
    p.x = -12;
    p.z = p.id === 'p1' ? 25 : 22.9;
  }
  for (const kind of ['clash', 'targets', 'riposte', 'feint']) {
    sim.bladeDuel = createBladeDuel({
      id: ++sim.bladeDuelSerial,
      kind,
      random: () => 0.4,
      fighters: sim.players.map((p) => ({ id: p.id, hero: p.hero, name: p.name })),
    });
    const d = sim.bladeDuel,
      before = sim.time;
    await until(() => a.evaluate('!document.querySelector(".blade-duel").hidden'));
    await until(() => b.evaluate('!document.querySelector(".blade-duel").hidden'));
    console.log('duel shown', d.phase, d.time);
    await a.key('keyDown', 'Escape', 'Escape', 27);
    await a.key('keyUp', 'Escape', 'Escape', 27);
    await until(() => room.seats[0].paused);
    const pauseTime = d.time;
    await delay(300);
    assert.equal(d.time, pauseTime);
    await until(() => a.evaluate('document.querySelector(".blade-duel").hidden'));
    await a.click('#resume-online');
    await until(() => !room.seats[0].paused);
    if (['riposte', 'feint'].includes(kind)) {
      const deadline = Date.now() + 45000;
      while (d.phase !== 'finish' && Date.now() < deadline) {
        if (
          d.phase === 'exchange' &&
          d.defender === 0 &&
          !d.responded &&
          d.phaseTime > (kind === 'riposte' ? (d.riposteReady ? 1.23 : 0.63) : 0.85)
        ) {
          const code =
            kind === 'riposte'
              ? 'Space'
              : { up: 'KeyW', right: 'KeyD', down: 'KeyS', left: 'KeyA' }[d.direction];
          await a.key('keyDown', code, code === 'Space' ? ' ' : 'a', code === 'Space' ? 32 : 65);
          await a.key('keyUp', code, code === 'Space' ? ' ' : 'a', code === 'Space' ? 32 : 65);
        }
        await delay(30);
      }
      assert(d.scores[0] >= 8, 'native new-duel responses must score');
    } else if (kind === 'clash') {
      await until(() => d.phase === 'clash');
      for (let i = 0; i < 25; i++) {
        await a.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: 680,
          y: 380,
          button: 'left',
          clickCount: 1,
        });
        await a.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: 680,
          y: 380,
          button: 'left',
          clickCount: 1,
        });
        await delay(80);
      }
      assert(d.clicks[0] > 10);
      assert.equal(d.clicks[1], 0);
    } else {
      await until(() => d.phase === 'place');
      async function mark(page, x, y) {
        const rect = await page.evaluate(
          '(()=>{const r=document.querySelector(".duel-area").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()'
        );
        for (const type of ['mousePressed', 'mouseReleased'])
          await page.send('Input.dispatchMouseEvent', {
            type,
            x: rect.x + x * rect.w,
            y: rect.y + y * rect.h,
            button: 'left',
            clickCount: 1,
          });
        await delay(100);
      }
      for (const [x, y] of [
        [0.2, 0.2],
        [0.5, 0.5],
        [0.8, 0.8],
      ])
        await mark(a, x, y);
      await until(() => d.phase === 'defend');
      for (const c of [...d.circles]) await mark(b, c.x, c.y);
      await until(() => d.phase === 'place' && d.attacker === 1);
      assert.equal(d.count, 4);
      for (const [x, y] of [
        [0.2, 0.2],
        [0.8, 0.2],
        [0.2, 0.8],
        [0.8, 0.8],
      ])
        await mark(b, x, y);
      await until(() => d.phase === 'defend');
    }
    assert.equal(sim.time, before);
    await until(() => d.phase === 'finish', 15000);
    assert.equal(d.winner, kind === 'targets' ? 1 : 0);
    assert([0, 1, 2].includes(d.finisherVariant));
    for (const page of [a, b])
      await until(() =>
        page.evaluate(`onlineReview.room.match.bladeDuel?.finisherVariant===${d.finisherVariant}`)
      );
    const loser = sim.players[1 - d.winner],
      hp = loser.hp;
    assert.equal(loser.hp, hp);
    await until(() => d.impact, 10000);
    assert.equal(loser.hp, hp - Math.max(30, hp * 0.25));
    await a.screenshot('online-blade-' + kind);
    await until(() => !sim.bladeDuel);
    assert.equal(d.done, true);
    console.log(
      'Two-client ' +
        kind +
        ' passed: native inputs, shared result, frozen battle, once-only reward'
    );
  }
  assert.deepEqual(a.errors, []);
  assert.deepEqual(b.errors, []);
} catch (e) {
  console.log(
    a?.errors,
    b?.errors,
    reviewRoom?.sim?.bladeDuel,
    reviewRoom?.seats.map((p) => ({ paused: p.paused, connected: !!p.ws }))
  );
  throw e;
} finally {
  a?.close();
  b?.close();
  await new Promise((r) => server.close(r));
}
