import { lain } from './bab3.ts'
import type { Condition, Script } from './dialogue.ts'
import type { Chapter } from './story.ts'

const ASLAB: Condition = { key: 'jalan', is: 'aslab' }, PANITIA: Condition = { key: 'jalan', is: 'panitia' }

const tawaran: Script = {
  mulai: { who: 'Zharif', text: 'Lab buka lowongan asisten, {nama}. Syaratnya sabar, dan nggak panik kalau ada yang berasap.', next: 'acara' },
  acara: { who: 'Ario', text: 'Jangan dulu! Aku butuh satu orang lagi buat panitia acara kampus. Syaratnya cuma mau capek.', next: 'bentrok' },
  bentrok: { who: 'Zharif', text: 'Rapatnya di jam yang sama. Udah kucocokin tiga kali, nggak ada celahnya.', next: 'tanya' },
  tanya: {
    who: 'Ario', text: 'Jadi harus pilih satu. Aku nggak maksa. Tapi lihat mataku.',
    choices: [
      { text: 'Asisten lab. Aku pengin belajar yang serius.', next: 'lab', effect: { nilai: 0.3 }, remember: ['jalan', 'aslab'] },
      { text: 'Panitia. Kapan lagi capek rame-rame.', next: 'panitia', effect: { relasi: 12 }, remember: ['jalan', 'panitia'] },
    ],
  },
  lab: { who: 'Zharif', text: 'Sip. Sore ini Pak Hendra kasih arahan di depan sini.', next: 'penonton' },
  penonton: { who: 'Ario', text: 'Ya udah. Tapi pas acaranya jalan, kamu penonton paling depan, ya!' },
  panitia: { who: 'Ario', text: 'MANTAP! Rapatnya di Student Center. Aku yang mimpin, jadi pasti lama.', laugh: true, next: 'lowongan' },
  lowongan: { who: 'Zharif', text: 'Kalau berubah pikiran, lab-nya nggak ke mana-mana. Semangat, kalian.' },
}

const arahan: Script = {
  mulai: { who: 'Pak Hendra', text: 'Jadi ini asisten barunya. Siapa namanya?', next: 'nama' },
  nama: { who: '{nama}', text: '{nama}, Pak.', tanpa: 'Saya, Pak.', next: 'aturan' },
  aturan: { who: 'Pak Hendra', text: 'Aturannya tiga. Datang sebelum praktikan, pulang setelah praktikan, dan jangan menjawab "coba di-restart".', next: 'restart' },
  restart: { who: 'Zharif', text: 'Kalau solusinya memang restart, Pak?', next: 'diam' },
  diam: { who: 'Pak Hendra', text: 'Ya di-restart. Tapi diam-diam.', laugh: true, next: 'besok' },
  besok: { who: 'Pak Hendra', text: 'Besok jam tujuh pagi rapat asisten, di sini juga. Sebentar saja.', next: 'bekal' },
  bekal: { who: 'Zharif', text: 'Kalau Pak Hendra bilang sebentar, bawa bekal.' },
}

const rapat: Script = {
  mulai: { who: 'Ario', text: '(berbisik) Selamat datang di rapat perdana.', next: 'suara' },
  suara: { who: '{nama}', text: 'Yo, suaramu ke mana?', next: 'habis' },
  habis: { who: 'Fadhlan', text: 'Habis. Dari siang latihan bilang "tes, tes, satu dua". Acaranya masih dua minggu lagi.', laugh: true, next: 'baca' },
  baca: { who: 'Ario', text: '(berbisik) {nama}, tolong bacain susunan acaranya.', next: 'susunan' },
  susunan: { who: '{nama}', text: 'Satu, pembukaan. Dua, Ario nyanyi. Tiga, sambutan. Empat... Ario nyanyi lagi.', laugh: true, next: 'konsep' },
  konsep: { who: 'Ario', text: '(berbisik) Namanya juga konsep.', next: 'besok' },
  besok: { who: 'Fadhlan', text: 'Dilanjut besok jam tujuh pagi, di sini. Sebentar aja, katanya.' },
}

const molorLab: Script = {
  mulai: { who: 'Zharif', text: 'Sebentar, katanya. Ini udah jam delapan kurang tiga.', next: 'kelas' },
  kelas: { who: '{nama}', text: 'Kelas kita di Tokong Nanas mulai jam delapan!', next: 'nebeng' },
  nebeng: { who: 'Zharif', text: 'Aku bareng mobilnya Pak Hendra, bawa alat, udah penuh. Kamu motoran aja, atau lari.', next: 'hadir' },
  hadir: { who: 'Zharif', text: 'Tiga menit lagi daftar hadirnya diambil. Licin, hati-hati di belokan!' },
}
const molorPanitia: Script = {
  mulai: { who: 'Ario', text: '(berbisik) Rapat selesai! Eh, jam berapa ini?', next: 'jam' },
  jam: { who: 'Fadhlan', text: 'Delapan kurang tiga. Kelas di Tokong Nanas jam delapan.', next: 'nebeng' },
  nebeng: { who: 'Ario', text: '(berbisik) Aku sama Fadhlan naik mobil konsumsi. Kursinya tinggal dua, sisanya nasi kotak.', laugh: true, next: 'hadir' },
  hadir: { who: 'Fadhlan', text: 'Kamu motoran atau lari, {nama}. Tiga menit lagi daftar hadirnya diambil. Licin, hati-hati.' },
}

/** Pesan bila waktunya habis sebelum sampai di kelas. */
export const ulangKelas: Script = {
  mulai: { who: 'Danis', text: 'Daftar hadirnya udah diambil. Kutawarin gorengan biar ditunggu, malah gorengannya ikut diambil.', next: 'tanya' },
  tanya: {
    who: 'Zharif', text: 'Mau diulang dari tempat rapat, atau langsung ke sini aja?',
    choices: [
      { text: 'Coba lagi.', next: 'lagi', remember: ['ulang', 'ya'] },
      { text: 'Aku ke sana aja. Simpenin gorengannya.', next: 'lanjut' },
    ],
  },
  lagi: { who: 'Zharif', text: 'Oke. Anggap yang tadi pemanasan.' },
  lanjut: { who: 'Danis', text: 'Kusimpan satu. Cepat, ya, aku nggak janji.' },
}

const teduh: Script = {
  mulai: { who: 'Zharif', text: 'Tepat waktu! Malah dosennya yang telat, kejebak hujan juga.', when: { key: 'kelas', is: 'tepat' }, next: 'telat' },
  telat: { who: 'Zharif', text: 'Telat dikit. Tenang, dosennya lebih telat. Yang tepat waktu cuma daftar hadirnya.', when: { key: 'kelas', is: 'telat' }, next: 'gorengan' },
  gorengan: { who: 'Danis', text: 'Gorengan enam, orangnya enam. Tumben pas. Soalnya tadi delapan.', laugh: true, next: 'lab' },
  lab: { who: 'Zharif', text: 'Asisten baru kita lulus rapat pertama. Lab-nya juga belum ada yang berasap.', when: ASLAB, next: 'acara' },
  acara: { who: 'Ario', text: '(berbisik) {nama} tadi bacain susunan acaranya mantap. Soalnya masih punya suara.', tanpa: '(berbisik) Tadi bacain susunan acaranya mantap. Soalnya kamu masih punya suara.', when: PANITIA, next: 'jarang' },
  jarang: { who: 'Alifio', text: 'Sadar nggak, jadwal kita sekarang beda semua. Seminggu ini baru sekali berenam.', next: 'hujan' },
  hujan: { who: 'Fadhlan', text: 'Makanya hujannya nggak usah buru-buru reda.', next: 'reda' },
  reda: { who: 'Danis', text: 'Lah, malah reda.', laugh: true, next: 'foto' },
  foto: { who: 'Fadhlan', text: 'Ya udah. Foto dulu, habis itu baru masuk kelas.' },
}

export const BAB4: Chapter = {
  title: 'Dua Jadwal', semester: 4, start: { semester: 3.1, uang: 500 },
  missions: [
    {
      name: 'Pilih jalan', at: 'tult', time: 'siang',
      steps: [
        { kind: 'ngobrol', who: 'zharif', at: 'tult', with: ['ario', 'fadhlan'], text: 'Temui Zharif, Ario, dan Fadhlan di depan TULT', script: tawaran },
        { kind: 'pindah', to: 'tult', time: 'sore', when: ASLAB },
        { kind: 'ngobrol', who: 'hendra', at: 'tult', with: ['zharif'], text: 'Dengar arahan Pak Hendra', script: arahan, when: ASLAB },
        { kind: 'pindah', to: 'tult', time: 'hujan', when: ASLAB },
        { kind: 'pergi', to: 'sc', text: 'Ke Student Center buat rapat perdana', ride: 'Ikut Ario', when: PANITIA },
        { kind: 'ngobrol', who: 'ario', at: 'sc', with: ['fadhlan'], text: 'Rapat perdana panitia', script: rapat, when: PANITIA },
        { kind: 'pindah', to: 'sc', time: 'hujan', when: PANITIA },
      ],
    },
    {
      name: 'Pintu jam delapan', at: 'tult', or: { when: PANITIA, at: 'sc' }, time: 'hujan',
      steps: [
        { kind: 'ngobrol', who: 'zharif', at: 'tult', with: [], text: 'Rapat asisten kelamaan', script: molorLab, when: ASLAB },
        { kind: 'ngobrol', who: 'ario', at: 'sc', with: ['fadhlan'], text: 'Rapat panitia kelamaan', script: molorPanitia, when: PANITIA },
        { kind: 'main', game: 'kelas', text: 'Kejar kelas di Tokong Nanas' },
        { kind: 'pergi', to: 'kanopi', text: 'Teduh di kanopi Tokong Nanas' },
        { kind: 'ngobrol', who: 'danis', at: 'kanopi', with: lain('danis'), text: 'Tunggu hujan reda bareng', script: teduh },
        { kind: 'potret', at: 'nanas', time: 'siang' },
      ],
    },
  ],
}
