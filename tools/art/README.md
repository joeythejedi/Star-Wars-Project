# Courier art workflow

The hyperspace screen uses `assets/menu/courier.webp`. Rebuild its source model with Blender 4.3.2 from the repository root. Choose a new output directory so existing work stays intact.

```sh
blender -b --factory-startup --python-exit-code 1 \
  --python tools/art/build_courier.py -- "$HOME/courier-studio"
blender -b "$HOME/courier-studio/Courier.blend" \
  --python-expr 'import bpy; bpy.ops.render.render(write_still=True)'
```

Open `Courier.blend` to adjust the wing groups, individual engines, materials, camera and lighting. The second command renders a transparent 960 × 460 PNG beside it. The separate `Courier.glb` contains only the ship. Review the PNG before converting it to WebP and replacing the loading image. Nothing in this workflow ships a new 3D dependency to players.

## Edit through Blender MCP

Install Blender, Python 3 and [uv](https://docs.astral.sh/uv/). Linux machines without a display also need Xvfb and xauth. Register the [MCP server](https://github.com/ahujasid/mcp-for-blender) once in the development environment.

```sh
codex mcp add blender --env BLENDER_HOST=127.0.0.1 --env BLENDER_PORT=9876 \
  --env DISABLE_TELEMETRY=true --env BLENDERMCP_NO_UPDATE_CHECK=1 \
  -- uvx mcp-for-blender==2.7.1
```

Run `tools/art/start_blender_mcp.sh` on the same machine before starting a Codex session. It installs the matching add-on in a temporary profile and starts an independent Blender window. The add-on runs Python commands from local clients. Use a trusted machine, keep port 9876 private, and close this Blender session when done. Save work outside the temporary profile.

Use `get_scene_info` to confirm a fresh scene. For a live build, run the following with `execute_blender_code`, replacing the paths with absolute paths on that machine.

```python
import runpy
builder = runpy.run_path("/path/to/Star-Wars-Project/tools/art/build_courier.py")
builder["build"]("/path/to/new-courier-directory")
```

Use the direct Blender command above for unattended builds. Only the interactive MCP add-on needs a display.
