#!/bin/bash
# Bangun lalu potret titik-titik uji. Pakai: tools/foto.sh <folder> [argumen game...]
source "$(dirname "${BASH_SOURCE[0]}")/lingkungan.sh"
cd "$(dirname "$0")/.." || exit 1
F="$1"; shift; mkdir -p "$F"
bash tools/bangun.sh > "$F/bangun.log" 2>&1 || { grep -E "error|undefined" "$F/bangun.log" | head -30; exit 1; }
timeout 170 .tools/godot/Godot_v4.8-stable_win64_console.exe --path game --resolution "${UKURAN:-1280x720}" -- --foto "$(cygpath -m "$F")" "$@" > "$F/main.log" 2>&1
echo "keluar $?"; grep -vE "^ +at:|TikTok|Epic|^$" "$F/main.log" | sort | uniq -c | sort -rn | head -14
