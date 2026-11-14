# Earlier-era content quality pass

The six-character expansion is followed by these fifty review items. A check is only marked complete after its code and relevant verification are finished. These are focused refinements to the expansion and shared systems, not fifty new game modes.

1. [x] Correct temple hall numbering while the fourth group is still fighting.
2. [x] Slide cleared temple seals upwards instead of instantly removing them.
3. [x] Invalidate navigation when a temple seal opens.
4. [x] Reject impossible temple checkpoint hall/wave combinations.
5. [x] Keep temple reinforcements inside their current hall.
6. [x] Prevent temple defenders spawning on the player.
7. [x] Retire old temple corpses to bound long-assault scene cost.
8. [x] Give the temple victory its own inner-sanctum wording.
9. [x] Keep Clone Wars detachments out of earlier-era archives.
10. [x] Give earlier-era objective interactions appropriate short briefings.
11. [x] Interrupt a committed era-enemy cast when it is stunned.
12. [x] Recheck cover when an era-enemy shot actually releases.
13. [x] Keep era-enemy feet planted during attack recovery.
14. [x] Reset a sentinel's double-cut chain when interrupted.
15. [x] Separate rifle volleys in time rather than stacking both bolts.
16. [x] Give reconnaissance probes a visible hovering motion.
17. [x] Recharge vanguard shields only after a quiet delay.
18. [x] Give ion grenadiers visibly larger, slower projectiles.
19. [x] Make marksman warnings visibly narrower than spread warnings.
20. [x] Animate era-enemy wind-up and recovery through real arm joints.
21. [x] Make Malgus's armour surge visible on his body.
22. [x] Show Revan's breach as forward broken arcs, rather than a generic aura.
23. [x] Give Bastila's meditation an orbiting concentration motif.
24. [x] Show Satele's outward repulse wave expanding continuously.
25. [x] Show HK's three-shot protocol as three diminishing indicators.
26. [x] Give Qui-Gon's focus a restrained breathing cadence.
27. [x] Add Malgus's scar and eyes to the actual playable model.
28. [x] Add Revan's belt and layered tabards to his actual model.
29. [x] Give Bastila's paired hair ties and saber emitters visible metal detail.
30. [x] Give Satele's bracers and braids distinct decoration.
31. [x] Add articulated-looking mechanical leg plating to HK.
32. [x] Refine Qui-Gon's beard and tied-back hair silhouette.
33. [x] Add temple archive shelves outside the assault corridor.
34. [x] Add the enclave's sheltered garden beds.
35. [x] Add Taris transit signs and departure panels.
36. [x] Add the forge's ancient stone approach markers.
37. [x] Add the contract docks' cargo cranes and suspended loads.
38. [x] Add generator-gallery safety rails around the machinery.
39. [x] Give indoor era maps appropriate ceilings and lighting strips.
40. [x] Keep era-map ambient residents appropriate to their locations.
41. [x] Clearly label earlier-era playable archives in hero selection.
42. [x] Keep era identities visible in mission briefings and finale text.
43. [x] Give new heavy era units appropriate Easy Arena threat costs.
44. [x] Make HK protocol select fresh visible targets before repeating one.
45. [x] Make guard-breaking powers clear active guard state as well as shields.
46. [x] Give new rivals their own movement personalities.
47. [x] Surface active era buffs separately from their cooldowns.
48. [x] Replace spoken-letter damage reactions in new banks with proper nonverbal exertions.
49. [x] Preserve every pre-expansion fleet entry at its original index.
50. [x] Keep the initial temple camera clear of the player’s head.

Targeted verification: `tests/era-content.test.js` covers exact pre-expansion fleet indices, twelve-group temple progression and semantic saves, moving seals and navigation invalidation, guard breaks, distinct HK targets, F locks, warned/interruptible enemy attacks, cover, rifle timing, shield recovery and collision-free finite cosmetic signatures. Roster, world-connectivity, dance and voice suites cover the full expanded catalogue. Native Chrome covers all six first deployments and personal E/F input, Easy and Hard temple completion, persisted reload and the corrected third-person camera.

The offline audit decodes 104 banks / 3,564 cues and 175 sound/music assets: zero technical issues and zero spelled exertions. Signal checks and stock synthesis do not establish actor-quality performances. Browser defeats/travel/ticks are controlled review fixtures, not an unaided balance playthrough. Broader regression results are recorded in [the release notes](release-6.44.md). All 448 Node tests and the shared native regression gates pass. Six Hard finales and ordinary Malgus defeat/retry also pass the dedicated native review.
