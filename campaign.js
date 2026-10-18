// Campaign chronology, one-time progression, and persistent consequences.
export const heroes = [
  { id: 'anakin', name: 'Anakin Skywalker', title: 'THE CHOSEN ONE', faction: 'Jedi Knight · Republic', color: '#72bfff', health: 115, attack: 18, special: 'Force surge', specialText: 'An explosive Force push that scatters nearby enemies.', specialDamage: 34, heal: 0, quote: 'The front line needs more than a plan. It needs someone willing to act.', lore: 'A daring general of the 501st. Powerful attacks and the highest starting vitality make Anakin a dependable choice for the front line.' },
  { id: 'maul', name: 'Darth Maul', title: 'THE SHADOW OF MANDALORE', faction: 'Sith renegade · Shadow Collective', color: '#f0746c', health: 100, attack: 22, special: 'Relentless assault', specialText: 'A powerful radial assault that clears nearby enemies.', specialDamage: 40, heal: 0, quote: 'Empires are built in the shadows. Take what the war leaves behind.', lore: 'A relentless duelist building power beyond the Jedi and Sith. His aggressive saber technique delivers the hardest strikes, at the cost of lower vitality.' },

];
export const chapters = [
  { id: 'geonosis', hero: 'anakin', act: 'I', location: 'GEONOSIS', title: 'Under a burning sky', enemy: 'B2 super battle droid', health: 80, attack: 13, pattern: ['strike', 'heavy', 'guard'], reward: 2, backdrop: 'desert', era: '22 BBY · Opening of the war', briefing: 'The Clone Wars begin on Geonosis. In this original frontline encounter, clear a droid position so Republic gunships can extract a stranded clone squad. Anakin is still Obi-Wan’s Padawan at the outbreak of the war.', victory: 'The position falls and the clones reach their gunship. Across the battlefield, a new army advances. The Republic has entered a war it cannot yet understand.' },
  { id: 'christophsis', hero: 'anakin', act: 'I', location: 'CHRISTOPHSIS', title: 'Behind the shield', enemy: 'Droideka sentinel', health: 105, attack: 15, pattern: ['guard', 'strike', 'heavy'], reward: 3, backdrop: 'crystal', era: '22 BBY · The early campaigns', briefing: 'Now a Jedi Knight and general, Anakin fights alongside Obi-Wan and the clone army on Christophsis. This side engagement imagines a shielded sentinel blocking a supply corridor. Force abilities bypass its guarded stance.', victory: 'The corridor opens. Supplies move toward the Republic lines while the wider battle for Christophsis continues. A young Padawan named Ahsoka Tano will soon become part of Anakin’s story.' },
  { id: 'teth', hero: 'anakin', act: 'I', location: 'TETH', title: 'Cliffside extraction', enemy: 'Separatist assault squad', reward: 3, backdrop: 'jungle', era: '22 BBY · Battle of Teth', briefing: 'A monastery hangs above the jungle while Separatist troops close in. Anakin and Ahsoka’s mission to recover Jabba’s son threatens to collapse into a siege. Hold the extraction perimeter until the gunship can reach your team. This is an original perimeter engagement around the events of The Clone Wars film.', victory: 'The perimeter holds and a gunship reaches the cliffs. The larger mission continues: returning Rotta to Jabba is vital to securing passage through Hutt-controlled space.' },
  { id: 'citadel', hero: 'anakin', act: 'II', location: 'LOLA SAYU', title: 'No one left behind', enemy: 'Citadel MagnaGuard', health: 135, attack: 18, pattern: ['heavy', 'strike', 'guard'], reward: 3, backdrop: 'crystal', era: 'During the war · The Citadel mission', briefing: 'Anakin joins the mission to free prisoners from the Citadel on Lola Sayu. In this imagined corridor skirmish within that campaign, a MagnaGuard blocks an extraction passage. Defend against heavy strikes and break through its guard.', victory: 'The corridor is clear. Your team moves deeper into a fortress built to hold Jedi. This local victory does not erase the losses suffered during the canonical Citadel escape.' },
  { id: 'umbara', hero: 'anakin', act: 'II', location: 'UMBARA', title: 'Before the handover', enemy: 'Umbaran infantry defender', health: 155, attack: 20, pattern: ['guard', 'heavy', 'strike', 'heavy'], reward: 4, backdrop: 'witch', era: 'During the war · Opening of the Umbara campaign', briefing: 'Anakin leads the 501st during the opening assault on Umbara before being recalled to Coruscant. This imagined battle takes place before command passes to Pong Krell; Anakin does not participate in the later events under Krell.', victory: 'The landing zone is secured. Orders recall Anakin to Coruscant. The 501st remains on Umbara, where command passes to General Krell. You cannot change those events from this battlefield.' },
  { id: 'zygerria', hero: 'anakin', act: 'II', location: 'KADAVO', title: 'Break the signal', enemy: 'Zygerrian security detail', reward: 4, backdrop: 'foundry', era: 'During the war · The slaver arc', briefing: 'A slave-processing facility stands above Kadavo’s deadly surface. Disable three local security relays so an evacuation corridor can open before reinforcements arrive. This imagined side engagement takes place during the Republic’s rescue operation; it does not replace Obi-Wan, Rex, or Plo Koon’s roles.', victory: 'The relay network falls silent and the corridor opens for captives to escape. The larger rescue effort frees the surviving Togrutan prisoners. This chapter’s relay sabotage is original to the game.' },
  { id: 'coruscant', hero: 'anakin', act: 'III', location: 'CORUSCANT ORBIT', title: 'Above the capital', enemy: 'Separatist hangar guardian', health: 175, attack: 21, pattern: ['heavy', 'strike', 'guard', 'heavy'], reward: 5, backdrop: 'city', era: '19 BBY · Battle of Coruscant', briefing: 'As the Separatist fleet attacks Coruscant, Anakin and Obi-Wan board the Invisible Hand to rescue Chancellor Palpatine. This original droid encounter imagines resistance near the hangar, before the confrontation with Count Dooku.', victory: 'The droids fall and the way into the ship is clear. Ahead lie the captive Chancellor and Count Dooku. Anakin’s path continues toward the events of Revenge of the Sith. The next chapter brings you to Dooku himself.' },
  { id: 'dooku', hero: 'anakin', act: 'III', location: 'INVISIBLE HAND', title: 'The point of no return', enemy: 'Count Dooku', reward: 5, backdrop: 'flagship', era: '19 BBY · Revenge of the Sith', briefing: 'Obi-Wan is down. Palpatine watches from his chair. Anakin faces Count Dooku aboard the Invisible Hand. Win the duel—but the canonical aftermath is fixed: Anakin executes the defeated Count at Palpatine’s urging. Dooku will remain dead in the campaign record.', victory: 'Dooku is defeated. At Palpatine’s urging, Anakin kills him. The prisoner was no longer a threat; the act marks another step toward Anakin’s fall. Count Dooku is dead. This event cannot be undone in this campaign.' },
  { id: 'dathomir', hero: 'maul', act: 'I', location: 'DATHOMIR', title: 'A mind restored', enemy: 'Separatist probe guard', health: 80, attack: 13, pattern: ['strike', 'heavy', 'guard'], reward: 2, backdrop: 'witch', era: 'Late in the war · After Maul’s return', briefing: 'Savage Opress finds Maul on Lotho Minor and brings him to Dathomir, where Mother Talzin restores his mind and gives him new legs. This imagined probe encounter takes place after that restoration. Maul was not fighting in the early Clone Wars.', victory: 'The probe is destroyed. Maul is no longer lost beneath the surface of Lotho Minor. Reunited with Savage, he sets out to reclaim power and pursue his hatred of Obi-Wan Kenobi.' },
  { id: 'florrum', hero: 'maul', act: 'II', location: 'FLORRUM', title: 'A pirate’s price', enemy: 'Weequay pirate enforcer', health: 110, attack: 16, pattern: ['heavy', 'guard', 'strike'], reward: 3, backdrop: 'desert', era: 'Late in the war · Maul and Savage', briefing: 'Maul and Savage attempt to turn Hondo Ohnaka’s pirates to their cause. This original skirmish depicts resistance from a loyalist enforcer. Their wider venture on Florrum ends in a setback, not a lasting pirate alliance.', victory: 'The enforcer withdraws, but one skirmish does not win Hondo’s pirates. Maul and Savage face defeat in the wider conflict. Their search for allies will eventually bring them to Death Watch.' },
  { id: 'mandalore', hero: 'maul', act: 'II', location: 'MANDALORE', title: 'The shadow collective', enemy: 'Death Watch challenger', health: 140, attack: 18, pattern: ['strike', 'heavy', 'guard', 'heavy'], reward: 4, backdrop: 'city', era: 'Late in the war · The takeover of Mandalore', briefing: 'With Savage and an alliance of criminal syndicates, Maul turns on Pre Vizsla and claims leadership through combat. This imagined challenger is a separate Death Watch warrior, not Vizsla himself. Bo-Katan rejects Maul’s rule.', victory: 'The challenger yields. Maul’s rule remains contested; Bo-Katan and her followers will not accept him. Darth Sidious will soon confront Maul and Savage. This victory does not prevent Savage’s death or Maul’s capture.' },
  { id: 'stygeon', hero: 'maul', act: 'III', location: 'STYGEON PRIME', title: 'The prison breaks', enemy: 'Separatist prison detail', reward: 4, backdrop: 'prison', era: 'Late in the war · Son of Dathomir', briefing: 'Sidious has killed Savage and taken Maul prisoner. Maul’s loyal Mandalorians mount a rescue at the Spire on Stygeon Prime. In this original escape encounter, disable the local lockdown relays and get to the extraction marker. Savage is dead; no later mission will bring him back.', victory: 'The lockdown relays fail and Maul escapes with his loyalists. Savage remains dead. The conflict with Sidious is not over, and Mother Talzin’s sanctuary on Dathomir will become its next battlefield.' },
  { id: 'dathomir-fall', hero: 'maul', act: 'III', location: 'DATHOMIR SANCTUARY', title: 'What the dark takes', enemy: 'Separatist strike force', reward: 4, backdrop: 'temple', era: 'Late in the war · End of Son of Dathomir', briefing: 'The confrontation with Sidious and his allies reaches Dathomir. Hold an escape corridor against a Separatist detachment while Maul’s loyalists withdraw. This imagined side battle cannot save Talzin: in the established story, she sacrifices herself to let Maul escape and is killed by Grievous.', victory: 'An escape route opens, but Mother Talzin dies in the wider battle. Maul survives without her and without Savage. Neither loss can be reversed. The Shadow Collective is fractured, and Mandalore becomes his remaining stronghold.' },
  { id: 'siege', hero: 'maul', act: 'III', location: 'MANDALORE', title: 'The closing trap', enemy: 'Republic clone trooper', health: 170, attack: 20, pattern: ['heavy', 'guard', 'strike', 'heavy'], reward: 5, backdrop: 'city', era: '19 BBY · Siege of Mandalore', briefing: 'After escaping Sidious’s captivity, Maul returns to Mandalore. Ahsoka Tano and Republic forces move against him. This imagined clash with a clone trooper occurs before his duel with Ahsoka; it does not rewrite his defeat and capture.', victory: 'You force a path through the street, but the siege closes around Sundari. Maul will face Ahsoka, lose the duel, and be taken prisoner. His next chapter follows the escape during Order 66.' },
  { id: 'venator', hero: 'maul', act: 'III', location: 'VENATOR TRIBUNAL', title: 'No masters. No chains.', enemy: 'Clone security detail', reward: 5, backdrop: 'venator', era: '19 BBY · Order 66', forceOnly: true, briefing: 'Ahsoka has defeated and captured Maul. During Order 66 aboard the Tribunal, she releases him as a diversion. Maul has no lightsaber. Use the Force to hurl debris, disable the local containment relays, and reach the shuttle extraction point. This original corridor encounter sits within his canonical escape.', victory: 'Maul reaches a shuttle and escapes the Tribunal. He has not defeated Ahsoka or stopped Order 66. Elsewhere, the Republic becomes the Empire and the Jedi are hunted. Your escape is one thread in the end of the Clone Wars.' },
];
export function heroChapters(heroId) { return chapters.filter(chapter => chapter.hero === heroId); }


const missionSettings = {
 geonosis: ['assault', 1, 8, 'Clear the droid perimeter. A clone squad’s extraction depends on it.'],
 christophsis: ['sabotage', 1, 9, 'Disable 3 shield relays, then reach extraction.'],
 teth: ['holdout', 1, 10, 'Survive 45 seconds while the extraction gunship approaches.'],
 citadel: ['assault', 2, 11, 'Clear the prison corridor before the escape route is sealed.'],
 umbara: ['sabotage', 2, 12, 'Disable 3 targeting relays, then reach extraction.'],
 zygerria: ['sabotage', 2, 12, 'Disable 3 security relays and open the captives’ escape route.'],
 coruscant: ['assault', 3, 14, 'Defeat the hangar detachment and reach the Chancellor’s chamber.'],
 dooku: ['duel', 3, 1, 'Defeat Count Dooku in a lightsaber duel. His death is a fixed consequence.'],
 dathomir: ['assault', 1, 7, 'Destroy the probe detachment before it transmits Maul’s location.'],
 florrum: ['holdout', 1, 10, 'Hold out for 45 seconds while Savage prepares a retreat.'],
 mandalore: ['duel', 2, 1, 'Defeat the Death Watch challenger. The throne remains contested.'],
 stygeon: ['sabotage', 2, 12, 'Disable 3 lockdown relays and reach the loyalist extraction point.'],
 'dathomir-fall': ['holdout', 3, 14, 'Hold the escape corridor for 45 seconds. Talzin’s fate is fixed.'],
 siege: ['assault', 3, 14, 'Break through the clone cordon before Ahsoka’s forces close in.'],
 venator: ['sabotage', 3, 14, 'Use the Force: disable 3 containment relays, then reach the shuttle.'],
};
for (const chapter of chapters) {
 const [mode, difficulty, count, objective] = missionSettings[chapter.id];
 Object.assign(chapter, { mode, difficulty, count, objective });
}
export const trainingCost = level => level + 2;
export function cleanProgress(value) {
 const result = { hero: 'anakin', completed: [], levels: { anakin: 0, maul: 0 }, points: 0, epilogue: false };
 if (!value || typeof value !== 'object') return result;
 if (heroes.some(h => h.id === value.hero)) result.hero = value.hero;
 if (Array.isArray(value.completed)) for (const hero of heroes) for (const chapter of heroChapters(hero.id)) {
   if (value.completed.includes(chapter.id)) result.completed.push(chapter.id); else break;
 }
 let budget = result.completed.reduce((sum, id) => sum + chapters.find(c => c.id === id).reward, 0);
 for (const hero of heroes) {
   const requested = Number.isInteger(value.levels?.[hero.id]) ? Math.max(0, Math.min(3, value.levels[hero.id])) : 0;
   for (let level = 0; level < requested && budget >= trainingCost(level); level++) { budget -= trainingCost(level); result.levels[hero.id]++; }
 }
 result.points = budget;
 result.epilogue = result.completed.length === chapters.length && value.epilogue === true;
 return result;
}
export function canEnter(progress, chapterId) {
 const chapter = chapters.find(c => c.id === chapterId);
 if (!chapter || progress.completed.includes(chapterId)) return false;
 const path = heroChapters(chapter.hero), index = path.indexOf(chapter);
 return index === 0 || progress.completed.includes(path[index - 1].id);
}
export function recordVictory(progress, battle) {
 if (battle.status !== 'won' || !canEnter(progress, battle.chapterId)) return progress;
 const chapter = chapters.find(c => c.id === battle.chapterId);
 if (chapter.hero !== battle.heroId) return progress;
 return { ...progress, completed: [...progress.completed, chapter.id], points: progress.points + chapter.reward };
}
export function trainHero(progress, heroId) {
 if (!heroes.some(h => h.id === heroId)) return progress;
 const level = progress.levels[heroId], cost = trainingCost(level);
 if (level >= 3 || progress.points < cost) return progress;
 return { ...progress, points: progress.points - cost, levels: { ...progress.levels, [heroId]: level + 1 } };
}
export function storyConsequences(progress) {
 const facts = [];
 if (progress.completed.includes('stygeon')) facts.push({ name: 'Savage Opress', status: 'Dead', detail: 'Killed by Darth Sidious before Maul’s imprisonment on Stygeon Prime.' });
 if (progress.completed.includes('dathomir-fall')) facts.push({ name: 'Mother Talzin', status: 'Dead', detail: 'Killed by Grievous during the confrontation on Dathomir.' });
 if (progress.completed.includes('dooku')) facts.push({ name: 'Count Dooku', status: 'Dead', detail: 'Executed by Anakin aboard the Invisible Hand.' });
 if (progress.completed.includes('venator')) facts.push({ name: 'Order 66', status: 'Executed', detail: 'The clone army turns on the Jedi. Maul escapes the Tribunal without a lightsaber.' });
 if (progress.epilogue) facts.push(
   { name: 'Padmé Amidala', status: 'Dead', detail: 'Dies on Polis Massa after giving birth to Luke and Leia. She cannot return in this campaign.' },
   { name: 'Anakin Skywalker', status: 'Darth Vader', detail: 'Falls to the dark side, is defeated by Obi-Wan on Mustafar, and survives in the suit of Darth Vader.' },
   { name: 'The Republic', status: 'Fallen', detail: 'The Galactic Empire replaces the Republic. The Clone Wars are over.' });
 return facts;
}
