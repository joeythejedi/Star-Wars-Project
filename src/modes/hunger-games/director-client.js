const $ = (id) => document.getElementById(id);
function connect(message, receive, closed) {
  const origin = location.hostname.endsWith('github.io')
    ? 'https://star-wars-project-g1qf.onrender.com'
    : location.origin;
  const socket = new WebSocket(origin.replace(/^http/, 'ws') + '/online-socket');
  socket.onopen = () => socket.send(JSON.stringify(message));
  socket.onmessage = (event) => receive(JSON.parse(event.data));
  socket.onclose = (event) => closed(event.reason || 'Room offline. Check the game server.');
  return socket;
}
const labels = { acid: 'Acid rain', shield: 'Shield beacon', bacta: 'Bacta spray' };
export function hostDirector(board, review) {
  const control = $('host-room'),
    link = $('invite-room'),
    status = $('room-status'),
    vote = $('room-review');
  let socket, proposal;
  function publish() {
    if (socket?.readyState !== WebSocket.OPEN) return;
    const data = board();
    if (proposal?.stage !== data.stage) vote.hidden = true;
    socket.send(JSON.stringify({ type: 'board', ...data }));
  }
  control.onclick = () => {
    if (socket) {
      socket.close(1000, 'Room closed');
      return;
    }
    control.textContent = 'End room';
    status.textContent = 'Connecting…';
    socket = connect(
      { type: 'host-arena' },
      (msg) => {
        if (msg.type === 'invite') {
          link.hidden = false;
          link.value = new URL('arena-guest.html#' + msg.code, location.href).href;
          link.onclick = () => link.select();
          status.textContent = 'Send this link to your guest.';
          publish();
        } else if (msg.type === 'joined' || msg.type === 'left') {
          status.textContent = msg.type === 'joined' ? 'Guest connected.' : 'Guest left.';
        } else if (
          msg.type === 'vote' &&
          Object.hasOwn(labels, msg.kind) &&
          msg.stage === board().stage
        ) {
          proposal = msg;
          vote.textContent = 'Review ' + labels[msg.kind] + ' · Section ' + msg.section;
          vote.hidden = false;
        } else if (msg.type === 'error') {
          socket.close(1000, 'Room unavailable. Check the server version.');
        }
      },
      (reason) => {
        control.textContent = 'Open room';
        socket = null;
        link.hidden = vote.hidden = true;
        status.textContent = reason;
      }
    );
  };
  vote.onclick = () => {
    if (proposal.stage === board().stage && review(proposal)) vote.hidden = true;
  };
  return publish;
}
export function watchDirector() {
  const status = $('guest-status'),
    list = $('standings'),
    form = $('vote');
  let stage, voted;
  const socket = connect(
    { type: 'watch-arena', code: location.hash.slice(1) },
    (msg) => {
      if (msg.type !== 'board') return;
      stage = msg.stage;
      status.textContent = 'Stage ' + stage + ' · ' + msg.news;
      list.replaceChildren(
        ...msg.players.map((t) => {
          const line = document.createElement('p');
          line.textContent =
            t.name +
            ' · ' +
            (t.hp > 0 ? Math.ceil(t.hp) + ' HP · Section ' + t.section : 'Eliminated');
          return line;
        })
      );
      form.hidden = stage === voted || msg.players.filter((t) => t.hp > 0).length < 2;
    },
    (reason) => {
      status.textContent = reason;
      form.hidden = true;
    }
  );
  form.onsubmit = (e) => {
    e.preventDefault();
    if (socket.readyState !== WebSocket.OPEN || stage === voted) return;
    socket.send(
      JSON.stringify({
        type: 'vote',
        stage,
        kind: $('event').value,
        section: Number($('section').value),
      })
    );
    voted = stage;
    form.hidden = true;
  };
}
