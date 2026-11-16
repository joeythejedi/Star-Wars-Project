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
            `globalThis.terminalReview={get state(){return state},get hero(){return hero},get planet(){return currentPlanet.id},get mission(){return mission},get enemies(){return enemies},get actor(){return actor},get ability(){return ability},powerSetup(){hp=maxHp-200;const chosen=enemies.filter(e=>!e.dead).slice(0,2);for(const [i,e]of chosen.entries()){e.hp=e.maxHp=300;e.shield=0;e.stun=999;e.objectiveBoss=false;e.root.position.copy(actor.root.position).add(new THREE.Vector3(-Math.sin(yaw)*5+(i?1:-1),0,-Math.cos(yaw)*5));}return {hp,targets:chosen.map(e=>e.hp)}},get maxHp(){return maxHp},get hp(){return hp},get energy(){return energy},get elapsed(){return elapsed},get ward(){return ward},get fieldStory(){return fieldStory},get fieldWorld(){return fieldWorld},get scoped(){return scopedView},get signature(){return signatureEvent},moveTo(p){actor.root.position.set(p.x,p.y||0,p.z);velocityY=0;jumps=0;updateCamera(1);},clear(){for(const e of enemies)if(!e.dead){damageEnemy(e,100000,{guardResolved:true});if(!e.dead)damageEnemy(e,100000,{guardResolved:true});}},saveCheckpoint,get checkpoint(){return checkpoint},get frontline(){return frontlineBattle},get frontlineField(){return frontlineField},moments,arenaRun,spawn,damageEnemy,harm,clearTransient,fireBolt,get bolts(){return bolts},unprotect(){resumeProtection=0;hp=maxHp;energy=100;ward=0;},get playerSnapshot(){return {hp,energy,ammo,ability,reload,elapsed,kills,stats:{...combatStats},squad:commandos.snapshot()}},collisionMeshes,signatureVisuals,cameraTarget,desiredCamera,staticMeshes,renderer,scene,camera,tick(){frame(previous+40);scene.updateMatrixWorld(true)},prepare(){arrivalScene.skip();moments.skip();resumeProtection=999;},fire(value){mouseDown=value}};const missionHUD = createMissionHUD();`
          );
      if (name === 'kaiju.js')
        source =
          source.replace(
            'world.update(dt, voices.speech);',
            'if(window.reviewRender)world.update(dt,voices.speech);'
          ) +
          '\nglobalThis.terminalReview={get status(){return encounter.status},get config(){return encounter.config},get encounter(){return encounter},get world(){return world},tick(){frame(previous+40)}};';
      if (name === 'space.js')
        source =
          source.replace('world.render(sim, dt);', 'if(window.reviewRender)world.render(sim,dt);') +
          '\nglobalThis.terminalReview={get started(){return started},get sim(){return sim},get config(){return run.config}};';
      if (name === 'hub-world.js')
        source = source.replaceAll(
          'renderer.render(scene, camera);',
          'if(window.reviewRender)renderer.render(scene,camera);'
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
const base = 'http://127.0.0.1:' + server.address().port,
  page = await browser();
mkdirSync('browser-review', { recursive: true });
const ticks = (n) =>
  page.evaluate(`(()=>{for(let i=0;i<${n};i++)terminalReview.tick();return true})()`);
const key = async (code, down) =>
  page.key(
    down ? 'keyDown' : 'keyUp',
    code,
    code === 'Space' ? ' ' : code === 'Escape' ? 'Escape' : code.slice(-1).toLowerCase(),
    code === 'Space' ? 32 : code === 'Escape' ? 27 : code.charCodeAt(code.length - 1)
  );
const aim = async (id) =>
  page.evaluate(
    `(()=>{const r=terminalReview,s=r.encounter,t='${id}'==='weak'?r.weak():s.targets.find(t=>t.id==='${id}');r.world.camera.position.set(s.player.x,s.player.y+1.7,s.player.z+1.2);r.world.camera.lookAt(t.x,t.y,t.z);r.world.camera.updateMatrixWorld();return r.world.aim(683,384).target})()`
  );
const shoot = async (id) => {
  assert.equal(await aim(id), id, 'native reticle reaches ' + id);
  await page.send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: 683,
    y: 384,
    button: 'left',
    clickCount: 1,
  });
  await page.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: 683,
    y: 384,
    button: 'left',
    clickCount: 1,
  });
  await ticks(20);
};
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.requestAnimationFrame=()=>1;window.reviewRender=false;',
  });
  await page.send('Fetch.enable', {
    patterns: [{ urlPattern: '*/kaiju.js', requestStage: 'Request' }],
  });
  await page.load(
    base + '/kaiju.html?beast=atst&saber=nihilus&blaster=sabine&difficulty=training&autodeploy=1'
  );
  await until(() => page.evaluate('!!window.terminalReview'), 90000);
  await ticks(85);
  // Review helpers select deterministic attacks and low weak-point health, not outcomes.
  await page.evaluate(
    `terminalReview.weak=()=>{const s=terminalReview.encounter;return import('./src/modes/kaiju/kaiju-simulation.js').then(m=>m.weakPoint(s))};true`
  );
  await page.evaluate(
    `(async()=>{const m=await import('./src/modes/kaiju/kaiju-simulation.js');terminalReview.weak=()=>m.weakPoint(terminalReview.encounter);terminalReview.encounter.player.invulnerable=999;return true})()`
  );
  assert.equal(await page.evaluate('terminalReview.world.viewMode'), 'grounded');
  await page.evaluate(
    'window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true'
  );
  await page.screenshot('atst-cockpit-stage');
  await key('Space', true);
  await ticks(20);
  await key('Space', false);
  assert(
    await page.evaluate(
      'terminalReview.encounter.player.y>1&&terminalReview.encounter.player.jetting'
    ),
    'Sabine held-Space thrust'
  );
  await page.evaluate('Object.assign(terminalReview.encounter.player,{y:0,vy:0,jumps:0});true');
  for (let i = 0; i < 2; i++) {
    const id = await page.evaluate(`terminalReview.encounter.targets[${i}].id`);
    for (
      let n = 0;
      n < 5 && !(await page.evaluate(`terminalReview.encounter.targets[${i}].done`));
      n++
    )
      await shoot(id);
    assert(await page.evaluate(`terminalReview.encounter.targets[${i}].done`));
  }
  const expose = () =>
    page.evaluate(
      '(()=>{const s=terminalReview.encounter;s.attack=null;s.hazards=[];s.recovery=6;s.nextAttack=8;s.phaseHp=10;return true})()'
    );
  await expose();
  await shoot('weak');
  await ticks(110);
  assert.equal(await page.evaluate('terminalReview.encounter.phase'), 1);
  // Start a real production stomp, inspect its articulated leg, and wait for its recovery.
  await page.evaluate(
    `(()=>{const s=terminalReview.encounter;s.beast=structuredClone(s.beast);s.beast.phases[1].attacks=['atst-stomp'];s.nextAttack=0;s.recovery=0;s.player.invulnerable=999;return true})()`
  );
  await ticks(20);
  await page.evaluate(
    'window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true'
  );
  await page.screenshot('atst-stomp-windup');
  await ticks(90);
  assert.equal(await page.evaluate('terminalReview.encounter.recoveryFrom'), 'atst-stomp');
  for (let i = 0; i < 2; i++) {
    await page.evaluate(
      `(()=>{const s=terminalReview.encounter,t=s.targets[${i}];s.attack=null;s.hazards=[];s.recovery=6;s.nextAttack=8;s.recoveryFrom='atst-stomp';Object.assign(s.player,{x:t.x,z:t.z+2.5,y:0,shot:0});return true})()`
    );
    const id = await page.evaluate(`terminalReview.encounter.targets[${i}].id`);
    for (
      let n = 0;
      n < 5 && !(await page.evaluate(`terminalReview.encounter.targets[${i}].done`));
      n++
    )
      await shoot(id);
    assert(await page.evaluate(`terminalReview.encounter.targets[${i}].done`));
  }
  await expose();
  await page.evaluate(
    '(()=>{const s=terminalReview.encounter,t=terminalReview.weak();Object.assign(s.player,{x:t.x,z:t.z+2.5,y:0,shot:0});return true})()'
  );
  await shoot('weak');
  await ticks(110);
  assert.equal(await page.evaluate('terminalReview.encounter.phase'), 2);
  await key('Escape', true);
  await key('Escape', false);
  const paused = await page.evaluate('terminalReview.encounter.time');
  await ticks(30);
  assert.equal(await page.evaluate('terminalReview.encounter.time'), paused);
  await page.click('#resume');
  for (let i = 0; i < 3; i++) {
    await page.evaluate(
      `(()=>{const s=terminalReview.encounter,t=s.targets[${i}];s.beast.phases[2].attacks=['atst-barrage'];s.attack=null;s.hazards=[];s.recovery=0;s.nextAttack=0;s.player.invulnerable=999;Object.assign(s.player,{x:t.x,z:t.z,y:0,shot:0});return true})()`
    );
    await ticks(1);
    await key('KeyF', true);
    await ticks(12);
    await key('KeyF', false);
    assert.equal(
      await page.evaluate(`terminalReview.encounter.targets[${i}].done`),
      false,
      'locked relay cannot advance'
    );
    await ticks(100);
    assert.equal(await page.evaluate('terminalReview.encounter.recoveryFrom'), 'atst-barrage');
    if (i === 0) {
      await page.evaluate(
        'window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true'
      );
      await page.screenshot('atst-relay-opening');
    }
    await key('KeyF', true);
    await ticks(43);
    await key('KeyF', false);
    assert(
      await page.evaluate(`terminalReview.encounter.targets[${i}].done`),
      'native F completes one available relay'
    );
  }
  await expose();
  await page.evaluate('Object.assign(terminalReview.encounter.player,{x:0,z:18,y:0,shot:0});true');
  await shoot('weak');
  await ticks(220);
  assert.equal(await page.evaluate('terminalReview.status'), 'won');
  await page.screenshot('atst-victory');
  assert.equal(
    await page.evaluate(
      `JSON.parse(localStorage.getItem('outer-rim-kaiju-clash-v1')).encounters['atst:training'].clears`
    ),
    1
  );
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
  console.log(
    'AT-ST native review passed: personal jet flight, aimed primary counter damage, stomp animation, phase handoff, locked/open F relays, pause, victory and one saved record. Position, attack selection, protection and weak-point HP are controlled fixtures.'
  );
} finally {
  page.close();
  server.online.close();
  await new Promise((r) => server.close(r));
}
