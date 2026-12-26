#!/bin/bash
# buat.sh <skrip> <nama> : panggang + bungkus
cd /d/CLAUDE-CODE/tyxco-game/.tools/kerja/benda; export PYTHONDONTWRITEBYTECODE=1; S=$1; shift; for n in "$@"; do bash bl.sh $n $S $n ${DRAF:+draf} | grep -v "HIP\|OIDN" && python skrip/bungkus.py $n; done
