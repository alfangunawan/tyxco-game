# Skrip Blender

Semua makhluk, tokoh, tangan pemain, kucing, dan benda buatan sendiri dibentuk oleh skrip di sini (Blender 5.2, tanpa jendela). Hasilnya GLB di `game/aset`, yang tidak ikut repo.

| Folder | Isi |
|---|---|
| `benda` | Benda dan teksturnya. `benda_*.py` membentuk, `gambar_*.py` melukis tekstur, `kucing.py` kucing, `papan_ulang.py` papan tulis kelas |
| `makhluk` | Makhluk: tubuh, kain, tali, mulut, dan sosok kertas |
| `gerak` | Rangka, pose, dan klip gerak makhluk |
| `orang` | Tokoh dan warga: tubuh, wajah, rambut, simulasi pakaian, tulang. Pintu masuknya `bangun.py` |
| `tangan` | Tangan orang pertama: bentuk, tulang, lengan jaket, daftar genggaman |
| `rak`, `sawah`, `pocong.py`, `tangan.py`, `hidupkan.py` | Isi rak warung, benda sawah, dan skrip tahap awal |
| `jalankan` | Contoh perintah yang dipakai. `kunci.sh` membatasi jumlah Blender dan Godot yang jalan bersamaan |

Skrip ditulis untuk folder kerja `.tools/kerja/<nama>/skrip`. Salin folder ini ke sana sebelum menjalankan `jalankan/*.sh`, lalu sesuaikan jalur di baris atas skrip bila proyekmu ada di tempat lain.
Bahan mentahnya (aset MakeHuman, foto tekstur) dicatat di `CREDITS.md`.
