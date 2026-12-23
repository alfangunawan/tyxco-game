# Perjalanan Mahasiswa

Game web 3D tentang perjalanan mahasiswa Telkom University, di atas peta OpenStreetMap yang asli.
Ini tahap 2: seluruh kampus bisa dijelajahi berjalan kaki atau naik motor, sampai ke Tanjakan dan Warteg Danis di Jl. Sukabirus. Cerita baru berisi pertemuan pertama dengan Ario; bab-bab lengkapnya menyusul di tahap berikutnya.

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
| E | Ngobrol, lanjut dialog, naik dan turun motor |
| M | Peta besar |
| 1, 2 | Memilih jawaban |
| Esc | Menu: grafis, kembali ke jalan terdekat |

## Untuk pengembangan

| Perintah | Fungsi |
|---|---|
| `npm test` | Tes unit |
| `npx playwright test` | Tes di Chrome |
| `node tools/bench.ts sedang` | Ukur fps (`npm run dev` harus jalan, jangan sambil menjalankan hal lain) |
| `node tools/play.ts <folder>` | Memainkan alur utama, termasuk naik motor 1 km ke Tanjakan, dan memotretnya (±3 menit) |
| `node tools/fetch-osm.ts && npm run map` | Memperbarui peta |
| `node tools/fetch-assets.ts` | Mengunduh ulang aset |

Data OSM yang keliru diperbaiki di `src/map/corrections.ts`. Hasil fps ada di `docs/bench.md`, sumber aset di `CREDITS.md`.
