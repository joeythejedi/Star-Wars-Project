// Encounter health is independent of camera targeting and transient mission notices.
export function encounterHealthEntries(enemies, escort, names = {}) {
  const entries = enemies
    .filter(
      (unit) =>
        !unit.dead &&
        unit.hp > 0 &&
        (unit.objectiveBoss || unit.kind === 'boss' || unit.operationLeader)
    )
    .map((unit) => ({
      unit,
      name: unit.foundryBoss
        ? 'Furnace Guardian · IG-100'
        : names[unit.variant || unit.kind] || unit.name || 'Commander',
      role: 'BOSS',
    }));
  if (escort && !escort.down && escort.hp > 0)
    entries.push({ unit: escort, name: escort.name || 'Mission escort', role: 'ESCORT' });
  return entries.filter(({ unit }) => Number.isFinite(unit.maxHp) && unit.maxHp > 0);
}

export function createEncounterHealthHUD(parent) {
  const panel = document.createElement('aside');
  panel.id = 'encounter-health';
  panel.setAttribute('aria-label', 'Important encounter health');
  parent.append(panel);
  const rows = new Map();
  return {
    update(entries, visible) {
      panel.hidden = !visible || entries.length === 0;
      const active = new Set(entries.map(({ unit }) => unit));
      for (const [unit, row] of rows)
        if (!active.has(unit)) {
          row.remove();
          rows.delete(unit);
        }
      for (const { unit, name, role } of entries) {
        let row = rows.get(unit);
        if (!row) {
          row = document.createElement('div');
          row.innerHTML = '<strong></strong><span></span><progress></progress>';
          rows.set(unit, row);
          panel.append(row);
        }
        const hp = Math.max(0, Math.min(unit.maxHp, unit.hp));
        row.dataset.role = role;
        row.querySelector('strong').textContent = `${role} · ${name}`;
        row.querySelector('span').textContent = `${Math.ceil(hp)} / ${Math.ceil(unit.maxHp)} HP`;
        const bar = row.querySelector('progress');
        bar.max = unit.maxHp;
        bar.value = hp;
        bar.setAttribute('aria-label', `${name} health`);
      }
    },
  };
}
