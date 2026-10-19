# Six rounds of six

This checklist tracks the requested 36 improvements. Each round builds on the existing nine-character game. Canon outcomes and irreversible operation choices remain intact.

## Round 1 — core game

1. Six new connected-room maps and obstacle-aware navigation.
2. Saber stamina, committed heavy attacks and timed parries.
3. Crouching, noise, suspicion and enemy searches.
4. Character-compatible advanced techniques unlocked at rank II.
5. Safe interactive training drills with no campaign cost or rewards.
6. Full-route balance and reachability review, including escort paths.

## Round 2 — bosses

7. Posture, stagger and punish windows.
8. Dooku feints and backsteps.
9. Grievous armor plates and exposed phases.
10. Maul’s vulnerable saber-recall window.
11. Sidious’s warned ground-lightning lanes.
12. Vizsla’s jetpack fuel and interruptible landing.

## Round 3 — environments

13. Destructible cover.
14. Operable blast doors.
15. EMP capacitors.
16. Shootable security cameras.
17. Lighting-control terminals.
18. Temporary fire hazards.

## Round 4 — tactics and exploration

19. Tactical holomap.
20. One-use medical stations.
21. Recoverable intelligence caches.
22. Optional timed bomb-disposal tasks.
23. Discovered-enemy field guide.
24. Rex’s suppressive-fire order.

## Round 5 — flight and puzzles

25. Flight afterburners.
26. Deliberate missile target locks.
27. Enemy missiles and countermeasure flares.
28. Capital-ship subsystem effects.
29. Warned ICE countermeasures in advanced splices.
30. Shuffled diplomatic responses and limited evidence hints.

## Round 6 — usability and resilience

31. Custom keyboard bindings.
32. High-contrast warning option with shape cues.
33. Sound volume and camera-comfort controls.
34. Saved after-action combat statistics.
35. Automatic recovery from a corrupt main save using its latest backup.
36. Chapter search and operation-resume dashboard.

Validation notes and any limitations are recorded below as work completes. Automated test suites remain out of this workflow at the user’s request; reviews use syntax checks, direct engine inspection and browser play/review.

## Completed review

All six rounds are implemented. Review used Chromium browser sessions, temporary engine inspection scripts, JavaScript syntax checks and whitespace checks; no automated test suite was run.

- Examined 88 ground route variants for objective and extraction reachability; no blocked targets were found. Separately checked escort waypoints with their clearance radius; none were blocked.
- Completed the heavy drill with all nine characters, including blaster heroes. Browser input confirmed a remapped heavy key works and training leaves campaign lives unchanged.
- Rendered every minigame chapter and operation stage, including diplomacy, containment, speeder and splicing, without page errors. Found and fixed an invalid input reference in diplomacy rendering.
- Inspected boss attack cycling, Sidious lane creation, Vizsla fuel consumption, an advanced splice ICE warning, door opening and the F movement/guard lock.
- Reviewed medical use, intel collection, flight locks/missiles, afterburner consumption, flare removal of hostile missiles and limited evidence hints.
- Confirmed volume, camera comfort, contrast and custom bindings persist. A corrupt main save recovered the latest mirrored record and preserved chapter completion. At 390px viewport width the page had no horizontal overflow.
- Completed Geonosis through simulated ordinary inputs on Story, Veteran and Nightmare, without health overrides or forced wins. This is a narrow combat sanity review, not a full balance assessment of every chapter.
- Earlier connected-adventure reviews exercised checkpoint transitions, irreversible choices, named casualties across retries, support effects and one-time final rewards. Some inspection sessions advanced runtime objectives to examine transitions.

Limits: all 77 chapters have not been played end to end across every difficulty. Default-key labels remain on canvas objects; the battle binding legend reflects custom controls. The holomap intentionally does not pause combat. Existing canon outcomes and separate What If continuity remain the narrative boundaries.
