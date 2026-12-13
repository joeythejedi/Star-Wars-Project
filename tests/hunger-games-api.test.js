import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameServer } from '../server.js';

test('Hunger Games reports its optional narrator state and degrades without a Gemini key', async (t) => {
  const previousKey = process.env.GEMINI_HUNGER_GAMES_API_KEY;
  delete process.env.GEMINI_HUNGER_GAMES_API_KEY;
  const server = createGameServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    if (previousKey === undefined) delete process.env.GEMINI_HUNGER_GAMES_API_KEY;
    else process.env.GEMINI_HUNGER_GAMES_API_KEY = previousKey;
    server.online.close();
    await new Promise((resolve) => server.close(resolve));
  });

  const origin = `http://127.0.0.1:${server.address().port}`;
  const status = await fetch(`${origin}/api/hunger-games/status`);
  assert.equal(status.status, 200);
  assert.deepEqual(await status.json(), { enabled: false });

  const response = await fetch(`${origin}/api/hunger-games/ai`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'Ahsoka makes an alliance.' }),
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /not configured/);
});

test('configured Gemini narration stays server-side and returns only generated prose', async (t) => {
  const previousKey = process.env.GEMINI_HUNGER_GAMES_API_KEY;
  const previousModel = process.env.GEMINI_MODEL;
  const originalFetch = globalThis.fetch;
  let upstreamRequest;
  process.env.GEMINI_HUNGER_GAMES_API_KEY = 'test-key-not-a-real-credential';
  process.env.GEMINI_MODEL = 'gemini-test';
  globalThis.fetch = async (input, options) => {
    if (String(input).includes('generativelanguage.googleapis.com')) {
      upstreamRequest = { url: String(input), options };
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'They form an uneasy pact.' }] } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return originalFetch(input, options);
  };
  const server = createGameServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    if (previousKey === undefined) delete process.env.GEMINI_HUNGER_GAMES_API_KEY;
    else process.env.GEMINI_HUNGER_GAMES_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = previousModel;
    globalThis.fetch = originalFetch;
    server.online.close();
    await new Promise((resolve) => server.close(resolve));
  });

  const origin = `http://127.0.0.1:${server.address().port}`;
  const response = await originalFetch(`${origin}/api/hunger-games/ai`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event: 'Ahsoka and Maul make a temporary alliance.',
      tributes: [{ name: 'Ahsoka Tano', alive: true, hp: 100 }],
    }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { text: 'They form an uneasy pact.' });
  assert.match(upstreamRequest.url, /models\/gemini-test:generateContent/);
  assert.match(upstreamRequest.url, /key=test-key-not-a-real-credential/);
  assert.match(
    JSON.parse(upstreamRequest.options.body).contents[0].parts[0].text,
    /Ahsoka and Maul/
  );
});
