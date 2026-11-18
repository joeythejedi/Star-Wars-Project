# Trailer

Watch [the video](../trailer.html) in a browser or open [trailer.mp4](../trailer.mp4) directly.

The 25-second 1280×720 video combines captures from the title screen, ship, Arena, Gorog and Starfighter Operations. The combat actors were staged for framing, the Arena rival health was extended, flight used a saved-stage starting point, and the action HUD was hidden. It is edited gameplay footage, not a claim of an unaided clear or a live online match.

The soundtrack is the game's original `assets/audio/battle-frontline.mp3` score. Its FluidR3 GM samples by Frank Wen and Toby Smithe are MIT licensed; see the bundled audio licence and project [audio credits](../assets/audio/CREDITS.md). No commercial film or Battlefront soundtrack is included.

Capture and encoding source are in `tools/capture-game-trailer.mjs` and `tools/encode-game-trailer.py`. Recreating the video needs Node.js, Chromium and FFmpeg. Capture source hooks exist only in the isolated review browser.
