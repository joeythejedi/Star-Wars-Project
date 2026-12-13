# Hunger Games

Open the **Hunger Games** station aboard either ship, or visit `hunger-games.html`. Spin characters into 2–24 tribute slots, reroll or skip a slot, or automatically fill the remaining slots. The default roster is twelve and duplicate characters are off by default. The arena is one open plain with a tree-lined perimeter.

The arena uses the game's shared 3D hero builder. Choose cinematic, bird's-eye or free camera; drag to orbit and use the mouse wheel to zoom. Tributes follow calculated waypoint paths around the tree trunks. The first phase groups allied tributes or pairs nearby rivals. Each duel plays out with shared character models and combat poses. The camera moves in to watch and pulls back afterwards.

Before the battle begins, choose a predicted winner. During the simulation, use **Describe what happens** to submit one or several commands. For example, `Plo fights Vader. Yoda kills Sabine.` commands run in sequence and finish before the game waits for another command. The first name wins an explicitly stated kill/defeat; fights with no declared result resolve randomly using hero health, damage, speed and Force status. Add `Vader takes damage` to specify who is injured. The UI hides while the action plays; press **Tab** to reveal it temporarily. **Let fate choose one action** advances exactly one locally resolved event, then pauses.

Open **Status & statistics** between stages to inspect health, wins, fights, win rate, eliminations, and damage dealt/taken for each tribute.

## Optional Gemini narration

The browser never receives the Gemini key. To enable hosted narration and generated event suggestions, add `GEMINI_HUNGER_GAMES_API_KEY` as a secret environment variable in the Render service dashboard. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`. No key is required for local gameplay. Gemini only adds narration or suggests text; the browser's local rules own health, alliances, eliminations, fight results and winner state. If the service is not configured, a request fails, or the game is served from static GitHub Pages, the local simulation and suggestions remain available.
