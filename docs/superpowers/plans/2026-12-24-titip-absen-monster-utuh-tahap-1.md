# Rencana: monster utuh, tahap 1 (badan ringan di proyek uji)

> **Untuk pelaksana:** WAJIB memakai superpowers:executing-plans atau superpowers:subagent-driven-development. Langkah memakai kotak centang (`- [ ]`).

**Tujuan:** satu berkas `monster.glb` yang cukup ringan untuk bab 2, bertulang, dan bisa mengambil kelima pose yang disetujui, difoto dan diukur di proyek Godot terpisah.

**Susunan:** model padat dari revisi pose dibangun sekali lagi dalam pose ikat (semua tulang lurus), diringankan, lalu bahan proseduralnya dipanggang ke tekstur. Tulang memakai nama monster lama. Pose dihitung oleh rumus yang sama dengan gambar yang disetujui, lalu disimpan sebagai klip satu bingkai.

**Alat:** Blender 5.2 tanpa jendela (Cycles CUDA), numpy, Godot 4.8.

**Rancangan:** [2026-12-24-titip-absen-monster-utuh-design.md](../specs/2026-12-24-titip-absen-monster-utuh-design.md)

Rancangan menaruh tulang di tahap 2. Rangka dan lima pose diam dimajukan ke sini, karena foto dari kolong ranjang tidak mungkin dibuat tanpa pose. Siklus jalan, lari, dan perpindahan antarpose tetap di tahap 2.

## Batasan
- Segitiga paling banyak 60.000, tulang paling banyak 95, empat bobot per titik.
- Tekstur: 2048 kepala, 2048 badan, 1024 kain, 512 gigi dan mata.
- Biaya GPU: tambahan paling banyak 2 ms dari monster lama saat dekat.
- Tidak ada berkas di `game/` dan `native/` yang berubah. Semua hasil ada di `.tools/uji-blender` (diabaikan git).
- Tidak ada unduhan baru, tidak ada kredit Tripo, tidak ada commit sebelum diminta pemilik.
- Paling banyak dua Blender berjalan bersamaan (VRAM 4 GB).

## Sudut rawan
| Keadaan | Yang diharapkan | Dijaga oleh |
|---|---|---|
| Badan menembus kain saat tertekuk | Paling banyak 0,5% titik kulit di luar kain lebih dari 2 mm | Tugas 4 |
| Lutut, siku, atau bahu mengempis karena kulit linier | Selisih ke model padat: rata-rata 8 mm, persentil 99 30 mm | Tugas 4 |
| Kaki atau tangan tenggelam di lantai | Titik terendah antara -15 mm dan +15 mm | Tugas 4 |
| Sambungan leher terlihat di bawah senter | Dinilai dari foto dekat, muka dan leher satu warna | Tugas 5 |
| Versi jarak jauh merusak bentuk | Foto 8 m dengan LOD dibandingkan dengan LOD dimatikan | Tugas 5 |

## Berkas
Semua di `.tools/uji-blender/`.

| Berkas | Tugas |
|---|---|
| `skrip/fk.py` (baru) | Rumus pose, dipindah dari `pose.py` supaya dipakai bersama |
| `skrip/daftar_pose.py` | Ditambah `ikat`: semua tulang lurus, untuk pemanggangan |
| `skrip/ringkas.py` (baru) | Model padat ke jala ringan, UV, bobot; simpan `tmp/ringan.blend` |
| `skrip/panggang_monster.py` (baru) | Panggang satu bagian dari `tmp/ringan.blend` |
| `skrip/rangka.py` (baru) | Tulang, kulit, klip pose, ekspor `godot/aset/monster.glb` |
| `skrip/cek_monster.py` (baru) | Uji angka pada GLB, tanpa Blender |
| `godot/monster.gd`, `godot/monster.tscn` (baru) | Foto dan ukuran fps |

---

### Tugas 1: rumus pose bersama
**Menghasilkan:** `fk.py`, dijalankan dengan `exec` saat `C` (isi `POSE[...]`) dan `rng` sudah ada; mengisi `Rr[tulang]` (3×3) dan `Jp[tulang]` (posisi), satuan badan dasar. Kalau `C.get('ikat')`, `Rr` identitas dan `Jp = J`.

- [ ] Simpan `Rr` dan `Jp` pose `mengejar` dari `pose.py` lama sebagai patokan.
- [ ] Pindahkan bagian pemuatan `badan.npz` sampai akhir rumus kaki ke `fk.py`; `pose.py` memanggilnya.
- [ ] Bandingkan: selisih terbesar 0.

### Tugas 2: jala ringan
**Menghasilkan:** `tmp/ringan.blend` berisi objek `padat_badan`, `padat_kain` (sumber panggang) dan `badan`, `kain`, `kabel`, `rambut`, `kulit`, `gigi`, `mata`, masing-masing dengan UV `P` dan kelompok bobot bernama tulang.

| Bagian | Segitiga paling banyak |
|---|---|
| kulit kepala | 14.000 |
| gigi, mata | 3.200 |
| badan dan kuku | 18.500 |
| kain dan juntai | 10.500 |
| kabel | 3.300 |
| rambut | 9.500 |

- [ ] Tambah pose `ikat`; bangun badan, kepala, kain, kabel, dan rambut dengan skrip yang sudah ada.
- [ ] Ringankan badan. Tangan, kaki, siku, dan lutut diberi bobot lebih supaya tetap rapat. Kulit yang tertutup kain lebih dari 3 cm dibuang.
- [ ] Buka UV per bagian tubuh, dibelah depan dan belakang terhadap sumbu tulangnya, bukan menurut arah normal, supaya potongannya besar dan tepinya halus.
- [ ] Bobot: empat terbesar per titik. Kepala mendapat `Rahang`, `L_Eye`, `R_Eye`; rambut mendapat sepuluh juntai dua ruas; juntai kain empat ruas; ujung kabel dua ruas.
- [ ] Cetak jumlah segitiga per bagian dan bandingkan dengan tabel.

### Tugas 3: panggang
**Menghasilkan:** `godot/aset/monster_{badan,kain}_{warna,orm,normal}.png`. ORM: celah di merah, kekasaran di hijau, logam di biru. Tekstur kepala, gigi, dan mata dipakai dari uji coba sebelumnya.

- [ ] Panggang dari model padat ke jala ringan, badan dan kain dalam dua Blender bersamaan.
- [ ] Periksa: tidak ada petak hitam di dalam pulau UV, dan luas UV terpakai paling sedikit 55%.

### Tugas 4: tulang dan pose
**Menghasilkan:** `monster.glb` dalam meter (tinggi tegak 2,15 m), klip `biasa`, `melihatmu`, `menyisir`, `mengejar`, `mengintip`, `kolong`.

Nama: `BoneRoot > Hip > Pelvis, Waist > Spine01 > Spine02 > NeckTwist01 > Head`, lalu `L_/R_` untuk `Clavicle, Upperarm, Forearm, Hand, Thigh, Calf, Foot, ToeBase`, jari `Thumb, Index, Mid, Ring, Pinky` 1 sampai 3, `Rambut{0..9}{a,b}`, `Rahang`, `L_Eye`, `R_Eye`. Tambahan: `UpperarmTwist01`, `ForearmTwist01`, `ElbowShareBone`, `KneeShareBone`.

Pose istirahat rangka = `biasa`, bukan pose ikat, karena saat berhenti kode bab 2 mengembalikan kaki ke pose istirahat.

- [ ] Tulis `cek_monster.py` lebih dulu: menghitung kulit linier dari GLB dan menguji Batasan, Sudut rawan, semua nama tulang di atas, serta tinggi biasa 1,88, melihatmu 2,03, menyisir 1,79 (selisih paling banyak 4 cm). Jalankan: gagal karena berkas belum ada.
- [ ] Tulis `rangka.py`. Rambut, juntai, dan ujung kabel di tiap pose dijatuhkan menurut gravitasi dengan tabrakan badan.
- [ ] Jalankan `cek_monster.py`: semua lulus.

### Tugas 5: Godot
- [ ] `monster.gd --foto`: kelima pose dari kamera yang sama dengan gambar rancangan, kolong ranjang dengan senter, muka dari 0,6 m, 8 m, dan berdampingan dengan monster lama.
- [ ] `monster.gd --ukur`: kosong, lama, baru; jauh dan dekat; dengan bayangan bergerak; dua putaran.
- [ ] Bandingkan tiap foto dengan gambar rancangan, perbaiki yang rusak, ulangi foto yang berubah.
- [ ] Buat `docs/monster/uji-tahap-1.jpg`, catat hasil di rancangan, lalu berhenti untuk dinilai pemilik.

## Setelah ini
Tahap 2 dan 3 mendapat rencana sendiri sesudah tahap 1 dinilai. Yang sudah diketahui untuk tahap 3: rahang model baru sudah terbuka 27 derajat di pose ikat, jadi sudut rahang di `hantu.cpp` perlu titik nol per model.
