# Desain bab 2: KAMAR 13

> Naskah dan kamera bab ini sudah berubah setelah uji main pertama. Lihat catatan di rancangan utama.

Tanggal: 24 Desember 2026
Penanda: **[kamu]** = diminta pemilik. **[usulan]** = pilihan penulis, boleh dikoreksi.
Isi twist ada di `2026-12-24-titip-absen-SPOILER.md`.

## Tujuan
- Banyak mekanik. **[kamu]**
- Hantu yang intens, dan bagian dikejar olehnya. Modelnya dibuat pemilik di Tripo AI. **[kamu]**
- Beberapa plot twist besar. **[kamu]**
- Rokok garpit yang bisa dibeli. **[kamu]**
- Tegang juga lewat ambience, musik, dan efek suara. **[kamu]**

### Yang membuatnya gagal
- Hantu cuma muncul lalu hilang tanpa akibat.
- Kejaran yang tidak adil: buntu, atau tertangkap tanpa sempat bereaksi.
- Suara keras terus sampai tidak ada bedanya. Sunyi adalah alat utama.

## Tempat
Kos Putri Seruni: tiga lantai, lorong melingkar mengelilingi lubang cahaya tempat hujan turun. Makhluk di seberang lubang bisa terlihat dari jauh. Tangga servis timur terkunci sampai kejaran, jadi tangga barat satu-satunya jalan. Karena itu patrolinya menyingkir dari tangga selama pemain ada di sana.

## Mekanik
| Mekanik | Tombol | Imbalan | Akibat |
|---|---|---|---|
| Bersembunyi di lemari dan kolong ranjang | E | Aman | Dibuka bila ia melihatmu masuk, atau bila tempat itu sudah dua kali menyelamatkanmu darinya |
| Menahan napas | Spasi | Tidak terdengar | Habis dalam 6 detik |
| Mengendap | Ctrl | Hampir tanpa bunyi | Lambat |
| Lari | Shift | Lebih cepat darinya | Tenaga habis, bunyi terdengar satu lantai |
| Melempar sandal | X atau klik kanan | Memancingnya ke tempat lain | Jumlah terbatas |
| Kamera HP | Q | Melihat yang tidak tampak oleh mata | Jalan melambat |
| Lampu kilat | klik saat kamera naik | Menghentikannya 3,4 detik, makin singkat tiap dipakai (paling sedikit 1,2) | Isi ulang 14 detik. Pulih setelah tertangkap |
| Menutup pintu | E | Menahannya sebentar | Bunyi |
| Garpit | G | Rasa takut turun, tangan tenang | Baunya memancing dia |
| Panggilan nama | E atau diam | | Kalau dijawab, dia datang |
| Teka-teki | E | Kunci, kode laci, sekring | |
| Rasa takut | | | Penglihatan rusak, napas berbunyi |

Rokok: merek rekaan "GARPIT", bungkus memuat peringatan kesehatan, tokohnya mahasiswa dewasa. Dijual ketengan atau sebungkus di Warung Bu Euis (bab 1) dan di kotak kejujuran kos (bab 2). **[usulan]**

## Hantu
Empat keadaan: menyisir, memeriksa bunyi, mencari, mengejar. Bergerak lewat peta simpul yang sama dengan pemain, termasuk tangga. Melihat dengan kerucut pandang dan garis lurus, mendengar menurut keras bunyi. Bila `game/aset/monster/monster.glb` belum ada, dipakai pengganti dari pustaka tokoh yang dipanjangkan.

## Suara
Disintesis sendiri di `tools/siapkan_aset.py`. Musik berlapis: sepi, intai, kejar, kotak musik. Lapisan mengikuti jarak dan keadaan hantu. Gema ruang untuk kos, teredam saat bersembunyi. Kejadian acak di sekitar pemain: langkah di lantai atas, ketukan, kursi terseret, bisikan. Beberapa adegan sengaja hening total.

## Alur
1. Lobi, pintu menutup sendiri. 2. Lantai tiga: nomor kamar melompati 13. 3. Kamar 13 dan persembunyian pertama. 4. Mencari kunci, sekring, dan panel sambil dihindari. 5. Listrik menyala, laptop. 6. Kejaran dari lantai tiga ke lobi. 7. Foto terakhir. 8. Di luar gerbang.

## Pengujian
Bot `--uji 10` memainkan bab 2 sampai tamat, termasuk bersembunyi, melempar, dan kejaran. `--uji` tetap memainkan bab 1.
