import { lain } from './bab3.ts'
import type { Condition, Script } from './dialogue.ts'
import type { Chapter } from './story.ts'

const AWAL: Condition = { key: 'reuni', is: 'awal' }, BELAKANGAN: Condition = { key: 'reuni', is: 'belakangan' }

const titipan: Script = {
  mulai: { who: 'Pak Surya', text: '{nama}, pas sekali. Magang hari ini ada olahraganya.', next: 'berkas' },
  berkas: { who: 'Pak Surya', text: 'Ini tiga berkas. Satu ke TULT, satu ke Rektorat, satu ke Student Center.', next: 'email' },
  email: { who: '{nama}', text: 'Nggak bisa lewat email, Pak?', next: 'basah' },
  basah: { who: 'Pak Surya', text: 'Bisa. Tapi tanda tangannya basah, dan emailnya nggak boleh basah.', next: 'waktu' },
  waktu: { who: 'Pak Surya', text: 'Loketnya tutup lima menit lagi. Urutannya bebas, yang penting berhenti dulu baru kasih.', next: 'ingat' },
  ingat: { who: 'Pak Surya', text: 'Saya orangnya pengingat, lho. Yang tepat waktu saya ingat, yang telat juga.' },
}

/** Pesan Pak Surya bila loketnya keburu tutup. */
export const ulangBerkas: Script = {
  mulai: { who: 'Pak Surya', text: 'Loketnya sudah tutup, ya? Tidak apa-apa, sisanya bisa saya titipkan ke kurir sore.', next: 'tanya' },
  tanya: {
    who: 'Pak Surya', text: 'Mau dicoba lagi dari sini, atau dititipkan saja?',
    choices: [
      { text: 'Saya coba lagi, Pak.', next: 'lagi', remember: ['ulang', 'ya'] },
      { text: 'Dititipkan saja, Pak. Maaf.', next: 'lanjut' },
    ],
  },
  lagi: { who: 'Pak Surya', text: 'Bagus. Saya telepon loketnya, minta ditunggu lima menit.' },
  lanjut: { who: 'Pak Surya', text: 'Santai. Hari ini cukup, tinggal laporan hariannya.' },
}

const grup: Script = {
  mulai: { who: 'Danis', text: '(dua bulan lalu) Makan, yuk.', next: 'data' },
  data: { who: 'Zharif', text: '(dua bulan lalu) Minggu depan, ya. Lagi ngejar data.', next: 'manggung' },
  manggung: { who: 'Ario', text: '(bulan lalu) Minggu depan aku manggung. Minggu depannya lagi?', next: 'deadline' },
  deadline: { who: 'Alifio', text: '(bulan lalu) Aku ada tenggat. Kabarin aja, ya.', next: 'halo' },
  halo: { who: 'Danis', text: '(dua minggu lalu) Halo? Telurnya nanyain kalian.', next: 'fadhlan' },
  fadhlan: { who: 'Fadhlan', text: 'Malam ini. Tanjakan. Nggak usah dibales, datang aja.', next: 'tanya' },
  tanya: {
    who: '{nama}', text: '(Laporan magang hari ini belum kutulis.)',
    choices: [
      { text: '(Selesaikan laporan dulu, habis itu nyusul.)', next: 'laporan', effect: { nilai: 0.2 }, remember: ['reuni', 'belakangan'] },
      { text: '(Berangkat. Laporannya bisa besok pagi.)', next: 'berangkat', effect: { relasi: 10 }, remember: ['reuni', 'awal'] },
    ],
  },
  laporan: { who: '{nama}', text: '(Dua halaman. Cepat, sebelum es tehnya habis.)' },
  berangkat: { who: '{nama}', text: '(Tanjakan. Sudah lama juga.)' },
}

const reuni: Script = {
  mulai: { who: 'Fadhlan', text: 'Nah. Yang pertama nongol malah kamu, {nama}. Yang lain baru sampai barusan.', when: AWAL, next: 'nyusul' },
  nyusul: { who: 'Fadhlan', text: 'Nah, lengkap. Kursimu kujagain, es tehmu dijagain Danis. Jadi sisa setengah.', when: BELAKANGAN, next: 'sibuk' },
  sibuk: { who: 'Ario', text: 'Jujur, kukira kalian semua sibuk. Makanya aku nggak ngajak.', next: 'sama' },
  sama: { who: 'Zharif', text: 'Aku juga nggak ngajak, soalnya kukira kalian yang sibuk.', next: 'semua' },
  semua: { who: 'Alifio', text: 'Tunggu. Jadi dua bulan ini nggak ada yang sibuk?', next: 'aku' },
  aku: { who: 'Danis', text: 'Aku ngajak dua kali! Aku satu-satunya yang konsisten di sini!', laugh: true, next: 'hitung' },
  hitung: { who: 'Zharif', text: 'Menurut catatanku, dia benar. Ini pertama kalinya.', laugh: true, next: 'nama' },
  nama: { who: 'Ario', text: 'Aturan baru Tyxco: kalau kangen, ngomong. Nggak usah nunggu minggu depan.', next: 'dibales' },
  dibales: { who: '{nama}', text: 'Kalau nggak dibales?', next: 'datang' },
  datang: { who: 'Fadhlan', text: 'Ya datang aja. Kayak malam ini.', next: 'foto' },
  foto: { who: 'Danis', text: 'Pesan enam lagi, Pak! Eh, foto dulu di depan, mumpung lengkap.' },
}

export const BAB6: Chapter = {
  title: 'Jarang Kumpul', semester: 6, start: { semester: 3.3, uang: 500 },
  missions: [
    {
      name: 'Magang', at: 'btp', time: 'siang',
      steps: [
        { kind: 'ngobrol', who: 'surya', at: 'btp', with: [], text: 'Temui Pak Surya di Bandung Techno Park', script: titipan },
        { kind: 'main', game: 'berkas', text: 'Antar berkas ke TULT, Rektorat, dan Student Center' },
        { kind: 'pesan', text: 'Ada pesan masuk di grup', script: grup },
        { kind: 'pindah', to: 'sc', time: 'malam', when: AWAL },
        { kind: 'pindah', to: 'kos', time: 'malam', when: BELAKANGAN },
      ],
    },
    {
      name: 'Reuni', at: 'kos', or: { when: AWAL, at: 'sc' }, time: 'malam',
      steps: [
        { kind: 'pergi', to: 'tanjakan', text: 'Ke Tanjakan. Nggak usah dibales, datang aja' },
        { kind: 'ngobrol', who: 'fadhlan', at: 'tanjakan', with: lain('fadhlan'), text: 'Duduk bareng di Tanjakan', script: reuni },
        { kind: 'potret', at: 'tanjakan' },
      ],
    },
  ],
}
