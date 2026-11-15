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
      if (name === 'geonosis.js')
        source = source
          .replaceAll(
            'renderer.render(scene, camera);',
            'if(window.reviewRender)renderer.render(scene,camera);'
          )
          .replace(
            '  const missionHUD = createMissionHUD();',
            `globalThis.terminalReview={get state(){return state},get hero(){return hero},get planet(){return currentPlanet.id},get mission(){return mission},get enemies(){return enemies},get actor(){return actor},get ability(){return ability},get energy(){return energy},get stream(){return lightningStream},collisionMeshes,signatureVisuals,cameraTarget,desiredCamera,staticMeshes,renderer,scene,camera,tick(){frame(previous+40);scene.updateMatrixWorld(true)},prepare(){arrivalScene.skip();moments.skip();resumeProtection=999;},fire(value){mouseDown=value}};const missionHUD = createMissionHUD();`
          );
      if (name === 'kaiju.js')
        source =
          source.replace(
            'world.update(dt, voices.speech);',
            'if(window.reviewRender)world.update(dt,voices.speech);'
          ) +
          '\nglobalThis.terminalReview={get status(){return encounter.status},get config(){return encounter.config},get encounter(){return encounter},get held(){return [...keys]},get world(){return world},tick(){frame(previous+40)}};';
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
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.requestAnimationFrame=()=>1;',
  });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Fetch.enable', {
    patterns: ['geonosis.js', 'kaiju.js', 'space.js', 'hub-world.js'].map((name) => ({
      urlPattern: '*/' + name,
      requestStage: 'Request',
    })),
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
      await until(() => evaluate(`document.readyState==='complete'`), 90000);
    },
    async screenshot(name) {
      await evaluate(
        'terminalReview.renderer.render(terminalReview.scene,terminalReview.camera);true'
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
let page;
try {
  mkdirSync('browser-review', { recursive: true });
  page = await browser();
  async function panel(name, selector) {
    await page.send('Page.navigate', { url: base + '/hub.html?panel=' + name });
    await until(
      () => page.evaluate(`!!document.querySelector(${JSON.stringify(selector)})`),
      90000
    );
  }
  async function arrived() {
    await until(() => page.evaluate('!!globalThis.terminalReview'), 90000);
    assert(await page.evaluate(`new URLSearchParams(location.search).get('autodeploy')==='1'`));
  }
  if (process.env.TERMINAL_REVIEW_PART !== 'kaiju-controls') {
    if (process.env.TERMINAL_REVIEW_PART !== 'hero') {
      await panel('arena', '#arena-config');
      assert(await page.evaluate(`location.pathname.endsWith('/hub.html')`));
      await page.set('#hero', 'crosshair');
      await page.set('#map', 'mandalore');
      await page.set('#difficulty', 'hard');
      await page.click('#arena-launch');
      await arrived();
      assert.equal(await page.evaluate('terminalReview.state'), 'playing');
      assert.equal(await page.evaluate('terminalReview.hero'), 'crosshair');
      assert.equal(await page.evaluate('terminalReview.planet'), 'mandalore');
      assert(await page.evaluate(`document.getElementById('briefing').hidden`));
      if (process.env.ARENA_PROFILE) {
        await page.evaluate(
          'terminalReview.prepare();terminalReview.scene.updateMatrixWorld(true);for(let i=0;i<30;i++)terminalReview.tick();true'
        );
        console.log(
          'Camera broad-phase benchmark',
          await page.evaluate(
            `(async()=>{const r=terminalReview,{constrainCamera,cameraCollisionCandidates}=await import('./src/combat/battle-targeting.js'),{THREE}=await import('./src/world/geometry/frontlines-primitives.js');const meshes=r.staticMeshes(),target=r.cameraTarget.clone(),desired=r.desiredCamera.clone(),ray=new THREE.Raycaster();const legacy=Function('THREE','return ('+constrainCamera.toString().replace('const candidates = cameraCollisionCandidates(target, desired, meshes, radius);','const candidates = meshes;')+')')(THREE);function sample(fn){const t=performance.now();for(let i=0;i<100;i++)fn(target,desired.clone(),meshes,ray);return(performance.now()-t)/100}const floors=meshes.filter(m=>m.geometry.parameters?.widthSegments>20),casts=floors.map(m=>m.raycast);for(const floor of floors)floor.raycast=THREE.Mesh.prototype.raycast;sample(legacy);const beforeMs=sample(legacy);floors.forEach((m,i)=>m.raycast=casts[i]);sample(constrainCamera);return {beforeMs,afterMs:sample(constrainCamera),meshes:meshes.length,candidates:cameraCollisionCandidates(target,desired,meshes).length}})()`
          )
        );
        await page.send('Profiler.enable');
        await page.send('Profiler.start');
        const sample = await page.evaluate(
          `(()=>{const r=terminalReview;let meshes=0,triangles=0,shadows=0;r.scene.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(o.castShadow)shadows++}});const t=performance.now();for(let i=0;i<180;i++)r.tick();const cpu=(performance.now()-t)/180;r.renderer.render(r.scene,r.camera);return {meshes,triangles,shadows,cpuMs:cpu,draw:r.renderer.info.render,colliders:r.staticMeshes().length,enemies:r.enemies.length}})()`
        );
        const { profile } = await page.send('Profiler.stop');
        writeFileSync(
          'browser-review/arena-' + process.env.ARENA_PROFILE + '.cpuprofile',
          JSON.stringify(profile)
        );
        console.log('Arena profile', sample);
      }
      await page.evaluate(
        'terminalReview.prepare();terminalReview.fire(true);for(let i=0;i<150;i++)terminalReview.tick();true'
      );
      assert(
        await page.evaluate(`!document.querySelector('.damage-reason, #combat-notice')`),
        'Combat warnings must not cover the aim'
      );
      await page.evaluate('terminalReview.fire(false);true');
      console.log('Arena directly playing; no central combat warning elements');
      await page.screenshot('terminal-arena-direct');
    }
    await page.send('Page.navigate', {
      url:
        base + '/geonosis.html?arena=1&hero=plo&planet=geonosis&combatDifficulty=easy&autodeploy=1',
    });
    await arrived();
    await until(() => page.evaluate(`globalThis.terminalReview?.hero==='plo'`), 90000);
    await page.evaluate('terminalReview.prepare();true');
    await page.key('keyDown', 'KeyE', 'e', 69);
    await page.key('keyUp', 'KeyE', 'e', 69);
    await page.evaluate('terminalReview.tick();true');
    assert(
      await page.evaluate(
        `(()=>{let yellow=false;terminalReview.signatureVisuals.root.traverse(o=>{if(o.isLineSegments&&o.visible)yellow ||= o.material.color.getHexString()==='ffe26b'});return yellow})()`
      )
    );
    await page.screenshot('plo-yellow-judgment');
    const cooldown = await page.evaluate('terminalReview.ability');
    await page.evaluate('for(let i=0;i<8;i++)terminalReview.tick();true');
    assert(
      await page.evaluate(`terminalReview.ability<${cooldown}`),
      'Arena countdown continues ability cooldowns'
    );
    for (const [code, key, number, axis, value] of [
      ['KeyS', 's', 83, 'x', 1],
      ['KeyA', 'a', 65, 'z', 1],
      ['KeyD', 'd', 68, 'z', -1],
    ]) {
      await page.key('keyDown', code, key, number);
      await page.key('keyDown', 'Space', ' ', 32);
      await page.evaluate('for(let i=0;i<2;i++)terminalReview.tick();true');
      await page.key('keyUp', 'Space', ' ', 32);
      await page.key('keyDown', 'Space', ' ', 32);
      await page.evaluate('for(let i=0;i<3;i++)terminalReview.tick();true');
      console.log(
        'Flip input',
        code,
        await page.evaluate(
          `JSON.stringify({hero:terminalReview.hero,state:terminalReview.state,axis:terminalReview.actor.flipAxis,elapsed:terminalReview.actor.flipElapsed,pos:terminalReview.actor.root.position})`
        )
      );
      assert.equal(await page.evaluate(`terminalReview.actor.flipAxis.${axis}`), value);
      assert(
        await page.evaluate('terminalReview.actor.flipElapsed>0'),
        'Countdown must not freeze jump physics'
      );
      await page.screenshot('jump-flip-' + code);
      await page.key('keyUp', 'Space', ' ', 32);
      await page.key('keyUp', code, key, number);
      await page.evaluate('for(let i=0;i<40;i++)terminalReview.tick();true');
      assert(await page.evaluate('Math.abs(terminalReview.actor.flipPivot.quaternion.w)>0.999'));
    }
    await page.click('#battlefield');
    await until(() =>
      page.evaluate(`document.pointerLockElement===document.getElementById('battlefield')`)
    );
    await page.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: 683,
      y: 384,
      button: 'right',
      buttons: 2,
      clickCount: 1,
    });
    await page.evaluate('for(let i=0;i<12;i++)terminalReview.tick();true');
    assert(await page.evaluate('Math.abs(terminalReview.actor.arms[1].rotation.x-1.15)<0.03'));
    await page.screenshot('saber-forward-guard');
    await page.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: 683,
      y: 384,
      button: 'right',
      buttons: 0,
      clickCount: 1,
    });
    console.log(
      'Native Plo input passed: backward/left/right flip axes, upright landing, forward guard and yellow Force Judgment'
    );
    for (const hero of ['jango', 'sidious']) {
      await page.send('Page.navigate', {
        url:
          base +
          '/geonosis.html?arena=1&hero=' +
          hero +
          '&planet=geonosis&combatDifficulty=easy&autodeploy=1',
      });
      await arrived();
      await until(() => page.evaluate(`terminalReview.hero==='${hero}'`), 90000);
      await page.evaluate(
        'terminalReview.prepare();for(let i=0;i<5;i++)terminalReview.tick();true'
      );
      if (hero === 'jango') {
        await page.key('keyDown', 'Space', ' ', 32);
        await page.evaluate('for(let i=0;i<60;i++)terminalReview.tick();true');
        const height = await page.evaluate('terminalReview.actor.root.position.y');
        assert.ok(height > 6, 'one held Space sustains flight');
        assert(await page.evaluate('terminalReview.actor.jetting&&terminalReview.energy<100'));
        await page.screenshot('jango-held-jetpack');
        await page.key('keyUp', 'Space', ' ', 32);
        await page.evaluate('for(let i=0;i<60;i++)terminalReview.tick();true');
        assert(
          await page.evaluate(
            `terminalReview.actor.root.position.y<${height}&&!terminalReview.actor.jetting`
          )
        );
      } else {
        await page.evaluate(
          `(()=>{const r=terminalReview;for(let i=0;i<120;i++)r.tick();const e=r.enemies.find(e=>!e.dead);if(!e)throw Error('Lightning target did not spawn');e.root.position.copy(r.actor.root.position);e.root.position.z-=7;e.hp=e.maxHp=1000;e.lightningReview=true;return true})()`
        );
        await page.click('#battlefield');
        await page.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: 683,
          y: 384,
          button: 'left',
          buttons: 1,
          clickCount: 1,
        });
        assert(
          await page
            .evaluate(
              '(()=>{for(let i=0;i<30;i++){terminalReview.tick();if(!terminalReview.stream.root.visible)return false}return true})()'
            )
            .catch(() => false)
        );
        assert(
          await page.evaluate('terminalReview.enemies.find(e=>e.lightningReview).hp<1000'),
          'connected lightning still deals real damage'
        );
        await page.screenshot('sidious-continuous-lightning');
        await page.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: 683,
          y: 384,
          button: 'left',
          buttons: 0,
          clickCount: 1,
        });
        await page.evaluate('terminalReview.tick();true');
        assert.equal(await page.evaluate('terminalReview.stream.root.visible'), false);
      }
    }
  }
  await page.send('Page.navigate', {
    url:
      base +
      '/kaiju.html?beast=gorog&blaster=jango&saber=anakin&difficulty=training&quality=performance&autodeploy=1',
  });
  await until(
    () => page.evaluate(`globalThis.terminalReview?.encounter?.status==='playing'`),
    90000
  );
  await page.evaluate(
    `const s=terminalReview.encounter;s.transition=0;s.nextAttack=999;s.attack=null;s.hazards=[];terminalReview.tick();true`
  );
  await page.key('keyDown', 'Space', ' ', 32);
  await page.evaluate('for(let i=0;i<60;i++)terminalReview.tick();true');
  assert(
    await page.evaluate(
      'terminalReview.encounter.player.y>6&&terminalReview.encounter.player.jetting'
    ),
    'Kaiju holds Space across frames'
  );
  await page.key('keyUp', 'Space', ' ', 32);
  await page.evaluate('for(let i=0;i<80;i++)terminalReview.tick();true');
  assert(
    await page.evaluate(
      '!terminalReview.encounter.player.jetting&&terminalReview.encounter.player.y<1'
    )
  );
  await page.send('Page.navigate', {
    url:
      base +
      '/kaiju.html?beast=gorog&blaster=sidious&saber=anakin&difficulty=training&quality=performance&autodeploy=1',
  });
  await until(
    () => page.evaluate(`globalThis.terminalReview?.encounter?.status==='playing'`),
    90000
  );
  await page.evaluate(
    'terminalReview.encounter.transition=0;terminalReview.encounter.nextAttack=999;terminalReview.tick();true'
  );
  await page.click('#kaiju-view');
  await page.send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: 683,
    y: 384,
    button: 'left',
    buttons: 1,
    clickCount: 1,
  });
  assert(
    await page.evaluate(
      `(()=>{for(let i=0;i<30;i++){terminalReview.tick();if(!terminalReview.encounter.player.channel)return false}terminalReview.world.update(.04);return terminalReview.world.scene.getObjectByName('ContinuousForceLightning').visible})()`
    )
  );
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync('browser-review/kaiju-sidious-continuous.png', Buffer.from(shot.data, 'base64'));
  await page.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: 683,
    y: 384,
    button: 'left',
    buttons: 0,
    clickCount: 1,
  });
  await page.evaluate('terminalReview.tick();terminalReview.world.update(.04);true');
  assert.equal(
    await page.evaluate(
      `terminalReview.world.scene.getObjectByName('ContinuousForceLightning').visible`
    ),
    false
  );
  console.log(
    'Held controls: native ground and Kaiju Jango flight/release; Sidious connected lightning over 30 consecutive frames and release.'
  );
  if (!['hero', 'kaiju-controls'].includes(process.env.TERMINAL_REVIEW_PART)) {
    await panel('bossBattle', '#boss-hero');
    await page.set('#boss-hero', 'rex');
    await page.set('#boss-enemy', 'grievous');
    await page.set('#boss-planet', 'geonosis');
    await page.click('#station-launch');
    await arrived();
    assert.equal(await page.evaluate('terminalReview.state'), 'playing');
    assert.equal(await page.evaluate('terminalReview.hero'), 'rex');
    assert(await page.evaluate(`document.getElementById('briefing').hidden`));
    await panel('frontline', '#frontline-launch');
    await page.click('#frontline-launch');
    await arrived();
    assert.equal(await page.evaluate('terminalReview.state'), 'playing');
    assert(await page.evaluate(`document.getElementById('briefing').hidden`));
    await panel('kaijuClash', '#kaiju-beast');
    await page.set('#kaiju-beast', 'wampa');
    await page.click('#station-launch');
    await arrived();
    assert.equal(await page.evaluate('terminalReview.status'), 'playing');
    assert.equal(await page.evaluate('terminalReview.config.beast'), 'wampa');
    assert(await page.evaluate(`!document.getElementById('briefing').open`));
    await panel('space', '#space-launch');
    await page.set('#space-craft', 'strike');
    await page.click('#space-launch');
    await arrived();
    assert(await page.evaluate('terminalReview.started'));
    assert.equal(await page.evaluate('terminalReview.config.craft'), 'strike');
    assert(await page.evaluate(`document.getElementById('space-panel').hidden`));
    await page.send('Page.navigate', { url: base + '/space.html?run=missing&autodeploy=1' });
    await until(
      () =>
        page.evaluate(
          `document.getElementById('panel-title')?.textContent==='Operation unavailable'`
        ),
      90000
    );
    assert(
      await page.evaluate(
        `!document.getElementById('space-panel').hidden&&!document.documentElement.classList.contains('direct-space-launch')`
      ),
      'Invalid saved operations remain visible and reviewable'
    );
  }
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
  console.log(
    process.env.TERMINAL_REVIEW_PART === 'kaiju-controls'
      ? 'Kaiju control subset passed: held-Space flight/release and continuous lightning/release; controlled warm-up and clocks.'
      : process.env.TERMINAL_REVIEW_PART === 'hero'
        ? 'Hero animation subset passed: directional flips, forward guard, yellow Force Judgment and live countdown clocks.'
        : 'Terminal review passed: five modes deploy directly; native hero input, animations and countdown clocks passed. Combat ticks are controlled fixtures.'
  );
} finally {
  page?.close();
  server.online.close();
  await new Promise((r) => server.close(r));
}
