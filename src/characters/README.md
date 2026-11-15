# Shared playable characters

Start in `definitions/hero-catalog.js` and `definitions/hero-powers.js`.

`runtime/` contains rules usable without a renderer. `abilities/` adapts powers to world targets. `models/`, `animation/` and `effects/` present those rules. Modes supply targets, collision and authority; they should import shared policies rather than copy hero-name lists.

The older Canvas minigame is under `../legacy/characters/`. See [the project structure guide](../../docs/project-structure.md) for mode boundaries and verification.
