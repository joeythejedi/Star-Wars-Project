# 6.22 — Furnace recovery and squad casualties

The Furnace Guardian freeze came from the obsolete Q-heavy-strike hint. `refreshHints` attempted to label the removed Q binding, threw on `undefined.replace`, and stopped scheduling animation frames. The hint now explains three-hit light combos and coolant. The formatter tolerates retired actions and no longer scans for the removed action.

Finite F interactions now share a seconds/percentage formatter and a top-right progress bar. This covers foundry doors, consoles, rescue and boarding, normal relays and authorization, squad-operation controls and extraction, battlefield features, civilians, lifts, terrain terminals, brakes and targeting locks. The displayed duration comes from the interaction itself. Revival takes priority over an overlapping console without freezing mission clocks.

Downed squadmates have five seconds to receive aid. A shrinking world ring and a numeric countdown change from green through yellow/orange to red. Start holding F within range and line of sight before expiration, then finish the 2.5-second revival. The rescue deadline pauses only while actively reviving; interruption resumes it. Revived allies return at half their maximum health. Expired casualties and allies lost over map edges cannot revive. Checkpoint casualty records prevent restoring an earlier checkpoint from resurrecting them. Restarting from the beginning starts a new attempt.

| Combat setting | Maximum starting allies | Ally health and damage |
| --- | --- | --- |
| Easy | 3 | 100% |
| Medium | 2 | 85% |
| Hard | 1 | 70% |
| Nightmare | 1 | 50% |

Operations authored with a smaller starting squad retain that smaller limit. Rescued specialists join independently of the starting limit and receive the same health/damage scaling. Permanently lost allies do not occupy active squad slots. Furnace Nine’s pinned trooper now unlocks an actual squad medic; the previous remote-healing proxy no longer revives casualties or keeps healing after that medic is lost.

## Checks performed

- Reproduced the original exception at the Guardian transition before changing the formatter. After the fix, the same controlled frame-loop reproduction ran through the former failure point without an exception.
- Chromium encounter review exercised the loading-yard door and visible hold timer, assembly support rescue, console challenge handoff, crossing, Guardian phase two, checkpoint restore, escape and extraction. It confirmed the stale Q hint is gone and casualties remain lost after checkpoint restoration.
- Browser squad fixtures covered all four difficulties, ally counts, health and fired damage, a revival started with 0.2 seconds left, successful recovery, deadline expiration, failed late revival, specialist recruitment and restored death records.
- Syntax, formatting and whitespace checks passed.

The encounter review used controlled enemy state, direct placement and a completed slicing challenge to exercise progression. It is not a full manual combat playthrough. Existing player saves and permanent campaign story consequences retain their separate owners.
