// Encounter health is independent of camera targeting and transient mission notices.
export function encounterHealthEntries(enemies, escort, names = {}, defence = null) {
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
      hint:
        unit.duelHero === 'durge' && unit.regrowTime > 0
          ? unit.hp >= unit.maxHp
            ? 'Health full · pressure breaks regrowth'
            : (unit.regrowth?.quiet || 0) < 2
              ? 'Regrowth suppressed · keep hitting to break it'
              : 'Regrowing · sustained hits break the channel'
          : '',
    }));
  if (escort && !escort.down && escort.hp > 0)
    entries.push({
      unit: escort,
      name: escort.name || 'Mission escort',
      role: escort.fieldSupply ? 'DEFEND' : 'ESCORT',
      hint:
        escort.fieldSupply && escort.hp < escort.maxHp
          ? 'Hold F nearby to repair · uses ability energy'
          : '',
    });
  if (defence)
    entries.push({
      unit: defence,
      name: 'Evacuation uplink',
      role: 'DEFEND',
      hint: defence.hp < defence.maxHp ? 'Hold F nearby to repair · uses ability energy' : '',
    });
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
      for (const { unit, name, role, hint } of entries) {
        let row = rows.get(unit);
        if (!row) {
          row = document.createElement('div');
          row.innerHTML = '<strong></strong><span></span><progress></progress><small></small>';
          rows.set(unit, row);
          panel.append(row);
        }
        const hp = Math.max(0, Math.min(unit.maxHp, unit.hp));
        row.dataset.role = role;
        row.dataset.critical = String(role === 'DEFEND' && hp <= unit.maxHp * 0.25);
        row.querySelector('strong').textContent = `${role} · ${name}`;
        row.querySelector('span').textContent =
          role === 'DEFEND'
            ? `${hp <= unit.maxHp * 0.25 ? 'CRITICAL · ' : ''}${Math.ceil((hp / unit.maxHp) * 100)}% integrity`
            : `${Math.ceil(hp)} / ${Math.ceil(unit.maxHp)} HP`;
        row.querySelector('small').hidden = !hint;
        row.querySelector('small').textContent = hint || '';
        const bar = row.querySelector('progress');
        bar.max = unit.maxHp;
        bar.value = hp;
        bar.setAttribute('aria-label', `${name} health`);
      }
    },
  };
}
