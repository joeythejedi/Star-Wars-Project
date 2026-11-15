# 6.50 · Content expansion

The [100-item ledger](content-expansion-100.md) records the additions, without counting a hero’s component parts twice:

- 10 authored locations, available in Story, Arena, Boss Battle and online ground selections.
- 10 articulated wildlife species, with background placement, appropriate existing animal audio, evacuation and compatible checkpoint ordering.
- 16 enemy variants with equipment, warnings, different ranges, volleys, defences and recovery windows.
- 8 three-stage Starfighter Operations, 6 flyable craft and 4 capital-ship silhouettes with physical hulls and tiered targets.
- 16 optional discoveries with collectible props and original journal stories.
- 6 additional lines for each of 10 existing heroes; 4 complete new spoken hero banks. This adds 268 voiced cues in total. Voices are stock synthesis and performed exertions, not original actors or impersonations.
- 10 character-specific cinematic duel finishes, shared by solo and online presentation.
- 6 animated background scenes, separate from combat collision and objective routes.
- Depa Billaba, Yaddle, Darth Bane and Darth Traya, each with a personal ability, model, rendered portrait, two performance routines and a four-chapter story. Legends archives are labelled; the stories use original minor adversaries and preserve established later events.

The roster now has 59 heroes and 236 core story chapters, alongside the existing optional assignments and modes. Existing chapter, world, craft and save IDs remain valid. New content appends to the catalogues and fleet paths; no progress reset, retired upgrade feature or additional game mode is introduced.

## Verification

Passed locally:

- `npm test`: **502 passed, 0 failed**. The final voice/content/space/world subset also passed **35 tests** after the last asset bake. The earlier focused map/online navigation checks passed 13 tests.
- `npm run check`: 476 modules syntax checked. `npm run format:check` and `git diff --check` passed.
- Offline vocal/alien performance and direction suites, decoded voice-delivery validation and the complete technical audio audit passed.
- Native expansion Arena review: all ten selections, six authored cover objects per map, walking boundaries, background pause and screenshots.
- Native expansion hero review: all four mission launches, F action locks and personal E input. All four Hard finales passed pause, second phase and extraction; ordinary Malgus defeat/retry remained isolated from story-only power.
- Full native expansion flight review: all eight new operations completed through all three stages with production flight inputs; six new craft/powers, thumbnails, records, pause and virtual-controller controls passed. The separate original space gate also passed physical stations, a Hard three-stage flight, real defeat/retry, reload, records, ship return and rejected saves.
- Full two-client online review passed co-op shots, revive, shared pause/resume, reconnect, perks, giant/support presentation, duel wins, rematch, flight assault/respawn and ship stations. An additional current co-op subset on the new Scarif map passed shared lightning, natural Easy wave-fourteen giant creation, bounded render settings and save isolation.
- Solo blade-duel review passed all five contests. The separate two-client blade review passed native clash/target inputs, frozen battle clocks and once-only rewards. The shared rig suite verifies restoration across every eligible hero.
- Shared native presentation and full field-story reviews passed, including positional voice playback, HUDs, objective holds, six recognizable locations, cargo reload, carrier escape and fleet settlement.
- Native content atlas passed all ten fauna rigs, sixteen enemy rigs, sixteen collected discoveries, ten winner poses, eight procedural planet surfaces and fourteen MP3-bank playback checks. Reviewed new portrait, model, map and flight screenshots.

Browser fixtures control placement, clocks and selected target health where their scripts document it. Operation pilots use actual flight input without health/damage/stage shortcuts; this is controlled automation, not an unaided balance playthrough. These checks do not establish physical-controller compatibility or a live Render deployment.

Technical audio audit: [108 banks, 3,832 cues and 175 sounds](audio-audit-6.50.json). The decoded delivery audit checked 3,024 directed/alien cues; peak, silence, cue extents and short exertions passed. Listening/acting quality is a separate subjective judgement.

## Issues found during implementation

- Kept giant centres clear and moved a Dagobah interaction away from cover.
- Replaced inherited saber equipment on ranged Mandalorians and made their shields readable.
- Corrected capital engine targets on inclusive hull collision faces and placed the Acclamator bridge target clear of its bridge. Added actual segment/box firing-approach assertions.
- Corrected the flight review pilot’s avoidance braking and its countermeasure timer assertion. Production flight input rules did not change.
- Generated missing new-craft thumbnails and corrected Yaddle’s portrait framing.
- Pointed Tatooine fauna/discovery records at real dry-basin/Lars-homestead IDs rather than an unavailable generic planet ID.
- Kept the six new background scenes frozen through pause and cinematic duels, and connected the authored cover/perimeter rendering through the shared solo/network world builder.
- Gave the new flight planets seeded geography and setting-specific surfaces, including a predominantly oceanic Mon Cala.
- Corrected inherited voice-bank name metadata on the four new speakers and rebuilt/validated their final atlases.

The first full online native review timed out at pause/resume without browser exceptions. Its full retry passed, as did the additional new-map co-op subset. The initial timeout was not reproduced or classified as a confirmed production regression. No online pause/control code was changed for this expansion.
