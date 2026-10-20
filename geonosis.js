import { THREE, createWorld, material, mesh } from './geonosis-world.js';
import { createActor, animateActor } from './geonosis-actors.js';

const $ = (id) => document.getElementById(id);
const canvas = $('battlefield');
let world;
try {
  world = createWorld(canvas);
} catch (error) {
  $('error').hidden = false;
  $('briefing').hidden = true;
  console.error(error);
}
if (world) boot(world);

function boot({ renderer, scene, camera, obstacles, relays, uplink, extraction, dust }) {
  const keys = new Set(),
    enemies = [],
    bolts = [],
    effects = [];
  const raycaster = new THREE.Raycaster();
  $('quality').addEventListener('change', () => {
    const quality = $('quality').value;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, quality === 'high' ? 1.5 : quality === 'performance' ? 0.75 : 1)
    );
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = quality !== 'performance';
    scene.traverse((object) => {
      if (object.isMesh) object.material.needsUpdate = true;
    });
  });
  let hero = 'anakin',
    actor = createActor(hero, scene),
    state = 'menu';
  let hp = 100,
    energy = 100,
    ammo = 24,
    reload = 0,
    cooldown = 0,
    ability = 0,
    attack = 0,
    elapsed = 0;
  let yaw = 0,
    pitch = 0.12,
    mouseDown = false,
    aiming = false,
    velocityY = 0,
    wave = 0,
    waveDelay = 0,
    uplinkHP = 100,
    commander = false,
    kills = 0,
    hitTime = 0,
    hurt = 0;
  let previous = performance.now(),
    time = 0;
  const markers = Array.from({ length: 4 }, () => {
    const element = document.createElement('div');
    element.className = 'world-marker';
    $('markers').append(element);
    return element;
  });
  function updateMarkers() {
    const targets =
      hero === 'anakin'
        ? relays
            .filter((r) => r.active)
            .map((r, i) => ({ position: r.group.position, name: 'SHIELD RELAY', height: 5.4 }))
        : [{ position: uplink.position, name: 'REPUBLIC UPLINK', height: 4.5 }];
    if ($('objective').textContent.includes('gunship'))
      targets.splice(0, targets.length, {
        position: new THREE.Vector3(0, 0, 35),
        name: 'EXTRACTION',
        height: 7,
      });
    markers.forEach((element, i) => {
      const target = targets[i];
      if (!target) {
        element.hidden = true;
        return;
      }
      const projected = target.position
        .clone()
        .add(new THREE.Vector3(0, target.height, 0))
        .project(camera);
      element.hidden =
        projected.z > 1 ||
        projected.z < -1 ||
        Math.abs(projected.x) > 0.95 ||
        Math.abs(projected.y) > 0.85;
      element.style.left = `${((projected.x + 1) * innerWidth) / 2}px`;
      element.style.top = `${((1 - projected.y) * innerHeight) / 2}px`;
      element.textContent = `${target.name} · ${Math.round(actor.root.position.distanceTo(target.position))}m`;
    });
  }
  const cameraTarget = new THREE.Vector3(),
    desiredCamera = new THREE.Vector3();
  const terrainMeshes = [];
  scene.traverse((o) => {
    if (o.isMesh) terrainMeshes.push(o);
  });
  // Only static geometry is used to prevent the camera or shots crossing cover.
  const collisionMeshes = terrainMeshes.filter((o) => !isDescendant(o, actor.root));
  function visible(object) {
    for (let p = object; p; p = p.parent) if (!p.visible) return false;
    return true;
  }
  const staticMeshes = () => collisionMeshes.filter(visible);
  function isDescendant(object, parent) {
    for (let p = object; p; p = p.parent) if (p === parent) return true;
    return false;
  }
  function releaseActor(unit) {
    scene.remove(unit.root);
    const geometries = new Set(),
      materials = new Set();
    unit.root.traverse((object) => {
      if (object.isMesh) {
        geometries.add(object.geometry);
        materials.add(object.material);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const surface of materials) surface.dispose();
  }
  function clearTransient() {
    for (const enemy of enemies) releaseActor(enemy);
    for (const bolt of bolts) {
      scene.remove(bolt.mesh);
      bolt.mesh.geometry.dispose();
      bolt.mesh.material.dispose();
    }
    for (const effect of effects) {
      scene.remove(effect.mesh);
      effect.mesh.geometry.dispose();
      effect.mesh.material.dispose();
    }
    enemies.length = bolts.length = effects.length = 0;
  }
  function select(next) {
    hero = next;
    releaseActor(actor);
    actor = createActor(hero, scene);
    actor.root.position.set(0, 0, 24);
    document.querySelectorAll('[data-hero]').forEach((button) => {
      const selected = button.dataset.hero === hero;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $('deploy').textContent = `Deploy as ${hero === 'anakin' ? 'Anakin' : 'Rex'} →`;
    $('mission-copy').textContent =
      hero === 'anakin'
        ? 'Breach the foundry approach. Disable three shield relays, defeat the MagnaGuard commander, then reach the gunship.'
        : 'Hold the Republic uplink through three droid waves. Repair the transmitter under fire, then extract to the gunship.';
  }
  function start() {
    clearTransient();
    select(hero);
    hp = energy = uplinkHP = 100;
    ammo = 24;
    reload = cooldown = ability = attack = elapsed = 0;
    velocityY = 0;
    yaw = 0;
    pitch = 0.12;
    wave = 0;
    waveDelay = 2;
    commander = false;
    kills = 0;
    mouseDown = aiming = false;
    for (const relay of relays) {
      relay.active = true;
      relay.progress = 0;
      relay.group.visible = hero === 'anakin';
      relay.core.material.emissive.set('#24b9e2');
      relay.ring.material.emissive.set('#24b9e2');
    }
    uplink.visible = hero === 'rex';
    $('briefing').hidden = $('pause-panel').hidden = $('result').hidden = true;
    $('hud').hidden = false;
    state = 'playing';
    keys.clear();
    if (hero === 'anakin')
      for (const [x, z, type] of [
        [-15, -3, 'droid'],
        [-22, -12, 'droid'],
        [15, -10, 'heavy'],
        [22, -24, 'droid'],
        [-7, -35, 'droid'],
        [6, -44, 'heavy'],
      ])
        spawn(x, z, type);
    requestPointer();
    updateCamera(1);
  }
  function requestPointer() {
    const result = canvas.requestPointerLock?.();
    result?.catch?.(() => {
      $('prompt').textContent = 'Click the battlefield to capture the mouse.';
    });
  }
  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    keys.clear();
    mouseDown = aiming = false;
    $('pause-panel').hidden = false;
    document.exitPointerLock?.();
  }
  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    $('pause-panel').hidden = true;
    requestPointer();
  }
  function finish(won, reason) {
    state = 'ended';
    mouseDown = aiming = false;
    document.exitPointerLock?.();
    $('result').hidden = false;
    $('result-label').textContent = won ? 'OPERATION COMPLETE' : 'OPERATION LOST';
    $('result-title').textContent = won ? 'The gunship is waiting.' : 'The line has fallen.';
    $('result-copy').textContent =
      `${reason} ${kills} droids neutralised · ${Math.floor(elapsed / 60)}m ${Math.floor(elapsed % 60)}s. Retry freely or choose the other mission.`;
  }
  document
    .querySelectorAll('[data-hero]')
    .forEach((button) => button.addEventListener('click', () => select(button.dataset.hero)));
  $('deploy').onclick = start;
  $('retry').onclick = start;
  $('restart').onclick = start;
  $('resume').onclick = resume;
  $('pause').onclick = pause;
  $('choose').onclick = () => {
    state = 'menu';
    clearTransient();
    $('result').hidden = $('hud').hidden = true;
    $('briefing').hidden = false;
  };
  addEventListener('keydown', (event) => {
    if (
      ['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF'].includes(event.code) &&
      state === 'playing'
    )
      event.preventDefault();
    if (event.code === 'Escape') {
      if (state === 'playing') pause();
      else if (state === 'paused') resume();
      return;
    }
    if (state !== 'playing') return;
    keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'Space' && actor.root.position.y <= 0.01 && !keys.has('KeyF'))
      velocityY = hero === 'anakin' ? 8 : 5.3;
    if (event.code === 'KeyR' && hero === 'rex') beginReload();
    if (event.code === 'KeyE') useAbility();
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', pause);
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && state === 'playing') pause();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mousedown', (event) => {
    if (state !== 'playing') return;
    if (document.pointerLockElement !== canvas) {
      requestPointer();
      return;
    }
    if (event.button === 0) mouseDown = true;
    if (event.button === 2) aiming = true;
  });
  addEventListener('mouseup', (event) => {
    if (event.button === 0) mouseDown = false;
    if (event.button === 2) aiming = false;
  });
  addEventListener('mousemove', (event) => {
    if (state !== 'playing' || document.pointerLockElement !== canvas) return;
    yaw -= event.movementX * 0.0025;
    pitch = THREE.MathUtils.clamp(pitch + event.movementY * 0.002, -0.45, 0.85);
  });
  function spawn(x, z, kind = 'droid') {
    const enemy = createActor(kind, scene);
    enemy.root.position.set(x, 0, z);
    enemy.cooldown = 1 + Math.random();
    enemies.push(enemy);
  }
  function pulse(position, color, size = 1) {
    const object = mesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, wireframe: true }),
      scene,
      ...position.toArray()
    );
    effects.push({ mesh: object, life: 0.5, max: 0.5, size });
  }
  function damageEnemy(enemy, amount) {
    if (enemy.dead) return;
    enemy.hp -= amount;
    enemy.stun = 0.18;
    hitTime = 0.12;
    if (enemy.hp <= 0) {
      enemy.dead = true;
      enemy.deathTime = 1.4;
      kills++;
      pulse(enemy.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffc777', 1.3);
      if (kills % 3 === 0) {
        hp = Math.min(100, hp + 10);
        energy = Math.min(100, energy + 15);
      }
    }
  }
  function harm(amount, source) {
    if (state !== 'playing') return;
    const guarding = hero === 'anakin' && aiming && !keys.has('KeyF') && energy > 1;
    const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const toward = source.clone().sub(actor.root.position).normalize();
    if (guarding && facing.dot(toward) > 0.25) {
      energy = Math.max(0, energy - amount * 0.6);
      pulse(actor.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), '#65d6ff', 0.8);
      return;
    }
    hp -= amount;
    hurt = 0.5;
    if (hp <= 0)
      finish(
        false,
        hero === 'rex'
          ? 'Rex was overwhelmed before extraction.'
          : 'Anakin could not break the foundry defence.'
      );
  }
  function beginReload() {
    if (reload <= 0 && ammo < 24) reload = 1.65;
  }
  function aimPoint() {
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const objects = staticMeshes();
    for (const enemy of enemies)
      if (!enemy.dead)
        enemy.root.traverse((o) => {
          if (o.isMesh) objects.push(o);
        });
    const hits = raycaster.intersectObjects(objects, false).filter((hit) => hit.distance > 1);
    return hits[0]?.point ?? raycaster.ray.at(120, new THREE.Vector3());
  }
  function fireBolt(origin, target, friendly = false) {
    const direction = target.clone().sub(origin).normalize();
    const object = mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.9, 6),
      new THREE.MeshBasicMaterial({ color: friendly ? '#78caff' : '#ff5739' }),
      scene,
      ...origin.toArray()
    );
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    bolts.push({ mesh: object, direction, friendly, life: 2.5, speed: friendly ? 95 : 25 });
  }
  function attackNow() {
    if (cooldown > 0 || keys.has('KeyF') || reload > 0) return;
    if (hero === 'anakin') {
      cooldown = 0.43;
      attack = 0.38;
      actor.root.rotation.y = yaw;
      const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      for (const enemy of enemies) {
        if (enemy.dead) continue;
        const delta = enemy.root.position.clone().sub(actor.root.position);
        const distance = delta.length();
        if (distance < 3.5 && facing.dot(delta.normalize()) > -0.1) {
          damageEnemy(enemy, enemy.kind === 'boss' ? 34 : 55);
          enemy.root.position.addScaledVector(facing, 0.65);
        }
      }
      pulse(
        actor.root.position
          .clone()
          .addScaledVector(facing, 1.8)
          .add(new THREE.Vector3(0, 1.5, 0)),
        '#8bddff',
        0.65
      );
    } else {
      if (ammo <= 0) {
        beginReload();
        return;
      }
      ammo--;
      cooldown = aiming ? 0.16 : 0.23;
      attack = 0.15;
      const origin = actor.root.position.clone().add(new THREE.Vector3(0, 1.6, 0));
      const target = aimPoint();
      if (!aiming)
        target.add(new THREE.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.2, 0));
      fireBolt(origin, target, true);
      pulse(origin, '#87ceff', 0.18);
      pitch = Math.min(0.85, pitch + 0.009);
    }
  }
  function useAbility() {
    if (ability > 0 || energy < 35 || keys.has('KeyF')) return;
    energy -= 35;
    ability = hero === 'rex' ? 7 : 5;
    const origin = actor.root.position.clone();
    if (hero === 'anakin') {
      const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      pulse(origin.clone().add(new THREE.Vector3(0, 1, 0)), '#b5e7ff', 7);
      for (const enemy of enemies) {
        const delta = enemy.root.position.clone().sub(origin);
        if (!enemy.dead && delta.length() < 10 && facing.dot(delta.normalize()) > 0) {
          damageEnemy(enemy, 45);
          enemy.stun = 2;
          move(enemy.root, delta.x * 3, delta.z * 3);
        }
      }
    } else {
      const target = aimPoint();
      const delta = target.clone().sub(origin);
      if (delta.length() > 22) target.copy(origin).add(delta.normalize().multiplyScalar(22));
      target.y = 0.4;
      const grenade = mesh(
        new THREE.SphereGeometry(0.16, 8, 6),
        material('#72a49a', { emissive: '#48aaba' }),
        scene,
        ...origin
          .clone()
          .add(new THREE.Vector3(0, 1.5, 0))
          .toArray()
      );
      effects.push({
        mesh: grenade,
        life: 0.85,
        max: 0.85,
        size: 1,
        grenade: true,
        origin: grenade.position.clone(),
        target,
      });
    }
  }
  function blocked(x, z, r = 0.5) {
    return (
      Math.abs(x) > 49 ||
      z < -54 ||
      z > 43 ||
      obstacles.some(
        (o) =>
          (!o.relay || hero === 'anakin') &&
          (!o.uplink || hero === 'rex') &&
          Math.abs(x - o.x) < o.w + r &&
          Math.abs(z - o.z) < o.d + r
      )
    );
  }
  function move(root, dx, dz) {
    if (!blocked(root.position.x + dx, root.position.z)) root.position.x += dx;
    if (!blocked(root.position.x, root.position.z + dz)) root.position.z += dz;
  }
  function updateCamera(dt) {
    const p = actor.root.position;
    const distance = hero === 'rex' && aiming ? 4 : 6.4;
    cameraTarget.set(p.x, p.y + 1.7, p.z);
    const shoulder = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(
      hero === 'rex' ? 0.7 : 0.4
    );
    desiredCamera
      .set(Math.sin(yaw) * distance, 1 + Math.sin(pitch) * distance, Math.cos(yaw) * distance)
      .add(cameraTarget)
      .add(shoulder);
    const delta = desiredCamera.clone().sub(cameraTarget);
    raycaster.set(cameraTarget, delta.clone().normalize());
    raycaster.far = delta.length();
    const hit = raycaster.intersectObjects(staticMeshes(), false).find((h) => h.distance > 0.25);
    if (hit)
      desiredCamera
        .copy(cameraTarget)
        .addScaledVector(delta.normalize(), Math.max(0.6, hit.distance - 0.3));
    raycaster.far = Infinity;
    camera.position.lerp(desiredCamera, 1 - Math.exp(-12 * dt));
    const forward = new THREE.Vector3(
      -Math.sin(yaw) * Math.cos(pitch),
      -Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch)
    );
    camera.lookAt(camera.position.clone().addScaledVector(forward, 20));
    camera.fov = THREE.MathUtils.lerp(
      camera.fov,
      aiming && hero === 'rex' ? 48 : 62,
      1 - Math.exp(-10 * dt)
    );
    camera.updateProjectionMatrix();
  }
  function updateEnemies(dt) {
    for (const enemy of enemies) {
      if (enemy.dead) {
        enemy.deathTime -= dt;
        enemy.root.rotation.z = THREE.MathUtils.lerp(enemy.root.rotation.z, 1.5, dt * 5);
        enemy.root.position.y = Math.max(-0.5, enemy.root.position.y - dt * 0.4);
        if (enemy.deathTime <= 0) enemy.root.visible = false;
        continue;
      }
      enemy.cooldown -= dt;
      enemy.stun -= dt;
      const player = actor.root.position;
      const distance = enemy.root.position.distanceTo(player);
      const target = hero === 'rex' && distance > 12 ? uplink.position : player;
      const delta = target.clone().sub(enemy.root.position);
      delta.y = 0;
      const range = delta.length();
      delta.normalize();
      enemy.root.rotation.y = Math.atan2(-delta.x, -delta.z);
      if (enemy.stun > 0) {
        animateActor(enemy, time, 0);
        continue;
      }
      const melee = enemy.kind === 'boss';
      let moving = 0;
      if (range > (melee ? 2.5 : 11)) {
        move(enemy.root, delta.x * dt * (melee ? 4.3 : 2.1), delta.z * dt * (melee ? 4.3 : 2.1));
        moving = 1;
      }
      // Separate clustered units without letting them pass through barricades.
      for (const other of enemies)
        if (other !== enemy && !other.dead) {
          const d = enemy.root.position.clone().sub(other.root.position);
          if (d.lengthSq() < 1.3 && d.lengthSq() > 0.001) {
            d.normalize();
            move(enemy.root, d.x * dt, d.z * dt);
          }
        }
      if (enemy.cooldown <= 0 && range < (melee ? 3.2 : 32)) {
        const origin = enemy.root.position.clone().add(new THREE.Vector3(0, 1.7, 0));
        const aim = target.clone().add(new THREE.Vector3(0, 1.3, 0));
        raycaster.set(origin, aim.clone().sub(origin).normalize());
        raycaster.far = origin.distanceTo(aim);
        const cover = raycaster
          .intersectObjects(staticMeshes(), false)
          .some(
            (h) =>
              h.distance > 0.35 &&
              !isDescendant(h.object, target === uplink.position ? uplink : actor.root)
          );
        raycaster.far = Infinity;
        if (!cover) {
          if (melee) {
            harm(19, enemy.root.position);
            enemy.cooldown = 1.25;
            pulse(origin, '#da8dff', 2);
          } else {
            aim.x += (Math.random() - 0.5) * 1.7;
            aim.z += (Math.random() - 0.5) * 1.7;
            fireBolt(origin, aim);
            enemy.cooldown = enemy.kind === 'heavy' ? 0.7 : 1.7;
          }
        } else {
          move(enemy.root, delta.z * dt * 2, -delta.x * dt * 2);
          enemy.cooldown = 0.2;
        }
      }
      animateActor(enemy, time, moving, enemy.cooldown > 1.1 ? 0.3 : 0);
    }
  }
  function updateBolts(dt) {
    for (let i = bolts.length - 1; i >= 0; i--) {
      const bolt = bolts[i];
      const old = bolt.mesh.position.clone();
      const step = bolt.speed * dt;
      let nearest = step,
        impact = null;
      raycaster.set(old, bolt.direction);
      raycaster.far = step;
      const wall = raycaster.intersectObjects(staticMeshes(), false).find((h) => h.distance > 0.01);
      if (wall) {
        nearest = wall.distance;
        impact = 'wall';
      }
      const targets = bolt.friendly
        ? enemies.filter((e) => !e.dead)
        : [
            { root: actor.root, player: true },
            ...(hero === 'rex' ? [{ root: uplink, uplink: true }] : []),
          ];
      for (const target of targets) {
        const center = target.root.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        const sphere = new THREE.Sphere(center, target.uplink ? 1.7 : 0.72);
        const point = raycaster.ray.intersectSphere(sphere, new THREE.Vector3());
        if (point) {
          const distance = old.distanceTo(point);
          if (distance <= nearest) {
            nearest = distance;
            impact = target;
          }
        }
      }
      raycaster.far = Infinity;
      bolt.mesh.position.addScaledVector(bolt.direction, nearest);
      bolt.life -= dt;
      if (impact) {
        if (impact.player) {
          const guarded =
            hero === 'anakin' &&
            aiming &&
            !keys.has('KeyF') &&
            energy > 1 &&
            new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).dot(
              old.clone().sub(actor.root.position).normalize()
            ) > 0.25;
          harm(8, old);
          if (guarded) {
            const target = aimPoint();
            fireBolt(actor.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), target, true);
          }
        } else if (impact.uplink) uplinkHP -= 3;
        else if (impact !== 'wall') damageEnemy(impact, 26);
        pulse(bolt.mesh.position.clone(), bolt.friendly ? '#83d8ff' : '#ffab70', 0.4);
      }
      if (impact || bolt.life <= 0) {
        scene.remove(bolt.mesh);
        bolt.mesh.geometry.dispose();
        bolt.mesh.material.dispose();
        bolts.splice(i, 1);
      }
    }
  }
  function updateMission(dt) {
    let prompt = '';
    const position = actor.root.position;
    const working = keys.has('KeyF');
    if (hero === 'anakin') {
      const active = relays.filter((r) => r.active);
      $('objective').textContent = active.length
        ? `Disable shield relays · ${3 - active.length}/3`
        : enemies.some((e) => e.kind === 'boss' && !e.dead)
          ? 'Defeat the MagnaGuard commander'
          : 'Return to the gunship';
      for (const relay of active) {
        relay.ring.rotation.z += dt;
        const distance = position.distanceTo(relay.group.position);
        if (distance < 3.5) {
          prompt = `Hold F · disable relay ${Math.floor((relay.progress / 2.5) * 100)}%`;
          if (working) {
            relay.progress += dt;
            if (relay.progress >= 2.5) {
              relay.active = false;
              relay.core.material.emissive.set('#282a29');
              relay.ring.material.emissive.set('#282a29');
              energy = Math.min(100, energy + 20);
              pulse(relay.group.position.clone().add(new THREE.Vector3(0, 2, 0)), '#8de3ff', 3);
            }
          }
        }
      }
      if (!active.length && !commander) {
        commander = true;
        spawn(0, -35, 'boss');
        spawn(-8, -30, 'droid');
        spawn(8, -30, 'droid');
      }
      if (
        commander &&
        !enemies.some((e) => e.kind === 'boss' && !e.dead) &&
        position.distanceTo(new THREE.Vector3(0, 0, 35)) < 5
      )
        finish(true, 'The shield network is down. The Republic can breach the foundry.');
      $('status').textContent =
        `${enemies.filter((e) => !e.dead).length} hostile units · E: Force push · Guard reflects bolts toward your aim`;
    } else {
      const living = enemies.filter((e) => !e.dead).length;
      if (living === 0 && wave < 3) {
        waveDelay -= dt;
        if (waveDelay <= 0) {
          wave++;
          waveDelay = 5;
          for (let i = 0; i < 3 + wave * 2; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            spawn(
              side * (12 + Math.random() * 13),
              -12 - Math.random() * 26,
              i % 4 === 0 ? 'heavy' : 'droid'
            );
          }
        }
      }
      const complete = wave === 3 && living === 0;
      $('objective').textContent = complete
        ? 'Uplink transmitted · reach the gunship'
        : `Protect the Republic uplink · wave ${Math.max(1, wave)}/3`;
      $('status').textContent =
        `Uplink integrity ${Math.max(0, Math.ceil(uplinkHP))}% · ${living} hostiles${living === 0 && !complete ? ` · reinforcements in ${Math.ceil(waveDelay)}s` : ''}`;
      if (position.distanceTo(uplink.position) < 4 && !complete) {
        prompt = 'Hold F · repair uplink (consumes ability energy)';
        if (working && energy > 0 && uplinkHP < 100) {
          uplinkHP = Math.min(100, uplinkHP + dt * 9);
          energy = Math.max(0, energy - dt * 12);
        }
      }
      if (uplinkHP <= 0) finish(false, 'The droids destroyed the Republic uplink.');
      if (complete && position.distanceTo(new THREE.Vector3(0, 0, 35)) < 5)
        finish(
          true,
          'The transmission is away. Republic reinforcements have the foundry coordinates.'
        );
    }
    if (
      position.distanceTo(new THREE.Vector3(0, 0, 35)) < 6 &&
      !$('objective').textContent.includes('gunship')
    )
      prompt = 'Extraction locked · complete your objective first';
    $('prompt').textContent = prompt;
  }
  function update(dt) {
    elapsed += dt;
    cooldown = Math.max(0, cooldown - dt);
    ability = Math.max(0, ability - dt);
    attack = Math.max(0, attack - dt);
    hitTime = Math.max(0, hitTime - dt);
    hurt = Math.max(0, hurt - dt);
    energy = Math.min(100, energy + dt * (aiming && hero === 'anakin' ? 1 : 5));
    if (reload > 0) {
      reload -= dt;
      if (reload <= 0) ammo = 24;
    }
    const working = keys.has('KeyF');
    let x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
      z = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
    const moving = Math.hypot(x, z);
    if (moving && !working) {
      x /= moving;
      z /= moving;
      const speed = (hero === 'anakin' ? 7 : 6) * (aiming ? 0.53 : 1);
      move(
        actor.root,
        (x * Math.cos(yaw) + z * Math.sin(yaw)) * speed * dt,
        (-x * Math.sin(yaw) + z * Math.cos(yaw)) * speed * dt
      );
    }
    actor.root.rotation.y = yaw;
    velocityY -= dt * 19;
    actor.root.position.y = Math.max(0, actor.root.position.y + velocityY * dt);
    if (actor.root.position.y === 0) velocityY = 0;
    if (mouseDown) attackNow();
    animateActor(
      actor,
      time,
      working ? 0 : moving,
      attack / (hero === 'anakin' ? 0.38 : 0.15),
      aiming && !working
    );
    updateEnemies(dt);
    updateBolts(dt);
    updateMission(dt);
    updateCamera(dt);
    updateMarkers();
    $('hero-name').textContent = hero === 'anakin' ? 'ANAKIN SKYWALKER' : 'CAPTAIN REX';
    $('health').value = Math.max(0, hp);
    $('health-label').textContent = `${Math.max(0, Math.ceil(hp))} HP`;
    $('resource-name').textContent = hero === 'anakin' ? 'FORCE' : 'ABILITY ENERGY';
    $('resource').value = energy;
    $('resource-label').textContent = `${Math.ceil(energy)}%`;
    $('combat-state').textContent =
      hero === 'rex'
        ? `${reload > 0 ? 'RELOADING…' : `${ammo} / 24 · R reload`}  /  ${ability > 0 ? `Grenade ${ability.toFixed(1)}s` : 'E grenade ready'}`
        : `${ability > 0 ? `Force push ${ability.toFixed(1)}s` : 'E Force push ready'}  /  ${working ? 'INTERACTING' : aiming ? 'GUARDING' : 'SABER READY'}`;
    $('reticle').classList.toggle('hit', hitTime > 0);
    $('damage').style.opacity = String(hurt * 0.65);
  }
  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.04);
    previous = now;
    time += dt;
    if (state === 'playing') update(dt);
    if (state === 'menu') {
      actor.root.position.set(0, 0, 24);
      animateActor(actor, time, 0);
      camera.position.set(11, 6, 32);
      camera.lookAt(0, 1.5, 15);
    }
    if (state === 'playing' || state === 'menu') {
      dust.rotation.y += dt * 0.008;
      for (let i = effects.length - 1; i >= 0; i--) {
        const effect = effects[i];
        effect.life -= dt;
        if (effect.grenade) {
          const t = 1 - effect.life / effect.max;
          effect.mesh.position.lerpVectors(effect.origin, effect.target, t);
          effect.mesh.position.y += Math.sin(t * Math.PI) * 4;
          if (effect.life <= 0) {
            pulse(effect.target, '#ffb85c', 5);
            for (const enemy of enemies)
              if (!enemy.dead && enemy.root.position.distanceTo(effect.target) < 6)
                damageEnemy(enemy, 100);
          }
        } else {
          effect.mesh.scale.setScalar((1 - effect.life / effect.max) * effect.size + 0.1);
          effect.mesh.material.opacity = (effect.life / effect.max) * 0.8;
        }
        if (effect.life <= 0) {
          scene.remove(effect.mesh);
          effect.mesh.geometry.dispose();
          effect.mesh.material.dispose();
          effects.splice(i, 1);
        }
      }
    }
    extraction.material.emissiveIntensity = 1 + Math.sin(time * 2) * 0.3;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  select(hero);
  requestAnimationFrame(frame);
}
