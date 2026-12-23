import { directorRooms } from './director-rooms.js';
import { spaceCraft } from '../starfighter/space-content.js';
import { randomBytes } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { onlineProtocol, onlineHeroes, onlineConfig } from './online-rules.js';
import {
  createOnlineMatch,
  onlineInput,
  onlineBladeDuelAction,
  stepOnlineMatch,
  onlineSnapshot,
  clearOnlineInputs,
  chooseOnlinePerk,
} from './online-simulation.js';
export function attachOnlineServer(
  server,
  {
    maxRooms = 16,
    graceMs = 30000,
    allowedOrigins = (
      process.env.ONLINE_ORIGINS ||
      [
        'https://joeythejedi.github.io',
        process.env.RENDER_EXTERNAL_URL || 'https://star-wars-project-g1qf.onrender.com',
      ].join(',')
    )
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    now = Date.now,
  } = {}
) {
  const rooms = new Map(),
    connections = new Set(),
    ipAttempts = new Map();
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false });
  const send = (ws, data) => {
    if (ws?.readyState === WebSocket.OPEN) {
      if (ws.bufferedAmount > 262144) {
        ws.close(1013, 'Connection too slow');
        return;
      }
      ws.send(JSON.stringify(data));
    }
  };
  const directors = directorRooms(send, maxRooms);
  const failure = (ws, message) => send(ws, { type: 'error', message });
  const paused = (room) => room.seats.some((p) => !p?.ws || p.paused);
  function view(room) {
    return {
      code: room.code,
      host: room.host,
      config: room.config,
      matchId: room.matchId || 0,
      players: room.seats.filter(Boolean).map((p) => ({
        id: p.id,
        name: p.name,
        hero: p.hero,
        craft: p.craft || 'interceptor',
        ready: p.ready,
        connected: !!p.ws,
        paused: p.paused,
        rematch: p.rematch,
      })),
      paused: !!room.sim && room.sim.stage !== 'ended' && paused(room),
      reconnectSeconds: Math.max(
        0,
        ...room.seats
          .filter((p) => p && !p.ws)
          .map((p) => Math.ceil((graceMs - (now() - p.disconnectedAt)) / 1000))
      ),
      match: room.sim ? onlineSnapshot(room.sim) : null,
    };
  }
  function broadcast(room) {
    const state = { type: 'state', room: view(room) };
    for (const p of room.seats) send(p?.ws, state);
  }
  function removeSeat(room, seat) {
    if (!room || !seat) return;
    seat.ws = null;
    room.seats[room.seats.indexOf(seat)] = null;
    if (room.sim) {
      room.sim.bladeDuel = null;
      room.sim.stage = 'ended';
      room.sim.reason = 'Your teammate or opponent left the room';
      clearOnlineInputs(room.sim);
    }
    const remaining = room.seats.find(Boolean);
    if (!remaining) rooms.delete(room.code);
    else {
      room.host = remaining.id;
      broadcast(room);
    }
  }
  function credentials(ws, room, seat) {
    const player = room.sim?.players.find((p) => p.id === seat.id);
    const duel = room.sim?.bladeDuel;
    const duelSeat = duel?.fighters.findIndex((f) => f.id === seat.id) ?? -1;
    send(ws, {
      type: 'joined',
      code: room.code,
      id: seat.id,
      token: seat.token,
      protocol: onlineProtocol,
      inputSeq: player?.input.seq ?? 0,
      duelSeq: duelSeat >= 0 ? duel._inputs[duelSeat].seq : 0,
      actions: player?.actions || { jump: 0, ability: 0, dodge: 0, reload: 0 },
    });
    broadcast(room);
  }
  function detach(ws) {
    connections.delete(ws);
    directors.leave(ws);
    if (!ws.room) return;
    const seat = ws.room.seats.find((p) => p?.ws === ws);
    if (seat) {
      seat.ws = null;
      seat.paused = true;
      seat.disconnectedAt = now();
      if (ws.room.sim) clearOnlineInputs(ws.room.sim);
      broadcast(ws.room);
    }
  }
  function start(room) {
    room.matchId = (room.matchId || 0) + 1;
    room.sim = createOnlineMatch(room.config, room.seats);
    for (const p of room.seats) {
      p.rematch = false;
      p.paused = false;
    }
    broadcast(room);
  }
  const upgrade = (req, socket, head) => {
    let url;
    try {
      url = new URL(req.url, 'http://localhost');
    } catch {
      socket.destroy();
      return;
    }
    if (url.pathname !== '/online-socket') {
      socket.destroy();
      return;
    }
    const origin = req.headers.origin;
    let same = false;
    try {
      same = new URL(origin).host === req.headers.host;
    } catch {}
    if (origin && !same && !allowedOrigins.includes(origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    const ip = req.socket.remoteAddress;
    const stamp = now(),
      old = ipAttempts.get(ip),
      limit = old && stamp - old.at < 60000 ? old : { at: stamp, count: 0 };
    limit.count++;
    ipAttempts.set(ip, limit);
    if (connections.size >= 64 || limit.count > 80) {
      socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  };
  server.on('upgrade', upgrade);
  wss.on('connection', (ws) => {
    connections.add(ws);
    ws.created = now();
    ws.rate = { at: now(), count: 0 };
    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });
    ws.on('error', () => {});
    ws.on('close', () => detach(ws));
    ws.on('message', (data) => {
      try {
        if (now() - ws.rate.at > 1000) ws.rate = { at: now(), count: 0 };
        if (++ws.rate.count > 90) {
          ws.close(1008, 'Too many messages');
          return;
        }
        const m = JSON.parse(data.toString());
        if (!m || typeof m !== 'object') return;
        if (ws.director || (!ws.room && ['host-arena', 'watch-arena'].includes(m.type)))
          return directors.receive(ws, m);
        if (m.type === 'ping') {
          send(ws, { type: 'pong', at: m.at });
          return;
        }
        if (!ws.room) {
          if (m.protocol !== onlineProtocol) {
            failure(
              ws,
              'Game version mismatch. Reload both laptops after the game server updates.'
            );
            return;
          }
          if (!['create', 'join', 'resume'].includes(m.type)) {
            failure(ws, 'Create or join a room first.');
            return;
          }
          let room = rooms.get(
            String(m.code || '')
              .toUpperCase()
              .replace(/\s/g, '')
          );
          if (m.type === 'resume') {
            const seat = room?.seats.find(
              (p) => p && typeof m.token === 'string' && p.token === m.token
            );
            if (!seat || seat.ws || now() - seat.disconnectedAt > graceMs) {
              failure(ws, 'This session expired or is already connected. Join a new room.');
              return;
            }
            seat.ws = ws;
            seat.paused = true;
            ws.room = room;
            credentials(ws, room, seat);
            return;
          }
          if (m.type === 'create') {
            if (rooms.size >= maxRooms) {
              failure(ws, 'The free server is full. Try again shortly.');
              return;
            }
            let code;
            do {
              code = randomBytes(5).toString('hex').slice(0, 8).toUpperCase();
            } while (rooms.has(code));
            room = {
              code,
              host: 'p1',
              config: onlineConfig(m.config),
              seats: [null, null],
              sim: null,
              created: now(),
            };
            rooms.set(code, room);
          }
          if (!room) {
            failure(ws, 'Room not found. Check the code and server address.');
            return;
          }
          if (room.sim || room.seats.filter(Boolean).length === 2) {
            failure(
              ws,
              room.sim ? 'This match has already started.' : 'This room already has two players.'
            );
            return;
          }
          const index = room.seats.findIndex((p) => !p),
            seat = {
              id: 'p' + (index + 1),
              token: randomBytes(24).toString('hex'),
              name:
                typeof m.name === 'string'
                  ? m.name
                      .replace(/[\u0000-\u001f\u007f]/g, '')
                      .trim()
                      .slice(0, 20) || 'Player ' + (index + 1)
                  : 'Player ' + (index + 1),
              hero: onlineHeroes.includes(m.hero) ? m.hero : 'anakin',
              ready: false,
              paused: false,
              rematch: false,
              ws,
              disconnectedAt: 0,
            };
          room.seats[index] = seat;
          ws.room = room;
          credentials(ws, room, seat);
          return;
        }
        const room = ws.room,
          seat = room.seats.find((p) => p?.ws === ws);
        if (!seat) return;
        if (m.type === 'leave') {
          removeSeat(room, seat);
          ws.room = null;
          send(ws, { type: 'left' });
          return;
        }
        if (m.type === 'pause' && room.sim && room.sim.stage !== 'ended') {
          seat.paused = m.paused === true;
          clearOnlineInputs(room.sim);
          broadcast(room);
          return;
        }
        if (m.type === 'duel-action' && room.sim && !paused(room)) {
          onlineBladeDuelAction(room.sim, seat.id, m.duelId, m.input);
          return;
        }
        if (m.type === 'input' && room.sim && !paused(room)) {
          onlineInput(room.sim, seat.id, m.input);
          return;
        }
        if (m.type === 'perk' && room.sim) {
          chooseOnlinePerk(room.sim, seat.id, m.perk);
          return;
        }
        if (m.type === 'rematch' && room.sim?.stage === 'ended' && room.seats.every((p) => p?.ws)) {
          seat.rematch = true;
          if (room.seats.every((p) => p.rematch)) start(room);
          else broadcast(room);
          return;
        }
        if (m.type === 'lobby' && room.host === seat.id && room.sim?.stage === 'ended') {
          room.sim = null;
          for (const p of room.seats.filter(Boolean)) {
            p.ready = p.paused = p.rematch = false;
          }
          broadcast(room);
          return;
        }
        if (room.sim) return;
        if (['config', 'hero', 'ready'].includes(m.type) && !room.seats.every((p) => p?.ws)) {
          failure(ws, 'Wait for both players to join before choosing heroes, mode or Ready.');
          return;
        }
        if (m.type === 'config' && room.host === seat.id) {
          room.config = onlineConfig(m.config);
          for (const p of room.seats.filter(Boolean)) p.ready = false;
        }
        if (m.type === 'hero' && onlineHeroes.includes(m.hero)) {
          seat.hero = m.hero;
          if (Object.hasOwn(spaceCraft, m.craft)) seat.craft = m.craft;
          seat.ready = false;
        }
        if (m.type === 'ready') seat.ready = m.ready === true;
        if (m.type === 'start') {
          if (room.host !== seat.id) {
            failure(ws, 'Only the room creator can start.');
            return;
          }
          if (!room.seats.every((p) => p?.ws && p.ready)) {
            failure(ws, 'Both players must join and be ready.');
            return;
          }
          start(room);
          return;
        }
        broadcast(room);
      } catch {
        failure(ws, 'Invalid room message.');
      }
    });
    send(ws, { type: 'welcome', protocol: onlineProtocol });
  });
  let last = now(),
    snap = 0,
    heartbeat = 0;
  const timer = setInterval(() => {
    const stamp = now(),
      dt = Math.min(0.05, Math.max(0, (stamp - last) / 1000));
    last = stamp;
    snap++;
    heartbeat++;
    for (const room of rooms.values()) {
      for (const seat of [...room.seats])
        if (seat && !seat.ws && stamp - seat.disconnectedAt > graceMs) removeSeat(room, seat);
      if (!rooms.has(room.code)) continue;
      if (room.sim && !paused(room)) stepOnlineMatch(room.sim, dt);
      if (snap % 2 === 0 && room.sim) broadcast(room);
      if (stamp - room.created > 6 * 60 * 60 * 1000) {
        for (const p of room.seats) p?.ws?.close(1000, 'Room time limit reached');
        rooms.delete(room.code);
      }
    }
    if (heartbeat >= 200) {
      heartbeat = 0;
      for (const ws of connections) {
        if (!ws.room && !ws.director && stamp - ws.created > 15000) {
          ws.close(1008, 'Join timeout');
          continue;
        }
        if (!ws.isAlive) {
          ws.terminate();
          continue;
        }
        ws.isAlive = false;
        ws.ping();
      }
      for (const [ip, v] of ipAttempts) if (stamp - v.at > 60000) ipAttempts.delete(ip);
    }
  }, 50);
  timer.unref();
  return {
    rooms,
    close() {
      clearInterval(timer);
      server.off('upgrade', upgrade);
      for (const ws of connections) ws.terminate();
      wss.close();
    },
    status: () => ({
      protocol: onlineProtocol,
      enabled: true,
      directorRooms: true,
      rooms: rooms.size,
      maxRooms,
    }),
  };
}
