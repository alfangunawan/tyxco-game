# Perjalanan Mahasiswa

Game web 3D tentang perjalanan mahasiswa Telkom University, di atas peta OpenStreetMap yang asli.
Ini tahap 3: semester 1 dan 2 sudah bisa dimainkan, dari hari pertama di asrama sampai lahirnya nama Tyxco di Warteg Danis. Setelah itu kampus bebas dijelajahi berjalan kaki atau naik motor. Semester berikutnya menyusul.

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
| E | Ngobrol, lanjut dialog, masuk ruangan, duduk, makan, istirahat, naik dan turun motor |
| M | Peta besar |
| 1-9 | Memilih jawaban, atau potongan kode saat praktikum |
| Backspace, Enter | Membatalkan dan memeriksa susunan kode |
| Esc | Menu: grafis, kembali ke jalan terdekat, hapus progres |

## Untuk pengembangan

| Perintah | Fungsi |
|---|---|
| `npm test` | Tes unit |
| `npx playwright test` | Tes di Chrome |
| `node tools/bench.ts sedang` | Ukur fps (`npm run dev` harus jalan, jangan sambil menjalankan hal lain) |
| `node tools/play.ts <folder> [bab1] [bab2] [motor]` | Memainkan bab 1, bab 2, dan perjalanan motor 1 km ke Tanjakan lewat tombol, lalu memotretnya (±3 menit) |
| `node tools/foto-cerita.ts <folder> <1\|2>` | Memotret setiap adegan satu bab dengan jalan pintas (±40 detik) |
| `node tools/fetch-osm.ts && npm run map` | Memperbarui peta |
| `node tools/fetch-assets.ts` | Mengunduh ulang aset |

Naskah tiap bab ada di `src/story/bab1.ts` dan `bab2.ts`, obrolan makan di `src/story/makan.ts`. Data OSM yang keliru diperbaiki di `src/map/corrections.ts`. Hasil fps ada di `docs/bench.md`, sumber aset di `CREDITS.md`.
