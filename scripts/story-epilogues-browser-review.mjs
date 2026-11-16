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
      }, 120000);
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
            `globalThis.terminalReview={get state(){return state},get hero(){return hero},get planet(){return currentPlanet.id},get mission(){return mission},get enemies(){return enemies},get actor(){return actor},get ability(){return ability},get hp(){return hp},get energy(){return energy},get elapsed(){return elapsed},get ambient(){return ambient},get ward(){return ward},moments,arenaRun,spawn,damageEnemy,harm,clearTransient,fireBolt,get bolts(){return bolts},unprotect(){resumeProtection=0;hp=maxHp;energy=100;ward=0;},get playerSnapshot(){return {hp,energy,ammo,ability,reload,elapsed,kills,stats:{...combatStats},squad:commandos.snapshot()}},collisionMeshes,signatureVisuals,cameraTarget,desiredCamera,staticMeshes,renderer,scene,camera,tick(){frame(previous+40);scene.updateMatrixWorld(true)},prepare(){arrivalScene.skip();moments.skip();resumeProtection=999;},fire(value){mouseDown=value}};const missionHUD = createMissionHUD();`
          );
      if (name === 'kaiju.js')
        source =
          source.replace(
            'world.update(dt, voices.speech);',
            'if(window.reviewRender)world.update(dt,voices.speech);'
          ) +
          '\nglobalThis.terminalReview={get status(){return encounter.status},get config(){return encounter.config},tick(){frame(previous+40);scene.updateMatrixWorld(true)}};';
      if (name === 'space.js')
        source =
          source.replace('world.render(sim, dt);', 'if(window.reviewRender)world.render(sim,dt);') +
          '\nglobalThis.terminalReview={get started(){return started},get sim(){return sim},get config(){return run.config}};';
      if (name === 'hub-world.js')
        source = source.replaceAll(
          'renderer.render(scene, camera);',
          'if(window.reviewRender)renderer.render(scene,camera);'
        );
      if (name === 'hub.js')
        source +=
          '\nglobalThis.epilogueReview={get state(){return state},get world(){return world},tick(){frame(previous+40)}};';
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
const base = 'http://127.0.0.1:' + server.address().port,
  page = await browser();
mkdirSync('browser-review', { recursive: true });
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.requestAnimationFrame=()=>1;window.reviewRender=false;',
  });
  await page.send('Fetch.enable', {
    patterns: [
      { urlPattern: '*/hub.js', requestStage: 'Request' },
      { urlPattern: '*/hub-world.js', requestStage: 'Request' },
    ],
  });
  await page.load(base + '/hub.html?player=fixture');
  await until(() => page.evaluate('!!window.epilogueReview?.world'));
  const record = await page.evaluate(
    `(async()=>{const f=await import('./src/story/fleet-state.js');const {getMission}=await import('./src/story/campaign.js');const s=f.loadFleet();const c=f.storyFor(s)[0].chapter;const url=f.launchFleetMission(s,c,'story','story');f.saveFleet(s);f.settleFleetMission(true,new URL(url,location.href).searchParams);return {chapter:c,report:f.storyFor(s)[0].text||getMission(c).victory}})()`
  );
  await page.load(base + '/hub.html?player=fixture');
  await until(() => page.evaluate('!!window.epilogueReview?.world'));
  assert.equal(
    await page.evaluate("document.querySelector('#ship-dialog').open"),
    false,
    'no forced return popup'
  );
  assert(await page.evaluate('epilogueReview.world.crew.some(p=>p.epilogueHero)'));
  assert(
    await page.evaluate('epilogueReview.world.crew.some(p=>p.missionLead)'),
    'next briefing retained'
  );
  const before = await page.evaluate("localStorage.getItem('outer-rim-fleet-v1')");
  await page.evaluate(
    "epilogueReview.world.focus('story-epilogue');epilogueReview.tick();epilogueReview.tick();true"
  );
  await page.key('keyDown', 'KeyW', 'w', 87);
  await page.evaluate('for(let i=0;i<5;i++)epilogueReview.tick();true');
  await page.key('keyUp', 'KeyW', 'w', 87);
  assert.equal(await page.evaluate('epilogueReview.world.near?.id'), 'story-epilogue');
  await page.key('keyDown', 'KeyF', 'f', 70);
  await page.key('keyUp', 'KeyF', 'f', 70);
  assert.equal(
    await page.evaluate("document.querySelector('#dialog-heading').textContent"),
    'Story epilogues'
  );
  assert(
    (await page.evaluate("document.querySelector('#dialog-content').textContent")).includes(
      record.report
    )
  );
  await page.click('#dialog-content section button');
  assert.equal(
    await page.evaluate("document.querySelector('#dialog-content blockquote').hidden"),
    false
  );
  await page.screenshot('story-epilogue-1366');
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await page.screenshot('story-epilogue-1440');
  await page.click('#close-dialog');
  await page.key('keyDown', 'Escape', 'Escape', 27);
  await page.key('keyUp', 'Escape', 'Escape', 27);
  await page.evaluate(
    "[...document.querySelectorAll('#dialog-content button')].find(b=>b.textContent==='Story epilogues').click();true"
  );
  assert.equal(
    await page.evaluate("document.querySelector('#dialog-heading').textContent"),
    'Story epilogues'
  );
  assert.equal(
    await page.evaluate("localStorage.getItem('outer-rim-fleet-v1')"),
    before,
    'reading cannot write fleet state'
  );
  await page.load(base + '/hub.html?player=fixture');
  await until(() => page.evaluate('!!window.epilogueReview?.world'));
  assert(
    await page.evaluate('epilogueReview.world.crew.some(p=>p.epilogueHero)'),
    'archive survives reload'
  );
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
  console.log(
    'Story epilogues passed: actual successful lease settlement fixture, native F hologram, next adviser retained, no forced popup, reply, menu archive, reload and save isolation at two laptop sizes. Outcome setup is controlled; this is not a mission playthrough.'
  );
} finally {
  page.close();
  server.online.close();
  await new Promise((r) => server.close(r));
}
