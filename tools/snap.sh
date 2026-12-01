#!/usr/bin/env bash
# Headless Edge screenshot (no visible window needed; WebGL via SwiftShader).
# Usage: snap.sh <file-url> <out.png> [width] [height] [virtual-time-ms]
# Prints only console lines that matter (CONSOLE / Uncaught) plus the "bytes written" line.
PROFILE="${TEMP:-/tmp}/edge-profile-casa3d"
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --hide-scrollbars \
  --enable-unsafe-swiftshader --use-angle=swiftshader --no-first-run --disable-extensions \
  --user-data-dir="$PROFILE" --window-size="${3:-1280},${4:-800}" \
  --virtual-time-budget="${5:-8000}" --enable-logging=stderr --v=0 \
  --screenshot="$2" "$1" 2>&1 | grep -E "CONSOLE|Uncaught|written" | cut -c1-400
