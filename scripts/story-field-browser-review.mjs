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
            `globalThis.terminalReview={get state(){return state},get hero(){return hero},get planet(){return currentPlanet.id},get mission(){return mission},get enemies(){return enemies},get actor(){return actor},get ability(){return ability},get hp(){return hp},get energy(){return energy},get elapsed(){return elapsed},get ward(){return ward},get fieldStory(){return fieldStory},get ambientOperationActive(){return squadOperation.active||foundry.enabled},get nextObjective(){return nextObjective},get fieldWorld(){return fieldWorld},get scoped(){return scopedView},get signature(){return signatureEvent},moveTo(p){actor.root.position.set(p.x,p.y||0,p.z);velocityY=0;jumps=0;updateCamera(1);},clear(){for(const e of enemies)if(!e.dead)damageEnemy(e,100000,{guardResolved:true});},saveCheckpoint,get checkpoint(){return checkpoint},get frontline(){return frontlineBattle},get frontlineField(){return frontlineField},moments,arenaRun,spawn,damageEnemy,harm,clearTransient,fireBolt,get bolts(){return bolts},unprotect(){resumeProtection=0;hp=maxHp;energy=100;ward=0;},get playerSnapshot(){return {hp,energy,ammo,ability,reload,elapsed,kills,stats:{...combatStats},squad:commandos.snapshot()}},collisionMeshes,signatureVisuals,cameraTarget,desiredCamera,staticMeshes,renderer,scene,camera,tick(){frame(previous+40);scene.updateMatrixWorld(true)},prepare(){arrivalScene.skip();moments.skip();resumeProtection=999;},fire(value){mouseDown=value}};const missionHUD = createMissionHUD();`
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
const base = 'http://127.0.0.1:' + server.address().port;
const page = await browser();
mkdirSync('browser-review', { recursive: true });
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.requestAnimationFrame=()=>1;window.reviewRender=false;',
  });
  await page.send('Fetch.enable', {
    patterns: [
      { urlPattern: '*/geonosis.js', requestStage: 'Request' },
      { urlPattern: '*/space.js', requestStage: 'Request' },
      { urlPattern: '*/kaiju.js', requestStage: 'Request' },
    ],
  });
  await page.load(base + '/hub.html');
  const assignments = await page.evaluate(
    `import('./src/story/story-field-content.js').then(m=>m.storyFieldAssignments)`
  );
  const ticks = async (n) =>
    page.evaluate(
      `(()=>{for(let i=0;i<${n};i++){terminalReview.prepare();terminalReview.tick();}return true})()`
    );
  const clear = async () => page.evaluate(`terminalReview.clear();true`);
  const move = async (p) => page.evaluate(`terminalReview.moveTo(${JSON.stringify(p)});true`);
  const hold = async (n) => {
    await page.key('keyDown', 'KeyF', 'f', 70);
    await ticks(n);
    await page.key('keyUp', 'KeyF', 'f', 70);
  };
  for (const a of assignments.filter(
    (a) =>
      !['heroes', 'frontline'].includes(process.env.STORY_FIELD_REVIEW_PART) &&
      (!process.env.STORY_FIELD_REVIEW_PART ||
        (process.env.STORY_FIELD_REVIEW_PART === 'polish'
          ? a.pilotRescue || a.shieldAssault || ['factory', 'supplies'].includes(a.kind)
          : process.env.STORY_FIELD_REVIEW_PART === 'shield'
            ? a.shieldAssault
            : process.env.STORY_FIELD_REVIEW_PART === 'pilot'
              ? a.pilotRescue
              : process.env.STORY_FIELD_REVIEW_PART === a.kind)) &&
      !['flight', 'frontline'].includes(a.kind)
  )) {
    await page.load(base + '/hub.html');
    const url = await page.evaluate(
      `(async()=>{const f=await import('./src/story/fleet-state.js');let s=f.loadFleet();if(s.pending){f.settleFleetMission(false,new URLSearchParams({fleet:s.pending.id,practiceChapter:s.pending.chapter}));s=f.loadFleet();}f.switchFleetSide(s,${JSON.stringify(a.side)});s.story.step=f.storyFor(s).findIndex(e=>e.chapter===${JSON.stringify(a.id)});const url=f.launchFleetMission(s,${JSON.stringify(a.id)},${JSON.stringify(['factory', 'supplies'].includes(a.kind) || a.pilotRescue || a.shieldAssault ? 'master' : 'story')},'story');f.saveFleet(s);return url})()`
    );
    await page.load(base + '/' + url);
    await until(
      () => page.evaluate(`!!window.terminalReview&&terminalReview.state==='playing'`),
      90000
    );
    await ticks(1);
    assert.equal(await page.evaluate(`terminalReview.mission.field.kind`), a.kind);
    await page.evaluate(
      `window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true`
    );
    await page.screenshot('field-' + a.id);
    if (a.shieldAssault) {
      assert.equal(await page.evaluate('terminalReview.ambientOperationActive'), false);
      const nodes = await page.evaluate(
        `import('./src/ui/frontlines-layout.js').then(m=>m.layout.nodes)`
      );
      assert(
        await page.evaluate("terminalReview.scene.getObjectByName('generator-shield').visible")
      );
      await clear();
      await move({ x: nodes[2][0] + 3, z: nodes[2][1] });
      await hold(160);
      assert(!(await page.evaluate('terminalReview.fieldStory.complete')));
      assert.equal(await page.evaluate('terminalReview.fieldStory.snapshot().progress'), 0);
      for (const i of [1, 0]) {
        await clear();
        await move({ x: nodes[i][0] + 2, z: nodes[i][1] });
        await page.key('keyDown', 'KeyF', 'f', 70);
        await ticks(30);
        assert(await page.evaluate("!document.querySelector('#interaction-timer').hidden"));
        await page.key('keyUp', 'KeyF', 'f', 70);
        await ticks(1);
        assert.equal(await page.evaluate('terminalReview.fieldStory.snapshot().progress'), 0);
        await hold(160);
        assert(await page.evaluate(`terminalReview.fieldStory.snapshot().captured[${i}]`));
        assert(await page.evaluate(`terminalReview.checkpoint.fieldStory.captured[${i}]`));
      }
      assert(
        !(await page.evaluate("terminalReview.scene.getObjectByName('generator-shield').visible"))
      );
      assert(await page.evaluate('terminalReview.enemies.some(e=>!e.dead)'));
      const resume = await page.evaluate(
        "(()=>{const u=new URL(location.href);u.searchParams.set('resume','1');return u.href})()"
      );
      await page.load(resume);
      await until(
        () => page.evaluate("!!window.terminalReview&&terminalReview.state==='playing'"),
        90000
      );
      await ticks(1);
      assert.deepEqual(await page.evaluate('terminalReview.fieldStory.snapshot().captured'), [
        true,
        true,
        false,
      ]);
      assert(
        !(await page.evaluate("terminalReview.scene.getObjectByName('generator-shield').visible"))
      );
      await page.evaluate(
        "(()=>{const r=terminalReview,w=r.scene.getObjectByName('shield-generator');r.camera.position.set(w.position.x+11,8,w.position.z+10);r.camera.lookAt(w.position.x,2,w.position.z);r.renderer.render(r.scene,r.camera);return true})()"
      );
      await page.screenshot('shield-generator-exposed');
      await clear();
      await move({ x: nodes[2][0] + 3, z: nodes[2][1] });
      await hold(110);
    } else if (a.kind === 'supplies') {
      assert.equal(await page.evaluate('terminalReview.ambientOperationActive'), false);
      for (let i = 0; i < 3; i++)
        assert(await page.evaluate(`!!terminalReview.scene.getObjectByName('supply-depot-${i}')`));
      const nodes = await page.evaluate(
        `import('./src/ui/frontlines-layout.js').then(m=>m.layout.nodes)`
      );
      for (let i = 0; i < 3; i++) {
        await move({ x: nodes[i][0] + 3, z: nodes[i][1] });
        await ticks(110);
        assert(await page.evaluate('terminalReview.fieldStory.snapshot().started'));
        assert(await page.evaluate('terminalReview.enemies.some(e=>!e.dead)'));
        if (i === 0) {
          await move({ x: nodes[i][0] + 14, z: nodes[i][1] + 10 });
          await ticks(250);
          assert(
            await page.evaluate(
              'terminalReview.fieldWorld.escort.hp<terminalReview.fieldWorld.escort.maxHp'
            ),
            'actual enemy attacks damage the active supply store'
          );
          // Move genuine attackers aside during the repair/pause fixture.
          await page.evaluate(
            '(()=>{for(const e of terminalReview.enemies)if(!e.dead){e.root.position.set(45,0,40);e.cooldown=999;}return true})()'
          );
          await move({ x: nodes[i][0] + 3, z: nodes[i][1] });
          const before = await page.evaluate(
            '({hp:terminalReview.fieldWorld.escort.hp,energy:terminalReview.energy})'
          );
          await hold(20);
          assert((await page.evaluate('terminalReview.fieldWorld.escort.hp')) > before.hp);
          assert((await page.evaluate('terminalReview.energy')) < before.energy);
          assert(
            await page.evaluate(
              "document.querySelector('#encounter-health').textContent.includes('DEFEND')"
            )
          );
          await page.key('keyDown', 'Escape', 'Escape', 27);
          await page.key('keyUp', 'Escape', 'Escape', 27);
          const frozen = await page.evaluate('terminalReview.fieldStory.snapshot()');
          await ticks(20);
          assert.deepEqual(await page.evaluate('terminalReview.fieldStory.snapshot()'), frozen);
          await page.key('keyDown', 'Escape', 'Escape', 27);
          await page.key('keyUp', 'Escape', 'Escape', 27);
          await page.evaluate(
            "(()=>{const r=terminalReview,w=r.scene.getObjectByName('supply-depot-0');r.camera.position.set(w.position.x+9,7,w.position.z+10);r.camera.lookAt(w.position.x,1,w.position.z);r.renderer.render(r.scene,r.camera);return true})()"
          );
          await page.screenshot('supply-defence-repair');
        }
        await clear();
        await ticks(1);
        assert.equal(await page.evaluate('terminalReview.fieldStory.snapshot().wave'), i + 1);
        assert(
          await page.evaluate(
            "terminalReview.scene.getObjectByName('supply-depot-" +
              i +
              "').getObjectByName('objective-complete-mark').visible"
          )
        );
        if (i === 0) {
          const saved = await page.evaluate('terminalReview.fieldStory.snapshot().supplyHp');
          const resume = await page.evaluate(
            "(()=>{const u=new URL(location.href);u.searchParams.set('resume','1');return u.href})()"
          );
          await page.load(resume);
          await until(
            () => page.evaluate("!!window.terminalReview&&terminalReview.state==='playing'"),
            90000
          );
          await ticks(1);
          assert.equal(await page.evaluate('terminalReview.fieldStory.snapshot().wave'), 1);
          assert.deepEqual(
            await page.evaluate('terminalReview.fieldStory.snapshot().supplyHp'),
            saved
          );
        }
      }
    } else if (a.kind === 'factory') {
      assert(
        await page.evaluate("terminalReview.scene.getObjectByName('factory-line-0')?.visible"),
        'actual mission builds visible factory machinery'
      );
      const initial = await page.evaluate('terminalReview.enemies.filter(e=>!e.dead).length');
      await ticks(235);
      assert(
        (await page.evaluate('terminalReview.enemies.filter(e=>!e.dead).length')) > initial,
        'active production creates actual combatants'
      );
      await clear();
      const nodes = await page.evaluate(
        `import('./src/ui/frontlines-layout.js').then(m=>m.layout.nodes)`
      );
      await move({ x: nodes[2][0] + 4.5, z: nodes[2][1] });
      assert.equal(
        await page.evaluate('terminalReview.nextObjective.position.x'),
        nodes[0][0] + 2.8
      );
      await page.key('keyDown', 'KeyF', 'f', 70);
      await ticks(20);
      assert((await page.evaluate('terminalReview.fieldStory.snapshot().progress')) > 0);
      assert(
        await page.evaluate(
          "!document.querySelector('#interaction-timer').hidden && document.querySelector('#interaction-timer progress').value > 0"
        ),
        'top-centre F progress is visible'
      );
      const energy = await page.evaluate('terminalReview.energy');
      await page.key('keyDown', 'KeyE', 'e', 69);
      await page.key('keyUp', 'KeyE', 'e', 69);
      await ticks(1);
      assert.equal(await page.evaluate('terminalReview.energy'), energy, 'F locks personal E');
      await page.key('keyUp', 'KeyF', 'f', 70);
      await page.key('keyDown', 'Escape', 'Escape', 27);
      await page.key('keyUp', 'Escape', 'Escape', 27);
      const frozen = await page.evaluate('terminalReview.fieldStory.snapshot()');
      await ticks(30);
      assert.deepEqual(await page.evaluate('terminalReview.fieldStory.snapshot()'), frozen);
      await page.key('keyDown', 'Escape', 'Escape', 27);
      await page.key('keyUp', 'Escape', 'Escape', 27);
      await hold(80);
      assert(await page.evaluate('terminalReview.fieldStory.snapshot().captured[2]'));
      assert(
        await page.evaluate('terminalReview.checkpoint.fieldStory.captured[2]'),
        'shutdown automatically checkpoints'
      );
      const resume = await page.evaluate(
        `(()=>{const u=new URL(location.href);u.searchParams.set('resume','1');return u.href})()`
      );
      await page.load(resume);
      await until(
        () => page.evaluate(`!!window.terminalReview&&terminalReview.state==='playing'`),
        90000
      );
      assert(
        await page.evaluate('terminalReview.fieldStory.snapshot().captured[2]'),
        'offline line survives actual reload'
      );
      await page.evaluate(
        `window.reviewRender=true;terminalReview.prepare();terminalReview.tick();window.reviewRender=false;true`
      );
      await page.evaluate(
        "(()=>{const r=terminalReview,line=r.scene.getObjectByName('factory-line-2');r.camera.position.set(line.position.x+11,7,line.position.z+10);r.camera.lookAt(line.position.x,2,line.position.z-3);r.renderer.render(r.scene,r.camera);return true})()"
      );
      assert(
        await page.evaluate(
          "terminalReview.scene.getObjectByName('factory-line-2').getObjectByName('objective-complete-mark').visible"
        )
      );
      await page.screenshot('factory-shutdown-checkpoint');
      for (const index of [0, 1]) {
        await clear();
        await move({ x: nodes[index][0], z: nodes[index][1] });
        await hold(80);
      }
    } else if (a.pilotRescue) {
      assert.equal(
        await page.evaluate('terminalReview.ambientOperationActive'),
        false,
        'dedicated mission excludes unrelated planetary objectives'
      );
      assert.equal(
        await page.evaluate('!!terminalReview.fieldStory.escort'),
        false,
        'pilot remains sheltered until rescued'
      );
      await ticks(4);
      assert.match(await page.evaluate('terminalReview.nextObjective.name'), /FLIGHT RECORDER/);
      assert(await page.evaluate("!!terminalReview.scene.getObjectByName('downed-pilot-v19')"));
      const nodes = await page.evaluate(
        `import('./src/ui/frontlines-layout.js').then(m=>m.layout.nodes)`
      );
      await clear();
      await move(await page.evaluate('terminalReview.fieldWorld.escort.root.position'));
      await hold(40);
      assert.equal(
        await page.evaluate('terminalReview.fieldStory.snapshot().started'),
        false,
        'recorder is required first'
      );
      await move({ x: nodes[0][0], z: nodes[0][1] });
      await page.key('keyDown', 'KeyF', 'f', 70);
      await ticks(20);
      assert(await page.evaluate("!document.querySelector('#interaction-timer').hidden"));
      await page.key('keyUp', 'KeyF', 'f', 70);
      await page.key('keyDown', 'Escape', 'Escape', 27);
      await page.key('keyUp', 'Escape', 'Escape', 27);
      const frozen = await page.evaluate('terminalReview.fieldStory.snapshot()');
      await ticks(25);
      assert.deepEqual(await page.evaluate('terminalReview.fieldStory.snapshot()'), frozen);
      await page.key('keyDown', 'Escape', 'Escape', 27);
      await page.key('keyUp', 'Escape', 'Escape', 27);
      await hold(60);
      assert(await page.evaluate('terminalReview.fieldStory.snapshot().captured[0]'));
      assert(await page.evaluate('terminalReview.checkpoint.fieldStory.captured[0]'));
      const resume = await page.evaluate(
        `(()=>{const u=new URL(location.href);u.searchParams.set('resume','1');return u.href})()`
      );
      await page.load(resume);
      await until(
        () => page.evaluate(`!!window.terminalReview&&terminalReview.state==='playing'`),
        90000
      );
      assert(await page.evaluate('terminalReview.fieldStory.snapshot().captured[0]'));
      assert(
        await page.evaluate(
          "!terminalReview.scene.getObjectByName('pilot-flight-recorder').visible"
        )
      );
      await clear();
      await move(await page.evaluate('terminalReview.fieldWorld.escort.root.position'));
      await hold(80);
      assert(await page.evaluate('terminalReview.fieldStory.snapshot().started'));
      assert(
        await page.evaluate('!!terminalReview.fieldStory.escort'),
        'rescued pilot is exposed to enemy attacks'
      );
      await ticks(4);
      assert.match(await page.evaluate('terminalReview.nextObjective.name'), /ESCORT BLUE SEVEN/);
      assert(
        await page.evaluate(
          "!document.querySelector('#encounter-health').hidden && document.querySelector('#encounter-health').textContent.includes('Blue Seven')"
        ),
        'pilot uses the shared persistent escort health bar'
      );
      await page.evaluate(
        `(()=>{const r=terminalReview,w=r.scene.getObjectByName('downed-pilot-v19');r.camera.position.set(w.position.x+11,7,w.position.z+12);r.camera.lookAt(w.position.x,1.5,w.position.z);r.renderer.render(r.scene,r.camera);return true})()`
      );
      await page.screenshot('pilot-crash-site');
      let interception = false;
      const start = await page.evaluate('terminalReview.fieldWorld.escort.root.position.toArray()');
      for (
        let i = 0;
        i < 100 && !(await page.evaluate('terminalReview.fieldStory.complete'));
        i++
      ) {
        await clear();
        await move(await page.evaluate('terminalReview.fieldWorld.escort.root.position'));
        await ticks(15);
        if (
          await page.evaluate(
            'terminalReview.fieldStory.snapshot().captured[1]&&terminalReview.enemies.some(e=>!e.dead)'
          )
        )
          interception = true;
      }
      assert(interception, 'actual late interception spawned');
      assert.notDeepEqual(
        await page.evaluate('terminalReview.fieldWorld.escort.root.position.toArray()'),
        start
      );
    } else if (a.kind === 'waves') {
      for (let i = 0; i < a.waves + 1; i++) {
        await ticks(110);
        await clear();
      }
      await ticks(110);
    } else if (a.kind === 'capture') {
      for (const i of [2, 0, 1]) {
        await clear();
        const nodes = await page.evaluate(
          `import('./src/ui/frontlines-layout.js').then(m=>m.layout.nodes)`
        );
        await move({ x: nodes[i][0], z: nodes[i][1] });
        await ticks(160);
      }
    } else if (a.kind === 'flag') {
      const layout = await page.evaluate(
        `import('./src/ui/frontlines-layout.js').then(m=>m.layout)`
      );
      for (let i = 0; i < a.flags; i++) {
        await clear();
        const node = layout.nodes[a.flags === 1 ? 2 : i];
        await move({ x: node[0], z: node[1] });
        await hold(55);
        assert(await page.evaluate(`terminalReview.fieldStory.carrying`));
        if (a.id === 'field-office-secrets') {
          const before = await page.evaluate(`terminalReview.fieldStory.snapshot()`);
          await page.key('keyDown', 'Escape', 'Escape', 27);
          await page.key('keyUp', 'Escape', 'Escape', 27);
          await ticks(15);
          assert.equal(await page.evaluate(`terminalReview.state`), 'paused');
          assert.deepEqual(await page.evaluate(`terminalReview.fieldStory.snapshot()`), before);
          await page.key('keyDown', 'Escape', 'Escape', 27);
          await page.key('keyUp', 'Escape', 'Escape', 27);
          await ticks(1);
          assert(await page.evaluate(`terminalReview.saveCheckpoint()`));
          const resume = await page.evaluate(
            `(()=>{const u=new URL(location.href);u.searchParams.set('resume','1');return u.href})()`
          );
          await page.load(resume);
          await until(
            () => page.evaluate(`!!window.terminalReview&&terminalReview.state==='playing'`),
            90000
          );
          await ticks(1);
          assert(await page.evaluate(`terminalReview.fieldStory.carrying`));
          assert.equal(
            await page.evaluate(`terminalReview.fieldStory.snapshot().carrying`),
            before.carrying
          );
          console.log('Carried story cargo survived native pause and persisted checkpoint reload');
        }

        await move({ x: layout.spawn[0], z: layout.spawn[1] });
        await hold(80);
      }
    } else {
      await clear();
      let p = await page.evaluate(`terminalReview.fieldWorld.escort.root.position`);
      await move(p);
      await hold(80);
      await clear();
      const before = await page.evaluate(
        `terminalReview.fieldWorld.escort.root.position.toArray()`
      );
      await ticks(10);
      const after = await page.evaluate(`terminalReview.fieldWorld.escort.root.position.toArray()`);
      assert.notDeepEqual(after, before);
      // F input exercises activation; player travel is controlled while the escort follows its real route.
      for (let i = 0; i < 80 && !(await page.evaluate(`terminalReview.fieldStory.complete`)); i++) {
        await clear();
        p = await page.evaluate(`terminalReview.fieldWorld.escort.root.position`);
        await move(p);
        await ticks(15);
      }
    }
    assert(await page.evaluate(`terminalReview.fieldStory.complete`), a.id + ' incomplete');
    const exit = await page.evaluate(
      `import('./src/ui/frontlines-layout.js').then(m=>m.layout.exit)`
    );
    await move({ x: exit[0], z: exit[1] });
    await ticks(2);
    assert.equal(await page.evaluate(`terminalReview.state`), 'ended');
    assert.equal(
      await page.evaluate(`import('./src/story/fleet-state.js').then(m=>m.loadFleet().last.won)`),
      true
    );
    console.log(a.id + ' native objectives and fleet settlement passed');
  }
  if (
    !['factory', 'pilot', 'supplies', 'shield', 'polish'].includes(
      process.env.STORY_FIELD_REVIEW_PART
    )
  ) {
    if (
      !process.env.STORY_FIELD_REVIEW_PART ||
      process.env.STORY_FIELD_REVIEW_PART === 'frontline'
    ) {
      await page.load(base + '/hub.html');
      const url = await page.evaluate(
        `(async()=>{const f=await import('./src/story/fleet-state.js');let s=f.loadFleet();if(s.pending){f.settleFleetMission(false,new URLSearchParams({fleet:s.pending.id,practiceChapter:s.pending.chapter}));s=f.loadFleet();}f.switchFleetSide(s,'light');s.story.step=f.storyFor(s).findIndex(e=>e.chapter==='field-theed-relief-front');const url=f.launchFleetMission(s,'field-theed-relief-front','master','story');f.saveFleet(s);return url})()`
      );
      await page.load(base + '/' + url);
      await until(
        () => page.evaluate(`!!window.terminalReview?.frontline&&terminalReview.state==='playing'`),
        90000
      );
      await page.evaluate(
        `terminalReview.prepare();terminalReview.clear();terminalReview.moveTo(terminalReview.frontlineField.posts[0].position);true`
      );
      await ticks(310);
      assert.equal(await page.evaluate(`terminalReview.frontline.stage`), 1);
      const before = await page.evaluate(
        `terminalReview.frontlineField.carrier.root.position.toArray()`
      );
      await page.evaluate(
        `terminalReview.clear();terminalReview.moveTo(terminalReview.frontlineField.carrier.root.position);true`
      );
      await ticks(10);
      const after = await page.evaluate(
        `terminalReview.frontlineField.carrier.root.position.toArray()`
      );
      assert.notDeepEqual(after, before);
      await page.evaluate(
        `terminalReview.moveTo(terminalReview.frontlineField.carrier.root.position);true`
      );
      const player = await page.evaluate(`terminalReview.actor.root.position.toArray()`);
      await page.key('keyDown', 'KeyD', 'd', 68);
      await ticks(25);
      await page.key('keyUp', 'KeyD', 'd', 68);
      const escaped = await page.evaluate(`terminalReview.actor.root.position.toArray()`);
      assert(
        Math.hypot(escaped[0] - player[0], escaped[2] - player[2]) > 1.5,
        'Native sideways movement escapes carrier overlap'
      );
      await page.evaluate(
        `(()=>{const r=terminalReview;for(let i=0;i<1600&&r.frontline.stage===1;i++){r.prepare();r.clear();r.moveTo(r.frontlineField.carrier.root.position.clone().add({x:4,y:0,z:0}));r.tick();}return true})()`
      );
      assert.equal(await page.evaluate(`terminalReview.frontline.stage`), 2);
      await page.evaluate(
        `terminalReview.moveTo(terminalReview.frontlineField.posts[1].position);true`
      );
      for (let i = 0; i < 110; i++) {
        await clear();
        await ticks(1);
      }
      assert.equal(await page.evaluate(`terminalReview.state`), 'ended');
      assert(
        await page.evaluate(
          `import('./src/story/fleet-state.js').then(f=>{const s=f.loadFleet();return s.last.chapter==='field-theed-relief-front'&&s.last.won&&s.last.mode==='story'&&!s.pending;})`
        )
      );
      console.log('Native carrier contact/escape and complete Frontline story settlement passed');
    }
    // Crosshair scope through real RMB and E input; no production review hooks.
    await page.load(base + '/geonosis.html?hero=crosshair&planet=naboo-palace-hangar');
    await until(() => page.evaluate(`!!window.terminalReview`), 90000);
    await page.click('#deploy');
    await ticks(2);
    await page.click('#battlefield');
    await ticks(1);
    await page.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: 683,
      y: 384,
      button: 'right',
      clickCount: 1,
    });
    await ticks(3);
    assert(
      await page.evaluate(`terminalReview.scoped&&!document.querySelector('.sniper-scope').hidden`)
    );
    assert(
      await page.evaluate(
        `terminalReview.camera.position.distanceTo(terminalReview.actor.root.position)<2`
      )
    );
    await page.evaluate(
      `window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true`
    );
    await page.screenshot('crosshair-first-person-scope');
    await page.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: 683,
      y: 384,
      button: 'right',
      clickCount: 1,
    });
    await ticks(1);
    await page.key('keyDown', 'KeyE', 'e', 69);
    await page.key('keyUp', 'KeyE', 'e', 69);
    await ticks(1);
    assert(
      await page.evaluate(
        `terminalReview.signature?.hero==='crosshair' && terminalReview.signature.shotTargets.length>0`
      )
    );
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    await ticks(1);
    assert(await page.evaluate(`document.querySelector('.sniper-scope').hidden`));
    await page.load(base + '/geonosis.html?hero=durge&planet=muunilinst-durge-yard');
    await until(() => page.evaluate(`!!window.terminalReview`), 90000);
    await page.click('#deploy');
    await ticks(2);
    await page.click('#battlefield');
    await ticks(1);
    await page.evaluate(
      `terminalReview.clear();window.durgeTarget=terminalReview.spawn(terminalReview.actor.root.position.x,terminalReview.actor.root.position.z-2,'droid');true`
    );
    await page.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: 683,
      y: 384,
      button: 'left',
      clickCount: 1,
    });
    await ticks(4);
    await page.evaluate(
      `window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true`
    );
    await page.screenshot('durge-primary-tendrils');
    await page.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: 683,
      y: 384,
      button: 'left',
      clickCount: 1,
    });
    await ticks(20);
    assert(
      await page.evaluate(
        `terminalReview.actor.isForce&&!terminalReview.actor.blade&&durgeTarget.hp<durgeTarget.maxHp`
      )
    );
    await page.load(base + '/kaiju.html?beast=gorog&blaster=crosshair&saber=mace&autodeploy=1');
    await until(
      () => page.evaluate(`!!window.terminalReview&&terminalReview.status==='playing'`),
      90000
    );
    await page.evaluate(`for(let i=0;i<100;i++)terminalReview.tick();true`);
    await page.click('#kaiju-view');
    await page.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: 683,
      y: 384,
      button: 'right',
      clickCount: 1,
    });
    await page.evaluate(
      `window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true`
    );
    assert(
      await page.evaluate(
        `!document.querySelector('.sniper-scope').hidden&&terminalReview.encounter.player.scoped`
      )
    );
    assert(
      await page.evaluate(
        `terminalReview.world.camera.position.distanceTo(new terminalReview.world.camera.position.constructor(terminalReview.encounter.player.x,terminalReview.encounter.player.y,terminalReview.encounter.player.z))<2`
      )
    );
    await page.screenshot('crosshair-kaiju-scope');
    await page.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: 683,
      y: 384,
      button: 'right',
      clickCount: 1,
    });
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    await page.evaluate(
      `window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true`
    );
    assert(await page.evaluate(`document.querySelector('.sniper-scope').hidden`));
  }
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
  console.log(
    process.env.STORY_FIELD_REVIEW_PART
      ? `Story field ${process.env.STORY_FIELD_REVIEW_PART} native review passed`
      : 'Story field browser review passed; all ground assignments, native input, Hard Frontline, scope and settlement'
  );
} finally {
  page.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
}
