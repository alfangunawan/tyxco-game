# Titip Absen

Game horor misteri orang pertama tentang mahasiswa Telkom University, ditulis dengan C++ (Godot 4.8, GDExtension).
Naya hilang empat puluh hari lalu, tetapi absennya tetap terisi setiap pukul 23.17. Malam ini Raka mencari siapa yang mengisinya.
Cerita, tokoh, dan kejadian di sini rekaan.

Yang sudah bisa dimainkan: bab 1 (gang Sukabirus di malam pasar) dan bab 2 (Kos Putri Seruni). Bab 3 sampai 5 baru berupa rancangan di `docs/superpowers/specs`.
Makhluk di bab 2 dibuat di Tripo dan dibaca dari `game/aset/monster/monster.glb`. Berkas itu tidak ikut git; kalau tidak ada, game memakai model sementara. Rahang dan rambutnya diberi tulang oleh `tools/blender/hidupkan.py`. Cara membuat dan menggantinya ada di `docs/monster/PROMPT-TRIPO.md`.
**Berkas berakhiran `SPOILER` membuka seluruh jalan cerita.**

## Menjalankan

Klik dua kali `Main.bat`. Butuh kartu grafis yang mendukung Direct3D 12.

| Tombol | Fungsi |
|---|---|
| WASD, Shift, mouse | Jalan, lari, melihat |
| E | Bicara, melanjutkan percakapan, memeriksa benda |
| Q, lalu klik | Mengangkat HP, lalu memotret bukti |
| Tab | HP: tujuan, pesan, bukti |
| F | Senter |
| Ctrl | Mengendap, hampir tanpa bunyi |
| Spasi | Menahan napas saat bersembunyi |
| X atau klik kanan | Melempar sandal sebagai pancingan (bab 2) |
| G | Mengisap garpit. Dijual di warung Bu Euis dan di kotak kejujuran kos |
| Esc | Jeda dan pengaturan |
| F11 | Layar penuh |

## Membangun

Aset dan alat tidak ikut di repo.

```bash
python tools/ambil_aset.py      # unduh aset, hampir 1 GB
python tools/siapkan_aset.py    # ubah ke bentuk yang dibaca game
python tools/bunyi_bab2.py      # musik dan bunyi bab 2
python tools/bunyi_luar.py <folder wav> <folder ogg>   # variasi bunyi horor, paketnya ada di CREDITS.md
bash tools/bangun.sh            # kompilasi C++ ke game/bin
```

Pocong dan tangan pemain dibuat skrip di `tools/blender`, dan muka pocong oleh `tools/muka_pocong.py`. Cara memanggilnya ada di baris pertama tiap skrip. Setelah menambah tekstur, jalankan Godot sekali dengan `--headless --path game --import`.

### Suara dialog

Tanpa berkas suara, game tetap jalan dengan teks saja.

```bash
node tools/suara_dialog.mjs --mulai
```

Alat ini meminta kunci API Gemini di terminal (tidak ditampilkan, tidak disimpan), merekam satu contoh per tokoh, lalu bertanya sebelum merekam sisanya. Berhenti sendiri pada Rp10.000, dan yang sudah jadi tidak direkam ulang. Tanpa pilihan, ia hanya menghitung jumlah dan perkiraan biaya. Kunci juga bisa ditaruh di `.env.local` sebagai `GEMINI_API_KEY`.

Hasilnya ada di `game/aset/dialog`. Kalimat yang diubah di kode otomatis direkam lagi pada `--buat` berikutnya.

Alat (Godot 4.8, godot-cpp, w64devkit) ditaruh di `.tools/`.

| Uji | Isi |
|---|---|
| `bash tools/foto.sh <folder>` | Bangun, lalu potret dua belas sudut |
| `-- --uji <folder>` | Bot memainkan bab 1 sampai tamat |
| `-- --uji <folder> --tahap 10` | Bot memainkan bab 2 sampai tamat. `DAMAI=1` mematikan makhluknya saat teka-teki listrik |
| `-- --kendali` | Tombol dan mouse lewat jalur masukan asli. Dengan `--tahap 12`: tombol bab 2 |
| `-- --ui <folder>` | Potret semua layar antarmuka |
| `bash tools/adegan.sh <folder> <nama:tahap> ...` | Memotret satu kejadian berurutan. Bab 2: `monster`, `sentuh`, `kejar`, `pocong`, `bak` (tahap 12), `seberang` (10), `depan` (15). Bab 1: `gang`, `sekilas`, `hening` (1), `gadis` (4) |
| `-- --ukur` | Fps di dua belas titik |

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

Naskah tiap bab ada di `src/story/bab1.ts` sampai `bab8.ts` dan `wisuda.ts`, pertanyaan lomba dan sidang di `src/story/pertanyaan.ts`, potongan kode dan argumen di `src/story/soal.ts`, obrolan makan di `src/story/makan.ts`. Data OSM yang keliru diperbaiki di `src/map/corrections.ts`. Hasil fps ada di `docs/bench.md`, sumber aset di `CREDITS.md`.
