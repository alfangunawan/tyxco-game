# rakit tiap varian begitu ketujuh kainnya dan kepalanya siap
cd /d/CLAUDE-CODE/tyxco-game/.tools/kerja/makhluk
for v in $@; do while [ $(ls tmp/kain_${v}_*.npz 2>/dev/null | wc -l) -lt 7 ]; do sleep 5; done; bash coba.sh 2.4 skrip/alpa_rakit.py $v; done; echo rakit tuntas
