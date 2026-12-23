import type { Pertanyaan } from '../games/kuis.ts'
import type { CastId } from './story.ts'

/** Nama yang tampil di layar. */
export const SAPAAN: Partial<Record<CastId, string>> = { ratna: 'Bu Ratna', hendra: 'Pak Hendra', surya: 'Pak Surya' }
/** Reaksi penanya: benar, salah, dan kehabisan waktu. */
export const REAKSI: Partial<Record<CastId, [string, string, string]>> = {
  ratna: ['Nah, itu yang ingin saya dengar.', 'Hmm. Coba dipikirkan lagi nanti, ya.', 'Tidak apa-apa. Kita lanjut dulu.'],
  hendra: ['Tepat. Singkat, saya suka.', 'Berani. Tapi bukan itu.', 'Waktunya habis. Tenang, tarik napas.'],
  surya: ['Persis. Kamu memang mengerjakannya sendiri.', 'Kurang pas, tapi saya paham arahnya.', 'Diam juga jawaban. Bukan yang ini, sih.'],
}

/** Aplikasi buatan pemain, Alifio, dan Zharif. Semua jawabannya muncul di percakapan malam sebelumnya atau masuk akal. */
export const PRESENTASI: Pertanyaan[] = [
  {
    who: 'ratna', text: 'Sebelum yang lain: masalah siapa yang kalian selesaikan?', benar: 2,
    jawaban: ['Warung yang kekurangan kursi', 'Danis yang belum sarapan', 'Mahasiswa yang istirahatnya habis buat mengantre', 'Dosen yang ingin makan diam-diam'],
  },
  {
    who: 'hendra', text: 'Data antreannya kalian dapat dari mana?', benar: 0, jenis: 'data',
    jawaban: ['Dicatat di dua belas warung selama dua minggu', 'Ditebak dari bau masakannya', 'Satu warung, satu kali makan siang, lalu dikali dua belas', 'Dari internet, tapi alamatnya lupa'],
  },
  {
    who: 'ratna', text: 'Kenapa tombolnya dibuat sebesar dan sekontras itu?', benar: 3, jenis: 'desain',
    jawaban: ['Supaya layarnya kelihatan penuh', 'Karena warna lainnya sudah habis dipakai', 'Supaya bisa ditekan dari jauh', 'Biar terbaca di bawah matahari siang'],
  },
  {
    who: 'hendra', text: 'Kalau internetnya putus, apa yang ditampilkan?', benar: 1, jenis: 'data',
    jawaban: ['Layar kosong, biar penasaran', 'Catatan terakhir, lengkap dengan jamnya', 'Angka lama yang ditulis seolah-olah baru saja masuk', 'Permintaan maaf tiga paragraf'],
  },
  {
    who: 'ratna', text: 'Siapa yang pertama kali mencoba, dan apa yang kalian ubah setelahnya?', benar: 2, jenis: 'desain',
    jawaban: ['Belum ada yang mencoba, kami percaya diri', 'Ario, lalu kami tambah lagu pembuka yang panjang sekali', 'Danis, lalu foto lauknya ditambah', 'Fadhlan, lalu semua tulisannya dihapus'],
  },
]
