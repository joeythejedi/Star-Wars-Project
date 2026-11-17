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
      if (name === 'hub.js')
        source +=
          '\nglobalThis.qolReview={get world(){return world},get state(){return state},get dragging(){return drag},tick(n=1){for(let i=0;i<n;i++)world.update(.04,keys,document.querySelector("dialog").open,voices.speech)}};';
      if (name === 'hub-world.js')
        source = source
          .replace(
            '  return {\n    update,',
            '  globalThis.qolScene={renderer,scene,camera};\n  return {\n    update,'
          )
          .replaceAll(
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
    source:
      "if(!location.pathname.endsWith('/field-reference.html'))window.requestAnimationFrame=()=>1;",
  });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Fetch.enable', {
    patterns: ['geonosis.js', 'kaiju.js', 'space.js', 'hub-world.js', 'hub.js'].map((name) => ({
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
        'if(window.qolReview&&window.qolScene){qolReview.tick();qolScene.renderer.render(qolScene.scene,qolScene.camera);}true'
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
  async function hub(panel = '', side = 'light') {
    await page.load(base + '/hub.html?side=' + side + (panel ? '&panel=' + panel : ''));
    await until(() => page.evaluate('!!globalThis.qolReview?.world'), 90000);
    await page.evaluate('qolReview.tick(60);true');
    if (!panel && (await page.evaluate('document.querySelector("#ship-dialog").open')))
      await page.click('#close-dialog');
    if (panel)
      await until(
        () => page.evaluate('!!document.querySelector("#ship-dialog[open] form")'),
        90000
      );
  }
  async function clickText(text) {
    await page.evaluate(
      `(()=>{const b=[...document.querySelectorAll('#ship-dialog button')].find(b=>b.textContent===${JSON.stringify(text)});if(!b)throw Error('Missing button');b.id='review-action';return true})()`
    );
    await page.click('#review-action');
  }
  if (!['guide', 'journal', 'reference', 'title'].includes(process.env.QOL_REVIEW_PART)) {
    await hub('bossBattle');
    const fleet = await page.evaluate('localStorage.getItem("outer-rim-fleet-v1")');
    assert(await page.evaluate('!!document.querySelector(".qol-summary")'));
    await page.evaluate(
      'document.querySelector("#boss-hero").closest("label").nextElementSibling.id="review-hero";true'
    );
    await page.click('#review-hero summary');
    await page.click('#review-hero input');
    await page.send('Input.insertText', { text: 'Sidious' });
    assert(
      await page.evaluate(
        'document.querySelector("#review-hero small").textContent.startsWith("1 matching")'
      )
    );
    await page.key('keyDown', 'Enter', 'Enter', 13);
    await page.key('keyUp', 'Enter', 'Enter', 13);
    assert.equal(await page.evaluate('document.querySelector("#boss-hero").value'), 'sidious');
    await page.click('#review-hero button[aria-pressed]');
    assert.equal(
      await page.evaluate(
        'document.querySelector("#review-hero button[aria-pressed]").getAttribute("aria-pressed")'
      ),
      'true'
    );
    await page.set('#review-hero select', 'saber');
    await page.click('#review-hero input');
    await page.send('Input.insertText', { text: 'zzzz' });
    assert(
      await page.evaluate(
        'document.querySelector("#review-hero small").textContent.startsWith("No matches")'
      )
    );
    assert.equal(await page.evaluate('document.querySelector("#boss-hero").value'), 'sidious');
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    assert(await page.evaluate('document.querySelector("#ship-dialog").open'));
    assert.equal(await page.evaluate('document.querySelector("#review-hero input").value'), '');
    await page.set('#boss-hero', 'anakin');
    await page.set('#boss-enemy', 'maul');
    assert.equal(
      await page.evaluate(
        '[...document.querySelectorAll("#ship-dialog button")].filter(b=>b.textContent==="Swap fighters").length'
      ),
      1
    );
    await clickText('Swap fighters');
    assert.equal(await page.evaluate('document.querySelector("#boss-hero").value'), 'maul');
    assert(
      await page.evaluate(
        'JSON.parse(localStorage.getItem("outer-rim-qol-v1")).setups["boss:light"].hero==="maul"'
      )
    );
    await clickText('Reset setup');
    assert.equal(await page.evaluate('document.querySelector("#boss-hero").value'), 'anakin');
    await page.set('#boss-hero', 'dooku');
    await page.set('#boss-enemy', 'obiwan');
    await page.set('#boss-planet', 'arena-ilum-caves');
    await page.set('#boss-difficulty', 'hard');
    assert(
      await page.evaluate(
        'document.querySelector(".qol-warning").textContent.includes("Lethal ice shaft")'
      )
    );
    assert(
      await page.evaluate('document.querySelector(".qol-summary").textContent.includes("Dooku")')
    );
    await page.evaluate(
      'document.querySelector("#boss-planet").closest("label").nextElementSibling.id="review-map";true'
    );
    await page.click('#review-map summary');
    await page.click('#review-map button[aria-pressed]');
    assert(
      await page.evaluate(
        'JSON.parse(localStorage.getItem("outer-rim-qol-v1")).mapFavourites.includes("arena-ilum-caves")'
      )
    );
    assert(
      await page.evaluate(
        'JSON.parse(localStorage.getItem("outer-rim-qol-v1")).heroRecent.includes("dooku")'
      )
    );
    await page.evaluate('document.querySelector("#dialog-content").scrollTop=0;true');
    await page.screenshot('qol-boss-setup');
    await page.click('#close-dialog');
    await page.evaluate('qolReview.world.focus("bossBattle");qolReview.tick(3);true');
    await page.key('keyDown', 'KeyF', 'f', 70);
    await page.key('keyUp', 'KeyF', 'f', 70);
    assert.equal(await page.evaluate('document.querySelector("#boss-hero").value'), 'dooku');
    assert.equal(
      await page.evaluate('document.querySelector("#boss-planet").value'),
      'arena-ilum-caves'
    );
    assert.equal(await page.evaluate('localStorage.getItem("outer-rim-fleet-v1")'), fleet);
    // Deliberately retain this document: test duplicate submission and recovery without creating a mission.
    await page.evaluate(
      'window.launches=0;document.querySelector("#ship-dialog form").onsubmit=e=>{e.preventDefault();launches++};document.querySelector("#ship-dialog form").requestSubmit();document.querySelector("#ship-dialog form").requestSubmit();true'
    );
    assert.equal(await page.evaluate('launches'), 1);
    assert(await page.evaluate('document.querySelector("#station-launch").disabled'));
    await until(() => page.evaluate('!document.querySelector("#station-launch").disabled'), 7000);
    await page.evaluate(
      'document.querySelector("#boss-hero").selectedIndex=-1;document.querySelector("#ship-dialog form").requestSubmit();true'
    );
    assert(
      await page.evaluate('document.querySelector(".qol-status").textContent.includes("Check")')
    );
    assert.equal(await page.evaluate('launches'), 1);
    assert(
      await page.evaluate(
        '!!document.querySelector(".qol-status").closest(".station-action-dock")'
      ),
      'Errors stay beside deployment actions'
    );
    await page.set('#boss-hero', 'dooku');
    assert.equal(await page.evaluate('document.querySelector(".qol-error")?.textContent||""'), '');
    await page.evaluate(
      'window.restoreStorage=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="outer-rim-qol-v1")throw Error("quota");return restoreStorage.call(this,k,v)};true'
    );
    await page.set('#boss-hero', 'maul');
    assert(
      await page.evaluate(
        'document.querySelector(".qol-status").textContent.includes("could not save")'
      )
    );
    await page.evaluate('Storage.prototype.setItem=restoreStorage;true');
    await page.set('#boss-hero', 'dooku');
    assert(
      await page.evaluate('document.querySelector(".qol-status").textContent.includes("saved")')
    );
    await page.evaluate('document.querySelector("#ship-dialog form").requestSubmit();true');
    assert(await page.evaluate('document.querySelector("#station-launch").disabled'));
    const history = await page.send('Page.getNavigationHistory');
    const entry = history.entries[history.currentIndex].id;
    await page.send('Page.navigate', { url: base + '/arena.html?backReview=1' });
    await until(
      () =>
        page.evaluate(
          'location.pathname==="/arena.html"&&!!document.querySelector("#arena-config")'
        ),
      90000
    );
    await page.send('Page.navigateToHistoryEntry', { entryId: entry });
    await until(() => page.evaluate('!!document.querySelector("#station-launch")'), 90000);
    assert(await page.evaluate('!document.querySelector("#station-launch").disabled'));
    console.log(
      'Boss setup: native search/Enter/Escape, role filter, favourites, no-match safety, swaps, reset, persistence, hazard copy, duplicate/invalid submission and recovery passed'
    );
    for (const panel of ['arena', 'kaijuClash', 'frontline', 'space']) {
      await hub(panel);
      assert(await page.evaluate('!!document.querySelector(".qol-summary")'));
      assert(
        await page.evaluate(
          '[...document.querySelectorAll("#ship-dialog button")].some(b=>b.textContent==="Reset setup")'
        )
      );
      const selection = await page.evaluate(
        '(()=>{const s=document.querySelector("#ship-dialog form select");const options=[...s.options].filter(o=>!o.disabled);s.value=options[Math.min(2,options.length-1)].value;s.dispatchEvent(new Event("change",{bubbles:true}));return {id:s.id,value:s.value}})()'
      );
      await page.click('#close-dialog');
      await page.evaluate(`qolReview.world.focus('${panel}');qolReview.tick(4);true`);
      await page.key('keyDown', 'KeyF', 'f', 70);
      await page.key('keyUp', 'KeyF', 'f', 70);
      assert.equal(
        await page.evaluate(`document.getElementById(${JSON.stringify(selection.id)}).value`),
        selection.value
      );
      const difficulty = await page.evaluate(
        'document.querySelector("#ship-dialog select[id*=difficulty]").value'
      );
      await clickText('Shuffle hero / location');
      assert.equal(
        await page.evaluate('document.querySelector("#ship-dialog select[id*=difficulty]").value'),
        difficulty,
        'Shuffle preserves the chosen difficulty'
      );
      await clickText('Reset setup');
      if (panel === 'space')
        assert.equal(
          await page.evaluate('document.querySelector("#space-craft").value'),
          'interceptor'
        );
      if (panel === 'kaijuClash')
        assert.equal(
          await page.evaluate('document.querySelector("#kaiju-difficulty").value'),
          'standard'
        );
      await page.screenshot('qol-' + panel + '-setup');
    }
    await page.load(base + '/hub.html?panel=freeplay');
    await until(() => page.evaluate('!!document.querySelector(".mission-controls input")'), 90000);
    await page.set('select[aria-label="Freeplay character"]', 'crosshair');
    await page.set('select[aria-label="Mission type"]', 'field');
    await page.set('select[aria-label="Mission difficulty"]', 'master');
    await page.click('.mission-controls input');
    await page.send('Input.insertText', { text: 'Ilum' });
    await page.click('#close-dialog');
    await page.evaluate('qolReview.world.focus("freeplay");qolReview.tick(5);true');
    await page.key('keyDown', 'KeyF', 'f', 70);
    await page.key('keyUp', 'KeyF', 'f', 70);
    assert.equal(
      await page.evaluate('document.querySelector(".mission-controls input").value'),
      'Ilum'
    );
    assert.equal(
      await page.evaluate(
        `document.querySelector('select[aria-label="Freeplay character"]').value`
      ),
      'crosshair'
    );
    await page.click('#close-dialog');
    assert(
      await page.evaluate(
        `(async()=>{const {createBladeDuelUI}=await import('/src/ui/blade-duel-ui.js');const {createBladeDuel}=await import('/src/combat/blade-duel-rules.js');const ui=createBladeDuelUI({action:()=>{}});const d=createBladeDuel({kind:'clash',fighters:[{id:'a',hero:'anakin'},{id:'b',hero:'obiwan'}]});ui.update(d,'a');const result=document.createElement('div');result.id='result';result.style.cssText='position:fixed;top:0;left:0';result.innerHTML='<button hidden>Hidden resume</button><button id="retry">Retry</button>';document.body.append(result);ui.update(null,'a');const okay=document.activeElement.id==='retry';result.remove();ui.dispose();return okay})()`
      ),
      'Duel results focus a visible action rather than a hidden control'
    );
    console.log('Freeplay filter persistence and visible post-duel result focus passed');
    await hub('', 'dark');
    assert(
      await page.evaluate(
        '(()=>{const a=qolReview.world.stations.find(s=>s.id==="freeplay"),b=qolReview.world.stations.find(s=>s.id==="online");return Math.hypot(a.x-b.x,a.z-b.z)>8})()'
      )
    );
    await page.evaluate('qolReview.world.focus("freeplay");qolReview.tick(4);true');
    assert.equal(await page.evaluate('qolReview.world.near.id'), 'freeplay');
    await page.click('#ship-help');
    await clickText('Find a station');
    assert(
      await page.evaluate(
        '(()=>{const ds=[...document.querySelectorAll(".qol-directory article small")].map(s=>parseInt(s.textContent));return ds.every((n,i)=>!i||n>=ds[i-1])})()'
      )
    );
    await page.click('.qol-directory input');
    await page.send('Input.insertText', { text: 'Kaiju' });
    assert.equal(
      await page.evaluate('document.querySelectorAll(".qol-directory article").length'),
      1
    );
    await clickText('Guide me');
    assert.equal(await page.evaluate('qolReview.world.trackedStation'), 'kaijuClash');
    await page.evaluate('qolReview.tick();true');
    await page.evaluate('qolReview.world.focus("kaijuClash");qolReview.tick(5);true');
    assert(
      await page.evaluate('document.querySelector(".ship-route").textContent.includes("Arrived")')
    );
    await page.click('#ship-help');
    await clickText('Find a station');
    assert(
      await page.evaluate(
        'document.querySelector(".qol-directory .tracked").textContent.includes("Currently guided")'
      )
    );
    await clickText('Continue guide');
    await page.evaluate('qolReview.tick();true');
    await page.click('.qol-route-cancel');
    assert.equal(await page.evaluate('qolReview.world.trackedStation'), null);
    await page.click('#ship-help');
    await page.click('.qol-display summary');
    await page.set('select[aria-label="Interface text"]', '1.3');
    await page.set('select[aria-label="Subtitle size"]', '1.6');
    await page.set('select[aria-label="Interface contrast"]', 'true');
    await page.set('select[aria-label="Menu and ship motion"]', 'true');
    assert(
      await page.evaluate(
        'parseFloat(getComputedStyle(document.querySelector(".voice-subtitle")).fontSize)>=25'
      ),
      'Subtitle size actually updates the caption'
    );
    assert(await page.evaluate('document.documentElement.classList.contains("qol-high-contrast")'));
    await page.click('#close-dialog');
    await page.evaluate('qolReview.tick(10);true');
    assert(
      await page.evaluate(
        'qolReview.world.stations.filter(s=>s.ring).every(s=>s.ring.rotation.z===0)'
      )
    );
    await page.click('#ship-help');
    await clickText('Find a station');
    await page.screenshot('qol-directory-dark');
    await page.click('#close-dialog');
    await page.evaluate('qolReview.world.focus("kaijuClash");qolReview.tick(5);true');
    await page.key('keyDown', 'KeyF', 'f', 70);
    await page.key('keyUp', 'KeyF', 'f', 70);
    await page.load(base + '/hub.html?side=dark&return=1&shipHero=maul');
    await until(() => page.evaluate('!!globalThis.qolReview?.world'), 90000);
    await page.evaluate('qolReview.tick(60);true');
    assert.equal(await page.evaluate('qolReview.world.trackedStation'), 'kaijuClash');
    if (await page.evaluate('document.querySelector("#ship-dialog").open'))
      await page.click('#close-dialog');
    await page.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: 680,
      y: 380,
      button: 'left',
      clickCount: 1,
    });
    assert(await page.evaluate('qolReview.dragging'));
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    assert.equal(await page.evaluate('qolReview.dragging'), false);
    await page.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: 680,
      y: 380,
      button: 'left',
      clickCount: 1,
    });
    for (const [width, height] of [
      [1440, 900],
      [1024, 600],
    ]) {
      await hub('bossBattle');
      await page.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      assert(
        await page.evaluate(
          '(()=>{const d=document.querySelector("#ship-dialog").getBoundingClientRect(),b=document.querySelector(".station-action-dock").getBoundingClientRect();return d.top>=0&&d.bottom<=innerHeight+1&&b.bottom<=innerHeight})()'
        )
      );
      await page.screenshot('qol-laptop-' + width);
    }
    assert.deepEqual(page.errors, []);
    console.log(
      'Ship directory, station placement, guide cancellation, saved readability/reduced motion, five setup menus and laptop layouts passed'
    );
  }
  if (!process.env.QOL_REVIEW_PART || process.env.QOL_REVIEW_PART === 'guide') {
    await page.load(base + '/hero-guide.html?q=vizsla&style=ranged&faction=dark#hero-vizsla');
    await until(() => page.evaluate("document.querySelectorAll('.hero-reference').length===1"));
    assert(await page.evaluate("!!document.querySelector('#hero-vizsla')"));
    const records = await page.evaluate(
      "JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='outer-rim-qol-v1').sort().map(k=>[k,localStorage.getItem(k)])))"
    );
    await page.evaluate(
      "(()=>{const k='outer-rim-qol-v1',s=JSON.parse(localStorage.getItem(k)||'{}');s.heroFavourites=[];localStorage.setItem(k,JSON.stringify(s));return true})()"
    );
    await page.click('#search');
    await page.key('keyDown', 'Enter', 'Enter', 13);
    await page.key('keyUp', 'Enter', 'Enter', 13);
    assert(await page.evaluate("document.activeElement.classList.contains('guide-practice')"));
    await page.key('keyDown', 'Slash', '/', 191);
    await page.key('keyUp', 'Slash', '/', 191);
    assert(await page.evaluate("document.activeElement.id==='search'"));
    await page.send('Input.insertText', { text: 'vader' });
    assert(
      await page.evaluate("!document.getElementById('empty').hidden"),
      'combined ranged/faction search genuinely filters'
    );
    await page.set('#style', 'all');
    assert(
      await page.evaluate(
        "!!document.querySelector('#hero-vader')&&location.search.includes('q=vader')"
      )
    );
    await page.click('#search');
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    assert(
      await page.evaluate(
        "!document.getElementById('search').value&&document.getElementById('faction').value==='dark'"
      )
    );
    await page.click('[data-favourite=vader]');
    assert(
      await page.evaluate(
        "JSON.parse(localStorage.getItem('outer-rim-qol-v1')).heroFavourites.includes('vader')"
      )
    );
    await page.load(await page.evaluate('location.href'));
    await until(() =>
      page.evaluate(
        "document.querySelector('[data-favourite=vader]')?.getAttribute('aria-pressed')==='true'"
      )
    );
    await page.click('#favourites-only');
    assert.equal(await page.evaluate("document.querySelectorAll('.hero-reference').length"), 1);
    assert(await page.evaluate("location.search.includes('favourites=1')"));
    await page.click('#hero-vader h2 a');
    await until(() =>
      page.evaluate(
        "location.hash==='#hero-vader'&&!location.search.includes('favourites')&&document.querySelectorAll('.hero-reference').length===65"
      )
    );
    await page.load(await page.evaluate('location.href'));
    await until(() =>
      page.evaluate(
        "document.querySelectorAll('.hero-reference').length===65&&!!document.querySelector('#hero-vader')"
      )
    );
    for (const [width, height] of [
      [1366, 768],
      [1440, 900],
      [760, 900],
    ]) {
      await page.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await page.evaluate('scrollTo(0,0);true');
      assert(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
      await page.screenshot('qol-hero-guide-' + width);
    }
    await page.click('#clear-guide');
    assert.equal(await page.evaluate("document.querySelectorAll('.hero-reference').length"), 65);
    assert(
      await page.evaluate(
        "JSON.parse(localStorage.getItem('outer-rim-qol-v1')).heroFavourites.includes('vader')"
      )
    );
    await page.set('#faction', 'light');
    assert(!(await page.evaluate("!!document.querySelector('#hero-vader')")));
    await page.set('#style', 'support');
    assert.equal(await page.evaluate("document.querySelectorAll('.hero-reference').length"), 2);
    await page.click('#clear-guide');
    await page.evaluate(
      "Storage.prototype.setItem=function(){throw Error('review storage unavailable')};true"
    );
    await page.click('[data-favourite=rex]');
    assert(
      await page.evaluate(
        "document.getElementById('guide-notice').textContent.includes('visit only')"
      )
    );
    await page.click('#favourites-only');
    assert.equal(await page.evaluate("document.querySelectorAll('.hero-reference').length"), 2);
    assert.equal(
      await page.evaluate(
        "JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='outer-rim-qol-v1').sort().map(k=>[k,localStorage.getItem(k)])))"
      ),
      records
    );
    console.log(
      'Hero guide native filters, hybrid roles, bookmarks/reload, factions, shared favourites/storage failure, keyboard navigation, card anchors and three viewport layouts passed; gameplay records unchanged.'
    );
  }
  if (!process.env.QOL_REVIEW_PART || process.env.QOL_REVIEW_PART === 'journal') {
    await page.load(base + '/hero-guide.html');
    const journalTotal = await page.evaluate(
      "import('./src/story/discovery-content.js').then(m=>{localStorage.setItem(m.discoveryKey,JSON.stringify(m.discoveries.map(d=>d.id)));return m.discoveries.length})"
    );
    const before = await page.evaluate(
      "JSON.stringify(['outer-rim-fleet-v1','outer-rim-campaign-v2'].map(k=>localStorage.getItem(k)))"
    );
    await page.load(base + '/geonosis.html?tutorial=0&hero=rex&planet=kamino');
    await until(() => page.evaluate('!!window.terminalReview'), 90000);
    await page.click('#deploy');
    await until(() => page.evaluate("window.terminalReview?.state==='playing'"), 90000);
    await page.evaluate('terminalReview.prepare();terminalReview.tick();true');
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    assert.equal(await page.evaluate('terminalReview.state'), 'paused');
    await page.click('.field-journal>summary');
    assert(
      await page.evaluate(
        `document.querySelector('.journal-count').textContent.includes('${journalTotal} / ${journalTotal}')`
      )
    );
    await page.click('.field-journal input');
    await page.send('Input.insertText', { text: 'The night shift' });
    assert.equal(await page.evaluate("document.querySelectorAll('.discovery-record').length"), 1);
    await page.key('keyDown', 'Enter', 'Enter', 13);
    await page.key('keyUp', 'Enter', 'Enter', 13);
    assert(
      await page.evaluate(
        "document.activeElement.parentElement.classList.contains('discovery-record')"
      )
    );
    await page.click('.field-journal input');
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    assert.equal(
      await page.evaluate('terminalReview.state'),
      'paused',
      'clearing journal search cannot resume combat'
    );
    assert.equal(
      await page.evaluate("document.querySelectorAll('.discovery-record').length"),
      journalTotal
    );
    await page.set('.field-journal select', 'location');
    assert((await page.evaluate("document.querySelectorAll('.discovery-list h4').length")) > 20);
    assert(
      await page.evaluate(
        "document.querySelector('.discovery-list').textContent.includes('Current location')"
      )
    );
    await page.click('.journal-actions button');
    assert.equal(
      await page.evaluate("document.querySelectorAll('.discovery-record[open]').length"),
      journalTotal
    );
    await page.click('.journal-actions button:last-child');
    assert.equal(
      await page.evaluate("document.querySelectorAll('.discovery-record[open]').length"),
      0
    );
    for (const [width, height] of [
      [1366, 768],
      [1440, 900],
      [760, 900],
    ]) {
      await page.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await page.click('.field-journal input');
      assert(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
      const shot = await page.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(
        'browser-review/qol-journal-' + width + '.png',
        Buffer.from(shot.data, 'base64')
      );
    }
    assert.equal(
      await page.evaluate(
        "JSON.stringify(['outer-rim-fleet-v1','outer-rim-campaign-v2'].map(k=>localStorage.getItem(k)))"
      ),
      before
    );
    console.log(
      'Journal native search/group/count/sort/folding/keyboard/current-location/layout and paused Story isolation passed. Collection is a controlled fixture.'
    );
  }
  if (!process.env.QOL_REVIEW_PART || process.env.QOL_REVIEW_PART === 'reference') {
    await page.load(base + '/field-reference.html');
    await page.screenshot('reference-header');
    const entries = await page.evaluate(
      "import('/src/ui/field-reference-content.js').then(m=>m.referenceEntries)"
    );
    const batch = Number(
      process.env.REFERENCE_REVIEW_BATCH || Math.max(...entries.map((e) => e.batch))
    );
    const additions = entries.filter((e) => e.batch === batch);
    assert.equal(additions.length, 10);
    const storage = await page.evaluate('JSON.stringify(localStorage)');
    for (const e of additions) {
      assert.equal(
        await page.evaluate(`document.querySelectorAll('[data-reference="${e.id}"]').length`),
        1
      );
      const details = await page.evaluate(
        `import('/src/ui/field-reference-rules.js').then(m=>m.referenceDetails(${JSON.stringify(e)}))`
      );
      await page.set('#reference-category', e.category);
      await page.click('#reference-search');
      await page.evaluate(
        `document.getElementById('reference-search').value=${JSON.stringify(details.name)};document.getElementById('reference-search').dispatchEvent(new Event('input',{bubbles:true}));true`
      );
      assert(
        await page.evaluate(
          `document.querySelector('[data-reference="${e.id}"]').textContent.includes(${JSON.stringify(details.name)})`
        )
      );
      if (e.category === 'maps')
        assert(
          await page.evaluate(
            `document.querySelector('[data-reference="${e.id}"] svg path').getAttribute('d').length>100`
          )
        );
      if (e.category === 'kaiju')
        assert(
          await page.evaluate(
            `document.querySelector('[data-reference="${e.id}"]').textContent.includes('Stage 3')`
          )
        );
      await page.click('#reference-reset');
    }
    await page.click('#reference-search');
    await page.send('Input.insertText', { text: 'Mace Shatterpoint' });
    assert.equal(await page.evaluate("document.querySelectorAll('.reference-card').length"), 1);
    await page.key('keyDown', 'Enter', 'Enter', 13);
    await page.key('keyUp', 'Enter', 'Enter', 13);
    assert(await page.evaluate("document.activeElement.tagName==='H2'"));
    await page.click('#reference-search');
    await page.key('keyDown', 'Escape', 'Escape', 27);
    await page.key('keyUp', 'Escape', 'Escape', 27);
    assert.equal(
      await page.evaluate("document.querySelectorAll('.reference-card').length"),
      entries.length
    );
    await page.evaluate(
      "document.getElementById('reference-search').value='no such reference qqq';document.getElementById('reference-search').dispatchEvent(new Event('input'));true"
    );
    assert(await page.evaluate("!document.getElementById('reference-empty').hidden"));
    await page.click('#reference-reset');
    const first = additions[0];
    await page.load(base + '/field-reference.html?category=' + first.category + '#ref-' + first.id);
    assert.equal(
      await page.evaluate("document.getElementById('reference-category').value"),
      first.category
    );
    for (const width of [1366, 1440, 760]) {
      await page.send('Emulation.setDeviceMetricsOverride', {
        width,
        height: width === 1440 ? 900 : 768,
        deviceScaleFactor: 1,
        mobile: false,
      });
      assert(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
      await page.evaluate(
        `document.getElementById('ref-${first.id}').scrollIntoView({block:'start'});true`
      );
      await page.screenshot('reference-batch-' + batch + '-' + width);
    }
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: 2100,
      height: 1750,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await page.load(base + '/field-reference.html');
    await page.evaluate(
      `(()=>{for(const card of document.querySelectorAll('.reference-card'))if(Number(card.dataset.batch)!==${batch})card.hidden=true;const s=document.createElement('style');s.textContent='main{max-width:none;padding:16px}main>h1,main>p,main>form,main>a{display:none}#reference-cards{grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}.reference-card{padding:16px;font-size:14px}.reference-card h2{font-size:19px}.reference-card[hidden]{display:none}.reference-card svg{max-height:280px}';document.head.append(s);return true})()`
    );
    await page.evaluate(
      'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))'
    );
    await page.screenshot('reference-batch-' + batch + '-atlas');
    assert.equal(await page.evaluate('JSON.stringify(localStorage)'), storage);
    console.log(
      'Reference batch ' +
        batch +
        ': all ten additions, search/category/reset, keyboard, bookmark reload, empty state, native DOM/SVG and three widths passed. Gameplay records unchanged.'
    );
  }
  if (!process.env.QOL_REVIEW_PART || process.env.QOL_REVIEW_PART === 'title') {
    await page.load(base + '/');
    assert(await page.evaluate("document.querySelector('h1').textContent.includes('BATTLEFRONT')"));
    assert(
      await page.evaluate("!document.querySelector('canvas')&&!document.querySelector('audio')")
    );
    const before = await page.evaluate('JSON.stringify(localStorage)');
    for (const width of [1366, 1440, 760, 390]) {
      await page.send('Emulation.setDeviceMetricsOverride', {
        width,
        height: width === 1440 ? 900 : 768,
        deviceScaleFactor: 1,
        mobile: false,
      });
      assert(await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
      await page.evaluate('scrollTo(0,0);true');
      await page.screenshot('title-' + width);
    }
    await page.click('summary');
    assert(await page.evaluate("document.querySelector('details').open"));
    await page.key('keyDown', 'Tab', 'Tab', 9);
    await page.key('keyUp', 'Tab', 'Tab', 9);
    assert(await page.evaluate("document.activeElement.getAttribute('href')==='hero-guide.html'"));
    assert.equal(await page.evaluate('JSON.stringify(localStorage)'), before);
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: 1366,
      height: 768,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await page.click('#enter-ship');
    await until(() => page.evaluate('!!window.qolReview?.world'));
    assert(
      await page.evaluate("location.pathname==='/hub.html'&&!!document.querySelector('#ship-view')")
    );
    await page.click('#close-dialog');
    assert(await page.evaluate("!document.getElementById('ship-dialog').open"));
    await page.screenshot('title-ship');
    await page.load(base + '/index.html?panel=briefing&side=light#legacy');
    await until(() => page.evaluate("location.pathname==='/hub.html'&&!!window.qolReview?.world"));
    assert(
      await page.evaluate(
        "location.search==='?panel=briefing&side=light'&&location.hash==='#legacy'"
      )
    );
    await page.load(base + '/?utm_source=test');
    assert(await page.evaluate("!!document.getElementById('enter-ship')"));
    assert.deepEqual(page.errors, []);
    assert.deepEqual(page.missing, []);
    const health = await (await fetch(base + '/api/health')).json();
    assert(health.ok);
    console.log(
      'Title native layout at four widths, Play to actual ship, help/keyboard, unchanged title storage, legacy deep links, tracking URL, resources/errors and local health passed.'
    );
  }
  assert.deepEqual(page.errors, []);
} catch (e) {
  console.log(page?.errors);
  await page?.screenshot('qol-failure').catch(() => {});
  throw e;
} finally {
  page?.close();
  await new Promise((r) => server.close(r));
}
