import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachOnlineServer } from './src/modes/online/online-server.js';
import path from 'node:path';
const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)));
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.md': 'text/plain',
};
async function readJsonBody(req, maxBytes = 16_384) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > maxBytes) throw new RangeError('Request body is too large.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new TypeError('Request body must be valid JSON.');
  }
}
export function createGameServer(options = {}) {
  const geminiApiKey = process.env.GEMINI_HUNGER_GAMES_API_KEY || process.env.GEMINI_API_KEY || '';
  let aiWindowStarted = Date.now(),
    aiWindowRequests = 0;
  const allowAiRequest = () => {
    const now = Date.now();
    if (now - aiWindowStarted >= 60_000) {
      aiWindowStarted = now;
      aiWindowRequests = 0;
    }
    if (aiWindowRequests >= 40) return false;
    aiWindowRequests++;
    return true;
  };
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname === '/api/hunger-games/status' && req.method === 'GET') {
        res
          .writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          })
          .end(JSON.stringify({ enabled: !!geminiApiKey }));
        return;
      }
      if (pathname === '/api/hunger-games/ai' && req.method === 'POST') {
        if (!geminiApiKey) {
          res
            .writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' })
            .end(JSON.stringify({ error: 'Gemini narration is not configured.' }));
          return;
        }
        if (!allowAiRequest()) {
          res.writeHead(429, { 'Content-Type': 'application/json; charset=utf-8' }).end(
            JSON.stringify({
              error: 'The narration request limit has been reached. Try again shortly.',
            })
          );
          return;
        }
        try {
          const body = await readJsonBody(req);
          const event = typeof body.event === 'string' ? body.event.trim().slice(0, 800) : '';
          const task = ['suggest', 'interpret'].includes(body.task) ? body.task : 'narrate';
          const improvise = body.improvise === true;
          if (!event) throw new TypeError('An event description is required.');
          const tributes = Array.isArray(body.tributes)
            ? body.tributes
                .slice(0, 36)
                .filter((tribute) => tribute && typeof tribute.name === 'string')
                .map((tribute) => ({
                  id: typeof tribute.id === 'string' ? tribute.id.slice(0, 80) : '',
                  name: tribute.name.slice(0, 80),
                  alive: tribute.alive === true,
                  health: Math.max(0, Math.min(100, Number(tribute.hp) || 0)),
                  status: typeof tribute.status === 'string' ? tribute.status.slice(0, 80) : '',
                  alliance:
                    typeof tribute.alliance === 'string' ? tribute.alliance.slice(0, 80) : '',
                  team: typeof tribute.team === 'string' ? tribute.team.slice(0, 80) : '',
                  faction: typeof tribute.faction === 'string' ? tribute.faction.slice(0, 80) : '',
                  capabilities: Array.isArray(tribute.capabilities)
                    ? tribute.capabilities
                        .filter((capability) => typeof capability === 'string')
                        .slice(0, 12)
                    : [],
                }))
            : [];
          const recentBattleSides = Array.isArray(body.recentBattle?.sides)
            ? body.recentBattle.sides
                .slice(0, 4)
                .map((side) =>
                  Array.isArray(side)
                    ? side
                        .filter((name) => typeof name === 'string')
                        .slice(0, 12)
                        .map((name) => name.slice(0, 80))
                    : []
                )
                .filter((side) => side.length)
            : [];
          const prompt =
            task === 'suggest'
              ? `You are a Star Wars arena story director. Suggest one short, executable event involving only living characters. ${improvise ? 'Be surprising and varied: create a sudden ambush, a narrow escape, a risky negotiation, a temporary rescue, an environmental complication, or an unexpected alliance shift. Mix tension and cooperation; avoid repeating the same type of event. If an environmental hazard occurs, phrase it as "A falling tree injures [living tribute]" or "A rockslide injures [living tribute]" so the local arena can apply it.' : 'Keep it plausible and grounded in current character relationships and location.'} Only give a character an ability listed in that character's capabilities. Do not decide health, damage, deaths, or a fight winner. Return one event sentence only; it must use named living tributes and an action the local arena can execute. Event focus: ${event}\nContestants: ${JSON.stringify(tributes.filter((tribute) => tribute.alive))}`
              : task === 'interpret'
                ? `Normalize the user's arena instruction into one concise, readable, explicit event sentence using only these living contestants. Correct misspelled names to their exact roster names; resolve clear nicknames, pronouns, and group names (Jedi, Sith, clones, or alliances). Only normalize an ability when that character has it in their capabilities list; if the user requests an ability they cannot perform, return a short explanation beginning with "CLARIFY:". If the user says the fight continues, use the most recent battle and keep its same opposing sides: ${JSON.stringify(recentBattleSides)}. Preserve the user's exact actors, targets, movement, teams, and stated outcome. Never replace a named target with allies, invent a kill, choose a winner, or add an action. If the intent or identity is genuinely ambiguous, return one short clarification question beginning with "CLARIFY:". Return only the normalized event sentence or clarification. User instruction: ${event}\nLiving contestants and their available abilities: ${JSON.stringify(tributes.filter((tribute) => tribute.alive))}`
                : `You are a neutral Star Wars arena narrator. Narrate this event vividly in two or three concise sentences. The user's event is canon: do not change who acts, who is hurt or eliminated, or its outcome. Do not invent a different winner. Event: ${event}\nContestants: ${JSON.stringify(tributes)}`;
          const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
          const upstream = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                  temperature: task === 'interpret' ? 0.1 : 0.75,
                  maxOutputTokens: task === 'interpret' ? 120 : 180,
                },
              }),
              signal: AbortSignal.timeout(12_000),
            }
          );
          if (!upstream.ok) {
            console.error(`Gemini narration returned HTTP ${upstream.status}.`);
            res
              .writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' })
              .end(JSON.stringify({ error: 'Gemini narration is temporarily unavailable.' }));
            return;
          }
          const result = await upstream.json();
          const text = result?.candidates?.[0]?.content?.parts
            ?.map((part) => (typeof part.text === 'string' ? part.text : ''))
            .join('')
            .trim()
            .slice(0, 1200);
          if (!text) throw new Error('Gemini returned no narration.');
          res
            .writeHead(200, {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store',
            })
            .end(JSON.stringify({ text }));
        } catch (error) {
          const status = error instanceof RangeError ? 413 : error instanceof TypeError ? 400 : 502;
          console.error('Hunger Games Gemini request failed:', error.name);
          res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(
            JSON.stringify({
              error:
                status === 400
                  ? error.message
                  : status === 413
                    ? 'The narration request is too large.'
                    : 'Gemini narration is temporarily unavailable.',
            })
          );
        }
        return;
      }
      // Preserve the old read-only health path for existing Render service settings.
      if (['/api/health', '/api/crew'].includes(pathname) && req.method === 'GET') {
        res
          .writeHead(200, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': '*',
          })
          .end(
            JSON.stringify(
              pathname === '/api/crew'
                ? { ok: true, enabled: false, removed: true }
                : { ok: true, online: online.status() }
            )
          );
        return;
      }
      const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (
        !file.startsWith(root + path.sep) ||
        pathname.includes('/node_modules/') ||
        !Object.hasOwn(types, path.extname(file))
      ) {
        res.writeHead(404).end('Not found');
        return;
      }
      const data = await readFile(file);
      const headers = {
        'Content-Type':
          types[path.extname(file)] +
          (['.html', '.css', '.js', '.svg', '.json', '.md'].includes(path.extname(file))
            ? '; charset=utf-8'
            : ''),
        'Content-Length': data.length,
        'X-Content-Type-Options': 'nosniff',
      };
      // Revalidate application modules on navigation; mixed cached releases can show old controls.
      if (['.html', '.css', '.js', '.json'].includes(path.extname(file)))
        headers['Cache-Control'] = 'no-cache';
      // Audio sprites and the trailer need byte ranges for browser seeking.
      if (['.mp3', '.mp4'].includes(path.extname(file))) {
        headers['Accept-Ranges'] = 'bytes';
        headers['Cache-Control'] = 'public, max-age=3600';
        if (req.headers.range) {
          const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
          let start = match?.[1] ? Number(match[1]) : Math.max(0, data.length - Number(match?.[2]));
          let end =
            match?.[1] && match[2] ? Math.min(Number(match[2]), data.length - 1) : data.length - 1;
          if (
            !match ||
            (!match[1] && !match[2]) ||
            !Number.isSafeInteger(start) ||
            !Number.isSafeInteger(end) ||
            start > end ||
            start >= data.length
          ) {
            res.writeHead(416, { 'Content-Range': `bytes */${data.length}` }).end();
            return;
          }
          res.writeHead(206, {
            ...headers,
            'Content-Length': end - start + 1,
            'Content-Range': `bytes ${start}-${end}/${data.length}`,
          });
          res.end(req.method === 'HEAD' ? undefined : data.subarray(start, end + 1));
          return;
        }
      }
      res.writeHead(200, headers).end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  const online = attachOnlineServer(server, options);
  server.online = online;
  server.on('close', () => online.close());
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  createGameServer().listen(Number(process.env.PORT) || 3000, '0.0.0.0', () =>
    console.log('Outer Rim Operations listening on port ' + (process.env.PORT || 3000))
  );
