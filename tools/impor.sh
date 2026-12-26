#!/bin/bash
# Mengimpor aset baru tanpa membuka editor. Pakai: tools/impor.sh
source "$(dirname "${BASH_SOURCE[0]}")/lingkungan.sh"
cd "$(dirname "$0")/.." || exit 1
timeout "${BATAS:-580}" .tools/godot/Godot_v4.8-stable_win64_console.exe --path game --headless --import </dev/null 2>&1 | grep -vE "^\s*$|^\[ +[0-9]+% \] (first_scan|update_scripts)" | tail -"${EKOR:-12}"
