import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const baseURL = process.env.BROWSER_REVIEW_URL || 'http://127.0.0.1:3000';
const chrome = spawn(
  process.env.CHROME_BIN || 'google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--remote-allow-origins=*',
    '--remote-debugging-port=9229',
    `--user-data-dir=${process.env.RUNNER_TEMP || '/tmp'}/outer-rim-browser-${process.pid}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(task, timeout = 45000) {
  const deadline = Date.now() + timeout;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await task();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await delay(250);
  }
  throw lastError || new Error('Browser review timed out');
}
let socket;
try {
  await waitFor(async () => (await fetch(baseURL)).ok);
  const target = await waitFor(async () => {
    const response = await fetch('http://127.0.0.1:9229/json/new?about:blank', { method: 'PUT' });
    return response.ok ? response.json() : null;
  });
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const pending = new Map();
  const errors = [];
  const missingResources = [];
  let serial = 0;
  socket.addEventListener('message', (event) => {
    const packet = JSON.parse(event.data);
    if (packet.method === 'Runtime.exceptionThrown')
      errors.push(packet.params.exceptionDetails.text);
    if (
      packet.method === 'Log.entryAdded' &&
      packet.params.entry.level === 'error' &&
      packet.params.entry.source !== 'network'
    )
      errors.push(packet.params.entry.text);
    if (packet.method === 'Network.responseReceived' && packet.params.response.status >= 400)
      missingResources.push({
        status: packet.params.response.status,
        url: packet.params.response.url,
      });
    const task = pending.get(packet.id);
    if (!task) return;
    pending.delete(packet.id);
    if (packet.error) task.reject(new Error(packet.error.message));
    else task.resolve(packet.result);
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++serial;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const response = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.text);
    return response.result.value;
  };
  const key = async (code, keyName, virtualKeyCode) => {
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code,
      key: keyName,
      windowsVirtualKeyCode: virtualKeyCode,
    });
    await send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code,
      key: keyName,
      windowsVirtualKeyCode: virtualKeyCode,
    });
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  mkdirSync('browser-review', { recursive: true });
  for (const [planet, width, height] of [
    ['utapau', 1366, 768],
    ['teth', 1440, 900],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: `${baseURL}/geonosis.html?planet=${planet}&hero=rex` });
    await waitFor(() =>
      evaluate(`
      !!document.getElementById('deploy')?.onclick &&
      !document.getElementById('briefing').hidden &&
      document.getElementById('error').hidden
    `)
    );
    assert.equal(
      await evaluate('document.getElementById("theatre-name").textContent.trim().length > 0'),
      true
    );
    await evaluate('document.getElementById("deploy").click(); true');
    // The insertion cinematic hides the HUD until the player skips or finishes it.
    for (let attempt = 0; attempt < 6; attempt++) {
      if (await evaluate('!document.getElementById("hud").hidden')) break;
      await key('Enter', 'Enter', 13);
      await delay(300);
    }
    await waitFor(() => evaluate('!document.getElementById("hud").hidden'));
    await waitFor(() => evaluate('document.getElementById("battlefield").width > 0'));
    await delay(5000);
    for (let attempt = 0; attempt < 4; attempt++) {
      if (await evaluate('document.getElementById("tactical-map").classList.contains("expanded")'))
        break;
      await key('Enter', 'Enter', 13);
      await delay(300);
      await key('KeyM', 'm', 77);
      await delay(400);
    }
    assert.equal(
      await evaluate('document.getElementById("tactical-map").classList.contains("expanded")'),
      true,
      `${planet}: M should open the map during gameplay`
    );
    assert.equal(await evaluate('document.getElementById("map-canvas").width'), 240);
    assert.equal(
      await evaluate('document.querySelector(".map-legend").textContent.includes("Green")'),
      true
    );
    assert.equal(
      await evaluate(
        'getComputedStyle(document.getElementById("tactical-map")).display !== "none"'
      ),
      true
    );
    const screenshot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(
      `browser-review/${planet}-${width}x${height}.png`,
      Buffer.from(screenshot.data, 'base64')
    );
    await key('Escape', 'Escape', 27);
    await waitFor(() => evaluate('!document.getElementById("pause-panel").hidden'));
    await evaluate('document.getElementById("resume").click(); true');
    await waitFor(() => evaluate('document.getElementById("pause-panel").hidden'));
    console.log(
      `${planet}: deployed, expanded tactical map, paused and resumed at ${width}x${height}`
    );
  }
  assert.deepEqual(errors, [], 'No uncaught browser exceptions or console errors');
  assert.deepEqual(
    missingResources.filter(({ url }) => !new URL(url).pathname.endsWith('/favicon.ico')),
    [],
    'No missing game assets or other failed page resources'
  );
  console.log('Browser review passed with no gameplay errors or missing assets.');
} finally {
  socket?.close();
  chrome.kill();
}
