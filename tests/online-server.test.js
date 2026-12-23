import { createBladeDuel } from '../src/combat/blade-duel-rules.js';
import { onlineProtocol } from '../src/modes/online/online-rules.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createGameServer } from '../server.js';
import { hurtOnline } from '../src/modes/online/online-simulation.js';
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function fixture(t, options = {}) {
  const server = createGameServer(options);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port,
    clients = [];
  t.after(async () => {
    for (const c of clients) c.ws.terminate();
    server.online.close();
    await new Promise((r) => server.close(r));
  });
  return {
    server,
    origin,
    async client() {
      const ws = new WebSocket(origin.replace('http:', 'ws:') + '/online-socket', { origin }),
        messages = [];
      clients.push({ ws });
      ws.on('message', (b) => messages.push(JSON.parse(b)));
      await new Promise((r, j) => {
        ws.once('open', r);
        ws.once('error', j);
      });
      return {
        ws,
        messages,
        send: (m) => ws.send(JSON.stringify(m)),
        async wait(type, predicate = () => true) {
          const start = Date.now();
          while (Date.now() - start < 3000) {
            const found = messages.find((m) => m.type === type && predicate(m));
            if (found) return found;
            await delay(10);
          }
          throw Error('Timed out waiting ' + type + JSON.stringify(messages.slice(-2)));
        },
      };
    },
  };
}
const hello = (type, extra = {}) => ({
  type,
  protocol: onlineProtocol,
  name: 'Tester',
  hero: 'rex',
  ...extra,
});
test('real room sockets restrict seats and host commands, hide tokens, ready both players and preserve simulation on reconnect', async (t) => {
  const f = await fixture(t),
    a = await f.client();
  a.send(hello('create'));
  const joined = await a.wait('joined'),
    room = f.server.online.rooms.get(joined.code);
  a.send({ type: 'hero', hero: 'maul' });
  assert.match((await a.wait('error')).message, /both players/);
  assert.equal(room.seats[0].hero, 'rex');
  const b = await f.client();
  b.send(hello('join', { code: joined.code }));
  const guest = await b.wait('joined');
  assert.notEqual(joined.token, guest.token);
  const c = await f.client();
  c.send(hello('join', { code: joined.code }));
  assert.match((await c.wait('error')).message, /two players/);
  b.send({ type: 'start' });
  assert.match((await b.wait('error')).message, /creator/);
  a.send({ type: 'start' });
  assert.match((await a.wait('error', (m) => /ready/.test(m.message))).message, /ready/);
  b.send({ type: 'config', config: { mode: 'duel' } });
  await delay(20);
  assert.equal(room.config.mode, 'coop');
  a.send({ type: 'ready', ready: true });
  b.send({ type: 'ready', ready: true });
  await delay(30);
  a.send({ type: 'start' });
  await a.wait('state', (m) => !!m.room.match);
  assert(room.sim);
  assert(!JSON.stringify(a.messages.filter((m) => m.type === 'state')).includes(guest.token));
  const state = room.sim;
  state.stage = 'combat';
  state.spawnClock = 999;
  state.queue = [{ type: 'troop', id: 'droid' }];
  state.players[1].x = 12;
  state.players[1].hp = 123;
  state.players[1].actions.ability = 4;
  state.players[1].input.seq = 62;
  b.ws.close();
  await delay(80);
  assert(room.seats[1].paused);
  const time = state.time;
  await delay(120);
  assert.equal(state.time, time);
  const resumed = await f.client();
  resumed.send(hello('resume', { code: joined.code, token: guest.token }));
  const credentials = await resumed.wait('joined');
  assert.equal(credentials.id, guest.id);
  assert.equal(credentials.actions.ability, 4);
  assert.equal(credentials.inputSeq, 62);
  assert.equal(room.sim.players[1].hp, 123);
  assert.equal(room.sim.players[1].x, 12);
  assert(room.seats[1].paused);
  resumed.send({ type: 'pause', paused: false });
  await delay(100);
  assert(state.time > time);
  resumed.send({ type: 'leave' });
  await a.wait('state', (m) => m.room.match?.stage === 'ended');
  assert.equal(room.sim.stage, 'ended');
  assert.equal((await a.wait('state', (m) => m.room.match?.stage === 'ended')).room.paused, false);
  a.send({ type: 'lobby' });
  for (let n = 0; n < 100 && room.sim !== null; n++) await delay(10);
  assert.equal(room.sim, null);
});
test('expired sessions cannot resume; missing seats never create a victory or a permanent pause', async (t) => {
  const f = await fixture(t, { graceMs: 100 }),
    a = await f.client();
  a.send(hello('create'));
  const x = await a.wait('joined'),
    b = await f.client();
  b.send(hello('join', { code: x.code }));
  const y = await b.wait('joined');
  a.send({ type: 'ready', ready: true });
  b.send({ type: 'ready', ready: true });
  await delay(30);
  a.send({ type: 'start' });
  await a.wait('state', (m) => !!m.room.match);
  b.ws.close();
  await delay(250);
  const room = f.server.online.rooms.get(x.code);
  assert.equal(room.sim.stage, 'ended');
  assert.equal(room.sim.winner, null);
  const c = await f.client();
  c.send(hello('resume', { code: x.code, token: y.token }));
  assert.match((await c.wait('error')).message, /expired/);
});
test('rate-limited malformed inputs, old protocol and untrusted origins cannot control rooms', async (t) => {
  const f = await fixture(t, { maxRooms: 1 }),
    a = await f.client();
  a.send({ type: 'create', protocol: 0 });
  assert.match((await a.wait('error')).message, /version/);
  a.send(hello('create'));
  await a.wait('joined');
  const b = await f.client();
  b.send(hello('create'));
  assert.match((await b.wait('error')).message, /full/);
  const bad = new WebSocket(f.origin.replace('http:', 'ws:') + '/online-socket', {
    origin: 'https://untrusted.example',
  });
  await new Promise((resolve) => {
    bad.on('error', (e) => {
      assert.match(e.message, /403/);
      resolve();
    });
  });
  const renderClient = new WebSocket(f.origin.replace('http:', 'ws:') + '/online-socket', {
    origin: 'https://star-wars-project-g1qf.onrender.com',
  });
  await new Promise((resolve, reject) => {
    renderClient.once('open', resolve);
    renderClient.once('error', reject);
  });
  renderClient.terminate();
  a.ws.send('{not json');
  assert.match((await a.wait('error', (m) => m.message.includes('Invalid'))).message, /Invalid/);
  a.send({ type: 'input', input: { seq: 0, x: NaN, z: 0, yaw: 0, pitch: 0 } });
  assert.equal(f.server.online.rooms.values().next().value.sim, null);
});
test('both players must vote before a rematch; pause clears action buffers and leaves other modes untouched', async (t) => {
  const f = await fixture(t),
    a = await f.client();
  a.send(hello('create', { config: { mode: 'duel' } }));
  const j = await a.wait('joined'),
    b = await f.client();
  b.send(hello('join', { code: j.code }));
  await b.wait('joined');
  a.send({ type: 'ready', ready: true });
  b.send({ type: 'ready', ready: true });
  await delay(30);
  a.send({ type: 'start' });
  await a.wait('state', (m) => !!m.room.match);
  const room = f.server.online.rooms.get(j.code),
    s = room.sim;
  s.stage = 'combat';
  s.duelMatch.finish(true, 0);
  s.duelMatch.start();
  s.players[0].score = 1;
  hurtOnline(s, s.players[1], 1000, s.players[0], true);
  await a.wait('state', (m) => m.room.match?.stage === 'ended');
  a.send({ type: 'rematch' });
  await delay(80);
  assert.equal(room.sim, s);
  b.send({ type: 'rematch' });
  await delay(80);
  assert.notEqual(room.sim, s);
  assert.equal(room.matchId, 2);
  assert(room.sim.players.every((p) => p.score === 0));
  const response = await fetch(f.origin + '/api/health');
  assert.equal((await response.json()).online.protocol, onlineProtocol);
  assert.equal((await fetch(f.origin + '/node_modules/ws/package.json')).status, 404);
  assert.equal((await fetch(f.origin + '/online.html')).status, 200);
});

test('real WebSocket traffic remains bounded through an emulated 200 ms round-trip link', async (t) => {
  const { createServer, connect } = await import('node:net'),
    f = await fixture(t),
    sockets = new Set();
  const proxy = createServer((front) => {
    const back = connect(f.server.address().port, '127.0.0.1');
    sockets.add(front);
    sockets.add(back);
    for (const [from, to] of [
      [front, back],
      [back, front],
    ]) {
      from.on('error', () => {});
      from.on('data', (data) =>
        setTimeout(() => {
          if (!to.destroyed) to.write(data);
        }, 100)
      );
      from.on('end', () => setTimeout(() => to.end(), 120));
      from.on('close', () => sockets.delete(from));
    }
  });
  await new Promise((r) => proxy.listen(0, '127.0.0.1', r));
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((r) => proxy.close(r));
  });
  const origin = 'http://127.0.0.1:' + proxy.address().port,
    ws = new WebSocket(origin.replace('http:', 'ws:') + '/online-socket', { origin }),
    messages = [];
  ws.on('message', (b) => messages.push(JSON.parse(b)));
  t.after(() => ws.terminate());
  await new Promise((r, j) => {
    ws.on('open', r);
    ws.on('error', j);
  });
  ws.send(JSON.stringify(hello('create')));
  for (let i = 0; i < 100 && !messages.some((m) => m.type === 'joined'); i++) await delay(10);
  const joined = messages.find((m) => m.type === 'joined');
  assert(joined);
  const room = f.server.online.rooms.get(joined.code);
  const other = await f.client();
  other.send(hello('join', { code: joined.code }));
  await other.wait('joined');
  ws.send(JSON.stringify({ type: 'ready', ready: true }));
  other.send({ type: 'ready', ready: true });
  await delay(250);
  ws.send(JSON.stringify({ type: 'start' }));
  for (let i = 0; i < 100 && !room.sim; i++) await delay(10);
  assert(room.sim);
  room.sim.stage = 'combat';
  room.sim.spawnClock = 999;
  room.sim.queue = [{ type: 'troop', id: 'droid' }];
  const p = room.sim.players[0],
    before = p.x;
  for (let i = 1; i <= 20; i++) {
    ws.send(JSON.stringify({ type: 'input', input: { seq: i, x: 1, z: 0, yaw: 0, pitch: 0 } }));
    await delay(33);
  }
  await delay(500);
  assert(p.x > before + 1);
  assert(p.x < before + 8);
  const stopped = p.x;
  await delay(350);
  assert.equal(p.x, stopped);
});

test('duel actions use authenticated seats, reconnect freezes the same contest, and leaving clears its overlay state', async (t) => {
  const f = await fixture(t),
    a = await f.client();
  a.send(hello('create'));
  const host = await a.wait('joined');
  const b = await f.client();
  b.send(hello('join', { code: host.code }));
  const guest = await b.wait('joined');
  a.send({ type: 'config', config: { mode: 'duel' } });
  a.send({ type: 'hero', hero: 'anakin' });
  b.send({ type: 'hero', hero: 'obiwan' });
  await delay(40);
  a.send({ type: 'ready', ready: true });
  b.send({ type: 'ready', ready: true });
  await delay(40);
  a.send({ type: 'start' });
  await a.wait('state', (m) => !!m.room.match);
  const room = f.server.online.rooms.get(host.code),
    s = room.sim;
  s.stage = 'combat';
  const d = (s.bladeDuel = createBladeDuel({
    id: ++s.bladeDuelSerial,
    kind: 'clash',
    fighters: s.players.map((p) => ({ id: p.id, hero: p.hero })),
  }));
  d.phase = 'clash';
  a.send({ type: 'duel-action', duelId: d.id, input: { seq: 1, type: 'click' } });
  await delay(60);
  assert.equal(d.clicks[0], 1);
  a.send({ type: 'duel-action', duelId: d.id, input: { seq: 1, type: 'click' } });
  b.send({ type: 'duel-action', duelId: d.id, id: host.id, input: { seq: 1, type: 'click' } });
  await delay(60);
  assert.deepEqual(d.clicks, [1, 1]);
  b.ws.close();
  await delay(80);
  const time = d.time,
    battle = s.time;
  await delay(100);
  assert.equal(d.time, time);
  assert.equal(s.time, battle);
  const c = await f.client();
  c.send(hello('resume', { code: host.code, token: guest.token }));
  const resumed = await c.wait('joined');
  assert.equal(resumed.duelSeq, 1);
  assert.equal(s.bladeDuel, d);
  assert(room.seats[1].paused);
  c.send({ type: 'pause', paused: false });
  await delay(100);
  assert(d.time > time);
  c.send({ type: 'duel-action', duelId: d.id, input: { seq: resumed.duelSeq + 1, type: 'click' } });
  await delay(60);
  assert.deepEqual(d.clicks, [1, 2]);
  c.send({ type: 'leave' });
  await a.wait('state', (m) => m.room.match?.stage === 'ended');
  assert.equal(s.bladeDuel, null);
});

test('guest director gets a scoreboard and one advisory vote per stage', async (t) => {
  const f = await fixture(t),
    host = await f.client(),
    guest = await f.client();
  host.send({ type: 'host-arena' });
  const { code } = await host.wait('invite');
  guest.send({ type: 'watch-arena', code });
  await host.wait('joined');
  const players = [
    { name: 'One', hp: 90, section: 5 },
    { name: 'Two', hp: 30, section: 9 },
  ];
  host.send({ type: 'board', stage: 3, players });
  assert.deepEqual((await guest.wait('board')).players, players);
  guest.send({ type: 'vote', stage: 3, section: 5, kind: 'shield' });
  assert.equal((await host.wait('vote')).kind, 'shield');
  guest.send({ type: 'vote', stage: 3, section: 4, kind: 'acid' });
  host.send({ type: 'board', stage: 4, players });
  await guest.wait('board', (m) => m.stage === 4);
  guest.send({ type: 'vote', stage: 4, section: 7, kind: 'bacta' });
  await host.wait('vote', (m) => m.stage === 4);
  assert.deepEqual(
    host.messages.filter((m) => m.type === 'vote').map((m) => m.kind),
    ['shield', 'bacta']
  );
});
