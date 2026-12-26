#!/bin/bash
# Menjalankan semua uji otomatis tanpa layar, bersamaan. Pakai: tools/uji.sh <folder> [nama ...]
#   nama: bab1 bab2 bab3 bab4 bab5 otak kendali1 kendali2   (bawaan: semuanya)
#   t<angka> menguji mulai dari satu tahap, misalnya t4 atau t41. Akhiran untuk tempat di bab 3:
#     s satu tempat saja, g memilih titipan, l lalai sampai tertangkap sekali, h bereaksi lambat seperti manusia. A, B, C memilih akhir di bab 5 (t50A). Misalnya t31s, t33sg, t32sl.
source "$(dirname "${BASH_SOURCE[0]}")/lingkungan.sh"
cd "$(dirname "$0")/.." || exit 1
G=.tools/godot/Godot_v4.8-stable_win64_console.exe; O=$1; shift; mkdir -p "$O"
[ $# = 0 ] && set -- bab1 bab2 bab3 bab4 bab5 otak kendali1 kendali2
for n in "$@"; do
	case $n in
		bab1) A="--uji ";; t[0-9]*) A="--uji --tahap $(echo "$n" | tr -dc 0-9)";; bab[2-5]) A="--uji --tahap ${n#bab}0";; otak) A="--otak";; kendali1) A="--kendali";; kendali2) A="--kendali --tahap 12";; *) echo "nama uji tidak dikenal: $n"; exit 2;; esac
	[ "$n" = bab2 ] && A="--uji --tahap 10"
	case $A in --uji*) A="--uji $(cygpath -am "$O/$n") ${A#--uji}"; mkdir -p "$O/$n";; esac
	F=${CEPAT:+--fixed-fps 60}
	V=""; case $n in t*) case $n in *s*) V="$V SATU=1";; esac; case $n in *g*) V="$V GANTI=1";; esac; case $n in *l*) V="$V LENGAH=1";; esac; case $n in *a*) V="$V AKU=1";; esac; case $n in *h*) V="$V LAMBAT=.6";; esac; case $n in *A*) V="$V AKHIR=A";; *B*) V="$V AKHIR=B";; *C*) V="$V AKHIR=C";; esac;; esac
	# Paling banyak SEKALIGUS permainan (bawaan 7), dan tunggu bila memori bebas kurang dari 2 GB: kehabisan memori tampak seperti crash.
	while [ "$(jobs -rp | wc -l)" -ge "${SEKALIGUS:-7}" ]; do sleep .5; done; i=0; while [ "$(awk '/MemFree/{print int($2/1024)}' /proc/meminfo)" -lt 2000 ] && [ $i -lt 60 ]; do sleep 1; i=$((i+1)); done
	( env $V timeout "${BATAS:-150}" $G --path game --headless $F -- $A </dev/null > "$O/$n.txt" 2>&1; echo "keluar $?" >> "$O/$n.txt" ) &
	sleep 1.5
done
wait
for n in "$@"; do echo "=== $n: $(tail -1 "$O/$n.txt")  $(grep -oE "LULUS: .*|GAGAL.*|gagal: .*" "$O/$n.txt" | head -4 | tr '\n' ';' | cut -c1-420)"; grep -q "signal" "$O/$n.txt" && bash tools/jejak.sh "$O/$n.txt" | head -8; done
exit 0
