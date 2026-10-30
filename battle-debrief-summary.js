// A mission-end snapshot only. It never settles losses or writes a save.
export function summarizeSquad(members = []) {
  const rows = (Array.isArray(members) ? members : []).filter(Boolean).map((unit, index) => ({
    name:
      typeof unit.name === 'string' && unit.name.trim()
        ? unit.name.trim()
        : `Squadmate ${index + 1}`,
    status: unit.dead ? 'lost' : unit.down ? 'down' : 'ready',
  }));
  return {
    members: rows,
    ready: rows.filter((row) => row.status === 'ready').length,
    down: rows.filter((row) => row.status === 'down').length,
    lost: rows.filter((row) => row.status === 'lost').length,
  };
}
