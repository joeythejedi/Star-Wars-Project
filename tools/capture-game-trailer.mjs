// Developer-only capture: staged shots use the actual game controllers and renderers.
// Review hooks exist only in intercepted responses inside the isolated capture browser.
import { browser, until } from '../scripts/lib/chrome-review.mjs';
import { createGameServer } from '../server.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const output = resolve(process.env.TRAILER_FRAMES || 'browser-review/trailer');
const draft = process.env.TRAILER_DRAFT === '1';
const selectedShots = new Set((process.env.TRAILER_SHOTS || 'ship,arena,kaiju,flight').split(','));
mkdirSync(output, { recursive: true });
const server = createGameServer();
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const hooks = {
  'hub.js': `\nwindow.trailer={get ready(){return !!world},tick(){world.turn(.0025);frame(previous+40)}};`,
  'kaiju.js': `\nwindow.trailer={get ready(){return !!world},get status(){return encounter.status},setup(){world.renderer.setPixelRatio(1);},tick(index){if(index>=0&&index<40)keys.add('KeyD');else keys.delete('KeyD');if(index===50)keys.add('ShiftLeft');frame(previous+40)}};`,
  'space.js': `\nwindow.trailer={get ready(){return !!world},get status(){return sim?.status},setup(){fire=true;world.renderer.setPixelRatio(1);},tick(index){fire=true;if(index>=90)keys.add('Space');else keys.delete('Space');if(index===65)keys.add('KeyR');if(index===66)keys.delete('KeyR');frame(previous+40)}};`,
};
let page;
try {
  page = await browser({
    width: 1280,
    height: 720,
    transformSource(name, source) {
      if (['kaiju-world.js', 'space-world.js'].includes(name))
        return source
          .replace(
            'renderer.shadowMap.enabled = !performanceMode;',
            'renderer.shadowMap.enabled = false;'
          )
          .replaceAll(
            'renderer.render(scene, camera);',
            'if(window.captureDrawing!==false)renderer.render(scene,camera);'
          );
      if (name === 'geonosis.js')
        return source
          .replaceAll(
            'renderer.render(scene, camera);',
            'if(window.captureDrawing!==false)renderer.render(scene,camera);'
          )
          .replace(
            '  const missionHUD = createMissionHUD();',
            `
      window.trailer={get ready(){return !!actor},get status(){return state},setup(){arrivalScene.skip();moments.skip();resumeProtection=9999;mouseDown=true;let index=0;for(const e of enemies.filter(e=>!e.dead).slice(0,4)){e.root.position.set(actor.root.position.x+(index++-1)*3,actor.root.position.y,actor.root.position.z-6);e.hp=e.maxHp=1000;}},tick(index){if(index===35)keys.add('KeyE');if(index>=0&&index<20)keys.add('KeyW');else keys.delete('KeyW');frame(previous+40)}};
      const missionHUD = createMissionHUD();`
          );
      return source + (hooks[name] || '');
    },
  });
  async function photograph(file) {
    const frame = await page.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 92,
      captureBeyondViewport: false,
    });
    writeFileSync(resolve(output, file), Buffer.from(frame.data, 'base64'));
  }
  async function clip(name, frames, beforeFrame = '') {
    await page.evaluate(
      "(()=>{const style=document.createElement('style');style.textContent='body > :not(canvas):not(script):not(style){visibility:hidden!important}';document.head.append(style);return true})()"
    );
    const count = draft ? 1 : frames;
    mkdirSync(resolve(output, name), { recursive: true });
    for (let index = 0; index < count; index++) {
      await page.evaluate(`${beforeFrame};trailer.tick(${index});true`);
      await photograph(`${name}/${String(index).padStart(4, '0')}.jpg`);
      if (index % 25 === 0) console.log(name, index + '/' + count);
    }
  }
  async function loadScene(url) {
    await page.load(base + '/' + url);
    await until(() => page.evaluate('!!window.trailer?.ready'), 90000);
    await page.evaluate(
      `(()=>{const style=document.createElement('style');style.textContent='.voice-subtitles,.voice-settings,.sound-captions{display:none!important}';document.head.append(style);return true})()`
    );
  }
  await page.load(base + '/');
  await photograph('title.jpg');
  if (selectedShots.has('ship')) {
    await loadScene('hub.html?player=loaded');
    if (await page.evaluate("document.getElementById('ship-dialog').open"))
      await page.click('#close-dialog');
    await clip('ship', 60);
  }
  if (selectedShots.has('arena')) {
    await loadScene(
      'geonosis.html?arena=1&autodeploy=1&hero=anakin&planet=geonosis&combatDifficulty=easy&hub=light'
    );
    if (await page.evaluate("!document.getElementById('briefing').hidden"))
      await page.click('#deploy');
    await page.evaluate(
      'window.captureDrawing=false;for(let i=0;i<220;i++)trailer.tick();window.captureDrawing=true;trailer.setup();true'
    );
    await clip('arena', 75);
  }
  if (selectedShots.has('kaiju')) {
    await loadScene(
      'kaiju.html?beast=gorog&blaster=rex&saber=anakin&difficulty=training&autodeploy=1&quality=performance'
    );
    if (await page.evaluate("trailer.status!=='playing'")) await page.click('#deploy');
    await page.evaluate(
      'window.captureDrawing=false;trailer.setup();for(let i=0;i<55;i++)trailer.tick();window.captureDrawing=true;true'
    );
    await clip('kaiju', 180);
  }
  if (selectedShots.has('flight')) {
    const flight = await page.evaluate(
      `import('/src/modes/starfighter/space-records.js').then(m=>{const data=m.beginSpaceOperation(localStorage,{craft:'strike',hero:'anakin',hub:'light',difficulty:'easy',operation:'rishi'});const attempt='trailer-staging';m.claimSpaceOperation(localStorage,data.id,attempt);m.saveSpaceStage(localStorage,data.id,1,1,0,{attempt});m.saveSpaceStage(localStorage,data.id,2,2,0,{attempt});return m.spaceURL(data,true);})`
    );
    await loadScene(flight);
    if (await page.evaluate("trailer.status!=='playing'")) await page.click('#deploy-space');
    await page.evaluate('trailer.setup();for(let i=0;i<30;i++)trailer.tick();true');
    await clip('flight', 160);
  }
  if (page.errors.length) throw Error(page.errors.join('\n'));
  writeFileSync(
    resolve(output, 'capture.json'),
    JSON.stringify(
      {
        fps: 25,
        dimensions: [1280, 720],
        shots: { ship: 60, arena: 75, kaiju: 180, flight: 160 },
        staged: true,
        draft,
      },
      null,
      2
    )
  );
  console.log('CAPTURE COMPLETE', output);
} finally {
  page?.close();
  await new Promise((resolve) => server.close(resolve));
}
