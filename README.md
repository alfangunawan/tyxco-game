# Perjalanan Mahasiswa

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
