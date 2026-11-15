# 6.52 · Three personal finishers per character

The personal library now contains **three finisher definitions for each of the 63 playable characters**. The 39 characters eligible for cinematic blade duels use their 117 choices on wins; ranged characters retain their existing eligibility rules. [Full character/routine list](character-finishers.md).

Personal movement profiles author names, reach, weight and direction, then reuse shared animation primitives for descending, rising and reverse exchanges. Existing personal routines remain as first choices. Heavy fighters brace and pivot, agile fighters vault, staff and paired fighters use wider exchanges, and four-arm rigs animate their extra arms. Durge extends his living tendrils for final contact. Whole turns and eased pivots avoid snapping back from fractional spins. Weapons aim at the actual victim at impact, then ease back toward guard.

The shared duel authority chooses `finisherVariant` once when a winner is resolved. The public snapshot carries that choice to both clients; rendering does not roll its own random choice. Draws select no finisher. The 4.5-second sequence, 3.85-second damage contact, damage formula, F eligibility, pause and frozen battle rules remain. Captured position, rotation, scale and weapon visibility are restored.

## Hero consistency across modes

Story and online import the same `hero-catalog.js`, `hero-powers.js`, traversal/guard rules and `createActor()` factory. A hero is a shared data definition plus reusable behavior and art, rather than a separate class for every character. Both renderers call the same factory, including authored art loading. Each mode creates its own character state from that definition.

Mode adapters own campaign rules or authoritative network simulation. Difficulty, Arena upgrades and intentional story buffs can change final values. Shared data does not excuse adapter regressions: the shared-mode suite compares all 63 heroes' base health, primary damage, energy cost and cooldown across four difficulties, and online power tests exercise actual effects and cover. See [the source guide](project-structure.md).

## Verification

- Complete automated suite: **509 passed, zero failed**.
- Final targeted rig checks passed all three variants on every eligible character: distinct animated trajectories, finite poses, stationary collision roots, smooth vault/turn boundaries, correct weapon direction at impact and full restoration, including Durge’s tendril scale and Vizsla’s weapon mode.
- Selection tests reached all three variants across resolved wins and checked that public snapshots retain the same choice without exposing private RNG state.
- Native presentation gallery rendered **63 characters, 189 variants and 567 key poses**; representative agile, heavy, staff, four-arm and tendril sheets were reviewed.
- Solo blade review passed all five games with native inputs and frozen battle/pause clocks. Two-client review passed clash and target exchanges, shared chosen variant, shared result and once-only damage/reward.
- Shared native presentation passed real F interaction, sound, healing, effect-clock pause, positional voice playback and laptop HUD layouts.
- Syntax and formatting checks passed; whitespace checks passed.

The final contact atlas passed all 189 impact poses. Solo five-game and two-client win-flow rereviews also passed. Final focused tests passed ten checks after the contact/weapon-blend refinements, including all 117 eligible rig trajectories and impact alignment.

These browser fixtures control encounter setup, clocks and selected targets. The gallery is a presentation preview and does not enable ranged characters to enter blade duels. Local two-client verification does not establish live Render deployment or cross-country latency. No live deployment or remote CI result is claimed.
