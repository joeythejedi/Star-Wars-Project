# Clone Wars archive expansion

The story roster now contains **15 Republic/light perspectives and 15 shadow/dark or independent perspectives**. All twenty existing characters remain. The ten additions have forty main-story chapters, bringing the total to 120. Each addition has a dedicated theatre for its four-part local operation; the earlier multi-planet arcs remain available unchanged. All thirty fleet assignments select different theatres.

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

## Verification

Reviewed with Node 24 and headless Chromium at 1366×768 and 1440×900. The ten new heroes were deployed on their own maps, with checks for model/asset loading, movement, weapon use, energy/cooldown activation, the Interact lock, pause, actual boss second phases and checkpoint saving. Disposable browser fixtures also reviewed saved-position reload, defeat/retry and victory UI on both a new Jedi and Trench. These are targeted runtime checks, not a claim that all 120 missions received a complete manual playthrough.

The automated roster checks require exactly fifteen characters per side, thirty distinct fleet assignment maps, four chapters per new character and 120 main chapters. Collision tests use the actual scenery bounds to check objective and extraction connectivity. Ability/boss tests cover range, cover, stationary/radius conditions, delayed salvos, control resistance, warning/recovery phases and reset. Each new four-part chronicle settles, rejects duplicate rewards and round-trips under Story and finite-life difficulty.

`npm run check`, `npm run format:check`, whitespace checks and all 28 CI-targeted tests passed locally. The full legacy command reports 46 tests, 38 passes and the same eight pre-existing arena/campaign failures found before this work; those old tests still assert obsolete roster/content assumptions and include existing movement/interaction failures. They have not been relabelled as passing or removed. The earlier required-objective/escort guidance, held-Interact bar and multi-layer slicing browser checks also passed after integration.
