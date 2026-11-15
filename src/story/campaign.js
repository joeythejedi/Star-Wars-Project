import { storyFieldChapters } from './story-field-content.js';
import { storyTrailChapters } from './story-trails.js';
import {
  cloneWarsHeroes,
  cloneWarsCharacters,
} from '../characters/definitions/clone-wars-roster.js';
import { tarffulHero } from '../characters/definitions/tarfful-content.js';
import { vaderHero } from '../characters/definitions/vader-content.js';
import { huntersWitchesHeroes } from '../characters/definitions/hunters-witches-content.js';
import { yodaHero } from '../characters/definitions/temple-content.js';
import { frontierCampaignHeroes } from '../characters/definitions/frontier-content.js';
import { sidiousHero, mainStoryChapters } from './story-content.js';
import { grievousHero, grievousChapters } from '../characters/definitions/grievous-content.js';
import { ploHero, ploChapters, mustafarChapter } from '../characters/definitions/plo-content.js';
import { showcaseRoutes } from '../legacy/showcase.js';
import { specialChapters } from '../legacy/special-content.js';
import { cleanStrategy, settleDeployment, deploymentDeadline } from './strategy.js';
import { enemyGuide, battleReport, cleanReport } from '../ui/field-guide.js';
import { trainingMissions } from '../modes/training/training-content.js';
import { techniqueFor } from '../combat/techniques.js';
import {
  operations,
  operationStages,
  cleanOperationRecords,
  operationConsequences,
} from './operations-content.js';
import { commendations, earnCommendations } from './commendations.js';
import { getDiscipline } from './mastery.js';
export const difficulties = [
  {
    id: 'story',
    name: 'Story',
    lives: null,
    unlimitedLives: true,
    incoming: 0.6,
    enemySpeed: 0.85,
    enemyHealth: 0.8,
    pressure: 1.3,
    deadline: 1.4,
    description:
      'Lighter damage, weaker enemies, and longer mission windows. Progress is kept after defeat.',
  },
  {
    id: 'standard',
    name: 'Veteran',
    lives: null,
    unlimitedLives: true,
    incoming: 1,
    enemySpeed: 1,
    enemyHealth: 1,
    pressure: 1,
    deadline: 1,
    description: 'The standard combat balance. Progress is kept after defeat.',
  },
  {
    id: 'master',
    name: 'Jedi Master',
    lives: null,
    unlimitedLives: true,
    incoming: 1.2,
    enemySpeed: 1.08,
    enemyHealth: 1.1,
    pressure: 0.87,
    deadline: 0.93,
    description:
      'Tougher enemies, faster traffic, and tighter precision challenges. Progress is kept after defeat.',
  },
  {
    id: 'nightmare',
    name: 'Nightmare',
    lives: null,
    unlimitedLives: true,
    incoming: 1.4,
    enemySpeed: 1.15,
    enemyHealth: 1.2,
    pressure: 0.75,
    deadline: 0.85,
    description:
      'Progress is kept after defeat. Stronger enemies, faster reinforcements, and tighter deadlines.',
  },
];
const minigameRules = {
  story: {
    decryptWindow: 0.14,
    decryptPenalty: 5,
    responseWindow: 35,
    containmentWidth: 0.17,
    containmentSpeed: 0.52,
    trafficInterval: 1.4,
    trafficSpeed: 0.85,
  },
  standard: {
    decryptWindow: 0.1,
    decryptPenalty: 5,
    responseWindow: 25,
    containmentWidth: 0.13,
    containmentSpeed: 0.65,
    trafficInterval: 1.15,
    trafficSpeed: 1,
  },
  master: {
    decryptWindow: 0.08,
    decryptPenalty: 8,
    responseWindow: 18,
    containmentWidth: 0.11,
    containmentSpeed: 0.76,
    trafficInterval: 0.95,
    trafficSpeed: 1.08,
  },
  nightmare: {
    decryptWindow: 0.065,
    decryptPenalty: 10,
    responseWindow: 12,
    containmentWidth: 0.095,
    containmentSpeed: 0.88,
    trafficInterval: 0.8,
    trafficSpeed: 1.16,
  },
};
for (const rules of difficulties) Object.assign(rules, minigameRules[rules.id]);
export function getDifficulty(id) {
  return difficulties.find((d) => d.id === id) || difficulties[1];
}
export function hasUnlimitedLives(id) {
  return getDifficulty(id).unlimitedLives === true;
}
export function difficultyLifeLabel() {
  return 'Progress kept after defeat';
}
export function campaignLifeLabel() {
  return 'Story progress saved';
}
export function missionDeadline(mission, difficultyId) {
  return Math.max(
    mission.flightGoal === 'escort'
      ? 65
      : mission.mode === 'holdout' || mission.survivalDuel
        ? 50
        : 0,
    Math.round(mission.deadline * getDifficulty(difficultyId).deadline)
  );
}
// Campaign chronology, one-time progression, and persistent consequences.
export const heroes = [
  yodaHero,
  tarffulHero,
  vaderHero,
  ...huntersWitchesHeroes,
  ...frontierCampaignHeroes,
  ...cloneWarsHeroes,
  sidiousHero,
  grievousHero,
  ploHero,
  {
    id: 'obiwan',
    name: 'Obi-Wan Kenobi',
    title: 'THE NEGOTIATOR',
    faction: 'Jedi Master · Republic',
    color: '#79c7ed',
    health: 120,
    attack: 18,
    special: 'Soresu guard',
    specialText:
      'A defensive Force wave that breaks nearby guards and creates room to counterattack.',
    specialDamage: 28,
    combatStyle: 'power',
    lore: 'A patient defensive duelist. Obi-Wan spends less energy maintaining his guard, and blocking an attack primes a stronger saber riposte. E creates space with a defensive Force wave. His campaign follows original side encounters around Ryloth, Geonosis, the Citadel, Mandalore and Utapau. Satine’s death and Grievous’s defeat remain established outcomes.',
  },
  {
    id: 'dooku',
    name: 'Count Dooku',
    title: 'THE COUNT OF SERENNO',
    faction: 'Sith Lord · Separatist leader',
    color: '#ec8c8f',
    health: 100,
    attack: 23,
    special: 'Force lightning',
    specialText: 'A focused forward lightning arc that breaks guards and stuns enemies.',
    specialDamage: 38,
    combatStyle: 'fencer',
    lore: 'A precise single-saber fencer with a narrow, long-reaching strike. E sends a short cone of Force lightning forward, breaking enemy guards. His campaign follows original encounters around Serenno, his capture on Florrum, Sullust and Oba Diah, ending aboard the Invisible Hand. His death at Anakin’s hands is fixed.',
  },
  {
    id: 'ventress',
    name: 'Asajj Ventress',
    title: 'NO ONE’S APPRENTICE',
    faction: 'Nightsister · Independent hunter',
    color: '#e6a7df',
    health: 100,
    attack: 18,
    special: 'Predator strike',
    specialText:
      'Counter nearby opponents with paired blades at close range; successful hits restore a little vitality.',
    specialDamage: 32,
    combatStyle: 'assassin',
    lore: 'An aggressive dual-saber hunter. Predator strike cuts through enemies and heals a little for each opponent struck. Her smoke veil interrupts distant targeting. Follow original side encounters around Dooku’s betrayal, the Nightsister massacre, Quarzite and her assistance to Ahsoka. Her independence does not undo the losses on Dathomir.',
  },
  {
    id: 'rex',
    name: 'Captain Rex',
    title: 'A GOOD SOLDIER CHOOSES',
    faction: '501st Legion · Clone Captain',
    universe: 'canon',
    color: '#83b9ed',
    health: 110,
    attack: 12,
    special: 'Squad cover fire',
    specialText: 'Call two supporting troopers for eight seconds of aimed covering fire.',
    specialDamage: 0,
    combatStyle: 'blaster',
    lore: 'Rex fights with two aimed DC-17 blaster pistols, not a lightsaber. His faster alternating shots reward steady aim. E calls temporary squad cover fire; R spends equipment energy on a field medkit. Cover reduces damage but cannot reflect bolts. His campaign follows original side encounters around Christophsis, Rishi, Saleucami, Umbara, Fives’s investigation and Anaxes. Established clone deaths remain fixed.',
  },
  {
    id: 'anakin',
    name: 'Anakin Skywalker',
    title: 'THE CHOSEN ONE',
    faction: 'Jedi Knight · Republic',
    color: '#72bfff',
    health: 115,
    attack: 18,
    special: 'Force pull',
    specialText: 'A directional Force pull that brings enemies closer into lightsaber range.',
    specialDamage: 34,
    heal: 0,
    quote: 'The front line needs more than a plan. It needs someone willing to act.',
    lore: 'A frontline general with high vitality. Anakin uses a directional Force pull, harder-hitting reflected bolts, and a short perfect-guard window that restores extra Force. Close distance and control the angle of the fight.',
  },
  {
    id: 'maul',
    name: 'Darth Maul',
    title: 'THE SHADOW OF MANDALORE',
    faction: 'Sith renegade · Shadow Collective',
    color: '#f0746c',
    health: 100,
    attack: 22,
    special: 'Relentless assault',
    specialText: 'A powerful radial assault that clears nearby enemies.',
    specialDamage: 40,
    heal: 0,
    quote: 'Empires are built in the shadows. Take what the war leaves behind.',
    lore: 'A relentless duelist with wide cleaving strikes and a returning saber throw. He cannot swing or guard while his saber is in flight, so choose the throw carefully. His armed missions use a double-bladed saber with a wide spinning attack. In his final saberless escape, he uses Force and debris instead.',
  },
  {
    id: 'ahsoka',
    name: 'Ahsoka Tano',
    title: 'THE APPRENTICE WHO WALKED AWAY',
    faction: 'Jedi Padawan · Canon campaign',
    universe: 'canon',
    color: '#a4e3bd',
    health: 105,
    attack: 19,
    special: 'Force repulse',
    specialText: 'Clear nearby threats with a focused Force wave.',
    specialDamage: 32,
    lore: 'Ahsoka’s path runs from the war’s early rescue missions to her departure from the Jedi Order and the Siege of Mandalore. Fast dual strikes build a three-hit rhythm, and a Force-powered crosscut dash rewards movement. Clone opponents are repelled or stunned, not killed.',
  },
  {
    id: 'plagueis',
    name: 'Darth Plagueis',
    title: 'THE MASTER WHO LIVED',
    faction: 'Sith Master · What If? universe',
    universe: 'plagueis-what-if',
    color: '#c1a0eb',
    health: 95,
    attack: 17,
    special: 'Essence siphon',
    specialText: 'A fictional dark-side pulse that damages enemies and restores vitality.',
    specialDamage: 30,
    heal: 25,
    lore: 'WHAT IF? In this separate, invented continuity, Plagueis survived his apprentice’s betrayal and reaches the Clone Wars. His missions and siphon ability are original fan fiction, not claims about current canon. His universe does not alter Anakin, Maul, or Ahsoka’s stories.',
  },
  {
    id: 'padme',
    name: 'Padmé Amidala',
    title: 'COURAGE WITHOUT THE FORCE',
    faction: 'Republic Senator · Canon campaign',
    universe: 'canon',
    color: '#ebc18a',
    health: 90,
    attack: 16,
    special: 'Stun grenade',
    specialText: 'Throw a nonlethal stun grenade toward your aim point.',
    specialDamage: 35,
    combatStyle: 'blaster',
    lore: 'Padmé relies on an aimed blaster, stun grenades, and a holodecoy—not a lightsaber or Force powers. Take cover to reduce damage, use precision shots to open a path, and use quiet routes when possible. This path takes place before her fixed death in Revenge of the Sith.',
  },
];
export const chapters = [
  ...mainStoryChapters,
  ...storyTrailChapters,
  ...storyFieldChapters,
  ...grievousChapters,
  ...ploChapters,
  {
    id: 'geonosis',
    hero: 'anakin',
    act: 'I',
    location: 'GEONOSIS',
    title: 'Under a burning sky',
    enemy: 'B2 super battle droid',
    health: 80,
    attack: 13,
    pattern: ['strike', 'heavy', 'guard'],
    reward: 2,
    backdrop: 'desert',
    era: '22 BBY · Opening of the war',
    briefing:
      'The Clone Wars begin on Geonosis. In this original frontline encounter, clear a droid position so Republic gunships can extract a stranded clone squad. Anakin is still Obi-Wan’s Padawan at the outbreak of the war.',
    victory:
      'The position falls and the clones reach their gunship. Across the battlefield, a new army advances. The Republic has entered a war it cannot yet understand.',
  },
  {
    id: 'christophsis',
    hero: 'anakin',
    act: 'I',
    location: 'CHRISTOPHSIS',
    title: 'Behind the shield',
    enemy: 'Droideka sentinel',
    health: 105,
    attack: 15,
    pattern: ['guard', 'strike', 'heavy'],
    reward: 3,
    backdrop: 'crystal',
    era: '22 BBY · The early campaigns',
    briefing:
      'Now a Jedi Knight and general, Anakin fights alongside Obi-Wan and the clone army on Christophsis. This side engagement imagines a shielded sentinel blocking a supply corridor. Force abilities bypass its guarded stance.',
    victory:
      'The corridor opens. Supplies move toward the Republic lines while the wider battle for Christophsis continues. A young Padawan named Ahsoka Tano will soon become part of Anakin’s story.',
  },
  {
    id: 'teth',
    hero: 'anakin',
    act: 'I',
    location: 'TETH',
    title: 'Cliffside extraction',
    enemy: 'Separatist assault squad',
    reward: 3,
    backdrop: 'jungle',
    era: '22 BBY · Battle of Teth',
    briefing:
      'A monastery hangs above the jungle while Separatist troops close in. Anakin and Ahsoka’s mission to recover Jabba’s son threatens to collapse into a siege. Hold the extraction perimeter until the gunship can reach your team. This is an original perimeter engagement around the events of The Clone Wars film.',
    victory:
      'The perimeter holds and a gunship reaches the cliffs. The larger mission continues: returning Rotta to Jabba is vital to securing passage through Hutt-controlled space.',
  },
  {
    id: 'malevolence',
    hero: 'anakin',
    optional: true,
    act: 'I',
    location: 'MALEVOLENCE ION ARRAY',
    title: 'Through the ion storm',
    enemy: 'Vulture droid screen',
    reward: 4,
    backdrop: 'space',
    era: 'Early in the war · Shadow of Malevolence',
    briefing:
      'Take a Y-wing into the attack on the Malevolence. In this flight interpretation of the episode, choose a run against three ion-array positions or protect a bomber transport through the fighter screen. Dodge debris and the warned ion discharge. These targets and the escort are gameplay inventions; the attack damages the ion weapon, not a different ending for Grievous.',
    victory:
      'Your flight objective is complete. In the wider episode, the Republic strike damages the Malevolence’s ion weapon. Grievous survives the engagement; the ship’s ultimate destruction belongs to the following episode.',
  },
  {
    id: 'cargo',
    hero: 'anakin',
    optional: true,
    act: 'I',
    location: 'BANE’S FRIGATE',
    title: 'A price for the Padawan',
    enemy: 'Separatist boarding droids',
    reward: 3,
    backdrop: 'frigate',
    era: 'During the war · Cargo of Doom',
    briefing:
      'Cad Bane has captured Ahsoka aboard a Separatist frigate. Play an original adjacent-deck rescue operation inspired by Cargo of Doom: open an extraction corridor while the damaged ship loses atmosphere. You decide whether to stabilize the bulkheads first or risk a shorter route. The episode’s central bargain remains fixed: Anakin gives Bane access to the holocron to save Ahsoka.',
    victory:
      'Your corridor is open, and the boarding team withdraws. In the episode’s wider events, Anakin chooses Ahsoka’s life over securing the holocron. Bane escapes the immediate trap. Your route changes the local rescue, not that choice.',
  },
  {
    id: 'point-rain',
    hero: 'anakin',
    optional: true,
    act: 'II',
    location: 'GEONOSIS LANDING ZONE',
    title: 'The long way to Point Rain',
    enemy: 'Geonosian defense detail',
    reward: 4,
    backdrop: 'canyon',
    era: 'During the war · Second Battle of Geonosis',
    briefing:
      'The Republic invasion meets heavy fire above Geonosis. Inspired by Landing at Point Rain, this original ground encounter follows Anakin’s effort to reach the rendezvous. Charge through the artillery lane or flank the batteries and sabotage their controls. Obi-Wan and Ki-Adi-Mundi’s separate struggles remain part of the larger battle.',
    victory:
      'Your detachment reaches the rendezvous. The landing has come at a terrible cost, but the Republic can continue its advance. The wider campaign against the Geonosian droid factories is not over.',
  },
  {
    id: 'citadel',
    hero: 'anakin',
    act: 'II',
    location: 'LOLA SAYU',
    title: 'No one left behind',
    enemy: 'Citadel MagnaGuard',
    health: 135,
    attack: 18,
    pattern: ['heavy', 'strike', 'guard'],
    reward: 3,
    backdrop: 'crystal',
    era: 'During the war · The Citadel mission',
    briefing:
      'Anakin joins the mission to free prisoners from the Citadel on Lola Sayu. In this imagined corridor skirmish within that campaign, a MagnaGuard blocks an extraction passage. Defend against heavy strikes and break through its guard.',
    victory:
      'The corridor is clear. Your team moves deeper into a fortress built to hold Jedi. This local victory does not erase the losses suffered during the canonical Citadel escape.',
  },
  {
    id: 'umbara',
    hero: 'anakin',
    act: 'II',
    location: 'UMBARA',
    title: 'Before the handover',
    enemy: 'Umbaran infantry defender',
    health: 155,
    attack: 20,
    pattern: ['guard', 'heavy', 'strike', 'heavy'],
    reward: 4,
    backdrop: 'witch',
    era: 'During the war · Opening of the Umbara campaign',
    briefing:
      'Anakin leads the 501st during the opening assault on Umbara before being recalled to Coruscant. This imagined battle takes place before command passes to Pong Krell; Anakin does not participate in the later events under Krell.',
    victory:
      'The landing zone is secured. Orders recall Anakin to Coruscant. The 501st remains on Umbara, where command passes to General Krell. You cannot change those events from this battlefield.',
  },
  {
    id: 'zygerria',
    hero: 'anakin',
    act: 'II',
    location: 'KADAVO',
    title: 'Break the signal',
    enemy: 'Zygerrian security detail',
    reward: 4,
    backdrop: 'foundry',
    era: 'During the war · The slaver arc',
    briefing:
      'A slave-processing facility stands above Kadavo’s deadly surface. Disable three local security relays so an evacuation corridor can open before reinforcements arrive. This imagined side engagement takes place during the Republic’s rescue operation; it does not replace Obi-Wan, Rex, or Plo Koon’s roles.',
    victory:
      'The relay network falls silent and the corridor opens for captives to escape. The larger rescue effort frees the surviving Togrutan prisoners. This chapter’s relay sabotage is original to the game.',
  },
  {
    id: 'coruscant',
    hero: 'anakin',
    act: 'III',
    location: 'CORUSCANT ORBIT',
    title: 'Above the capital',
    enemy: 'Separatist hangar guardian',
    health: 175,
    attack: 21,
    pattern: ['heavy', 'strike', 'guard', 'heavy'],
    reward: 5,
    backdrop: 'city',
    era: '19 BBY · Battle of Coruscant',
    briefing:
      'As the Separatist fleet attacks Coruscant, Anakin and Obi-Wan board the Invisible Hand to rescue Chancellor Palpatine. This original droid encounter imagines resistance near the hangar, before the confrontation with Count Dooku.',
    victory:
      'The droids fall and the way into the ship is clear. Ahead lie the captive Chancellor and Count Dooku. Anakin’s path continues toward the events of Revenge of the Sith. The next chapter brings you to Dooku himself.',
  },
  {
    id: 'dooku',
    hero: 'anakin',
    act: 'III',
    location: 'INVISIBLE HAND',
    title: 'The point of no return',
    enemy: 'Count Dooku',
    reward: 5,
    backdrop: 'flagship',
    era: '19 BBY · Revenge of the Sith',
    briefing:
      'Obi-Wan is down. Palpatine watches from his chair. Anakin faces Count Dooku aboard the Invisible Hand. Win the duel—but the canonical aftermath is fixed: Anakin executes the defeated Count at Palpatine’s urging. Dooku will remain dead in the campaign record.',
    victory:
      'Dooku is defeated. At Palpatine’s urging, Anakin kills him. The prisoner was no longer a threat; the act marks another step toward Anakin’s fall. Count Dooku is dead. This event cannot be undone in this campaign.',
  },
  {
    id: 'dathomir',
    hero: 'maul',
    act: 'I',
    location: 'DATHOMIR',
    title: 'A mind restored',
    enemy: 'Separatist probe guard',
    health: 80,
    attack: 13,
    pattern: ['strike', 'heavy', 'guard'],
    reward: 2,
    backdrop: 'witch',
    era: 'Late in the war · After Maul’s return',
    briefing:
      'Savage Opress finds Maul on Lotho Minor and brings him to Dathomir, where Mother Talzin restores his mind and gives him new legs. This imagined probe encounter takes place after that restoration. Maul was not fighting in the early Clone Wars.',
    victory:
      'The probe is destroyed. Maul is no longer lost beneath the surface of Lotho Minor. Reunited with Savage, he sets out to reclaim power and pursue his hatred of Obi-Wan Kenobi.',
  },
  {
    id: 'florrum',
    hero: 'maul',
    act: 'II',
    location: 'FLORRUM',
    title: 'A pirate’s price',
    enemy: 'Weequay pirate enforcer',
    health: 110,
    attack: 16,
    pattern: ['heavy', 'guard', 'strike'],
    reward: 3,
    backdrop: 'desert',
    era: 'Late in the war · Maul and Savage',
    briefing:
      'Maul and Savage attempt to turn Hondo Ohnaka’s pirates to their cause. This original skirmish depicts resistance from a loyalist enforcer. Their wider venture on Florrum ends in a setback, not a lasting pirate alliance.',
    victory:
      'The enforcer withdraws, but one skirmish does not win Hondo’s pirates. Maul and Savage face defeat in the wider conflict. Their search for allies will eventually bring them to Death Watch.',
  },
  {
    id: 'maul-hutta',
    hero: 'maul',
    optional: true,
    act: 'II',
    location: 'NAL HUTTA DOCKS',
    title: 'A network of shadows',
    enemy: 'Hutt-aligned enforcers',
    reward: 4,
    backdrop: 'swamp',
    era: 'Late in the war · Eminence',
    briefing:
      'Maul, Savage, and Death Watch move to bring criminal syndicates into their alliance. Inspired by Eminence, this original docks encounter is about controlling the communications network. Clear each node, capture it, and let its guns support your advance. The Hutt negotiations and the wider Shadow Collective story remain fixed.',
    victory:
      'The local communications nodes answer to the new alliance. In the wider story, Maul’s growing coalition becomes the Shadow Collective. This docks takeover does not replace the events at the Hutt council or Jabba’s palace.',
  },
  {
    id: 'mandalore',
    hero: 'maul',
    act: 'II',
    location: 'MANDALORE',
    title: 'A throne won in combat',
    enemy: 'Pre Vizsla',
    health: 140,
    attack: 18,
    pattern: ['strike', 'heavy', 'guard', 'heavy'],
    reward: 4,
    backdrop: 'city',
    era: 'Late in the war · The takeover of Mandalore',
    briefing:
      'With Savage and an alliance of criminal syndicates, Maul turns on Pre Vizsla and claims leadership through combat. Face Vizsla in an episode-inspired duel for leadership. The gameplay is an interpretation of Shades of Reason; Vizsla’s defeat and death are fixed. Bo-Katan rejects Maul’s rule.',
    victory:
      'Maul defeats and kills Pre Vizsla, claiming the Darksaber and leadership. His rule remains contested; Bo-Katan and her followers will not accept him. Darth Sidious will soon confront Maul and Savage. This victory does not prevent Savage’s death or Maul’s capture.',
  },
  {
    id: 'stygeon',
    hero: 'maul',
    act: 'III',
    location: 'STYGEON PRIME',
    title: 'The prison breaks',
    enemy: 'Separatist prison detail',
    reward: 4,
    backdrop: 'prison',
    era: 'Late in the war · Son of Dathomir',
    briefing:
      'Sidious has killed Savage and taken Maul prisoner. Maul’s loyal Mandalorians mount a rescue at the Spire on Stygeon Prime. In this original escape encounter, disable the local lockdown relays and get to the extraction marker. Savage is dead; no later mission will bring him back.',
    victory:
      'The lockdown relays fail and Maul escapes with his loyalists. Savage remains dead. The conflict with Sidious is not over, and Mother Talzin’s sanctuary on Dathomir will become its next battlefield.',
  },
  {
    id: 'dathomir-fall',
    hero: 'maul',
    act: 'III',
    location: 'DATHOMIR SANCTUARY',
    title: 'What the dark takes',
    enemy: 'Separatist strike force',
    reward: 4,
    backdrop: 'temple',
    era: 'Late in the war · End of Son of Dathomir',
    briefing:
      'The confrontation with Sidious and his allies reaches Dathomir. Hold an escape corridor against a Separatist detachment while Maul’s loyalists withdraw. This imagined side battle cannot save Talzin: in the established story, she sacrifices herself to let Maul escape and is killed by Grievous.',
    victory:
      'An escape route opens, but Mother Talzin dies in the wider battle. Maul survives without her and without Savage. Neither loss can be reversed. The Shadow Collective is fractured, and Mandalore becomes his remaining stronghold.',
  },
  {
    id: 'siege',
    hero: 'maul',
    act: 'III',
    location: 'MANDALORE',
    title: 'The closing trap',
    enemy: 'Republic clone trooper',
    health: 170,
    attack: 20,
    pattern: ['heavy', 'guard', 'strike', 'heavy'],
    reward: 5,
    backdrop: 'city',
    era: '19 BBY · Siege of Mandalore',
    briefing:
      'After escaping Sidious’s captivity, Maul returns to Mandalore. Ahsoka Tano and Republic forces move against him. This imagined clash with a clone trooper occurs before his duel with Ahsoka; it does not rewrite his defeat and capture.',
    victory:
      'You force a path through the street, but the siege closes around Sundari. Maul will face Ahsoka, lose the duel, and be taken prisoner. His next chapter follows the escape during Order 66.',
  },
  {
    id: 'ahsoka',
    hero: 'maul',
    optional: true,
    act: 'III',
    location: 'SUNDARI THRONE ROOM',
    title: 'The phantom apprentice',
    enemy: 'Ahsoka Tano',
    reward: 5,
    backdrop: 'throne',
    era: '19 BBY · The Phantom Apprentice',
    briefing:
      'Maul offers Ahsoka an alliance against Sidious; she refuses when she learns that he intends to kill Anakin. Survive a 45-second gameplay interpretation of their duel. Fight aggressively to stagger her or conserve your Force and evade. You cannot kill Ahsoka or reverse the episode’s ending: she defeats and captures Maul.',
    victory:
      'You endured the duel, but tactical survival is not a different canonical ending. Ahsoka defeats Maul and saves him from falling. He is captured and placed aboard a Republic cruiser. The next chapter begins with that captivity, not a victory over Ahsoka.',
  },
  {
    id: 'venator',
    hero: 'maul',
    act: 'III',
    location: 'VENATOR TRIBUNAL',
    title: 'No masters. No chains.',
    enemy: 'Clone security detail',
    reward: 5,
    backdrop: 'venator',
    era: '19 BBY · Order 66',
    forceOnly: true,
    briefing:
      'Ahsoka has defeated and captured Maul. During Order 66 aboard the Tribunal, she releases him as a diversion. Maul has no lightsaber. Use the Force to hurl debris, disable the local containment relays, and reach the shuttle extraction point. This original corridor encounter sits within his canonical escape.',
    victory:
      'Maul reaches a shuttle and escapes the Tribunal. He has not defeated Ahsoka or stopped Order 66. Elsewhere, the Republic becomes the Empire and the Jedi are hunted. Your escape is one thread in the end of the Clone Wars.',
  },
  {
    id: 'ahsoka-maridun',
    hero: 'ahsoka',
    act: 'I',
    location: 'MARIDUN',
    title: 'A village that would not fight',
    enemy: 'Separatist pacification droids',
    reward: 3,
    backdrop: 'village',
    era: 'Early in the war · Defenders of Peace',
    briefing:
      'A Separatist weapon threatens the pacifist Lurmen. Help hold the village perimeter in an episode-inspired encounter. You may reinforce the shield first or hold the open approach. The Lurmen’s beliefs and the Jedi’s decision to protect them remain central.',
    victory:
      'The perimeter holds and the village survives this encounter. The Lurmen’s opposition to violence is not erased by the rescue. This local defense is an original gameplay interpretation of the episode.',
  },
  {
    id: 'ahsoka-ryloth',
    hero: 'ahsoka',
    optional: true,
    act: 'I',
    location: 'RYLOTH BLOCKADE',
    title: 'A second chance in the cockpit',
    enemy: 'Separatist fighter screen',
    reward: 4,
    backdrop: 'space',
    era: 'Early in the war · Storm Over Ryloth',
    briefing:
      'After her costly first attack, Ahsoka must learn to lead differently. This original flight engagement is inspired by Storm Over Ryloth: protect a support transport during the renewed operation, or attack three exposed blockade batteries. It does not replace Anakin’s feint or the episode’s larger tactical resolution.',
    victory:
      'Your flight objective is complete. The renewed operation breaks the blockade in the episode’s wider story. Ahsoka’s earlier losses remain part of her experience; this success does not erase the pilots lost in her first assault.',
  },
  {
    id: 'ahsoka-lost-saber',
    hero: 'ahsoka',
    optional: true,
    act: 'II',
    location: 'CORUSCANT MARKET ROOFTOPS',
    title: 'A blade worth finding',
    enemy: 'Underworld pursuit detail',
    reward: 4,
    backdrop: 'undercity',
    forceOnly: true,
    era: 'During the war · Lightsaber Lost',
    briefing:
      'Ahsoka’s lightsaber has been stolen. Inspired by Lightsaber Lost, this original pursuit encounter follows a courier through the market rooftops. Stay close, evade the enforcers, and use the Force to slow the courier before recovering the stolen cargo. Tera Sinube’s role and the episode’s wider resolution are not replaced.',
    victory:
      'You recover the local stolen cargo and close this pursuit encounter. In the wider episode, Tera Sinube helps Ahsoka recover her lightsaber and learn the value of patience. This chase is an original gameplay route around that lesson.',
  },
  {
    id: 'ahsoka-trandoshan',
    hero: 'ahsoka',
    act: 'II',
    location: 'WASSKAH',
    title: 'The hunters become the hunted',
    enemy: 'Trandoshan hunting detail',
    reward: 4,
    backdrop: 'jungle',
    forceOnly: true,
    era: 'During the war · Padawan Lost / Wookiee Hunt',
    briefing:
      'Captured by Trandoshan hunters, Ahsoka is stranded on Wasskah without her lightsabers. Work toward an original escape corridor using the Force and captured access controls. Your allies’ resistance and Chewbacca’s arrival belong to the larger episode story.',
    victory:
      'An escape corridor opens for the captives. In the wider story, Ahsoka and the surviving younglings resist the hunters with Chewbacca’s help and are rescued. Kalifa’s earlier death is not reversed by this mission.',
  },
  {
    id: 'ahsoka-verdict',
    hero: 'ahsoka',
    act: 'II',
    location: 'CORUSCANT UNDERCITY',
    title: 'A name worth clearing',
    enemy: 'Republic pursuit detail',
    reward: 4,
    backdrop: 'undercity',
    forceOnly: true,
    era: 'Late in the war · To Catch a Jedi / The Wrong Jedi',
    briefing:
      'Accused of the Temple bombing, Ahsoka flees through Coruscant while Anakin seeks the truth. In this original side encounter, recover three local witness records and escape the cordon. This does not replace Anakin’s discovery of Barriss Offee or Ahsoka’s canonical decision to leave the Order.',
    victory:
      'The local records are secured. Anakin ultimately exposes Barriss Offee, clearing Ahsoka’s name. The Council offers Ahsoka her place back; she refuses and leaves the Jedi Order. That choice remains in your record.',
  },
  {
    id: 'ahsoka-sundari',
    hero: 'ahsoka',
    act: 'III',
    location: 'SUNDARI EVACUATION ZONE',
    title: 'People before a throne',
    enemy: 'Maul-loyal Mandalorian detail',
    reward: 4,
    backdrop: 'city',
    era: '19 BBY · Old Friends Not Forgotten',
    briefing:
      'Ahsoka returns to action with Bo-Katan and a Republic force on Mandalore. In this original street encounter, hold an evacuation route for civilians while the operation against Maul unfolds. Maul’s duel and capture happen elsewhere in the established story.',
    victory:
      'The evacuation route holds. Ahsoka’s larger operation leads to her duel with Maul and his capture. The rescued civilians are a local outcome of this original encounter, not a change to Mandalore’s wider fate.',
  },
  {
    id: 'ahsoka-tribunal',
    hero: 'ahsoka',
    act: 'III',
    location: 'TRIBUNAL MEDICAL DECK',
    title: 'Find Fives',
    enemy: 'Clone security cordon',
    reward: 5,
    backdrop: 'venator',
    forceOnly: true,
    era: '19 BBY · Shattered',
    briefing:
      'Order 66 turns the clones against Ahsoka. Rex’s warning about Fives offers a path to understanding. In this original medical-deck support encounter, open the treatment corridor while repelling attackers without killing them. The canonical sequence still leads to Rex’s inhibitor chip being removed.',
    victory:
      'The medical route is open. With astromech assistance, Ahsoka removes Rex’s inhibitor chip. They will escape the falling Tribunal; the deaths of the other clones and the droids in the wider finale are not undone by this local success.',
  },
  {
    id: 'plagueis-vault',
    hero: 'plagueis',
    act: 'I',
    location: 'MUUNILINST SHADOW VAULT',
    title: 'The apprentice’s mistake',
    enemy: 'Sith-financed security droids',
    reward: 3,
    backdrop: 'vault',
    era: 'WHAT IF? · An invented Clone Wars continuity',
    briefing:
      'In this alternate universe only, Plagueis survived Sidious’s betrayal. With the Clone Wars under way, he returns to a hidden Muunilinst vault to recover the accounts his apprentice thought erased. Break the security cordon or quietly reclaim the access network.',
    victory:
      'The vault answers to its old master again. In this invented continuity, Plagueis has proof of his apprentice’s war financing and a way to move against it. Nothing here changes the canon campaigns.',
  },
  {
    id: 'plagueis-geonosis',
    hero: 'plagueis',
    act: 'II',
    location: 'GEONOSIAN BLACK FOUNDRY',
    title: 'A war bought twice',
    enemy: 'Covert Separatist security detail',
    reward: 4,
    backdrop: 'foundry',
    era: 'WHAT IF? · The hidden war',
    briefing:
      'Follow the recovered accounts to an invented foundry supplying Sidious’s private network. Destroy its controls in the open, or infiltrate the silent freight route. This conflict, the foundry, and Plagueis’s participation are original alternate-universe fiction.',
    victory:
      'The hidden production line goes dark. Sidious’s private supply network has been exposed in this universe, forcing him to answer the master he believed dead.',
  },
  {
    id: 'plagueis-throne',
    hero: 'plagueis',
    act: 'III',
    location: 'CORUSCANT HIDDEN SANCTUM',
    title: 'The rule of two answers',
    enemy: 'Darth Sidious',
    reward: 5,
    backdrop: 'temple',
    era: 'WHAT IF? · Master against apprentice',
    briefing:
      'Confront Sidious in an invented hidden sanctum. The Rule of Two becomes a battle between the master who survived and the apprentice who thought him gone. This is not an adaptation of an episode and does not rewrite Sidious’s canonical story.',
    victory:
      'Sidious is defeated in this confrontation and retreats. Plagueis survives with his recovered network. The future of this alternate universe remains unwritten; Anakin, Maul, and Ahsoka’s canonical consequences remain in their own record.',
  },

  {
    id: 'padme-cato',
    hero: 'padme',
    act: 'I',
    location: 'CATO NEIMOIDIA',
    title: 'Behind a diplomatic smile',
    enemy: 'Neimoidian security droids',
    reward: 3,
    backdrop: 'vault',
    era: 'During the war · Senate Spy',
    briefing:
      'On Cato Neimoidia, Padmé investigates Clovis’s dealings while Anakin worries about her safety. This original security-wing extraction is inspired by Senate Spy. Recover local transaction records and escape using a blaster, stun grenades, or a quiet route. The episode’s poisoning, stolen information, and rescue remain part of the larger story.',
    victory:
      'The local records are secured and the extraction route opens. In the episode’s wider events, Padmé is poisoned, the plot is exposed, and Anakin helps save her. A successful local encounter does not erase that danger or replace the canonical rescue.',
  },
  {
    id: 'padme-hostages',
    hero: 'padme',
    act: 'II',
    location: 'SENATE SERVICE LEVEL',
    title: 'A way out for the staff',
    enemy: 'Bounty-hunter security detail',
    reward: 4,
    backdrop: 'undercity',
    era: 'During the war · Hostage Crisis',
    briefing:
      'Cad Bane’s group has taken senators hostage in the Senate. In this original service-level side encounter, guide staff members toward a secure exit. This is not a replacement for the hostage-room sequence: Bane still obtains Ziro’s release, and Anakin’s rescue of the trapped senators still happens.',
    victory:
      'The surviving staff reach the secure service exit. Above, Bane’s hostage operation still leads to Ziro’s release and the senators’ canonical rescue. Your local rescue does not rewrite that outcome.',
  },
  {
    id: 'padme-raxus',
    hero: 'padme',
    act: 'III',
    location: 'RAXUS TRANSIT DISTRICT',
    title: 'A chance at peace',
    enemy: 'Covert security droids',
    reward: 5,
    backdrop: 'city',
    era: 'During the war · Heroes on Both Sides',
    briefing:
      'Padmé and Ahsoka seek a path to peace through Mina Bonteri. This invented transit-district encounter takes place around that diplomatic visit: recover your delegation’s records and leave without exposing more contacts. It does not turn the episode into a successful peace settlement or prevent Mina’s later death.',
    victory:
      'Your delegation’s records leave Raxus safely. The wider peace initiative is sabotaged; Mina Bonteri is killed and the war continues. That loss remains in the record. Padmé survives this chapter, but her later fate in Revenge of the Sith is unchanged.',
  },
  {
    id: 'padme-records',
    hero: 'padme',
    optional: true,
    act: 'III',
    location: 'CORUSCANT FINANCIAL ARCHIVE',
    title: 'The cost of another army',
    enemy: 'Covert archive security',
    reward: 4,
    backdrop: 'vault',
    era: 'During the war · Pursuit of Peace',
    briefing:
      'After the peace initiative fails, Padmé opposes the financial machinery feeding the war. Inspired by Pursuit of Peace, this original archive encounter requires precisely timed decryption inputs under pressure. Recover the local records; the Senate debate and the episode’s political outcome remain part of the established story.',
    victory:
      'The archive’s local record is recovered. Padmé’s opposition to the financial cost of escalation continues in the Senate. This game’s decryption device and armed archive encounter are original fan additions, not events shown in the episode.',
  },
];
chapters.push(
  {
    id: 'obiwan-ryloth',
    hero: 'obiwan',
    act: 'I',
    location: 'RYLOTH VILLAGE APPROACH',
    title: 'People before positions',
    enemy: 'Separatist occupation droids',
    reward: 3,
    backdrop: 'village',
    era: 'Early war · Innocents of Ryloth',
    source: 'The Clone Wars · S1 E20 · Innocents of Ryloth',
    context:
      'Obi-Wan’s forces encounter civilians used as living shields. This neighboring evacuation route is invented; Waxer and Boil’s encounter with Numa remains theirs.',
    briefing:
      'Open a neighboring village route while the wider liberation continues. Keep at least two civilians alive and guide them to extraction. Guard the firing lanes; civilians cannot survive a reckless charge.',
    victory:
      'The surviving villagers reach safety. Numa’s connection with Waxer and Boil and the wider liberation of Ryloth remain established events.',
  },
  {
    id: 'obiwan-geonosis',
    hero: 'obiwan',
    act: 'I',
    location: 'GEONOSIS CRASH RIDGE',
    title: 'Hold the broken line',
    enemy: 'Geonosian-aligned battle droids',
    reward: 4,
    backdrop: 'desert',
    protectObjective: true,
    hazard: 'artillery',
    era: 'During the war · Landing at Point Rain',
    source: 'The Clone Wars · S2 E5 · Landing at Point Rain',
    context:
      'Obi-Wan’s landing force suffers heavy losses on Geonosis. This beacon defense is an original supporting fight, not a different landing outcome.',
    briefing:
      'The landing has gone badly. Protect a damaged extraction beacon for forty-five seconds beneath artillery fire. A defensive guard keeps you alive, but the beacon must also survive: repair it with USE.',
    victory:
      'The beacon guides surviving troops to a defensible position. The costly landing and the larger Geonosian campaign are not erased by holding this ridge.',
  },
  {
    id: 'obiwan-citadel',
    hero: 'obiwan',
    act: 'II',
    location: 'CITADEL AUXILIARY LOCKS',
    title: 'A path for the prisoners',
    enemy: 'Citadel security droids',
    reward: 4,
    backdrop: 'prison',
    relayPoints: [
      { x: 120, y: 110 },
      { x: 450, y: 400 },
      { x: 780, y: 100 },
    ],
    era: 'During the war · The Citadel arc',
    source: 'The Clone Wars · S3 E18–20 · The Citadel arc',
    context:
      'The Republic attempts to recover Even Piell and the hyperspace route information. This auxiliary-lock encounter is invented. Even Piell dies during the wider escape.',
    briefing:
      'Three auxiliary locks block a prisoner route. Clear their guards, disable the controls and reach extraction. Winning this local encounter cannot save everyone involved in the Citadel escape.',
    victory:
      'The auxiliary route opens. Even Piell dies in the wider escape; the surviving team carries the information onward. That loss remains in the chronicle.',
  },
  {
    id: 'obiwan-mandalore',
    hero: 'obiwan',
    act: 'III',
    location: 'SUNDARI SERVICE PASSAGE',
    title: 'A city beyond saving',
    enemy: 'Shadow Collective guards',
    reward: 5,
    backdrop: 'city',
    forceOnly: true,
    relayPoints: [
      { x: 120, y: 400 },
      { x: 450, y: 100 },
      { x: 790, y: 400 },
    ],
    era: 'Late war · The Lawless',
    source: 'The Clone Wars · S5 E16 · The Lawless',
    context:
      'Maul kills Satine in front of Obi-Wan. This disarmed escape passage is an original side encounter; Bo-Katan’s help and Satine’s death remain fixed.',
    briefing:
      'After Satine’s murder, reach a loyalist escape route without your saber. Use Force and thrown power cells to disable three local locks. There is no victory here that brings Satine back.',
    victory:
      'Obi-Wan reaches the local escape route and survives with loyalist help. Satine is dead. Maul’s act cannot be undone by clearing the passage.',
  },
  {
    id: 'obiwan-utapau',
    hero: 'obiwan',
    act: 'III',
    location: 'UTAPAU GENERAL’S PLATFORM',
    title: 'So uncivilized',
    enemy: 'General Grievous',
    reward: 5,
    backdrop: 'foundry',
    era: '19 BBY · Revenge of the Sith',
    source: 'Revenge of the Sith · Utapau',
    context:
      'Obi-Wan confronts Grievous, pursues him and kills him with a blaster. This compressed duel precedes the fixed cinematic ending; it does not claim a saber strike kills Grievous.',
    briefing:
      'Fight through a compressed interpretation of the confrontation with Grievous. Read his wind-ups and turn defense into ripostes. Completing the duel leads to the established chase and blaster finish.',
    victory:
      'Obi-Wan wins the confrontation. The chase ends with Grievous killed by blaster fire, as established in Revenge of the Sith. Order 66 follows; this mission does not prevent it.',
  },
  {
    id: 'dooku-serenno',
    hero: 'dooku',
    act: 'I',
    location: 'SERENNO PRIVATE ARCHIVE',
    title: 'The count keeps his secrets',
    enemy: 'Republic clone archive-raiding team',
    reward: 3,
    backdrop: 'vault',
    relayPoints: [
      { x: 110, y: 100 },
      { x: 450, y: 380 },
      { x: 790, y: 100 },
    ],
    era: 'Early war · Original Separatist side operation',
    briefing:
      'An original intrusion threatens Dooku’s private supply records. Disable three compromised archive nodes and leave before the Republic clone raiding team transmits its findings. Your saber is precise; lightning only reaches opponents in front of you.',
    victory:
      'The local archive is secured. The hidden identity of Darth Sidious remains concealed in the wider war.',
  },
  {
    id: 'dooku-florrum',
    hero: 'dooku',
    act: 'I',
    location: 'FLORRUM DETENTION SERVICE BAY',
    title: 'A prisoner with no master',
    enemy: 'Pirate security detail',
    reward: 4,
    backdrop: 'undercity',
    forceOnly: true,
    relayPoints: [
      { x: 120, y: 400 },
      { x: 450, y: 100 },
      { x: 790, y: 400 },
    ],
    era: 'During the war · Dooku Captured / The Gungan General',
    source: 'The Clone Wars · S1 E11–12',
    context:
      'Hondo captures Dooku, and Anakin and Obi-Wan also become prisoners. This service-bay escape is invented; their temporary cooperation and the canonical escape still occur.',
    briefing:
      'Disarmed in Hondo’s compound, Dooku must recover an escape route. Use the Force to open three local controls. This side task does not remove the humiliating fact of his capture or his temporary dependence on the Jedi.',
    victory:
      'The local passage opens. Dooku escapes in the wider episode, but the capture and reluctant cooperation remain part of his story.',
  },
  {
    id: 'dooku-sullust',
    hero: 'dooku',
    act: 'II',
    location: 'SULLUST COMMAND SHIP',
    title: 'The price of obedience',
    enemy: 'Intruding Republic boarding droids',
    reward: 4,
    backdrop: 'flagship',
    era: 'During the war · Nightsisters',
    source: 'The Clone Wars · S3 E12 · Nightsisters',
    context:
      'Sidious orders Dooku to eliminate Ventress. This command-deck security encounter is invented; Ventress survives the betrayal and returns to Dathomir.',
    briefing:
      'Secure a damaged command deck while Sidious’s order to eliminate Ventress hangs over the battle. Clear the local intrusion. This victory cannot make Ventress’s canonical survival disappear.',
    victory:
      'The deck is secured. Dooku follows Sidious’s command against Ventress, but she survives his betrayal and returns to Dathomir. Their relationship is permanently broken.',
  },
  {
    id: 'dooku-obadiah',
    hero: 'dooku',
    act: 'III',
    location: 'OBA DIAH RECORDS TERRACE',
    title: 'Erase the trail',
    enemy: 'Pyke-aligned security guard',
    reward: 5,
    backdrop: 'city',
    relayPoints: [
      { x: 100, y: 100 },
      { x: 450, y: 390 },
      { x: 800, y: 100 },
    ],
    era: 'Late war · The Lost One',
    source: 'The Clone Wars · S6 E10 · The Lost One',
    context:
      'The investigation into Sifo-Dyas reaches the Pykes. Dooku kills Lom Pyke to cover his tracks. These local record controls are invented; the Jedi still discover that Tyranus is Dooku.',
    briefing:
      'Destroy three local record links around the Pyke investigation. Pressure from the Jedi is closing the trail. This original side operation cannot prevent their established discovery of the name Tyranus.',
    victory:
      'The local records are cut off. Dooku kills Lom Pyke, but the Jedi learn that Tyranus is Dooku. The cover-up is incomplete, and that discovery remains.',
  },
  {
    id: 'dooku-hand',
    hero: 'dooku',
    act: 'III',
    location: 'INVISIBLE HAND OBSERVATION DECK',
    title: 'The apprentice’s last lesson',
    enemy: 'Anakin Skywalker',
    reward: 5,
    backdrop: 'flagship',
    survivalDuel: true,
    survivalName: 'Anakin',
    era: '19 BBY · Revenge of the Sith',
    source: 'Revenge of the Sith · Rescue of the Chancellor',
    context:
      'Anakin defeats and kills Dooku at Palpatine’s urging. Surviving this forty-five-second gameplay phase leads to that fixed ending, not Dooku’s escape.',
    briefing:
      'Hold off Anakin for forty-five seconds in a compressed phase of the duel. This is the closing chapter of Dooku’s story: success reaches the established ending, in which Anakin defeats and kills him. There is no alternate escape route.',
    victory:
      'The duel reaches its fixed ending. Anakin defeats Dooku and kills him at Palpatine’s urging. Dooku is dead; surviving the gameplay phase did not save him.',
  },
  {
    id: 'ventress-sullust',
    hero: 'ventress',
    act: 'I',
    location: 'SULLUST SHIPWRECK APPROACH',
    title: 'Discarded, not defeated',
    enemy: 'Separatist security droids',
    reward: 3,
    backdrop: 'foundry',
    era: 'During the war · Nightsisters',
    source: 'The Clone Wars · S3 E12 · Nightsisters',
    context:
      'Dooku betrays Ventress under Sidious’s orders. This wreckage escape is invented around her established survival and return to Dathomir.',
    briefing:
      'Dooku has betrayed you. Clear a path through an original wreckage perimeter and survive to return to Dathomir. Paired blades and a healing predator strike reward decisive openings.',
    victory:
      'Ventress escapes the local perimeter. Dooku’s betrayal stands; she returns to Dathomir as a survivor, not his apprentice.',
  },
  {
    id: 'ventress-dathomir',
    hero: 'ventress',
    act: 'II',
    location: 'DATHOMIR REFUGE PATH',
    title: 'What the fire takes',
    enemy: 'Grievous’s droid detachment',
    reward: 4,
    backdrop: 'witch',
    protectObjective: true,
    era: 'During the war · Massacre',
    source: 'The Clone Wars · S4 E19 · Massacre',
    context:
      'Grievous’s forces destroy the Nightsister community. This refuge beacon is an invented local defense. Holding it does not prevent the massacre or restore the dead.',
    briefing:
      'Hold a refuge beacon for forty-five seconds while Grievous’s forces overrun Dathomir. Save a local escape window, not the entire community. The wider massacre is an established loss that this fight cannot undo.',
    victory:
      'The local escape window holds. The Nightsister community is devastated in the wider massacre. Ventress survives, carrying that loss into her independent life.',
  },
  {
    id: 'ventress-quarzite',
    escortWaypoints: [
      { x: 110, y: 390 },
      { x: 450, y: 390 },
      { x: 790, y: 390 },
      { x: 790, y: 75 },
    ],
    hero: 'ventress',
    act: 'II',
    location: 'QUARZITE FREIGHT SIDING',
    title: 'A bounty has a face',
    enemy: 'Freight security droids',
    reward: 4,
    backdrop: 'crystal',
    era: 'During the war · Bounty',
    source: 'The Clone Wars · S4 E20 · Bounty',
    context:
      'Ventress takes a bounty job involving Pluma Sodi and ultimately frees her. This neighboring staff escape is invented; Pluma’s freedom remains part of the episode.',
    briefing:
      'Around the Quarzite job, guide trapped freight workers to a safe siding. At least two must escape. The encounter supports Ventress’s changing priorities without replacing the choice she makes for Pluma.',
    victory:
      'The surviving workers reach safety. In the wider episode, Ventress frees Pluma Sodi. Choosing who benefits from her skills becomes part of her independence.',
  },
  {
    id: 'ventress-ledger',
    hero: 'ventress',
    act: 'III',
    location: 'CORUSCANT BOUNTY EXCHANGE',
    title: 'No master’s account',
    enemy: 'Criminal security detail',
    reward: 4,
    backdrop: 'undercity',
    relayPoints: [
      { x: 120, y: 100 },
      { x: 450, y: 390 },
      { x: 780, y: 100 },
    ],
    era: 'Late war · Original independent-hunter story',
    briefing:
      'A broker has sold Ventress’s location to former Separatist contacts. Disable three tracking records and take the alley exit. This original bounty encounter takes place during her independent life on Coruscant.',
    victory:
      'The local tracking record is erased. Ventress keeps working on her own terms; the larger war and the losses on Dathomir remain unchanged.',
  },
  {
    id: 'ventress-truth',
    hero: 'ventress',
    act: 'III',
    location: 'CORUSCANT INDUSTRIAL WALKWAYS',
    title: 'An unlikely ally',
    enemy: 'Criminal courier and escorts',
    reward: 5,
    backdrop: 'undercity',
    era: 'Late war · To Catch a Jedi',
    source: 'The Clone Wars · S5 E19 · To Catch a Jedi',
    context:
      'Ventress assists the fugitive Ahsoka. This courier interception is invented; Barriss Offee remains responsible for the Temple bombing and Anakin exposes her.',
    briefing:
      'Ahsoka needs a lead, and an underworld courier is about to disappear. Catch the courier and tap USE within reach. This original lead supports the investigation; it does not replace Anakin’s discovery of Barriss.',
    victory:
      'The courier’s local lead reaches a safe contact. Anakin ultimately exposes Barriss Offee. Ahsoka is cleared but chooses to leave the Jedi Order; Ventress’s help does not erase that decision.',
  }
);
chapters.push(
  {
    id: 'rex-christophsis',
    hero: 'rex',
    act: 'I',
    location: 'CHRISTOPHSIS FORWARD LINE',
    title: 'Brothers on the line',
    enemy: 'Separatist battle droids',
    reward: 3,
    backdrop: 'crystal',
    era: 'Early war · The Clone Wars film',
    source: 'The Clone Wars · 2008 film',
    context:
      'Rex serves alongside Anakin on Christophsis. This supply-line firefight is an original side encounter; Anakin and Ahsoka’s shield operation remains separate.',
    briefing:
      'The shield is still up and the 501st needs supplies. Lead a small fire team through a droid-held freight lane. Aim your dual pistols, use cover and call squad support when the firing line becomes too dense.',
    victory:
      'The supply lane opens for the 501st. Anakin and Ahsoka still undertake the shield mission; Rex’s local victory does not replace their role.',
  },
  {
    id: 'rex-rishi',
    hero: 'rex',
    act: 'I',
    location: 'RISHI OUTPOST SERVICE TRENCH',
    title: 'Before the signal falls',
    enemy: 'Commando-droid support units',
    reward: 4,
    backdrop: 'prison',
    relayPoints: [
      { x: 120, y: 110 },
      { x: 450, y: 275 },
      { x: 780, y: 420 },
    ],
    era: 'Early war · Rookies',
    source: 'The Clone Wars · S1 E5 · Rookies',
    context:
      'Rex and Cody inspect the Rishi station. This trench encounter is invented; Hevy’s sacrifice still destroys the occupied outpost and warns the Republic.',
    briefing:
      'During the Rishi inspection, clear an invented service trench and disable three enemy jammers. Squad support helps hold the trench while you work. The larger battle cannot be won simply by clearing these controls: Hevy’s canonical sacrifice still lies ahead.',
    victory:
      'The local jammers fall silent. Hevy sacrifices himself to destroy the outpost, breaking the all-clear signal and warning the Republic. He remains dead in the record.',
  },
  {
    id: 'rex-saleucami',
    hero: 'rex',
    act: 'II',
    location: 'SALEUCAMI FARM ROAD',
    title: 'A different kind of duty',
    enemy: 'Separatist perimeter droids',
    reward: 4,
    backdrop: 'village',
    era: 'During the war · The Deserter',
    source: 'The Clone Wars · S2 E10 · The Deserter',
    context:
      'Rex meets Cut Lawquane and his family while recovering on Saleucami. This evacuation of neighboring civilians is invented; Cut’s decision and Rex’s choice not to report him remain intact.',
    briefing:
      'After meeting Cut’s family, Rex faces an original nearby evacuation task. At least two neighbors must reach the screening shelter. Let civilians wait behind cover, clear the road and call them forward with USE.',
    victory:
      'The surviving neighbors reach shelter. Rex respects Cut’s choice to remain with his family and does not report him. The rescue does not turn Cut back into a serving soldier.',
  },
  {
    id: 'rex-umbara',
    hero: 'rex',
    act: 'II',
    location: 'UMBARA COMMUNICATIONS RIDGE',
    title: 'Question the order',
    enemy: 'Umbaran communications guard',
    reward: 5,
    backdrop: 'jungle',
    relayPoints: [
      { x: 110, y: 100 },
      { x: 450, y: 260 },
      { x: 790, y: 425 },
    ],
    era: 'Late war · Umbara arc',
    source: 'The Clone Wars · S4 E7–10 · Umbara arc',
    context:
      'Krell’s command leads to clone casualties and a staged friendly-fire confrontation. This ridge capture is an original supporting encounter. Waxer dies; the clones arrest Krell and Dogma kills him.',
    briefing:
      'Conflicting orders and broken communications threaten the clones on Umbara. Capture three Umbaran relay positions so squads can identify each other. Your local success does not prevent Krell’s deception or undo the casualties already inflicted.',
    victory:
      'The relays provide a clearer channel. In the wider arc, Waxer dies after Krell’s deception. The clones arrest Krell and Dogma kills him. Rex’s loyalty to his brothers increasingly demands judgment rather than obedience.',
  },
  {
    id: 'rex-fives',
    hero: 'rex',
    act: 'III',
    location: 'CORUSCANT MILITARY RECORDS',
    title: 'The warning he left',
    enemy: 'Compromised security droids',
    reward: 5,
    backdrop: 'vault',
    era: 'Late war · Orders',
    source: 'The Clone Wars · S6 E4 · Orders',
    context:
      'Fives tries to warn Rex and Anakin about the inhibitor chips. Fox fatally shoots Fives. This terminal recovery is an invented side task; it cannot prevent his death or expose the entire plot early.',
    briefing:
      'Fives has raised questions the official reports cannot answer. Recover a local medical transmission using three timed decryption inputs, then extract. This fragment cannot expose the whole conspiracy; Fives’s canonical fate remains fixed.',
    victory:
      'Rex preserves the fragment but cannot establish the full conspiracy. Fives is fatally shot by Fox and dies. His warning stays with Rex; completing this operation does not save him or prevent Order 66.',
  },
  {
    id: 'rex-anaxes',
    hero: 'rex',
    act: 'III',
    location: 'ANAXES RECOVERY CORRIDOR',
    title: 'One more brother',
    enemy: 'Separatist recovery detachment',
    reward: 5,
    backdrop: 'foundry',
    era: 'Final year · The Bad Batch arc',
    source: 'The Clone Wars · S7 E1–4 · The Bad Batch arc',
    context:
      'Rex, Anakin and Clone Force 99 discover that Echo is alive and rescue him from Skako Minor. This Anaxes corridor fight supports the wider campaign. Echo later chooses to join the Bad Batch.',
    briefing:
      'Echo is alive, but the battle is not over. Clear an original Anaxes recovery corridor while the rescued trooper helps counter the Separatist strategy. Use both pistols and squad cover fire to push through the last detachment.',
    victory:
      'The corridor is secure. Echo helps turn the battle and chooses to join Clone Force 99. Rex lets his brother choose his own future. The later Siege of Mandalore and Order 66 still await.',
  }
);
const newOperations = [
  {
    id: 'ahsoka-maul-duel',
    hero: 'ahsoka',
    before: 'ahsoka-tribunal',
    act: 'III',
    location: 'SUNDARI THRONE APPROACH',
    title: 'The shadow brought to ground',
    enemy: 'Darth Maul',
    reward: 5,
    backdrop: 'throne',
    era: '19 BBY · The Phantom Apprentice',
    source: 'The Clone Wars · S7 E10 · The Phantom Apprentice',
    context:
      'Ahsoka defeats and captures Maul during the Siege of Mandalore. This duel compresses the confrontation and keeps his established capture.',
    briefing:
      'Face Maul’s spinning attacks, returning saber and thrown scenery. Dodge committed charges and watch both passes of his blade. Winning leads to Maul’s established capture; it does not prevent Order 66.',
    victory:
      'Ahsoka defeats and captures Maul. His warning and the approaching Order 66 remain part of the established story.',
  },
  {
    id: 'rex-splice',
    hero: 'rex',
    before: 'rex-rishi',
    act: 'I',
    location: 'RISHI CAPTURED DROID BAY',
    title: 'Turn their eyes around',
    enemy: 'Commando-droid security circuits',
    reward: 4,
    backdrop: 'prison',
    game: 'splice',
    era: 'Early war · Original Rishi side task',
    briefing:
      'A captured commando droid contains a local jamming map. Rotate its circuit tiles to carry the signal from IN to OUT, then run each of three access layers. Incorrect submissions damage interface integrity. This invented task does not prevent Hevy’s later sacrifice.',
    victory:
      'The droid yields its local jamming map. Hevy’s sacrifice and the destruction of the outpost still occur in the wider Rishi story.',
  },
  {
    id: 'ahsoka-splice',
    hero: 'ahsoka',
    before: 'ahsoka-verdict',
    act: 'II',
    location: 'CORUSCANT ASTROMECH WORKSHOP',
    title: 'A witness made of wires',
    enemy: 'Damaged astromech access circuits',
    reward: 4,
    backdrop: 'city',
    game: 'splice',
    era: 'During the war · Original astromech investigation',
    briefing:
      'A damaged service astromech recorded a useful local witness trail. Repair three circuit layers by rotating tiles and running the connected route. This original support task does not replace Anakin’s discovery of Barriss or Ahsoka’s choice to leave the Order.',
    victory:
      'The astromech’s local recording is recovered. The wider investigation and Ahsoka’s eventual departure remain established events.',
  },
  {
    id: 'padme-splice',
    hero: 'padme',
    before: 'padme-hostages',
    act: 'II',
    location: 'SENATE COURIER DROID DEPOT',
    title: 'The message they buried',
    enemy: 'Courier-droid security circuits',
    reward: 4,
    backdrop: 'vault',
    game: 'splice',
    era: 'During the war · Original diplomatic investigation',
    briefing:
      'Someone has locked a relief authorization inside a courier droid. Padmé must reroute three circuit layers without destroying the evidence. Connect the left input to the right output and run the splice; a broken circuit triggers security feedback.',
    victory:
      'The relief authorization is recovered intact. This local investigation does not change the Senate hostage crisis or the larger political outcome.',
  },
  {
    id: 'ventress-splice',
    hero: 'ventress',
    before: 'ventress-ledger',
    act: 'III',
    location: 'UNDERCITY SECURITY DROID BENCH',
    title: 'Borrowed permissions',
    enemy: 'Underworld security circuits',
    reward: 4,
    backdrop: 'undercity',
    game: 'splice',
    era: 'Late war · Original independent-hunter task',
    briefing:
      'A broker’s discarded security droid still has access to the bounty exchange. Rotate its three layers of circuits to reclaim those permissions. This is hardware work, not a Force shortcut; wrong submissions damage the interface.',
    victory:
      'Ventress obtains local access credentials. The tracking ledger still needs to be dealt with in its own mission; none of her earlier losses are undone.',
  },
  {
    id: 'anakin-felucia',
    hero: 'anakin',
    before: 'citadel',
    act: 'II',
    location: 'FELUCIA RELAY RIDGE',
    title: 'One signal through the storm',
    enemy: 'Separatist assault droids',
    reward: 4,
    backdrop: 'jungle',
    protectObjective: true,
    hazard: 'artillery',
    era: 'During the war · Original Felucia side operation',
    briefing:
      'A relief column is trapped beyond the ridge. Keep its evacuation beacon online while artillery searches for the signal. Draw attackers away from the transmitter and spend Force with USE to repair it.',
    victory:
      'The beacon holds long enough to guide the relief column out. Felucia remains contested; this local rescue does not end its campaign.',
  },
  {
    id: 'maul-ord',
    hero: 'maul',
    before: 'stygeon',
    act: 'II',
    location: 'ORD MANTELL FREIGHT EXCHANGE',
    title: 'A syndicate’s lifeline',
    enemy: 'Covert droid blockade',
    reward: 4,
    backdrop: 'foundry',
    relayPoints: [
      { x: 125, y: 110 },
      { x: 450, y: 270 },
      { x: 780, y: 420 },
    ],
    era: 'During the war · Original Shadow Collective side encounter',
    briefing:
      'An invented freight exchange feeds Maul’s surviving allies. Capture its three control nodes before a covert blockade closes the supply route. Captured emplacements provide fire support; opponents must be cleared before a node can be taken.',
    victory:
      'The local freight route reopens. This side encounter does not alter Maul’s capture, Talzin’s fate or the later Siege of Mandalore.',
  },
  {
    id: 'ahsoka-convoy',
    hero: 'ahsoka',
    before: 'ahsoka-trandoshan',
    act: 'II',
    location: 'OUTER RIM EVACUATION LANE',
    title: 'The last transport out',
    enemy: 'Separatist interceptors',
    reward: 4,
    backdrop: 'flagship',
    flightGoal: 'escort',
    ionStorm: true,
    era: 'During the war · Original flight operation',
    briefing:
      'Fly escort for a civilian transport through intermittent ion discharges. Keep the ship alive for sixty seconds, break pursuing fighters and fly close with USE to repair damage.',
    victory:
      'The transport clears the interception zone with its passengers. Ahsoka’s other campaigns and later departure from the Order remain unchanged.',
  },
  {
    id: 'ahsoka-ilum',
    hero: 'ahsoka',
    before: 'ahsoka-verdict',
    act: 'II',
    location: 'ILUM SUPPLY LANDING',
    title: 'Footprints in the frost',
    enemy: 'Intruding security droids',
    reward: 4,
    backdrop: 'crystal',
    hazard: 'security-sweep',
    relayPoints: [
      { x: 110, y: 115 },
      { x: 450, y: 400 },
      { x: 795, y: 100 },
    ],
    era: 'During the war · Original Ilum side encounter',
    briefing:
      'An original encounter at a supply landing near the Jedi’s crystal-gathering route. Shut down three intruder scanners while avoiding their sweeping beam. This is a separate support task, not a replacement for the younglings’ Gathering.',
    victory:
      'The landing scanners go dark and the supply route is secured. The younglings’ own trials remain their story.',
  },
  {
    id: 'padme-quarantine',
    hero: 'padme',
    before: 'padme-cato',
    act: 'I',
    location: 'NABOO OUTER QUARANTINE',
    title: 'Beyond the sealed door',
    enemy: 'Separatist perimeter droids',
    reward: 4,
    backdrop: 'village',
    era: 'During the war · Blue Shadow Virus-inspired side encounter',
    briefing:
      'Outside the sealed laboratory, healthy visitors are stranded behind a droid cordon. Guide at least two to a secure screening point. This invented perimeter rescue does not replace Padmé’s infection, the search for a cure, or the episode’s canonical rescue.',
    victory:
      'The surviving visitors reach screening. The virus crisis inside the laboratory and the canonical cure still unfold as established.',
  },
  {
    id: 'padme-manifest',
    hero: 'padme',
    before: 'padme-vote',
    act: 'III',
    location: 'NABOO RELIEF CUSTOMS',
    title: 'The missing manifest',
    enemy: 'Saboteur customs droids',
    reward: 4,
    backdrop: 'vault',
    era: 'During the war · Original relief investigation',
    briefing:
      'A forged manifest has diverted a relief shipment. Enter three precisely timed decryption inputs to recover the original, then reach extraction. Rejected inputs raise the alarm and waste the delivery window.',
    victory:
      'The authentic manifest returns to the relief office. The shipment is redirected to civilians; the wider political story is unchanged.',
  },
  {
    id: 'plagueis-catacomb',
    hero: 'plagueis',
    before: 'plagueis-signal',
    act: 'II',
    location: 'ABANDONED SITH ARCHIVE',
    title: 'What the dead concealed',
    enemy: 'Automated archive guardians',
    reward: 4,
    backdrop: 'temple',
    era: 'WHAT IF? · Original archive expedition',
    briefing:
      'In his separate universe, Plagueis seeks an abandoned archive naming his apprentice’s agents. Clear its automated guardians. Their firing lanes punish open approaches; use cover to bring short-range lightning into reach.',
    victory:
      'The archive yields its local agent list. Its existence and Plagueis’s expedition are original alternate-universe fiction.',
  },
  {
    id: 'plagueis-cooling',
    hero: 'plagueis',
    before: 'plagueis-throne',
    act: 'III',
    location: 'SANCTUM COOLING ARRAY',
    title: 'A current turned against him',
    enemy: 'A sabotaged containment field',
    reward: 4,
    backdrop: 'foundry',
    game: 'containment',
    containmentRate: 1.25,
    containmentGoal: 22,
    era: 'WHAT IF? · Original sanctum infiltration',
    briefing:
      'Sidious has sabotaged the sanctum’s cooling array in this invented universe. Balance a faster-moving field for twenty-two cumulative seconds. The field hesitates and reverses unexpectedly; instability destroys the apparatus.',
    victory:
      'The cooling array stabilizes and the approach to the hidden sanctum remains open in this universe alone.',
  },

  {
    id: 'padme-ceasefire',
    hero: 'padme',
    before: 'padme-hostages',
    act: 'I',
    location: 'NABOO RELIEF SUMMIT',
    title: 'A corridor without weapons',
    enemy: 'Deadlocked relief delegates',
    reward: 3,
    backdrop: 'city',
    game: 'diplomacy',
    era: 'During the war · Original diplomatic side story',
    briefing:
      'A civilian convoy needs permission to cross contested space. Read each delegate’s concern and choose a concrete concession. This original negotiation concerns one relief corridor, not an end to the Clone Wars.',
    victory:
      'The delegates authorize a limited relief corridor. The convoy can depart; the wider war continues.',
  },
  {
    id: 'padme-scanners',
    hero: 'padme',
    before: 'padme-raxus',
    act: 'II',
    location: 'CORUSCANT RELIEF TERMINAL',
    title: 'Medicine under fire',
    enemy: 'Saboteur security droids',
    reward: 4,
    backdrop: 'undercity',
    era: 'During the war · Original relief operation',
    briefing:
      'Saboteurs lock down a medical shipment. Disable three customs scanners and recover the supplies. Padmé has only her blaster and gadgets; the shipment cannot wait for a Jedi escort.',
    victory:
      'The customs lockdown ends and the medicine reaches the relief network. This local success does not prevent later wartime losses.',
  },
  {
    id: 'padme-vote',
    hero: 'padme',
    before: 'padme-records',
    act: 'III',
    location: 'SENATE RELIEF COMMITTEE',
    title: 'The price of a promise',
    enemy: 'A divided relief committee',
    reward: 4,
    backdrop: 'vault',
    game: 'diplomacy',
    era: 'During the war · Original committee side story',
    briefing:
      'Win support for an independently audited relief fund. Delegates need specific answers about corruption, security and local representation. Their vote changes this small fund, not the Republic’s canonical collapse.',
    victory:
      'The committee approves the relief fund with safeguards. The larger conflict and Padmé’s established fate remain unchanged.',
  },
  {
    id: 'plagueis-reactor',
    hero: 'plagueis',
    before: 'plagueis-geonosis',
    act: 'I',
    location: 'MUUNILINST EXPERIMENTAL LAB',
    title: 'The unstable current',
    enemy: 'An unstable containment field',
    reward: 3,
    backdrop: 'vault',
    game: 'containment',
    era: 'WHAT IF? · Original laboratory experiment',
    briefing:
      'In this invented universe, a recovered reactor is overloading. Balance its current inside the moving containment window. The field changes direction unpredictably; only left and right movement controls the gold needle.',
    victory:
      'The experimental current stabilizes. Plagueis retains the recovered laboratory in this separate alternate universe.',
  },
  {
    id: 'plagueis-signal',
    hero: 'plagueis',
    before: 'plagueis-throne',
    act: 'II',
    location: 'HIDDEN RELAY ON SCARRED MOON',
    title: 'Silence the apprentice',
    enemy: 'Sidious’s covert droid guard',
    reward: 4,
    backdrop: 'crystal',
    era: 'WHAT IF? · Original covert operation',
    briefing:
      'Sidious tries to erase his master’s surviving network. Disable three relay controls before the transmission seals the vault accounts. Lightning reaches only a short distance; close in using cover.',
    victory:
      'The erasure signal dies. Plagueis keeps the evidence for his confrontation with Sidious; canonical campaigns remain separate.',
  },
  {
    id: 'ahsoka-skylanes',
    hero: 'ahsoka',
    before: 'ahsoka-verdict',
    act: 'II',
    location: 'CORUSCANT FREIGHT SKYLANES',
    title: 'Through the traffic',
    enemy: 'Freight traffic and security barriers',
    reward: 4,
    backdrop: 'city',
    game: 'speeder',
    era: 'During the war · Original courier side story',
    briefing:
      'Guide a borrowed speeder through three freight lanes to deliver a witness packet. Change lanes and leap low barriers; tall freight containers must be avoided. This original chase does not replace the investigation that clears Ahsoka.',
    victory:
      'The witness packet reaches a safe contact. The later investigation, Barriss’s exposure and Ahsoka’s decision remain fixed.',
  },
];
function addOperation(operation) {
  if (chapters.some((c) => c.id === operation.id)) return;
  if (!chapters.some((c) => c.id === operation.before)) {
    const anchor = newOperations.find((c) => c.id === operation.before);
    if (!anchor) throw new Error('Unknown chapter anchor');
    addOperation(anchor);
  }
  const index = chapters.findIndex((c) => c.id === operation.before);
  chapters.splice(index, 0, { ...operation, optional: true });
}
for (const operation of newOperations) addOperation(operation);
for (const id of [
  'geonosis',
  'anakin-felucia',
  'rex-christophsis',
  'rex-anaxes',
  'ventress-sullust',
  'obiwan-geonosis',
])
  chapters.find((c) => c.id === id).turretPoints = [{ x: 450, y: 300 }];
for (const operation of operations) {
  const before =
    operation.hero === 'rex'
      ? 'rex-rishi'
      : operation.hero === 'padme'
        ? 'padme-hostages'
        : 'stygeon';
  chapters.splice(
    chapters.findIndex((c) => c.id === before),
    0,
    operation
  );
}
const specialAnchors = {
  'maul-holotactics': 'stygeon',
  'ventress-recon': 'ventress-ledger',
  'obiwan-holotactics': 'obiwan-citadel',
  'plagueis-recon': 'plagueis-throne',
};
for (const mission of [...specialChapters].reverse()) {
  const index = chapters.findIndex((c) =>
    specialAnchors[mission.id] ? c.id === specialAnchors[mission.id] : c.hero === mission.hero
  );
  chapters.splice(index, 0, mission);
}
export function heroChapters(heroId) {
  const path = chapters.filter((chapter) => chapter.hero === heroId);
  return path.some((c) => c.storyMain) ? path.filter((c) => c.storyMain) : path;
}

const missionSettings = {
  'ahsoka-maul-duel': ['duel', 3, 1, 'Defeat Maul’s duel phase and reach his established capture.'],
  'rex-splice': ['minigame', 1, 3, 'Connect and run three droid circuit layers.'],
  'ahsoka-splice': ['minigame', 2, 3, 'Repair three astromech access layers.'],
  'padme-splice': ['minigame', 2, 3, 'Recover the courier message through three circuit layers.'],
  'ventress-splice': [
    'minigame',
    3,
    3,
    'Splice three security layers to reclaim access credentials.',
  ],
  'obiwan-ryloth': ['escort', 1, 10, 'Escort at least two villagers to safety.'],
  'obiwan-geonosis': ['holdout', 2, 14, 'Protect the extraction beacon for 45 seconds.'],
  'obiwan-citadel': ['sabotage', 2, 12, 'Disable three auxiliary locks and reach extraction.'],
  'obiwan-mandalore': ['sabotage', 3, 14, 'Open three escape controls without your lightsaber.'],
  'obiwan-utapau': ['duel', 3, 1, 'Win the duel phase before the fixed chase and blaster ending.'],
  'dooku-serenno': ['sabotage', 1, 10, 'Disconnect three compromised archive nodes and extract.'],
  'dooku-florrum': ['sabotage', 1, 10, 'Use the Force to open three service controls and escape.'],
  'dooku-sullust': ['assault', 2, 14, 'Clear fourteen intruding security droids.'],
  'dooku-obadiah': ['sabotage', 3, 14, 'Cut three record links and reach extraction.'],
  'dooku-hand': ['duel', 3, 1, 'Hold Anakin off for 45 seconds; Dooku’s death remains fixed.'],
  'ventress-sullust': ['assault', 1, 10, 'Clear ten security droids from the escape perimeter.'],
  'ventress-dathomir': ['holdout', 2, 14, 'Keep the refuge beacon intact for 45 seconds.'],
  'ventress-quarzite': ['escort', 2, 12, 'Escort at least two freight workers to the safe siding.'],
  'ventress-ledger': ['sabotage', 3, 14, 'Erase three tracking records and reach extraction.'],
  'ventress-truth': ['pursuit', 3, 14, 'Catch the courier and tap USE within reach.'],
  'rex-christophsis': ['assault', 1, 10, 'Clear ten droids from the supply lane.'],
  'rex-rishi': ['sabotage', 1, 10, 'Disable three jammers, then reach extraction.'],
  'rex-saleucami': ['escort', 2, 12, 'Escort at least two civilians to the shelter.'],
  'rex-umbara': ['control', 2, 16, 'Capture three communications relays.'],
  'rex-fives': ['decrypt', 3, 14, 'Recover three timed inputs and extract with the fragment.'],
  'rex-anaxes': ['assault', 3, 18, 'Clear eighteen droids from the recovery corridor.'],
  'anakin-felucia': ['holdout', 2, 14, 'Keep the evacuation beacon intact for 45 seconds.'],
  'maul-ord': ['control', 2, 16, 'Clear and capture the three freight-exchange control nodes.'],
  'ahsoka-convoy': ['flight', 2, 14, 'Protect the civilian transport for 60 seconds.'],
  'ahsoka-ilum': ['sabotage', 2, 12, 'Disable three intruder scanners and reach extraction.'],
  'padme-quarantine': [
    'escort',
    1,
    10,
    'Escort at least two visitors to the secure screening point.',
  ],
  'padme-manifest': [
    'decrypt',
    2,
    12,
    'Decode three inputs at the console, then extract with the manifest.',
  ],
  'plagueis-catacomb': ['assault', 2, 12, 'Clear the twelve automated archive guardians.'],
  'plagueis-cooling': ['minigame', 3, 1, 'Maintain stable containment for 22 cumulative seconds.'],
  'padme-ceasefire': [
    'minigame',
    1,
    4,
    'Resolve four diplomatic objections before confidence collapses.',
  ],
  'padme-vote': ['minigame', 2, 4, 'Secure four committee commitments.'],
  'plagueis-reactor': [
    'minigame',
    2,
    1,
    'Hold the current inside the moving window for 18 seconds in total.',
  ],
  'ahsoka-skylanes': ['minigame', 2, 1, 'Survive the skylane run for 40 seconds.'],
  'padme-scanners': [
    'sabotage',
    2,
    12,
    'Disable three customs scanners, then extract with the shipment.',
  ],
  'plagueis-signal': ['sabotage', 2, 12, 'Disable three erasure relays, then reach extraction.'],
  'ahsoka-lost-saber': [
    'pursuit',
    2,
    14,
    'Catch the fleeing courier and recover the stolen cargo.',
  ],
  'maul-hutta': ['control', 2, 16, 'Capture the three communications nodes.'],
  'padme-records': ['decrypt', 2, 12, 'Time three decryption inputs, then reach extraction.'],
  'padme-cato': ['sabotage', 1, 10, 'Recover the diplomatic records and reach extraction.'],
  'padme-hostages': ['escort', 2, 12, 'Escort at least two staff members to the secure exit.'],
  'padme-raxus': [
    'sabotage',
    2,
    12,
    'Recover three delegation records and leave the transit district.',
  ],
  malevolence: ['flight', 2, 14, 'Pilot the bomber through the ion-cannon engagement.'],
  'ahsoka-ryloth': [
    'flight',
    2,
    14,
    'Protect the transport or strike the blockade’s exposed batteries.',
  ],
  'ahsoka-maridun': ['holdout', 1, 10, 'Protect the Lurmen evacuation approach for 45 seconds.'],
  'ahsoka-trandoshan': [
    'sabotage',
    2,
    12,
    'Open the captive escape corridor without your lightsabers.',
  ],
  'ahsoka-verdict': [
    'sabotage',
    2,
    12,
    'Recover three witness records and escape the pursuit cordon.',
  ],
  'ahsoka-sundari': ['holdout', 3, 14, 'Hold the civilian evacuation route for 45 seconds.'],
  'ahsoka-tribunal': ['sabotage', 3, 14, 'Open the medical corridor so Rex can receive treatment.'],
  'plagueis-vault': [
    'assault',
    1,
    8,
    'Reclaim the hidden vault in this separate What If? continuity.',
  ],
  'plagueis-geonosis': ['sabotage', 2, 12, 'Disable three covert foundry controls, then extract.'],
  'plagueis-throne': ['duel', 3, 1, 'Defeat Sidious in the alternate-universe sanctum.'],

  geonosis: [
    'assault',
    1,
    8,
    'Clear the droid perimeter. A clone squad’s extraction depends on it.',
  ],
  christophsis: ['sabotage', 1, 9, 'Disable 3 shield relays, then reach extraction.'],
  teth: ['holdout', 1, 10, 'Survive 45 seconds while the extraction gunship approaches.'],
  citadel: ['assault', 2, 11, 'Clear the prison corridor before the escape route is sealed.'],
  umbara: ['sabotage', 2, 12, 'Disable 3 targeting relays, then reach extraction.'],
  zygerria: ['sabotage', 2, 12, 'Disable 3 security relays and open the captives’ escape route.'],
  coruscant: ['assault', 3, 14, 'Defeat the hangar detachment and reach the Chancellor’s chamber.'],
  dooku: [
    'duel',
    3,
    1,
    'Defeat Count Dooku in a lightsaber duel. His death is a fixed consequence.',
  ],
  dathomir: ['assault', 1, 7, 'Destroy the probe detachment before it transmits Maul’s location.'],
  florrum: ['holdout', 1, 10, 'Hold out for 45 seconds while Savage prepares a retreat.'],
  cargo: [
    'sabotage',
    2,
    12,
    'Open the rescue corridor, then reach extraction before the ship fails.',
  ],
  'point-rain': ['sabotage', 2, 12, 'Silence the artillery batteries and reach Point Rain.'],
  ahsoka: [
    'duel',
    3,
    1,
    'Survive Ahsoka’s assault for 45 seconds. Her canonical victory is fixed.',
  ],
  mandalore: [
    'duel',
    2,
    1,
    'Defeat Pre Vizsla. His death and Maul’s contested rule are fixed consequences.',
  ],
  stygeon: [
    'sabotage',
    2,
    12,
    'Disable 3 lockdown relays and reach the loyalist extraction point.',
  ],
  'dathomir-fall': [
    'holdout',
    3,
    14,
    'Hold the escape corridor for 45 seconds. Talzin’s fate is fixed.',
  ],
  siege: ['assault', 3, 14, 'Break through the clone cordon before Ahsoka’s forces close in.'],
  venator: [
    'sabotage',
    3,
    14,
    'Use the Force: disable 3 containment relays, then reach the shuttle.',
  ],
};
chapters.push(mustafarChapter);
for (const hero of heroes) hero.universe ||= 'canon';
for (const chapter of chapters) {
  const [mode, difficulty, count, objective] = missionSettings[chapter.id] || [
    chapter.mode,
    chapter.difficulty,
    chapter.count,
    chapter.objective,
  ];
  Object.assign(chapter, {
    mode,
    difficulty,
    count,
    objective,
    deadline:
      chapter.deadline ||
      (mode === 'holdout' ? 60 : mode === 'duel' ? 95 : mode === 'sabotage' ? 100 : 110),
  });
}
export const trainingCost = (level) => level + 2;
export function cleanProgress(value) {
  const result = {
    campaignId:
      typeof value?.campaignId === 'string' && value.campaignId.length < 100
        ? value.campaignId
        : globalThis.crypto?.randomUUID?.() ||
          `campaign-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    hero: 'anakin',
    completed: [],
    levels: Object.fromEntries(heroes.map((hero) => [hero.id, 0])),
    points: 0,
    epilogue: false,
    failures: [],
    resolve: 1,
    pendingRun: null,
    approaches: {},
    difficulty: 'standard',
    disciplines: {},
    techniques: {},
    operations: {},
    discovered: [],
    fieldIntel: [],
    fieldCheckpoints: {},
    strategy: cleanStrategy(),
  };
  if (!value || typeof value !== 'object') return result;
  result.strategy = cleanStrategy(value.strategy);
  result.difficulty = getDifficulty(value.difficulty).id;
  result.resolve = 1;
  if (heroes.some((h) => h.id === value.hero)) result.hero = value.hero;
  if (Array.isArray(value.completed))
    for (const hero of heroes)
      for (const chapter of heroChapters(hero.id)) {
        if (value.completed.includes(chapter.id)) result.completed.push(chapter.id);
        else if (!chapter.optional) break;
      }
  let budget = result.completed.reduce(
    (sum, id) => sum + chapters.find((c) => c.id === id).reward,
    0
  );
  for (const hero of heroes) {
    const requested = Number.isInteger(value.levels?.[hero.id])
      ? Math.max(0, Math.min(3, value.levels[hero.id]))
      : 0;
    for (let level = 0; level < requested && budget >= trainingCost(level); level++) {
      budget -= trainingCost(level);
      result.levels[hero.id]++;
    }
  }
  result.points = budget;
  result.discovered = Array.isArray(value.discovered)
    ? [...new Set(value.discovered.filter((id) => Object.hasOwn(enemyGuide, id)))]
    : [];
  result.fieldIntel = Array.isArray(value.fieldIntel)
    ? [
        ...new Set(
          value.fieldIntel.filter(
            (id) => typeof id === 'string' && id.length < 90 && /^[a-z0-9-]+$/.test(id)
          )
        ),
      ].slice(0, 300)
    : [];
  for (const h of heroes)
    if (result.levels[h.id] >= 2 && techniqueFor(h.id, value.techniques?.[h.id]))
      result.techniques[h.id] = value.techniques[h.id];
  for (const [id, c] of Object.entries(value.fieldCheckpoints || {})) {
    const chapter = chapters.find((m) => m.id === id);
    const route = chapter?.routes?.find(
      (r) => r.id === c?.routeId && ['cruiser', 'bridge'].includes(r.setpiece)
    );
    if (route && !result.completed.includes(id) && Number.isInteger(c.stage))
      result.fieldCheckpoints[id] = { routeId: route.id, stage: Math.max(0, Math.min(3, c.stage)) };
  }
  result.operations = cleanOperationRecords(value.operations, result.completed);
  for (const hero of heroes)
    if (result.levels[hero.id] >= 1 && getDiscipline(hero.id, value.disciplines?.[hero.id]))
      result.disciplines[hero.id] = value.disciplines[hero.id];
  for (const id of result.completed) {
    const candidate = value.approaches?.[id],
      mission = getMission(id, candidate?.routeId);
    if (candidate && mission.routeId === candidate.routeId)
      result.approaches[id] = {
        routeId: mission.routeId,
        report: cleanReport(candidate.report),
        assisted: candidate.assisted === true,
        dialogueChoice: ['shelter', 'route'].includes(candidate.dialogueChoice)
          ? candidate.dialogueChoice
          : null,
        woundedRescued: candidate.woundedRescued === true,
        alarm: candidate.alarm === true,
        time: Number.isFinite(candidate.time)
          ? Math.max(0, Math.min(600, Math.round(candidate.time)))
          : 0,
        rescued: Number.isInteger(candidate.rescued)
          ? Math.max(0, Math.min(3, candidate.rescued))
          : 0,
        integrity: Number.isFinite(candidate.integrity)
          ? Math.max(0, Math.min(240, Math.round(candidate.integrity)))
          : 0,
        commendations: Array.isArray(candidate.commendations)
          ? [...new Set(candidate.commendations.filter((id) => Object.hasOwn(commendations, id)))]
          : [],
        deflections: Number.isInteger(candidate.deflections)
          ? Math.max(0, Math.min(10000, candidate.deflections))
          : 0,
      };
  }
  if (Array.isArray(value.failures))
    result.failures = value.failures
      .filter(
        (f) =>
          f &&
          chapters.some((c) => c.id === f.chapterId) &&
          ['vitality', 'deadline', 'withdrawal', 'objective'].includes(f.reason)
      )
      .slice(
        0,
        hasUnlimitedLives(result.difficulty) ? undefined : getDifficulty(result.difficulty).lives
      )
      .map((f) => ({ chapterId: f.chapterId, reason: f.reason }));
  // Legacy entry checks retain a finite compatibility value; defeat never exhausts story access.
  result.resolve = 1;
  result.epilogue = isStoryComplete(result) && value.epilogue === true;
  if (
    value.pendingRun &&
    canEnter(
      {
        ...result,
        operations: {
          ...result.operations,
          [value.pendingRun.chapterId]: {
            ...result.operations[value.pendingRun.chapterId],
            failed: false,
          },
        },
      },
      value.pendingRun.chapterId
    )
  ) {
    const chapter = chapters.find((c) => c.id === value.pendingRun.chapterId);
    if (chapter.hero === value.pendingRun.heroId)
      result.pendingRun = { heroId: chapter.hero, chapterId: chapter.id };
  }
  return result;
}
export function canEnter(progress, chapterId) {
  const chapter = chapters.find((c) => c.id === chapterId);
  if (
    !chapter ||
    (!chapter.storyMain &&
      !chapter.storyField &&
      mainStoryChapters.some((c) => c.hero === chapter.hero)) ||
    progress.operations?.[chapterId]?.failed ||
    progress.resolve === 0 ||
    progress.completed.includes(chapterId)
  )
    return false;
  if (chapter.storyField) return true;
  const previous = heroChapters(chapter.hero)
    .slice(0, heroChapters(chapter.hero).indexOf(chapter))
    .filter((c) => !c.optional)
    .at(-1);
  return !previous || progress.completed.includes(previous.id);
}
export function recordVictory(progress, battle) {
  if (battle.status !== 'won' || !canEnter(progress, battle.chapterId)) return progress;
  const chapter = chapters.find((c) => c.id === battle.chapterId);
  if (chapter.hero !== battle.heroId) return progress;
  delete progress.fieldCheckpoints[chapter.id];
  settleDeployment(
    progress,
    battle,
    chapter,
    deploymentDeadline(
      missionDeadline(getMission(battle.chapterId, battle.routeId), battle.difficultyId),
      getMission(battle.chapterId, battle.routeId),
      battle.deadlineScale || 1
    )
  );
  return {
    ...progress,
    completed: [...progress.completed, chapter.id],
    points: progress.points + chapter.reward,
    approaches: {
      ...progress.approaches,
      [chapter.id]: {
        routeId: battle.routeId || 'standard',
        report: battle.reportOverride || battleReport(battle),
        assisted: battle.assisted === true,
        dialogueChoice: battle.dialogueChoice || null,
        woundedRescued: battle.woundedRescued === true,
        alarm: battle.alarm === true,
        time: Math.round(battle.time || 0),
        rescued: battle.allies?.filter((ally) => ally.safe).length || 0,
        integrity:
          battle.beacon?.hp ||
          (getMission(battle.chapterId, battle.routeId).flightGoal === 'escort'
            ? battle.convoy?.hp
            : 0) ||
          0,
        deflections: battle.deflections || 0,
        commendations: earnCommendations(battle, getMission(battle.chapterId, battle.routeId)),
      },
    },
    pendingRun: null,
  };
}
export function trainHero(progress, heroId) {
  if (progress.resolve === 0 || !heroes.some((h) => h.id === heroId)) return progress;
  const level = progress.levels[heroId],
    cost = trainingCost(level);
  if (level >= 3 || progress.points < cost) return progress;
  return {
    ...progress,
    points: progress.points - cost,
    levels: { ...progress.levels, [heroId]: level + 1 },
  };
}
export function storyConsequences(progress) {
  const facts = [...operationConsequences(progress.operations)];
  if (progress.completed.includes('obiwan-citadel'))
    facts.push({
      name: 'Even Piell',
      status: 'Dead',
      detail:
        'Dies during the wider Citadel escape; opening the auxiliary locks does not save him.',
    });
  if (progress.completed.includes('obiwan-mandalore'))
    facts.push({
      name: 'Duchess Satine Kryze',
      status: 'Dead',
      detail: 'Killed by Maul. Obi-Wan’s escape cannot undo her death.',
    });
  if (progress.completed.includes('obiwan-utapau'))
    facts.push({
      name: 'General Grievous',
      status: 'Dead',
      detail: 'Killed by Obi-Wan with blaster fire after the Utapau confrontation.',
    });
  if (progress.completed.includes('dooku-hand') && !progress.completed.includes('dooku'))
    facts.push({
      name: 'Count Dooku',
      status: 'Dead',
      detail:
        'Anakin kills him aboard the Invisible Hand. Completing Dooku’s closing gameplay phase does not create an escape.',
    });
  if (progress.completed.includes('ventress-dathomir'))
    facts.push({
      name: 'Nightsisters of Dathomir',
      status: 'Community devastated',
      detail:
        'Grievous’s forces carry out the massacre. Ventress’s local beacon defense does not prevent it.',
    });
  if (progress.completed.includes('rex-rishi'))
    facts.push({
      name: 'Hevy',
      status: 'Dead',
      detail:
        'Sacrifices himself at Rishi. The service-trench operation does not prevent his death.',
    });
  if (progress.completed.includes('rex-umbara'))
    facts.push({
      name: 'Waxer',
      status: 'Dead',
      detail: 'Dies after Krell’s friendly-fire deception on Umbara.',
    });
  if (progress.completed.includes('rex-fives'))
    facts.push({
      name: 'Fives',
      status: 'Dead',
      detail:
        'Fatally shot by Fox. Rex retains his warning; a recovered fragment does not undo his death.',
    });
  if (progress.completed.includes('rex-anaxes'))
    facts.push({
      name: 'Echo',
      status: 'Alive · Chose the Bad Batch',
      detail: 'Rescued from Separatist captivity and chooses to join Clone Force 99.',
    });
  if (progress.completed.includes('plagueis-throne'))
    facts.push({
      name: 'Darth Sidious',
      status: 'Defeated · What If?',
      universe: 'plagueis-what-if',
      detail:
        'In Plagueis’s invented universe only, his former apprentice loses this confrontation and retreats. Sidious’s canonical fate is unchanged.',
    });
  if (progress.completed.includes('padme-raxus'))
    facts.push({
      name: 'Mina Bonteri',
      status: 'Dead',
      detail:
        'Killed after the peace initiative is sabotaged. The local extraction on Raxus does not prevent her death.',
    });
  if (progress.completed.includes('ahsoka-trandoshan'))
    facts.push({
      name: 'Kalifa',
      status: 'Dead',
      detail:
        'Killed by the Trandoshan hunters on Wasskah. The surviving captives escape later; Kalifa does not return.',
    });
  if (progress.completed.includes('ahsoka-verdict'))
    facts.push({
      name: 'Ahsoka’s verdict',
      status: 'Cleared',
      detail: 'Barriss is exposed. Ahsoka declines the Council’s offer and leaves the Jedi Order.',
    });
  if (progress.completed.includes('mandalore'))
    facts.push({
      name: 'Pre Vizsla',
      status: 'Dead',
      detail:
        'Defeated and killed by Maul in the duel for leadership. Bo-Katan rejects Maul’s rule.',
    });
  if (progress.completed.includes('stygeon'))
    facts.push({
      name: 'Savage Opress',
      status: 'Dead',
      detail: 'Killed by Darth Sidious before Maul’s imprisonment on Stygeon Prime.',
    });
  if (progress.completed.includes('dathomir-fall'))
    facts.push({
      name: 'Mother Talzin',
      status: 'Dead',
      detail: 'Killed by Grievous during the confrontation on Dathomir.',
    });
  if (progress.completed.includes('dooku'))
    facts.push({
      name: 'Count Dooku',
      status: 'Dead',
      detail: 'Executed by Anakin aboard the Invisible Hand.',
    });
  if (progress.completed.includes('venator'))
    facts.push({
      name: 'Order 66',
      status: 'Executed',
      detail: 'The clone army turns on the Jedi. Maul escapes the Tribunal without a lightsaber.',
    });
  if (progress.epilogue)
    facts.push(
      {
        name: 'Padmé Amidala',
        status: 'Dead',
        detail:
          'Dies on Polis Massa after giving birth to Luke and Leia. She cannot return in this campaign.',
      },
      {
        name: 'Anakin Skywalker',
        status: 'Darth Vader',
        detail:
          'Falls to the dark side, is defeated by Obi-Wan on Mustafar, and survives in the suit of Darth Vader.',
      },
      {
        name: 'The Republic',
        status: 'Fallen',
        detail: 'The Galactic Empire replaces the Republic. The Clone Wars are over.',
      }
    );
  if (progress.completed.includes('plo-cato'))
    facts.push({
      name: 'Plo Koon',
      status: 'Dead',
      detail: 'Shot down by his clone wingmen over Cato Neimoidia when Order 66 is issued.',
    });
  if (
    progress.completed.includes('obiwan-mustafar') &&
    !facts.some((f) => f.name === 'Anakin Skywalker')
  )
    facts.push({
      name: 'Anakin Skywalker',
      status: 'Darth Vader',
      detail:
        'Defeated on Mustafar and later survives in the suit of Darth Vader. The duel does not kill him.',
    });
  if (progress.completed.includes('grievous-utapau'))
    facts.push({
      name: 'General Grievous',
      status: 'Dead',
      detail:
        'Killed by Obi-Wan Kenobi on Utapau. Completing the local encounter does not change his death.',
    });
  const endings = {
    dooku: ['Count Dooku', 'Dead', 'Executed by Anakin aboard the Invisible Hand.'],
    grievous: ['General Grievous', 'Dead', 'Killed by Obi-Wan on Utapau.'],
    plo: ['Plo Koon', 'Dead', 'Shot down over Cato Neimoidia when Order 66 is issued.'],
    maul: [
      'Darth Maul',
      'Captured',
      'Sidious captures Maul; winning the playable phase does not overthrow him.',
    ],
  };
  for (const [hero, [name, status, detail]] of Object.entries(endings))
    if (progress.completed.includes(`story-${hero}-finale`) && !facts.some((f) => f.name === name))
      facts.push({ name, status, detail });
  const finales = {
    'story-talzin-finale': [
      {
        name: 'Mother Talzin',
        status: 'Dead',
        detail:
          'Sacrifices herself on Dathomir and is killed by Grievous while Maul escapes. The playable protective phase does not undo her death.',
      },
    ],
    'story-savage-finale': [
      { name: 'Savage Opress', status: 'Dead', detail: 'Killed by Sidious on Mandalore.' },
      {
        name: 'Darth Maul',
        status: 'Captured',
        detail: 'Captured by Sidious after Savage’s death.',
      },
    ],
    'story-anakin-finale': [
      {
        name: 'Count Dooku',
        status: 'Dead',
        detail: 'Defeated and executed aboard the Invisible Hand.',
      },
    ],
    'story-obiwan-finale': [
      { name: 'General Grievous', status: 'Dead', detail: 'Killed by Obi-Wan on Utapau.' },
    ],
    'story-sidious-finale': [
      { name: 'Darth Maul', status: 'Captured', detail: 'Captured by Sidious on Mandalore.' },
      {
        name: 'Savage Opress',
        status: 'Dead',
        detail: 'Killed by Sidious during the wider confrontation.',
      },
    ],
    'story-ahsoka-finale': [
      { name: 'Darth Maul', status: 'Captured', detail: 'Captured during the Siege of Mandalore.' },
    ],
  };
  for (const [id, events] of Object.entries(finales))
    if (progress.completed.includes(id))
      for (const fact of events) if (!facts.some((f) => f.name === fact.name)) facts.push(fact);
  for (const c of cloneWarsCharacters)
    if (progress.completed.includes(`story-${c.id}-finale`))
      facts.push({ name: c.name, status: 'Archive complete', detail: c.ending });
  return facts;
}

export function recordDefeat(progress, battle) {
  if (
    battle.status !== 'lost' ||
    !canEnter(
      {
        ...progress,
        operations: {
          ...progress.operations,
          [battle.chapterId]: { ...progress.operations[battle.chapterId], failed: false },
        },
      },
      battle.chapterId
    )
  )
    return progress;
  const chapter = chapters.find((c) => c.id === battle.chapterId);
  if (chapter.hero !== battle.heroId) return progress;
  const reason = ['vitality', 'deadline', 'withdrawal', 'objective'].includes(battle.failureReason)
    ? battle.failureReason
    : 'vitality';
  return {
    ...progress,
    resolve: 1,
    failures: [...progress.failures, { chapterId: chapter.id, reason }],
    pendingRun: null,
  };
}

export function isStoryComplete(progress) {
  return ['anakin', 'maul'].every((hero) =>
    heroChapters(hero)
      .filter((chapter) => !chapter.optional)
      .every((chapter) => progress.completed.includes(chapter.id))
  );
}
const episodeDetails = {
  cargo: {
    source: 'The Clone Wars · S2 E2 · Cargo of Doom',
    context:
      'Anakin boards a Separatist frigate and must save Ahsoka from Cad Bane. This deck, its relay puzzle, and its route outcomes are original gameplay; Anakin’s bargain and Bane’s escape follow the episode.',
    routes: [
      {
        id: 'bulkheads',
        name: 'Seal the breach',
        description:
          'Three controls, a safer corridor. Seal the outer bulkheads before extracting. Slower route; the hull breach shuts off after your first relay.',
        mode: 'sabotage',
        hazard: 'breach',
        breachSealable: true,
        relayPoints: [
          { x: 115, y: 150 },
          { x: 785, y: 150 },
          { x: 450, y: 100 },
        ],
        exit: { x: 450, y: 495 },
        count: 10,
        deadline: 110,
        outcome:
          'You sealed the damaged compartment and opened the safer rescue corridor. Your boarding team withdrew through a pressurized passage.',
      },
      {
        id: 'emergency',
        name: 'Emergency override',
        description:
          'Two controls, constant decompression. Force the rescue route open while air pulls you toward the breach. Faster, with less cover.',
        mode: 'sabotage',
        hazard: 'breach',
        relayPoints: [
          { x: 145, y: 130 },
          { x: 755, y: 130 },
        ],
        exit: { x: 450, y: 495 },
        count: 14,
        deadline: 85,
        outcome:
          'You forced the shorter emergency passage open under decompression. The rescue route held, but the damaged compartment was lost.',
      },
    ],
  },
  'point-rain': {
    source: 'The Clone Wars · S2 E5 · Landing at Point Rain',
    context:
      'Anakin, Obi-Wan, and Ki-Adi-Mundi fight to regroup after a disastrous landing on Geonosis. The artillery lane and control positions here are original encounters inspired by that battle.',
    routes: [
      {
        id: 'charge',
        name: 'Straight through the fire',
        description:
          'Clear twelve defenders under live artillery. Red impact circles give you a brief window to move clear. No relay detour.',
        mode: 'assault',
        count: 12,
        hazard: 'artillery',
        deadline: 100,
        outcome:
          'You broke the center under artillery fire and reached the rendezvous directly. The gun batteries remained active behind your advance.',
      },
      {
        id: 'flank',
        name: 'Silence the batteries',
        description:
          'Flank two fire-control stations. Disable both to end the bombardment, then extract through the canyon.',
        mode: 'sabotage',
        count: 10,
        hazard: 'artillery',
        relayPoints: [
          { x: 120, y: 115 },
          { x: 780, y: 115 },
        ],
        exit: { x: 450, y: 495 },
        deadline: 115,
        outcome:
          'You silenced the local artillery batteries before regrouping. The quieter approach gave following units a safer route through the canyon.',
      },
    ],
  },
  citadel: {
    source: 'The Clone Wars · S3 E18–20 · The Citadel / Counterattack / Citadel Rescue',
    context:
      'The rescue team uses carbon-freezing to bypass life-form scanners and infiltrate the Citadel. These corridors and optional alarm mechanics are original. Even Piell’s death in the wider rescue remains unchanged.',
    routes: [
      {
        id: 'quiet',
        name: 'Stay off the scanners',
        description:
          'Use the maintenance corridor. Patrols engage only when you approach, attack, or use the Force. Disable two locks and extract; raising the alarm summons the full garrison.',
        mode: 'sabotage',
        stealth: true,
        count: 12,
        relayPoints: [
          { x: 110, y: 110 },
          { x: 790, y: 110 },
        ],
        exit: { x: 450, y: 495 },
        deadline: 110,
        outcome: 'You threaded the maintenance corridor and opened the extraction locks.',
      },
      {
        id: 'breakout',
        name: 'Force a breakout',
        description:
          'Take the main corridor. Eleven defenders, no silent route, no access-lock puzzle. Fight through the garrison before lockdown.',
        mode: 'assault',
        count: 11,
        deadline: 100,
        outcome:
          'You forced the main corridor open in a direct breakout, drawing the garrison away from the prison route.',
      },
    ],
  },
  mandalore: {
    source: 'The Clone Wars · S5 E15 · Shades of Reason',
    context:
      'Maul challenges Pre Vizsla, kills him, and claims leadership. Bo-Katan rejects the outsider. The arena, attack patterns, and tactical styles are gameplay interpretations.',
    routes: [
      {
        id: 'pressure',
        name: 'Relentless pressure',
        description:
          'Faster saber swings and a stronger Force attack, but 15% less starting vitality. Break Vizsla’s guard before his second phase.',
        mode: 'duel',
        attackSpeed: 0.24,
        vitalityScale: 0.85,
        forceScale: 1.2,
        outcome:
          'You overwhelmed Vizsla with relentless close-range pressure before claiming leadership.',
      },
      {
        id: 'counter',
        name: 'Patient counterattack',
        description:
          'Start with full vitality. Successful blocks recover extra Force, giving you more opportunities to break his guard.',
        mode: 'duel',
        parryRecovery: 6,
        outcome:
          'You turned Vizsla’s attacks against him, conserving your strength for the decisive counterattack.',
      },
    ],
  },
  ahsoka: {
    source: 'The Clone Wars · S7 E10 · The Phantom Apprentice',
    context:
      'Ahsoka refuses Maul’s offer, duels him, defeats him, and saves him from falling. The survival challenge below varies your tactics but never allows Ahsoka to die or Maul to escape capture.',
    routes: [
      {
        id: 'fury',
        name: 'Fight for an opening',
        description:
          'Survive 45 seconds. Your attacks can stagger Ahsoka briefly, but cannot kill her. Force pulses interrupt her attacks.',
        mode: 'duel',
        survivalDuel: true,
        staggerOnStrike: true,
        deadline: 65,
        outcome:
          'You forced brief openings through aggressive attacks, but Ahsoka ultimately disarmed and captured you.',
      },
      {
        id: 'evade',
        name: 'Stay beyond her blades',
        description:
          'Survive 45 seconds with a faster defensive-ability cooldown. Conserve Force, evade her approach, and deflect incoming pressure.',
        mode: 'duel',
        survivalDuel: true,
        dashRecovery: 0.75,
        deadline: 65,
        outcome:
          'You prolonged the confrontation through movement and evasion. Ahsoka still won the duel and took you prisoner.',
      },
    ],
  },
  venator: {
    source: 'The Clone Wars · S7 E11–12 · Shattered / Victory and Death',
    context:
      'Released by Ahsoka during Order 66, Maul uses the Force without a saber, destroys the cruiser’s hyperdrive, and escapes aboard a shuttle. These two corridor routes are original local detours within that escape.',
    routes: [
      {
        id: 'rupture',
        name: 'Through the engine deck',
        description:
          'Disable three containment controls amid a hull breach, then reach the shuttle. Debris replaces your saber.',
        mode: 'sabotage',
        hazard: 'breach',
        relayPoints: [
          { x: 110, y: 370 },
          { x: 790, y: 140 },
          { x: 450, y: 80 },
        ],
        exit: { x: 780, y: 475 },
        outcome:
          'You escaped through the collapsing engine corridor. The Tribunal’s hyperdrive was destroyed and Maul reached a shuttle.',
      },
      {
        id: 'service',
        name: 'Through the service spine',
        description:
          'Avoid initial detection while disabling two local access locks. Attacking or approaching a patrol raises the alarm. Maul still destroys the hyperdrive in the canonical sequence.',
        mode: 'sabotage',
        stealth: true,
        relayPoints: [
          { x: 115, y: 100 },
          { x: 780, y: 420 },
        ],
        exit: { x: 450, y: 495 },
        outcome:
          'You slipped through a service detour on the way to the shuttle. This did not undo the hyperdrive’s destruction or the Tribunal’s fate.',
      },
    ],
  },
};

Object.assign(episodeDetails, {
  'ahsoka-maridun': {
    source: 'The Clone Wars · S1 E14 · Defenders of Peace',
    context:
      'The Jedi protect a Lurmen village from a Separatist weapon. This perimeter encounter and its shield mechanic are original gameplay.',
    routes: [
      {
        id: 'shield',
        name: 'Reinforce the shield',
        description:
          'Hold for 45 seconds with a protective shield zone. Remain near its blue center to recharge Force slowly.',
        mode: 'holdout',
        shieldZone: true,
        outcome: 'You held the protected approach while the Lurmen moved away from the fighting.',
      },
      {
        id: 'perimeter',
        name: 'Meet them at the perimeter',
        description:
          'A wider open approach and a faster signature-ability cooldown. Keep moving to keep the droids away from the village.',
        mode: 'holdout',
        dashRecovery: 0.8,
        outcome:
          'You kept the droid assault occupied at the outer perimeter while the village withdrew.',
      },
    ],
  },
  'ahsoka-trandoshan': {
    source: 'The Clone Wars · S3 E21–22 · Padawan Lost / Wookiee Hunt',
    context:
      'Ahsoka is taken to Wasskah without her weapons, joins the captive younglings, and helps organize resistance. This access route is invented; Kalifa’s death remains fixed.',
    routes: [
      {
        id: 'hidden',
        name: 'Avoid the hunting party',
        description:
          'Two access controls and alert patrols. Stay out of their sight and escape without announcing yourself.',
        mode: 'sabotage',
        stealth: true,
        relayPoints: [
          { x: 135, y: 100 },
          { x: 765, y: 100 },
        ],
        outcome: 'You opened a concealed corridor for the surviving captives.',
      },
      {
        id: 'resistance',
        name: 'Draw the hunters away',
        description:
          'Three controls, an active hunting detail, and no quiet opening. Use the Force to keep the hunters occupied.',
        mode: 'sabotage',
        relayPoints: [
          { x: 100, y: 120 },
          { x: 800, y: 120 },
          { x: 450, y: 80 },
        ],
        outcome:
          'You drew the hunters toward you while the surviving captives reached the escape route.',
      },
    ],
  },
  'ahsoka-verdict': {
    source: 'The Clone Wars · S5 E19–20 · To Catch a Jedi / The Wrong Jedi',
    context:
      'Ahsoka flees while framed for the Temple bombing; Anakin exposes Barriss. The witness terminals here are an original support encounter, not the evidence that replaces his discovery.',
    routes: [
      {
        id: 'quiet',
        name: 'Follow the witnesses',
        description:
          'Three terminals. Avoid detection and recover local witness statements without attacking the pursuit detail.',
        mode: 'sabotage',
        stealth: true,
        relayPoints: [
          { x: 110, y: 100 },
          { x: 790, y: 420 },
          { x: 450, y: 90 },
        ],
        outcome:
          'You gathered the local witness records without surrendering to the pursuit detail.',
      },
      {
        id: 'decoy',
        name: 'Make a diversion',
        description:
          'Two terminals, a shorter deadline, and immediate pursuit. Use nonlethal Force to make space for your escape.',
        mode: 'sabotage',
        relayPoints: [
          { x: 135, y: 100 },
          { x: 765, y: 420 },
        ],
        deadline: 80,
        outcome:
          'You created a diversion and escaped with a smaller but useful set of local records.',
      },
    ],
  },
  'ahsoka-tribunal': {
    source: 'The Clone Wars · S7 E11 · Shattered',
    context:
      'Rex tells Ahsoka to find Fives. She discovers the inhibitor chips and removes Rex’s with the droids’ help. The treatment-corridor controls below are original gameplay.',
    routes: [
      {
        id: 'medical',
        name: 'Secure the treatment route',
        description:
          'Three controls with a shield recharge zone near the medbay entrance. Repel the clone cordon without killing its members.',
        mode: 'sabotage',
        shieldZone: true,
        relayPoints: [
          { x: 115, y: 100 },
          { x: 785, y: 100 },
          { x: 450, y: 160 },
        ],
        outcome: 'You secured the treatment corridor while the astromechs prepared to help Rex.',
      },
      {
        id: 'service',
        name: 'Use the service route',
        description:
          'Two access locks and undetected patrols at the start. Quiet movement gives the medbay team more space.',
        mode: 'sabotage',
        stealth: true,
        relayPoints: [
          { x: 110, y: 380 },
          { x: 790, y: 100 },
        ],
        outcome: 'You opened a service route and diverted the cordon from the medical deck.',
      },
    ],
  },
  'plagueis-vault': {
    source: 'Original What If? · Not an episode adaptation',
    context:
      'The survival premise and all events in this universe are invented. The opera story in Revenge of the Sith informs the rivalry; this is not current canon or a retelling of the Legends novel.',
    routes: [
      {
        id: 'reclaim',
        name: 'Reclaim it by force',
        description:
          'Destroy eight security droids. Your fictional essence siphon restores 25 vitality with each Force pulse.',
        mode: 'assault',
        count: 8,
        outcome: 'You shattered the vault’s security and reclaimed the old accounts openly.',
      },
      {
        id: 'ghost',
        name: 'The master was never here',
        description:
          'Quietly disable two ownership locks and withdraw. Detection activates the security response.',
        mode: 'sabotage',
        stealth: true,
        relayPoints: [
          { x: 120, y: 100 },
          { x: 780, y: 100 },
        ],
        outcome:
          'You reclaimed the vault’s access network without openly announcing your survival.',
      },
    ],
  },
  'plagueis-geonosis': {
    source: 'Original What If? · Not an episode adaptation',
    context:
      'An original alternate-universe foundry operation. Plagueis is not a participant in the canonical Clone Wars.',
    routes: [
      {
        id: 'sabotage',
        name: 'Shut down the accounts',
        description:
          'Three foundry controls under an active security response. Reach the extraction marker when the line goes dark.',
        mode: 'sabotage',
        relayPoints: [
          { x: 100, y: 110 },
          { x: 800, y: 400 },
          { x: 450, y: 80 },
        ],
        outcome: 'You shut down the covert production line and traced its funding back to Sidious.',
      },
      {
        id: 'freight',
        name: 'Slip through the freight line',
        description:
          'Two ownership controls and an initially silent security network. Reveal your hand only when necessary.',
        mode: 'sabotage',
        stealth: true,
        relayPoints: [
          { x: 130, y: 100 },
          { x: 770, y: 420 },
        ],
        outcome:
          'You cut the covert freight controls and recovered the financial link without a frontal assault.',
      },
    ],
  },
});

Object.assign(episodeDetails, {
  malevolence: {
    source: 'The Clone Wars · S1 E3 · Shadow of Malevolence',
    context:
      'Anakin leads a Y-wing attack through the nebula to strike the Malevolence. The three target positions and optional transport escort here are gameplay inventions around the canonical ion-weapon attack.',
    routes: [
      {
        id: 'ion-array',
        name: 'Attack the ion array',
        description:
          'A full flight mission. Manually aim your cannons at three batteries; manage weapon heat, dodge ion pulses, and use homing missiles to break through.',
        mode: 'flight',
        flightGoal: 'strike',
        ionStorm: true,
        deadline: 110,
        objective: 'Destroy all three ion-array positions before the deadline.',
        outcome:
          'Your bomber disabled the three local ion-array positions while avoiding the charging discharge.',
      },
      {
        id: 'wing-cover',
        name: 'Cover the bomber wing',
        description:
          'Protect the support transport for 60 seconds. Draw fighters away, use your shield, and spend energy to repair it when you are close.',
        mode: 'flight',
        flightGoal: 'escort',
        ionStorm: true,
        deadline: 80,
        objective: 'Keep the transport intact for 60 seconds.',
        outcome:
          'Your covering flight kept the support transport intact through the ion engagement.',
      },
    ],
  },
  'ahsoka-ryloth': {
    source: 'The Clone Wars · S1 E19 · Storm Over Ryloth',
    context:
      'Ahsoka suffers losses in her first attack, then helps execute the renewed operation against the blockade. The escort and three-battery attack are original gameplay, not a replacement for Anakin’s deception.',
    routes: [
      {
        id: 'protect',
        name: 'Bring your people home',
        description:
          'Escort the support transport for 60 seconds. Incoming fighters and debris threaten both of you; fly close and hold USE to spend energy on repairs.',
        mode: 'flight',
        flightGoal: 'escort',
        deadline: 80,
        objective: 'Protect the support transport for 60 seconds.',
        outcome:
          'You kept the support transport intact, applying the lesson that a mission is more than the number of enemies destroyed.',
      },
      {
        id: 'batteries',
        name: 'Open a corridor',
        description:
          'A precision strike on three blockade batteries. Aim your cannons, fire homing missiles, and let weapons cool between volleys.',
        mode: 'flight',
        flightGoal: 'strike',
        deadline: 110,
        objective: 'Destroy three exposed blockade batteries.',
        outcome: 'You opened a local corridor by disabling the three exposed batteries.',
      },
    ],
  },
  'ahsoka-sundari': {
    source: 'The Clone Wars · S7 E9 · Old Friends Not Forgotten',
    context:
      'Ahsoka and Bo-Katan’s forces move against Maul’s Mandalorians. This civilian escort and its route are invented local gameplay during the Siege of Mandalore.',
    routes: [
      {
        id: 'escort',
        name: 'Walk them to safety',
        description:
          'Escort three civilians through the streets. At least two must reach extraction. Stay close so they follow; tap USE to make them wait behind cover or follow again.',
        mode: 'escort',
        deadline: 120,
        objective: 'Escort at least two civilians to the northern extraction point.',
        outcome:
          'You personally escorted the surviving civilians through the streets to the extraction point.',
      },
      {
        id: 'defend',
        name: 'Hold the evacuation gate',
        description:
          'Hold for 45 seconds while protecting the evacuation beacon. Enemies can damage the beacon as well as you. If it falls, the mission fails.',
        mode: 'holdout',
        protectObjective: true,
        deadline: 65,
        objective: 'Keep the evacuation beacon intact for 45 seconds.',
        outcome:
          'You held the evacuation gate and kept the beacon online until the local withdrawal was complete.',
      },
    ],
  },
});
for (const chapter of chapters) {
  if (chapter.id === 'teth') {
    chapter.protectObjective = true;
    chapter.objective = 'Keep the extraction beacon intact for 45 seconds.';
  }
  if (chapter.id === 'ahsoka-maridun') chapter.protectObjective = true;
  if (chapter.id === 'stygeon') chapter.hazard = 'security-sweep';
}
const breakout = episodeDetails.citadel.routes.find((route) => route.id === 'breakout');
breakout.hazard = 'security-sweep';
breakout.description +=
  ' Moving security beams sweep the floor: cross them while the sweep is inactive.';

Object.assign(episodeDetails, {
  'padme-cato': {
    source: 'The Clone Wars · S2 E4 · Senate Spy',
    context:
      'Padmé investigates Clovis on Cato Neimoidia, is poisoned, and is saved. The security wing, terminals, and combat here are original side-encounter gameplay rather than a literal recreation of every episode scene.',
    routes: [
      {
        id: 'credentials',
        name: 'Let the credentials do the talking',
        description:
          'Two record terminals and undetected patrols. A holodecoy can distract the security response, but shooting or stunning exposes you.',
        mode: 'sabotage',
        stealth: true,
        relayPoints: [
          { x: 110, y: 110 },
          { x: 790, y: 110 },
        ],
        outcome: 'You recovered the local transaction records through the quieter security route.',
      },
      {
        id: 'blaster',
        name: 'Extraction under fire',
        description:
          'Three terminals with an active security response. Aim your blaster, move between cover, and use a stun grenade when surrounded.',
        mode: 'sabotage',
        relayPoints: [
          { x: 110, y: 100 },
          { x: 790, y: 400 },
          { x: 450, y: 90 },
        ],
        outcome: 'You fought through the security wing and extracted the local records under fire.',
      },
    ],
  },
  'padme-hostages': {
    source: 'The Clone Wars · S1 E22 · Hostage Crisis',
    context:
      'Bane’s group takes senators hostage to secure Ziro’s release. This staff escort is an invented service-level encounter; it does not replace the episode’s hostage-room rescue.',
    routes: [
      {
        id: 'staff',
        name: 'No one left in the corridor',
        description:
          'Escort three staff members through the service level. At least two must reach the secure exit. Tap USE nearby to tell them to wait or follow.',
        mode: 'escort',
        deadline: 125,
        objective: 'Escort at least two staff members to the secure exit.',
        outcome:
          'You guided the surviving staff members through the service level to the secure exit.',
      },
    ],
  },
  'padme-raxus': {
    source: 'The Clone Wars · S3 E10 · Heroes on Both Sides',
    context:
      'Padmé and Ahsoka meet Mina Bonteri on Raxus to pursue peace. This local records encounter is invented. The sabotage of the initiative and Mina’s death remain established consequences.',
    routes: [
      {
        id: 'contacts',
        name: 'Protect the contacts',
        description:
          'Three local record terminals, undetected patrols, and no reason to start a firefight. Use your decoy to draw attention away from the route.',
        mode: 'sabotage',
        stealth: true,
        relayPoints: [
          { x: 110, y: 100 },
          { x: 790, y: 400 },
          { x: 450, y: 90 },
        ],
        outcome:
          'You recovered the delegation’s local records without abandoning its contacts to the security sweep.',
      },
      {
        id: 'intercept',
        name: 'Beat the interception team',
        description:
          'Two terminals, immediate opposition, and a shorter window. Fight or stun your way to the exit before the interception team closes in.',
        mode: 'sabotage',
        relayPoints: [
          { x: 110, y: 100 },
          { x: 790, y: 400 },
        ],
        deadline: 85,
        outcome:
          'You escaped with a smaller set of records before the interception team closed the route.',
      },
    ],
  },
});

Object.assign(episodeDetails, {
  'ahsoka-lost-saber': {
    source: 'The Clone Wars · S2 E11 · Lightsaber Lost',
    context:
      'Tera Sinube helps Ahsoka track her stolen lightsaber through Coruscant. This rooftop courier chase is original gameplay; it does not replace his role or the episode’s resolution.',
    routes: [
      {
        id: 'pursuit',
        name: 'Close the distance',
        description:
          'A moving target, not a static terminal. Chase the courier and tap USE within reach. A Force burst briefly slows the courier; Ahsoka has no saber during the chase.',
        mode: 'pursuit',
        deadline: 100,
        objective: 'Catch up to the courier and tap USE within 55 units.',
        outcome: 'You caught the courier and secured the stolen cargo through a direct pursuit.',
      },
    ],
  },
  'maul-hutta': {
    source: 'The Clone Wars · S5 E14 · Eminence',
    context:
      'Maul, Savage, and Death Watch recruit criminal syndicates. These dock control nodes and their support guns are an original local takeover within that campaign.',
    routes: [
      {
        id: 'takeover',
        name: 'Own the battlefield',
        description:
          'Capture three nodes by holding USE nearby. Enemy presence contests capture. Captured nodes fire on the garrison to support your next move.',
        mode: 'control',
        relayPoints: [
          { x: 120, y: 120 },
          { x: 780, y: 120 },
          { x: 450, y: 275 },
        ],
        deadline: 125,
        objective:
          'Capture all three communications nodes. Clear nearby defenders before holding USE.',
        outcome:
          'You captured all three local communications nodes and turned their support guns on the remaining garrison.',
      },
    ],
  },
  'padme-records': {
    source: 'The Clone Wars · S3 E11 · Pursuit of Peace',
    context:
      'Padmé challenges the financial cost of expanding the war. This archive device and combat encounter are invented gameplay around the episode’s political investigation.',
    routes: [
      {
        id: 'decrypt',
        name: 'Make every input count',
        description:
          'At the archive console, tap USE when the moving marker enters the blue window. Three successful inputs unlock the record; mistakes cost time and raise the alarm.',
        mode: 'decrypt',
        stealth: true,
        deadline: 120,
        objective: 'Score three timed console inputs, then reach the exit.',
        outcome: 'You decoded the local financial record and extracted the archive copy.',
      },
    ],
  },
});
const combatStyles = {
  talzin: 'magick',
  embo: 'blaster',
  anakin: 'power',
  maul: 'saber-throw',
  ahsoka: 'dual-saber',
  plagueis: 'siphon',
  padme: 'blaster',
  rex: 'blaster',
  obiwan: 'power',
  dooku: 'fencer',
  ventress: 'assassin',
};
for (const hero of heroes) hero.combatStyle = combatStyles[hero.id] || hero.combatStyle;
for (const chapter of chapters) {
  chapter.universe = heroes.find((h) => h.id === chapter.hero).universe;
  if (chapter.hero === 'ahsoka') chapter.dashRecovery = 0.9;
}
for (const chapter of chapters)
  if (episodeDetails[chapter.id]) Object.assign(chapter, episodeDetails[chapter.id]);
for (const [id, route] of Object.entries(showcaseRoutes)) {
  const c = chapters.find((c) => c.id === id);
  c.routes = [...(c.routes || []), route];
}
export function getMission(id, routeId) {
  const chapter =
    chapters.find((c) => c.id === id) ||
    operationStages.find((c) => c.id === id) ||
    trainingMissions.find((c) => c.id === id);
  if (!chapter) throw new Error('Unknown mission');
  const route = chapter.routes?.find((r) => r.id === routeId) || chapter.routes?.[0];
  let objective = route?.objective || chapter.objective;
  const mode = route?.mode || chapter.mode;
  if (!route?.objective && route?.relayPoints)
    objective = `${chapter.id === 'ahsoka-verdict' ? 'Recover' : 'Disable'} ${route.relayPoints.length} ${chapter.id === 'ahsoka-verdict' ? 'witness records' : chapter.id === 'point-rain' ? 'artillery control stations' : 'local controls'}, then reach the extraction marker.`;
  else if (route && mode !== chapter.mode && mode === 'assault')
    objective = `Clear ${route.count || chapter.count} defenders${route.hazard === 'artillery' ? ' under live artillery' : ''}.`;
  return {
    ...chapter,
    ...(route || {}),
    doubleBlade: chapter.hero === 'maul' && !(route?.forceOnly ?? chapter.forceOnly),
    objective,
    id: chapter.id,
    title: chapter.title,
    chapterId: chapter.id,
    routeId: route?.id || 'standard',
    routeName: route?.name || 'Standard deployment',
    routeOutcome: route?.outcome || '',
  };
}
