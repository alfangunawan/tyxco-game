import { lain } from './bab3.ts'
import type { Condition, Script } from './dialogue.ts'
import type { CastId, Chapter } from './story.ts'

const LULUS: Condition = { key: 'sidang', is: 'lulus' }, REVISI: Condition = { key: 'sidang', is: 'revisi' }

const latihan: Script = {
  mulai: { who: 'Zharif', text: 'Sidang coba-coba dimulai. Aku penguji satu: datanya dari mana, dan kenapa saya harus percaya?', next: 'sampul' },
  sampul: { who: 'Alifio', text: 'Penguji dua. Kenapa sampulnya bagus sekali?', laugh: true, next: 'bukan' },
  bukan: { who: '{nama}', text: 'Itu kamu yang bikin, Fi. Penguji tiga?', next: 'menu' },
  menu: { who: 'Danis', text: 'Saudara {nama}. Nasi ayam atau nasi telur?', tanpa: 'Saudara mahasiswa. Nasi ayam atau nasi telur?', next: 'serius' },
  serius: { who: '{nama}', text: 'Dari tadi penguji tiga nanyanya menu terus.', next: 'pendalaman' },
  pendalaman: { who: 'Danis', text: 'Namanya pendalaman materi.', laugh: true, next: 'tanya' },
  tanya: {
    who: 'Fadhlan', text: 'Udah jam sebelas. Latihan sekali lagi, atau tidur?',
    choices: [
      { text: 'Sekali lagi. Kali ini yang serius.', next: 'lagi', effect: { nilai: 0.1, energi: -30 } },
      { text: 'Tidur. Yang belum hafal malam ini, besok juga belum.', next: 'tidur', effect: { energi: 100, relasi: 5 } },
    ],
  },
  lagi: { who: 'Zharif', text: 'Oke, serius. Penguji tiga, menunya tolong ditutup dulu.', next: 'akhir' },
  tidur: { who: 'Fadhlan', text: 'Keputusan paling bener tahun ini. Lampunya kumatiin.', next: 'akhir' },
  akhir: { who: 'Ario', text: 'Besok kami tunggu di depan TULT. Berlima. Nggak ada yang pulang duluan.' },
}

const buka: Script = {
  mulai: { who: 'Bu Ratna', text: 'Selamat pagi, {nama}. Hari ini saya penguji, jadi senyumnya saya kurangi sedikit.', next: 'aturan' },
  aturan: { who: 'Pak Hendra', text: 'Enam pertanyaan, masing-masing dua puluh detik. Jawab saja seperti menjelaskan ke teman.', next: 'tepat' },
  tepat: { who: 'Pak Surya', text: 'Kita pernah ketemu. Tiga berkas, semuanya tepat waktu. Saya ingat.', when: { key: 'berkas', is: 'tepat' }, next: 'telat' },
  telat: { who: 'Pak Surya', text: 'Kita pernah ketemu. Berkas saya waktu itu telat. Saya ingat, tapi sudah saya maafkan.', when: { key: 'berkas', is: 'telat' }, next: 'napas' },
  napas: { who: '{nama}', text: '(Tarik napas. Di bawah ada lima orang yang nunggu.)' },
}

const hasil: Script = {
  mulai: { who: 'Bu Ratna', text: 'Kami sudah berunding. Cepat, karena Pak Surya lapar.', laugh: true, next: 'topik' },
  topik: { who: 'Pak Surya', text: 'Itu sesuai topiknya.', laugh: true, next: 'lulus' },
  lulus: { who: 'Bu Ratna', text: '{nama}, kamu dinyatakan lulus.', when: LULUS, cheer: true, next: 'revisi' },
  revisi: { who: 'Bu Ratna', text: '{nama}, kamu dinyatakan lulus, dengan revisi kecil. Kecil, saya janji.', when: REVISI, cheer: true, next: 'selamat' },
  selamat: { who: 'Pak Hendra', text: 'Selamat. Sekarang kamu boleh mulai bernapas lagi.', next: 'makasih' },
  makasih: { who: '{nama}', text: 'Terima kasih, Bu, Pak.', next: 'pintu' },
  pintu: { who: 'Bu Ratna', text: 'Turunlah. Yang teriak-teriak di bawah dari tadi itu temanmu, kan?' },
}

const pintu: Script = {
  mulai: { who: 'Ario', text: 'GIMANA?!', next: 'lulus' },
  lulus: { who: '{nama}', text: 'Lulus.', when: LULUS, cheer: true, next: 'revisi' },
  revisi: { who: '{nama}', text: 'Lulus. Ada revisi, tapi kecil.', when: REVISI, cheer: true, next: 'teriak' },
  teriak: { who: 'Ario', text: 'LULUS! TULT, DENGAR NGGAK? TEMANKU LULUS!', cheer: true, next: 'peluang' },
  peluang: { who: 'Zharif', text: 'Hitunganku sembilan puluh tujuh persen. Yang tiga persen itu bikin aku nggak tidur.', next: 'poster' },
  poster: { who: 'Alifio', text: 'Posternya udah kubikin dari minggu lalu. Isinya cuma: "Tuh, kan."', laugh: true, next: 'nasi' },
  nasi: { who: 'Danis', text: 'Nasinya enam, telurnya dua belas. Hari ini nggak ada yang ngitung.', cheer: true, next: 'selamat' },
  selamat: { who: 'Fadhlan', text: 'Selamat, {nama}. Bab satunya boleh berhenti dilihatin.', next: 'itu' },
  itu: { who: '{nama}', text: 'Kalian dari jam berapa di sini?', next: 'subuh' },
  subuh: { who: 'Fadhlan', text: 'Dari semester satu.', next: 'foto' },
  foto: { who: 'Ario', text: 'Foto! Semuanya! Yang nangis minggir dulu. Eh, berarti aku. Nggak jadi!', cheer: true },
}

const PENGUJI: CastId[] = ['hendra', 'surya']

export const BAB8: Chapter = {
  title: 'Sidang', semester: 8, start: { semester: 3.2, uang: 500 },
  missions: [
    {
      name: 'Malam sebelum', at: 'kos', time: 'malam',
      steps: [
        { kind: 'ngobrol', who: 'zharif', at: 'kos', with: lain('zharif'), text: 'Latihan sidang bareng yang lain', script: latihan },
        { kind: 'pindah', to: 'sidang', time: 'siang' },
      ],
    },
    {
      name: 'Ruang sidang', at: 'sidang', time: 'siang',
      steps: [
        { kind: 'ngobrol', who: 'ratna', at: 'sidang', with: PENGUJI, text: 'Mulai sidang', script: buka },
        { kind: 'main', game: 'sidang', text: 'Jawab pertanyaan penguji' },
        { kind: 'ngobrol', who: 'ratna', at: 'sidang', with: PENGUJI, text: 'Dengar hasilnya', script: hasil },
        { kind: 'pindah', to: 'tult', time: 'siang' },
        { kind: 'ngobrol', who: 'ario', at: 'tult', with: lain('ario'), text: 'Kabari yang menunggu', script: pintu, langsung: true },
        { kind: 'potret', at: 'tult', sorak: true },
      ],
    },
  ],
}
