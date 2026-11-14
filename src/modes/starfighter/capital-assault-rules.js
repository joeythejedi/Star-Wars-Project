// Shared authoritative geometry for the playable hangar and reactor chamber.
export const capitalAssault = Object.freeze({
  opening: 2.5,
  exposed: 28,
  evacuation: 12,
  shields: 650,
  hull: 2400,
  windowFraction: 0.35,
  mouth: 100,
  core: -45,
});
export const capitalLocal = (c, p) => ({ x: p.x - c.x, y: p.y - c.y, z: (p.z - c.z) * c.inward });
export const capitalPoint = (c, x, y, z) => ({ x: c.x + x, y: c.y + y, z: c.z + z * c.inward });
export const capitalDoorOpen = (c) => !c.dead && ['exposed', 'evacuate'].includes(c.phase);
export function insideCapital(c, p, padding = 0) {
  const q = capitalLocal(c, p);
  return (
    Math.abs(q.x) < 20 - padding &&
    Math.abs(q.y) < 14 - padding &&
    q.z > -80 + padding &&
    q.z < 100 - padding
  );
}
export function capitalWallBoxes(c) {
  const pieces = [
    [-80, -5, -25, 40, 20, 150],
    [80, -5, -25, 40, 20, 150],
    [0, 47, -35, 36, 24, 38],
    [-40, 0, 0, 40, 70, 200],
    [40, 0, 0, 40, 70, 200],
    [0, -24.5, 0, 40, 21, 200],
    [0, 24.5, 0, 40, 21, 200],
    [0, 0, -90, 40, 28, 20],
  ];
  if (!capitalDoorOpen(c)) pieces.push([0, 0, 97, 40, 28, 6]);
  return pieces.map(([x, y, z, w, h, d]) => ({
    ...capitalPoint(c, x, y, z),
    w: w / 2,
    h: h / 2,
    d: d / 2,
  }));
}
export function capitalCore(c) {
  return {
    id: 'core-' + c.id,
    capital: c.id,
    owner: c.owner,
    kind: 'core',
    ...capitalPoint(c, 0, 0, capitalAssault.core),
    radius: 8,
    hp: c.hp,
    maxHp: c.maxHp,
    shield: 0,
    dead: c.dead,
  };
}
export function advanceCapital(c, dt, onSeal) {
  if (c.dead || c.phase === 'shield') return;
  c.phaseTime = Math.max(0, c.phaseTime - dt);
  if (c.phaseTime > 1e-8) return;
  if (c.phase === 'opening') {
    c.phase = 'exposed';
    c.phaseTime = capitalAssault.exposed;
    c.windowDamage = 0;
  } else if (c.phase === 'exposed') {
    c.phase = 'evacuate';
    c.phaseTime = capitalAssault.evacuation;
  } else if (c.phase === 'evacuate') {
    onSeal?.(c);
    c.phase = 'shield';
    c.phaseTime = 0;
    c.shield = c.maxShield;
  }
}
