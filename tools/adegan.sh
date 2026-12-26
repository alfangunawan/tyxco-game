#!/bin/bash
# Memotret satu kejadian berurutan: adegan.sh <folder> <nama:tahap> ...   (dua sekaligus, atau sebanyak BARENG)
# Nama "main" membiarkan ceritanya berjalan (dengan BOT=1). JEDA detik antarfoto, BANYAK jumlah foto, BATAS detik paling lama.
# Foto lama dengan nomor yang sama ditimpa.
source "$(dirname "${BASH_SOURCE[0]}")/lingkungan.sh"
G=.tools/godot/Godot_v4.8-stable_win64_console.exe
D=$1
shift
n=0
for q in "$@"; do
	a=${q%%:*}
	t=${q##*:}
	mkdir -p "$D/$a"
	timeout ${BATAS:-75} $G --path game --resolution ${UKURAN:-960x540} ${LAGI:-} -- --adegan $a "$D/$a" --tahap $t > "$D/$a.txt" 2>&1 &
	n=$((n+1))
	if [ $((n%${BARENG:-2})) = 0 ]; then wait; fi
done
wait
