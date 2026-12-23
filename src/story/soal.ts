import type { Soal } from '../games/susun.ts'

/** Potongan kode praktikum. Sengaja teracak; lekuk di awal baris adalah bagian dari kodenya. */
export const SOAL: Soal[] = [
  {
    tujuan: 'Tampilkan rata-rata dari daftar nilai.',
    potongan: ['    total = total + n', 'print(total / len(nilai))', 'total = 0', 'for n in nilai:', 'nilai = [80, 75, 90]'],
    urutan: [[4, 2, 3, 0, 1], [2, 4, 3, 0, 1]],
  },
  {
    tujuan: 'Tampilkan nilai terbesar dari daftar nilai.',
    potongan: ['    if n > besar:', 'nilai = [80, 75, 90]', 'print(besar)', 'for n in nilai:', '        besar = n', 'besar = nilai[0]'],
    urutan: [[1, 5, 3, 0, 4, 2]],
  },
  {
    tujuan: 'Sapa pengguna bila sandinya cocok, dan beri tahu bila salah.',
    potongan: ['else:', '    print("Selamat datang")', 'sandi = input("Sandi: ")', '    print("Sandi salah")', 'benar = "tujuh"', 'if sandi == benar:'],
    urutan: [[2, 4, 5, 1, 0, 3], [4, 2, 5, 1, 0, 3]],
  },
]

/** Alasan tugas akhir: masalah, bukti, cara, lalu manfaat. Kartu kelima terdengar pintar, tetapi tidak membuktikan apa-apa. */
export const ARGUMEN: Soal[] = [
  {
    tujuan: 'Kenapa antrean warung layak diteliti?',
    potongan: [
      'Karena itu, aplikasi ini menunjukkan warung mana yang sedang sepi.',
      'Istirahat siang cuma satu jam, dan banyak yang habis buat ngantre.',
      'Lagi pula, semua orang pasti pernah lapar.',
      'Hasilnya, jam makan siang balik lagi jadi jam makan.',
      'Buktinya, di catatan dua minggu, antrean jam dua belas rata-rata sembilan belas menit.',
    ],
    urutan: [[1, 4, 0, 3]], pengecoh: [2],
  },
  {
    tujuan: 'Kenapa datanya bisa dipercaya?',
    potongan: [
      'Datanya pasti benar, soalnya tabelnya rapi sekali.',
      'Sekarang selisihnya paling banyak satu menit, jadi angkanya aman dipakai.',
      'Kalau catatannya ngawur, orang malah diarahkan ke warung yang penuh.',
      'Makanya, sejak itu tiap antrean dicatat dua orang, lalu dicocokkan.',
      'Itu sempat terjadi: di hari ketiga, dua catatan warung yang sama beda sepuluh menit.',
    ],
    urutan: [[2, 4, 3, 1]], pengecoh: [0],
  },
  {
    tujuan: 'Kenapa warungnya ikut untung?',
    potongan: [
      'Akhirnya warung ramai lebih lama, dan yang masak sempat duduk.',
      'Di catatan kami, delapan dari dua belas warung cuma penuh di jam dua belas.',
      'Jadi aplikasinya menunjukkan jam sepi, supaya pembeli terbagi.',
      'Warung kecil kewalahan di jam ramai, lalu kosong sesudahnya.',
      'Siapa juga yang nolak aplikasi gratis.',
    ],
    urutan: [[3, 1, 2, 0]], pengecoh: [4],
  },
]
