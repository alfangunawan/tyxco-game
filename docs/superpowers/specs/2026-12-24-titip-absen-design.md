# Desain: TITIP ABSEN

> **Perubahan setelah uji main pertama:** kamera menjadi orang pertama, twist ditulis ulang, makhluk menangkap pemain lewat sentuhan di keadaan apa pun, ada hantu tambahan (pocong dan gadis), dan dialog bisa bersuara. Bila berbeda dengan isi di bawah, yang ini yang berlaku. Cerita terbaru hanya ada di berkas SPOILER.

Tanggal: 24 Desember 2026
Status: arah disetujui pemilik (Godot + C++, rancangan, unduhan, gang Sukabirus lebih dulu)
Penanda: **[kamu]** = diminta pemilik. **[usulan]** = pilihan penulis, boleh dikoreksi.
Isi twist dipisah ke `2026-12-24-titip-absen-SPOILER.md` supaya pemilik tetap kaget saat bermain.

## Tujuan
Game horor misteri orang ketiga, C++, tentang mahasiswa Telkom University, dengan plot twist. **[kamu]**
Grafis realistis bernuansa seperti gambar referensi: jalan basah, lampu hangat, dunia padat dan hidup. **[kamu]**
Memperbaiki keluhan utama versi web: peta terlalu besar, NPC dan interaksi hampir tidak ada. **[kamu]**

### Yang membuatnya gagal
- Jalanan kosong tanpa alasan cerita.
- Tampilan datar siang bolong, low-poly, atau kartun.
- Patah-patah di RTX 3050 Laptop 4 GB. Target 60 fps, minimal 30, pada 1080p.
- Horor yang hanya mengandalkan kaget. Rasa ganjil harus dibangun lebih dulu.

### Bukan tujuan
Multiplayer, dunia terbuka, kemiripan lokasi dengan peta asli, versi HP.

## Batasan
- Semua logika dan pembangunan dunia ditulis dalam C++ (GDExtension) di atas Godot 4.8. Tanpa GDScript.
- C: hampir penuh, jadi alat, cache, dan simpanan editor berada di D: (`.tools/`, tidak masuk git).
- Aset hanya CC0/MIT atau buatan sendiri, dicatat di `CREDITS.md`.
- Semua tokoh fiktif. Nama teman pemilik tidak dipakai. Layar awal memuat pernyataan bahwa kejadian dan tokohnya rekaan.
- Kampus disebut, tetapi logo resmi tidak dipakai.

## Pendekatan yang dipertimbangkan
| | Kelebihan | Kompromi |
|---|---|---|
| **Godot 4.8 + C++ (dipilih pemilik)** | Kabut volumetrik, SSR, SSAO, lampu berkluster sudah ada | Engine bukan buatan sendiri |
| Engine C++ sendiri | 100% kode sendiri | Grafis lebih sederhana, jauh lebih lama |
| Unreal Engine 5 | Potensi visual tertinggi | Tidak muat di disk, berat untuk 4 GB VRAM |

## Premis
Naya hilang 40 hari lalu, tetapi absennya masih "Hadir" setiap hari. Raka, sahabatnya, kembali ke kampus pada malam ke-40 untuk mencari siapa yang mengisinya.

| Bab | Tempat | Isi |
|---|---|---|
| 1. Pasar Malam | Gang Sukabirus, Warteg Danis, Tanjakan | Bertanya soal Naya di gang yang ramai, lalu listrik padam |
| 2. Kamar 13 | Kos Naya | Mencari rekap absen |
| 3. Danau Galau | Danau berkabut | Lampu-lampu di seberang air |
| 4. Tokong Nanas | Ruang kelas | Absen dipanggil. Jangan menjawab. |
| 5. TULT | Lobi, tangga, lantai 13 | Jawaban, dan pilihan terakhir (dua ending) |

## Peta
±200 × 200 m. Potongan pertama:

```
   utara            [gerbang kos]
                        |
              pasar malam + pohon besar
  [Warteg Danis]________|___________         [TANJAKAN] (atas, +4 m)
  gapura ====== Jl. Sukabirus ============== menanjak ===>
  (TULT &      ruko: fotokopi, konter,  \ laundry, kelontong
  Tokong Nanas      gang kecil (jalan memutar, tempat sembunyi)
  di kejauhan)
```

Bentuk TULT, Tokong Nanas, Warteg Danis, dan Tanjakan dipertahankan dari versi web. **[kamu]**

## Tampilan
- Setelah hujan: aspal basah, genangan memantulkan lampu, kabut tipis. **[usulan]**
- Lampu hangat ±2.700 K melawan malam biru. Merah pekat disimpan untuk ancaman, kecuali warna khas Tanjakan. **[usulan]**
- Kabel listrik semrawut, atap seng, spanduk, jemuran, motor parkir, pot tanaman, etalase berisi.
- Kamera di belakang bahu, sudut pandang 60 derajat, gerak halus.

## Kehidupan
- ±50 orang: penjual melayani, pembeli berpindah lapak, orang makan, nongkrong, main HP, jalan kaki, motor lewat.
- Kucing, asap sate, suara warung, musik jauh, gumam orang.
- Orang menoleh, menyingkir, dan punya celetukan sendiri.

## Aturan main
- WASD jalan, Shift lari, mouse kamera, E interaksi, F senter, Q foto dengan HP, Tab HP (tujuan, chat, bukti), Esc jeda.
- Menyelidiki dan memotret bukti membuka pilihan percakapan.
- Saat listrik padam, sosok berlampu putih menyisir gang dan memanggil. Terlihat terlalu lama berarti layar memutih dan bab diulang dari titik aman. Bersembunyi di balik lapak atau di gang kecil. Senter menarik perhatiannya.
- Progres tersimpan di titik aman.

## Urutan kerja
1. **Potongan pertama:** bab 1 lengkap di gang Sukabirus. Berhenti di sini sampai pemilik menilai tampilan dan suasananya.
2. Bab 2 dan 3 (kos, danau).
3. Bab 4 dan 5, ending, ekspor `.exe`.

## Pengujian
- Mode uji di C++ (`--uji`): bot memainkan bab 1 dari awal sampai akhir, gagal bila ada langkah yang macet.
- Mode foto (`--foto`) dan mode ukur fps (`--ukur`) di titik tetap.

## Diserahkan ke pembuat
Susunan kode, naskah, angka keseimbangan, pemilihan aset gratis, teknik optimasi.
