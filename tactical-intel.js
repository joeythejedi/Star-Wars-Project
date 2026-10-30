// The map is an observation of the live squad, not a second source of combat state.
export function squadMapMarkers(members = []) {
  if (!Array.isArray(members)) return [];
  return members.flatMap((unit, index) => {
    const position = unit?.root?.position;
    if (
      unit?.dead ||
      unit?.root?.visible === false ||
      !Number.isFinite(position?.x) ||
      !Number.isFinite(position?.z)
    )
      return [];
    return [
      {
        x: position.x,
        z: position.z,
        name:
          typeof unit.name === 'string' && unit.name.trim()
            ? unit.name.trim()
            : `Squadmate ${index + 1}`,
        down: unit.down === true,
      },
    ];
  });
}
