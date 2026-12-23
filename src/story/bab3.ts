import type { Script } from './dialogue.ts'
import type { CastId, Chapter } from './story.ts'

const pamit: Script = {
  mulai: { who: 'Ario', text: 'Setahun di kamar ini, muatnya cuma tiga kardus, {nama}?', next: 'isi' },
  isi: { who: '{nama}', text: 'Satu baju, satu buku, satu lagi aku lupa isinya.', laugh: true, next: 'lupa' },
  lupa: { who: 'Fadhlan', text: 'Yang lupa itu biasanya paling berat.', next: 'motor' },
  motor: { who: 'Ario', text: 'Motormu udah kuparkir di depan. Kardusnya kuikat di jok belakang, tiga-tiganya.', next: 'pelan' },
  pelan: { who: 'Ario', text: 'Ikatannya kuat. Cuma jangan ngebut pas belok, itu rafia, bukan sabuk pengaman.', next: 'kos' },
  kos: { who: 'Fadhlan', text: 'Aku duluan. Kutunggu di depan kos.', next: 'pamitan' },
  pamitan: { who: '{nama}', text: 'Makasih, kamar. Airnya sering mati, tapi temannya awet.' },
}

/** Pesan dari Ario atau Fadhlan bila kardusnya jatuh atau waktunya habis. */
export const ulangAngkut: Script = {
  mulai: { who: 'Fadhlan', text: 'Di mana? Aku udah di depan kos dari tadi.', when: { key: 'pindahan', is: 'telat' }, next: 'jatuh' },
  jatuh: { who: 'Ario', text: 'Ada kardus tiduran di tikungan. Isinya kaus kakimu semua. Udah kupungut, kubawain dari belakang.', when: { key: 'kardus', is: 'jatuh' }, next: 'tanya' },
  tanya: {
    who: 'Ario', text: 'Mau diulang dari asrama, atau lanjut aja?',
    choices: [
      { text: 'Coba lagi dari asrama.', next: 'lagi', remember: ['ulang', 'ya'] },
      { text: 'Lanjut aja. Makasih, Yo.', next: 'lanjut' },
    ],
  },
  lagi: { who: 'Ario', text: 'Siap, kuikat ulang. Kali ini belokannya pakai perasaan.' },
  lanjut: { who: 'Ario', text: 'Aman. Ketemu di kos.' },
}

const kos: Script = {
  mulai: { who: 'Ario', text: 'Kardusnya utuh semua. Rafiaku memang nggak pernah mengkhianati.', when: { key: 'kardus', is: 'utuh' }, next: 'jatuh' },
  jatuh: { who: 'Ario', text: 'Nih, kardus yang sempat jalan-jalan sendiri. Isinya lengkap.', when: { key: 'kardus', is: 'jatuh' }, next: 'ukur' },
  ukur: { who: 'Danis', text: 'Kos ini pilihanku, lho. Udah kuukur, ke warteg cuma empat puluh meter.', next: 'kamar' },
  kamar: { who: 'Zharif', text: 'Kamarnya tiga kali empat, dua belas meter persegi, isinya enam orang. Satu orang dapat dua meter.', next: 'gorengan' },
  gorengan: { who: 'Danis', text: 'Dan satu setengah gorengan. Aku yang setengahnya, soalnya udah kumakan.', laugh: true, next: 'ukm' },
  ukm: { who: 'Ario', text: 'Eh, pendaftaran UKM tutup sore ini! {nama}, ikut UKM musik, ya? Vokalisnya udah ada: aku.', next: 'desain' },
  desain: { who: 'Alifio', text: 'Atau UKM desain. Tenang, di sana nggak ada yang nyanyi.', laugh: true, next: 'tanya' },
  tanya: {
    who: 'Fadhlan', text: 'Pilih, {nama}. Mereka nggak bakal berhenti sampai kamu jawab.',
    choices: [
      { text: 'Musik. Ada yang harus jagain volumenya Ario.', next: 'musik', effect: { relasi: 8 }, remember: ['ukm', 'musik'] },
      { text: 'Desain. Aku pengin bisa bikin poster yang bener.', next: 'gambar', remember: ['ukm', 'desain'] },
    ],
  },
  musik: { who: 'Ario', text: 'YES! Eh, maaf, tetangga. Yes.', laugh: true, next: 'akhir' },
  gambar: { who: 'Alifio', text: 'Sip. Pelajaran pertama: jangan pakai lebih dari dua jenis huruf.', next: 'akhir' },
  akhir: { who: 'Zharif', text: 'Student Center tutup jam lima. Berangkat sekarang, masih keburu.' },
}

const daftar: Script = {
  mulai: { who: 'Ario', text: 'Formulirnya kuisi pakai huruf besar semua, biar kelihatan semangat.', next: 'musik' },
  musik: { who: 'Zharif', text: 'Di kolom keahlian kamu nulis "keras", Yo. Itu bukan keahlian.', next: 'desain' },
  desain: { who: 'Ario', text: '{nama} sekelompok sama aku. Latihan perdana Jumat malam, bawa penutup telinga.', tanpa: 'Kamu sekelompok sama aku. Latihan perdana Jumat malam, bawa penutup telinga.', when: { key: 'ukm', is: 'musik' }, laugh: true, next: 'poster' },
  poster: { who: 'Alifio', text: '{nama} masuk desain bareng aku. Tugas pertamanya bikin poster buat UKM musik.', tanpa: 'Kamu masuk desain bareng aku. Tugas pertamanya bikin poster buat UKM musik.', when: { key: 'ukm', is: 'desain' }, laugh: true, next: 'danis' },
  danis: { who: 'Danis', text: 'Aku daftar UKM kuliner. Ternyata nggak ada. Jadi aku daftar yang konsumsinya paling enak.', next: 'pulang' },
  pulang: { who: 'Fadhlan', text: 'Sekarang kalau ditanya pulang ke mana, jawabnya kos.', next: 'foto' },
  foto: { who: 'Ario', text: 'Berarti resmi jadi anak kos. Foto dulu, mumpung kaus kakinya masih bersih!' },
}

const SEMUA: CastId[] = ['danis', 'ario', 'zharif', 'alifio', 'fadhlan']
export const lain = (id: CastId) => SEMUA.filter((x) => x !== id)

export const BAB3: Chapter = {
  title: 'Anak Kos', semester: 3, start: { semester: 3.2, uang: 500 },
  missions: [
    {
      name: 'Pindahan', at: 'kamar', time: 'siang',
      steps: [
        { kind: 'ngobrol', who: 'ario', at: 'kamar', with: ['fadhlan'], text: 'Kemasi barang bareng Ario dan Fadhlan', script: pamit },
        { kind: 'main', game: 'angkut', text: 'Antar tiga kardus ke kos naik motor' },
        { kind: 'pindah', to: 'kos', time: 'sore' },
      ],
    },
    {
      name: 'Kamar baru', at: 'kos', time: 'sore',
      steps: [
        { kind: 'ngobrol', who: 'danis', at: 'kos', with: lain('danis'), text: 'Lesehan bareng di kamar baru', script: kos },
        { kind: 'pergi', to: 'sc', text: 'Ke Student Center sebelum tutup', ride: 'Ikut rombongan' },
        { kind: 'ngobrol', who: 'ario', at: 'sc', with: lain('ario'), text: 'Daftar UKM bareng', script: daftar },
        { kind: 'potret', at: 'sc' },
      ],
    },
  ],
}
