import { nextDressing } from './set-cues.js';
import { openingPoses } from './scene-plan.js';
import { stepsOf, performers, departures } from './movement.js';
import { roomFor, usesAirlock } from './spaces.js';
import { nextProp, nextEffect } from './story-cues.js';
import { enacted } from './screenplay.js';
import { planBlocking } from './blocking.js';
// Compute state in script order so seeking and exporting produce the same stage.
export function prepareStage(film) {
  const opening = openingPoses(film);
  const visits = new Map();
  const names = new Set(film.cast.map((c) => c.name));
  let dressing, scene, positions, away, present, object, arrivals, effect, open;
  const firstEntrance = new Map();
  const introduced = new Set();
  for (const [i, shot] of film.shots.entries()) {
    for (const [part, action] of stepsOf(shot).entries()) {
      for (const name of performers(shot, part)) {
        const key = shot.scene + '|' + name;
        if (action === 'Enter' && !introduced.has(key)) firstEntrance.set(key, i);
        introduced.add(key);
      }
    }
  }
  film.shots.forEach((s, i) => {
    if (scene !== s.scene) {
      if (scene !== undefined)
        visits.set(scene, { dressing, positions, open, effect, object, present, away });
      scene = s.scene;
      const set = film.scenes[scene];
      const previous = film.scenes[set.resume];
      const saved =
        previous &&
        previous.place === set.place &&
        previous.layout === set.layout &&
        visits.get(set.resume);
      dressing = saved?.dressing;
      positions = new Map(saved?.positions || []);
      for (const override of set.startPoses || []) positions.delete(override.name);
      away = new Set();
      present = new Set();
      if (set.returning && saved) {
        object = saved.object;
        present = new Set(saved.present);
        away = new Set(saved.away);
        for (const name of present) if (!set.members.includes(name)) set.members.push(name);
      } else if (
        set.flashback !== film.scenes[scene - 1]?.flashback ||
        object?.holder === '@table' ||
        !set.members.includes(object?.holder)
      )
        object = null;
      effect = saved?.effect || null;
      open = saved?.open ?? roomFor(set, film.rooms)?.door === 'Open';
      arrivals = new Set(
        film.scenes[scene].members.filter((n) => firstEntrance.get(scene + '|' + n) > i)
      );
    }
    const active = s.offscreen ? '' : s.actor;
    const castByBeat = stepsOf(s).map((_, part) => performers(s, part));
    const onStage = castByBeat.flat();
    const cue = s.dialogue || s.reflection || s.scenery ? '' : enacted(s.text);
    s.dressing = dressing = nextDressing(dressing, s, cue);
    const before = open;
    if (
      /\b(?:open(?:ed|s)? (?:the |a )?(?:door|hatch|airlock)|(?:doors?|hatch|airlock) (?:slid open|opened|opens|swung open))\b/i.test(
        cue
      )
    )
      open = true;
    else if (
      /\b(?:(?:shut|closed|sealed|closes) (?:the |a )?(?:door|hatch|airlock)|(?:doors?|hatch|airlock) (?:slid shut|closed|sealed|closes))\b/i.test(
        cue
      )
    )
      open = false;
    s.door = { from: before, to: open };
    s.fx = effect = nextEffect(effect, s, cue);
    s.stage = object = nextProp(object, s, cue);
    for (const actor of onStage)
      if (actor && !s.scenery) {
        away.delete(actor);
        arrivals.delete(actor);
        present.delete(actor);
        present.add(actor);
      }
    for (const n of s.others || []) if (!away.has(n) && !arrivals.has(n)) present.add(n);
    const ordered = film.scenes[scene].members;
    const nearby = new Set([
      active,
      ...onStage,
      s.partner,
      s.listener,
      object?.holder,
      object?.from,
      ...(s.others || []),
    ]);
    // Background actors must already have appeared in this scene. A future
    // action or a reference to a memory is not an entrance.
    for (const actor of [...present].reverse()) nearby.add(actor);
    const visible = [...nearby]
      .filter(
        (n) => names.has(n) && (!s.offscreen || n !== s.actor) && !away.has(n) && !arrivals.has(n)
      )
      .slice(0, 4);
    s.members = (s.frame ?? (s.scenery ? [] : ordered.filter((n) => visible.includes(n))))
      .filter((n) => names.has(n) && (!s.offscreen || n !== s.actor))
      .slice(0, 4);
    s.ordinal = i;
    s.blocking = planBlocking(
      s,
      positions,
      film.scenes[scene],
      usesAirlock(film.scenes[scene], film.rooms),
      opening[scene]
    );
    function leave(name) {
      away.add(name);
      positions.delete(name);
      present.delete(name);
    }
    for (const [part, action] of stepsOf(s).entries()) {
      for (const name of castByBeat[part]) {
        if (departures.has(action)) leave(name);
        else if (action === 'Enter') {
          away.delete(name);
          present.add(name);
        }
      }
    }
    if (
      !s.dialogue &&
      !s.reflection &&
      s.fx.effect !== 'End hologram' &&
      !(s.stage?.holder === '@table' && s.stage.from === active) &&
      /\b(?:vanished|died)\b/i.test(enacted(s.text)) &&
      !/\bleft (?:hand|arm|side|eye)\b/i.test(s.text)
    ) {
      leave(active);
    }
  });
}
