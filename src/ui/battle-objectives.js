import { holdPrompt } from './interaction-prompt.js';
import { THREE } from '../world/geometry/frontlines-primitives.js';

const operations = {
  coruscant: {
    title: 'Rooftop pursuit',
    sites: ['TRACE THE BOUNTY SIGNAL', 'INTERCEPT THE ROOFTOP RELAY', 'RECOVER THE FLIGHT RECORD'],
    final: 'Transmit the stolen flight record',
    detail: 'Return to the east rooftop. Stay inside the blue signal ring while the data uploads.',
    duration: 14,
    anchor: 1,
  },
  'ord-mantell-train': {
    title: 'Runaway freight',
    sites: ['ISOLATE THE REAR COUPLING', 'OVERRIDE THE CARGO LOCK', 'DISABLE THE ENGINE GOVERNOR'],
    final: 'Decouple the runaway engine',
    detail: 'Hold F at the engine console. Releasing F pauses the emergency decoupling sequence.',
    duration: 8,
    anchor: 2,
    working: true,
  },
  venator: {
    title: 'Hangar lockdown',
    sites: ['RELEASE PORT FIGHTERS', 'RELEASE STARBOARD FIGHTERS', 'CLEAR THE LAUNCH CORRIDOR'],
    final: 'Defend the flight-control beacon',
    detail: 'Hold the hangar beacon perimeter until the last fighters clear the launch corridor.',
    duration: 25,
    anchor: 'beacon',
  },
};

// Extra location-specific stages share the existing relay and extraction rules.
export function createBattleObjectives(planet, enabled, relays, uplink, mode, api) {
  const defaults = {
    title: 'Secure the operation',
    sites: ['ESTABLISH ACCESS', 'ISOLATE THE RESPONSE', 'SECURE THE MISSION RECORD'],
    final:
      mode === 'defence'
        ? 'Transmit the final evacuation signal'
        : mode === 'elimination'
          ? 'Confirm the cleared extraction corridor'
          : 'Authorize the extraction route',
    detail:
      mode === 'defence'
        ? 'Hold F at the uplink to transmit the evacuation coordinates.'
        : 'Reach the marked control point and hold F to secure the final authorization. Your squad must cover the transmission.',
    duration: mode === 'defence' ? 6 : 8,
    anchor: mode === 'defence' ? 'beacon' : 2,
    working: true,
  };
  const operation = enabled
    ? {
        ...(operations[planet] || defaults),
        defence: mode === 'defence',
        elimination: mode === 'elimination',
      }
    : null;
  let progress = 0,
    triggered = false,
    complete = !operation;
  if (operation && operations[planet])
    relays.forEach((relay, i) => {
      relay.name = operation.sites[i];
    });
  function target() {
    if (!operation || complete) return null;
    if (operation.defence || operation.elimination ? !triggered : relays.some((r) => r.active))
      return null;
    return {
      position:
        operation.anchor === 'beacon' ? uplink.position : relays[operation.anchor].group.position,
      name: operation.final.toUpperCase(),
      height: 4,
    };
  }
  return {
    available(relay) {
      if (!operation || operation.defence || operation.elimination) return true;
      const index = relays.indexOf(relay);
      if (planet === 'venator') return index < 2 || relays.slice(0, 2).every((r) => !r.active);
      return index === relays.findIndex((r) => r.active);
    },
    reset() {
      progress = 0;
      triggered = false;
      complete = !operation;
    },
    target,
    get complete() {
      return complete;
    },
    snapshot() {
      return { progress, triggered, complete, authored: !!operations[planet] };
    },
    restore(saved) {
      ({ progress, triggered, complete } = saved);
    },
    update(dt, position, working, available) {
      if (
        !operation ||
        complete ||
        (!available && !triggered) ||
        (!operation.defence && !operation.elimination && relays.some((r) => r.active))
      )
        return false;
      if (!operations[planet]) {
        triggered = complete = true;
        progress = 0;
        api.radio('CONTROL', 'Objective secured. Proceed to extraction.');
        return true;
      }
      if (!triggered) {
        triggered = true;
        api.finalStage?.();
        api.reinforce(3, target().position);
        api.radio('CONTROL', `${operation.title}: ${operation.detail}`);
      }
      const destination = target().position;
      const near = position.distanceTo(destination) < 6;
      if (near && (!operation.working || working))
        progress = Math.min(operation.duration, progress + dt);
      api.text(
        `${operation.final} · ${Math.floor(progress)}/${operation.duration}s`,
        operation.detail
      );
      api.prompt(
        near
          ? operation.working
            ? holdPrompt(operation.final.toLowerCase(), progress, operation.duration)
            : 'Hold this perimeter · transmission in progress'
          : 'Follow the blue final-stage marker'
      );
      if (progress >= operation.duration) {
        complete = true;
        api.radio('CONTROL', 'Final stage confirmed. Your extraction route is open.');
        api.pulse(destination.clone().add(new THREE.Vector3(0, 2, 0)), '#72e9dc', 4);
      }
      return true;
    },
  };
}
