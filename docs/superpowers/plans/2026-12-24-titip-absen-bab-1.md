# Rencana: TITIP ABSEN, potongan pertama (bab 1, gang Sukabirus)

Rancangan: `../specs/2026-12-24-titip-absen-design.md`

## Susunan
| Bagian | Berkas | Tugas |
|---|---|---|
| Alat | `tools/ambil_aset.py`, `tools/siapkan_aset.py` | Mengunduh lalu mengolah tekstur, tokoh, bunyi |
| Proyek | `game/` | project.godot, satu adegan berisi simpul C++ `Permainan`, shader |
| Geometri | `native/src/kit.*`, `bahan.*` | Pembangun bentuk per bahan, tabrakan, papan tulisan |
| Dunia | `native/src/gang.*`, `warung.*`, `gedung.*`, `motor.*` | Gang, Warteg Danis, Tanjakan, TULT, Tokong Nanas |
| Orang | `native/src/orang.*`, `warga.*` | Tokoh beranimasi, rutinitas, jalur, motor lewat |
| Pemain | `native/src/pemain.*` | Gerak, kamera, senter, interaksi |
| Cerita | `native/src/cerita.*`, `naskah.*` | Tujuan, percakapan, bukti, padam, sosok |
| Antarmuka dan bunyi | `native/src/antarmuka.*`, `suara.*` | Subtitle, HP, menu, bunyi |
| Uji | `native/src/uji.*` | `--uji`, `--foto`, `--ukur` |

## Langkah
1. Toolchain, godot-cpp, proyek kosong yang memuat DLL. Selesai bila simpul C++ berjalan.
2. Aset terolah dan terimpor. Selesai bila satu tokoh berjalan di layar.
3. Dunia berbentuk dengan cahaya malam. Selesai bila foto gang layak dibanding referensi.
4. Pemain, tabrakan, kamera. Selesai bila seluruh jalur bisa dilalui.
5. Warga, motor, kucing, interaksi.
6. Bab 1: tanya warga, foto bukti, padam, kejaran, gerbang kos.
7. Antarmuka, bunyi, simpanan.
8. Bot memainkan bab 1 sampai akhir; ukur fps; foto; perbaiki.
