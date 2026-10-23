import { THREE } from './frontlines-primitives.js';

// Short, skippable camera inserts freeze combat and never settle campaign results.
export function createMissionMoments(camera, api) {
  const panel = document.createElement('section');
  panel.className = 'mission-moment';
  panel.hidden = true;
  panel.innerHTML =
    '<div class="moment-bar top"></div><div class="moment-title"><small></small><h2></h2></div><button type="button">Continue · Enter / click</button><div class="moment-bar bottom"></div>';
  document.body.append(panel);
  let previous = null,
    active = false,
    clock = 0,
    count = 0,
    subject = null,
    origin = null,
    restore = null;
  function skip() {
    if (!active) return;
    active = false;
    panel.hidden = true;
    document.body.classList.remove('mission-cutaway');
    camera.position.copy(restore.position);
    camera.quaternion.copy(restore.quaternion);
    api.done();
  }
  panel.querySelector('button').onclick = skip;
  function observe(next) {
    if (!previous) {
      previous = next;
      return;
    }
    const old = previous;
    previous = next;
    if (active || count >= 7 || api.airborne()) return;
    let title = null;
    if (next.stage !== old.stage) title = next.title;
    else if (next.relays > old.relays) title = 'Objective secured';
    else if (next.final !== old.final && next.final === 'active')
      title = 'Final objective · new orders';
    else if (next.final === 'complete' && old.final !== 'complete') title = 'Extraction route open';
    else if (next.wave > old.wave) title = 'Reinforcements · the next wave';
    else if (next.boss === 'critical' && old.boss !== 'critical')
      title = 'The enemy changes tactics';
    if (!title) return;
    active = true;
    clock = 0;
    count++;
    subject = next.focus.clone();
    origin = camera.position.clone();
    restore = { position: camera.position.clone(), quaternion: camera.quaternion.clone() };
    panel.querySelector('small').textContent = next.location.toUpperCase();
    panel.querySelector('h2').textContent = title;
    panel.hidden = false;
    document.body.classList.add('mission-cutaway');
    api.clearInput();
  }
  return {
    observe,
    skip,
    reset() {
      skip();
      previous = null;
      count = 0;
    },
    presentation(show) {
      panel.hidden = !active || !show;
    },
    update(dt) {
      if (!active) return;
      clock += dt;
      const t = Math.min(1, clock / 1.7),
        ease = Math.sin(t * Math.PI);
      const target = subject.clone().add(new THREE.Vector3(0, 1.6, 0));
      const desired = origin
        .clone()
        .lerp(subject.clone().add(new THREE.Vector3(6, 4.5, 8)), ease * 0.75);
      api.camera(target, desired);
      camera.position.copy(desired);
      camera.lookAt(target);
      if (t === 1) skip();
    },
    get active() {
      return active;
    },
  };
}
