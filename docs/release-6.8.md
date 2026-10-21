# 6.8 — Reinforcements and frontier battles

Enemy deployment now uses difficulty budgets, a separated opening group, delayed patrols and multiple signalled arrivals after objectives. Recent spawn locations, proximity to the player, occupied positions and visibility affect arrival selection. Active caps are 7 / 10 / 13 / 17 from Easy to Nightmare. Objective responses are 2 / 3 / 4 / 5 units, staggered across separate positions. Bosses and tutorial lessons retain authored deployments.

Three additional theatres introduce distinct layouts and scenery:

- Coruscant: lower terraces, real elevated objective roofs, service lifts, deep skyline and passing traffic.
- Ord Mantell freight express: five cars, narrow couplings, moving surroundings, wheels and rails, and periodic tunnel sections.
- Venator hangar: upper service galleries, lifts, a solid ceiling, launch cradles and departing fighters.

Three heroes bring twelve more main-story missions, each arc using four distinct maps. Cad Bane has dual pistols and rocket-boot evasion. Jango Fett has dual WESTARs and controlled jetpack flight; his story takes place before the Clone Wars and does not revive him after Geonosis. Savage Opress has a heavy double saber, more vitality and an area slam that breaks shields and knocks enemies away. His final canonical fate is retained. All three have original portrait illustrations and dedicated procedural costume/face details.

Shootable cover, explosive barrels and hackable terrain terminals appear where there is safe room. Hacking suppresses reinforcements and authorizes temporary supporting fire. A six-legged walker provides visible cannon support on suitable outdoor battlefields. Venator objective captures launch fighters. Following squadmates transfer with nearby lift travel and avoid stepping off upper galleries.

The existing F minigames remain integrated into 3D objectives. Successful challenges now reduce queued responses and suppress the next response for 25 seconds; failure raises an alarm. Abort does not raise an alarm. Destructible movement and shot collision reset when restarting from the beginning; 6.9 checkpoint retries preserve their captured state.

Validation used temporary browser drivers for all 27 navigation layouts, including lift links to upper objectives; all fifteen four-map story paths; new hero abilities; opening populations and objective responses across four difficulties; delayed arrivals and caps; actual terrain slicing and its reinforcement effect; physical lift travel with following squadmates; and pre-war/finale continuity. Module syntax and formatting checks were run. The older automated test suite was not run.

Original models remain procedural and stylized. Balance and hardware performance still benefit from play feedback.
