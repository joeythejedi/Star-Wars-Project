export const disciplines = {
  plo: [
    {
      id: 'guardian',
      name: 'Shelter keeper',
      description: 'An additional 20 vitality and economical guard support rescue play.',
      healthBonus: 20,
      guardDrain: 4,
    },
    {
      id: 'wolfpack',
      name: 'Wolfpack rally',
      description:
        'A longer riposte window and stronger counters reward defending a rescue position.',
      riposteWindow: 3,
      riposteMultiplier: 3.2,
    },
  ],
  obiwan: [
    {
      id: 'soresu',
      name: 'Soresu patience',
      description:
        'Maintaining guard drains only 2 Force per second. Ripostes remain ready for 3 seconds.',
      guardDrain: 2,
      riposteWindow: 3,
    },
    {
      id: 'negotiator',
      name: 'Decisive reply',
      description:
        'Riposte strikes multiply base saber damage by 3.5. Force pushes cover a wider angle.',
      riposteMultiplier: 3.5,
      pushArc: 1.5,
    },
  ],
  dooku: [
    {
      id: 'makashi',
      name: 'Makashi precision',
      description: 'Saber recovery drops to 0.24 seconds. Guard drains only 5 Force per second.',
      attackSpeed: 0.24,
      guardDrain: 5,
    },
    {
      id: 'tyranus',
      name: 'Tyranus’s judgment',
      description: 'Lightning reaches 285 units and stuns for 2 seconds.',
      lightningReach: 285,
      lightningStun: 2,
    },
  ],
  ventress: [
    {
      id: 'hunter',
      name: 'Relentless hunter',
      description:
        'Predator strike heals 14 vitality per opponent struck. Defeats restore more energy.',
      dashHeal: 14,
      killEnergy: 12,
    },
    {
      id: 'survivor',
      name: 'Nightsister survivor',
      description: '+25 vitality. Smoke veil lasts one second longer.',
      healthBonus: 25,
      dashRecovery: 0.65,
    },
  ],
  rex: [
    {
      id: 'captain',
      name: 'Brothers first',
      description: 'Squad cover fire lasts 12 seconds. Field medkits restore 50 vitality.',
      squadDuration: 12,
      medkitHeal: 50,
    },
    {
      id: 'gunslinger',
      name: 'Dual DC-17 specialist',
      description:
        'Faster alternating pistol fire and +3 damage per shot. Squad shots deal 22 damage.',
      attackSpeed: 0.12,
      boltDamage: 3,
      squadDamage: 22,
    },
  ],
  anakin: [
    {
      id: 'counter',
      name: 'Form V counter',
      description:
        'Return blaster bolts for 80 damage. A precisely timed guard restores 16 extra Force.',
      reflectionDamage: 80,
      guardBonus: 16,
    },
    {
      id: 'frontline',
      name: 'Frontline general',
      description:
        '+25 vitality. Your directional Force push covers a wider angle and pushes enemies farther.',
      healthBonus: 25,
      pushArc: 1.5,
      pushDistance: 145,
    },
  ],
  maul: [
    {
      id: 'vengeance',
      name: 'Returning vengeance',
      description: 'Saber throws cost 45 Force, fly farther, and deal more damage on both passes.',
      specialCost: 45,
      throwRange: 430,
      throwDamage: 67,
    },
    {
      id: 'whirlwind',
      name: 'Whirlwind',
      description:
        'Faster saber attacks. Every third strike deals 14 extra damage. Defeats restore additional Force.',
      attackSpeed: 0.24,
      thirdStrike: 14,
      killEnergy: 12,
    },
  ],
  ahsoka: [
    {
      id: 'flow',
      name: 'Ataru flow',
      description:
        'Acrobatic evade cooldown drops to 0.65s. Crosscut strikes deal 70 damage before rank bonuses.',
      dashRecovery: 0.65,
      crosscutDamage: 70,
    },
    {
      id: 'shoto',
      name: 'Defensive shoto',
      description:
        'Holding guard drains half as much Force. Returned bolts deal 55 damage, and pickups restore more energy.',
      guardDrain: 4,
      reflectionDamage: 55,
      pickupEnergy: 35,
    },
  ],
  plagueis: [
    {
      id: 'reservoir',
      name: 'Essence reservoir',
      description:
        'A successful circular siphon restores 40 vitality. Defeating enemies restores more Force.',
      siphonHeal: 40,
      killEnergy: 12,
    },
    {
      id: 'studies',
      name: 'Forbidden studies',
      description: 'The siphon reaches 285 units. Short-range lightning deals 6 additional damage.',
      siphonRadius: 285,
      lightningDamage: 6,
    },
  ],
  padme: [
    {
      id: 'marksman',
      name: 'Sharpshooter',
      description:
        'Blaster shots deal 8 additional damage and travel faster. Aim carefully; shots still collide with cover.',
      boltDamage: 8,
      boltSpeed: 740,
    },
    {
      id: 'diplomat',
      name: 'Diplomatic cover',
      description: 'Longer-lived decoys recharge in 5s. Stun grenades cost 35 gadget energy.',
      specialCost: 35,
      decoyDuration: 12,
      decoyCooldown: 5,
    },
  ],
};
export function getDiscipline(heroId, id) {
  return disciplines[heroId]?.find((d) => d.id === id) || null;
}
export function missionComms(state, mission) {
  const name = state.heroId;
  const opening = {
    obiwan: 'Stay patient. Protect the opening, and the people behind it.',
    dooku: 'A measured response will suffice.',
    ventress: 'No orders. No master. My choice.',
    rex: 'Check your aim. Watch your brother’s flank. We move together.',
    anakin: 'We take the objective, and we bring our people home.',
    maul: 'Control the ground. Leave them no easy answer.',
    ahsoka: 'Read the situation first. Then make the opening.',
    plagueis: 'Observe the weakness. Power is wasted without precision.',
    padme: 'Get what we came for. Give them as little as possible.',
  };
  const lines = [{ id: 'opening', when: true, text: opening[name], priority: 1 }];
  if (state.fieldReport)
    lines.push({
      id: 'field-report',
      when: state.time > 5,
      text: state.fieldReport.text,
      priority: 2,
    });
  if (state.kind === 'flight') {
    lines.push({
      id: 'heat',
      when: state.overheated,
      text: 'Cannons are overheating. Break off and let them cool.',
      priority: 3,
    });
    lines.push({
      id: 'transport',
      when: mission.flightGoal === 'escort' && state.convoy.hp < state.convoy.maxHp * 0.5,
      text: 'The transport is taking heavy fire. Stay near it and use the repair link.',
      priority: 4,
    });
    lines.push({
      id: 'ion',
      when: state.ionActive,
      text: 'Ion discharge. Get clear of the illuminated band.',
      priority: 4,
    });
  } else {
    lines.push({
      id: 'repair-droid',
      when: state.enemies.some((e) => e.kind === 'repair'),
      text: 'Repair unit in the line. It can undo your damage to nearby droids.',
      priority: 3,
    });
    lines.push({
      id: 'ion-trooper',
      when: state.enemies.some((e) => e.kind === 'disruptor'),
      text: 'Ion rounds. Guard or avoid them; a hit drains energy and disrupts abilities.',
      priority: 3,
    });
    lines.push({
      id: 'turret',
      when: state.turrets?.length > 0,
      text: 'Heavy cannon nearby. Tap USE to mount; watch its heat and dismount before you are surrounded.',
      priority: 2,
    });
    lines.push({
      id: 'droideka',
      when: state.enemies.some((e) => e.kind === 'droideka'),
      text:
        name === 'rex'
          ? 'Shielded droid. Keep cover and work around its firing line.'
          : name === 'padme'
            ? 'A shielded droid. Stun it before committing to a shot.'
            : 'Shielded droid. Break its guard with your ability before closing in.',
      priority: 2,
    });
    lines.push({
      id: 'grenadier',
      when: state.enemies.some((e) => e.kind === 'grenadier'),
      text: 'Grenadier. Move out of the marked blast zone.',
      priority: 2,
    });
    lines.push({
      id: 'alarm',
      when: mission.stealth && state.alarm,
      text: 'We have been detected. The quiet route is gone; the objective is still there.',
      priority: 3,
    });
    lines.push({
      id: 'beacon',
      when: state.beacon && state.beacon.hp < 100,
      text: 'The beacon is failing. Draw fire away and repair it while there is time.',
      priority: 4,
    });
    lines.push({
      id: 'escort-wait',
      when: mission.mode === 'escort' && !state.follow,
      text: 'Keep them behind cover. Call them forward when the route is clear.',
      priority: 2,
    });
    lines.push({
      id: 'relay',
      when:
        mission.mode === 'sabotage' &&
        state.relays.length > 0 &&
        state.relays.every((r) => r.progress >= 1),
      text: 'The controls are down. Move to extraction; do not stay for another fight.',
      priority: 4,
    });
    lines.push({
      id: 'decode',
      when: state.console?.segments === 3,
      text: 'The record is decoded. Take it and leave.',
      priority: 4,
    });
    lines.push({
      id: 'control',
      when: mission.mode === 'control' && state.relays.some((r) => r.progress >= 1),
      text: 'That node is ours. Use its supporting fire to take the next one.',
      priority: 2,
    });
  }
  lines.push({
    id: 'hurt',
    when: state.hp < state.maxHp * 0.3,
    text:
      name === 'rex'
        ? 'Get to cover. Use the field medkit if equipment energy allows.'
        : name === 'plagueis'
          ? 'Survival first. Find a target for the siphon.'
          : name === 'padme'
            ? 'Too exposed. Break their sightline and use a decoy.'
            : 'Too much damage. Find cover and a vitality pickup.',
    priority: 5,
  });
  return lines.filter((line) => line.when);
}

// Short deployment advice follows the actual mission rules and equipped character.
export function deploymentIntel(hero, mission) {
  const equipment =
    mission.mode === 'operation'
      ? 'A connected adventure with saved stage checkpoints. Every deployed failure still costs a campaign life. Choices persist across retries.'
      : mission.mode === 'minigame'
        ? {
            diplomacy:
              'Choose a response with A/D or arrows, then confirm with Space or F. Every wrong or late answer costs confidence.',
            containment:
              'Use only A/D or arrows to follow the erratic blue field with the gold needle. Expect hesitations and sudden reversals.',
            splice:
              'Use WASD or arrows to select a tile, Space to rotate it and F to run the splice. Connect IN to OUT; wrong submissions cost integrity.',
            speeder:
              'Change lanes with A/D or arrows. Space jumps low barriers; tall containers must be avoided.',
          }[mission.game]
        : mission.mode === 'flight'
          ? 'Cannons build heat. Fire in bursts; reserve energy for shields and transport repairs.'
          : mission.forceOnly
            ? 'You are disarmed. Use Force and thrown power cells; saber attacks are unavailable.'
            : {
                plo: 'E creates Force shelter around a rescue position. Q rallies nearby allies; B extends an active shelter. Environmental damage still needs to be avoided.',
                anakin:
                  'Face incoming fire while guarding. Aim returned bolts yourself; a freshly raised guard rewards good timing.',
                maul: 'Your thrown saber leaves you unable to guard or swing until it returns. Throw from a safe position.',
                ahsoka:
                  'Stay mobile. Crosscut passes through enemies; avoid ending your dash inside a firing lane.',
                plagueis:
                  'Lightning reaches a short cone in front of you. Close in using cover; the circular siphon heals only when it reaches enemies.',
                obiwan:
                  'Guard to prime a riposte, then release guard and strike within two seconds. Maintaining your guard drains less Force.',
                dooku:
                  'Use the long, narrow saber strike precisely. E projects forward lightning; it does not hit targets behind you.',
                ventress:
                  'Predator strike heals only when it strikes an opponent. Use both blades and keep moving.',
                rex: 'Aim both DC-17 pistols manually. E calls squad cover fire; R spends 30 equipment energy on a medkit. Cover reduces damage but does not reflect bolts.',
                padme:
                  'Aim every blaster shot. Cover reduces damage; stun grenades and decoys create room to move.',
              }[hero.id];
  const orders =
    {
      minigame: mission.objective,
      assault: 'Clear the hostile detachment. Use obstacles to break enemy firing lines.',
      sabotage:
        'Disable every marked control, then enter extraction. Defeating enemies alone will not complete the operation.',
      decrypt:
        'Use the console when its marker reaches the blue window. Three successes unlock extraction; mistakes cost time.',
      control:
        'Clear enemies near each node, then hold USE to capture it. Captured guns support your advance.',
      escort:
        'At least two civilians must escape. USE switches follow and wait; move them between safe positions.',
      pursuit:
        'Close the distance and tap USE within reach of the courier. Fighting patrols costs pursuit time.',
      duel: 'Read the opponent’s warning before committing. Leave enough energy to escape the counterattack.',
      holdout:
        'Survive until extraction. Avoid chasing reinforcements away from a defensible position.',
      survival: 'Survive the encounter. Do not trade all your vitality for damage.',
      flight:
        mission.flightGoal === 'escort'
          ? 'Stay near the transport and repair with USE when needed.'
          : 'Follow the mission objective; surviving alone does not guarantee victory.',
    }[mission.mode] || mission.objective;
  return {
    equipment,
    orders: mission.protectObjective
      ? orders + ' The defense beacon must survive; hold USE nearby to repair it.'
      : orders,
  };
}
