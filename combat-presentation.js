import { abilityReadout } from './ability-readout.js';
import { THREE } from './frontlines-primitives.js';
import { enemyNames } from './frontlines-content.js';

// Presentation owns no combat rules. Hits and resource values come from the battle.
export function createCombatPresentation(scene, camera, staticMeshes) {
  const $ = (id) => document.getElementById(id),
    ray = new THREE.Raycaster(),
    centre = new THREE.Vector3(),
    flashes = new Map(),
    ribbons = [];
  let targetDelay = 0,
    markerTime = 0,
    owner = null;

  function hit(enemy, shielded = false) {
    markerTime = enemy.dead ? 0.32 : 0.16;
    $('hit-confirm').dataset.kind = enemy.dead ? 'defeat' : shielded ? 'shield' : 'hit';
    $('hit-confirm').textContent = '';
    enemy.root.traverse((object) => {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (!material?.emissive || material.transparent) continue;
        if (!flashes.has(material))
          flashes.set(material, {
            color: material.emissive.clone(),
            intensity: material.emissiveIntensity,
            remaining: 0,
          });
        flashes.get(material).remaining = 0.09;
        material.emissive.set(shielded ? '#4288ff' : '#ffc78a');
        material.emissiveIntensity = 0.8;
      }
    });
  }

  function reset() {
    for (const [material, original] of flashes) {
      material.emissive.copy(original.color);
      material.emissiveIntensity = original.intensity;
    }
    flashes.clear();
    clearRibbons();
    owner = null;
    markerTime = targetDelay = 0;
    $('target-readout').hidden = true;
    $('hit-confirm').style.opacity = '0';
  }

  function clearRibbons() {
    for (const ribbon of ribbons) {
      scene.remove(ribbon.mesh);
      ribbon.mesh.geometry.dispose();
      ribbon.mesh.material.dispose();
    }
    ribbons.length = 0;
  }

  function addRibbon(weapon, start, end, color) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(144), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(144), 3));
    geometry.setDrawRange(0, 0);
    const surface = new THREE.MeshBasicMaterial({
      color,
      vertexColors: true,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.frustumCulled = false;
    scene.add(mesh);
    ribbons.push({ weapon, start, end, mesh, samples: [] });
  }

  function trails(actor, profile, active, dt) {
    if (owner !== actor) {
      clearRibbons();
      owner = actor;
      if (actor.blade) {
        for (const [i, weapon] of (
          actor.sabers || [actor.weapon, actor.offhand].filter(Boolean)
        ).entries())
          addRibbon(
            weapon,
            -0.28,
            actor.kind === 'sidious' ? -1.8 : -1.95,
            actor.sabers ? (i % 2 ? '#70e98f' : '#78bfff') : profile.color
          );
        if (actor.kind === 'maul' || actor.kind === 'savage')
          addRibbon(actor.weapon, 0.35, 2, profile.color);
      }
    }
    actor.root.updateMatrixWorld(true);
    for (const ribbon of ribbons) {
      for (const sample of ribbon.samples) sample.age += dt;
      ribbon.samples = ribbon.samples.filter((sample) => sample.age < 0.13);
      if (active && ribbon.weapon.visible) {
        const base = ribbon.weapon.localToWorld(new THREE.Vector3(0, 0, ribbon.start)),
          tip = ribbon.weapon.localToWorld(new THREE.Vector3(0, 0, ribbon.end)),
          previous = ribbon.samples.at(-1);
        if (!previous || previous.tip.distanceToSquared(tip) > 0.0009)
          ribbon.samples.push({ base, tip, age: 0 });
      }
      // Eight segments per blade keeps the effect bounded even at high refresh rates.
      if (ribbon.samples.length > 9) ribbon.samples.shift();
      const positions = ribbon.mesh.geometry.attributes.position,
        colors = ribbon.mesh.geometry.attributes.color;
      let vertex = 0;
      for (let i = 1; i < ribbon.samples.length; i++) {
        const a = ribbon.samples[i - 1],
          b = ribbon.samples[i];
        for (const [point, age] of [
          [a.base, a.age],
          [a.tip, a.age],
          [b.tip, b.age],
          [a.base, a.age],
          [b.tip, b.age],
          [b.base, b.age],
        ]) {
          positions.setXYZ(vertex, point.x, point.y, point.z);
          const fade = Math.max(0, 1 - age / 0.13);
          colors.setXYZ(vertex++, fade, fade, fade);
        }
      }
      positions.needsUpdate = colors.needsUpdate = true;
      ribbon.mesh.geometry.setDrawRange(0, vertex);
    }
  }

  function target(enemies, trackedHealth) {
    camera.updateMatrixWorld(true);
    ray.setFromCamera(new THREE.Vector2(0, 0), camera);
    let selected = null,
      nearest = 70;
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      centre.copy(enemy.root.position).y += enemy.kind === 'grievous' ? 1.7 : 1.25;
      const along = centre.clone().sub(ray.ray.origin).dot(ray.ray.direction);
      if (along > 0 && along < nearest && ray.ray.distanceSqToPoint(centre) < 1.25) {
        selected = enemy;
        nearest = along;
      }
    }
    if (selected) {
      ray.far = Math.max(0, nearest - 0.8);
      if (ray.intersectObjects(staticMeshes(), false).some((hit) => hit.distance > 0.2))
        selected = null;
      ray.far = Infinity;
    }
    $('target-readout').hidden = !selected;
    if (!selected) return;
    const tracked = trackedHealth(selected);
    $('target-health').hidden = tracked;
    $('target-name').textContent = tracked
      ? 'Guard / attack opening'
      : enemyNames[selected.variant || selected.kind] || 'Hostile';
    $('target-guard').hidden = !selected.maxGuard;
    $('target-guard').value = selected.guard ?? 100;
    $('target-health').value = Math.max(0, selected.hp / selected.maxHp);
    const intent =
      selected.shield > 0
        ? 'SHIELDED'
        : selected.guardBroken > 0
          ? 'GUARD BROKEN · STRIKE'
          : selected.meleeWindup > 0
            ? selected.attackTell || `${selected.strikeSide?.toUpperCase()} STAFF STRIKE`
            : selected.reloadClock > 0
              ? 'RELOADING · OPENING'
              : selected.unitOrder
                ? selected.unitOrder.label
                : selected.attackPrimed || selected.castTime > 0
                  ? 'ATTACK WIND-UP'
                  : selected.underFire > 0
                    ? 'SUPPRESSED'
                    : '';
    if (tracked && !intent && !selected.maxGuard) $('target-readout').hidden = true;
    $('target-shield').hidden = !intent;
    $('target-shield').textContent = intent;
    $('target-health').setAttribute('aria-label', `${Math.ceil(selected.hp)} health remaining`);
  }

  function update(
    dt,
    {
      actor,
      profile,
      enemies,
      attacking,
      reload,
      ammo,
      ability,
      abilityDuration = profile.cooldown,
      activeAbility = 0,
      energy,
      sprinting,
      trackedHealth = () => false,
    }
  ) {
    trails(actor, profile, attacking, dt);
    for (const [material, original] of flashes) {
      original.remaining -= dt;
      if (original.remaining <= 0) {
        material.emissive.copy(original.color);
        material.emissiveIntensity = original.intensity;
        flashes.delete(material);
      }
    }
    markerTime = Math.max(0, markerTime - dt);
    $('hit-confirm').style.opacity = String(Math.min(1, markerTime * 12));
    targetDelay -= dt;
    if (targetDelay <= 0) {
      target(enemies, trackedHealth);
      targetDelay = 0.08;
    }
    const blaster = !(profile.force || profile.melee),
      ready = ability <= 0 && energy >= profile.cost;
    $('weapon-readout').hidden = !blaster;
    const magazine = profile.magazine || 24;
    $('weapon-label').textContent =
      reload > 0 ? `RELOADING · ${reload.toFixed(1)}s` : `${ammo} / ${magazine} · R RELOAD`;
    $('weapon-progress').value = reload > 0 ? 1 - reload / 1.65 : ammo / magazine;
    $('weapon-readout').dataset.reloading = String(reload > 0);
    const abilityUI = abilityReadout({
      name: profile.ability,
      cooldown: ability,
      cooldownDuration: abilityDuration,
      energy,
      cost: profile.cost,
      active: activeAbility,
    });
    $('ability-label').textContent = [abilityUI.label, abilityUI.active]
      .filter(Boolean)
      .join(' · ');
    $('ability-state').textContent = abilityUI.state;
    $('ability-progress').value = abilityUI.progress;
    $('ability-readout').dataset.ready = String(abilityUI.ready);
    $('sprint-state').hidden = !sprinting;
  }
  return { hit, update, reset };
}
