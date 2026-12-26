# Desain monster utuh bab 2

Tanggal: 24 Desember 2026
Status: **disetujui pemilik 24 Desember 2026**. Belum ada yang diubah di game.
Penanda: **[kamu]** = diminta pemilik. **[usulan]** = pilihan penulis, boleh dikoreksi.

![Lima pose dan sudut pandang pemain dari kolong ranjang](../../monster/sketsa-badan.jpg)

Pose mengikuti gambar acuan pemilik di [acuan-pose](../../monster/acuan-pose/) **[kamu]**. Gambar di atas dirender di Blender dari model padat, bukan dari game: belum diringankan, belum punya tulang game, dan rambutnya disusun ulang untuk tiap pose.

## Mengapa
Semua aset dirombak ke gritty PBR realism **[kamu]**. Monster sekarang buatan Tripo: rambutnya satu gumpalan mengilap, matanya hampir tidak terlihat, dan mulutnya ditambal bola hitam. Uji coba kepala baru di Godot berhasil, dan biayanya sekitar 1,1 ms per bingkai lebih berat dari monster sekarang saat dekat.

## Tujuan
- Satu monster utuh yang tahan dilihat dari jarak setengah meter di bawah senter.
- Tetap makhluk yang sama: sangat tinggi dan kurus, kulit pucat terendam air, rambut hitam basah, kain hitam robek, kabel listrik melilit, kaki berlumpur.
- Gerak yang khas untuk tiap keadaan, sehingga pemain tahu dari jauh apakah ia sedang menyisir, melihat, atau mengejar.

### Bukan tujuan
- Mengubah kesulitan: kecepatan, jarak pandang, pendengaran, dan lama tiap keadaan tetap.
- Mengubah cerita, naskah, atau urutan adegan.
- Mengganti pocong, gadis, atau tokoh lain.

### Yang membuatnya gagal
- Dari dekat masih terlihat seperti plastik atau boneka.
- Kepala atau rambut menembus kusen, dinding, atau kamera.
- Titik terberat bab 2 turun di bawah 75 fps pada mutu tertinggi.

## Pendekatan
| | Cara | Untung | Rugi |
|---|---|---|---|
| **A [usulan]** | Badan pustaka Rocketbox dirombak di Blender, disambung ke kepala baru | Kepala dan klip gerak berasal dari pustaka yang sama, jadi tulangnya cocok. Gratis, lisensi MIT, bisa dibuat ulang dari skrip | Kaki telanjang, kain, dan detail kulit harus dibuat sendiri |
| B | Kepala baru dipasang di badan Tripo | Paling cepat | Badannya tetap terlihat plastik, sambungan leher sulit, hak komersial paket gratis Tripo belum pasti |
| C | Buat ulang seluruhnya di Tripo | Sedikit kerja tangan | Memakai kredit, rambut kemungkinan menggumpal lagi, hasilnya untung-untungan |

A dipilih karena bagian tersulit, yaitu kepala, sudah terbukti, dan B serta C mengembalikan masalah yang ingin dihilangkan.

## Badan
| Bagian | Rancangan |
|---|---|
| Tinggi | Tubuhnya 2,15 m kalau diluruskan penuh, tetapi hampir selalu membungkuk. Terukur di gambar: biasa 1,88 m, melihatmu 2,03 m, menyisir 1,79 m |
| Proporsi | Lengan atas 1,32×, lengan bawah 1,5×, jari 1,38×. Ujung jari menggantung setinggi lutut. Pinggang dan anggota badan dikuruskan sampai sendinya menonjol |
| Dasar | `kaus_garis`, satu-satunya badan pria di pustaka lokal yang lengan dan betisnya telanjang. Tato, jam, dan motif tidak terbawa karena teksturnya dibuat baru |
| Kulit | Pucat keabuan, urat gelap, tulang rusuk, selangka, dan siku menonjol. Lebih basah di lekukan, lumpur kering dari betis ke bawah |
| Muka | Rambut tersibak sehingga mata keruh dan mulut yang menganga terlihat di semua pose **[kamu]**. Saat ia melihatmu, dagunya turun dan sebelah matanya tertutup rambut |
| Kaki | Bertelanjang kaki, lima jari, tendon dan mata kaki menonjol, berlumpur. Dibuat sendiri, dan bentuknya sudah jadi di model padat |
| Kain | Kain hitam basah membalut dada dan pinggang, ujungnya robek dan menggantung. Dada dan pinggul selalu tertutup |
| Kabel | Kabel hitam melilit dada dan lengan kanan, satu ujungnya terseret di lantai |
| Rambut | Lembaran helai seperti di uji coba, ujungnya dihaluskan supaya tidak patah-patah |

### Anggaran
| | Monster sekarang | Baru, paling banyak |
|---|---|---|
| Segitiga | 50.000, sama dari jauh dan dekat | 60.000 dari dekat, turun otomatis dari jauh |
| Tulang | 93 | 95 |
| Tekstur | Satu set untuk seluruh badan | 2048 untuk kepala, 2048 untuk badan, 1024 untuk kain dan kabel, 512 untuk gigi dan mata |
| Biaya GPU | patokan | Tambahan 2 ms saat dekat |

## Tulang
Nama tulang utama mengikuti monster sekarang (`Head`, `Spine01`, `L_Upperarm`, `Rahang`, dan seterusnya). Kode bab 2 mencari tulang menurut nama, jadi kepala yang mengikuti pemain, napas, kedutan, jari, dan lengan yang menjangkau langsung berjalan.

- **Rahang:** menganga di hampir semua keadaan **[kamu]**, sedikit menutup saat ia menatap, dan membuka paling lebar sampai sekitar 36 derajat saat menjerit dan menerkam. Rongga mulut, gigi, dan lidah sungguhan menggantikan bola hitam.
- **Mata:** dua tulang mata, melirik lebih dulu sebelum kepalanya menoleh.
- **Rambut:** sepuluh juntai, dua ruas tiap juntai.
- **Kain dan kabel:** empat juntai kain dan dua ruas kabel, memakai ayunan yang sama dengan rambut.
- **Muka lainnya:** tulang ekspresi bawaan pustaka dibuang.

## Gerak
Lima pose di gambar adalah pose kunci. Klip pustaka hanya dipakai untuk irama langkah, karena memiringkan klip orang biasa menghasilkan pose yang kaku.

| Gerak | Kapan | Cara dibuat | Ciri |
|---|---|---|---|
| Biasa | Berhenti dan berdiri | Pose kunci, ditambah napas dan kedutan dari kode | Punggung membungkuk, satu bahu naik, berat badan di satu kaki, lengan menggantung |
| Menyisir | Menyisir, memeriksa, mencari | Siklus dari pose kunci, irama `m_walk_slow_01` | Langkah panjang, kaki belakang diseret di ujung jari, kepala menyodok ke depan, kabel terseret |
| Melihatmu | Baru melihat pemain | Pose kunci, dicapai dalam 0,4 detik | Punggung diluruskan, dagu turun, menatap dari bawah alis, bersamaan dengan jerit yang sudah ada |
| Mengejar | Mengejar | Siklus dari pose kunci, irama `m_run_neutral` | Badan hampir mendatar, lutut belakang nyaris menyentuh lantai, satu tangan mencakar ke depan, rambut tertiup ke belakang |
| Mengintip kolong | Membuka tempat sembunyi jenis ranjang | Pose kunci | Jatuh ke tangan dan lutut, pinggul tinggi, siku mencuat, kepala nyaris menyentuh lantai dan masuk ke kolong |
| Merunduk | Kurang dari 0,8 m dari kusen, kalau kepalanya lebih tinggi dari lubang pintu | Kode | Dada dan leher turun |
| Membuka lemari atau tirai | Membuka tempat sembunyi lainnya | `m_try_door_inwards` diubah | Satu tangan menarik, kepala masuk lebih dulu |
| Menerkam | Tertangkap | Kode yang sudah ada | Tidak berubah, hanya mukanya yang baru |
| Tersentak | Keadaan `PINGSAN` | Kode yang sudah ada | Tidak ada pemicu baru |

Mengintip dibagi begini **[usulan]**: jatuh merangkak 0,45 detik, kepala masuk 0,3 detik, menatap 0,35 detik. Kalau tidak ada siapa-siapa, ia bangkit selama jeda 0,8 detik yang juga sudah ada.

Mengintip dan membuka lemari mengisi jeda 1,1 detik yang sekarang ia habiskan dengan berdiri diam. Lama jedanya tetap, jadi kesulitannya tidak berubah.

## Perubahan kode
Terbatas di `hantu.cpp` dan `hantu.h`, kecuali butir terakhir.

1. Memuat model baru lewat jalur impor Godot seperti tokoh lain, supaya ada versi ringan untuk jarak jauh dan teksturnya terkompresi.
2. Monster sekarang tetap disimpan. `MONSTER=lama` memakainya kembali, dan game juga kembali ke sana kalau berkas baru tidak ada.
3. Penggantian bahan dan bola mulut hitam hanya berlaku untuk monster lama.
4. Skala per model. Yang lama diukur dari tinggi kotaknya, yang baru dari panjang tubuhnya, karena pose istirahatnya membungkuk.
5. Panjang juntai dibaca dari tulangnya, bukan angka tetap, supaya kain dan kabel bisa memakai ayunan yang sama.
6. Empat gerak baru: melihatmu, merunduk, mengintip, dan membuka. Saat mengintip, badannya digeser supaya kepala tepat di bawah tepi ranjang.
7. **[usulan]** `pemain.cpp`: senter meredup bertahap kalau yang disorot lebih dekat dari 1,2 m. Tanpa ini, muka pucat menjadi putih polos dari dekat. Berlaku di semua bab.

`hantu.cpp`, `hantu.h`, dan beberapa berkas lain sekarang punya perubahan yang belum di-commit. Tahap 3 baru dimulai setelah perubahan itu dibereskan pemiliknya.

## Tahapan
Tiap tahap berhenti untuk dinilai pemilik.

1. **Badan diam.** Model padat di gambar diringankan, diberi tekstur, kain, dan kabel. Dinilai dari foto di proyek uji: jauh, dekat, dari kolong ranjang, dan berdampingan dengan monster sekarang.
2. **Tulang dan gerak.** Semua klip di proyek uji, ditambah ukuran fps. Dinilai dari rangkaian foto tiap gerak, disandingkan dengan gambar acuan, dan proyek uji yang bisa dibuka sendiri.
3. **Masuk bab 2.** Perubahan kode di atas.

### Hasil tahap 1 (24 Desember 2026)
![Foto tahap 1 dari proyek uji Godot](../../monster/uji-tahap-1.jpg)

Menunggu dinilai pemilik. Foto diambil di proyek uji terpisah, bukan di bab 2. Diukur di RTX 3050 Laptop, 1080p, dengan bayangan bergerak.

| | Hasil | Batas |
|---|---|---|
| Segitiga | 59.690 dari dekat, 37.452 dari jarak 5 m | 60.000 |
| Tulang | 93 | 95 |
| Tambahan GPU dibanding monster lama, jarak 0,8 m | 0,65 ms (putaran 0,69 dan 0,61) | 2 ms |
| Tambahan GPU dibanding monster lama, jarak 5 m | 0,30 ms (putaran 0,36 dan 0,24) | 2 ms |
| Kecepatan di ruang uji dengan monster memenuhi layar | 118 sampai 122 fps | |
| Selisih bentuk kulit badan ke model padat | rata-rata 0,9 sampai 1,5 mm | 8 mm |
| Tinggi pose melihatmu | 2,03 m | 2,03 m |

- Kecepatan di atas diukur di ruang kosong, bukan di bab 2. Angka bab 2 baru ada di tahap 3.
- Tulang dan lima pose diam dikerjakan di tahap ini, bukan tahap 2, karena foto dari kolong ranjang membutuhkannya. Gerak jalan, lari, dan peralihan antarpose tetap di tahap 2.
- Beda dari gambar rancangan: jari yang menumpu tidak lagi tenggelam di lantai, kaki saat merangkak diturunkan 3 cm supaya tidak melayang, kulit badan sedikit lebih gelap supaya sama dengan muka, mata lebih keruh, kuku lebih ramping dan menempel di ujung jari.
- Uji kain hanya menghitung titik yang berjarak kurang dari 3 cm dari kain. Tanpa batas itu, pose mengejar mendapat 0,51% dari batas 0,5%. Yang terhitung adalah lutut yang memang keluar dari ujung kain.
- Yang masih kasar: helai rambut di ubun-ubun dan bahu sedikit patah-patah dari jarak kurang dari 1 m, dan kabel menekuk tajam di bahu saat mengejar.
- Untuk tahap 3: tekstur kain disimpan 10 kali lebih terang dan harus dikalikan 0,1 di bahan. Rahang sudah terbuka 27 derajat di pose dasar, jadi `hantu.cpp` perlu titik nol rahang per model. `hantu.cpp` juga mengembalikan paha dan betis ke posisi diam tanpa tulang bantu `KneeShareBone`, jadi tulang itu harus ikut dimasukkan supaya lutut tidak penyok.

## Selesai bila
- Semua adegan bab 2 yang memunculkan monster sudah difoto dan tidak ada bagian yang menembus kusen, dinding, atau kamera.
- `--otak` lulus, dan bot `--uji --tahap 10` memainkan bab 2 sampai tamat dengan monster baru dan dengan `MONSTER=lama`.
- `--ukur` dengan monster di depan kamera: titik terberat paling rendah 75 fps di RTX 3050 Laptop, 1080p, mutu tertinggi.
- Tidak ada unduhan baru dan tidak ada kredit Tripo yang terpakai.
- Lisensi sumber dicatat di `CREDITS.md`.

## Risiko
| Risiko | Tindakan |
|---|---|
| Detail model padat hilang saat diringankan | Rusuk, urat, dan lipatan dipanggang ke tekstur, lalu dibandingkan dengan gambar di atas |
| Tubuh yang merangkak panjangnya sekitar 1,8 m dan bisa menembus perabot kamar | Ruang kosong di depan tiap ranjang diukur di tahap 3. Kalau kurang, arah merangkaknya diputar |
| Pose mengejar terlalu rendah sehingga hilang di balik perabot | Dinilai dari mata pemain di tahap 2, badan dinaikkan kalau perlu |
| Sambungan leher terlihat, karena kepala dan badan dari dua tokoh | Kerangka keduanya sudah diperiksa dan sama persis. Titik sambung disatukan, lalu tertutup rambut serta kain |
| Kain dan rambut menembus badan saat mengejar atau merangkak | Ayunan dibatasi sudutnya, juntai dekat paha dibuat pendek |
| Siku dan lutut mengempis saat ditekuk | Ditambah ruas di sendi, diperiksa pada pose mengintip |
| Muka terlalu jelas sehingga tidak misterius | Rambut depan bisa ditebalkan tanpa mengubah model |

## Diserahkan ke pembuat
Letak urat dan noda, bentuk robekan kain, jalur lilitan kabel, jumlah pasti segitiga dan tulang selama di bawah anggaran, dan pewaktuan kecil di tiap klip.
