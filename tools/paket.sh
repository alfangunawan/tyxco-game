#!/bin/bash
# Membungkus game jadi paket Windows yang bisa dimainkan tanpa memasang apa pun. Pakai: tools/paket.sh
# Hasil: rilis/TitipAbsen/ dan rilis/TitipAbsen-Windows.zip. Aset yang tidak dipakai dibuang lewat exclude_filter di game/export_presets.cfg.
# Mesinnya memakai program Godot yang sudah ada, jadi templat ekspor tidak perlu diunduh.
source "$(dirname "${BASH_SOURCE[0]}")/lingkungan.sh"
cd "$(dirname "$0")/.." || exit 1
P=rilis/TitipAbsen; mkdir -p $P/lisensi
timeout 560 .tools/godot/Godot_v4.8-stable_win64_console.exe --path game --headless --export-pack "Windows" "$(cygpath -am $P)/TitipAbsen.pck" </dev/null > rilis/ekspor.log 2>&1 || { tail -5 rilis/ekspor.log; exit 1; }
grep -E "^(ERROR|SCRIPT ERROR)" rilis/ekspor.log | head -5
cp .tools/godot/Godot_v4.8-stable_win64.exe $P/TitipAbsen.exe
cp game/bin/titip_absen.debug.dll $P/
cp tools/paket/BACA-DULU.txt $P/
cp CREDITS.md $P/lisensi/KREDIT.txt; cp .tools/godot-cpp/LICENSE.md $P/lisensi/Godot.txt; cp public/assets/karakter/LICENSE-Microsoft-Rocketbox.txt $P/lisensi/
python - <<'PY'
import zipfile,os
D='rilis/TitipAbsen'; Z='rilis/TitipAbsen-Windows.zip'
with zipfile.ZipFile(Z+'.baru','w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
    for a,_,F in os.walk(D):
        for f in sorted(F): p=os.path.join(a,f); z.write(p,os.path.relpath(p,'rilis'))
os.replace(Z+'.baru',Z); print(Z,round(os.path.getsize(Z)/1e6),'MB')
PY
ls -la $P | awk '{print $5,$9}'
