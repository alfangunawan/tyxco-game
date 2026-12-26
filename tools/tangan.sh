#!/bin/bash
# Lembar bukti gerak tangan orang pertama. Pakai: tools/tangan.sh <folder>
source "$(dirname "${BASH_SOURCE[0]}")/lingkungan.sh"
cd "$(dirname "$0")/.." || exit 1
F="$(cygpath -am "$1")"; mkdir -p "$F"
jalan() { GERAK=$1 timeout 100 .tools/godot/Godot_v4.8-stable_win64_console.exe --path game --resolution 960x540 --fixed-fps 24 --disable-vsync -- --tangan "$F" > "$F/log$1.txt" 2>&1 </dev/null; }
jalan 0-16 & jalan 16-29 & wait
grep -hE "SCRIPT ERROR|Can't save|crash" "$F"/log*.txt; ls "$F"/*.png
