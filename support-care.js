const machines = new Set([
  'droid',
  'security',
  'heavy',
  'sniper',
  'rocket',
  'commando',
  'droideka',
  'spider',
  'stap',
  'probe',
]);
export function isFieldHealer(unit) {
  return ['repair', 'clone-medic'].includes(unit.variant);
}
export function treatmentCompatible(healer, patient) {
  if (
    !patient ||
    !(patient.hp > 0) ||
    patient.dead ||
    patient.objectiveBoss ||
    patient.duelHero ||
    patient.arenaGiant
  )
    return false;
  if (healer.variant === 'clone-medic') return patient.faction === 'republic';
  if (healer.variant === 'repair')
    return patient.faction !== 'republic' && machines.has(patient.kind);
  return false;
}
export function treatmentVisible(healer, patient, clear) {
  return (
    !clear ||
    clear(
      healer.root.position.clone().add({ x: 0, y: 1.2, z: 0 }),
      patient.root.position.clone().add({ x: 0, y: 1.2, z: 0 })
    )
  );
}
