import type { Script } from './dialogue.ts'
import type { CastId, Chapter } from './story.ts'

const begadang: Script = {
  mulai: { who: 'Zharif', text: 'Besok lomba. Aplikasi kita, "Antre", udah jalan: nunjukin warung mana yang paling sepi, biar istirahat nggak habis buat ngantre.', next: 'tombol' },
  tombol: { who: 'Alifio', text: 'Tombolnya kubikin besar dan kontras. Dipakainya kan siang bolong, harus kebaca di bawah matahari.', next: 'data' },
  data: { who: 'Zharif', text: 'Datanya dari dua belas warung, kita catat dua minggu penuh.', next: 'internet' },
  internet: { who: '{nama}', text: 'Kalau internetnya mati?', next: 'jujur' },
  jujur: { who: 'Zharif', text: 'Muncul catatan terakhir, plus jamnya. Mending jujur kalau datanya lama.', next: 'danis' },
  danis: { who: 'Alifio', text: 'Terus Danis orang pertama yang nyoba. Komentarnya cuma satu: foto lauknya kurang. Udah kutambah.', laugh: true, next: 'tanya' },
  tanya: {
    who: 'Alifio', text: 'Tinggal malam ini. Kita rapiin desainnya, atau periksa datanya sekali lagi?',
    choices: [
      { text: 'Rapiin desain. Kesan pertama itu penting.', next: 'desain', remember: ['bantuan', 'desain'] },
      { text: 'Periksa data. Biar nggak ada yang bisa ngebantah.', next: 'angka', remember: ['bantuan', 'data'] },
    ],
  },
  desain: { who: 'Alifio', text: 'Sip. Kalau juri tanya soal tampilan, kamu pasti lebih siap.', next: 'ukm' },
  ukm: { who: 'Alifio', text: 'Untung kamu ikut UKM desain. Aku nggak perlu jelasin kenapa hurufnya cuma dua jenis.', when: { key: 'ukm', is: 'desain' }, next: 'akhir' },
  angka: { who: 'Zharif', text: 'Oke, kita hitung ulang semuanya. Kalau juri tanya soal data, kamu pasti lebih siap.', next: 'akhir' },
  akhir: { who: 'Zharif', text: 'Kalau besok mentok, lirik kami. Dua jawaban yang ngaco langsung kami coret. Sekali aja, ya.' },
}

const buka: Script = {
  mulai: { who: 'Bu Ratna', text: 'Tim berikutnya, "Antre". Silakan. Kami punya lima pertanyaan, masing-masing lima belas detik.', next: 'santai' },
  santai: { who: 'Pak Hendra', text: 'Jawab seperti menjelaskan ke teman. Kami juga pernah lapar.', next: 'siap' },
  siap: { who: 'Alifio', text: '(berbisik) Tenang, {nama}. Kita yang paling tahu isinya.' },
}

const pengumuman: Script = {
  mulai: { who: 'Bu Ratna', text: 'Kami sudah berunding. Juara pertama tahun ini...', next: 'jeda' },
  jeda: { who: 'Pak Hendra', text: 'Dari tadi yang di belakang jangan tahan napas. Nanti pingsan.', laugh: true, next: 'menang' },
  menang: { who: 'Bu Ratna', text: '"Antre"! Selamat, kalian bertiga.', when: { key: 'lomba', is: 'menang' }, cheer: true, next: 'teriak' },
  teriak: { who: 'Ario', text: 'ITU TEMANKU! YANG DI DEPAN ITU TEMANKU!', when: { key: 'lomba', is: 'menang' }, cheer: true, next: 'kalah' },
  kalah: { who: 'Bu Ratna', text: 'Bukan "Antre", kali ini. Tapi tepuk tangan dulu, idenya yang paling dekat dengan kita semua.', when: { key: 'lomba', is: 'kalah' }, cheer: true, next: 'pasang' },
  pasang: { who: 'Pak Hendra', text: 'Aplikasinya sudah saya pasang di HP. Itu jarang terjadi.', when: { key: 'lomba', is: 'kalah' }, next: 'nasi' },
  nasi: { who: 'Danis', text: 'Nasi bungkus enam! Kupesan dari sebelum pengumuman, jadi menang kalah tetap makan.', laugh: true, next: 'antre' },
  antre: { who: 'Zharif', text: 'Antrenya lama?', next: 'sepi' },
  sepi: { who: 'Danis', text: 'Nggak. Aku pakai aplikasi kalian.', cheer: true, next: 'foto' },
  foto: { who: 'Fadhlan', text: 'Udah, itu juara yang sebenarnya. Foto di depan, yuk.' },
}

const RUANG: CastId[] = ['hendra', 'alifio', 'zharif', 'danis', 'ario', 'fadhlan']

export const BAB5: Chapter = {
  title: 'Tim Tiga Orang', semester: 5, start: { semester: 3.2, uang: 500 },
  missions: [
    {
      name: 'Begadang', at: 'kos', time: 'malam',
      steps: [
        { kind: 'ngobrol', who: 'zharif', at: 'kos', with: ['alifio'], text: 'Siapkan lomba bareng Alifio dan Zharif', script: begadang },
        { kind: 'pindah', to: 'sidang', time: 'siang' },
      ],
    },
    {
      name: 'Hari lomba', at: 'sidang', time: 'siang',
      steps: [
        { kind: 'ngobrol', who: 'ratna', at: 'sidang', with: RUANG, text: 'Presentasikan "Antre"', script: buka },
        { kind: 'main', game: 'presentasi', text: 'Jawab pertanyaan juri' },
        { kind: 'ngobrol', who: 'ratna', at: 'sidang', with: RUANG, text: 'Dengar pengumuman', script: pengumuman },
        { kind: 'potret', at: 'tult' },
      ],
    },
  ],
}
