#!/bin/bash
# Bot menamatkan bagian cerita sambil difoto: tools/rekam.sh <folder> [nama ...]. Namanya sama seperti uji.sh (t50, t31s, ...).
# RAPAT = detik cerita antarfoto (waktu berjalan 5x), BARENG = banyaknya sekaligus.
source "$(dirname "${BASH_SOURCE[0]}")/lingkungan.sh"
cd "$(dirname "$0")/.." || exit 1
G=.tools/godot/Godot_v4.8-stable_win64_console.exe; O=$1; shift
for n in "$@"; do
	V="RAPAT=${RAPAT:-3}"; case $n in *s*) V="$V SATU=1";; esac; case $n in *g*) V="$V GANTI=1";; esac; case $n in *l*) V="$V LENGAH=1";; esac; case $n in *A*) V="$V AKHIR=A";; *B*) V="$V AKHIR=B";; *C*) V="$V AKHIR=C";; esac
	T="--tahap $(echo "$n" | tr -dc 0-9)"; case $n in bab1) T="";; bab2) T="--tahap 10";; bab[3-5]) T="--tahap ${n#bab}0";; esac
	mkdir -p "$O/$n"; ( env $V timeout "${BATAS:-150}" $G --path game --resolution 960x540 -- --uji "$(cygpath -am "$O/$n")" $T </dev/null > "$O/$n.txt" 2>&1 ) &
	while [ "$(jobs -rp | wc -l)" -ge "${BARENG:-3}" ]; do sleep .5; done; sleep 1.5
done
wait
for n in "$@"; do echo "$n: $(ls "$O/$n" | wc -l) foto  $(grep -oE "LULUS: .*|GAGAL.*" "$O/$n.txt" | head -2 | cut -c1-200)"; done
