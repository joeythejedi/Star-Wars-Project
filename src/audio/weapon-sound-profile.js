export function weaponSoundProfile(hero, enemy = false) {
  const specific = {
    geonosian: { start: 460, end: 220, body: 98, duration: 0.21, wave: 'sine', noise: 900 },
    'imperial-incinerator': {
      start: 110,
      end: 48,
      body: 65,
      duration: 0.24,
      wave: 'sawtooth',
      noise: 800,
    },
    'ig-assassin-marksman': {
      start: 2300,
      end: 95,
      body: 180,
      duration: 0.2,
      wave: 'square',
      noise: 4200,
    },
    'imperial-shield-suppressor': {
      start: 680,
      end: 190,
      body: 125,
      duration: 0.16,
      wave: 'triangle',
      noise: 1400,
    },
    'nightsister-thorn-adept': {
      start: 970,
      end: 330,
      body: 210,
      duration: 0.23,
      wave: 'sine',
      noise: 3200,
    },
  }[hero];
  if (specific) return specific;
  if (enemy) return { start: 850, end: 95, body: 150, duration: 0.12, wave: 'square', noise: 1800 };
  if (['tarfful', 'embo', 'bossk', 'durge'].includes(hero))
    return { start: 720, end: 65, body: 110, duration: 0.19, wave: 'sawtooth', noise: 1700 };
  if (['cody', 'wrecker', 'commandos'].includes(hero))
    return { start: 980, end: 70, body: 145, duration: 0.14, wave: 'sawtooth', noise: 2400 };
  if (['padme', 'aurra', 'bokatan', 'cadbane', 'jango', 'rex'].includes(hero))
    return { start: 1750, end: 140, body: 260, duration: 0.075, wave: 'triangle', noise: 3400 };
  return { start: 1300, end: 105, body: 200, duration: 0.1, wave: 'sawtooth', noise: 2300 };
}
