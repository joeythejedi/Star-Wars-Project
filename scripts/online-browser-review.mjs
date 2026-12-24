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
const reviewMap = process.env.ONLINE_REVIEW_MAP || 'mandalore';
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
let a, b;
try {
  mkdirSync('browser-review', { recursive: true });
  a = await browser();
  b = await browser();
  await Promise.all([a.load(base + '/online.html'), b.load(base + '/online.html')]);
  if (process.env.ONLINE_REVIEW_PART !== 'ship') {
    for (const [page, name, hero] of [
      [a, 'Joey', 'cody'],
      [b, 'Teammate', 'barriss'],
    ]) {
      await page.set('#player-name', name);
      assert(
        await page.evaluate(
          `!document.getElementById('entry-hero')&&!document.getElementById('server-url')`
        )
      );
      await page.evaluate(
        `localStorage.setItem('online-review-sentinel','campaign unchanged');for(const k of ['outer-rim-fleet-v1','outer-rim-campaign-v2','outer-rim-3d-checkpoint-v2','outer-rim-kaiju-clash-v1'])localStorage.setItem(k,JSON.stringify({sentinel:'unchanged'}));true`
      );
    }
    for (const page of [a, b])
      await page.evaluate(
        `window.recordWrites=[];const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(['outer-rim-fleet-v1','outer-rim-campaign-v2','outer-rim-3d-checkpoint-v2','outer-rim-kaiju-clash-v1'].includes(k))recordWrites.push({key:k,stack:Error().stack});return original.call(this,k,v)};true`
      );
    await a.click('#create-room');
    await until(() => a.evaluate(`onlineReview.room?.code`));
    const code = await a.evaluate('onlineReview.room.code');
    const room = server.online.rooms.get(code);
    assert(await a.evaluate(`document.getElementById('lobby-setup').hidden`));
    await b.set('#join-code', code);
    await b.click('#join-room');
    await until(() => b.evaluate('onlineReview.room?.players.length===2'));
    await until(() => a.evaluate(`!document.getElementById('lobby-setup').hidden`));
    const parity = process.env.ONLINE_REVIEW_PART === 'hero-parity';
    const current = process.env.ONLINE_REVIEW_PART === 'current';
    await a.set('#lobby-hero', current || parity ? 'plagueis' : 'cody');
    await b.set('#lobby-hero', parity ? 'anakin' : current ? 'rex' : 'barriss');
    await until(() =>
      a.evaluate(
        `onlineReview.room.players.some(p=>p.hero==='${current || parity ? 'plagueis' : 'cody'}')&&onlineReview.room.players.some(p=>p.hero==='${parity ? 'anakin' : current ? 'rex' : 'barriss'}')`
      )
    );
    if (parity) {
      await a.set('#online-mode', 'duel');
      await until(() => room.config.mode === 'duel');
    }
    if (current) {
      await a.set('#online-map', reviewMap);
      await a.set('#online-difficulty', 'easy');
      await until(() => room.config.map === reviewMap && room.config.difficulty === 'easy');
    }
    await a.click('#ready');
    await b.click('#ready');
    await until(() => a.evaluate(`!document.getElementById('start-match').disabled`));
    await a.click('#start-match');
    await until(() => a.evaluate(`onlineReview.room?.match?.stage==='combat'`));
    console.log('Two independent browser clients joined and started co-op');
    const sim = room.sim;
    if (parity) {
      const caster = sim.players[0],
        jumper = sim.players[1];
      Object.assign(caster, { x: -12, y: 0, z: 25 });
      Object.assign(jumper, { x: -12, y: 0, z: 15, hp: 10000, maxHp: 10000 });
      await a.click('#online-view');
      await a.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: 683,
        y: 384,
        button: 'left',
        clickCount: 1,
      });
      await until(() => caster.channel && jumper.hp < 10000);
      for (const page of [a, b])
        await until(() =>
          page.evaluate(
            `onlineReview.world.scene.getObjectByName('ContinuousForceLightning')?.visible`
          )
        );
      await delay(500);
      assert(caster.channel);
      assert(sim.events.every((e) => e.type !== 'beam'));
      await a.screenshot('online-duel-plagueis-shared-stream');
      await a.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: 683,
        y: 384,
        button: 'left',
        clickCount: 1,
      });
      await until(() => !caster.channel);
      for (const page of [a, b])
        await until(() =>
          page.evaluate(
            `!onlineReview.world.scene.getObjectByName('ContinuousForceLightning')?.visible`
          )
        );
      await b.click('#online-view');
      await b.key('keyDown', 'KeyS', 's', 83);
      await b.key('keyDown', 'Space', ' ', 32);
      await delay(150);
      await b.key('keyUp', 'Space', ' ', 32);
      await b.key('keyDown', 'Space', ' ', 32);
      await until(
        () => jumper.jumps === 2 && jumper.flipElapsed > 0.03 && jumper.flipElapsed < 0.3
      );
      room.seats[0].paused = true; // Freeze the observed native jump through the room pause authority.
      await b.key('keyUp', 'Space', ' ', 32);
      await b.key('keyUp', 'KeyS', 's', 83);
      assert(jumper.flipAxis.x > 0.9, 'native backwards travel chooses a backflip');
      for (const page of [a, b])
        await until(() =>
          page.evaluate(
            `(()=>{const s=onlineReview.room.match,p=s.players.find(p=>p.hero==='anakin'),r=onlineReview.world.scene.getObjectByName('online-unit-'+p.id);return onlineReview.room.paused&&p.flipAxis.x>.9&&r?.children[0].quaternion.x>0})()`
          )
        );
      await b.screenshot('online-duel-anakin-shared-backflip');
      room.seats[0].paused = false;
      console.log(
        '1v1 native Plagueis continuous stream/release and Anakin backflip are visible to both clients; jump inspection clock is controlled.'
      );
    } else if (process.env.ONLINE_REVIEW_PART === 'grapple') {
      sim.arrivals = [];
      sim.queue = [{ type: 'troop', id: 'droid' }];
      sim.spawnClock = 999;
      const p = sim.players[0],
        t = sim.players[1];
      Object.assign(p, { x: 0, y: 0, z: 12, hp: 1000, maxHp: 1000, dodge: 0 });
      Object.assign(t, { x: 30, z: 30 });
      const hunter = {
        id: 'grapple-fixture',
        kind: 'mandalorian-grapple-hunter',
        type: 'troop',
        name: 'Mandalorian grapple hunter',
        hero: null,
        x: 3,
        y: 0,
        z: 2,
        yaw: Math.PI,
        hp: 1000,
        maxHp: 1000,
        dead: false,
        radius: 0.65,
        stun: 0,
        choked: 0,
        attack: 0,
        windup: 0,
        fireClock: 999,
        damage: 8,
      };
      sim.enemies = [hunter];
      sim.bolts = [];
      await until(() => !!hunter.npc);
      hunter.npc.cooldown = 999;
      for (const page of [a, b])
        await until(
          () =>
            page.evaluate(
              "!!onlineReview.world.scene.getObjectByName('online-unit-grapple-fixture')"
            ),
          30000
        );
      hunter.npc.cooldown = 0.2;
      await until(() => hunter.npc?.castTime > 0, 15000);
      room.seats[0].paused = true; // Freeze the genuine wind-up for a readable art capture.
      for (const page of [a, b])
        await until(
          () =>
            page.evaluate(
              "onlineReview.world.scene.getObjectByName('hunter-grapple-cable')?.visible"
            ),
          15000
        );
      // Read the freshly rendered canvas to inspect the cable without the pause UI.
      const cableArt = await a.evaluate(
        "(()=>{const w=onlineReview.world;w.renderer.render(w.scene,w.camera);return w.renderer.domElement.toDataURL('image/png')})()"
      );
      writeFileSync(
        'browser-review/grapple-cable-art.png',
        Buffer.from(cableArt.split(',')[1], 'base64')
      );
      await a.screenshot('online-grapple-warning');
      room.seats[0].paused = false;
      await until(() => p.hp < 1000 && p.z < 11, 15000);
      assert.equal(hunter.npc.grappleTargetId, p.id);
      await until(() => hunter.npc.grappleTime === 0);
      const hp = t.hp;
      Object.assign(p, { x: 35, z: 35 });
      Object.assign(t, { x: 0, y: 0, z: 12, yaw: 0, dodge: 0, energy: 100 });
      sim.bolts = [];
      Object.assign(hunter.npc, {
        cooldown: 2,
        castTime: 0,
        recovery: 0,
        grappleTime: 0,
        eraBurst: null,
        grappleNextShot: false,
      });
      await b.click('#online-view');
      await b.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: 683,
        y: 384,
        button: 'right',
        buttons: 2,
        clickCount: 1,
      });
      await until(() => t.guard);
      await until(() => hunter.npc.castTime > 0, 15000);
      await until(() => hunter.npc.castTime === 0, 15000);
      assert.equal(t.hp, hp, 'native saber guard rejects grapple damage');
      assert.equal(t.z, 12, 'blocked hook cannot pull the defender');
      assert.equal(hunter.npc.grappleTime || 0, 0);
      await b.screenshot('online-grapple-block');
      await b.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: 683,
        y: 384,
        button: 'right',
        buttons: 0,
        clickCount: 1,
      });
      console.log(
        'Grapple subset: two clients render shared cable, real host hook damages/pulls its locked target, native saber guard prevents damage and displacement.'
      );
    } else if (['hazard-duel', 'catalog-duel'].includes(process.env.ONLINE_REVIEW_PART)) {
      const catalog = process.env.ONLINE_REVIEW_PART === 'catalog-duel';
      for (const map of catalog
        ? [
            'arena-hutt-coliseum',
            'arena-bespin-ring',
            'arena-mustafar-crucible',
            'arena-kamino-dome',
            'arena-naboo-court',
          ]
        : ['arena-ilum-caves', 'arena-mustafar-river', 'arena-jabba-flotilla']) {
        room.sim.stage = 'ended';
        room.sim.reason = 'Map review setup';
        await until(() => a.evaluate(`onlineReview.room.match.stage==='ended'`));
        await a.click('#back-lobby');
        await until(() => room.sim === null);
        for (const page of [a, b])
          await until(() =>
            page.evaluate(
              `onlineReview.room.match===null&&!document.getElementById('lobby').hidden`
            )
          );
        await a.set('#online-mode', 'duel');
        await until(() => room.config.mode === 'duel');
        await a.set('#online-map', map);
        await until(
          async () =>
            room.config.map === map &&
            (await a.evaluate(
              `onlineReview.room.config.map==='${map}'&&document.getElementById('online-map').value==='${map}'`
            ))
        );
        await a.set('#online-rounds', '1');
        await until(() => room.config.map === map && room.config.rounds === 1);
        await a.click('#ready');
        await b.click('#ready');
        await until(() => a.evaluate(`!document.getElementById('start-match').disabled`));
        await a.click('#start-match');
        await until(() => room.sim?.stage === 'combat');
        const duel = room.sim;
        for (const page of [a, b])
          await until(() =>
            page.evaluate(
              `onlineReview.room.match.config.map==='${map}'&&!!onlineReview.world.scene.getObjectByName('arena-stadium-${map}')`
            )
          );
        await a.click('#online-view');
        await until(async () => {
          if (await a.evaluate(`!!document.pointerLockElement`)) return true;
          await a.click('#online-view');
          return false;
        });
        const start = { x: duel.players[0].x, z: duel.players[0].z };
        await a.key('keyDown', 'KeyW', 'w', 87);
        await delay(400);
        await a.key('keyUp', 'KeyW', 'w', 87);
        assert(Math.hypot(duel.players[0].x - start.x, duel.players[0].z - start.z) > 1);
        duel.players[1].hp = duel.players[1].maxHp = 10000; // Keep queued native shots from ending this floor-settlement fixture.
        const hp = duel.players[1].hp;
        await a.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: 683,
          y: 384,
          button: 'left',
          clickCount: 1,
        });
        await until(() => duel.players[1].hp < hp, 10000);
        await a.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: 683,
          y: 384,
          button: 'left',
          clickCount: 1,
        });
        await a.screenshot((catalog ? 'online-catalog-' : 'online-hazard-') + map);
        if (catalog) {
          const { arenaContains } = await import('../src/modes/arena/arena-content.js');
          Object.assign(duel.players[0], { x: 0, z: 25, y: 0 });
          await a.key('keyDown', 'KeyD', 'd', 68);
          await delay(800);
          await a.key('keyUp', 'KeyD', 'd', 68);
          assert(arenaContains(map, duel.players[0].x, duel.players[0].z, 0.65));
          // Set up the next lobby; this subset checks map integration, not fall settlement.
          duel.stage = 'ended';
          duel.reason = 'Catalogue review complete';
          console.log(
            'Two-client catalogue map, native travel/fire and correct stadium passed:',
            map
          );
          continue;
        }
        const fall =
          map === 'arena-ilum-caves'
            ? [0, -5]
            : map === 'arena-mustafar-river'
              ? [12, 10]
              : [23.5, 15];
        Object.assign(duel.players[0], { x: fall[0], z: fall[1], y: -14 });
        await until(() => duel.stage === 'ended');
        assert.equal(duel.winner, 'p2');
        console.log('Two-client map, native travel/fire and fall round settlement passed:', map);
      }
    } else if (current) {
      for (const p of sim.players) p.hp = p.maxHp = 10000;
      await until(() => sim.enemies.length > 0);
      const target = sim.enemies[0],
        p = sim.players[0];
      target.x = p.x;
      target.z = p.z - 6;
      target.hp = target.maxHp = 10000;
      target.fireClock = 999;
      await a.click('#online-view');
      await a.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: 683,
        y: 384,
        button: 'left',
        buttons: 1,
        clickCount: 1,
      });
      await until(() => p.channel && target.hp < 10000);
      for (const page of [a, b])
        assert(
          await until(() =>
            page.evaluate(
              `onlineReview.world.scene.getObjectByName('ContinuousForceLightning')?.visible`
            )
          )
        );
      await a.screenshot('online-plagueis-shared-lightning');
      await a.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: 683,
        y: 384,
        button: 'left',
        buttons: 0,
        clickCount: 1,
      });
      await until(() => !p.channel);
      // Advance real wave creation using controlled defeats and ordinary perk settlement.
      for (let guard = 0; sim.wave < 14 && guard < 10000; guard++) {
        if (sim.stage === 'combat') {
          sim.queue = [];
          sim.enemies.forEach((e) => (e.dead = true));
        }
        if (sim.stage === 'upgrade')
          for (const p of sim.players) if (!p.choice) chooseOnlinePerk(sim, p.id, p.offers[0]);
        stepOnlineMatch(sim, 0.05);
      }
      await until(
        () =>
          sim.wave === 14 && sim.stage === 'combat' && sim.enemies.some((e) => e.type === 'kaiju'),
        15000
      ).catch((e) => {
        throw Error(
          e.message +
            JSON.stringify({
              wave: sim.wave,
              stage: sim.stage,
              clock: sim.clock,
              queue: sim.queue,
              arrivals: sim.arrivals,
              players: sim.players.map((p) => ({
                hp: p.hp,
                dead: p.dead,
                down: p.down,
                choice: p.choice,
              })),
              paused: room.seats.map((p) => p.paused),
              enemies: sim.enemies.map((e) => ({ kind: e.kind, dead: e.dead, hp: e.hp })),
            })
        );
      });
      assert.equal(sim.enemies.length, 1);
      assert.equal(sim.enemies[0].type, 'kaiju');
      await until(() =>
        a.evaluate(
          `onlineReview.room.match.wave===14&&onlineReview.room.match.enemies.some(e=>e.type==='kaiju')`
        )
      );
      sim.enemies[0].x = 0;
      sim.enemies[0].z = 0; // Camera presentation only, after the natural arrival.
      await delay(300);
      await a.screenshot('online-' + reviewMap + '-natural-kaiju');
      const metrics = await a.evaluate(
        `(()=>{const w=onlineReview.world,r=w.renderer;let meshes=0;w.scene.traverse(o=>{if(o.isMesh)meshes++});return {meshes,geometries:r.info.memory.geometries,draw:r.info.render,shadows:r.shadowMap.enabled,pixelRatio:r.getPixelRatio()}})()`
      );
      assert.equal(metrics.shadows, false);
      assert.ok(metrics.pixelRatio <= 1);
      console.log('Current co-op native review:', JSON.stringify(metrics));
      console.log(
        'Natural Easy wave fourteen giant arrived on ' +
          reviewMap +
          '; native Plagueis channel and release were visible to both clients. Wave defeats and target placement are controlled fixtures.'
      );
    } else {
      if (process.env.ONLINE_REVIEW_PART !== 'flight') {
        sim.arrivals = [];
        sim.queue = [{ type: 'troop', id: 'droid' }];
        sim.spawnClock = 999;
        sim.enemies = [];
        const p = sim.players[0],
          t = sim.players[1];
        p.x = 0;
        p.z = 12;
        t.x = 6;
        t.z = 12;
        await a.key('keyDown', 'KeyW', 'w', 87);
        await delay(500);
        await a.key('keyUp', 'KeyW', 'w', 87);
        assert(
          p.z < 11,
          JSON.stringify({
            position: p.z,
            time: sim.time,
            input: p.input,
            paused: room.seats.map((p) => p.paused),
            page: await a.evaluate(
              '({panel:document.getElementById("online-panel").hidden,focus:document.activeElement.tagName,connected:onlineReview.client.connected})'
            ),
          })
        );
        await until(() => b.evaluate(`onlineReview.room.match.players[0].z<11`));
        p.x = 0;
        p.z = 12;
        sim.enemies = [
          {
            id: 'fixture-droid',
            kind: 'droid',
            type: 'troop',
            name: 'Training droid',
            x: 0,
            y: 0,
            z: 3,
            yaw: Math.PI,
            pitch: 0,
            hp: 21,
            maxHp: 65,
            dead: false,
            radius: 0.65,
            stun: 999,
            choked: 0,
            attack: 0,
            windup: 0,
            fireClock: 999,
            damage: 0,
          },
        ];
        await a.click('#online-view');
        await until(() =>
          a.evaluate(`document.pointerLockElement===document.getElementById('online-view')`)
        );
        await a.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: 683,
          y: 384,
          button: 'left',
          clickCount: 1,
        });
        await until(() => sim.enemies[0].dead, 10000);
        await a.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: 683,
          y: 384,
          button: 'left',
          clickCount: 1,
        });
        console.log(
          'Native mouse fire produced server-authoritative damage visible to both clients'
        );
        p.x = 5;
        p.z = t.z = 12;
        t.x = 6;
        p.lastHurt = -100;
        hurtOnline(sim, t, 500, p, true);
        await until(() => a.evaluate(`onlineReview.room.match.players[1].down`));
        await a.key('keyDown', 'KeyF', 'f', 70);
        await until(() => t.reviveProgress > 0.12, 10000).catch(async (error) => {
          console.log(
            'Revive diagnostics',
            JSON.stringify({
              time: sim.time,
              stage: sim.stage,
              players: sim.players.map((u) => ({
                id: u.id,
                x: u.x,
                y: u.y,
                z: u.z,
                vy: u.vy,
                jumps: u.jumps,
                down: u.down,
                hp: u.hp,
                revive: u.input.revive,
                inputAge: sim.time - u.lastInput,
                hurtAge: sim.time - u.lastHurt,
                progress: u.reviveProgress,
              })),
              paused: room.seats.map((u) => u.paused),
              client: await a.evaluate(
                `({panel:document.getElementById('online-panel').hidden,focus:document.activeElement.tagName})`
              ),
            })
          );
          throw error;
        });
        const start = { x: p.x, z: p.z };
        await a.key('keyDown', 'KeyW', 'w', 87);
        await a.key('keyDown', 'KeyE', 'e', 69);
        await a.key('keyUp', 'KeyE', 'e', 69);
        await delay(200);
        assert.equal(p.x, start.x);
        assert.equal(p.z, start.z);
        await a.key('keyUp', 'KeyW', 'w', 87);
        await a.screenshot('online-revive');
        await a.key('keyDown', 'Escape', 'Escape', 27);
        await a.key('keyUp', 'Escape', 'Escape', 27);
        await until(() => room.seats[0].paused);
        const frozen = sim.time;
        await delay(300);
        assert.equal(sim.time, frozen);
        await a.key('keyUp', 'KeyF', 'f', 70);
        await a.click('#resume-online');
        await until(() => !room.seats[0].paused).catch(async (e) => {
          console.log(
            'Resume diagnostics',
            JSON.stringify({
              seats: room.seats.map((s) => ({ paused: s.paused, connected: !!s.ws })),
              client: await a.evaluate(
                `({paused:onlineReview.room.paused,hidden:document.getElementById('online-panel').hidden,button:document.getElementById('resume-online').disabled,lock:!!document.pointerLockElement})`
              ),
            })
          );
          throw e;
        });
        await until(() => a.evaluate(`document.getElementById('online-panel').hidden`));
        await a.key('keyDown', 'KeyF', 'f', 70);
        await until(() => !t.down, 10000);
        await a.key('keyUp', 'KeyF', 'f', 70);
        assert(t.hp >= t.maxHp * 0.4);
        console.log('Native F revive, interaction lock, shared pause and resume passed');
        room.seats[1].ws.close(1012, 'Review reconnect');
        await until(() => room.seats[1].ws && room.seats[1].paused, 10000);
        await until(() =>
          b.evaluate(
            `!document.getElementById('resume-online').hidden&&!document.getElementById('resume-online').disabled`
          )
        );
        await b.click('#resume-online');
        await until(() => !room.seats[1].paused);
        assert.equal(room.sim, sim);
        assert.equal(t.hero, 'barriss');
        await until(() => a.evaluate(`document.getElementById('online-panel').hidden`));
        await a.key('keyDown', 'KeyE', 'e', 69);
        await a.key('keyUp', 'KeyE', 'e', 69);
        await until(() => sim.bolts.some((b) => b.kind === 'rocket'));
        const rocket = sim.bolts.find((b) => b.kind === 'rocket');
        rocket.vx = rocket.vy = rocket.vz = 0;
        rocket.life = 15;
        await until(() =>
          a.evaluate(`!!onlineReview.world.scene.getObjectByName('212th-guided-rocket')`)
        );
        p.x = 0;
        p.z = 24;
        t.x = 5;
        t.z = 24;
        p.dodge = t.dodge = 999; // Keep the art-only fixture safe from real shared Kaiju attacks.
        sim.enemies = ['rancor', 'wampa', 'gundark'].map((kind, i) => ({
          id: 'giant-fixture-' + i,
          kind,
          type: 'kaiju',
          name: kind,
          x: (i - 1) * 15,
          y: 0,
          z: -4,
          yaw: 0,
          pitch: 0,
          hp: 400,
          maxHp: 600,
          radius: 3.1,
          dead: false,
          stun: 0,
          choked: 0,
          attack: 0,
          attackAge: 0,
          windup: 1.2,
          target: null,
          phase: 1,
          damage: 0,
          fireClock: 20,
        }));
        await until(() => a.evaluate(`onlineReview.room.match.enemies.length===3`));
        await delay(700);
        await a.screenshot('online-coop-giants');
        assert.deepEqual(
          [...a.errors, ...b.errors],
          [],
          'All three online giant rigs and Cody rocket render'
        );
        // A variant's rendered base kind differs from its catalogue ID. It must retain one rig.
        sim.enemies.push({
          ...sim.enemies[0],
          id: 'variant-fixture',
          type: 'troop',
          kind: 'clone-heavy',
          name: 'Heavy clone',
          hero: null,
          x: 8,
          y: 0,
          z: 3,
          hp: 1000,
          maxHp: 1000,
          radius: 0.65,
          stun: 999,
          kaiju: undefined,
          arenaGiant: undefined,
          npc: undefined,
        });
        await until(() =>
          a.evaluate(`!!onlineReview.world.scene.getObjectByName('online-unit-variant-fixture')`)
        );
        const rigId = await a.evaluate(
          `onlineReview.world.scene.getObjectByName('online-unit-variant-fixture').uuid`
        );
        await delay(700);
        assert.equal(
          await a.evaluate(
            `onlineReview.world.scene.getObjectByName('online-unit-variant-fixture').uuid`
          ),
          rigId,
          'variant rigs persist across frames and network snapshots'
        );
        p.hero = 'echo';
        p.support = 3;
        p.supportClock = 0;
        await until(() =>
          a.evaluate(
            `['hunter','wrecker','tech','crosshair'].every(id=>onlineReview.world.scene.getObjectByName('online-bad-batch-'+id))`
          )
        );
        assert.deepEqual(await a.evaluate('recordWrites'), []);
        await a.screenshot('online-bad-batch');
        p.hero = 'cody';
        p.support = 0;
        sim.bolts = [];
        sim.wave = 3;
        sim.queue = [];
        sim.enemies = [];
        await until(() => a.evaluate(`onlineReview.room.match.stage==='upgrade'`));
        await until(() => b.evaluate(`document.querySelectorAll('[data-perk]').length===3`));
        await a.screenshot('online-upgrades');
        await a.click('[data-perk]');
        await b.click('[data-perk]');
        await until(() => sim.wave === 4);
        assert(sim.players.every((p) => Object.values(p.perks).some((v) => v > 0)));
        await until(() => sim.stage === 'combat');
        p.dodge = t.dodge = 0;
        hurtOnline(sim, p, 1000, t, true);
        hurtOnline(sim, t, 1000, p, true);
        await until(() => a.evaluate(`onlineReview.room.match.stage==='ended'`));
        await a.click('#back-lobby');
        await until(() => room.sim === null);
        await until(() =>
          a.evaluate(`onlineReview.room.match===null&&!document.getElementById('lobby').hidden`)
        );
        await until(() =>
          b.evaluate(`onlineReview.room.match===null&&!document.getElementById('lobby').hidden`)
        );
        await a.set('#online-mode', 'duel');
        await until(() => b.evaluate(`onlineReview.room.config.mode==='duel'`));
        await a.set('#lobby-hero', 'jango');
        await b.set('#lobby-hero', 'sidious');
        await until(() => room.seats[0].hero === 'jango' && room.seats[1].hero === 'sidious');
        await a.click('#ready');
        await b.click('#ready');
        await until(() => a.evaluate(`!document.getElementById('start-match').disabled`));
        await a.click('#start-match');
        await until(() => room.sim?.stage === 'combat').catch(async (e) => {
          throw Error(
            e.message +
              JSON.stringify({
                stage: room.sim?.stage,
                paused: room.seats.map((p) => p?.paused),
                connected: room.seats.map((p) => !!p?.ws),
                errors: [...a.errors, ...b.errors],
                page: await a.evaluate(
                  '({hidden:document.hidden,focused:document.hasFocus(),status:document.getElementById("panel-title").textContent})'
                ),
              })
          );
        });
        const duel = room.sim;
        assert.equal(
          duel.players[0].cooldown,
          0,
          'changing modes must not replay the previous E action'
        );
        await a.click('#online-view');
        await a.key('keyDown', 'Space', ' ', 32);
        await delay(2000);
        await a.key('keyUp', 'Space', ' ', 32);
        assert.ok(duel.players[0].y > 6, 'online native held Space sustains Jango flight');
        await a.screenshot('online-jango-held-flight');
        await until(() => duel.players[0].y < 0.1, 8000);
        duel.players[0].x = 0;
        duel.players[0].z = 5;
        duel.players[0].hp = duel.players[0].maxHp = 10000;
        duel.players[1].x = 0;
        duel.players[1].z = 0;
        await b.click('#online-view');
        await b.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: 683,
          y: 384,
          button: 'left',
          buttons: 1,
          clickCount: 1,
        });
        await until(() => duel.players[1].channel);
        for (const page of [a, b])
          assert(
            await until(() =>
              page.evaluate(
                `onlineReview.world.scene.getObjectByName('ContinuousForceLightning')?.visible`
              )
            )
          );
        await delay(400);
        assert.equal(duel.stage, 'combat');
        assert(duel.players[1].channel);
        await b.screenshot('online-sidious-lightning');
        await b.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: 683,
          y: 384,
          button: 'left',
          buttons: 0,
          clickCount: 1,
        });
        await until(() => !duel.players[1].channel);
        duel.players[0].hp = duel.players[0].maxHp = 200;
        console.log(
          'Two-client hero controls: held Space Jango flight, Sidious continuous stream and release.'
        );
        for (let round = 1; round <= 2; round++) {
          await until(() => duel.stage === 'combat', 15000);
          Object.assign(duel.players[0], { x: -12, y: 0, z: 25, yaw: 0 });
          Object.assign(duel.players[1], { x: -12, y: 0, z: 15, yaw: Math.PI, hp: 20 });
          await until(() => a.evaluate(`document.getElementById('online-panel').hidden`));
          await a.click('#online-view');
          await until(() => a.evaluate(`!!document.pointerLockElement`));
          await a.evaluate(
            `window.dispatchEvent(new MouseEvent('mousemove',{movementX:${duel.players[0].input.yaw / 0.0024},movementY:0}))`
          );
          await a.send('Input.dispatchMouseEvent', {
            type: 'mousePressed',
            x: 683,
            y: 384,
            button: 'left',
            clickCount: 1,
          });
          await until(() => duel.players[0].score === round, 12000);
          await a.send('Input.dispatchMouseEvent', {
            type: 'mouseReleased',
            x: 683,
            y: 384,
            button: 'left',
            clickCount: 1,
          });
        }
        await until(() => b.evaluate(`onlineReview.room.match.stage==='ended'`));
        assert.equal(duel.winner, 'p1');
        await a.screenshot('online-duel-result');
        await a.click('#rematch');
        await delay(200);
        assert.equal(room.sim, duel);
        await b.click('#rematch');
        await until(() => room.sim !== duel);
        assert.equal(room.matchId, 3);
      }
      // Controlled completion returns the actual two-client room to its lobby.
      room.sim.stage = 'ended';
      room.sim.reason = 'Flight review setup';
      await until(() => a.evaluate(`onlineReview.room.match.stage==='ended'`));
      await a.click('#back-lobby');
      await until(() => room.sim === null);
      await a.set('#online-mode', 'starfighter');
      await until(() => b.evaluate(`onlineReview.room.config.mode==='starfighter'`));
      await a.set('#lobby-craft', 'delta7');
      await b.set('#lobby-craft', 'ywing');
      await until(() => room.seats[0].craft === 'delta7' && room.seats[1].craft === 'ywing');
      await a.click('#ready');
      await b.click('#ready');
      await until(() => a.evaluate(`!document.getElementById('start-match').disabled`));
      await a.click('#start-match');
      await until(() => room.sim?.stage === 'combat');
      const flight = room.sim;
      await until(() =>
        a.evaluate(`onlineReview.room.match.config.mode==='starfighter'&&!!onlineReview.world`)
      );
      await a.click('#online-view');
      await a.key('keyDown', 'KeyW', 'w', 87);
      await delay(500);
      await a.key('keyUp', 'KeyW', 'w', 87);
      assert.ok(flight.players[0].z < 255, 'native W advances fighter');
      // Keep the opponent out of the firing lane; native cannons hit the capital.
      flight.players[1].x = 180;
      const capital = flight.capitals[1],
        before = capital.hp + capital.shield;
      await a.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: 683,
        y: 384,
        button: 'left',
        clickCount: 1,
      });
      await until(() => capital.hp + capital.shield < before, 15000);
      await a.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: 683,
        y: 384,
        button: 'left',
        clickCount: 1,
      });
      await a.key('keyDown', 'KeyE', 'e', 69);
      await a.key('keyUp', 'KeyE', 'e', 69);
      await until(() => flight.players[0].abilityCooldown > 0);
      await a.screenshot('online-starfighter');
      assert.equal(
        await b.evaluate(
          `onlineReview.room.match.capitals[1].hp+onlineReview.room.match.capitals[1].shield<3050`
        ),
        true
      );
      capital.shield = 1; // Shorten only shield HP; opening/entry/contacts use the real simulation.
      Object.assign(flight.players[0], { x: 0, y: 0, z: -300, yaw: 0, pitch: 0 });
      await a.key('keyDown', 'KeyS', 's', 83);
      await a.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: 683,
        y: 384,
        button: 'left',
        clickCount: 1,
      });
      await until(() => capital.phase === 'opening');
      await a.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: 683,
        y: 384,
        button: 'left',
        clickCount: 1,
      });
      await until(() => capital.phase === 'exposed');
      await a.key('keyUp', 'KeyS', 's', 83);
      await a.key('keyDown', 'KeyW', 'w', 87);
      await until(() => flight.players[0].interior === capital.id);
      await a.key('keyUp', 'KeyW', 'w', 87);
      await a.key('keyDown', 'KeyS', 's', 83);
      const hull = capital.hp;
      await a.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: 683,
        y: 384,
        button: 'left',
        clickCount: 1,
      });
      await until(() => capital.hp < hull);
      await a.send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: 683,
        y: 384,
        button: 'left',
        clickCount: 1,
      });
      await a.key('keyDown', 'Escape', 'Escape', 27);
      await a.key('keyUp', 'Escape', 'Escape', 27);
      await until(() => room.seats[0].paused);
      await a.evaluate(`document.getElementById('online-panel').style.visibility='hidden'`);
      await a.screenshot('online-capital-reactor');
      await a.evaluate(`document.getElementById('online-panel').style.visibility=''`);
      await a.click('#resume-online');
      await until(() => !room.seats[0].paused);
      await a.click('#online-view');
      // Chrome can reject the first capture immediately after Escape; retry with a real click.
      await until(async () => {
        if (
          await a.evaluate(`document.pointerLockElement===document.getElementById('online-view')`)
        )
          return true;
        await a.click('#online-view');
        return false;
      }, 6000);
      // Turn through native mouse-look and fly back out before the door closes.
      await a.evaluate(
        `window.dispatchEvent(new MouseEvent('mousemove',{movementX:${-Math.PI / 0.0024},movementY:0}))`
      );
      await a.key('keyDown', 'KeyS', 's', 83);
      await until(() => Math.cos(flight.players[0].yaw) < -0.99, 6000);
      await a.key('keyUp', 'KeyS', 's', 83);
      await a.key('keyDown', 'KeyW', 'w', 87);
      await until(() => !flight.players[0].interior, 10000).catch((e) => {
        throw Error(
          e.message +
            JSON.stringify({
              pilot: flight.players[0],
              capital,
              paused: room.seats.map((p) => p.paused),
              time: flight.time,
            })
        );
      });
      await a.key('keyUp', 'KeyW', 'w', 87);
      const savedHull = capital.hp;
      capital.phase = 'evacuate';
      capital.phaseTime = 1;
      await until(() => capital.phase === 'shield');
      assert(!flight.players[0].dead, 'escaped pilot survives sealing');
      assert.equal(capital.hp, savedHull, 'hull progress persists');
      // Native projectiles kill the low-HP fighter; authoritative countdown is not accelerated.
      const victim = flight.players[0];
      victim.invulnerable = 0;
      victim.shield = 0;
      victim.hp = 1;
      flight.bolts.push({
        id: ++flight.entityId,
        owner: flight.players[1].id,
        x: victim.x,
        y: victim.y,
        z: victim.z,
        dx: 0,
        dy: 0,
        dz: 0,
        speed: 0,
        damage: 10,
        life: 2,
        kind: 'laser',
      });
      await until(() => victim.dead);
      const deathTime = flight.time - (10 - victim.respawn);
      await until(() =>
        a.evaluate(`document.getElementById('health-label').textContent.includes('RESPAWNING')`)
      );
      assert.equal(victim.dead, true);
      await a.key('keyDown', 'Escape', 'Escape', 27);
      await a.key('keyUp', 'Escape', 'Escape', 27);
      await until(() => room.seats[0].paused);
      const frozenRespawn = victim.respawn;
      assert.ok(frozenRespawn > 0);
      // Capture while paused: software-rendered screenshots can take several seconds.
      await a.screenshot('online-starfighter-respawn');
      await delay(500);
      assert.equal(victim.respawn, frozenRespawn);
      await a.click('#resume-online');
      await until(() => !room.seats[0].paused);
      await until(() => !victim.dead, 15000);
      assert.ok(flight.time - deathTime >= 9.99);
      assert.equal(victim.hp, victim.maxHp);
      capital.shield = 0;
      capital.phase = 'exposed';
      capital.phaseTime = 28;
      capital.windowDamage = 0;
      capital.hp = 1;
      Object.assign(victim, { x: 0, y: 0, z: capital.z + 30 });
      flight.bolts.push({
        id: ++flight.entityId,
        owner: victim.id,
        x: capital.x,
        y: capital.y,
        z: capital.z - 45,
        interior: capital.id,
        dx: 0,
        dy: 0,
        dz: 0,
        speed: 0,
        damage: 10,
        life: 2,
        kind: 'laser',
      });
      await until(() => flight.stage === 'ended');
      assert.equal(flight.winner, victim.id);
      await until(() =>
        a.evaluate(`document.getElementById('panel-title').textContent==='Capital ship victory'`)
      );
      await a.screenshot('online-starfighter-victory');
      await a.click('#rematch');
      await b.click('#rematch');
      await until(() => room.sim !== flight);
      assert.equal(room.sim.capitals[0].hp, 2400);
      console.log(
        'Starfighter: two real clients select craft, fly/fire, damage shared capital, use craft E, die, pause countdown, respawn after ten seconds, win and rematch. Low-HP/contact setup is controlled.'
      );
    }
    for (const page of [a, b])
      assert.equal(
        await page.evaluate(`localStorage.getItem('online-review-sentinel')`),
        'campaign unchanged'
      );
    for (const page of [a, b])
      assert(
        await page.evaluate(
          `['outer-rim-fleet-v1','outer-rim-campaign-v2','outer-rim-3d-checkpoint-v2','outer-rim-kaiju-clash-v1'].every(k=>JSON.parse(localStorage.getItem(k)).sentinel==='unchanged')`
        )
      );
    await a.evaluate('onlineReview.client.leave();true');
    await b.evaluate('onlineReview.client.leave();true');
  }
  if (
    !['current', 'flight', 'hazard-duel', 'catalog-duel', 'hero-parity', 'grapple'].includes(
      process.env.ONLINE_REVIEW_PART
    )
  )
    for (const side of ['light', 'dark']) {
      await a.send('Page.navigate', { url: base + '/hub.html?player=1&side=' + side });
      await until(() => a.evaluate('!!globalThis.onlineShipReview?.world'), 90000);
      const ids = await a.evaluate('onlineShipReview.world.crew.map(p=>p.id)');
      assert.deepEqual(
        ids,
        side === 'light' ? ['yularen', 'satine', 'mission-lead'] : ['mission-lead']
      );
      assert(
        await a.evaluate(`onlineShipReview.world.stations.filter(s=>s.id==='online').length===1`)
      );
      assert(
        await a.evaluate(
          `onlineShipReview.world.stations.find(s=>s.id==='online').hologram.userData.stationId==='online'`
        )
      );
      if (side === 'light') {
        const firstLead = await a.evaluate(
          `onlineShipReview.world.crew.find(p=>p.id==='mission-lead').kind`
        );
        assert.equal(firstLead, 'yoda');
        await a.evaluate(
          `(async()=>{const f=await import('./src/story/fleet-state.js');const s=f.loadFleet();s.story.step=1;s.story.completedHeroes=['yoda'];f.saveFleet(s);delete globalThis.onlineShipReview;return true})()`
        );
        await a.send('Page.reload');
        await until(() => a.evaluate('!!globalThis.onlineShipReview?.world'), 90000);
        assert.equal(
          await a.evaluate(`onlineShipReview.world.crew.find(p=>p.id==='mission-lead').kind`),
          'anakin'
        );
        assert(
          await a.evaluate(
            `onlineShipReview.world.crew.find(p=>p.id==='mission-lead').unit.root.userData.archiveProjection`
          )
        );
        await a.key('keyDown', 'Escape', 'Escape', 27);
        await a.key('keyUp', 'Escape', 'Escape', 27);
        await until(() => a.evaluate(`document.getElementById('ship-dialog').open`));
        await a.evaluate(
          `Array.from(document.querySelectorAll('#dialog-content button')).find(b=>b.textContent==='Mission advisers').click();Array.from(document.querySelectorAll('#dialog-content button')).find(b=>b.textContent.includes('Satine')).click();true`
        );
        assert(
          await a.evaluate(
            `document.getElementById('dialog-heading').textContent.includes('Satine')`
          )
        );
        const nextTitle = await a.evaluate(
          `(async()=>{const f=await import('./src/story/fleet-state.js');const {getMission}=await import('./src/story/campaign.js');const s=f.loadFleet();return getMission(f.storyFor(s)[s.story.step].chapter).title})()`
        );
        assert(
          await a.evaluate(
            `document.querySelector('.crew-response').textContent.includes(${JSON.stringify(nextTitle)})`
          )
        );
        const adviserSave = await a.evaluate(`localStorage.getItem('outer-rim-fleet-v1')`);
        await a.evaluate(
          `onlineShipReview.world.focus('mission-lead');document.getElementById('ship-dialog').close();document.getElementById('ship-help').click();Array.from(document.querySelectorAll('#dialog-content button')).find(b=>b.textContent==='Mission advisers').click();Array.from(document.querySelectorAll('#dialog-content button')).find(b=>b.textContent.includes('Anakin Skywalker')).click();true`
        );
        assert(
          await a.evaluate(
            `document.querySelector('.crew-response').textContent.includes(${JSON.stringify(nextTitle)})`
          )
        );
        assert.equal(await a.evaluate(`localStorage.getItem('outer-rim-fleet-v1')`), adviserSave);
        await a.evaluate(
          `for(let i=0;i<30;i++)onlineShipReview.world.update(.016,new Set(),true);window.shipReviewRender=true;onlineShipReview.world.update(.016,new Set(),true);window.shipReviewRender=false;true`
        );
        const adviserShot = await a.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(
          'browser-review/mission-adviser-anakin.png',
          Buffer.from(adviserShot.data, 'base64')
        );
        await a.key('keyDown', 'Escape', 'Escape', 27);
        await a.key('keyUp', 'Escape', 'Escape', 27);
        await a.evaluate(
          `window.shipReviewRender=true;onlineShipReview.world.update(.016,new Set(),false);window.shipReviewRender=false;true`
        );
        const leadShot = await a.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(
          'browser-review/mission-lead-hologram.png',
          Buffer.from(leadShot.data, 'base64')
        );
      }
      await a.evaluate(
        `onlineShipReview.world.focus('online');onlineShipReview.world.update(.05,new Set(['KeyW']),false);true`
      );
      await until(() => a.evaluate(`onlineShipReview.world.near?.id==='online'`));
      await a.evaluate(
        `for(let i=0;i<30;i++)onlineShipReview.world.update(.016,new Set(),false);window.shipReviewRender=true;onlineShipReview.world.update(.016,new Set(),false);window.shipReviewRender=false;true`
      );
      const shipShot = await a.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(
        'browser-review/online-ship-' + side + '.png',
        Buffer.from(shipShot.data, 'base64')
      );
      await a.key('keyDown', 'KeyF', 'f', 70);
      await a.key('keyUp', 'KeyF', 'f', 70);
      await until(
        () => a.evaluate(`location.pathname.endsWith('/online.html')&&!!globalThis.onlineReview`),
        90000
      );
    }
  assert.deepEqual([...a.errors, ...b.errors], []);
  assert.deepEqual([...a.missing, ...b.missing], []);
  console.log(
    process.env.ONLINE_REVIEW_PART === 'grapple'
      ? 'Grapple hunter native two-client subset passed; positions, enemy setup and health are controlled.'
      : process.env.ONLINE_REVIEW_PART === 'hero-parity'
        ? 'Hero parity 1v1 subset passed: native held lightning/release, backwards double jump, both-client presentation and save isolation.'
        : process.env.ONLINE_REVIEW_PART === 'catalog-duel'
          ? 'Five previously Arena-only stadiums passed in two native duel clients: selection, shared geometry, travel/fire and save isolation. Match setup and target HP are controlled.'
          : process.env.ONLINE_REVIEW_PART === 'current'
            ? 'Current co-op subset passed: selected map safe spawn, natural Easy giant milestone, two-client shared lightning, balanced render settings and save isolation.'
            : process.env.ONLINE_REVIEW_PART === 'hazard-duel'
              ? 'Three hazard 1v1 maps passed in two native clients; defeat placement is controlled.'
              : process.env.ONLINE_REVIEW_PART === 'flight'
                ? 'Capital assault subset passed: native shields, entry, reactor, evacuation, respawn, victory and rematch.'
                : process.env.ONLINE_REVIEW_PART === 'ship'
                  ? 'Ship-only review passed: both stations, changing mission-lead hologram after saved progression, contextual Satine/lead briefings, save isolation and removed generic NPCs.'
                  : 'Online native review passed: two browser clients, shared movement and real shots, F revive/pause, reconnect, individual wave perks, giants/rocket/Bad Batch presentation, two duel wins, mutual rematch, save isolation and both ship stations. Damage setup, enemy placement and low target HP are controlled fixtures; this is not a cross-country latency/balance playthrough.'
  );
} catch (error) {
  console.error(
    'Browser diagnostics',
    JSON.stringify({ a: a?.errors, b: b?.errors, missingA: a?.missing, missingB: b?.missing })
  );
  throw error;
} finally {
  a?.close();
  b?.close();
  server.online.close();
  await new Promise((r) => server.close(r));
}
