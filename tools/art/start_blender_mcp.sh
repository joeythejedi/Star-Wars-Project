#!/usr/bin/env bash
# Launch a separate, disposable Blender profile for trusted local MCP clients.
set -euo pipefail

profile=$(mktemp -d)
trap 'rm -rf -- "$profile"' EXIT
export BLENDER_USER_CONFIG="$profile/config"
export BLENDER_USER_SCRIPTS="$profile/scripts"
export DISABLE_TELEMETRY=true BLENDERMCP_NO_UPDATE_CHECK=1
mkdir -p "$BLENDER_USER_CONFIG" "$BLENDER_USER_SCRIPTS/addons"

# Don't send work to a different Blender session already listening on this port.
python3 - <<'PY'
import socket
with socket.socket() as probe:
    if probe.connect_ex(("127.0.0.1", 9876)) == 0:
        raise SystemExit("Another process is already listening on localhost port 9876.")
PY

uvx mcp-for-blender==2.7.1 install-addon --addons-dir "$BLENDER_USER_SCRIPTS/addons"
display=()
if [[ -z ${DISPLAY:-} && -z ${WAYLAND_DISPLAY:-} ]]; then
    display=(xvfb-run -a -s "-screen 0 1280x800x24 -nolisten tcp")
fi
"${display[@]}" blender --factory-startup -noaudio --addons blender_mcp
