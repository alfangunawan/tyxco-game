#!/bin/bash
# bl.sh <log> <skrip> [argumen]: Blender tanpa jendela lewat antrean, berkas sementara di D:.
cd /d/CLAUDE-CODE/tyxco-game/.tools/kerja/benda; mkdir -p tmp/t; W='D:\CLAUDE-CODE\tyxco-game\.tools\kerja\benda\tmp\t'; L=$1; shift; K=$1; shift
TEMP="$W" TMP="$W" PYTHONDONTWRITEBYTECODE=1 bash ../kunci.sh blender timeout ${BATAS:-240} "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --python-exit-code 1 -P "skrip/$K" -- "$@" > "tmp/$L.log" 2>&1
k=$?; echo "$L keluar $k"; grep -E "CATAT|Error|line [0-9]+, in" "tmp/$L.log" | grep -v -i "mcprep" | head -${BARIS:-30}; exit $k
