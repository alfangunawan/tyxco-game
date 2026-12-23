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
