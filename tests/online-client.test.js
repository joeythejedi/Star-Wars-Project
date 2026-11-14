import { onlineProtocol } from '../src/modes/online/online-rules.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { onlineEndpoint, createOnlineClient } from '../src/modes/online/online-client.js';
const storage = () => {
  const data = new Map();
  return {
    data,
    getItem: (k) => data.get(k) || null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
};
class Socket {
  static sockets = [];
  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.sent = [];
    Socket.sockets.push(this);
  }
  send(data) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    this.readyState = 3;
    this.onclose?.();
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  message(m) {
    this.onmessage?.({ data: JSON.stringify(m) });
  }
}
test('online endpoints require secure remote servers, preserve localhost development and reject credentials', () => {
  assert.equal(
    onlineEndpoint('https://star-wars-project-g1qf.onrender.com/online.html'),
    'https://star-wars-project-g1qf.onrender.com'
  );
  assert.equal(onlineEndpoint('http://localhost:3100'), 'http://localhost:3100');
  for (const url of ['ws://example.com', 'http://example.com', 'https://name:password@example.com'])
    assert.throws(() => onlineEndpoint(url));
});
test('client stores only its private session, restores action/sequence baselines and removes credentials on leave', () => {
  const store = storage();
  store.data.set('outer-rim-fleet-v1', 'story');
  let joined,
    left = 0;
  const c = createOnlineClient({
    storage: store,
    WebSocketClass: Socket,
    onJoined: (s) => (joined = s),
    onLeft: () => left++,
  });
  c.connect('http://localhost:3100', { type: 'create', name: 'Joey' });
  const ws = Socket.sockets.at(-1);
  assert.equal(ws.url, 'ws://localhost:3100/online-socket');
  ws.open();
  assert.equal(ws.sent[0].protocol, onlineProtocol);
  ws.message({
    type: 'joined',
    code: '0123ABCD',
    id: 'p2',
    token: 'private-token',
    inputSeq: 55,
    duelSeq: 12,
    actions: { ability: 7, jump: 3, dodge: 2, reload: 1 },
  });
  assert.equal(joined.inputSeq, 55);
  assert.equal(joined.duelSeq, 12);
  assert.equal(joined.actions.ability, 7);
  assert(store.getItem('outer-rim-online-session-v1').includes('private-token'));
  c.leave();
  assert.equal(store.getItem('outer-rim-online-session-v1'), null);
  assert.equal(store.getItem('outer-rim-fleet-v1'), 'story');
  assert.equal(left, 1);
  c.dispose();
});
test('expired resume errors clear credentials and do not keep retrying a dead room', () => {
  const store = storage();
  store.setItem(
    'outer-rim-online-session-v1',
    JSON.stringify({
      endpoint: 'https://example.com',
      token: 'old',
      code: '0123ABCD',
      at: Date.now(),
    })
  );
  let left = 0;
  const c = createOnlineClient({ storage: store, WebSocketClass: Socket, onLeft: () => left++ });
  c.reconnect();
  const ws = Socket.sockets.at(-1);
  ws.open();
  assert.equal(ws.sent[0].type, 'resume');
  ws.message({ type: 'error', message: 'Expired' });
  assert.equal(c.session, null);
  assert.equal(left, 1);
  assert.equal(store.getItem('outer-rim-online-session-v1'), null);
  c.dispose();
});
