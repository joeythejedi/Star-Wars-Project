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
const page = await browser(),
  base = 'http://127.0.0.1:' + server.address().port;
mkdirSync('browser-review', { recursive: true });
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.requestAnimationFrame=()=>1;',
  });
  await page.load(base + '/online.html');
  await page.click('body');
  const reports = await page.evaluate(`(async()=>{
 const second=${JSON.stringify(process.env.CONTENT_REVIEW_PACK === '2')};
 const small=${JSON.stringify(Number(process.env.SMALL_BATCH_REVIEW) || 0)};
 const {THREE}=await import('./src/world/geometry/frontlines-primitives.js');
 const {createActor}=await import('./src/characters/models/shared-character-actors.js');
 const {buildExpansionFauna}=await import('./src/world/life/expansion-fauna.js');
 const {expansionWildlife}=await import('./src/world/life/wildlife-content.js');
 const {expansionEnemies}=await import('./src/combat/expansion-enemies.js');
 const {createWorldDiscoveries}=await import('./src/world/interactions/world-discoveries.js');
 const {discoveries}=await import('./src/story/discovery-content.js');
 const {expansionLayout}=await import('./src/world/catalog/expansion-locations.js');
 const {createLayout}=await import('./src/world/layouts/level-layouts.js');
 const {createBladeDuelPresentation}=await import('./src/combat/blade-duel-presentation.js');
 const {bladeFinishers}=await import('./src/combat/blade-finisher-content.js');
 const {voiceContent}=await import('./src/audio/voice-content.js');
 const {addedSpaceOperations}=await import('./src/modes/starfighter/space-content-expansion.js');
 const {addSpaceBackdrop}=await import('./src/modes/starfighter/space-backdrop.js');
 const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(420,420);renderer.setClearColor('#172d3b');renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 const makeScene=()=>{const s=new THREE.Scene();s.add(new THREE.HemisphereLight('#d7edff','#675345',2.4));const l=new THREE.DirectionalLight('#ffe0b1',3.4);l.position.set(-3,5,-5);s.add(l);return s;};
 const atlas=(items,cols,build)=>{const canvas=document.createElement('canvas');canvas.width=420*cols;canvas.height=Math.ceil(items.length/cols)*460;const c=canvas.getContext('2d');c.fillStyle='#10202b';c.fillRect(0,0,canvas.width,canvas.height);for(let i=0;i<items.length;i++){const scene=makeScene(),root=build(items[i],scene);scene.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());const camera=new THREE.PerspectiveCamera(32,1,.01,5000);const dist=Math.max(size.x,size.y,size.z)*2.15;camera.position.copy(center).add(new THREE.Vector3(-dist*.22,dist*.17,-dist));camera.lookAt(center);renderer.render(scene,camera);c.drawImage(renderer.domElement,(i%cols)*420,Math.floor(i/cols)*460);c.fillStyle='#e8dfca';c.font='18px sans-serif';c.fillText(items[i].name||(items[i].id||items[i]),(i%cols)*420+12,Math.floor(i/cols)*460+445);scene.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose();});}return canvas.toDataURL('image/png');};
 const seen=new Set(),fauna=Object.entries(expansionWildlife).filter(([id])=>!second||id.startsWith('p2-')||['naboo-palace-hangar','bracca-breaker-yard'].includes(id)).map(([,v])=>v).flat().filter(p=>{if(seen.has(p.species))return false;seen.add(p.species);return true;});
 if(small){
   const selected=discoveries.filter(d=>d.smallBatch===small);
   localStorage.setItem('outer-rim-field-discoveries-v1',JSON.stringify(discoveries.filter(d=>d.smallBatch!==small).map(d=>d.id)));
   const picture=atlas(selected.map(d=>({...d,name:d.title})),5,(d,scene)=>{const pause=document.createElement('div');const j=createWorldDiscoveries(scene,{pause,floor:()=>0,blocked:()=>false,assertSession(){},notice(){},sound(){}});j.reset(d.planet,createLayout(d.planet),true);const root=scene.getObjectByName('discovery-'+d.id);if(!root)throw Error('Missing new discovery '+d.id);j.update(.1,root.position.clone(),true);if(!JSON.parse(localStorage.getItem('outer-rim-field-discoveries-v1')).includes(d.id))throw Error('Not collected '+d.id);return root;});
   renderer.dispose();return {small:true,count:selected.length,picture};
 }
 const result={wildlife:atlas(fauna,3,(p,s)=>{const r=buildExpansionFauna(s,p);r.animate({time:1.25,phase:2,moving:true,mood:'fleeing',dt:.1});return r.root;}),
 enemies:atlas(Object.entries(expansionEnemies).filter(([,c])=>!second||c.secondUnit).map(([id,c])=>({id,name:c.name})),4,(p,s)=>createActor(p.id,s,{authored:false}).root)};
 const pause=document.createElement('div');document.body.append(pause);
 localStorage.setItem('content-review-save-sentinel','keep');
 result.discoveries=atlas(discoveries.filter(d=>d.id.startsWith(second?'pack2-discovery-':'exp-discovery-')),4,(d,s)=>{const api={pause,floor:()=>0,blocked:()=>false,assertSession(){},notice(){},sound(){}};const j=createWorldDiscoveries(s,api);j.reset(d.planet,expansionLayout(d.planet)||{spawn:[0,30],nodes:[[-24,-5],[24,-20],[0,-40]]},true);const root=s.getObjectByName('discovery-'+d.id);if(!root)throw Error('Missing discovery '+d.id);j.update(.1,root.position.clone(),true);if(!JSON.parse(localStorage.getItem('outer-rim-field-discoveries-v1')).includes(d.id))throw Error('Uncollected '+d.id);return root;});
 if(localStorage.getItem('content-review-save-sentinel')!=='keep')throw Error('Storage crossed domains');
 result.finishers=atlas(Object.entries(bladeFinishers).filter(([id])=>!second||['depa','yaddle','bane','traya','mace','aayla','kit','luminara','shaakti','kiadi','savage','krell'].includes(id)).map(([id,c])=>({id,name:c.name})),3,(p,s)=>{const a=createActor(p.id,s,{authored:false}),b=createActor('obiwan',s,{authored:false});b.root.position.z=-2.1;const camera=new THREE.PerspectiveCamera(50,1,.1,100);camera.position.set(4,3,2);const v=createBladeDuelPresentation(s,camera);const d={id:1,phase:'finish',phaseTime:3.85,time:5,winner:0,fighters:[{id:'a'},{id:'b'}]};v.update(d,id=>id==='a'?a:b,.04,false);b.root.visible=false;return a.root;});
 result.planets=atlas(addedSpaceOperations.filter(o=>!second||['ossus-relief','kaas-interdiction','felucia-convoy','ambria-survey','kamino-archive','coruscant-diplomatic','naboo-relief','bracca-salvage'].includes(o.id)),4,(operation,s)=>{const texture=addSpaceBackdrop(s,operation);const p=s.children.find(o=>o.isMesh&&o.material.map===texture);p.position.set(0,0,0);return p;});
 const audio=new Audio();audio.volume=.1;const voiced=[];
 for(const id of (second?['sifodyas','jocasta','zannah','marr','mace','kit','shaakti','luminara','aayla','kiadi','cody','echo','bokatan','hondo','bossk','bastila']:['depa','yaddle','bane','traya','anakin','obiwan','ahsoka','rex','plo','dooku','ventress','maul','vader','padme'])){const bank=await (await fetch('./assets/voices/'+id+'.json')).json();audio.src='./assets/voices/'+id+'.mp3';await new Promise((resolve,reject)=>{audio.onloadedmetadata=resolve;audio.onerror=reject;audio.load();});audio.currentTime=bank.cues.objective.at(-1).start;await audio.play();await new Promise(r=>setTimeout(r,80));if(audio.paused||audio.error)throw Error('Playback '+id);audio.pause();voiced.push(id);}
 result.voiced=voiced;result.counts={fauna:fauna.length,enemies:Object.values(expansionEnemies).filter(c=>!second||c.secondUnit).length,discoveries:discoveries.filter(d=>d.id.startsWith(second?'pack2-discovery-':'exp-discovery-')).length};renderer.dispose();return result;
 })()`);
  if (reports.small) {
    assert.equal(reports.count, 10);
    assert.deepEqual(page.errors, []);
    assert.deepEqual(page.missing, []);
    writeFileSync(
      'browser-review/small-batch-' + process.env.SMALL_BATCH_REVIEW + '.png',
      Buffer.from(reports.picture.split(',')[1], 'base64')
    );
    console.log(
      'Ten native collectible models built and collected for batch ' +
        process.env.SMALL_BATCH_REVIEW +
        '; controlled presentation fixture.'
    );
  } else {
    for (const key of ['wildlife', 'enemies', 'discoveries', 'finishers', 'planets'])
      writeFileSync(
        'browser-review/content-' + key + '.png',
        Buffer.from(reports[key].split(',')[1], 'base64')
      );
    assert.equal(reports.voiced.length, process.env.CONTENT_REVIEW_PACK === '2' ? 16 : 14);
    if (process.env.CONTENT_REVIEW_PACK === '2')
      assert.deepEqual(reports.counts, { fauna: 8, enemies: 12, discoveries: 20 });
    assert.deepEqual(page.errors, []);
    assert.deepEqual(page.missing, []);
    console.log(
      `Native content review passed: ${reports.counts.fauna} fauna, ${reports.counts.enemies} enemy rigs, ${reports.counts.discoveries} collected discoveries, finisher/planet atlases and ${reports.voiced.length} MP3 playback banks. Controlled presentation fixture, not a balance playthrough.`
    );
  }
} finally {
  page.close();
  await new Promise((r) => server.close(r));
}
