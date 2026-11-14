import { useBossObject } from '../legacy/boss-arenas.js';
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function updateInteraction(s, input) {
  if (!input.interact) s.interactionLock = null;
  if (s.mountedTurret !== null) {
    s.interactionTarget = null;
    return;
  }
  if (input.interact && s.interactionLock) {
    s.interactionTarget = s.interactionLock;
    return;
  }
  const candidates = [];
  const add = (type, object, radius, label, point = object) => {
    if (!object) return;
    const d = distance(s, point);
    if (d < radius) candidates.push({ type, object, distance: d, label });
  };
  for (const t of s.turrets)
    if (!s.saber && !s.heldBarrel) add('turret', t, 55, 'Tap USE · mount cannon');
  for (const d of s.doors)
    if (!d.open)
      add('door', d, 90, 'Hold USE · open blast door', { x: d.x + d.w / 2, y: d.y + d.h / 2 });
  for (const m of s.medStations)
    if (!m.used && s.hp < s.maxHp) add('medical', m, 60, 'Tap USE · medical station');
  for (const n of s.intelCaches)
    if (!n.collected) add('intel', n, 55, 'Tap USE · recover intelligence');
  for (const t of s.terminals) if (!t.used) add('lights', t, 55, 'Tap USE · cut lighting');
  for (const b of s.sideBombs)
    if (!b.done && !b.exploded) add('bomb', b, 55, 'Hold USE · disarm bomb');
  for (const [i, r] of s.relays.entries())
    if (r.progress < 1 && (!s.setpiece?.ordered || i === 0 || s.relays[i - 1].progress >= 1))
      add(
        'relay',
        r,
        60,
        s.relays.some((r) => r.contested)
          ? 'Clear defenders before capturing'
          : 'Hold USE · mission control'
      );
  if (s.casualty && !s.casualty.rescued && !s.casualty.lost)
    add(
      'casualty',
      s.casualty,
      50,
      s.casualty.carried ? 'Tap USE · put trooper down' : 'Tap USE · carry wounded trooper'
    );
  if (s.relic && !s.relic.collected) add('fragment', s.relic, 45, 'Tap USE · archive fragment');
  if (s.conversation && !s.conversation.resolved)
    add('contact', s.conversation, 55, 'Tap USE · speak to local contact');
  for (const e of s.enemies)
    if (e.yielding && !e.dead) add('surrender', e, 80, 'Hold USE · secure surrender');
  if (s.courier && !s.courier.captured) add('courier', s.courier, 55, 'Tap USE · capture courier');
  if (s.console && s.console.segments < 3)
    add('console', s.console, 80, 'Tap USE · decrypt on the blue window');
  if (s.beacon && s.beacon.hp < s.beacon.maxHp)
    add('beacon', s.beacon, 85, 'Hold USE · repair beacon');
  for (const a of s.allies)
    if (a.hp > 0 && !a.safe)
      add(
        'escort',
        a,
        180,
        'Tap USE · ' + (s.follow ? 'ask allies to wait' : 'ask allies to follow')
      );
  for (const o of s.bossArena?.objects || [])
    if (!o.used) add('boss', o, 60, 'Tap USE · ' + s.bossArena.kind);
  s.interactionTarget = candidates.sort((a, b) => a.distance - b.distance)[0] || null;
  if (input.interact) {
    s.interactionLock = s.interactionTarget;
    if (!s.useHeld && s.interactionTarget?.type === 'boss')
      useBossObject(s, s.interactionTarget.object);
  }
}
export function isInteraction(s, type, object) {
  return s.interactionTarget?.type === type && (!object || s.interactionTarget.object === object);
}
export function drawInteraction(c, s) {
  const target = s.interactionTarget;
  if (!target) return;
  const p = target.object,
    x = p.w ? p.x + p.w / 2 : p.x,
    y = p.h ? p.y + p.h / 2 : p.y;
  c.save();
  c.strokeStyle = '#f4d8a4';
  c.lineWidth = 2;
  c.setLineDash([4, 4]);
  c.beginPath();
  c.arc(x, y, 26, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#07121ef2';
  c.fillRect(245, 514, 410, 31);
  c.strokeStyle = '#bba47777';
  c.strokeRect(245, 514, 410, 31);
  c.fillStyle = '#f0dbb1';
  c.font = '11px monospace';
  c.textAlign = 'center';
  c.fillText(target.label, 450, 534);
  c.restore();
}
