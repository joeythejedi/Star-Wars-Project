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
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.requestAnimationFrame=()=>1;window.reviewRender=false;',
  });
  await page.send('Fetch.enable', {
    patterns: [{ urlPattern: '*/geonosis.js', requestStage: 'Request' }],
  });
  const ticks = async (n) =>
    page.evaluate(
      `(()=>{for(let i=0;i<${n};i++){terminalReview.prepare();terminalReview.tick();}return true})()`
    );
  for (const hero of (process.env.ERA_REVIEW_EXPANSION
    ? process.env.ERA_REVIEW_EXPANSION === '3'
      ? ['sabine', 'nihilus']
      : process.env.ERA_REVIEW_EXPANSION === '2'
        ? ['sifodyas', 'jocasta', 'zannah', 'marr']
        : ['depa', 'yaddle', 'bane', 'traya']
    : ['malgus', 'revan', 'bastila', 'satele', 'hk47', 'quigon']
  ).filter(
    (id) =>
      !process.env.ERA_REVIEW_FINALES &&
      (!process.env.ERA_REVIEW_HERO || id === process.env.ERA_REVIEW_HERO)
  )) {
    console.log('Loading', hero);
    await page.load(
      base +
        '/geonosis.html?practiceChapter=story-' +
        hero +
        '-1&difficulty=' +
        (process.env.ERA_REVIEW_DIFFICULTY || 'story')
    );
    await until(() => page.evaluate('!!window.terminalReview'), 90000);
    console.log('Ready to deploy', hero);
    await page.click('#deploy');
    await ticks(2);
    assert.equal(await page.evaluate('terminalReview.hero'), hero);
    await page.click('#battlefield');
    await ticks(1);
    await page.key('keyDown', 'KeyF', 'f', 70);
    await page.key('keyDown', 'KeyE', 'e', 69);
    await page.key('keyUp', 'KeyE', 'e', 69);
    await ticks(2);
    assert.equal(await page.evaluate('terminalReview.energy'), 100, hero + ' F lock');
    await page.key('keyUp', 'KeyF', 'f', 70);
    const powerBefore = ['sabine', 'nihilus'].includes(hero)
      ? await page.evaluate('terminalReview.powerSetup()')
      : null;
    await page.key('keyDown', 'KeyE', 'e', 69);
    await page.key('keyUp', 'KeyE', 'e', 69);
    await ticks(1);
    assert(await page.evaluate('terminalReview.ability>0'), hero + ' personal E');
    if (hero === 'nihilus') {
      const after = await page.evaluate(
        '({hp:terminalReview.hp,targets:terminalReview.enemies.filter(e=>!e.dead).slice(0,2).map(e=>e.hp)})'
      );
      const drained = powerBefore.targets.reduce((n, v, i) => n + v - after.targets[i], 0);
      assert(drained > 0);
      assert.equal(after.hp - powerBefore.hp, drained, 'actual damage is transferred as health');
    }
    await page.evaluate(
      'window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true'
    );
    await page.screenshot('era-' + hero);
    assert(
      await page.evaluate(
        'terminalReview.camera.position.distanceTo(terminalReview.actor.root.position)>3'
      ),
      hero + ' clear third-person camera'
    );
    assert(
      await page.evaluate(
        'terminalReview.actor.root.position.toArray().every(Number.isFinite)&&terminalReview.enemies.every(e=>Number.isFinite(e.hp)&&e.root.position.toArray().every(Number.isFinite))'
      )
    );
    console.log(hero + ' native mission, F lock, personal E and render passed');
    if (hero === 'malgus' && !process.env.ERA_REVIEW_SKIP_ASSAULT) {
      assert(await page.evaluate('terminalReview.maxHp>=600'));
      for (let wave = 0; wave < 12; wave++) {
        console.log('Temple group', wave + 1);
        const z = [16, -8, -39][Math.floor(wave / 4)];
        await page.evaluate(`terminalReview.moveTo({x:0,z:${z}});true`);
        await ticks(60);
        assert.equal(await page.evaluate('terminalReview.fieldStory.snapshot().wave'), wave + 1);
        await page.evaluate('terminalReview.clear();true');
        await ticks(1);
        if (wave === 3) {
          assert(await page.evaluate('terminalReview.fieldStory.snapshot().captured[0]'));
          assert(await page.evaluate('terminalReview.saveCheckpoint()'));
          const url = await page.evaluate(
            '(()=>{const u=new URL(location.href);u.searchParams.set("resume","1");u.searchParams.set("autodeploy","1");return u.href})()'
          );
          await page.load(url);
          await until(() => page.evaluate('!!window.terminalReview'), 90000);
          await page.click('#resume-checkpoint');
          await until(() => page.evaluate('terminalReview.state==="playing"'), 90000);
          await ticks(1);
          assert.equal(await page.evaluate('terminalReview.fieldStory.snapshot().wave'), 4);
        }
      }
      assert(await page.evaluate('terminalReview.fieldStory.complete'));
      await page.evaluate('terminalReview.moveTo({x:0,z:-48});true');
      await ticks(2);
      assert.equal(await page.evaluate('terminalReview.state'), 'ended');
      console.log(
        'Malgus all twelve defender groups / three gates, checkpoint reload and victory passed'
      );
    }
    if (hero === 'bastila') {
      assert.equal(
        await page.evaluate('terminalReview.fieldStory&&terminalReview.mission.field.kind'),
        'capture'
      );
      const layout = await page.evaluate(
        'import("./src/ui/frontlines-layout.js").then(m=>m.layout)'
      );
      for (const index of [2, 0, 1]) {
        await page.evaluate('terminalReview.clear();true');
        await page.evaluate(
          `terminalReview.moveTo({x:${layout.nodes[index][0]},z:${layout.nodes[index][1]}});true`
        );
        await ticks(160);
      }
      assert(await page.evaluate('terminalReview.fieldStory.complete'));
      await page.evaluate(`terminalReview.moveTo({x:${layout.exit[0]},z:${layout.exit[1]}});true`);
      await ticks(3);
      assert.equal(await page.evaluate('terminalReview.state'), 'ended');
      console.log('Bastila unordered transit-court capture and extraction passed');
    }
  }
  if (process.env.ERA_REVIEW_FINALES) {
    for (const hero of process.env.ERA_REVIEW_EXPANSION
      ? process.env.ERA_REVIEW_EXPANSION === '3'
        ? ['sabine', 'nihilus']
        : process.env.ERA_REVIEW_EXPANSION === '2'
          ? ['sifodyas', 'jocasta', 'zannah', 'marr']
          : ['depa', 'yaddle', 'bane', 'traya']
      : ['malgus', 'revan', 'bastila', 'satele', 'hk47', 'quigon']) {
      await page.load(
        base + '/geonosis.html?practiceChapter=story-' + hero + '-finale&difficulty=master'
      );
      await until(() => page.evaluate('!!window.terminalReview'), 90000);
      await page.click('#deploy');
      await ticks(2);
      assert(
        await page.evaluate(
          'terminalReview.enemies.some(e=>e.objectiveBoss&&!e.dead&&Number.isFinite(e.hp))'
        ),
        hero + ' finale commander'
      );
      await page.key('keyDown', 'Escape', 'Escape', 27);
      await page.key('keyUp', 'Escape', 'Escape', 27);
      const elapsed = await page.evaluate('terminalReview.elapsed');
      await ticks(5);
      assert.equal(await page.evaluate('terminalReview.elapsed'), elapsed);
      await page.key('keyDown', 'Escape', 'Escape', 27);
      await page.key('keyUp', 'Escape', 'Escape', 27);
      await page.evaluate(
        '(()=>{const r=terminalReview,e=r.enemies.find(e=>e.objectiveBoss&&!e.dead);r.damageEnemy(e,e.maxHp*.6,{guardResolved:true,noStagger:true});return true})()'
      );
      await ticks(3);
      assert(
        await page.evaluate('terminalReview.enemies.some(e=>e.objectiveBoss&&e.phaseTwo)'),
        hero + ' second phase'
      );
      await page.evaluate(
        'window.reviewRender=true;terminalReview.tick();window.reviewRender=false;true'
      );
      await page.screenshot('era-finale-' + hero);
      for (let i = 0; i < 4; i++) {
        await page.evaluate('terminalReview.clear();true');
        await ticks(3);
      }
      const exit = await page.evaluate(
        'import("./src/ui/frontlines-layout.js").then(m=>m.layout.exit)'
      );
      await page.evaluate(`terminalReview.moveTo({x:${exit[0]},z:${exit[1]}});true`);
      await ticks(100);
      assert.equal(
        await page.evaluate('terminalReview.state'),
        'ended',
        hero + ' finale completion'
      );
      console.log(hero + ' Hard finale: native rig, pause, phase handoff and victory passed');
    }
    await page.load(
      base + '/geonosis.html?hero=malgus&planet=coruscant-sacked-temple&combatDifficulty=hard'
    );
    await until(() => page.evaluate('!!window.terminalReview'), 90000);
    await page.click('#deploy');
    await ticks(2);
    assert.equal(
      await page.evaluate('terminalReview.maxHp'),
      150,
      'ordinary Malgus keeps balanced health'
    );
    await page.evaluate(
      'terminalReview.unprotect();terminalReview.harm(100000,terminalReview.actor.root.position,true);true'
    );
    await ticks(2);
    assert.equal(await page.evaluate('terminalReview.state'), 'ended');
    await page.click('#retry');
    await ticks(2);
    assert.equal(await page.evaluate('terminalReview.maxHp'), 150);
    assert.equal(await page.evaluate('terminalReview.state'), 'playing');
    console.log('Ordinary Malgus: no story power leak, defeat and retry passed');
  }
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
  console.log('Earlier-era native review passed');
} catch (e) {
  console.error(page.errors);
  console.error(
    await page
      .evaluate(
        '({state:window.terminalReview?.state,checkpoint:!!window.terminalReview?.checkpoint,copy:document.querySelector("#mission-copy")?.textContent})'
      )
      .catch(() => null)
  );
  throw e;
} finally {
  page.close();
  await new Promise((r) => server.close(r));
}
