// Shared Web Audio listener/source setup; centre-channel UI/radio sounds bypass this bus.
function vector(target, prefix, value, time) {
  for (const axis of ['X', 'Y', 'Z'])
    target[prefix + axis]?.setValueAtTime(value[axis.toLowerCase()], time);
}
export function setAudioListener(context, position, forward) {
  if (!context?.listener || !position || !forward) return;
  const listener = context.listener,
    t = context.currentTime;
  if (listener.positionX) {
    vector(listener, 'position', position, t);
    vector(listener, 'forward', forward, t);
    vector(listener, 'up', { x: 0, y: 1, z: 0 }, t);
  } else {
    listener.setPosition?.(position.x, position.y, position.z);
    listener.setOrientation?.(forward.x, forward.y, forward.z, 0, 1, 0);
  }
}
export function positionAudioSource(context, panner, position) {
  if (panner.positionX) vector(panner, 'position', position, context.currentTime);
  else panner.setPosition?.(position.x, position.y, position.z);
}
export function createSpatialSource(
  context,
  output,
  position,
  { reference = 8, rolloff = 0.8 } = {}
) {
  if (
    !position ||
    ![position.x, position.y, position.z].every(Number.isFinite) ||
    !context.createPanner
  )
    return output;
  const panner = context.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = reference;
  panner.rolloffFactor = rolloff;
  panner.maxDistance = 100;
  positionAudioSource(context, panner, position);
  panner.connect(output);
  return panner;
}
