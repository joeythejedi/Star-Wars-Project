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
            `globalThis.terminalReview={get state(){return state},get hero(){return hero},get planet(){return currentPlanet.id},get mission(){return mission},get enemies(){return enemies},get actor(){return actor},get ability(){return ability},get hp(){return hp},get energy(){return energy},get elapsed(){return elapsed},get ward(){return ward},moments,arenaRun,spawn,damageEnemy,harm,clearTransient,fireBolt,get bolts(){return bolts},unprotect(){resumeProtection=0;hp=maxHp;energy=100;ward=0;},get playerSnapshot(){return {hp,energy,ammo,ability,reload,elapsed,kills,stats:{...combatStats},squad:commandos.snapshot()}},collisionMeshes,signatureVisuals,cameraTarget,desiredCamera,staticMeshes,renderer,scene,camera,tick(){frame(previous+40);scene.updateMatrixWorld(true)},prepare(){arrivalScene.skip();moments.skip();resumeProtection=999;},fire(value){mouseDown=value}};const missionHUD = createMissionHUD();`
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
    source: 'window.requestAnimationFrame=()=>1;',
  });
  await page.load(base + '/online.html');
  const { heroFinisherSets } = await import('../src/combat/blade-finisher-content.js');
  for (const hero of Object.keys(heroFinisherSets).filter(
    (id) => !process.env.FINISHER_REVIEW_HERO || id === process.env.FINISHER_REVIEW_HERO
  )) {
    const result = await page.evaluate(`(async()=>{
      const {THREE}=await import('./src/world/geometry/frontlines-primitives.js');
      const {createActor}=await import('./src/characters/models/shared-character-actors.js');
      const {heroFinisherSets}=await import('./src/combat/blade-finisher-content.js');
      const {createBladeDuelPresentation}=await import('./src/combat/blade-duel-presentation.js');
      const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight('#d9edff','#5a4a3c',2.3));
      const light=new THREE.DirectionalLight('#ffe2bb',3.4);light.position.set(-3,5,-5);scene.add(light);
      const renderer=globalThis.personalFinisherAtlasRenderer ||= new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(270,270);renderer.setClearColor('#142a37');
      const a=createActor('${hero}',scene,{authored:false}), b=createActor('obiwan',scene,{authored:false});b.root.position.z=-2.1;
      const original=a.root.position.clone(), camera=new THREE.PerspectiveCamera(40,1,.01,100), view=createBladeDuelPresentation(scene,camera);
      const canvas=document.createElement('canvas');canvas.width=810;canvas.height=900;const ctx=canvas.getContext('2d');ctx.fillStyle='#142a37';ctx.fillRect(0,0,810,900);
      for(let variant=0;variant<3;variant++) for(const [row,t] of ${process.env.FINISHER_REVIEW_CONTACT_ONLY ? '[3.85]' : '[0.4,2.5,3.85]'}.entries()) {
        const d={id:variant+1,phase:'finish',phaseTime:t,time:5,winner:0,finisherVariant:variant,fighters:[{id:'a'},{id:'b'}]};
        view.update(d,id=>id==='a'?a:b,.04,false);b.root.visible=false;
        scene.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(a.root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
        const distance=Math.max(size.x,size.y,size.z)*1.9;camera.position.copy(center).add(new THREE.Vector3(-distance*.4,distance*.15,-distance));camera.lookAt(center);renderer.render(scene,camera);
        if(!a.root.position.equals(original))throw Error('Collision-root drift');
        a.root.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid pose');});
        ctx.drawImage(renderer.domElement,variant*270,row*300);ctx.fillStyle='#f3e4ca';ctx.font='12px sans-serif';ctx.fillText(heroFinisherSets['${hero}'][variant].name,variant*270+5,row*300+286);
      }
      view.reset();if(!a.root.position.equals(original))throw Error('Failed reset');view.dispose();
      const result=canvas.toDataURL('image/png');scene.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of(Array.isArray(o.material)?o.material:[o.material]))m.dispose();});return result;
    })()`);
    writeFileSync(
      'browser-review/' +
        (process.env.FINISHER_REVIEW_CONTACT_ONLY
          ? 'personal-finisher-contact-'
          : 'personal-finishers-') +
        hero +
        '.png',
      Buffer.from(result.split(',')[1], 'base64')
    );
    console.log(
      hero +
        ': three personal finishers, ' +
        (process.env.FINISHER_REVIEW_CONTACT_ONLY ? 'impact pose' : 'three key poses') +
        ' each, finite roots and reset passed'
    );
  }
  assert.deepEqual(page.errors, []);
  assert.deepEqual(page.missing, []);
  console.log(
    `Personal finisher atlas passed: ${process.env.FINISHER_REVIEW_HERO ? 'one selected character' : process.env.FINISHER_REVIEW_CONTACT_ONLY ? '63 characters, 189 rendered impact poses' : '63 characters, 189 variants, 567 rendered poses'}. Controlled presentation previews; combat eligibility is unchanged.`
  );
} finally {
  page.close();
  server.online.close();
  await new Promise((r) => server.close(r));
}
