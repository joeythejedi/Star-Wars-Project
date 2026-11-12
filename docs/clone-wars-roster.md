# Clone Wars archive expansion

Current roster: **46 heroes (25 light, 21 dark/independent), 184 main story chapters and 58 simulator theatres**. Hunter adds an original four-part Kashyyyk tracking assignment, a quiet first operation with readable sentries, and a close-range ambush knife. Fives, Crosshair, Delta Squad, Bo-Katan and Durge retain their earlier additions. The release notes below describe their original checkpoints.

The complete story roster contains **20 Republic/light perspectives and 20 shadow/dark or independent perspectives**, with 160 main chapters and forty distinct fleet assignment theatres. All earlier characters and chapters remain. The original ten archive additions below brought the roster to thirty; the further recovered assignments below add ten more.

| Character | Dedicated theatre | Weapon and signature | Finale |
| --- | --- | --- | --- |
| Mace Windu | Dantooine windbreak outpost | Purple saber; Shatterpoint exposes one visible forward target’s shield/guard | Artillery coordinator DR-7 |
| Aayla Secura | Maridun refuge mesas | Single blue saber; six-second Ataru movement/defence feint | Refuge occupation overseer |
| Kit Fisto | Mon Cala sealed pressure galleries | Green saber; cover-blocked radial pressure wave | Pressure-lock enforcer |
| Ki-Adi-Mundi | Mygeeto crystal interchange | Blue saber; eight-second energy and defence focus | Interchange commander KX-4 |
| Luminara Unduli | Geonosis buried catacombs | Green saber; stationary five-metre defensive ward | Buried containment warden |
| Shaak Ti | Kamino training annex | Blue saber; renewal heals only while standing still | Hijacked instructor TX-8 |
| Commander Cody | Utapau landing basin | DC-15 rifle; delayed, escapable 212th precision impacts | Basin coordinator UT-3 |
| Aurra Sing | Florrum salvage escarpment | Long rifle; forward, line-of-sight precision shot | Escrow broker’s enforcer |
| Pre Vizsla | Concordia hidden foundry | Black Darksaber with white edge; short wrist-flame cone | Obi-Wan, nonlethal escape phase |
| Admiral Trench | Anaxes command ring | Command blaster; stationary ion suppression field | Anakin, earlier withdrawal phase |

These are original local encounters around established events. Archive entries explicitly describe earlier recordings: completing Vader’s existing Imperial entry does not resurrect Vizsla or Trench. Finishing their playable duels does not kill Obi-Wan or Anakin. Existing canonical deaths remain fixed. The dark route already includes independent bounty hunters; the label does not claim that every operative is a Sith ally.

Dantooine and Maridun have open agricultural/village lanes. Mon Cala uses dry pressure galleries rather than underwater movement. Mygeeto has a tram corridor with crystal plinths; Geonosis has burial ribs and survey aisles. Kamino has enclosed training courts; Utapau has cargo structures and sinkhole rock. Florrum has salvaged hulls, Concordia has furnace rows and mine arches, and Anaxes has a plotting court between service flanks. Each layout reserves objective, spawn and extraction clearance before scenery is consolidated.

Appropriate ambient populations use the existing non-hostile wildlife system: Dantooine grazers, Maridun gliders, catacomb beetles, Florrum scrap beetles and young Utapau varactyls. Industrial interiors use maintenance staff or service droids. Existing first-shot evacuation applies to them; they are not combat targets or squad members.

All new signatures use the existing energy/cooldown gate. Holding Interact prevents activation and suspends timed signature effects; their defensive bonuses do not bypass that lock. Pause stops simulation. Reset clears temporary fields, salvos and buffs. Solid cover blocks hostile signature damage, and boss control resistance remains intact. Vizsla has melee posing but retains a non-Force single jump. The ion field ticks twice per second, independently of render rate.

Existing save keys and deck version remain unchanged. New fleet assignments append after the previous entries, preserving saved indices and completed-hero records. Padmé’s existing fleet slot selects her existing Muunilinst chapter to avoid duplicating Obi-Wan’s Ryloth map; her character identity and completed records remain valid. Original chronicles and legacy side content are retained.

## Previous thirty-character release verification

Reviewed with Node 24 and headless Chromium at 1366×768 and 1440×900. The ten new heroes were deployed on their own maps, with checks for model/asset loading, movement, weapon use, energy/cooldown activation, the Interact lock, pause, actual boss second phases and checkpoint saving. Disposable browser fixtures also reviewed saved-position reload, defeat/retry and victory UI on both a new Jedi and Trench. These are targeted runtime checks, not a claim that all 120 missions received a complete manual playthrough.

The automated roster checks require exactly fifteen characters per side, thirty distinct fleet assignment maps, four chapters per new character and 120 main chapters. Collision tests use the actual scenery bounds to check objective and extraction connectivity. Ability/boss tests cover range, cover, stationary/radius conditions, delayed salvos, control resistance, warning/recovery phases and reset. Each new four-part chronicle settles, rejects duplicate rewards and round-trips under Story and finite-life difficulty.

`npm run check`, `npm run format:check`, whitespace checks and all 28 CI-targeted tests passed locally. The full legacy command reports 46 tests, 38 passes and the same eight pre-existing arena/campaign failures found before this work; those old tests still assert obsolete roster/content assumptions and include existing movement/interaction failures. They have not been relabelled as passing or removed. The earlier required-objective/escort guidance, held-Interact bar and multi-layer slicing browser checks also passed after integration.

## Further recovered assignments

Five more light-side and five more dark/independent perspectives bring the complete story roster to **20 per side**, with **160 main chapters**, **52 simulator theatres**, and forty distinct fleet assignment maps. The ten assignments append after the prior thirty-character route; completed heroes, lives, credits and existing chapter IDs retain their meaning.

| Character | Dedicated map | Signature and story |
| --- | --- | --- |
| Quinlan Vos | Nal Hutta smuggler canals | A five-second decoy and distant concealment support an original witness investigation. |
| Adi Gallia | Sullust basalt relay | Two directional Force arcs can be redirected between strikes while reopening a civilian survey route. |
| Saesee Tiin | Iktotch storm observatory | Tactical premonition delays ordinary attackers during a flight-window investigation. |
| Commander Wolffe | Aleen relief canyon | Wolfpack designation concentrates friendly damage while protecting a medical convoy. |
| Echo | Skako Minor signal vault | A shield-breaking ion chain helps reclaim copied algorithms after his established rescue. |
| Pong Krell | Umbara command court | Four arms, paired double sabers and a costly circular strike frame an earlier fallen-general perspective. |
| Hondo Ohnaka | Florrum pirate haven | Three aimed broadsides accompany an independent dispute over stolen cargo receipts. |
| Bossk | Wasskah abandoned hunting camp | Regeneration requires actual movement while he pursues an unpaid contract; wildlife remains non-hostile. |
| Wat Tambor | Metalorn assembly exchange | A finite 65-damage suit reserve protects his withdrawal from an earlier Republic raid. |
| Poggle the Lesser | Geonosis spire court | A forward sonic beacon denies a small area during a separate hive-court incursion. |

Each has three operations and a warned boss finale, a procedural rig with species/equipment details, and a detailed local portrait. Eight portraits are generated cinematic fan art; Gallia and Tiin use revision-pinned reference imagery. Existing characters, authored maps and fixed canonical outcomes remain. Krell is still executed on Umbara; Tambor and Poggle still die on Mustafar. The shadow archive continues to include independent operatives such as Hondo and Bossk without treating them as Sith allies.

Canal towpaths, basalt columns, dish courts, relief shelters, server galleries, luminous root courts, pirate compounds, canopy camps, production yards and hive spires provide separate map identities. Appropriate native populations use the existing ambient wildlife/evacuation system; industrial interiors use workers or service droids. None introduce hunting rewards or new save formats.

## Forty-character release verification

All ten further assignments were deployed in Chromium on their dedicated maps, checking model loading, movement, weapons, ability activation, Interact locking, boss second phases, pause and checkpoints. Additional fixtures verified actual decoy effects, Krell’s health cost, saved-position reload, defeat/retry and victory UI. Portraits were reviewed in Freeplay and deployment at 1366×768 and 1440×900, including keyboard focus. These targeted checks do not constitute complete manual playthroughs of all 160 missions.

Automated checks cover twenty characters per side, forty distinct fleet maps, objective/extraction connectivity, four chapters per archive assignment, Story and finite-life settlement, duplicate reward rejection and migration from completed thirty-character fleets. The full legacy suite reports 51 tests: 43 pass and the same eight pre-existing failures; none were removed or reported as passing.

Syntax checks (205 modules), formatting, whitespace checks and all 33 CI-targeted tests pass locally. Required-objective/escort guidance, held-Interact UI and multi-layer slicing also passed the browser regression review after integration.
