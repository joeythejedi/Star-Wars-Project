# Presentation and story upgrade tracker

Base: 085bc73. Preserve campaign IDs, progression, and compatible checkpoints.

Audit items are only complete after implementation and relevant verification. The five listening targets cannot be certified by human listening in this environment.

| Item | Work | Status |
| --- | --- | --- |
| 1 | Starfighter plays the wrong score | Implemented; checked in automated/native presentation review |
| 2 | Online defeats receive victory music | Implemented; checked in automated/native presentation review |
| 3 | Obi-Wan’s Soresu description still describes Force Push | Implemented; checked in automated/native presentation review |
| 4 | Four portraits are crude model captures | Implemented; checked in automated/native presentation review |
| 5 | Four portraits contain trading-card furniture | Implemented; checked in automated/native presentation review |
| 6 | The portrait collection has no consistent art direction | Partial: 32 painted replacements plus Bo-Katan rig portrait; 16 archived portraits remain because subsequent image requests rejected by the image service. Archived art retained. |
| 7 | Faces do not sell the characters’ emotions | Implemented; checked in automated/native presentation review |
| 8 | Arenas still look closely related | Implemented; checked in automated/native presentation review |
| 9 | Kaiju handoff banners cover the monster | Implemented; checked in automated/native presentation review |
| 10 | Arena’s wave panel occupies too much space | Implemented; checked in automated/native presentation review |
| 11 | Most combat shares one 65-second loop | Implemented; checked in automated/native presentation review |
| 12 | Later Kaiju phases have very short music loops | Implemented; checked in automated/native presentation review |
| 13 | The ship repeats a single short cue | Implemented; checked in automated/native presentation review |
| 14 | Page changes restart the music system | Implemented; checked in automated/native presentation review |
| 15 | Combat music has no playlist or encounter identity | Implemented; checked in automated/native presentation review |
| 16 | Music loop boundaries contain fade-downs | Implemented; checked in automated/native presentation review |
| 17 | Music changes are not aligned to the beat | Implemented; checked in automated/native presentation review |
| 18 | Each Kaiju has only one recorded roar asset | Implemented; checked in automated/native presentation review |
| 19 | Kaiju attack audio shares seven generic families | Implemented; checked in automated/native presentation review |
| 20 | Most blasters share the same shot sound | Implemented; checked in automated/native presentation review |
| 21 | World effects can cut one another off | Implemented; checked in automated/native presentation review |
| 22 | Embo still uses written pain syllables as TTS input | Implemented; checked in automated/native presentation review |
| 23 | Civilian gasps use a generic synthesised breath recipe | Implemented; checked in automated/native presentation review |
| 24 | New hurt pools share one vowel seed per stock voice | Implemented; checked in automated/native presentation review |
| 25 | Some unrelated characters reuse the same base voice | Implemented; checked in automated/native presentation review |
| 26 | Fourteen Jedi share five exact mission lines | Implemented; checked in automated/native presentation review |
| 27 | Tactical barks are not linked to the action they describe | Implemented; checked in automated/native presentation review |
| 28 | Online hurt voices use a different trigger | Implemented; checked in automated/native presentation review |
| 29 | Droid death barks are often complete sentences | Implemented; checked in automated/native presentation review |
| 30 | Dialogue levels still need perceptual matching | Technical matching complete; perceptual listening remains unverified. |
| 31 | The score uses a narrow shared orchestral palette | Implemented; checked in automated/native presentation review |
| 32 | Footstep material follows biome rather than the actual surface | Implemented; checked in automated/native presentation review |
| 33 | Many alien civilians share one generic voice bank | Implemented; checked in automated/native presentation review |
| 34 | Portrait framing is inconsistent at small sizes | Implemented; checked in automated/native presentation review |
| 35 | Kaiju objectives produce several competing labels | Implemented; checked in automated/native presentation review |
| 36 | Important labels are very small | Implemented; checked in automated/native presentation review |
| 37 | Boss Battle’s sticky actions obscure preview content | Implemented; checked in automated/native presentation review |
| 38 | Station forms use different layouts | Implemented; checked in automated/native presentation review |
| 39 | Deploy buttons move between screens | Implemented; checked in automated/native presentation review |
| 40 | Kaiju hero selection has no portrait previews | Implemented; checked in automated/native presentation review |
| 41 | Starfighter selection has no craft preview | Implemented; checked in automated/native presentation review |
| 42 | Map and Kaiju choices lack visual previews | Implemented; checked in automated/native presentation review |
| 43 | Freeplay has nested scrolling | Implemented; checked in automated/native presentation review |
| 44 | Difficulty terminology varies | Implemented; checked in automated/native presentation review |
| 45 | Hero dropdowns use different ordering | Implemented; checked in automated/native presentation review |
| 46 | Setup and pause panels are text-heavy | Implemented; checked in automated/native presentation review |
| 47 | Ship station signs dominate nearby views | Implemented; checked in automated/native presentation review |
| 48 | The stuck hint also triggers while intentionally standing still | Implemented; checked in automated/native presentation review |
| 49 | Online still uses central combat toasts | Implemented; checked in automated/native presentation review |
| 50 | Starfighter still uses a central lower warning box | Implemented; checked in automated/native presentation review |
| 51 | Subtitle avoidance does not cover every mode’s HUD | Implemented; checked in automated/native presentation review |
| 52 | Many characters still share a very similar body construction | Refined proportions and silhouettes; the shared procedural skeleton and construction remain. |
| 53 | Several alien silhouettes are oversimplified | Refined Kit, Saesee, Poggle and character proportions; these remain stylised procedural rigs. |
| 54 | Arena spectators are an indistinct single-colour crowd | Improved heads, builds, cheering and tier visibility. Correction: the original crowd already used four colours. |
| 55 | Some battle spaces look flat and bare | Implemented; checked in automated/native presentation review |
| 56 | Vader, Grievous, Plo and Tambor | Technical/script review and rebake complete; direct listening unavailable |
| 57 | Embo, Tarfful and Poggle | Technical/script review and rebake complete; direct listening unavailable |
| 58 | Yoda, Sidious, Savage and Plagueis | Technical/script review and rebake complete; direct listening unavailable |
| 59 | Aayla and the revised hurt pools | Technical/script review and rebake complete; direct listening unavailable |
| 60 | The full combat mix and music seams | Technical/script review and rebake complete; direct listening unavailable |

## Additional requested work

- Escort/player collision: implemented; carrier proximity stop removed and overlapping players can move out. Native Frontline review passed.
- Additional Frontline operations: Theed liberation, Ilum sanctuary relief and Gungan bubble defence. All six routes pass geometry/collision checks.
- Story variety: eight additive fleet assignments, six ground locations plus Frontline and Starfighter deployments. Unit settlement/checkpoint checks passed; final native review recorded in release notes.
- Durge: melee-class primary with animated physical tendrils; no blade or blaster.
- Crosshair: first-person scope across ground, Kaiju and online rendering; physical chained tracer replaces radial ability effects.
- Six recognizable authored locations added. Existing Fortress Vader retained.
