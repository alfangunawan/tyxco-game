#!/bin/bash
# Merekam bunyi permainan yang dimainkan bot, kecepatan wajar: tools/rekam_bunyi.sh <folder> [nama ...]. Namanya sama seperti uji.sh.
# Hasilnya <folder>/<nama>.wav dan ukuran keras-pelannya. BARENG = banyaknya sekaligus.
source "$(dirname "${BASH_SOURCE[0]}")/lingkungan.sh"
cd "$(dirname "$0")/.." || exit 1
G=.tools/godot/Godot_v4.8-stable_win64_console.exe; O=$1; shift; mkdir -p "$O"; F="$(cygpath -am "$O")"
satu() {
	local n=$1 V="BUNYI=1 LAJU=1" T="--tahap $(echo "$1" | tr -dc 0-9)"
	case $n in *s*) V="$V SATU=1";; esac; case $n in *g*) V="$V GANTI=1";; esac; case $n in *l*) V="$V LENGAH=1";; esac; case $n in *A*) V="$V AKHIR=A";; *B*) V="$V AKHIR=B";; *C*) V="$V AKHIR=C";; esac
	case $n in bab1) T="";; bab2) T="--tahap 10";; bab[3-5]) T="--tahap ${n#bab}0";; esac
	env $V timeout "${BATAS:-280}" $G --path game --resolution 160x90 --fixed-fps 20 --disable-vsync --write-movie "$F/$n.avi" -- --uji "$F" $T </dev/null > "$O/$n.txt" 2>&1
	ffmpeg -v error -y -i "$F/$n.avi" -vn "$F/$n.wav" </dev/null && rm -f "$O/$n.avi"
	echo "$n: $(grep -oE "LULUS: .*|GAGAL.*" "$O/$n.txt" | head -1 | cut -c1-160)  $(ffmpeg -hide_banner -i "$F/$n.wav" -af ebur128=peak=true -f null - </dev/null 2>&1 | grep -E "I:|LRA:|Peak:" | tail -3 | tr -s ' \n' ' ')"
}
for n in "$@"; do satu "$n" & while [ "$(jobs -rp | wc -l)" -ge "${BARENG:-2}" ]; do sleep .5; done; done; wait
