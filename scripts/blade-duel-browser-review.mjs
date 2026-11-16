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
          .replace('Math.random() >= 0.05', '(window.reviewForceDuel ? 0 : Math.random()) >= 0.05')
          .replaceAll(
            'renderer.render(scene, camera);',
            'if(window.reviewRender)renderer.render(scene,camera);'
          )
          .replace(
            '  const missionHUD = createMissionHUD();',
            `globalThis.terminalReview={prepareContact(){cancelBladeDuel();arrivalScene.skip();moments.skip();hp=maxHp;resumeProtection=0;duelCountdown=0;bladeDuelCooldown=0;yaw=0;const e=enemies.find(e=>e.duelHero);e.root.position.copy(actor.root.position).add(new THREE.Vector3(0,0,-2.1));e.hp=e.maxHp=400;e.stun=999;window.reviewForceDuel=true;return true},resetDuel(){window.reviewForceDuel=false;cancelBladeDuel()},forceDuel(kind){arrivalScene.skip();moments.skip();hp=maxHp;resumeProtection=0;bladeDuelOpponent=enemies.find(e=>e.duelHero);if(!bladeDuelOpponent)throw Error('No rival');bladeDuelOpponent.root.position.copy(actor.root.position).add(new THREE.Vector3(0,0,-2.1));bladeDuelOpponent.hp=bladeDuelOpponent.maxHp=400;bladeDuel=createBladeDuel({id:++bladeDuelSerial,kind,random:()=>.4,difficulty:'easy',fighters:[{id:'player',hero,name:profile.short},{id:'opponent',hero:bladeDuelOpponent.duelHero,name:'Opponent',ai:true}]});if(kind==='targets')bladeDuel.skill.accuracy=1;return true},get duel(){return bladeDuel},get frozen(){return {time,elapsed,ability,hp,enemy:bladeDuelOpponent?.hp}},duelView:bladeDuelView,get state(){return state},get hero(){return hero},get planet(){return currentPlanet.id},get mission(){return mission},get enemies(){return enemies},get actor(){return actor},get ability(){return ability},get energy(){return energy},get stream(){return lightningStream},collisionMeshes,signatureVisuals,cameraTarget,desiredCamera,staticMeshes,renderer,scene,camera,tick(){frame(previous+40);scene.updateMatrixWorld(true)},prepare(){arrivalScene.skip();moments.skip();resumeProtection=999;},fire(value){mouseDown=value}};const missionHUD = createMissionHUD();`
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
  await page.load(
    base +
      '/geonosis.html?bossBattle=obiwan&hero=anakin&planet=geonosis&combatDifficulty=easy&autodeploy=1'
  );
  await until(() => page.evaluate('!!globalThis.terminalReview'), 90000);
  console.log(
    await page.evaluate(
      '({state:terminalReview.state,hero:terminalReview.hero,enemies:terminalReview.enemies.map(e=>e.duelHero)})'
    )
  );
  await page.evaluate('terminalReview.prepareContact();true');
  await page.click('#battlefield');
  await page.click('#battlefield');
  await page.evaluate('for(let i=0;i<15;i++)terminalReview.tick();true');
  assert(
    await page.evaluate('!!terminalReview.duel'),
    'Actual saber contact starts the controlled five-percent roll'
  );
  assert.equal(
    await page.evaluate('terminalReview.frozen.enemy'),
    400,
    'Triggering contact is replaced by the duel'
  );
  console.log('Native primary attack started a blade duel');
  await page.evaluate('terminalReview.resetDuel();true');
  for (const kind of process.env.BLADE_REVIEW_PART
    ? [process.env.BLADE_REVIEW_PART]
    : [
        'clash',
        'targets',
        'parry',
        'guard',
        'footwork',
        'riposte',
        'feint',
        'sequence',
        'tempo',
        'sidestep',
      ]) {
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: kind === 'guard' ? 1440 : 1366,
      height: kind === 'guard' ? 900 : 768,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const captured = new Set();
    await page.evaluate(`terminalReview.forceDuel('${kind}');terminalReview.tick();true`);
    const before = await page.evaluate('terminalReview.frozen');
    await page.evaluate('for(let i=0;i<48;i++)terminalReview.tick();true');
    assert.deepEqual(await page.evaluate('terminalReview.frozen'), before);
    await page.screenshot('blade-duel-' + kind);
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    const frozen = await page.evaluate('terminalReview.duel.time');
    await page.evaluate('for(let i=0;i<12;i++)terminalReview.tick();true');
    assert.equal(await page.evaluate('terminalReview.duel.time'), frozen);
    await page.click('#resume');
    await page.evaluate('for(let i=0;i<8;i++)terminalReview.tick();true');
    // Play through the actual capture listeners: mouse for clashes, keys for the other games.
    for (let i = 0; i < 3600; i++) {
      const d = await page.evaluate(
        'terminalReview.duel && ({beats:terminalReview.duel.beats,second:terminalReview.duel.secondDirection,phase:terminalReview.duel.phase,t:terminalReview.duel.phaseTime,defender:terminalReview.duel.defender,direction:terminalReview.duel.direction,safe:terminalReview.duel.safeLane,responded:terminalReview.duel.responded,ready:terminalReview.duel.riposteReady,attacker:terminalReview.duel.attacker,turn:terminalReview.duel.turn,circles:terminalReview.duel.circles})'
      );
      if (!d) break;
      if (
        !captured.has('play') &&
        ((kind === 'targets' && d.phase === 'defend') ||
          (kind !== 'targets' && ['clash', 'exchange'].includes(d.phase)))
      ) {
        captured.add('play');
        await page.screenshot('blade-play-' + kind);
      }
      if (kind === 'clash' && d.phase === 'finish') {
        for (const [name, start] of [
          ['spin', 1.1],
          ['feint', 1.7],
          ['block', 2.5],
          ['strike', 3.75],
          ['impact', 4.05],
        ])
          if (!captured.has(name) && d.t >= start && d.t < start + 0.12) {
            captured.add(name);
            await page.screenshot('blade-finish-' + name);
          }
      }
      if (d.phase === 'clash') {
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
      }
      if (
        kind === 'targets' &&
        d.turn < 2 &&
        ((d.phase === 'place' && d.attacker === 0) || (d.phase === 'defend' && d.attacker === 1))
      ) {
        const c =
          d.phase === 'place'
            ? [
                [0.2, 0.2],
                [0.5, 0.5],
                [0.8, 0.8],
                [0.2, 0.8],
              ][d.circles.length]
            : d.circles.find((c) => !c.hit);
        if (c) {
          const x = Array.isArray(c) ? c[0] : c.x,
            y = Array.isArray(c) ? c[1] : c.y;
          const r = await page.evaluate(
            '(()=>{const r=document.querySelector(".duel-area").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()'
          );
          for (const type of ['mousePressed', 'mouseReleased'])
            await page.send('Input.dispatchMouseEvent', {
              type,
              x: r.x + x * r.w,
              y: r.y + y * r.h,
              button: 'left',
              clickCount: 1,
            });
        }
      }
      if (
        d.phase === 'exchange' &&
        d.defender === 0 &&
        !d.responded &&
        ['sequence', 'tempo', 'sidestep'].includes(kind)
      ) {
        const when =
          kind === 'sequence'
            ? d.beats === 0
              ? 0.49
              : 1.14
            : kind === 'tempo'
              ? [0.39, 0.84, 1.29][Math.min(2, d.beats)]
              : d.ready
                ? 1.24
                : 0.49;
        if (d.t >= when) {
          const code =
            kind === 'sequence'
              ? { up: 'KeyW', right: 'KeyD', down: 'KeyS', left: 'KeyA' }[
                  d.beats === 0 ? d.direction : d.second
                ]
              : kind === 'sidestep' && !d.ready
                ? ['KeyA', 'KeyS', 'KeyD'][d.safe]
                : 'Space';
          await page.key('keyDown', code, code === 'Space' ? ' ' : 'a', code === 'Space' ? 32 : 65);
          await page.key('keyUp', code, code === 'Space' ? ' ' : 'a', code === 'Space' ? 32 : 65);
        }
      }
      if (
        !['sequence', 'tempo', 'sidestep'].includes(kind) &&
        d.phase === 'exchange' &&
        d.defender === 0 &&
        !d.responded &&
        d.t > (kind === 'riposte' ? (d.ready ? 1.23 : 0.63) : 0.85)
      ) {
        const code = ['guard', 'feint'].includes(kind)
          ? { up: 'KeyW', right: 'KeyD', down: 'KeyS', left: 'KeyA' }[d.direction]
          : kind === 'footwork'
            ? ['KeyA', 'KeyS', 'KeyD'][d.safe]
            : 'Space';
        await page.key('keyDown', code, code === 'Space' ? ' ' : 'a', code === 'Space' ? 32 : 65);
        await page.key('keyUp', code, code === 'Space' ? ' ' : 'a', code === 'Space' ? 32 : 65);
      }
      if (d.phase === 'finish' && d.t > 0.3 && d.t < 0.4)
        await page.screenshot('blade-finish-' + kind);
      await page.evaluate('for(let i=0;i<2;i++)terminalReview.tick();true');
    }
    assert.equal(await page.evaluate('terminalReview.duel'), null);
    assert(
      await page.evaluate('document.activeElement===document.getElementById("battlefield")'),
      'Duel returns keyboard focus to the game'
    );
    console.log(kind + ' complete; battle and pause clocks frozen, native inputs accepted');
  }
  assert.deepEqual(page.errors, []);
  console.log(
    'Blade duel browser review passed' +
      (process.env.BLADE_REVIEW_PART ? ' (' + process.env.BLADE_REVIEW_PART + ' only)' : '')
  );
} catch (error) {
  console.log(page?.errors);
  throw error;
} finally {
  page?.close();
  await new Promise((r) => server.close(r));
}
