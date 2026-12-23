# Hasil uji fps

MacBook Air M2, Chrome, 1920x1080, layar 60 Hz, `node tools/bench.ts`.

| Tahap | Grafis | Rata-rata | 1% terendah |
|---|---|---|---|
| Bangunan kasar (7.217) | sedang | 60,0 | 56,2 |
| + langit dan Danau Galau berpantulan | sedang | 60,0 | 56,3 |
| + tekstur, 1.800 calon pohon, rumput, langit HDR | sedang | 59,6 | 34,9 |
| sama | tinggi | 52,9 | 22,8 |

Hasil akhir tahap 1. Titik uji Tokong Nanas sudah dipindah ke lokasi gedung yang benar, jadi tidak bisa dibandingkan langsung dengan baris di atas. Bench memutar kamera di empat titik tanpa karakter.

| Grafis | Rata-rata | 1% terendah |
|---|---|---|
| rendah | 59,9 | 50,5 |
| sedang (bawaan) | 59,8 | 45,3 |
| tinggi | 55,4 | 25,4 |

## Tahap 2

Enam titik (Tokong Nanas, Danau Galau, TULT, asrama, Rektorat, Tanjakan), 5 detik per titik setelah 2 detik pemanasan, dengan satu karakter dan motor ikut tampil. Resolusi otomatis dimatikan. Laptop memakai baterai. Angka kecil di layar 60 Hz berarti satu frame terlewat (33 ms), jadi 1% terendah mudah bergeser antara 30 dan 55.

| Grafis | Rata-rata | 1% terendah | Titik terberat (1% terendah) |
|---|---|---|---|
| rendah | 59,9 | 48,2 | TULT 29,1 |
| sedang (bawaan), laptop dingin, dua kali | 60,0 / 60,0 | 54,5 / 54,8 | Tokong Nanas 53,7 |
| sedang, tepat setelah uji tinggi | 59,8 | 42,2 | Rektorat 30,1 |
| tinggi | 56,2 | 28,2 | Tokong Nanas 22,4 |

Sebelum dirampingkan, sedang mendapat 58,0 rata-rata dan 22,3 di titik terberat. Yang diubah: pantulan danau berhenti di luar 220 m dan memakai pohon ringan, pohon rinci sampai 50 m, rumput dijarangkan di luar 20 m, bayangan lampu dan motor parkir memakai bentuk sederhana.

Unduhan awal 54,2 MB di server dev (batas 60 MB). Perabot dan tekstur warung menyusul saat didekati.

Setelah tinjauan akhir, sedang: 59,8 rata-rata, 45 di 1% terendah, titik terberat Rektorat 30,0; versi sebelumnya yang diukur berselang-seling 59,9 dan 49. Saat laptop dipakai pekerjaan lain, rata-ratanya sempat turun ke 56,6.

## Tahap 3

Delapan titik: enam titik lama ditambah `warteg-berenam` (enam orang duduk dengan hidangan di meja) dan `barisan` (delapan maba berjalan di tepi Danau Galau). Grafis sedang, laptop memakai baterai.

| Keadaan | Rata-rata | 1% terendah | Titik terberat (1% terendah) |
|---|---|---|---|
| Laptop didinginkan ±2 menit | 59,9 | 50,8 | barisan 35,5 |
| Setelah lama dipakai menguji, tiga kali | 59,0 / 59,4 / 51,1 | 21,8 / 30,0 / 19,0 | berpindah-pindah: TULT, barisan, warteg |

Tanpa batas 60 Hz, titik barisan mendapat 62,7 fps dengan barisan dan 63,6 tanpa barisan, sedangkan adegan yang sama turun ke 47,1 dalam satu menit. Jadi penurunan pada baris kedua berasal dari laptop yang melambat setelah lama bekerja, bukan dari jumlah orang. Resolusi otomatis, yang dimatikan saat bench, menurunkan resolusi pada keadaan itu.

Satu titik bisa diukur sendiri: `node tools/bench.ts sedang barisan`.

Unduhan awal 51,6 MB di server dev (batas 60 MB), menjadi 62,2 MB setelah muatan susulan.

`node tools/play.ts` memainkan bab 1 dalam 150 detik dan bab 2 dalam 44 detik, dengan percakapan dilewati cepat.

## Tahap 4

Sebelas titik: delapan titik lama ditambah `sukabirus-malam` (lampu jalan menyala), `nanas-hujan`, dan `kos-berenam` (enam orang lesehan di kamar kos, malam). Grafis sedang, laptop memakai baterai 35%, didinginkan ±2 menit, tidak ada pekerjaan lain.

| Titik | Rata-rata | 1% terendah |
|---|---|---|
| Semua | 60,0 | 54,4 |
| kos-berenam (terberat) | 59,8 | 43,6 |
| warteg-berenam | 59,8 | 44,2 |
| sukabirus-malam | 60,0 | 57,3 |
| nanas-hujan | 60,0 | 58,6 |

Saat baterai di bawah 20% tanpa pengisi daya, 1% terendahnya sempat 15 sampai 20 di titik malam dan hujan, dan Chrome sendiri mengunci 30 fps.

`node tools/play.ts` memainkan bab lewat tombol, tiga bab bersamaan, dengan percakapan dilewati cepat: bab 3 212 detik, bab 4 141, bab 5 21, bab 6 270 + 193, bab 7 208, bab 8 27.

## Tahap 5

Dua belas titik: sebelas titik lama ditambah `aula` (lorong tengah aula wisuda dengan 114 hadirin bertoga). Grafis sedang, laptop memakai pengisi daya, didinginkan ±2 menit.

| Titik | Rata-rata | 1% terendah |
|---|---|---|
| Semua | 60,0 | 51,4 |
| warteg-berenam (terberat) | 59,8 | 42,5 |
| kos-berenam | 59,8 | 42,8 |
| aula | 60,0 | 53,6 |

Pengukuran pertama memberi aula 44,2 / 8,5. Penyebabnya kode pengukur: setelah titik kamar kos, dunia luar ikut digambar di dalam aula. Permainannya sendiri tidak terkena.

Beberapa titik bisa diukur berurutan: `node tools/bench.ts sedang kos-berenam,aula`.

Frame terlama dalam 5 detik pertama menjelajah bebas: 167 ms. Unduhan awal 52,5 MB di server dev (batas 60 MB); suara, musik, tokoh baru, dan aula menyusul setelah permainan siap.

`node tools/play.ts` memainkan seluruh cerita lewat tombol dengan percakapan dilewati cepat: bab 1 145 detik, bab 2 42, bab 3 228, bab 4 131, bab 5 36, bab 6 316 + 247, bab 7 172, bab 8 44, wisuda sampai kredit 100. Alur `sambung`, dari simpanan bab 2 sampai kredit dengan jalan pintas, 123 detik.

## Suara

445 ucapan (32,3 menit) dan empat lagu dibuat lewat Google AI Studio dengan biaya Rp11.887, termasuk transkripsi ulang untuk mencocokkan setiap rekaman dengan naskahnya.
