import { THREE, box, material, mesh } from '../../world/geometry/frontlines-primitives.js';
export function setVizslaWeapon(actor, blaster) {
  if (actor.kind !== 'vizsla') return;
  if (!actor.darksaber) {
    actor.darksaber = actor.weapon;
    actor.darksaberBlade = actor.blade;
    const gun = new THREE.Group();
    actor.elbows[1].add(gun);
    gun.position.set(0, -0.35, -0.06);
    box(gun, material('#26313c', { metalness: 0.7 }), [0.14, 0.18, 0.48], [0, 0, -0.16]);
    box(gun, material('#73828d'), [0.07, 0.07, 0.35], [0, 0.04, -0.45]);
    box(gun, material('#18232b'), [0.1, 0.25, 0.12], [0, -0.14, 0.02]);
    const flash = mesh(
      new THREE.ConeGeometry(0.09, 0.25, 6),
      new THREE.MeshBasicMaterial({ color: '#83ceff' }),
      gun,
      0,
      0.04,
      -0.66
    );
    flash.rotation.x = -Math.PI / 2;
    flash.name = 'vizsla-muzzle';
    flash.visible = false;
    actor.vizslaBlaster = gun;
  }
  actor.blasterMode = !!blaster;
  actor.darksaber.visible = !blaster;
  actor.vizslaBlaster.visible = !!blaster;
  actor.weapon = blaster ? actor.vizslaBlaster : actor.darksaber;
  actor.blade = blaster ? null : actor.darksaberBlade;
  actor.isForce = !blaster;
}
