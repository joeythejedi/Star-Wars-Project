# Hunger Games

Open the **Hunger Games** station aboard either ship, or visit `hunger-games.html`. Draw 2–24 tributes from the existing character roster, choose whether duplicates are allowed, and select any battle map. The default draw is twelve. Spectator mode is the default; optional player mode lets you move with WASD and strike nearby tributes with Space.

The arena uses the game's shared 3D hero builder. Choose cinematic, bird's-eye or free camera; drag to orbit and use the mouse wheel to zoom. In spectator mode, WASD moves the free camera. The arena draws its twelve launch sectors independently of the selected tribute count.

Before the battle begins, choose a predicted winner. During the simulation, use **Describe what happens** to add your own event. The outcome selector can apply narration only, injury, elimination or an immediate victor; typed character names can also form alliances or describe injuries/eliminations. The simulation makes local decisions about fighting, hiding, recovery and temporary alliances. **Let the arena play** enables automatic events; otherwise, use the event suggestions or write the next event yourself.

## Optional Gemini narration

The browser never receives the Gemini key. To enable hosted narration and generated event suggestions, add `GEMINI_API_KEY` as a secret environment variable in the Render service dashboard. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`. No key is required for local gameplay. Gemini only adds narration or suggests text; the browser's local rules own health, alliances, eliminations and winner state. If the service is not configured, a request fails, or the game is served from static GitHub Pages, the local simulation and suggestions remain available.
