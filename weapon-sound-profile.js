export function weaponSoundProfile(hero, enemy = false) {
  if (enemy) return { start: 850, end: 95, body: 150, duration: 0.12, wave: 'square', noise: 1800 };
  if (['tarfful', 'embo', 'bossk', 'durge'].includes(hero))
    return { start: 720, end: 65, body: 110, duration: 0.19, wave: 'sawtooth', noise: 1700 };
  if (['cody', 'wrecker', 'commandos'].includes(hero))
    return { start: 980, end: 70, body: 145, duration: 0.14, wave: 'sawtooth', noise: 2400 };
  if (['padme', 'aurra', 'bokatan', 'cadbane', 'jango', 'rex'].includes(hero))
    return { start: 1750, end: 140, body: 260, duration: 0.075, wave: 'triangle', noise: 3400 };
  return { start: 1300, end: 105, body: 200, duration: 0.1, wave: 'sawtooth', noise: 2300 };
}
