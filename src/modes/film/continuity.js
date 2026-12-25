import { nextProp, nextEffect } from './story-cues.js';
import { enacted } from './screenplay.js';
import { planBlocking } from './blocking.js';
// Compute state in script order so seeking and exporting produce the same stage.
export function prepareStage(film) {
  const names = new Set(film.cast.map((c) => c.name));
  let scene, positions, away, present, object, arrivals, effect;
  const firstEntrance = new Map();
  for (const [i, shot] of film.shots.entries()) {
    if (
      !shot.dialogue &&
      /\b(?:entered|enters|arrived|returned|walked in|came in)\b/i.test(enacted(shot.text))
    ) {
      const key = shot.scene + '|' + shot.actor;
      if (!firstEntrance.has(key)) firstEntrance.set(key, i);
    }
  }
  film.shots.forEach((s, i) => {
    if (scene !== s.scene) {
      scene = s.scene;
      positions = new Map();
      away = new Set();
      present = new Set();
      if (object?.holder === '@table' || !film.scenes[scene].members.includes(object?.holder))
        object = null;
      effect = null;
      arrivals = new Set(
        film.scenes[scene].members.filter((n) => firstEntrance.get(scene + '|' + n) > i)
      );
    }
    const active = s.offscreen ? '' : s.actor;
    const cue = s.dialogue || s.scenery ? '' : enacted(s.text);
    s.fx = effect = nextEffect(effect, s, cue);
    s.stage = object = nextProp(object, s, cue);
    for (const actor of [active, ...(s.beatActors || []).slice(1)])
      if (actor && !s.scenery) {
        away.delete(actor);
        arrivals.delete(actor);
        present.add(actor);
      }
    for (const n of s.others || []) if (!away.has(n) && !arrivals.has(n)) present.add(n);
    const ordered = film.scenes[scene].members;
    const nearby = new Set([
      active,
      ...(s.beatActors || []).slice(1),
      s.partner,
      s.listener,
      object?.holder,
      object?.from,
      ...(s.others || []),
    ]);
    for (const step of [-1, 1, -2, 2]) {
      const other = film.shots[i + step];
      if (other?.scene === scene && !other.offscreen) nearby.add(other.actor);
    }
    for (const actor of present) nearby.add(actor);
    const visible = [...nearby]
      .filter(
        (n) => names.has(n) && (!s.offscreen || n !== s.actor) && !away.has(n) && !arrivals.has(n)
      )
      .slice(0, 4);
    s.members = (s.frame ?? (s.scenery ? [] : ordered.filter((n) => visible.includes(n))))
      .filter((n) => names.has(n) && (!s.offscreen || n !== s.actor))
      .slice(0, 4);
    s.ordinal = i;
    s.blocking = planBlocking(s, positions, film.scenes[scene]);
    if (
      !s.dialogue &&
      s.fx.effect !== 'End hologram' &&
      !(s.stage?.holder === '@table' && s.stage.from === active) &&
      /\b(?:left|exited|departed|vanished|fled|died|walked out|ran away)\b/i.test(
        enacted(s.text)
      ) &&
      !/\bleft (?:hand|arm|side|eye)\b/i.test(s.text)
    ) {
      away.add(active);
      present.delete(active);
    }
  });
}
