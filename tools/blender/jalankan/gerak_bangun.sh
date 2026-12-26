#!/bin/bash
# bangun.sh <klip,...> : hitung klip berjajar (4 proses), lalu susun GLB
cd /d/CLAUDE-CODE/tyxco-game/.tools/kerja/gerak; export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
echo "$1" | tr ',' '\n' | xargs -P 4 -I{} python skrip/buat.py {} simpan && python skrip/buat.py susun
