import { lain } from './bab3.ts'
import type { Condition, Script } from './dialogue.ts'
import type { Julukan } from './julukan.ts'
import { FRIENDS, type Chapter } from './story.ts'

const adalah = (is: Julukan): Condition => ({ key: 'julukan', is })
const TYXCO: Condition = { key: 'kesan', is: 'tyxco' }, MABA: Condition = { key: 'kesan', is: 'maba' }
const ACARA = 'Pembawa acara'

const toga: Script = {
  mulai: { who: 'Ario', text: 'Cerminnya satu, kepalanya enam. Gantian! Aku dulu, soalnya aku yang paling lama.', next: 'miring' },
  miring: { who: 'Alifio', text: 'Miring, Rio. Topinya, bukan kamunya.', laugh: true, next: 'kantong' },
  kantong: { who: 'Danis', text: 'Ini toga kantongnya di mana?', next: 'buat' },
  buat: { who: '{nama}', text: 'Buat apa kantong?', next: 'telur' },
  telur: { who: 'Danis', text: 'Telur rebus. Acaranya tiga jam, nggak ada jeda makan.', laugh: true, next: 'langkah' },
  langkah: { who: 'Zharif', text: 'Dari kursi kita ke panggung tiga puluh satu langkah. Kemarin aku ke sana buat ngukur.', next: 'tanya' },
  tanya: {
    who: 'Fadhlan', text: 'Nanti kalau ada yang nanya kuliahmu gimana, kamu cerita apa dulu, {nama}?',
    choices: [
      { text: 'Tentang kita. Enam orang, satu meja.', next: 'tyxco', effect: { relasi: 5 }, remember: ['kesan', 'tyxco'] },
      { text: 'Tentang hari pertama. Aku nyasar, terus ada yang nyapa.', next: 'maba', effect: { energi: 5 }, remember: ['kesan', 'maba'] },
    ],
  },
  tyxco: { who: 'Zharif', text: 'Itu jawabannya panjang. Siapin dua jam.', next: 'akhir' },
  maba: { who: 'Ario', text: 'Dan yang nyapa itu ganteng. Bagian itunya jangan kelewat.', laugh: true, next: 'akhir' },
  akhir: { who: 'Danis', text: 'Udah, yuk. Makin cepat wisuda, makin cepat makan.' },
}

const depan: Script = {
  mulai: { who: 'Alifio', text: 'Berenam, hitam semua. Dari jauh kita kayak iklan kopi.', laugh: true, next: 'kursi' },
  kursi: { who: 'Zharif', text: 'Kursi kita di baris depan. Aku datang jam enam cuma buat mastiin.', next: 'dulu' },
  dulu: { who: 'Fadhlan', text: 'Empat tahun lalu kita kumpul di depan Tokong Nanas. Belum ada yang kenal siapa-siapa.', next: 'utang' },
  utang: { who: '{nama}', text: 'Sekarang aku hafal utang kalian satu-satu.', laugh: true, next: 'masuk' },
  masuk: { who: 'Ario', text: 'Itu namanya persahabatan. Ayo, masuk!' },
}

const sambutan: Script = {
  mulai: { who: ACARA, text: 'Hadirin dimohon duduk. Acara wisuda segera dimulai, dan telepon genggam mohon disenyapkan.', next: 'telur' },
  telur: { who: 'Danis', text: '(berbisik) Telurku nggak bunyi, kan?', laugh: true, next: 'kardus' },
  kardus: { who: 'Rektor', text: 'Empat tahun lalu kalian datang membawa kardus dan banyak pertanyaan.', next: 'hilang' },
  hilang: { who: 'Rektor', text: 'Hari ini kardusnya sudah hilang. Pertanyaannya, semoga, malah bertambah.', next: 'pesan' },
  pesan: { who: 'Rektor', text: 'Pesan saya satu: yang menemani kalian sampai ke kursi ini, jangan dilepas setelah fotonya selesai.', next: 'nangis' },
  nangis: { who: 'Ario', text: '(berbisik) Aku nggak nangis. Ini kena AC.', next: 'ac' },
  ac: { who: 'Fadhlan', text: '(berbisik) AC-nya di sebelah sana, Rio.', laugh: true, next: 'panggil' },
  panggil: { who: ACARA, text: 'Kami panggil satu per satu. Yang namanya disebut, silakan naik ke panggung.' },
}

/** Kelima teman dipanggil; `naik` berjalan ke panggung selama baris itu dan sorakan sesudahnya. */
export const PANGGILAN: Script = {
  mulai: { who: ACARA, text: 'Ario, Sarjana Komputer.', naik: 'ario', next: 'jatuh' },
  jatuh: { who: 'Danis', text: 'Jangan jatuh, Rio! Ini direkam!', cheer: true, next: 'danis' },
  danis: { who: ACARA, text: 'Danis, Sarjana Komputer.', naik: 'danis', next: 'lapar' },
  lapar: { who: 'Zharif', text: 'Delapan belas langkah. Itu bukan semangat, itu lapar.', cheer: true, next: 'zharif' },
  zharif: { who: ACARA, text: 'Zharif, Sarjana Komputer.', naik: 'zharif', next: 'pas' },
  pas: { who: 'Alifio', text: 'Pas tiga puluh satu! Bibirnya gerak, dia ngitung!', cheer: true, next: 'alifio' },
  alifio: { who: ACARA, text: 'Alifio, Sarjana Komputer.', naik: 'alifio', next: 'kamera' },
  kamera: { who: 'Fadhlan', text: 'Dia senyum ke kamera dulu, baru ke rektor.', cheer: true, next: 'fadhlan' },
  fadhlan: { who: ACARA, text: 'Fadhlan, Sarjana Komputer.', naik: 'fadhlan', next: 'ngomong' },
  ngomong: { who: 'Ario', text: 'FADHLAN! NGOMONG DIKIT, DONG!', cheer: true, next: 'kamu' },
  kamu: { who: ACARA, text: 'Berikutnya, {nama}, Sarjana Komputer.', tanpa: 'Berikutnya, silakan naik ke panggung.' },
}

/** Di depan rektor. */
export const AKHIR: Script = {
  mulai: { who: 'Rektor', text: 'Selamat, {nama}. Kuncirnya saya pindahkan, ya.', next: 'cumlaude' },
  cumlaude: { who: ACARA, text: 'Lulus dengan predikat tertinggi. Cumlaude!', when: adalah('Cumlaude'), cheer: true, next: 'founder' },
  founder: { who: ACARA, text: 'Juara lomba, dan calon pemilik usaha. Kata teman-temannya: Founder!', when: adalah('Founder'), cheer: true, next: 'aktivis' },
  aktivis: { who: ACARA, text: 'Daftar kepanitiaannya lebih panjang dari daftar pustakanya. Kata teman-temannya: Aktivis!', when: adalah('Aktivis'), cheer: true, next: 'pejuang' },
  pejuang: { who: ACARA, text: 'Tidak paling cepat, tapi tidak pernah berhenti. Kata teman-temannya: Pejuang!', when: adalah('Pejuang'), cheer: true, next: 'danis' },
  danis: { who: 'Danis', text: 'ITU TEMANKU! YANG ITU! YANG PAKAI TOGA!', cheer: true, next: 'semua' },
  semua: { who: '{nama}', text: '(Yang di sini pakai toga semua, Dan.)', laugh: true },
}

const turun: Script = {
  mulai: { who: 'Zharif', text: 'Cumlaude. Hitunganku tepat, datanya tepat, kamunya juga tepat.', when: adalah('Cumlaude'), next: 'rata' },
  rata: { who: 'Danis', text: 'IPK-nya dibagi rata aja. Kita berenam, biar adil.', when: adalah('Cumlaude'), laugh: true, next: 'logo' },
  logo: { who: 'Alifio', text: 'Founder! Logo usaha kita udah jadi. Usahanya aja yang belum.', when: adalah('Founder'), next: 'divisi' },
  divisi: { who: 'Danis', text: 'Aku divisi konsumsi. Nggak usah wawancara.', when: adalah('Founder'), laugh: true, next: 'separuh' },
  separuh: { who: 'Ario', text: 'Separuh aula neriakin kamu! Kukira cuma aku yang berisik.', when: adalah('Aktivis'), next: 'panitia' },
  panitia: { who: 'Fadhlan', text: 'Separuhnya lagi panitia acara ini. Kenal kamu juga.', when: adalah('Aktivis'), laugh: true, next: 'tunda' },
  tunda: { who: 'Zharif', text: 'Yang sidangnya duluan sepakat nunda daftar wisuda. Biar barengnya nggak cuma rencana.', when: adalah('Pejuang'), next: 'nunggu' },
  nunggu: { who: '{nama}', text: 'Jadi kalian nunggu aku?', when: adalah('Pejuang'), next: 'sama' },
  sama: { who: 'Danis', text: 'Nunggu makan bareng. Sama aja.', when: adalah('Pejuang'), laugh: true, next: 'foto' },
  foto: { who: 'Ario', text: 'Sekarang foto berenam. Tempatnya udah jelas, kan?', next: 'danau' },
  danau: { who: '{nama}', text: 'Danau Galau.', cheer: true },
}

const tepi: Script = {
  mulai: { who: 'Ario', text: 'Nah, di sini aku pertama kali lihat kamu, {nama}. Mukamu muka orang nyasar.', next: 'sekarang' },
  sekarang: { who: '{nama}', text: 'Sekarang udah nggak.', next: 'kerja' },
  kerja: { who: 'Danis', text: 'Besok juga nyasar lagi. Namanya cari kerja.', laugh: true, next: 'bareng' },
  bareng: { who: 'Fadhlan', text: 'Yang penting nyasarnya bareng.', next: 'lempar' },
  lempar: { who: 'Alifio', text: 'Oke, topinya dilempar di hitungan ketiga! Zharif, kamu yang ngitung.', next: 'hitung' },
  hitung: { who: 'Zharif', text: 'Satu, dua. Yang jatuh ke danau bukan tanggung jawabku, ya. Tiga!', cheer: true },
}

const meja: Script = {
  mulai: { who: 'Danis', text: 'Meja yang sama, kursi yang sama. Yang beda cuma bajunya, takut kena kuah.', next: 'lulus' },
  lulus: { who: 'Penjual', text: 'Wah, enam-enamnya lulus? Dari maba makannya di sini terus, lho.', next: 'semua' },
  semua: { who: 'Danis', text: 'Hari ini saya yang bayar semuanya. Enam piring, telurnya dobel.', next: 'sakit' },
  sakit: { who: '{nama}', text: 'Dan? Kamu sehat?', laugh: true, next: 'tabung' },
  tabung: { who: 'Danis', text: 'Empat tahun aku nabung buat ini. Jangan dibikin sedih.', next: 'catat' },
  catat: { who: 'Zharif', text: 'Kucatat. Tanggal, jam, sama saksinya lima orang.', laugh: true },
}

const jadwal: Script = {
  mulai: { who: '{nama}', text: 'Tadi ada yang nanya kuliahku gimana. Kujawab: enam orang, satu meja.', when: TYXCO, next: 'kurang' },
  kurang: { who: 'Ario', text: 'Kurang panjang. Tapi aku terharu.', when: TYXCO, next: 'pinggir' },
  pinggir: { who: '{nama}', text: 'Tadi ada yang nanya kuliahku gimana. Kuceritain hari pertama, di pinggir danau.', when: MABA, next: 'ganteng' },
  ganteng: { who: 'Ario', text: 'Bagian yang ganteng ikut diceritain, kan?', when: MABA, laugh: true, next: 'sambal' },
  sambal: { who: 'Danis', text: 'Yang Cumlaude, tolong oper sambalnya.', when: adalah('Cumlaude'), laugh: true, next: 'kerupuk' },
  kerupuk: { who: 'Alifio', text: 'Bos Founder, tolong oper kerupuknya.', when: adalah('Founder'), laugh: true, next: 'rapat' },
  rapat: { who: 'Zharif', text: 'Rapat makan dibuka. Silakan, yang Aktivis kasih sambutan. Satu menit aja.', when: adalah('Aktivis'), laugh: true, next: 'dua' },
  dua: { who: 'Fadhlan', text: 'Buat yang paling lama berjuang, telurnya dua.', when: adalah('Pejuang'), cheer: true, next: 'depan' },
  depan: { who: 'Fadhlan', text: 'Jadi, minggu depan di mana?', next: 'jumat' },
  jumat: { who: 'Zharif', text: 'Jumat jam tujuh, di sini. Udah kujadwalin sampai akhir tahun.', next: 'pamit' },
  pamit: { who: 'Danis', text: 'Berarti hari ini nggak ada yang pamit, kan?', next: 'pulang' },
  pulang: { who: '{nama}', text: 'Nggak ada. Cuma pulang dulu.', cheer: true },
}

/** Dibuka setelah delapan semester; IPK memakai kedelapan nilai yang ada. */
export const WISUDA: Chapter = {
  title: 'Hari Wisuda', semester: 8, label: 'Hari wisuda',
  missions: [
    {
      name: 'Toga', at: 'kos', time: 'siang',
      steps: [
        { kind: 'ngobrol', who: 'ario', at: 'kos', with: lain('ario'), text: 'Siap-siap bareng yang lain', script: toga },
        { kind: 'pindah', to: 'gedung', time: 'siang' },
      ],
    },
    {
      name: 'Dipanggil', at: 'gedung', time: 'siang', toga: true,
      steps: [
        { kind: 'ngobrol', who: 'alifio', at: 'gedung', with: lain('alifio'), text: 'Kumpul di depan Convention Hall', script: depan, langsung: true },
        { kind: 'pergi', to: 'aula', text: 'Masuk ke aula' },
        { kind: 'ngobrol', who: 'rektor', at: 'aula', with: FRIENDS, text: 'Duduk di baris depan', script: sambutan },
        { kind: 'main', game: 'panggung', text: 'Naik ke panggung' },
        { kind: 'ngobrol', who: 'ario', at: 'aula', with: [...lain('ario'), 'rektor'], text: 'Kembali ke yang lain', script: turun, langsung: true },
        { kind: 'pindah', to: 'danau', time: 'sore' },
      ],
    },
    {
      name: 'Danau Galau', at: 'danau', time: 'sore', toga: true,
      steps: [
        { kind: 'ngobrol', who: 'ario', at: 'danau', with: lain('ario'), text: 'Kumpul di tepi danau', script: tepi, langsung: true },
        { kind: 'potret', at: 'danau', sorak: true, lempar: true },
        { kind: 'kenangan' },
        { kind: 'pindah', to: 'warteg', time: 'sore' },
      ],
    },
    {
      // Danis yang membayar, jadi harga makannya dikembalikan.
      name: 'Meja yang sama', at: 'warteg', time: 'sore', toga: true, effect: { uang: 15 },
      steps: [
        { kind: 'ngobrol', who: 'danis', at: 'warteg', with: lain('danis'), text: 'Makan di Warteg Danis', script: meja },
        { kind: 'ngobrol', who: 'fadhlan', at: 'warteg', with: lain('fadhlan'), text: 'Makan di Warteg Danis', script: jadwal },
        { kind: 'kredit' },
      ],
    },
  ],
}
