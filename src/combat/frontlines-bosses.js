import { THREE, mesh } from '../world/geometry/frontlines-primitives.js';
export { storyBosses } from './enemy-catalog.js';
import { storyBosses } from './enemy-catalog.js';

const archiveCommanders = {
  'boss-imperial-artificer': ['boss-security', 'Imperial artificer', 880, 3.8, 14, '#b79b7d'],
  'boss-hungry-disciple': ['boss-maul', 'The unquiet disciple', 940, 4.1, 2.8, '#9988b8'],
  'boss-rotunda-infiltrator': ['boss-dooku', 'Rotunda infiltrator', 880, 4.5, 2.8, '#91becb'],
  'boss-relic-thief': ['boss-obiwan', 'The false curator', 850, 4.3, 2.8, '#b8ac82'],
  'boss-outpost-usurper': ['boss-sidious', 'Outpost usurper', 880, 4, 13, '#bd829e'],
  'boss-citadel-mutineer': ['boss-maul', 'Citadel mutineer commander', 1020, 4.2, 2.8, '#b28d92'],
  'boss-cloister-inquisitor': ['boss-dooku', 'The false healer', 850, 4.6, 2.8, '#ca9caa'],
  'boss-tide-usurper': ['boss-obiwan', 'Sanctuary usurper', 820, 4.2, 2.8, '#91bdc9'],
  'boss-brotherhood-champion': ['boss-maul', 'Brotherhood champion', 980, 4.3, 2.8, '#b46c63'],
  'boss-academy-exile': ['boss-sidious', 'Renegade academy disciple', 860, 3.8, 13, '#ac84cb'],
  'boss-ven-zallow': ['boss-obiwan', 'Temple battlemaster Ven Zallow', 1050, 4.5, 2.8, '#b4deb3'],
  'boss-sith-inquisitor': ['boss-sidious', 'Enclave infiltrator', 900, 4, 14, '#b38be5'],
  'boss-sith-interdictor': ['boss-tactical', 'Transit interdictor', 1000, 3, 15, '#b88286'],
  'boss-forge-warrior': ['boss-maul', 'Forge warlord', 1100, 4.8, 2.8, '#ce8d68'],
  'boss-contract-assassin': ['boss-security', 'Rival contract droid', 980, 3.5, 13, '#c29863'],
  'boss-generator-duelist': ['boss-dooku', 'Generator saboteur', 950, 4.8, 2.8, '#c58b8b'],
  'boss-canal': ['boss-security', 'Canal escrow enforcer', 960, 2.9, 13, '#9dba94'],
  'boss-basalt': ['boss-tactical', 'Basalt repeater commandant', 920, 2.5, 18, '#a9b4c5'],
  'boss-observatory': ['boss-tactical', 'Storm-array coordinator', 970, 2.2, 20, '#a5c6ca'],
  'boss-relief': ['boss-security', 'Relief-canyon raider captain', 930, 3.1, 12, '#b8a58a'],
  'boss-breaker-foreman': ['boss-security', 'Breaker foreman', 1120, 2.4, 12, '#d39470'],
  'boss-relay-warden': ['boss-tactical', 'Relay warden', 1040, 2.6, 24, '#8bc9bd'],
  'boss-quarantine-sentinel': ['boss-tactical', 'Quarantine sentinel', 1000, 2.5, 22, '#88bd9a'],
  'boss-canopy-controller': [
    'boss-tactical',
    'Canopy interception controller',
    1000,
    2.6,
    23,
    '#cb6253',
  ],
  'boss-records-purge': ['boss-tactical', 'Archive purge controller', 980, 2.5, 22, '#72b8ef'],
  'boss-salvage': ['boss-tactical', 'Salvage enforcer', 980, 2.7, 24, '#a8d6bc'],
  'boss-delta-bunker': ['boss-tactical', 'Bunker commander', 1050, 2.4, 20, '#e8ba76'],
  'boss-siege-captain': ['boss-tactical', 'Republic siege captain', 1100, 3, 23, '#94c5e8'],
  'boss-rooftop': ['boss-tactical', 'Rooftop commander', 980, 3.4, 25, '#7dc9ef'],
  'boss-vault': ['boss-tactical', 'Signal-vault purge controller', 1020, 2.4, 18, '#8ebdb5'],
  'boss-pirate': ['boss-security', 'Quartermaster’s armored enforcer', 910, 3.3, 12, '#b5896e'],
  'boss-hunt': ['boss-security', 'Contract broker’s guard', 1030, 2.8, 13, '#a5b580'],
  'boss-dantooine': ['boss-tactical', 'Artillery coordinator DR-7', 880, 2.2, 20, '#ad92c9'],
  'boss-maridun': ['boss-tactical', 'Refuge occupation overseer', 820, 2.8, 16, '#bbab76'],
  'boss-moncala': ['boss-security', 'Pressure-lock enforcer', 1000, 2.7, 11, '#72adbb'],
  'boss-mygeeto': ['boss-tactical', 'Interchange commander KX-4', 980, 2.3, 19, '#b6cdd3'],
  'boss-catacombs': ['boss-security', 'Buried containment warden', 1050, 2.4, 10, '#a17d56'],
  'boss-annex': ['boss-tactical', 'Hijacked instructor TX-8', 850, 2.9, 15, '#9bc3d4'],
  'boss-basin': ['boss-tactical', 'Basin coordinator UT-3', 950, 2.4, 19, '#c49a62'],
  'boss-florrum': ['boss-security', 'Escrow broker’s enforcer', 900, 3.3, 13, '#be8058'],
};
for (const [id, [pattern, name, hp, speed, stopRange, colour]] of Object.entries(archiveCommanders))
  storyBosses[id] = { ...storyBosses[pattern], pattern, name, hp, speed, stopRange, colour };

for (const [id, hero] of [
  ['boss-cloister-inquisitor', 'depa'],
  ['boss-tide-usurper', 'quigon'],
  ['boss-brotherhood-champion', 'bane'],
  ['boss-academy-exile', 'traya'],
])
  Object.assign(storyBosses[id], { hero });
for (const [id, hero] of [
  ['boss-rotunda-infiltrator', 'sifodyas'],
  ['boss-relic-thief', 'jocasta'],
  ['boss-outpost-usurper', 'zannah'],
  ['boss-citadel-mutineer', 'marr'],
])
  Object.assign(storyBosses[id], { hero });
Object.assign(storyBosses['boss-imperial-artificer'], { hero: 'cody' });
Object.assign(storyBosses['boss-hungry-disciple'], { hero: 'traya' });
Object.assign(storyBosses['boss-ven-zallow'], { hero: 'quigon' });
Object.assign(storyBosses['boss-sith-inquisitor'], { hero: 'revan' });
Object.assign(storyBosses['boss-contract-assassin'], { hero: 'hk47' });
Object.assign(storyBosses['boss-forge-warrior'], { hero: 'malgus' });
Object.assign(storyBosses['boss-generator-duelist'], { hero: 'revan' });
export { bossTactics } from './enemy-catalog.js';
import { bossTactics } from './enemy-catalog.js';
for (const [id, c] of Object.entries(storyBosses))
  if (c.pattern) bossTactics[id] = bossTactics[c.pattern];
export function prepareBoss(enemy, id) {
  const c = storyBosses[id];
  if (c.pattern) {
    enemy.root.traverse((o) => {
      if (o.isMesh && o.material?.color && !o.material.emissive?.getHex()) {
        const old = o.material;
        o.material = old.clone();
        o.material.color.lerp(new THREE.Color(c.colour), 0.45);
      }
    });
  }
  Object.assign(enemy, {
    variant: id,
    hp: c.hp,
    maxHp: c.hp,
    variantSpeed: c.speed,
    stopRange: c.stopRange,
    fireRange: c.fireRange,
    objectiveBoss: true,
    castTime: 0,
    tacticClock: 3,
    phaseTwo: false,
    shield: 0,
    shieldDelay: 0,
    telegraph: 0,
    fallVelocity: 0,
    rolling: false,
    attackCycle: 0,
    recovery: 0,
    castLock: false,
    duelGuard: false,
    riposte: false,
    followUps: 0,
    reinforced: false,
  });
  return enemy;
}
function warning(api, position, radius, life, color = '#ffab66') {
  const ring = mesh(
    new THREE.TorusGeometry(radius, 0.15, 8, 80),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      toneMapped: false,
    }),
    api.scene,
    position.x,
    0.12,
    position.z
  );
  ring.rotation.x = Math.PI / 2;
  api.effects.push({ mesh: ring, life, max: life, size: 1, warning: true });
}
function beginCast(enemy, aim, api, kind, duration, radius) {
  enemy.castKind = kind;
  enemy.castTime = duration;
  enemy.castDuration = duration;
  enemy.castTarget = aim.clone();
  enemy.castTarget.y = 0;
  enemy.castOrigin = enemy.root.position.clone();
  if (kind === 'pounce')
    enemy.perch = api.perch ? api.perch(enemy.root.position) : enemy.root.position.clone();
  enemy.castLock = true;
  enemy.duelGuard = false;
  enemy.cooldown = duration + 1;
  warning(api, enemy.castTarget, radius, duration, kind === 'storm' ? '#c19eff' : '#ffab66');
}
export function bossAttack(enemy, origin, aim, api) {
  const id = storyBosses[enemy.variant]?.pattern || enemy.variant;
  if (!storyBosses[id]) return false;
  if (enemy.castTime > 0 || enemy.recovery > 0) return true;
  enemy.attackCycle++;
  const faster = enemy.phaseTwo ? 0.8 : 1;
  if (id === 'boss-grievous')
    beginCast(enemy, aim, api, enemy.attackCycle % 2 ? 'pounce' : 'spin', 1.6 * faster, 5);
  else if (id === 'boss-maul') {
    enemy.followUps = enemy.phaseTwo ? 2 : 1;
    beginCast(enemy, aim, api, 'sweep', 1.05 * faster, 3.8);
  } else if (id === 'boss-dooku') {
    beginCast(
      enemy,
      aim,
      api,
      enemy.riposte ? 'riposte' : enemy.attackCycle % 2 ? 'thrust' : 'lightning',
      enemy.riposte ? 0.65 : 1.2,
      3
    );
    enemy.riposte = false;
  } else if (id === 'boss-obiwan')
    beginCast(enemy, enemy.root.position, api, 'push', 1.2 * faster, 7);
  else if (id === 'boss-anakin')
    beginCast(enemy, aim, api, enemy.attackCycle % 2 ? 'pull' : 'overhead', 1.2 * faster, 3.6);
  else if (id === 'boss-sidious') {
    enemy.followUps = 2;
    beginCast(enemy, aim, api, 'storm', 1.2 * faster, 3.1);
  } else if (id === 'boss-security')
    beginCast(enemy, aim, api, enemy.attackCycle % 2 ? 'mines' : 'burst', 1.25, 3.5);
  else beginCast(enemy, aim, api, 'burst', 1.1, 3.2);
  return true;
}
function lightning(enemy, api, target) {
  const origin = enemy.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
  const end = target.clone();
  end.y = 1.3;
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([origin, end]),
    new THREE.LineBasicMaterial({ color: '#c9b6ff', transparent: true, opacity: 1 })
  );
  api.scene.add(line);
  api.effects.push({ mesh: line, life: 0.25, max: 0.25, size: 1, fixed: true });
  if (api.player.distanceTo(target) < 3.1 && api.lineOfSight(origin, end))
    api.harm(enemy.phaseTwo ? 33 : 25, enemy.root.position);
}
export function stepBoss(enemy, dt, api) {
  const id = storyBosses[enemy.variant]?.pattern || enemy.variant;
  if (!storyBosses[id]) return;
  enemy.recovery = Math.max(0, enemy.recovery - dt);
  enemy.castLock = enemy.castTime > 0 || enemy.recovery > 0;
  enemy.duelGuard = ['boss-dooku', 'boss-obiwan'].includes(id) && !enemy.castLock;
  if (!enemy.phaseTwo && enemy.hp < enemy.maxHp * 0.5) {
    enemy.phaseTwo = true;
    api.pulse(enemy.root.position.clone(), '#f2b675', 5);
    if (id === 'boss-tactical' && !enemy.reinforced) {
      enemy.reinforced = true;
      for (const [i, kind] of ['repair', 'commander'].entries())
        api.spawn(enemy.root.position.x + (i ? 4 : -4), enemy.root.position.z + 4, kind);
    }
  }
  if (enemy.riposte && enemy.castTime <= 0 && enemy.recovery <= 0) enemy.cooldown = 0;
  if (enemy.castTime <= 0) return;
  enemy.castTime = Math.max(0, enemy.castTime - dt);
  const progress = 1 - enemy.castTime / enemy.castDuration;
  enemy.climbing = enemy.castKind === 'pounce' && progress < 0.55;
  if (enemy.castKind === 'pounce') {
    if (progress < 0.35) {
      const delta = enemy.perch.clone().sub(enemy.root.position);
      delta.y = 0;
      api.move(enemy.root, delta.x * Math.min(1, dt * 8), delta.z * Math.min(1, dt * 8));
    }
    enemy.root.position.y = Math.sin(progress * Math.PI) * 4.5;
    if (progress > 0.55) {
      const delta = enemy.castTarget.clone().sub(enemy.root.position);
      delta.y = 0;
      api.move(enemy.root, delta.x * Math.min(1, dt * 8), delta.z * Math.min(1, dt * 8));
    }
  }
  if (id === 'boss-grievous') enemy.defending = enemy.castKind === 'spin';
  if (enemy.castTime > 0) return;
  enemy.climbing = false;
  if (enemy.castKind === 'pounce' && api.safeLanding)
    enemy.root.position.copy(api.safeLanding(enemy.root.position));
  enemy.root.position.y = 0;
  const kind = enemy.castKind,
    origin = enemy.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
  if (kind === 'pounce' || kind === 'spin') {
    api.pulse(enemy.root.position.clone(), '#edb278', 5);
    if (api.player.distanceTo(enemy.root.position) < 5)
      api.harm(enemy.phaseTwo ? 38 : 28, enemy.root.position, true);
  } else if (['sweep', 'thrust', 'riposte', 'overhead'].includes(kind)) {
    const delta = enemy.castTarget.clone().sub(enemy.root.position);
    delta.y = 0;
    const length = Math.min(kind === 'sweep' ? 8 : 6, delta.length());
    delta.normalize();
    for (let i = 0; i < 12; i++)
      api.move(enemy.root, (delta.x * length) / 12, (delta.z * length) / 12);
    if (
      api.player.distanceTo(enemy.root.position) < (kind === 'overhead' ? 3.8 : 3.3) &&
      api.lineOfSight(origin, api.player.clone().add(new THREE.Vector3(0, 1.3, 0)))
    )
      api.harm(enemy.phaseTwo ? 34 : 24, enemy.root.position, kind === 'overhead');
  } else if (kind === 'push') {
    if (api.player.distanceTo(enemy.root.position) < 7) {
      api.displacePlayer(enemy.root.position, -9);
      api.harm(18, enemy.root.position, true);
    }
    api.pulse(enemy.root.position.clone(), '#a7d8ff', 7);
  } else if (kind === 'pull') {
    if (
      api.player.distanceTo(enemy.root.position) < 18 &&
      api.lineOfSight(origin, api.player.clone().add(new THREE.Vector3(0, 1.3, 0)))
    )
      api.displacePlayer(
        enemy.root.position,
        Math.min(6, Math.max(0, api.player.distanceTo(enemy.root.position) - 3))
      );
  } else if (kind === 'lightning' || kind === 'storm') lightning(enemy, api, enemy.castTarget);
  else if (kind === 'mines') {
    if (api.player.distanceTo(enemy.castTarget) < 3.5) api.harm(30, enemy.castTarget, true);
    api.pulse(enemy.castTarget, '#ff8e55', 4);
  } else
    for (const dx of [-1, 0, 1]) {
      const target = enemy.castTarget.clone();
      target.x += dx;
      target.y = 1.3;
      api.fire(origin, target, false, enemy.phaseTwo ? 15 : 11);
    }
  if (enemy.followUps > 0) {
    enemy.followUps--;
    beginCast(
      enemy,
      api.player,
      api,
      kind === 'storm' ? 'storm' : 'sweep',
      kind === 'storm' ? 0.9 : 0.72,
      kind === 'storm' ? 3.1 : 3.8
    );
    return;
  }
  enemy.recovery = id === 'boss-dooku' ? 2.1 : id === 'boss-grievous' ? 1.7 : 1.2;
  enemy.cooldown = enemy.recovery + (enemy.phaseTwo ? 0.35 : 0.8);
  enemy.defending = false;
  enemy.castLock = true;
}
