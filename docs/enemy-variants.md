# Eight additional 3D enemy variants

Each has a distinct model treatment and behaviour. These are authored gameplay variations around established Star Wars units, rather than claims that every loadout appeared in an episode.

| Enemy | Base vitality | Counterplay |
| --- | --- | --- |
| OOM command droid | 100 | Interrupt its yellow command pulse before nearby droids gain faster attacks. |
| B1 field repair droid | 65 | Destroy repair packs first; their green beam restores nearby droids. |
| BX infiltration assassin | 100 | A faint violet silhouette remains while cloaked. Watch its decloak before the lunge. |
| Droideka marksman | 185 | Its red sight line locks a position before a charged bolt. Move or time a saber parry. |
| LM-432 crab droid | 220 | The amber pincer charge warns before its rush. Step aside and attack during recovery. |
| Geonosian sonic warrior | 80 | Winged attackers cross gaps. Yellow sonic fans bypass saber guard: move between the bolts. |
| Mustafar mining security droid | 165 | Its thermal cutter marks the floor before ignition. Guard does not stop the heat. |
| Anakin Skywalker, fallen Jedi | 440 | Do not trade strikes into counterguard. Parry the warned saber lunge to expose him. |

Command and repair casts can be interrupted by damage. Assassin cloaks retain a visible silhouette and drop at close range. Charged attacks lock their warned position, allowing movement or interruption; sonic fans and thermal cutters require evasion rather than saber guard. Fallen Anakin alternates counterguard and attack windows, becomes more aggressive at low vitality, and is exposed by a timed parry. His blue blade is deliberate for the Mustafar confrontation.

`frontlines-variants.js` owns configuration, equipment and special behaviour. `frontlines-enemies.js` keeps the common rigs, while the 3D controller supplies navigation, damage and projectile callbacks.
