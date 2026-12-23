import { DIAM, type Kuis, type Pertanyaan } from '../games/kuis.ts'
import { check, type Condition } from './dialogue.ts'
import type { CastId } from './story.ts'

/** Nama yang tampil di layar. */
export const SAPAAN: Partial<Record<CastId, string>> = { ratna: 'Bu Ratna', hendra: 'Pak Hendra', surya: 'Pak Surya' }
/** Reaksi penanya: benar, salah, dan kehabisan waktu. */
export const REAKSI: Partial<Record<CastId, [string, string, string]>> = {
  ratna: ['Nah, itu yang ingin saya dengar.', 'Hmm. Coba dipikirkan lagi nanti, ya.', 'Tidak apa-apa. Kita lanjut dulu.'],
  hendra: ['Tepat. Singkat, saya suka.', 'Berani. Tapi bukan itu.', 'Waktunya habis. Tenang, tarik napas.'],
  surya: ['Persis. Kamu memang mengerjakannya sendiri.', 'Kurang pas, tapi saya paham arahnya.', 'Diam juga jawaban. Bukan yang ini, sih.'],
}

/** Yang dikatakan penanya setelah jawabannya masuk. */
export const reaksi = ({ daftar, nomor, jawab }: Kuis): string => {
  const { who, benar } = daftar[nomor]
  return REAKSI[who]?.[jawab === DIAM ? 2 : jawab === benar ? 0 : 1] ?? ''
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

const TETAP: Condition = { key: 'topik', is: 'tetap' }, SEMPIT: Condition = { key: 'topik', is: 'sempit' }
const PELAJARAN = 'Orang perlu tahu keadaan tujuannya sebelum berangkat'

/** Sidang tugas akhir. Jawabannya ada di bab satu yang disusun pemain, atau di kejadian bab-bab sebelumnya. */
export const SIDANG: Pertanyaan[] = [
  {
    who: 'ratna', text: 'Sebelum teknisnya: kenapa antrean warung layak jadi tugas akhir?', benar: 1,
    jawaban: ['Karena semua orang pasti pernah lapar', 'Istirahat cuma satu jam, dan banyak yang habis buat mengantre', 'Karena kolom judulnya tidak boleh dikosongkan, Bu', 'Supaya teman saya punya alasan makan lagi'],
  },
  {
    who: 'hendra', text: 'Dari mana kamu tahu catatannya tidak ngawur?', benar: 3, jenis: 'data',
    jawaban: ['Tabelnya rapi sekali, Pak', 'Dicatat satu orang yang sangat yakin dengan dirinya sendiri', 'Angka yang aneh kami hapus', 'Tiap antrean dicatat dua orang, lalu dicocokkan'],
  },
  {
    who: 'ratna', text: 'Waktu saya kembalikan, topiknya tetap kamu pertahankan. Kenapa tidak ganti saja?', benar: 0, when: TETAP,
    jawaban: ['Masalahnya nyata; yang kurang waktu itu penjelasan saya', 'Gengsi, Bu', 'Sampulnya telanjur jadi, dan sayang kalau hurufnya diganti lagi', 'Topik lain sudah diambil orang'],
  },
  {
    who: 'ratna', text: 'Topiknya kamu persempit jadi jam makan siang. Kenapa bukan seharian?', benar: 2, when: SEMPIT,
    jawaban: ['Sesudah itu saya biasanya tidur siang', 'Biar tugas akhirnya tipis', 'Kebanyakan warung cuma penuh di jam dua belas', 'Makan malam itu urusan pribadi masing-masing mahasiswa, Bu'],
  },
  {
    who: 'hendra', text: 'Cakupanmu seluas kampus. Kalau warungnya bertambah, bagaimana?', benar: 2, when: TETAP,
    jawaban: ['Saya ikut senang, Pak', 'Warung barunya kami minta tutup dulu sampai sidangnya selesai', 'Tinggal tambah pencatat; cara hitungnya tetap sama', 'Aplikasinya pura-pura tidak lihat'],
  },
  {
    who: 'hendra', text: 'Cuma Sukabirus. Berguna tidak untuk daerah lain?', benar: 0, when: SEMPIT,
    jawaban: ['Cara hitungnya sama, tinggal mencatat warung di sana', 'Berguna, asal semua orangnya mau pindah ke Sukabirus', 'Daerah lain jarang lapar', 'Angkanya disalin saja, pasti mirip'],
  },
  {
    who: 'surya', text: 'Dulu tiga berkas saya kamu antar tepat waktu. Apa hubungannya dengan aplikasi ini?', benar: 3, when: { key: 'berkas', is: 'tepat' },
    jawaban: ['Motor lebih penting daripada data', 'Tidak ada, tapi terima kasih sudah diingat', 'Helm itu bagian dari metodologi penelitian, Pak', PELAJARAN],
  },
  {
    who: 'surya', text: 'Dulu berkas saya sampai setelah loketnya tutup. Apa hubungannya dengan aplikasi ini?', benar: 3, when: { key: 'berkas', is: 'telat' },
    jawaban: ['Loketnya yang kecepetan, Pak', 'Kejadian itu sudah saya hapus dari ingatan', 'Berkas sebaiknya dikirim minggu depannya saja, waktu loketnya sepi', PELAJARAN],
  },
  {
    who: 'surya', text: 'Terakhir. Apa untungnya buat warungnya sendiri?', benar: 1,
    jawaban: ['Aplikasinya gratis, siapa yang menolak', 'Pembelinya terbagi, jadi warungnya ramai lebih lama', 'Warungnya bisa tutup, lalu yang masak ikut mengantre di warung sebelah', 'Yang masak jadi terkenal'],
  },
]

/** Pertanyaan yang syaratnya terpenuhi, dengan urutan tetap. */
export const pilihPertanyaan = (daftar: Pertanyaan[], memory: Record<string, string>, relasi: number): Pertanyaan[] =>
  daftar.filter((p) => !p.when || check(p.when, relasi, memory))
