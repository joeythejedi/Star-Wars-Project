export function squadRescueEntries(members, player) {
  return members
    .filter((unit) => unit.down && !unit.dead)
    .map((unit) => ({
      unit,
      name: unit.name || 'Squadmate',
      distance: Math.hypot(
        unit.root.position.x - player.x,
        unit.root.position.y - player.y,
        unit.root.position.z - player.z
      ),
      remaining: Math.max(0, Math.min(5, unit.bleedout)),
      progress: Math.max(0, Math.min(1, unit.reviveProgress / 2.5)),
      reviving: !!unit.reviving,
    }))
    .sort((a, b) => a.remaining - b.remaining || a.distance - b.distance);
}

// A casualty's urgency must remain readable after ordinary squad notices expire.
export function createSquadRescueHUD(parent) {
  const panel = document.createElement('aside');
  panel.id = 'squad-rescue';
  panel.hidden = true;
  const heading = document.createElement('strong');
  heading.setAttribute('role', 'status');
  const list = document.createElement('div');
  panel.append(heading, list);
  parent.prepend(panel);
  return {
    update(entries, visible) {
      panel.hidden = !visible || entries.length === 0;
      const title = entries.length
        ? `${entries.length} SQUADMATE${entries.length === 1 ? '' : 'S'} DOWN`
        : '';
      if (heading.textContent !== title) heading.textContent = title;
      // Keep the urgent corner compact; sort by the shortest rescue deadline.
      const shown = entries.slice(0, 2);
      while (list.children.length > shown.length) list.lastElementChild.remove();
      shown.forEach((entry, index) => {
        let row = list.children[index];
        if (!row) {
          row = document.createElement('div');
          row.innerHTML = '<b></b><span></span><progress max="1"></progress>';
          list.append(row);
        }
        row.dataset.urgent = String(!entry.reviving && entry.remaining <= 2);
        row.querySelector('b').textContent = `${entry.name} · ${Math.ceil(entry.distance)}m`;
        row.querySelector('span').textContent = entry.reviving
          ? `REVIVING · ${(2.5 * (1 - entry.progress)).toFixed(1)}s remaining`
          : `LOST IN ${entry.remaining.toFixed(1)}s · hold F nearby with a clear path`;
        const bar = row.querySelector('progress');
        bar.value = entry.reviving ? entry.progress : entry.remaining / 5;
        bar.setAttribute(
          'aria-label',
          `${entry.name} ${entry.reviving ? 'revival progress' : 'rescue time remaining'}`
        );
      });
    },
  };
}
