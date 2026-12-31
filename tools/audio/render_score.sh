#!/usr/bin/env bash
# Run ACE-Step offline. Only the rendered track is needed to audition in a browser.
set -euo pipefail

if (( $# < 1 || $# > 2 )); then
    echo "Usage: $0 NEW_OUTPUT_DIRECTORY [REQUEST.json]" >&2
    exit 2
fi
request=${2:-"$(dirname "$0")/launch-window.json"}
synth="${ACE_STEP_DIR:?Set ACE_STEP_DIR to your acestep.cpp checkout}/build/ace-synth"
[[ -x "$synth" ]] || { echo "Build ace-synth first in $ACE_STEP_DIR" >&2; exit 1; }
[[ -f "$request" ]] || { echo "Cannot find $request" >&2; exit 1; }
mkdir -- "$1"
cp -- "$request" "$1/score.json"
"$synth" --models "$ACE_STEP_DIR/models" --request "$1/score.json"
