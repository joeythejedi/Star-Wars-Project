import { onlineProtocol } from './online-rules.js';
export function onlineEndpoint(value, base = globalThis.location?.href) {
  const u = new URL(value || base, base);
  if (u.username || u.password || !['http:', 'https:'].includes(u.protocol))
    throw Error('Use an https game server address.');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !local)
    throw Error('Online servers need HTTPS. Localhost is allowed for testing.');
  return u.origin;
}
export function createOnlineClient({
  onRoom = () => {},
  onJoined = () => {},
  onStatus = () => {},
  onError = () => {},
  onLeft = () => {},
  storage = globalThis.sessionStorage,
  WebSocketClass = globalThis.WebSocket,
} = {}) {
  let ws = null,
    endpoint = '',
    session = null,
    stopped = false,
    retry = null,
    heartbeat = null,
    retries = 0,
    disconnectedAt = 0,
    latency = 0,
    generation = 0;
  const save = () => {
    try {
      if (session) storage?.setItem('outer-rim-online-session-v1', JSON.stringify(session));
      else storage?.removeItem('outer-rim-online-session-v1');
    } catch {}
  };
  try {
    const saved = JSON.parse(storage?.getItem('outer-rim-online-session-v1') || 'null');
    if (
      saved &&
      typeof saved.token === 'string' &&
      /^[A-F0-9]{8}$/.test(saved.code) &&
      Date.now() - saved.at < 6 * 60 * 60 * 1000
    )
      session = saved;
  } catch {}
  function send(message) {
    if (ws?.readyState === 1) {
      ws.send(JSON.stringify(message));
      return true;
    }
    return false;
  }
  function open(payload) {
    const current = ++generation;
    clearTimeout(retry);
    clearInterval(heartbeat);
    stopped = false;
    if (ws) {
      ws.onclose = null;
      ws.close();
    }
    onStatus('Connecting… A sleeping free server may take a minute.');
    const u = new URL('/online-socket', endpoint);
    u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocketClass(u.href);
    const timeout = setTimeout(() => {
      if (current === generation && ws.readyState !== 1) ws.close();
    }, 75000);
    ws.onopen = () => {
      clearTimeout(timeout);
      if (current !== generation) return;
      send({ ...payload, protocol: onlineProtocol });
      heartbeat = setInterval(() => send({ type: 'ping', at: Date.now() }), 2000);
    };
    ws.onmessage = (event) => {
      if (current !== generation) return;
      let m;
      try {
        m = JSON.parse(event.data);
      } catch {
        return;
      }
      if (m.type === 'joined') {
        session = {
          endpoint,
          code: m.code,
          token: m.token,
          id: m.id,
          inputSeq: m.inputSeq,
          duelSeq: m.duelSeq,
          actions: m.actions,
          at: Date.now(),
        };
        save();
        retries = 0;
        disconnectedAt = 0;
        onStatus('Connected');
        onJoined(session);
      }
      if (m.type === 'state') onRoom(m.room);
      if (m.type === 'pong' && Number.isFinite(m.at)) latency = Math.max(0, Date.now() - m.at);
      if (m.type === 'error') {
        onError(m.message);
        if (payload.type === 'resume') {
          stopped = true;
          session = null;
          save();
          ws.close();
          onLeft();
        }
      }
      if (m.type === 'left') {
        session = null;
        save();
        stopped = true;
        ws.close();
        onLeft();
      }
    };
    ws.onerror = () => onStatus('Connection interrupted. Checking the server…');
    ws.onclose = () => {
      clearTimeout(timeout);
      clearInterval(heartbeat);
      if (current !== generation || stopped) return;
      if (session) {
        disconnectedAt ||= Date.now();
        if (Date.now() - disconnectedAt < 30000) {
          onStatus('Disconnected · match paused · reconnecting…');
          retry = setTimeout(
            () => open({ type: 'resume', code: session.code, token: session.token }),
            Math.min(4000, 500 * 2 ** retries++)
          );
          return;
        }
      }
      onError(
        'Could not connect. Check the server address, wake the free server in another tab, then try again.'
      );
      onLeft();
    };
  }
  return {
    get session() {
      return session;
    },
    get latency() {
      return latency;
    },
    get connected() {
      return ws?.readyState === 1;
    },
    send,
    connect(address, payload) {
      endpoint = onlineEndpoint(address);
      if (payload.type !== 'resume') {
        session = null;
        save();
      }
      open(payload);
    },
    reconnect() {
      if (!session) throw Error('No saved room to reconnect to.');
      endpoint = onlineEndpoint(session.endpoint);
      open({ type: 'resume', code: session.code, token: session.token });
    },
    leave() {
      stopped = true;
      clearTimeout(retry);
      clearInterval(heartbeat);
      send({ type: 'leave' });
      session = null;
      save();
      ws?.close();
      onLeft();
    },
    dispose() {
      stopped = true;
      generation++;
      clearTimeout(retry);
      clearInterval(heartbeat);
      ws?.close();
    },
  };
}
