// Colors supplement waypoint text; locked sites never look usable.
export function updateObjectiveSignals(targets, time) {
  for (const target of targets) {
    if (!target.core || !target.ring) continue;
    const status = target.status;
    const changed = target.group.userData.signalStatus !== status;
    if (changed) {
      target.group.userData.signalStatus = status;
      target.group.userData.signalChanged = time;
    }
    const elapsed = time - (target.group.userData.signalChanged || 0);
    const color = status === 'complete' ? '#61e99b' : status === 'locked' ? '#e05f53' : '#e8bc70';
    const intensity =
      status === 'complete'
        ? elapsed < 2.4
          ? 1.1 + Math.sin(elapsed * 15) ** 2 * 2
          : 0.7
        : status === 'locked'
          ? 0.55 + Math.sin(time * 3) ** 2 * 0.25
          : 1 + Math.sin(time * 4) * 0.2;
    for (const object of [target.core, target.ring]) {
      object.material.emissive?.set(color);
      object.material.color?.set(color);
      if ('emissiveIntensity' in object.material) object.material.emissiveIntensity = intensity;
    }
  }
}
