#!/bin/bash
# pasang.sh <id> <catatan>: salin GLB yang sudah dilihat ke gim dan catat
cd /d/CLAUDE-CODE/tyxco-game/.tools/kerja/orang; T=/d/CLAUDE-CODE/tyxco-game/game/aset/orang/$1; mkdir -p $T; cp godot/aset/orang/$1/model.glb $T/ && printf '%s  %s terpasang (%s segitiga, %s MB). %s\n' "$(date +%H:%M)" "$1" "$(grep -o 'segitiga [0-9]*' tmp/$1.bangun | tail -1 | cut -d' ' -f2)" "$(grep -o 'MB [0-9.]*' tmp/$1.bangun | tail -1 | cut -d' ' -f2 | tr . ,)" "$2" >> tmp/KEMAJUAN.md; tail -1 tmp/KEMAJUAN.md
