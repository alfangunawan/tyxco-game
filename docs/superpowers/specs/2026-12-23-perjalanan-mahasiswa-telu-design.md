# Desain: Game Perjalanan Mahasiswa Telkom University

Tanggal: 23 Desember 2026
Status: draf, menunggu persetujuan
Penanda: **[kamu]** = diputuskan pemilik game. **[usulan]** = pilihan penulis, boleh dikoreksi.

## 1. Tujuan

Game web 3D realistis tentang seorang mahasiswa Telkom University dari hari pertama masuk sampai wisuda, di atas peta asli OpenStreetMap. **[kamu]**

Pemainnya satu orang, pemilik game sendiri. Saat tamat, ia harus merasa **senang**. **[kamu]**

Rasa senang itu dibangun dari dua hal: mengenali tempat yang sudah dilewati selama delapan semester, dan melihat circle-nya, Tyxco, berkumpul di hari wisuda. **[usulan]**

### Yang membuat game ini gagal
- Ending sedih, atau layar "game over".
- Kampus tidak bisa dikenali sebagai Tel-U.
- Tampilan low-poly atau kartun. **[kamu: harus realistis]**
- Patah-patah di laptop pemilik.

### Bukan tujuan
- Multiplayer, akun, server, atau papan skor.
- Versi HP pada rilis pertama.
- Kualitas visual setara game konsol AAA.
- Simulasi akademik yang akurat terhadap aturan kampus.

## 2. Batasan

- Berjalan di browser dengan Three.js. **[kamu]**
- Peta dari OpenStreetMap, dengan atribusi "© OpenStreetMap contributors" yang terlihat. **[kamu]**
- Perangkat acuan: MacBook Air M2, 16 GB, tanpa kipas. Target 60 fps dan minimal 30 fps di area terpadat, pada 1080p di Chrome. Resolusi render turun otomatis bila berat. **[usulan]**
- Muatan awal sampai bisa bermain maksimal 60 MB; sisanya dimuat sambil jalan. **[usulan]**
- Aset pihak ketiga harus berlisensi gratis yang mengizinkan pemakaian ini. Nama, sumber, ukuran, dan lisensinya diajukan ke pemilik sebelum diunduh, lalu dicatat di berkas kredit.
- Tidak memakai logo resmi kampus. Merek waralaba di peta tidak ditampilkan. Nama Warteg Danis dan Tanjakan boleh muncul karena bagian dari cerita pemilik. **[usulan]**
- Dijalankan lokal di laptop pemilik sebagai berkas statis. Tidak diunggah ke internet, tetapi hanya memakai aset yang lisensinya mengizinkan distribusi ulang agar bisa diunggah kelak. **[usulan]**

## 3. Pendekatan

| | Isi | Kompromi |
|---|---|---|
| A | Seluruh area berdetail sama | ±5.500 bangunan berfasad otomatis; gedung ikonik jadi generik; paling berat |
| **B (dipilih)** | Dunia terbuka: inti kampus detail, sekitarnya sederhana | Luar kampus kurang mirip aslinya |
| C | Peta sebagai menu, adegan terpisah tiap semester | Rasa berkeliling kampus hilang |

B dipilih pemilik **[kamu]** karena ending bergantung pada tempat yang dikenali.

## 4. Dunia

### Data
Area: lintang -6.985 sampai -6.965, bujur 107.622 sampai 107.640. Data diambil sekali dari OSM, diolah saat build, dan disimpan di dalam game. Game tidak memanggil server OSM ketika dimainkan.

Batas selatan dilebihkan sekitar 300 m dari area yang diperiksa supaya ujung dunia tidak terlihat dari Jl. Sukabirus. **[usulan]**

Hasil pemeriksaan (area awal, sampai lintang -6.982): 5.531 bangunan, 52 di antaranya punya data tinggi. Jalan, jalur pejalan kaki, dan danau tersedia. Interior, fasad, dan pepohonan tidak bisa diandalkan dari OSM. Medan dibuat datar, kecuali landaian kecil dari jalan ke teras parkir Tanjakan. **[usulan]**

### Tingkat detail
1. **Dimodelkan khusus:** TULT (20 lantai), Gedung Tokong Nanas (10 lantai), Gedung Bangkit (Rektorat), Danau Galau, asrama putra (satu model dipakai berulang), Telkom University Convention Hall (tempat wisuda), Warteg Danis, dan Tanjakan.
2. **Kampus lainnya:** bentuk denah OSM, fasad otomatis bertekstur realistis, papan nama gedung.
3. **Luar kampus:** denah OSM dengan fasad sederhana. Tinggi yang tidak tercatat diperkirakan 1-3 lantai menurut jenis dan luas bangunan.

Model khusus dibuat lewat kode dari denah OSM dan foto referensi. Blender tidak terpasang dan tidak diwajibkan. Pemilik diminta mengirim foto; bila tidak ada, dipakai foto publik sebagai acuan bentuk saja, tidak disalin menjadi tekstur.

### Tampilan
Material PBR, pencahayaan langit HDR, bayangan matahari, pantulan air danau, pepohonan dan rumput, siang-sore-malam, serta hujan. Waktu dan cuaca ditentukan oleh misi, tidak berjalan sendiri. **[usulan]**

Karakter memakai model manusia berproporsi realistis dengan animasi diam, jalan, lari, duduk, dan ngobrol. Wajah dibuat wajar tetapi tidak meniru orang sungguhan. Dialog tidak memakai sinkron bibir.

### Interior
Empat ruang: kamar (asrama dan kos memakai tata letak berbeda), ruang kelas/lab, ruang sidang, dan aula wisuda. Gedung lain tidak bisa dimasuki. Warteg Danis dan Tanjakan bisa dimasuki langsung dari jalan tanpa layar muat, dengan tempat duduk untuk enam orang. **[usulan]**

## 5. Tokoh

Pemain memakai nama bawaan **Alfan** dan bisa menggantinya di awal. **[usulan: Alfan dianggap pemilik]** Jenis kelamin karakter laki-laki, jurusan S1 Sistem Informasi, keduanya tetap. **[usulan]**

Circle **Tyxco**: Alfan, Ario, Danis, Zharif, Alifio, Fadhlan. **[kamu]** Bila pemain mengganti namanya, nama Alfan tidak muncul sebagai NPC. Nama lain tetap.

Sifat berikut sepenuhnya fiksi **[usulan]**:

| Nama | Sifat | Peran di cerita |
|---|---|---|
| Ario | Paling ramai, tukang ajak | Teman pertama, dikenal saat PKKMB |
| Danis | Santai, selalu lapar | Dalang agenda makan; namanya kebetulan sama dengan warteg, jadi lelucon berulang |
| Zharif | Paling rajin | Penyelamat tugas dan praktikum |
| Alifio | Kreatif, jago desain | Partner lomba |
| Fadhlan | Pendiam, bijak | Tempat curhat saat TA macet |

Tempat makan rutin mereka **[kamu]**:

| Nama di game | Tempat asli | Koordinat (dari plus code) | Bangunan OSM |
|---|---|---|---|
| Tanjakan | Warung Salsabilla Al-Arief, Jl. Sukabirus F48 | -6.97956, 107.63044 (2JCJ+55) | way 409445351, jarak ±3 m |
| Warteg Danis | Warteg Sukabirus, Jl. Sukabirus | -6.97956, 107.62906 (2JCH+5J) | way 405081607, jarak <1 m |

Keduanya berjarak sekitar 150 m. Pencocokan bangunan berdasarkan titik terdekat dan diperiksa ulang saat dimodelkan. Koordinat disimpan di satu berkas konfigurasi.

Ciri dari tangkapan layar pemilik:
- **Tanjakan:** satu lantai; teras parkir motor beratap seng miring di depan; pilar dan pagar kuning-hitam; dinding dan teralis merah-kuning; spanduk menu merah melintang. Di dalam: dinding kuning-merah, meja panjang hijau, lantai keramik terang, meja kasir merah.
- **Warteg Danis:** bangunan satu lantai beratap genteng tanah liat dan seng; dinding krem dan kusen hijau; papan putih bertulisan merah; bersebelahan dengan warung kelontong; berada di pertigaan. Di dalam: etalase kaca berisi lauk, meja putih, bangku kayu panjang.
- **Suasana Jl. Sukabirus:** jalan sempit, kabel listrik semrawut, motor parkir, tiang beton.

Papan nama di game memakai "Tanjakan" dan "Warteg Danis", bukan nama usaha aslinya. Gambar Google hanya acuan bentuk dan warna, tidak dijadikan tekstur. Orang, pelat nomor, dan nomor telepon di gambar tidak dibawa ke game.

## 6. Alur

Delapan bab, total sekitar 45 menit. Setiap bab berisi 1-2 misi, satu keputusan, dan satu momen kumpul Tyxco. Semua cerita fiksi. **[kamu: fiktif]**

| Bab | Kejadian | Lokasi utama | Mini-game |
|---|---|---|---|
| 1 | Masuk asrama, PKKMB, kenal Ario lalu yang lain | Asrama, Danau Galau, Tokong Nanas | Kejar barisan PKKMB |
| 2 | Kuliah dan praktikum; nama Tyxco lahir di Warteg Danis | Tokong Nanas, Warteg Danis | Praktikum: susun potongan kode |
| 3 | Pindah ke kos, ikut UKM | Kos, Student Center | Angkut barang naik motor |
| 4 | Pilih asisten lab atau panitia acara | TULT atau Student Center | Kejar kelas sebelum pintu ditutup |
| 5 | Lomba bersama Alifio dan Zharif | TULT | Presentasi: pilih jawaban tepat waktu |
| 6 | Magang; Tyxco mulai jarang kumpul, lalu reuni di Tanjakan | Bandung Techno Park, Tanjakan | Antar berkas naik motor |
| 7 | Proposal TA macet, curhat dengan Fadhlan | Danau Galau malam, kos | Susun argumen TA |
| 8 | Sidang, lalu wisuda | Ruang sidang, Convention Hall | Sidang: jawab penguji |

### Aturan main
- Jalan kaki, lari, dan naik motor (terbuka mulai bab 3) dengan kamera orang ketiga.
- Empat status: IPK, energi, uang, relasi. Status membuka pilihan dialog dan mewarnai ending. Energi habis berarti jalan lebih pelan sampai makan atau istirahat.
- Makan bersama di Tanjakan atau Warteg Danis memulihkan energi, menaikkan relasi, mengurangi uang, dan memunculkan obrolan singkat baru di setiap bab.
- Mini-game yang gagal tetap melanjutkan cerita, dengan hasil dan dialog berbeda. Pemain selalu boleh mengulang. Uang tidak pernah menghalangi misi.
- Antarbab ada transisi waktu singkat. Progres tersimpan otomatis di browser setiap misi selesai.

## 7. Ending

Semua pemain lulus dan wisuda. Adegannya selalu memuat:
1. Nama pemain dipanggil dan toga dipasang.
2. Enam anggota Tyxco berfoto di Danau Galau.
3. Putaran kenangan: 8 potret layar yang diambil otomatis selama permainan, satu dari tiap bab.
4. Makan terakhir di Warteg Danis, lalu kredit.

Setelah kredit, kampus bisa dijelajahi bebas.

Pilihan menentukan julukan dan variasi dialog, dengan urutan pemeriksaan ini **[usulan]**:
- **Cumlaude:** IPK 3,51 ke atas.
- **Founder:** menang lomba di bab 5.
- **Aktivis:** memilih panitia di bab 4 dan relasi tinggi.
- **Pejuang:** selain itu. TA-nya sempat molor, dan anggota Tyxco yang selesai lebih dulu menunggu supaya bisa wisuda bareng.

Di semua ending keenamnya wisuda pada hari yang sama dan memakai toga. Tidak ada semester tambahan yang dimainkan.

## 8. Antarmuka

Semua teks berbahasa Indonesia santai. Percakapan dibacakan dengan suara buatan Google AI Studio, begitu pula musiknya; keduanya dibuat sekali di laptop dan disimpan sebagai berkas. **[kamu, 24 Desember 2026]** Suara lingkungan berlisensi gratis.

```
┌──────────────────────────────────────────────┐
│ Semester 2                         [minimap] │
│ > Makan bareng di Warteg Danis               │
│                                              │
│                 (dunia 3D)                   │
│                                              │
│ IPK 3.42  Energi ▓▓▓░  Rp85rb  Relasi ▓▓░    │
│                    © OpenStreetMap contributors│
└──────────────────────────────────────────────┘
```

Kontrol: WASD jalan, Shift lari, mouse kamera, E interaksi, M peta, Esc jeda. Menu jeda berisi pengaturan grafis (Rendah, Sedang, Tinggi), suara, dan hapus progres.

## 9. Kondisi gagal

- WebGL tidak tersedia: tampilkan pesan jelas, bukan layar kosong.
- Aset gagal dimuat: coba lagi, lalu pakai pengganti sederhana supaya cerita tetap jalan.
- Data simpanan rusak: tawarkan mulai baru tanpa membuat game macet.
- Pemain tersangkut: tombol "kembali ke jalan terdekat" di menu jeda.

## 10. Urutan pengerjaan

1. **Potongan pertama:** Danau Galau, Tokong Nanas, dan jalan di sekitarnya; karakter bisa berjalan; perkenalan Ario dengan dialog sederhana; siang dan sore. Sertakan uji beban dengan seluruh ±5.500 bangunan berbentuk kasar, supaya target fps terbukti sejak awal. Pemilik menilai tampilan dan kelancaran. **Pekerjaan berhenti di sini sampai ia setuju.**
2. Seluruh kampus dan area sekitar, motor, minimap.
3. Sistem misi, dialog, status, simpan; bab 1-2 lengkap, termasuk interior kamar asrama dan kelas/lab.
4. Bab 3-8 dan semua mini-game, termasuk interior kos dan ruang sidang.
5. Ending dengan aula wisuda, suara, dan penghalusan performa.

## 11. Pengujian

- Uji otomatis untuk pengolahan peta, aturan status, alur misi, penentuan ending, dan simpan/muat.
- Uji yang memastikan setiap kombinasi pilihan mencapai wisuda.
- Pemeriksaan tampilan dan fps di browser pada setiap tahap.

## 12. Diserahkan ke pembuat

Susunan kode, alat build, pustaka fisika, teknik optimasi, naskah dialog, angka keseimbangan status, dan pilihan aset (tetap dengan izin unduh).
