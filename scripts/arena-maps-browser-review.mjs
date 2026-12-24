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
            `globalThis.terminalReview={get state(){return state},get hero(){return hero},get planet(){return currentPlanet.id},get mission(){return mission},get enemies(){return enemies},get actor(){return actor},get ability(){return ability},get hp(){return hp},get energy(){return energy},get elapsed(){return elapsed},get ward(){return ward},moments,arenaRun,spawn,damageEnemy,harm,clearTransient,fireBolt,get bolts(){return bolts},unprotect(){resumeProtection=0;hp=maxHp;energy=100;ward=0;},get playerSnapshot(){return {hp,energy,ammo,ability,reload,elapsed,kills,stats:{...combatStats},squad:commandos.snapshot()}},terrain,collisionMeshes,signatureVisuals,cameraTarget,desiredCamera,staticMeshes,renderer,scene,camera,tick(){frame(previous+40);scene.updateMatrixWorld(true)},prepare(){arrivalScene.skip();moments.skip();resumeProtection=999;},fire(value){mouseDown=value}};const missionHUD = createMissionHUD();`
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
const { arenaMaps } = await import('../src/modes/arena/arena-content.js');
let page;
try {
  mkdirSync('browser-review', { recursive: true });
  page = await browser();
  const catalog = process.env.ARENA_MAP_REVIEW_PART === 'catalog';
  const hazards = process.env.ARENA_MAP_REVIEW_PART === 'hazards';
  const expansion = ['expansion', 'second'].includes(process.env.ARENA_MAP_REVIEW_PART);
  if (process.env.ARENA_MAP_REVIEW_PART !== 'combat') {
    await page.send('Page.navigate', {
      url: base + '/hub.html?panel=' + (catalog ? 'bossBattle' : 'arena'),
    });
    await until(
      () =>
        page.evaluate(`!!document.getElementById('${catalog ? 'boss-planet' : 'arena-config'}')`),
      90000
    );
    assert(await page.evaluate(`!document.getElementById('expedition')`));
    if (catalog) {
      const { battleMaps } = await import('../src/world/catalog/battle-map-catalog.js');
      assert.equal(
        await page.evaluate(`document.querySelectorAll('#boss-planet option').length`),
        battleMaps.length + 1
      );
    } else
      assert.equal(
        await page.evaluate(`document.querySelectorAll('#map option').length`),
        arenaMaps.length + 1
      );
    for (const [id] of arenaMaps.filter(([id]) =>
      catalog
        ? [
            'arena-hutt-coliseum',
            'arena-bespin-ring',
            'arena-mustafar-crucible',
            'arena-kamino-dome',
            'arena-naboo-court',
          ].includes(id)
        : (expansion
            ? id.startsWith(process.env.ARENA_MAP_REVIEW_PART === 'second' ? 'p2-' : 'exp-')
            : !hazards) ||
          (!expansion &&
            ['arena-ilum-caves', 'arena-jabba-flotilla', 'arena-mustafar-river'].includes(id))
    )) {
      await page.send('Page.navigate', {
        url:
          base +
          '/geonosis.html?' +
          new URLSearchParams({
            ...(catalog ? { bossBattle: 'marr', rounds: '1' } : { arena: '1' }),
            autodeploy: '1',
            hero: 'aayla',
            planet: id,
            combatDifficulty: 'easy',
            expedition: '1',
          }),
      });
      await until(
        () =>
          page.evaluate(
            `globalThis.terminalReview?.planet===${JSON.stringify(id)}&&terminalReview.state==='playing'`
          ),
        90000
      );
      await page.evaluate(
        'terminalReview.prepare();for(let i=0;i<8;i++)terminalReview.tick();true'
      );
      assert(
        await page.evaluate(
          `terminalReview.scene.userData.arenaScenery.name===${JSON.stringify((id.startsWith('exp-') || id.startsWith('p2-') ? 'expansion-location-' : 'arena-stadium-') + id)}`
        )
      );
      if (
        id === 'geonosis' ||
        id === 'mandalore' ||
        id === 'felucia' ||
        id.startsWith('arena-') ||
        id.startsWith('exp-') ||
        id.startsWith('p2-')
      )
        await page.screenshot('arena-map-' + id);
      if (hazards) {
        assert(
          await page.evaluate(
            `(()=>{const r=terminalReview;return r.terrain.elevated&&r.terrain.floorAt(r.actor.root.position.x,r.actor.root.position.z)!==null})()`
          )
        );
        if (id === 'arena-jabba-flotilla') {
          await page.evaluate(`terminalReview.actor.root.position.set(21.7,0,15);true`);
          await page.key('keyDown', 'KeyD', 'd', 68);
          await page.key('keyDown', 'Space', ' ', 32);
          await page.evaluate('for(let i=0;i<20;i++)terminalReview.tick();true');
          await page.key('keyUp', 'Space', ' ', 32);
          await page.key('keyUp', 'KeyD', 'd', 68);
          assert(
            await page.evaluate(
              `terminalReview.actor.root.position.x>25&&terminalReview.actor.root.position.y>=0&&terminalReview.state==='playing'`
            ),
            'native jump reaches the separate starboard skiff'
          );
          await page.screenshot('hazard-barge-skiff-jump');
        }
        const fall =
          id === 'arena-ilum-caves' ? [0, -5] : id === 'arena-mustafar-river' ? [12, 10] : [24, 15];
        await page.evaluate(`terminalReview.actor.root.position.set(${fall[0]},0,${fall[1]});true`);
        await page.evaluate('for(let i=0;i<80;i++)terminalReview.tick();true');
        assert(
          await page.evaluate(`terminalReview.hp===0&&terminalReview.state!=='playing'`),
          id + ' fall is lethal despite fixture protection'
        );
        console.log('Hazard floor, real fall and scene verified:', id);
        continue;
      }
      await page.key('keyDown', 'KeyD', 'd', 68);
      await page.evaluate('for(let i=0;i<260;i++)terminalReview.tick();true');
      await page.key('keyUp', 'KeyD', 'd', 68);
      assert(
        await page.evaluate(
          `(async()=>{const {arenaContains}=await import('./src/modes/arena/arena-content.js');return arenaContains(${JSON.stringify(id)},terminalReview.actor.root.position.x,terminalReview.actor.root.position.z,.44)})()`
        ),
        id + ' perimeter holds'
      );
      assert(await page.evaluate('!terminalReview.moments.active'));
      if (expansion) {
        assert(
          await page.evaluate(
            `terminalReview.scene.children.filter(o=>o.userData.expansionCover).length===6`
          ),
          id + ' authored cover dressing'
        );
        const snapshot =
          'JSON.stringify(terminalReview.scene.userData.expansionScenery.userData.animations.map(a=>[a.root.position.toArray(),a.root.rotation.toArray(),a.root.scale.toArray(),a.positions?Array.from(a.positions):null,a.root.material?.opacity]))';
        const before = await page.evaluate(snapshot);
        await page.key('keyDown', 'Escape', 'Escape', 27);
        await page.key('keyUp', 'Escape', 'Escape', 27);
        await page.evaluate('for(let i=0;i<20;i++)terminalReview.tick();true');
        assert.equal(await page.evaluate(snapshot), before, id + ' background pause');
        await page.key('keyDown', 'Escape', 'Escape', 27);
        await page.key('keyUp', 'Escape', 'Escape', 27);
      }
      console.log('Arena map playable and bounded:', id);
    }
  }
  if (!hazards && !expansion && !catalog) {
    // Actual Easy wave twelve, including an injured rival: no cinematic or stopped clock.
    await page.send('Page.navigate', {
      url:
        base +
        '/geonosis.html?arena=1&autodeploy=1&hero=aayla&planet=geonosis&combatDifficulty=easy',
    });
    await until(
      () =>
        page.evaluate(
          `globalThis.terminalReview?.planet==='geonosis'&&terminalReview.state==='playing'`
        ),
      90000
    );
    await page.evaluate(
      `(()=>{const r=terminalReview;r.prepare();r.arenaRun.reset({cleared:11,stacks:{},report:{damage:0,defeated:{}},offered:['damage'],player:r.playerSnapshot});return true})()`
    );
    await page.click('[data-perk=damage]');
    const name = await page.evaluate(
      `(()=>{const r=terminalReview;r.prepare();for(let i=0;i<1000;i++){r.tick();const rival=r.enemies.find(e=>e.duelHero&&!e.dead);if(rival){rival.hp=rival.maxHp*.4;return rival.name}}return null})()`
    );
    assert(name, 'Easy wave twelve has a named rival');
    const clock = await page.evaluate('terminalReview.elapsed');
    await page.evaluate('for(let i=0;i<150;i++)terminalReview.tick();true');
    assert.equal(await page.evaluate('terminalReview.state'), 'playing');
    assert(await page.evaluate('!terminalReview.moments.active'));
    assert(await page.evaluate(`terminalReview.elapsed>${clock + 4}`));
    assert(
      await page.evaluate(
        `document.querySelector('.arena-opponents').textContent.includes(${JSON.stringify(name)})`
      )
    );
    assert(
      await page.evaluate(
        `(()=>{const r=document.querySelector('.arena-opponents').getBoundingClientRect();return r.x>innerWidth*.65&&r.y<150})()`
      )
    );
    await page.screenshot('arena-easy-wave12');
    console.log('Easy wave twelve remains live after rival critical health:', name);
    for (const clearedWave of [12, 13]) {
      const cleared = await page.evaluate(
        `(()=>{const r=terminalReview;for(let n=0;n<2500;n++){for(const e of r.enemies)if(!e.dead)r.damageEnemy(e,1000000,{guardResolved:true});r.tick();if(r.arenaRun.cleared===${clearedWave})return r.arenaRun.cleared}return null})()`
      );
      assert.equal(cleared, clearedWave);
      if (await page.evaluate(`terminalReview.arenaRun.phase==='upgrade'`))
        await page.click('.arena-rewards [data-perk]');
    }
    const giant = await page.evaluate(
      `(()=>{const r=terminalReview;r.prepare();for(let n=0;n<600;n++){r.tick();const e=r.enemies.find(e=>e.arenaGiant&&!e.dead);if(e)return {name:e.name,hp:e.hp}}return null})()`
    );
    assert(giant);
    await page.evaluate('terminalReview.tick();true');
    assert(
      await page.evaluate(`terminalReview.enemies.filter(e=>!e.dead).length===1`),
      'First Kaiju wave is a solo introduction'
    );
    const hit = await page.evaluate(
      `(async()=>{const r=terminalReview,{THREE}=await import('./src/world/geometry/frontlines-primitives.js'),e=r.enemies.find(e=>e.arenaGiant&&!e.dead);let selected,volume=0;e.root.updateWorldMatrix(true,true);e.arenaGiant.rig.body.traverse(o=>{if(!o.isMesh)return;const b=new THREE.Box3().setFromObject(o),size=b.getSize(new THREE.Vector3()),v=size.x*size.y*size.z;if(v>volume){volume=v;selected=b.getCenter(new THREE.Vector3())}});const before=e.hp;r.fireBolt(selected.clone().add(new THREE.Vector3(18,0,0)),selected,true,26);for(let n=0;n<24;n++)r.tick();return e.hp<before})()`
    );
    assert(hit, 'An actual projectile damages the visible giant body');
    await page.evaluate(
      `(()=>{const r=terminalReview,e=r.enemies.find(e=>e.arenaGiant&&!e.dead);e.hp=e.maxHp*.3;for(let n=0;n<20;n++)r.tick();return true})()`
    );
    assert(
      await page.evaluate(
        `terminalReview.enemies.find(e=>e.arenaGiant&&!e.dead).arenaGiant.state.phase===2`
      )
    );
    assert(await page.evaluate("!terminalReview.moments.active&&terminalReview.state==='playing'"));
    assert(
      await page.evaluate(
        `document.querySelector('.arena-opponents').textContent.includes(${JSON.stringify(giant.name)})`
      )
    );
    await page.screenshot('arena-solo-kaiju-phase3');
    console.log(
      'Solo Kaiju wave fourteen passed: whole-body projectile hit, top-right name/health and uninterrupted third attack phase'
    );
    // Controlled real projectiles through native guard input; no invulnerability fixture.
    await page.send('Page.navigate', {
      url:
        base +
        '/geonosis.html?arena=1&autodeploy=1&hero=aayla&planet=geonosis&combatDifficulty=easy',
    });
    await until(
      () =>
        page.evaluate(
          `globalThis.terminalReview?.planet==='geonosis'&&terminalReview.arenaRun.wave===1&&terminalReview.state==='playing'`
        ),
      90000
    );
    await page.evaluate('terminalReview.prepare();terminalReview.unprotect();true');
    await page.click('#battlefield');
    await until(() => page.evaluate('!!document.pointerLockElement'));
    await page.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: 683,
      y: 384,
      button: 'right',
      buttons: 2,
      clickCount: 1,
    });
    for (const angle of [-75, 0, 75]) {
      const result = await page.evaluate(
        `(async()=>{const r=terminalReview,{THREE}=await import('./src/world/geometry/frontlines-primitives.js');const hp=r.hp,a=${angle}*Math.PI/180,p=r.actor.root.position;const origin=p.clone().add(new THREE.Vector3(Math.sin(a)*4,1.3,-Math.cos(a)*4));r.fireBolt(origin,p.clone().add(new THREE.Vector3(0,1.3,0)),false,10);for(let i=0;i<9;i++)r.tick();return {before:hp,after:r.hp}})()`
      );
      assert.equal(result.after, result.before, 'Aayla guards B1 shot at ' + angle + ' degrees');
    }
    await page.screenshot('arena-aayla-guard');
    await page.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: 683,
      y: 384,
      button: 'right',
      buttons: 0,
      clickCount: 1,
    });
    // Obi-Wan's native E protects without holding right mouse, including rear attacks.
    await page.send('Page.navigate', {
      url:
        base +
        '/geonosis.html?arena=1&autodeploy=1&hero=obiwan&planet=geonosis&combatDifficulty=easy',
    });
    await until(
      () =>
        page.evaluate(
          `globalThis.terminalReview?.hero==='obiwan'&&terminalReview.state==='playing'`
        ),
      90000
    );
    await page.evaluate('terminalReview.prepare();terminalReview.unprotect();true');
    await page.key('keyDown', 'KeyE', 'e', 69);
    await page.key('keyUp', 'KeyE', 'e', 69);
    assert(await page.evaluate('terminalReview.ward>0'));
    const guarded = await page.evaluate(
      `(async()=>{const r=terminalReview,{THREE}=await import('./src/world/geometry/frontlines-primitives.js'),hp=r.hp;for(const sign of [-1,1]){const p=r.actor.root.position;r.fireBolt(p.clone().add(new THREE.Vector3(0,1.3,sign*4)),p.clone().add(new THREE.Vector3(0,1.3,0)),false,10);for(let i=0;i<9;i++)r.tick()}return r.hp===hp})()`
    );
    assert(guarded, 'Soresu protects front and rear without block input');
    await page.screenshot('arena-obiwan-soresu');
    await page.evaluate(
      'for(let i=0;i<200;i++)terminalReview.tick();terminalReview.harm(10000,terminalReview.actor.root.position.clone(),true);true'
    );
    assert.equal(await page.evaluate('terminalReview.state'), 'ended');
    await page.click('#choose');
    await until(
      () =>
        page.evaluate(`!!document.getElementById('${catalog ? 'boss-planet' : 'arena-config'}')`),
      90000
    );
    assert(await page.evaluate(`new URLSearchParams(location.search).get('shipHero')==='obiwan'`));
    assert.equal(
      await page.evaluate(
        `(async()=>{const {loadFleet}=await import('./src/story/fleet-state.js');return loadFleet().hero})()`
      ),
      'obiwan'
    );
  }
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
  console.log(
    catalog
      ? 'Boss Battle catalogue subset passed: 106 menu options plus random, five previously Arena-only stadiums, actual rigs, native movement, containment and screenshots.'
      : hazards
        ? 'Hazard map subset passed: three original locations, physical deck gaps, native skiff jump and fatal falls. Travel placement and clocks are controlled fixtures.'
        : expansion
          ? `Expansion map subset passed: ${process.env.ARENA_MAP_REVIEW_PART === 'second' ? 'six' : 'ten'} selections, authored cover, walking boundaries, background pause and screenshots.`
          : 'Arena expansion passed: all maps, expedition retirement, round twelve, top-right rival HUD, native Aayla guard and Obi-Wan Soresu. Ticks, shots and wave setup are controlled fixtures.'
  );
} finally {
  page?.close();
  server.online.close();
  await new Promise((r) => server.close(r));
}
