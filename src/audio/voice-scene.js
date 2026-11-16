import { expansionEnemies } from '../combat/expansion-enemies.js';
import { tacticalLineAllowed } from './voice-tactical-context.js';
import { voiceContent } from './voice-content.js';
export function enemyVoice(enemy) {
  if (enemy.root?.userData?.eraVoice) return enemy.root.userData.eraVoice;
  const voice = expansionEnemies[enemy.variant || enemy.kind]?.voice;
  if (voice) return voice;
  if (enemy.root?.userData?.eraEnemy)
    return enemy.variant.startsWith('jedi') || enemy.variant.startsWith('temple')
      ? 'enemy-jedi'
      : enemy.variant.startsWith('sith')
        ? 'enemy-sith'
        : enemy.variant.includes('probe')
          ? 'enemy-commando'
          : enemy.variant.startsWith('exchange') || enemy.variant === 'mandalorian-raider'
            ? 'enemy-exchange'
            : 'enemy-republic-old';
  if (voiceContent[enemy.duelHero]) return enemy.duelHero;
  if (voiceContent[enemy.kind]) return enemy.kind;
  const id = enemy.variant || enemy.kind || '';
  if (id.startsWith('boss-') && voiceContent[id.slice(5)]) return id.slice(5);
  if (id === 'fallen-anakin') return 'anakin';
  if (id.startsWith('clone-') || enemy.faction === 'republic') return 'enemy-clone';
  if (/geonosian/.test(id)) return 'enemy-geonosian';
  if (/mandalorian/.test(id)) return 'enemy-mandalorian';
  if (/umbaran|pirate|raider|hunter/.test(id)) return 'enemy-raider';
  if (/creature|beast|wampa|rancor|hatchling/.test(id)) return 'enemy-creature';
  if (/commando|assassin/.test(id)) return 'enemy-commando';
  if (/droideka/.test(id)) return 'enemy-droideka';
  if (/boss-(relief|pirate|hunt|florrum)/.test(id)) return 'enemy-raider';
  if (enemy.kind === 'heavy') return 'enemy-heavy';
  if (/boss|magna|grievous/.test(id)) return 'enemy-magna';
  if (/heavy|spider|crab/.test(id)) return 'enemy-heavy';
  return 'enemy-droid';
}
export function residentVoice(resident) {
  if (resident.animal) {
    const species = (resident.species || resident.name || '').toLowerCase();
    const specific = 'wildlife-' + species;
    if (voiceContent[specific]) return specific;
    if (
      [
        'lava-flea',
        'mouse-droid-beetle',
        'scrap-crab',
        'energy-spider',
        'krykna-hatchling',
      ].includes(species)
    )
      return 'wildlife-wyyyschokk';
    if (/bird|nuna|glider|mynock|manta|bogwing|convoree|kamino-skate|tibidee|shyrack/.test(species))
      return 'wildlife-bird';
    if (/scurrier|small|porg|loth.cat|gizka|tooka|voorpak|neek/.test(species))
      return 'wildlife-small';
    if (['loth-wolf', 'ferrazid-hound'].includes(species)) return 'wildlife-kath-hound';
    return 'wildlife-grazer';
  }
  const species = (resident.localSpecies || '').toLowerCase();
  if (voiceContent['civilian-' + species]) return 'civilian-' + species;
  if (species === 'kaminoan') return 'civilian-kaminoan';
  if (species === 'twilek') return 'civilian-twilek';
  if (/droid/.test(species)) return 'civilian-droid';
  if (
    /rodian|moncal|gungan|geonosian|ithorian|sullustan|duros|togruta|pauan|utai|quarren|lurmen|aleena|iktotchi|dug|gran|skakoan|felucian|muun|neimoidian/.test(
      species
    )
  )
    return 'civilian-alien';
  return 'civilian-human';
}
export function createSceneVoices(voices, random = Math.random) {
  let combatClock = 8,
    lifeClock = 15,
    alarmClock = 0;
  return {
    reset() {
      combatClock = 8;
      lifeClock = 15;
      alarmClock = 0;
    },
    alarm(point, residents = []) {
      if (alarmClock > 0) return;
      alarmClock = 12;
      const near = residents.filter(
        (c) => c.root.visible && !c.evacuated && c.root.position.distanceTo(point) < 18
      );
      if (!near.length) return;
      const c = near[Math.floor(random() * near.length)];
      voices.emit('death', {
        speaker: residentVoice(c),
        position: c.root.position,
        chance: 0.5,
        gain: c.animal ? 0.22 : 0.35,
      });
    },
    casualty(enemy, player) {
      if (enemy.root.position.distanceTo(player) > 28) return;
      const speaker = enemyVoice(enemy);
      voices.emit(voiceContent[speaker]?.lines.death ? 'death' : 'hurt', {
        speaker,
        gain: 0.6,
        position: enemy.root.position,
      });
    },
    update(dt, player, enemies = [], residents = [], quiet = false) {
      combatClock -= dt;
      lifeClock -= dt;
      alarmClock = Math.max(0, alarmClock - dt);
      if (quiet) return;
      if (combatClock <= 0) {
        combatClock = 10 + random() * 8;
        const near = enemies.filter(
          (e) => !e.dead && e.root.visible && e.root.position.distanceTo(player) < 24
        );
        if (near.length) {
          const enemy = near[Math.floor(random() * near.length)];
          const speaker = enemyVoice(enemy);
          voices.emit(voiceContent[speaker]?.lines.combat ? 'combat' : 'attack', {
            speaker,
            position: enemy.root.position,
            chance: 0.7,
            gain: 0.45,
            lineAllowed: (text) => tacticalLineAllowed(text, enemy, player),
          });
        }
      }
      if (lifeClock <= 0) {
        lifeClock = 25 + random() * 30;
        const near = residents.filter(
          (c) => c.root.visible && c.root.position.distanceTo(player) < 16 && !c.evacuated
        );
        if (near.length) {
          const c = near[Math.floor(random() * near.length)];
          voices.emit(c.mood === 'fleeing' ? 'death' : 'combat', {
            speaker: residentVoice(c),
            position: c.root.position,
            chance: 0.6,
            gain: c.animal ? 0.22 : 0.35,
          });
        }
      }
    },
  };
}
