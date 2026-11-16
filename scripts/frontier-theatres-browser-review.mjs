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
    patterns: [{ urlPattern: '*/geonosis.js', requestStage: 'Request' }],
  });
  for (const [id, species, foe] of [
    ['frontier-varykino', 'veermok', 'lake-security-marksman'],
    ['frontier-kessel-depot', 'energy-spider', 'spice-mortar-enforcer'],
    ['frontier-endor-bunker', 'bordok', 'forest-scout-sniper'],
    ['chronicle-mandalore-forge', null, 'clan-jet-hunter'],
    ['chronicle-lothal-court', 'loth-wolf', 'imperial-signal-trooper'],
    ['chronicle-atollon-camp', 'krykna-hatchling', 'storm-breacher'],
    ['chronicle-trayus-court', 'shyrack', 'storm-cult-adept'],
    ['chronicle-dantooine-waterworks', 'iriaz', 'relic-retrieval-droid'],
    ['chronicle-dxun-ruins', 'ferrazid-hound', 'clan-jet-hunter'],
    ['chronicle-lothal-court', 'tibidee', 'imperial-incinerator'],
    ['chronicle-dantooine-waterworks', 'fathier-foal', 'ig-assassin-marksman'],
    ['arena-kashyyyk-canopy', null, 'imperial-shield-suppressor'],
    ['arena-scarif-gantries', null, 'nightsister-thorn-adept'],
    ['chronicle-mandalore-forge', null, 'geonosian'],
    ['chronicle-mandalore-forge', null, 'purge-electrostaff'],
    ['ordered-geonosis-assembly', null, 'heavy'],
    ['ordered-geonosis-assembly', null, 'mandalorian-grapple-hunter'],
    ['naboo', 'nuna', 'heavy'],
    ['naboo-theed-palace', 'nuna', 'heavy'],
  ].filter(
    ([id, , foe]) =>
      (!process.env.THEATRE_REVIEW_FOES ||
        process.env.THEATRE_REVIEW_FOES.split(',').includes(foe)) &&
      (!process.env.THEATRE_REVIEW_IDS || process.env.THEATRE_REVIEW_IDS.split(',').includes(id)) &&
      (!process.env.CHRONICLE_REVIEW_ONLY || id.startsWith('chronicle-') || id.startsWith('arena-'))
  )) {
    await page.load(
      base +
        '/geonosis.html?bossBattle=obiwan&hero=anakin&planet=' +
        id +
        '&combatDifficulty=easy&autodeploy=1'
    );
    await until(() => page.evaluate("window.terminalReview?.state==='playing'"), 90000);
    assert.equal(await page.evaluate('terminalReview.planet'), id);
    const residents = await page.evaluate(
      `(terminalReview.ambient?.civilians||[]).filter(c=>c.species==='${species}').length`
    );
    if (species) assert(residents > 0, id + ' wildlife');
    await page.evaluate(
      `(()=>{const r=terminalReview;r.prepare();for(const e of r.enemies)e.stun=999;for(let i=0;i<110;i++)r.tick();r.camera.position.set(0,12,40);r.camera.lookAt(0,2,-5);r.renderer.render(r.scene,r.camera);return true})()`
    );
    await page.screenshot('frontier-' + id);
    if (species) {
      await page.evaluate(
        `(()=>{const r=terminalReview,c=r.ambient.civilians.find(c=>c.species==='${species}');r.camera.position.copy(c.root.position).add({x:0,y:2,z:6});r.camera.lookAt(c.root.position.x,c.root.position.y+1,c.root.position.z);r.renderer.render(r.scene,r.camera);return true})()`
      );
      await page.screenshot('wildlife-' + species);
    }
    const shots = await page.evaluate(
      `(()=>{const r=terminalReview,e=r.spawn(r.actor.root.position.x,r.actor.root.position.z-6,'${foe}');let shots=0;r.camera.position.set(0,4,14);r.camera.lookAt(e.root.position.x,1.4,e.root.position.z);for(let i=0;i<260;i++){r.prepare();r.tick();if(r.bolts.some(b=>!b.friendly)||e.eraSwing>0)shots++;}r.scene.updateMatrixWorld(true);r.renderer.render(r.scene,r.camera);return shots})()`
    );
    assert(
      shots > 0,
      foe +
        ' performs real attacks: ' +
        JSON.stringify(
          await page.evaluate(
            'terminalReview.enemies.map(e=>({id:e.variant,hp:e.hp,x:e.root.position.x,z:e.root.position.z,cast:e.castTime,range:e.fireRange}))'
          )
        )
    );
    await page.screenshot('enemy-' + foe);
    assert(
      await page.evaluate(
        `(terminalReview.ambient?.civilians||[]).filter(c=>c.species==='${species}').every(c=>c.evacuating||c.evacuated)`
      ),
      'first gunfire evacuates wildlife'
    );
    console.log(id + ': native deployment, scenery, wildlife and actual enemy fire passed');
  }
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
} finally {
  page.close();
  server.online.close();
  await new Promise((r) => server.close(r));
}
