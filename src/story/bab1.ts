import type { Script } from './dialogue.ts'
import type { CastId, Chapter } from './story.ts'

/** Pertemuan pertama di tepi Danau Galau. */
const ario: Script = {
  mulai: { who: 'Ario', text: 'Woi, telat! Barisannya udah bubar, tinggal aku yang masih berdiri di sini.', when: { key: 'telat', is: 'ya' }, next: 'sapa' },
  sapa: { who: 'Ario', text: 'Kamu maba juga kan? Mukamu muka orang nyasar soalnya.', next: 'kenalan' },
  kenalan: { who: '{nama}', text: 'Kelihatan banget ya? Aku {nama}, anak Sistem Informasi.', tanpa: 'Kelihatan banget ya? Aku anak Sistem Informasi.', next: 'sama' },
  sama: { who: 'Ario', text: 'Lah, sama dong! Aku Ario. Fix, {nama}, mulai sekarang kita satu tim.', next: 'danau' },
  danau: {
    who: 'Ario', text: 'Tahu nggak, danau ini namanya Danau Galau. Baru hari pertama PKKMB, masa udah galau?',
    choices: [{ text: 'Belum galau, baru lapar.', next: 'lapar' }, { text: 'Galau dikit. Belum kenal siapa-siapa.', next: 'galau' }],
  },
  lapar: { who: 'Ario', text: 'Nah, ini baru jawaban mahasiswa! Tenang, urusan makan nanti kita jelajahi bareng.', next: 'ajak' },
  galau: { who: 'Ario', text: 'Sekarang udah kenal satu. Yang paling ganteng lagi. Aman, kan?', next: 'ajak' },
  ajak: { who: 'Ario', text: 'Eh, lihat gedung di seberang danau itu? Yang ada kaca birunya. Itu Tokong Nanas, sepuluh lantai.', next: 'kuliah' },
  kuliah: { who: '{nama}', text: 'Kita bakal kuliah di situ?', next: 'yuk' },
  yuk: { who: 'Ario', text: 'Iya! Kelompok kita juga ngumpul di depannya. Yuk, sebelum dicariin.' },
}

const kelompok: Script = {
  mulai: { who: 'Ario', text: 'Nah, ini kelompok tujuh! Semua, ini {nama}. {nama}, ini semua.', tanpa: 'Nah, ini kelompok tujuh! Semua, kenalin, ini temanku. Dan ini semuanya.', next: 'danis' },
  danis: { who: 'Danis', text: 'Danis. Ini acaranya sampai jam berapa? Aku udah lapar dari tadi.', next: 'zharif' },
  zharif: { who: 'Zharif', text: 'Zharif. Makan siang jam dua belas, masih dua jam dua belas menit lagi. Jadwalnya udah kucatat.', next: 'alifio' },
  alifio: { who: 'Alifio', text: 'Aku Alifio. Lagi bikin logo kelompok nih. Angka tujuh, tapi ada mukanya.', next: 'fadhlan' },
  fadhlan: { who: 'Fadhlan', text: '(mengangguk)', next: 'mirip' },
  mirip: { who: 'Ario', text: 'Itu Fadhlan, irit ngomong. Eh, kok muka di logonya kayak Danis?', next: 'lucu' },
  lucu: { who: 'Fadhlan', text: 'Soalnya kelihatan lapar.', laugh: true, next: 'tanya' },
  tanya: {
    who: 'Zharif', text: 'Oke, serius dulu. Kita butuh ketua, dan tugas pertama dikumpul sore ini. {nama}, kamu ambil yang mana?',
    choices: [
      { text: 'Aku jadi ketua, biar semua jalan.', next: 'ketua', effect: { relasi: 12, energi: -10 }, remember: ['peran', 'ketua'] },
      { text: 'Aku bantu Zharif nyusun tugas.', next: 'tugas', effect: { nilai: 0.25 }, remember: ['peran', 'tugas'] },
    ],
  },
  ketua: { who: 'Ario', text: 'Siap, Ketua! Perintah pertama jangan yang capek-capek, ya.', next: 'akhir' },
  tugas: { who: 'Zharif', text: 'Akhirnya ada yang mau. Kita bagi dua, sejam juga kelar.', next: 'akhir' },
  akhir: { who: 'Danis', text: 'Terus makannya kapan?', laugh: true },
}

const sore: Script = {
  mulai: { who: 'Ario', text: 'Hari pertama beres. Kakiku rasanya kayak habis keliling Bandung.', next: 'ketua' },
  ketua: { who: 'Zharif', text: 'Suara ketua kita sampai habis. Tapi kelompok kita yang paling rapi.', when: { key: 'peran', is: 'ketua' }, next: 'tugas' },
  tugas: { who: 'Zharif', text: 'Tugas kita paling pertama dikumpul. Makasih, {nama}.', when: { key: 'peran', is: 'tugas' }, next: 'logo' },
  logo: { who: 'Alifio', text: 'Logonya juga jadi. Kata Fadhlan bagus.', next: 'fadhlan' },
  fadhlan: { who: 'Fadhlan', text: 'Aku bilang mirip Danis.', laugh: true, next: 'enak' },
  enak: { who: 'Danis', text: 'Danau ini enak ya. Kurangnya satu doang, nggak ada yang jual makan.', next: 'galau' },
  galau: { who: 'Ario', text: 'Namanya Danau Galau, Dan. Bukan Danau Kenyang.', laugh: true, next: 'janji' },
  janji: {
    who: 'Danis', text: 'Ya udah, gini. Mulai sekarang, siapa pun yang lapar, cari aku. Janji?',
    choices: [
      { text: 'Janji. Asal kamu yang tahu tempatnya.', next: 'sah', effect: { relasi: 3 } },
      { text: 'Kalau nggak lapar gimana?', next: 'nanti', effect: { relasi: 3 } },
    ],
  },
  nanti: { who: 'Danis', text: 'Nanti juga lapar.', laugh: true, next: 'sah' },
  sah: { who: 'Ario', text: 'Sah! Janji pertama kelompok tujuh. Sini, foto dulu mumpung langitnya bagus.' },
}

/** Setelah tertinggal dari barisan; jawaban pertama mengulang. */
export const tertinggal: Script = {
  mulai: {
    who: 'Kakak pendamping', text: 'Barisannya sudah jauh di depan, Dek. Mau dikejar lagi dari awal?',
    choices: [{ text: 'Coba lagi', next: 'ulang', remember: ['ulang', 'ya'] }, { text: 'Lanjut aja', next: 'lanjut' }],
  },
  ulang: { who: 'Kakak pendamping', text: 'Semangat! Tahan Shift buat lari.' },
  lanjut: { who: 'Kakak pendamping', text: 'Nggak apa-apa. Langsung ke tepi Danau Galau saja, ya.' },
}

const SEMUA: CastId[] = ['danis', 'zharif', 'alifio', 'fadhlan']

export const BAB1: Chapter = {
  title: 'Maba', semester: 1, start: { semester: 3.2 },
  missions: [
    {
      name: 'Hari pertama', at: 'kamar', time: 'siang',
      steps: [
        { kind: 'ambil', at: 'kamar', text: 'Ambil kartu nama PKKMB di meja' },
        { kind: 'pergi', to: 'asrama', text: 'Keluar dari kamar' },
        { kind: 'main', game: 'barisan', text: 'Kejar barisan maba, tahan Shift untuk lari' },
        { kind: 'ngobrol', who: 'ario', at: 'danau', with: [], text: 'Temui anak yang melambai di tepi Danau Galau', script: ario },
      ],
    },
    {
      name: 'Kelompok tujuh', at: 'danau', time: 'siang',
      steps: [
        { kind: 'pergi', to: 'nanas', text: 'Temui kelompok tujuh di depan Tokong Nanas' },
        { kind: 'ngobrol', who: 'ario', at: 'nanas', with: SEMUA, text: 'Kenalan dengan kelompok tujuh', script: kelompok },
        { kind: 'pindah', to: 'danau', time: 'sore' },
        { kind: 'ngobrol', who: 'ario', at: 'danau', with: SEMUA, text: 'Ngobrol dengan yang lain di tepi danau', script: sore },
        { kind: 'potret', at: 'danau' },
      ],
    },
  ],
}
