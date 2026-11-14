const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function createHeroCombat(hero) {
  return {
    stance: hero === 'dooku' ? 'measured' : hero === 'plagueis' ? 'conserve' : 'sweep',
    aggression: 0,
    resolve: 0,
    gadget: 'stun',
    smoke: [],
    tripwires: [],
    styleHeld: false,
    styleNotice: '',
    styleNoticeTime: 0,
    combatClock: 0,
    shelterTime: 0,
    shelterX: 0,
    shelterY: 0,
    focusTarget: null,
    rhythm: 0,
    rhythmClock: 0,
    tacticalMode: 'assault',
    charge: 0,
  };
}
export function stepHeroCombat(s, input, dt, m) {
  s.forceOnly = !!m.forceOnly;
  s.shelterTime = Math.max(0, (s.shelterTime || 0) - dt);
  s.resolve = Math.max(0, s.resolve - dt);
  s.styleNoticeTime = Math.max(0, s.styleNoticeTime - dt);
  s.combatClock = Math.max(0, s.combatClock - dt);
  s.rhythmClock = Math.max(0, s.rhythmClock - dt);
  if (!s.rhythmClock) s.rhythm = 0;
  if (s.heroId === 'anakin' && !s.combatClock) s.aggression = Math.max(0, s.aggression - dt * 8);
  if (input.boost && !s.styleHeld && !s.interacting && s.mountedTurret === null) {
    if (s.heroId === 'maul' && !m.forceOnly && !s.saber) {
      s.stance = s.stance === 'sweep' ? 'precision' : 'sweep';
      notice(s, s.stance === 'sweep' ? 'SWEEP · WIDE CONTROL' : 'PRECISION · LONG REACH');
    } else if (s.heroId === 'anakin') {
      if (s.aggression >= 60) {
        s.aggression = 0;
        s.resolve = 6;
        s.stamina = Math.min(100, s.stamina + 35);
        notice(s, 'CONTROL RESTORED · SIX-SECOND DEFENSIVE WINDOW');
      } else notice(s, 'Build 60 aggression before regaining control.');
    } else if (s.heroId === 'plo') {
      if (s.shelterTime > 0 && s.combatClock === 0 && s.stamina >= 25) {
        s.shelterTime = Math.min(10, s.shelterTime + 3);
        s.stamina -= 25;
        s.combatClock = 8;
        notice(s, 'SHELTER EXTENDED · HOLD THE RESCUE POSITION');
      } else notice(s, 'E places a shelter; B extends it at a stamina cost.');
    } else if (s.heroId === 'padme') {
      const modes = ['stun', 'smoke', 'tripwire'];
      s.gadget = modes[(modes.indexOf(s.gadget) + 1) % modes.length];
      notice(s, 'GADGET: ' + s.gadget.toUpperCase());
    } else if (s.heroId === 'rex') {
      s.tacticalMode = s.tacticalMode === 'assault' ? 'support' : 'assault';
      notice(
        s,
        s.tacticalMode === 'support'
          ? 'SUPPORT · BETTER SQUAD FIRE / SLOWER PISTOLS'
          : 'ASSAULT · FASTER PERSONAL FIRE'
      );
    } else if (s.heroId === 'obiwan') {
      if (s.riposte > 0) {
        s.resolve = 5;
        s.riposte = 0;
        s.stamina = Math.min(100, s.stamina + 25);
        notice(s, 'SORESU FOCUS · GUARD CONSERVES ENERGY');
      } else notice(s, 'Block a strike to earn Soresu focus.');
    } else if (s.heroId === 'ventress') {
      const p = s.enemies
        .filter((e) => !e.dead)
        .sort((a, b) => distance(a, input.aim || s) - distance(b, input.aim || s))[0];
      if (p) {
        s.focusTarget = p.id;
        notice(s, 'PREY MARKED · BONUS DAMAGE; NO HEAL FROM UNMARKED TARGETS');
      }
    } else if (s.heroId === 'ahsoka') {
      if (s.rhythm >= 3) {
        s.resolve = 4;
        s.rhythm = 0;
        s.stamina = Math.min(100, s.stamina + 25);
        notice(s, 'FLOW · FOUR SECONDS OF FASTER RECOVERY');
      } else notice(s, 'Land three successive strikes to enter flow.');
    } else if (s.heroId === 'dooku') {
      s.stance = s.stance === 'measured' ? 'pressure' : 'measured';
      notice(
        s,
        s.stance === 'measured'
          ? 'MEASURED · STRONGER AT SABER TIP'
          : 'PRESSURE · FASTER, LESS DAMAGE'
      );
    } else if (s.heroId === 'plagueis') {
      s.stance = s.stance === 'conserve' ? 'surge' : 'conserve';
      notice(
        s,
        s.stance === 'surge'
          ? 'SURGE · STRONGER LIGHTNING DRAINS ENERGY'
          : 'CONSERVE · STANDARD LIGHTNING'
      );
    }
  }
  s.styleHeld = !!input.boost;
  for (const cloud of s.smoke) cloud.life -= dt;
  s.smoke = s.smoke.filter((c) => c.life > 0);
  s.concealed = s.smoke.some((c) => distance(c, s) < c.radius);
  for (const wire of s.tripwires) {
    wire.life -= dt;
    const target = s.enemies.find((e) => !e.dead && distance(e, wire) < 50);
    if (target) {
      target.stun = Math.max(target.stun || 0, 3);
      target.guardBroken = 3;
      wire.life = 0;
      s.texts.push({ x: target.x, y: target.y - 30, text: 'TRIPPED', life: 1, color: '#aedbe7' });
    }
  }
  s.tripwires = s.tripwires.filter((w) => w.life > 0);
}
export function notice(s, text) {
  s.styleNotice = text;
  s.styleNoticeTime = 2.5;
}
export function outgoingMultiplier(s, e) {
  if (s.heroId === 'anakin') {
    s.aggression = Math.min(100, s.aggression + 9);
    s.combatClock = 3;
    return 1 + s.aggression / 300;
  }
  if (s.heroId === 'maul') return s.stance === 'precision' ? 1.25 : 0.92;
  if (s.heroId === 'ventress') return s.focusTarget === e.id ? 1.35 : 1;
  if (s.heroId === 'ahsoka') {
    s.rhythm = Math.min(3, s.rhythm + 1);
    s.rhythmClock = 3;
    return s.resolve > 0 ? 1.12 : 1;
  }
  if (s.heroId === 'dooku')
    return s.stance === 'pressure'
      ? 0.85
      : s.stance === 'measured' && distance(s, e) > 85
        ? 1.3
        : 1;
  if (s.heroId === 'plagueis' && s.stance === 'surge' && s.force >= 3) {
    s.force -= 3;
    return 1.4;
  }
  return 1;
}
export function castPadmeGadget(s) {
  if (s.heroId !== 'padme' || s.gadget === 'stun') return false;
  if (s.gadget === 'smoke')
    s.smoke.push({
      x: s.x + Math.cos(s.angle) * 65,
      y: s.y + Math.sin(s.angle) * 65,
      radius: 110,
      life: 8,
    });
  else {
    s.tripwires.push({
      x: s.x + Math.cos(s.angle) * 65,
      y: s.y + Math.sin(s.angle) * 65,
      life: 18,
    });
    s.tripwires = s.tripwires.slice(-2);
  }
  s.specialCooldown = s.gadget === 'smoke' ? 7 : 6;
  return true;
}
export function heroStatus(s) {
  if (s.heroId === 'maul' && s.forceOnly) return 'SABERLESS ESCAPE · FORCE AND DEBRIS';
  const text = {
    plo:
      s.shelterTime > 0
        ? 'FORCE SHELTER ' + Math.ceil(s.shelterTime) + 's · B EXTENDS'
        : 'E SHELTER / Q WOLFPACK RALLY',
    maul:
      s.stance === 'precision'
        ? 'PRECISION · 120 REACH / NARROW ARC'
        : 'SWEEP · WIDE DOUBLE-BLADE CONTROL',
    anakin: `AGGRESSION ${Math.round(s.aggression)}%${s.resolve > 0 ? ' · CONTROL ' + Math.ceil(s.resolve) + 's' : s.aggression >= 70 ? ' · EXPOSED DEFENSE' : ''}`,
    padme: `${s.gadget?.toUpperCase()} GADGET · E DEPLOYS / R DECOY`,
    rex:
      s.tacticalMode === 'support'
        ? 'SUPPORT · STRONGER SQUAD / SLOWER PISTOLS'
        : 'ASSAULT · PERSONAL FIRE',
    obiwan: s.resolve > 0 ? 'SORESU FOCUS ' + Math.ceil(s.resolve) + 's' : 'BLOCK TO PRIME FOCUS',
    ventress: s.focusTarget === null ? 'MARK PREY WITH B' : 'MARKED PREY · ' + s.focusTarget,
    ahsoka: `RHYTHM ${s.rhythm}/3${s.resolve > 0 ? ' · FLOW ' + Math.ceil(s.resolve) + 's' : ''}`,
    dooku:
      s.stance === 'measured'
        ? 'MEASURED · KEEP SABER-TIP DISTANCE'
        : 'PRESSURE · FAST CLOSE FENCING',
    plagueis: s.stance === 'surge' ? 'LIGHTNING SURGE · ENERGY PER HIT' : 'CONSERVED LIGHTNING',
  }[s.heroId];
  return s.styleNoticeTime > 0 ? s.styleNotice : text || '';
}
export function drawHeroSystems(c, s) {
  c.save();
  if (s.shelterTime > 0) {
    c.fillStyle = '#72cce822';
    c.strokeStyle = '#a6efff';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(s.shelterX, s.shelterY, 135, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  for (const p of s.smoke) {
    const g = c.createRadialGradient(p.x, p.y, 8, p.x, p.y, p.radius);
    g.addColorStop(0, '#a6c6ce42');
    g.addColorStop(1, '#89aebb00');
    c.fillStyle = g;
    c.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
    c.strokeStyle = '#b4d9e344';
    c.setLineDash([5, 7]);
    c.beginPath();
    c.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  }
  for (const p of s.tripwires) {
    c.strokeStyle = '#8bd8e2';
    c.lineWidth = 2;
    c.setLineDash([4, 3]);
    c.beginPath();
    c.moveTo(p.x - 30, p.y);
    c.lineTo(p.x + 30, p.y);
    c.stroke();
    c.setLineDash([]);
  }
  if (s.focusTarget !== null) {
    const p = s.enemies.find((e) => !e.dead && e.id === s.focusTarget);
    if (p) {
      c.strokeStyle = '#efb3db';
      c.beginPath();
      c.arc(p.x, p.y, 32, 0, Math.PI * 2);
      c.stroke();
    }
  }
  if (s.heroId === 'anakin') {
    c.fillStyle = '#152839';
    c.fillRect(s.x - 22, s.y + 37, 44, 3);
    c.fillStyle = s.aggression >= 70 ? '#e6a283' : '#e4c18c';
    c.fillRect(s.x - 22, s.y + 37, (44 * s.aggression) / 100, 3);
  }
  c.restore();
}

export function heroSpecialCost(s, discipline = {}) {
  return s.heroId === 'padme' && s.gadget !== 'stun'
    ? s.gadget === 'smoke'
      ? 30
      : 35
    : discipline.specialCost || (['rex', 'padme'].includes(s.heroId) ? 45 : 55);
}
