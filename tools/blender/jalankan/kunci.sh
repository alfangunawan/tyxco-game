#!/bin/bash
# kunci.sh <blender|godot|gpu> <perintah...>: antre supaya laptop tidak kelebihan beban. Slot: blender 2, godot 2, gpu 1.
# Slot yang pemiliknya sudah mati dibuang sendiri.
D=/d/CLAUDE-CODE/tyxco-game/.tools/kerja/kunci; J=$1; shift; case $J in blender) N=2;; godot) N=2;; *) N=1;; esac
while :; do for i in $(seq $N); do S=$D/$J$i; if mkdir "$S" 2>/dev/null; then echo $$ > "$S/pid"; trap 'rm -rf "$S"' EXIT INT TERM; "$@"; exit $?; fi
  p=$(cat "$S/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -rf "$S"; fi; done; sleep 1; done
