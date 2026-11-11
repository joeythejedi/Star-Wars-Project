# 60-point improvement plan

Authorized 11 November 2026. Focus: the 3D game. Legacy side missions remain available. A check requires implementation and verification; major projects stay open until delivered. Earlier character additions will be checked against their intended mechanics before completion is recorded.

1. [x] Consistent primary/secondary/ability explanations in setup
2. [x] Short, specific mission briefings
3. [x] Unmistakable friendly summons
4. [x] Arena difficulty through combinations rather than endless HP inflation
5. [x] Consistent explanations of blocked damage
6. [x] Alternatives to unwanted side minigames
7. [x] Remembered Arena setup and quick follow-ups
8. [x] Less duplicate combat information
9. [x] Colour-independent danger and interaction symbols
10. [x] Fewer repetitive F holds
11. [x] Less repetitive incidental dialogue
12. [x] Consolidated upgrades and fewer duplicate objective steps
13. [x] Broader automated browser lifecycle coverage
14. [x] Clearer ship station signage
15. [x] Captions for important enemy attack sounds
16. [x] Saber, blaster and support Arena build identities
17. [ ] Cross-mode balance of exceptional powers
18. [ ] Arena results breakdown
19. [ ] Restrained offscreen-threat feedback
20. [ ] Behaviour-changing Arena upgrades
21. [ ] Searchable hero guide and training links
22. [ ] Consistent current documentation
23. [ ] Fair, readable simultaneous Kaiju attacks
24. [ ] Optional Arena encounter modifiers
25. [ ] Combat practice room and diagnostics
26. [ ] Curated Arena expedition with a final encounter
27. [ ] Long-session performance and memory review
28. [ ] Better stuck prevention and route repairs
29. [ ] Environmental discoveries and local stories
30. [ ] Arena suspend/resume between waves
31. [ ] Better melee contact and reactions
32. [ ] Better music transitions and quiet contrast
33. [ ] Satine and Yularen mission-giving NPCs
34. [ ] Distinct saber combat rhythms
35. [ ] Personality-driven rival tactics
36. [ ] Better camera collision and transitions
37. [ ] Character-specific story mission mechanics
38. [ ] Enemy teamwork and retreats
39. [ ] Map variety through routes, elevation and moving landmarks
40. [ ] Planet-specific civilian activities
41. [ ] More varied Kaiju victory conditions
42. [ ] Environmental lighting, materials and scale
43. [ ] Wildlife feeding, nesting, hunting and avoidance
44. [ ] Fives and an investigation-focused story
45. [ ] Bo-Katan and aerial rescue gameplay
46. [ ] Crosshair and precision encounters
47. [ ] Hunter and tracking/ambush gameplay
48. [ ] Republic Commandos (user revision: mirrored Delta Squad and revival)
49. [ ] Hunt/Tracking mode
50. [ ] Barriss Offee character story
51. [ ] Tech and battlefield engineering
52. [ ] Durge and regenerative-body counterplay
53. [ ] Frontline Assault mode
54. [ ] Controller support and suitable assistance
55. [ ] Kaiju anatomy, weight and injury reactions
56. [ ] Better voice direction and alien identity
57. [ ] Wrecker and physical breaching/throwing
58. [ ] Authored models and animations for a showcase group
59. [ ] Fully developed 3D space-combat operation
60. [ ] Two-player cooperative play

## Completion evidence


- 1 complete: shared four-line loadout descriptions in Arena, Boss Battle, Kaiju setup and mission briefing/pause. Verified every hero’s metadata and actual browser previews in all three selectors; reviewed laptop rendering.

- 2 complete: concise context/goal/extraction briefings and optional Kaiju phase plans. Pure copy checks and native browser briefing review passed.
- 3 complete: depth-tested ALLY identity badges on temporary Bad Batch, Delta and allied detachments; downed squadmates show REVIVE. Browser confirmed four live summoned markers and laptop screenshot review; controller/ability tests passed.

- 4 complete: bounded health/damage, six rotating tactical compositions, interleaved special arrivals and distinct rival/giant picks. Late-wave caps/composition tests and eight waves of controlled native reward/progression review passed.

- 5 complete: shared, rate-limited damage-reason readout; real main-mode cover/shield/guard/defensive outcomes and Kaiju armour/counter/range rejection events feed it. Browser verified real shield and scenery impacts plus pause visibility; prior armour/range simulation regressions retained.

- 6 complete: optional 3D field defence in place of each non-training side minigame. Native browser selected it, defeated the real response team and completed the original target without a failure penalty; original minigame path retained.

- 7 complete: validated per-player remembered choices, preserved resolved-result links, focused hero selection and a paused setup shortcut. Pure persistence tests and real reload/query override/menu focus review passed.

- 8 complete: Arena uses its wave/tactics panel instead of duplicate story objectives/stages. Persistent bosses do not duplicate HP in the reticle panel; guard/opening information remains. Corrected the sniper magazine meter. Browser reviewed real active Arena HUD and rival targeting.

- 9 complete: LOCKED crosses versus READY diamonds in the actual 3D counters; matching text glyphs plus jump/parry/move symbols and warning/impact border styles. Pure accessibility rules and real Queen lock/recovery browser checks passed.

- 10 complete: recovery records collect on a single F tap, including a queued short press between simulation frames; sabotage/repair/boarding retain meaningful holds. Native browser collected a real Coruscant record with one short press.

- 11 complete: larger dialogue pools avoid repeats until their cycle is exhausted; independent paired choices remain unchanged. Incidental calls have longer gaps and an optional saved chatter toggle which preserves critical dialogue. Scheduling tests, real toggle/reload browser review and presentation audio regression passed.

- 12 complete: consolidated new medical offers into field resupply while preserving old record identifiers. Removed default final-authorization busywork and phantom stage labels; authored uploads/decoupling remain. Pure compatibility/composition tests and real Naboo completion browser check passed.

First batch verification: 259 automated tests and the native held-F/healing/pause/audio/laptop presentation regression passed. Browser scenarios use controlled progression where described; no claim of full unaided campaign playthroughs.

- 13 complete: shipped `npm run test:arena-browser`, a dependency-free Chrome/CDP lifecycle gate, and connected it to the existing browser workflow. Local run passed setup/reload, native deployment/reward selection/pause, controlled defeat/retry, record reload, ship return and story isolation. Its DOM assertion caught and fixed the relocated Arena mission-panel selector; controlled simulation hooks exist only in intercepted test responses. Hosted CI is not yet confirmed.

- 14 complete: concise service signs, a six-station directory in Esc help, and an optional direction/distance walking guide (no teleport). Native directory/guide checks passed on Republic and Separatist ships.

- 15 complete: optional sound captions for actual creature and enemy attack wind-ups, with source/action and listener-relative direction. Captions work with muted audio, hide during pause and have a saved Audio setting. Pure observer/direction and real Gorog/toggle browser checks passed.

- 16 complete: family-labelled, hero-filtered rewards prioritise relevant build choices. Added parry follow-up/guard, first aimed shot, squad health/fire and temporary-help duration perks; ordinary modes retain base abilities. Tests cover bounds/offer relevance; native browser verified real parry/shot benefits and Delta armour/revival/fresh-run reset.

Checkpoint verification after item 16: **261 automated tests passed**, 323 modules passed syntax checks, formatting/diff checks passed, and both `test:presentation` and `test:arena-browser` passed locally. The Arena regression also corrected the mission-panel selector after the shared HUD reparented that element. Screenshots and controlled browser fixtures reviewed the actual behaviours recorded above. Physical controller and hosted CI results remain outside these local checks.
