#!/bin/bash
# bl.sh <log> <skrip> [argumen]
cd /d/CLAUDE-CODE/tyxco-game/.tools/kerja/orang; mkdir -p tmp/t; W='D:\CLAUDE-CODE\tyxco-game\.tools\kerja\orang\tmp\t'; L=$1; shift; Q=$1; shift
TEMP="$W" TMP="$W" BLENDER_USER_RESOURCES="$W" PYTHONDONTWRITEBYTECODE=1 $([ -n "$PUNYA_KUNCI" ] || echo bash ../kunci.sh blender) timeout ${BATAS:-170} "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python-exit-code 1 -P "$Q" -- "$@" > "tmp/$L.log" 2>&1
k=$?; grep -E "CATAT|Error|line [0-9]+, in" "tmp/$L.log" | head -${BARIS:-14}; [ $k = 0 ] || echo "$L keluar $k"; exit $k
