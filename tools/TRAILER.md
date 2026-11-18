# Recording the trailer

Requires Node.js 22+, Chromium, FFmpeg with libx264 and DejaVu Sans fonts. Run from the project root:

```sh
CHROME_BIN=/usr/bin/chromium TRAILER_FRAMES=browser-review/trailer-release node tools/capture-game-trailer.mjs
python tools/encode-game-trailer.py --frames browser-review/trailer-release --output /path/to/star-wars-fan-game-trailer.mp4
```

Set `TRAILER_DRAFT=1` to capture a single frame per shot before a full take. Draft captures cannot be encoded as the complete trailer. Set `TRAILER_SHOTS=kaiju,flight` to retake selected action shots while keeping other frames in the same folder. The capture browser has an isolated profile; it never reads your normal browser saves. `browser-review/` is ignored by Git so frames and generated videos do not bloat the game download.

The shot list uses the real title screen, ship, Arena, Gorog and third flight stage. Developer-only source interception exposes stepping controls in that capture browser. The Arena take stages actor positions and extends enemy health; the flight take seeds an existing checkpoint through the save API. HUD is hidden during the action shots. This is edited promotional footage, not evidence of an unaided clear, live server performance or geographically separate multiplayer.

Music: the project's original `assets/audio/battle-frontline.mp3`. Instrument samples are FluidR3 GM (Frank Wen and Toby Smithe), MIT licensed; retain `assets/audio/FluidR3-LICENSE.txt` and [audio credits](../assets/audio/CREDITS.md) when redistributing the recording. There is no extracted film or Battlefront music in this trailer.

The title is an unofficial fan-game joke. Do not describe the video as an official Battlefront announcement or claim rights to the franchise. Review any platform's publication requirements yourself before uploading it.
