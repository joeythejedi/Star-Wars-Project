# Legacy Canvas minigame

This folder owns the separate 2D game launched from `classic.html` and the archived combat minigame opened by suitable hold-F Story objectives.
Its `characters/hero-abilities.js`, `characters/hero-renderer.js` and `world/world.js` do not control the current 3D game.

Current shared heroes live in `../characters/`; current worlds live in `../world/`. Public launch pages, asset URLs and legacy save keys remain stable.

`holo-battle.js` is the disposable adapter around the existing arena simulation; `holo-battle-view.js` reuses its character and scenery art. The Story field-challenge controller loads them lazily and owns completion. The adapter does not write classic or current campaign saves.
