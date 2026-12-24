#!/bin/bash
# Memotret satu kejadian berurutan: adegan.sh <folder> <nama:tahap> ...   (paling banyak tiga sekaligus)
# Foto lama dengan nomor yang sama ditimpa.
G=.tools/godot/Godot_v4.8-stable_win64_console.exe
D=$1
shift
n=0
for q in "$@"; do
	a=${q%%:*}
	t=${q##*:}
	mkdir -p "$D/$a"
	timeout 75 $G --path game --resolution 960x540 -- --adegan $a "$D/$a" --tahap $t > "$D/$a.txt" 2>&1 &
	n=$((n+1))
	if [ $((n%3)) = 0 ]; then wait; fi
done
wait
