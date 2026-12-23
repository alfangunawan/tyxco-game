import { lain } from './bab3.ts'
import type { Condition, Script } from './dialogue.ts'
import type { Chapter } from './story.ts'

const TETAP: Condition = { key: 'topik', is: 'tetap' }, SEMPIT: Condition = { key: 'topik', is: 'sempit' }

const bimbingan: Script = {
  mulai: { who: 'Bu Ratna', text: '{nama}, proposalmu sudah saya baca. Dua kali.', next: 'bagus' },
  bagus: { who: '{nama}', text: 'Dua kali karena bagus, Bu?', next: 'alasan' },
  alasan: { who: 'Bu Ratna', text: 'Topiknya bagus. Dua kali karena saya mencari alasannya, dan belum ketemu.', next: 'kenapa' },
  kenapa: { who: 'Bu Ratna', text: 'Kamu menulis aplikasinya bisa apa. Kamu belum menulis kenapa harus ada.', next: 'menang' },
  menang: { who: 'Bu Ratna', text: 'Saya ingat "Antre" waktu lomba. Juara itu modal, tapi belum jadi alasan.', when: { key: 'lomba', is: 'menang' }, next: 'kalah' },
  kalah: { who: 'Bu Ratna', text: 'Saya ingat "Antre" waktu lomba. Alasannya kelihatan di wajah kalian. Sekarang tolong ditulis.', when: { key: 'lomba', is: 'kalah' }, next: 'tolak' },
  tolak: { who: '{nama}', text: 'Jadi ditolak, Bu?', next: 'kembali' },
  kembali: { who: 'Bu Ratna', text: 'Dikembalikan. Yang ditolak tidak saya beri catatan sebanyak ini.', next: 'waktu' },
  waktu: { who: 'Bu Ratna', text: 'Bab satu, sekali lagi. Ambil waktu, jangan ambil hati.' },
}

const dimana: Script = {
  mulai: { who: 'Fadhlan', text: 'Di mana?', next: 'kos' },
  kos: { who: '{nama}', text: 'Kos. Lagi lihatin bab satu. Bab satunya lihatin balik.', next: 'makan' },
  makan: { who: 'Fadhlan', text: 'Udah makan?', next: 'kayaknya' },
  kayaknya: { who: '{nama}', text: 'Udah. Kayaknya.', next: 'danau' },
  danau: { who: 'Fadhlan', text: 'Aku di bangku danau. Kebeli teh hangat dua, padahal sendirian.', next: 'ajak' },
  ajak: { who: '{nama}', text: 'Itu ngajak?', next: 'laporan' },
  laporan: { who: 'Fadhlan', text: 'Itu laporan. Tapi iya.' },
}

const danau: Script = {
  mulai: { who: 'Fadhlan', text: 'Nih, tehnya. Masih panas.', next: 'cerita' },
  cerita: { who: '{nama}', text: 'Kata Bu Ratna topiknya bagus. Alasannya yang belum kelihatan.', next: 'hm' },
  hm: { who: 'Fadhlan', text: 'Hm.', next: 'takut' },
  takut: { who: '{nama}', text: 'Yang lain udah pada maju. Zharif udah bab tiga. Aku masih bab satu, dan itu pun bab satu lagi.', next: 'terus' },
  terus: { who: 'Fadhlan', text: 'Terus?', next: 'salah' },
  salah: { who: '{nama}', text: 'Terus aku jadi mikir, jangan-jangan yang salah topiknya, bukan alasannya.', next: 'sampai' },
  sampai: { who: 'Fadhlan', text: 'Hari pertama kuliah, kamu nggak tahu kelasnya di mana. Tetap sampai, kan.', next: 'tanya' },
  tanya: {
    who: 'Fadhlan', text: 'Jadi, topiknya mau diapain?',
    choices: [
      { text: 'Tetap. Aku cuma belum cerita kenapa ini penting.', next: 'tetap', remember: ['topik', 'tetap'] },
      { text: 'Dipersempit. Jam makan siang di Sukabirus aja, tapi beres.', next: 'sempit', remember: ['topik', 'sempit'] },
    ],
  },
  tetap: { who: 'Fadhlan', text: 'Nah. Barusan kamu cerita. Tinggal ditulis.', next: 'akhir' },
  sempit: { who: 'Fadhlan', text: 'Kecil tapi beres. Kayak kamar kos kita. Kecilnya doang, sih.', laugh: true, next: 'akhir' },
  akhir: { who: 'Fadhlan', text: 'Tapi nanti. Sekarang habisin dulu tehnya. Airnya lagi tenang.' },
}

const catatan: Script = {
  mulai: { who: 'Bu Ratna', text: 'Selamat malam, {nama}. Alasannya sudah ketemu?', next: 'tetap' },
  tetap: { who: '{nama}', text: 'Sudah, Bu. Topiknya tetap, alasannya yang saya tulis ulang.', when: TETAP, next: 'sempit' },
  sempit: { who: '{nama}', text: 'Sudah, Bu. Topiknya saya persempit: jam makan siang di Sukabirus.', when: SEMPIT, next: 'susun' },
  susun: { who: 'Bu Ratna', text: 'Bagus. Susun tiga alasan. Tiap alasan berurutan: masalah, bukti, cara, manfaat.', next: 'buang' },
  buang: { who: 'Bu Ratna', text: 'Selalu ada satu kalimat yang terdengar pintar tapi tidak membuktikan apa-apa. Buang saja.', next: 'tidur' },
  tidur: { who: 'Bu Ratna', text: 'Sesudah itu tidur. Saya juga mau tidur.' },
}

const setuju: Script = {
  mulai: { who: 'Zharif', text: 'Jadi? Bu Ratna udah balas?', next: 'baca' },
  baca: { who: '{nama}', text: '"Disetujui. Silakan daftar sidang."', cheer: true, next: 'teriak' },
  teriak: { who: 'Ario', text: 'DISETUJUI! Danau, dengar nggak? DISETUJUI!', cheer: true, next: 'semua' },
  semua: { who: 'Zharif', text: 'Tiga alasan, tiga-tiganya nyambung. Kubaca dua kali, nggak nemu yang bisa kudebat.', when: { key: 'argumen', is: 'semua' }, next: 'sebagian' },
  sebagian: { who: 'Zharif', text: 'Masih ada yang longgar, katanya. Tapi alasannya udah kelihatan.', when: { key: 'argumen', is: 'sebagian' }, next: 'nol' },
  nol: { who: 'Zharif', text: 'Catatannya dua halaman. Tapi di paling bawah tetap ada kata "disetujui".', when: { key: 'argumen', is: 'nol' }, next: 'danis' },
  danis: { who: 'Danis', text: 'Berarti resmi, ngantre di warteg itu ilmiah. Aku udah meneliti tujuh semester.', laugh: true, next: 'sampul' },
  sampul: { who: 'Alifio', text: 'Sampulnya aku yang bikin. Dua jenis huruf, janji.', next: 'makasih' },
  makasih: { who: '{nama}', text: 'Makasih tehnya, Lan.', next: 'teh' },
  teh: { who: 'Fadhlan', text: 'Teh apa?', laugh: true, next: 'foto' },
  foto: { who: 'Ario', text: 'Foto dulu! Semester depan kita semua udah sibuk pura-pura tenang.' },
}

export const BAB7: Chapter = {
  title: 'Revisi', semester: 7, start: { semester: 3.1, uang: 500 },
  missions: [
    {
      name: 'Bab satu lagi', at: 'tult', time: 'sore',
      steps: [
        { kind: 'ngobrol', who: 'ratna', at: 'tult', with: [], text: 'Temui Bu Ratna di depan TULT', script: bimbingan },
        { kind: 'pindah', to: 'kos', time: 'malam' },
        { kind: 'pesan', dari: 'Fadhlan', text: 'Ada pesan masuk', script: dimana },
      ],
    },
    {
      name: 'Danau malam', at: 'bangku', time: 'malam',
      steps: [
        { kind: 'pergi', to: 'bangku', text: 'Susul Fadhlan di bangku Danau Galau' },
        { kind: 'ngobrol', who: 'fadhlan', at: 'bangku', with: [], text: 'Duduk di sebelah Fadhlan', script: danau },
        { kind: 'pindah', to: 'kos', time: 'malam' },
      ],
    },
    {
      name: 'Argumen', at: 'kos', time: 'malam',
      steps: [
        { kind: 'pesan', dari: 'Bu Ratna', text: 'Balas pesan Bu Ratna', script: catatan },
        { kind: 'main', game: 'argumen', text: 'Susun tiga alasan untuk bab satu' },
        { kind: 'pindah', to: 'danau', time: 'siang' },
        { kind: 'ngobrol', who: 'zharif', at: 'danau', with: lain('zharif'), text: 'Kabari yang lain di tepi danau', script: setuju },
        { kind: 'potret', at: 'bangku' },
      ],
    },
  ],
}
