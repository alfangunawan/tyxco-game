#!/bin/bash
# bl.sh <log> <skrip> [arg]: Blender tanpa jendela lewat antrean, TEMP di D:
A=/d/CLAUDE-CODE/tyxco-game/.tools/kerja; W='D:\CLAUDE-CODE\tyxco-game\.tools\kerja\tangan\tmp'; cd $A/tangan; L=$1; shift; K=$1; shift
export TEMP="$W" TMP="$W" PYTHONDONTWRITEBYTECODE=1
bash $A/kunci.sh blender timeout ${BATAS:-170} "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python-exit-code 1 -P "$K" -- "$@" > "tmp/$L.log" 2>&1
k=$?; echo "$L keluar $k"; grep -E "CATAT|Error|line [0-9]+, in" "tmp/$L.log" | grep -v -i "mcprep\|HIP" | cut -c1-${LEBAR:-400} | head -${BARIS:-60}
exit $k
