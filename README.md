# Titip Absen

Game horor misteri orang pertama tentang mahasiswa Telkom University, ditulis dengan C++ (Godot 4.8, GDExtension).
Naya hilang empat puluh hari lalu, tetapi absennya tetap terisi setiap pukul 23.17. Malam ini kamu mencari siapa yang mengisinya.
Cerita, tokoh, dan kejadian di sini rekaan.

Bisa dimainkan sampai tamat: lima bab dan tiga akhir.

| Bab | Tempat |
|---|---|
| 1. Hadir | Gang Sukabirus di malam pasar, Tanjakan, warung makan Mas Jono, Warteg Danis |
| 2. Kamar 13 | Kos Putri Seruni |
| 3. Empat Pintu | Kos Ario, kos Fadhlan, kos Alifio, rumah Danis. Urutannya bebas |
| 4. Pulang | Jalan malam naik Vario 150 milik Zharif, lalu kos sendiri |
| 5. Lantai 13 | TULT |

Semua percakapan dan isi hati bersuara, dengan teks di layar; suaranya bisa dimatikan di menu jeda (Suara tokoh). Rekamannya tidak ikut di repo: tanpa `game/aset/dialog`, permainan tetap jalan dengan teks saja. **Pakai headphone.** Suara, musik, langkah kaki, dan arah bunyi adalah bagian dari permainannya.
**Berkas berakhiran `SPOILER` membuka seluruh jalan cerita.**

## Menjalankan

Klik dua kali `Main.bat`. Butuh kartu grafis yang mendukung Direct3D 12. Layar muat pertama bisa hampir semenit. Simpanan permainan ada di `.tools/data-main`, jadi tetap aman walau drive C penuh. Kecerahan, volume, grafis, dan kepekaan tetikus diatur di menu.

| Tombol | Fungsi |
|---|---|
| WASD, Shift, tetikus | Jalan, lari, melihat |
| E | Bicara, melanjutkan percakapan, memakai benda |
| Klik kiri tahan, gerak tetikus, klik kanan | Mengerjakan tugas tangan: menulis, memutar, menarik, memeras. Petunjuknya muncul di layar |
| H | Menjawab "hadir" |
| Q, lalu klik | Mengangkat HP, lalu memotret bukti |
| Tab | HP: tujuan, titipan, pesan, bukti |
| F | Senter |
| Ctrl | Mengendap, hampir tanpa bunyi |
| Spasi | Menahan napas |
| X | Melempar sandal sebagai pancingan, atau meniup peluit ronda bila punya |
| G | Mengisap garpit |
| Esc | Jeda dan pengaturan |
| F11 | Layar penuh |

Naik motor: W gas, S rem, tetikus kemudi, klik kiri tahan melirik spion, klik kanan mematikan mesin.

## Membangun

Aset dan alat tidak ikut di repo.

```bash
python tools/ambil_aset.py      # unduh aset, hampir 1 GB
python tools/siapkan_aset.py    # ubah ke bentuk yang dibaca game
python tools/bunyi_bab2.py      # musik dan bunyi bab 2
python tools/bunyi_luar.py <folder wav> <folder ogg>   # variasi bunyi horor, paketnya ada di CREDITS.md
bash tools/bangun.sh            # kompilasi C++ ke game/bin
bash tools/impor.sh             # sesudah menambah aset
```

`siapkan_aset.py`, `bunyi_bab2.py`, dan `bunyi_luar.py` hanya untuk pemasangan dari nol: ketiganya menimpa rekaman asli di `game/aset/bunyi` dengan bunyi lama. Bila terlanjur dijalankan, salin kembali isi `.tools/cadangan/bunyi-terpasang` lalu jalankan `tools/impor.sh`.

Makhluk, tokoh, tangan pemain, dan benda dibuat dengan skrip Blender di `tools/blender`. Foto cetakan di bab 3 dipotret dari dalam game oleh `tools/potret.py`.
Alat (Godot 4.8, godot-cpp, w64devkit) ditaruh di `.tools/`.

### Isi kode

| Berkas di `native/src` | Isi |
|---|---|
| `cerita`, `bab1` sampai `bab5` | Alur tiap bab. Bab 3 dipecah per rumah; `bab1_kucing`, `bab1_cukur`, dan `bab2_tangan` berisi tugas tangannya |
| `tangan`, `pemain`, `vario` | Tangan orang pertama, gerak pemain, motor |
| `boneka`, `hantu`, `daftar`, `ruang` | Makhluk dan sosok |
| `pelaku`, `orang`, `warga` | Tokoh dan warga |
| `cermin`, `tanda`, `kertas`, `ponsel` | Pantulan sungguhan, tanda tangan pemain, bacaan dan HP yang dipegang |
| `gang`, `warung`, `lapak`, `kos`, `kit` | Bangunan |
| `suara`, `antarmuka`, `permainan`, `masuk`, `uji` | Bunyi, tampilan, menu dan layar muat, pintu masuk pustaka, bot penguji |

### Menguji

| Uji | Isi |
|---|---|
| `CEPAT=1 bash tools/uji.sh <folder> [nama ...]` | Bot memainkan cerita tanpa layar. Nama: `bab1` sampai `bab5`, `otak`, `kendali1`, `kendali2`, atau `t<tahap>` untuk mulai di tengah. Akhiran: `s` satu tempat saja, `g` pilihan lain, `l` lengah sampai tertangkap sekali, `h` bereaksi selambat manusia, `A` `B` `C` memilih akhir |
| `bash tools/paket.sh` | Membungkus game jadi `rilis/TitipAbsen-Windows.zip` untuk dibagikan |
| `bash tools/rekam.sh <folder> [nama ...]` | Bot yang sama sambil difoto. Awali dengan `TUGAS=1` untuk memotret hanya saat ada tugas yang dikerjakan tangan |
| `python tools/layar_hp.py <tipis.ttf> <biasa.ttf> <tebal.ttf>` | Melukis ulang layar ponsel di bab 4 |
| `bash tools/rekam_bunyi.sh <folder> [nama ...]` | Bot yang sama sambil direkam bunyinya, lalu diukur keras-pelannya |
| `bash tools/adegan.sh <folder> <nama:tahap> ...` | Memotret satu kejadian berurutan. `aksi_<id>:<tahap>` memakai satu benda lewat gerak tangannya, misalnya `aksi_pintu.gudang:12`. `sandal:12` melempar sandal ke lantai |
| `bash tools/tangan.sh <folder>` | Semua gerak tangan |
| `bash tools/foto.sh <folder>` | Bangun, lalu potret dua belas sudut gang |
| `-- --ui <folder>` | Potret semua layar antarmuka |
| `-- --ukur` | Fps di dua belas titik. `MUTU=0` sampai `2` memilih tingkat grafis; `VARIAN=1` diam di satu titik sambil mematikan sumber bayangan satu per satu |

Mode uji dibisukan, kecuali dengan `BUNYI=1`. Argumen setelah `--` diberikan ke `Godot_v4.8-stable_win64_console.exe --path game`.

---

# Versi web lama

Game web tetap ada di cabang `web-v1`, dan berkasnya belum dihapus dari cabang ini.

## Perjalanan Mahasiswa

Game web 3D tentang perjalanan mahasiswa Telkom University, di atas peta OpenStreetMap yang asli.
Ceritanya lengkap: delapan semester dari hari pertama di asrama sampai sidang tugas akhir, lalu hari wisuda sampai kredit. Setelah itu kampus bebas dijelajahi berjalan kaki atau naik motor.

Percakapan disuarakan. Nama hanya disebut bila namamu Alfan; nama lain memakai rekaman tanpa sapaan nama. Volume musik, suara tokoh, dan suara sekitar diatur di menu.

Progres tersimpan di browser setiap selesai satu misi. Bila halaman ditutup di tengah misi, misi itu diulang dari awal.

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:5178 di Chrome.

| Tombol | Fungsi |
|---|---|
| WASD atau panah | Jalan, atau gas, rem, dan belok saat naik motor |
| Shift | Lari |
| Mouse | Melihat (klik layar untuk mengunci kursor) |
| E | Ngobrol, lanjut dialog, buka HP, masuk ruangan, duduk, makan, istirahat, naik dan turun motor, menerima ijazah, melewati kredit |
| M | Peta besar |
| 1-9 | Memilih jawaban, atau potongan kode dan kalimat |
| Backspace, Enter | Membatalkan dan memeriksa susunan |
| Esc | Menu: grafis, volume, kembali ke jalan terdekat, hapus progres |

## Untuk pengembangan

| Perintah | Fungsi |
|---|---|
| `npm test` | Tes unit |
| `npx playwright test` | Tes di Chrome |
| `node tools/bench.ts sedang` | Ukur fps (`npm run dev` harus jalan, jangan sambil menjalankan hal lain) |
| `node tools/play.ts <folder> <alur...>` | Memainkan cerita lewat tombol lalu memotretnya. Alur: `bab1` sampai `bab8`, `bab6b` (misi kedua bab 6), `wisuda` (sampai kredit), `motor` (1 km ke Tanjakan), dan `sambung` (bab 3 sampai kredit tanpa henti dengan jalan pintas). Paling banyak tiga sekaligus, masing-masing ±0,5 sampai 4,5 menit |
| `node tools/foto-cerita.ts <folder> <1\|2>` | Memotret setiap adegan satu bab dengan jalan pintas (±40 detik) |
| `node tools/fetch-osm.ts && npm run map` | Memperbarui peta |
| `node tools/fetch-assets.ts` | Mengunduh ulang aset |
| `node tools/suara.ts` | Menghitung ucapan yang belum direkam dan biayanya. `--borong` merekamnya lewat Google AI Studio (berbayar, berhenti di Rp20.000); kunci `GEMINI_API_KEY` dibaca dari `.env.local` |
| `node tools/suara_dialog.mjs` | Suara tokoh Titip Absen. Menghitung kalimat yang belum direkam; `--calon` mengambil cuplikan suara Indonesia (tanpa kredit), `--contoh` merekam contoh, `--mulai` merekam semuanya lewat ElevenLabs. Kunci ditanyakan di terminal dan tidak disimpan |

Naskah tiap bab ada di `src/story/bab1.ts` sampai `bab8.ts` dan `wisuda.ts`, pertanyaan lomba dan sidang di `src/story/pertanyaan.ts`, potongan kode dan argumen di `src/story/soal.ts`, obrolan makan di `src/story/makan.ts`. Data OSM yang keliru diperbaiki di `src/map/corrections.ts`. Hasil fps ada di `docs/bench.md`, sumber aset di `CREDITS.md`.
