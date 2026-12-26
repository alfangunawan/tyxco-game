#!/bin/bash
# Menerjemahkan alamat jejak galat Godot menjadi nama fungsi. Pakai: tools/jejak.sh <berkas keluaran>
cd "$(dirname "$0")/.." || exit 1
D=game/bin/titip_absen.debug.dll; N=.tools/w64devkit/bin
B=$($N/objdump.exe -p $D | awk '/^ImageBase/{print $2}')
$N/nm.exe -nC $D | grep -i " t " > /tmp/simbol.txt
grep -oE "titip_absen.debug.dll\+[0-9a-f]+" "$1" | sed 's/.*+//' | while read -r a; do python -I - "$B" "$a" "$(cygpath -m /tmp/simbol.txt)" <<'P'
import sys,bisect
b=int(sys.argv[1],16)+int(sys.argv[2],16); L=[l.split(' ',2) for l in open(sys.argv[3],encoding='utf8',errors='replace')]; A=[int(l[0],16) for l in L]; i=bisect.bisect_right(A,b)-1; print(sys.argv[2],'+%x'%(b-A[i]),L[i][2].strip()[:200])
P
done
