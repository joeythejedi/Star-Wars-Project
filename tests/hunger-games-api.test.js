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

test('configured Gemini interpretation preserves explicit targets and uses living faction context', async (t) => {
  const previousKey = process.env.GEMINI_HUNGER_GAMES_API_KEY;
  const originalFetch = globalThis.fetch;
  let promptText = '';
  process.env.GEMINI_HUNGER_GAMES_API_KEY = 'test-key-not-a-real-credential';
  globalThis.fetch = async (input, options) => {
    if (String(input).includes('generativelanguage.googleapis.com')) {
      promptText = JSON.parse(options.body).contents[0].parts[0].text;
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'Darth Bane kills Ahsoka Tano.' }] } }],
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
    globalThis.fetch = originalFetch;
    server.online.close();
    await new Promise((resolve) => server.close(resolve));
  });

  const response = await originalFetch(
    `http://127.0.0.1:${server.address().port}/api/hunger-games/ai`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        task: 'interpret',
        event: 'Bane kills Ahoska',
        tributes: [
          {
            name: 'Darth Bane',
            alive: true,
            team: 'sith',
            capabilities: ['forcePush', 'forceSpeed'],
          },
          { name: 'Ahsoka Tano', alive: true, team: 'jedi' },
          { name: 'Darth Maul', alive: false, team: 'sith' },
        ],
        recentBattle: { sides: [['Darth Bane'], ['Ahsoka Tano']] },
      }),
    }
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { text: 'Darth Bane kills Ahsoka Tano.' });
  assert.match(promptText, /preserve the user's exact actors, targets/i);
  assert.match(promptText, /Darth Bane.*Ahsoka Tano/s);
  assert.match(promptText, /most recent battle.*Darth Bane.*Ahsoka Tano/s);
  assert.match(promptText, /forcePush.*forceSpeed/);
  assert.doesNotMatch(promptText, /Darth Maul/);
});

test('improvised Gemini suggestions request surprising but executable events', async (t) => {
  const previousKey = process.env.GEMINI_HUNGER_GAMES_API_KEY;
  const originalFetch = globalThis.fetch;
  let promptText = '';
  process.env.GEMINI_HUNGER_GAMES_API_KEY = 'test-key-not-a-real-credential';
  globalThis.fetch = async (input, options) => {
    if (String(input).includes('generativelanguage.googleapis.com')) {
      promptText = JSON.parse(options.body).contents[0].parts[0].text;
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'Ahsoka ambushes Maul.' }] } }],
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
    globalThis.fetch = originalFetch;
    server.online.close();
    await new Promise((resolve) => server.close(resolve));
  });

  const response = await originalFetch(
    `http://127.0.0.1:${server.address().port}/api/hunger-games/ai`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        task: 'suggest',
        improvise: true,
        event: 'Create a surprise.',
        tributes: [
          { name: 'Ahsoka Tano', alive: true },
          { name: 'Darth Maul', alive: true },
        ],
      }),
    }
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { text: 'Ahsoka ambushes Maul.' });
  assert.match(promptText, /surprising and varied/i);
  assert.match(promptText, /environmental complication/i);
  assert.match(promptText, /Do not decide health, damage, deaths, or a fight winner/i);
});
