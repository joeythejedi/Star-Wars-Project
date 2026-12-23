import { randomBytes } from 'node:crypto';

// The host owns the simulation. Relay a limited scoreboard to one guest and
// accept only a vote for one of the three predefined section events.
export function directorRooms(send, maxRooms) {
  const rooms = new Map();
  function receive(ws, m) {
    if (!ws.director) {
      const hosting = m.type === 'host-arena';
      if (hosting && rooms.size >= maxRooms) return ws.close(1013, 'All director rooms are busy');
      const code = hosting ? randomBytes(12).toString('hex') : m.code;
      const room = hosting ? { code, host: ws } : rooms.get(code);
      if (!room || room.guest) return ws.close(1008, 'Room unavailable');
      ws.director = room;
      if (hosting) {
        rooms.set(code, room);
        send(ws, { type: 'invite', code });
      } else {
        room.guest = ws;
        send(room.host, { type: 'joined' });
        if (room.board) send(ws, room.board);
      }
      return;
    }
    const room = ws.director;
    if (
      ws === room.host &&
      m.type === 'board' &&
      Number.isSafeInteger(m.stage) &&
      Array.isArray(m.players)
    ) {
      room.board = {
        type: 'board',
        stage: m.stage,
        news: String(m.news || '').slice(0, 200),
        players: m.players
          .slice(0, 24)
          .map((t) => ({
            name: String(t.name).slice(0, 48),
            hp: Number(t.hp),
            section: Number(t.section),
          })),
      };
      send(room.guest, room.board);
    } else if (
      ws === room.guest &&
      m.type === 'vote' &&
      room.board &&
      m.stage === room.board.stage &&
      Number.isInteger(m.section) &&
      m.section >= 1 &&
      m.section <= 9 &&
      ['acid', 'shield', 'bacta'].includes(m.kind) &&
      room.voted !== m.stage
    ) {
      room.voted = m.stage;
      send(room.host, { type: 'vote', kind: m.kind, section: m.section, stage: m.stage });
    }
  }
  function leave(ws) {
    const room = ws.director;
    if (!room) return;
    if (room.host === ws) {
      rooms.delete(room.code);
      room.guest?.close(1000, 'The host ended the room');
    } else {
      room.guest = null;
      send(room.host, { type: 'left' });
    }
  }
  return { receive, leave };
}
