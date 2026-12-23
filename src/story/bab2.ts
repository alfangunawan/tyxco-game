import type { Script } from './dialogue.ts'
import type { CastId, Chapter } from './story.ts'

const praktikum: Script = {
  mulai: { who: 'Zharif', text: 'Sini, {nama}, sebelahku kosong. Praktikum pertama, jangan sampai telat.', next: 'hadir' },
  hadir: { who: 'Danis', text: 'Tyxco hadir! Komputernya sudah nyala, orangnya belum.', next: 'hitung' },
  hitung: { who: 'Zharif', text: 'Dari pagi ngomong itu terus, Dan. Udah sepuluh kali, kuhitung.', next: 'sebelas' },
  sebelas: { who: 'Danis', text: 'Sebelas sama yang ini. Tyxco!', laugh: true, next: 'aturan' },
  aturan: { who: 'Zharif', text: 'Soalnya tiga, waktunya 150 detik. Kita susun potongan kodenya bareng. Siap, {nama}?' },
}

const kuis: Script = {
  mulai: { who: 'Zharif', text: 'Tiga-tiganya benar! Asistennya sampai ngecek dua kali.', when: { key: 'praktikum', is: 'semua' }, next: 'sebagian' },
  sebagian: { who: 'Zharif', text: 'Lumayan. Yang belum jadi kita bahas lagi nanti.', when: { key: 'praktikum', is: 'sebagian' }, next: 'nol' },
  nol: { who: 'Zharif', text: 'Belum ada yang jadi. Santai, minggu depan masih ada praktikum lagi.', when: { key: 'praktikum', is: 'nol' }, next: 'lapar' },
  lapar: { who: 'Danis', text: 'Udah kelar, kan? Perutku bunyi dari soal pertama. Makan, yuk!', next: 'tanya' },
  tanya: {
    who: 'Zharif', text: 'Besok kuis, lho. {nama}, belajar dulu sejam atau langsung makan?',
    choices: [
      { text: 'Belajar dulu, habis itu makan.', next: 'belajar', effect: { nilai: 0.2 }, remember: ['kuis', 'belajar'] },
      { text: 'Makan dulu. Lapar susah diajak mikir.', next: 'makan', effect: { relasi: 8, energi: 10 }, remember: ['kuis', 'makan'] },
    ],
  },
  belajar: { who: 'Zharif', text: 'Mantap. Danis, kamu juga ikut belajar.', next: 'sejam' },
  sejam: { who: 'Danis', text: 'Ya udah. Tapi sejam itu enam puluh menit ya, bukan seratus.', laugh: true, next: 'akhir' },
  makan: { who: 'Danis', text: 'Nah, ini baru teman! Zharif, bukunya dibawa aja, lumayan buat kipas.', laugh: true, next: 'akhir' },
  akhir: { who: 'Danis', text: 'Yang lain udah nunggu di depan gedung. Ke warteg!' },
}

const warteg: Script = {
  mulai: { who: 'Ario', text: 'Akhirnya duduk juga. Dan, kamu ngapain berdiri di dekat etalase dari tadi?', next: 'milih' },
  milih: { who: 'Danis', text: 'Milih lauk itu nggak boleh buru-buru.', next: 'pembeli' },
  pembeli: { who: 'Pembeli lain', text: 'Mas Danis, ya? Yang punya warteg? Nasi sama telur baladonya satu, Mas.', next: 'bukan' },
  bukan: { who: 'Danis', text: 'Nama saya memang Danis, Bu. Tapi saya juga pembeli.', next: 'papan' },
  papan: { who: 'Ario', text: 'Papan di depan tulisannya Warteg Danis. Siapa suruh namanya sama!', laugh: true, next: 'hafal' },
  hafal: { who: 'Pembeli lain', text: 'Oh, maaf. Habisnya kayak hafal semua lauknya.', next: 'telur' },
  telur: { who: 'Danis', text: 'Ya hafal, sih. Telurnya tinggal empat, tempenya baru diangkat.', next: 'resmi' },
  resmi: { who: 'Fadhlan', text: 'Fix, ini wartegnya.', laugh: true, next: 'pesan' },
  pesan: { who: '{nama}', text: 'Pak Bos Danis, nasi enam porsi, ya!', laugh: true },
}

const nama: Script = {
  mulai: { who: 'Zharif', text: 'Eh, nama grup chat kita masih "Kelompok 7 (fix) (fix banget)". PKKMB-nya udah lewat satu semester.', next: 'ganti' },
  ganti: { who: 'Alifio', text: 'Ganti, dong. Logonya nanti kugambar ulang. Usulnya apa?', next: 'sambal' },
  sambal: { who: 'Ario', text: 'Bebas, asal gampang diinget. Tyxco, oper sambalnya dong.', next: 'siapa' },
  siapa: { who: 'Zharif', text: 'Kamu barusan manggil siapa?', next: 'semua' },
  semua: { who: 'Ario', text: 'Nggak tahu. Danis, kayaknya. Atau kalian semua.', laugh: true, next: 'nempel' },
  nempel: { who: 'Danis', text: 'Nah! Seharian kubilang tyxco, akhirnya nempel juga, kan?', next: 'itu' },
  itu: { who: 'Fadhlan', text: 'Ya udah. Itu aja namanya.', next: 'tanya' },
  tanya: {
    who: 'Alifio', text: 'Tyxco. Pendek, enak digambar. {nama}, setuju?',
    choices: [
      { text: 'Setuju. Mulai hari ini kita Tyxco.', next: 'sah', effect: { relasi: 5 } },
      { text: 'Setuju, asal aku yang ganti nama grupnya.', next: 'sah', effect: { relasi: 5 } },
    ],
  },
  sah: { who: 'Zharif', text: 'Sah. Grupnya resmi jadi Tyxco. Tanggalnya kucatat.', next: 'luar' },
  luar: { who: 'Danis', text: 'Artinya nggak usah dijelasin ke orang luar.', laugh: true, next: 'foto' },
  foto: { who: 'Ario', text: 'Tyxco, kumpul di depan! Foto dulu sebelum kenyangnya jadi ngantuk.' },
}

const SEMUA: CastId[] = ['danis', 'zharif', 'alifio', 'fadhlan']

export const BAB2: Chapter = {
  title: 'Tyxco', semester: 2, start: { semester: 3, uang: 500 },
  missions: [
    {
      name: 'Praktikum', at: 'kelas', time: 'siang',
      steps: [
        { kind: 'ngobrol', who: 'zharif', at: 'kelas', with: ['danis'], text: 'Duduk di sebelah Zharif', script: praktikum },
        { kind: 'main', game: 'praktikum', text: 'Selesaikan tiga soal praktikum' },
        { kind: 'ngobrol', who: 'zharif', at: 'kelas', with: ['danis'], text: 'Ngobrol dengan Zharif dan Danis', script: kuis },
        { kind: 'pindah', to: 'nanas', time: 'sore' },
      ],
    },
    {
      name: 'Makan bareng', at: 'nanas', time: 'sore',
      steps: [
        { kind: 'pergi', to: 'warteg', text: 'Jalan ke Warteg Danis bareng yang lain', ride: 'Ikut rombongan' },
        { kind: 'ngobrol', who: 'ario', at: 'warteg', with: SEMUA, text: 'Duduk dan makan bareng', script: warteg },
        { kind: 'ngobrol', who: 'ario', at: 'warteg', with: SEMUA, text: 'Ngobrol sambil makan', script: nama },
        { kind: 'potret', at: 'warteg' },
      ],
    },
  ],
}
