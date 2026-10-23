import { timingSafeEqual } from 'node:crypto';
import { crewProviderConfig, requestCrewReply } from './crew-provider.js';
import { allCrew } from './crew-personalities.js';

const calls = new Map();
export async function serveCrew(req, res) {
  const json = (status, data) =>
    res
      .writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      .end(JSON.stringify(data));
  const config = crewProviderConfig();
  if (req.method === 'GET')
    return json(200, {
      enabled: !!config,
      provider: config?.provider || null,
      protected: !!process.env.CREW_ACCESS_CODE,
    });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  if (!config) return json(503, { error: 'Hosted crew dialogue is not configured.' });
  if (req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host)
        return json(403, { error: 'Origin not allowed' });
    } catch {
      return json(403, { error: 'Origin not allowed' });
    }
  }
  if (!req.headers['content-type']?.startsWith('application/json'))
    return json(415, { error: 'JSON required' });
  const now = Date.now(),
    ip = req.socket.remoteAddress;
  for (const [key, value] of calls) if (now - value.start > 60000) calls.delete(key);
  const count = calls.get(ip) || { start: now, count: 0 };
  count.count++;
  calls.set(ip, count);
  if (count.count > 12) return json(429, { error: 'Please wait before sending more messages.' });
  if (process.env.CREW_ACCESS_CODE) {
    const expected = Buffer.from(process.env.CREW_ACCESS_CODE);
    const provided = Buffer.from(String(req.headers['x-crew-code'] || '').slice(0, 256));
    if (expected.length !== provided.length || !timingSafeEqual(expected, provided))
      return json(401, { error: 'Enter your crew access code to use AI dialogue.' });
  }
  try {
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 14000) return json(413, { error: 'Message too long' });
    }
    const data = JSON.parse(body),
      person = allCrew.find((c) => c.id === data.crew);
    if (
      !person ||
      typeof data.message !== 'string' ||
      !data.message.trim() ||
      data.message.length > 500
    )
      return json(400, { error: 'Invalid conversation' });
    const history = Array.isArray(data.history)
      ? data.history
          .filter(
            (m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string'
          )
          .slice(-8)
          .map((m) => ({ role: m.role, content: m.content.slice(0, 800) }))
      : [];
    const context = typeof data.context === 'string' ? data.context.slice(0, 1200) : '';
    const reply = await requestCrewReply(
      { person, message: data.message, history, context },
      config
    );
    return json(200, { reply });
  } catch {
    return json(502, { error: 'Crew service unavailable' });
  }
}
