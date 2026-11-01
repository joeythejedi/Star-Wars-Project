# Boss Battle

Open **Boss Battle** at the orange simulator station on either ship; walk up and press F. Choose any of the forty player characters, any AI rival, one of the fifty-two named map theatres and a combat difficulty. Each selector also supports Random; explicit mirror matches are allowed. Separate locations on the same planet remain separate maps. Random opponents avoid accidentally matching your randomly chosen fighter. Once launched, the resolved matchup remains fixed for rematches.

Choose a single round, best of three or best of five. Each round begins with a three-second combat countdown; pause freezes it. Both fighters, ammunition, energy, abilities and arena state reset between rounds. Defeating the opponent wins immediately without extraction. Open edges are fatal, while ordinary map hazards, objective events, reinforcements and allied squads are disabled. Fleet upgrades do not affect this mode. Difficulty uses existing combat health/damage settings and adjusts AI wind-up time.

## Five additions beyond the basic duel

1. **Readable opponents.** All forty characters have simulator AI signatures adapted to their equipment and established ability. Melee rivals close and guard; ranged rivals seek firing lanes, retreat at close range and strafe. Attacks have visible warnings, committed target positions and recovery windows. Half health triggers a faster second phase. AI signatures are encounter adaptations, rather than AI access to the player's input controller.
2. **Multi-round matches.** Optional best-of-three and best-of-five formats track a majority score, reset the arena between rounds and reject duplicate round settlement.
3. **Fight presentation.** Fighter portraits, round score and combat time accompany the persistent opponent health bar, signature warning and recovery readout. The existing focus control and blue opponent marker help reacquire a rival.
4. **Fast follow-ups.** Results offer a rematch with the same resolved configuration, a fighter swap and a return to the ship's setup with the previous choices retained. The pause menu also links to setup.
5. **Separate records.** Completed matches record wins, losses and fastest winning combat time for each fighter/opponent/map/difficulty/match-length combination. Round countdowns and pauses do not inflate combat time. Up to 200 recent matchup records travel with the existing player-slot snapshot. Storage failures leave the match playable and explain that the record was not saved.

Story, fleet, individual chronicles, permanent casualties, checkpoints, rewards and the ordinary simulator completion record are unchanged by a duel. Abandoned/reloaded matches award no result and begin fresh. Other tabs cannot save records into another active player's slot. Sidious's crowd-clearing whirlwind deals a bounded 34% of boss base health before difficulty scaling here; its ordinary operation behavior is unchanged.

## Code ownership

`boss-battle-rules.js` validates choices and owns pure round/record rules. `boss-battle-menu.js` renders accessible ship setup and previews. `boss-battle-ai.js` owns the opponent's warning/cast/recovery cycle and connected spawn search. `geonosis.js` connects these modules to existing player combat, models, camera, collision, pause, presentation and lifecycle cleanup. Duel branches bypass story settlement and operation objectives rather than constructing artificial campaign chapters.
