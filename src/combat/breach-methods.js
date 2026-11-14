const force = new Set(['anakin', 'obiwan', 'ahsoka', 'maul', 'ventress', 'savage']);
const electric = new Set(['plagueis', 'dooku', 'sidious']);
export function breachMethod(hero) {
  if (force.has(hero))
    return {
      id: 'force',
      label: 'Force-lift shutter',
      seconds: 2.5,
      cost: 20,
      quiet: true,
      instruction:
        'Hold F to lift the shutter with the Force. Costs 20 energy; avoids the breach alarm.',
    };
  if (electric.has(hero))
    return {
      id: 'overload',
      label: 'Overload shutter motor',
      seconds: 2,
      cost: 25,
      quiet: true,
      instruction: 'Hold F to overload the motor. Costs 25 energy; disables the alarm circuit.',
    };
  if (['rex', 'padme'].includes(hero))
    return {
      id: 'slice',
      label: 'Slice shutter controls',
      seconds: 0.7,
      cost: 0,
      quiet: true,
      instruction:
        'Hold F to access the lock, then solve the slicing challenge. A successful slice prevents the breach alarm.',
    };
  if (['cadbane', 'jango'].includes(hero))
    return {
      id: 'thermal',
      label: 'Place thermal cutter',
      seconds: 1.5,
      cost: 15,
      quiet: false,
      instruction:
        'Hold F to cut the lock. Costs 15 energy; fast, but the alarm brings reinforcements.',
    };
  return {
    id: 'rend',
    label: 'Tear through shutter',
    seconds: 2,
    cost: 0,
    quiet: false,
    instruction: 'Hold F to tear open the shutter. The breach alarm will bring reinforcements.',
  };
}
