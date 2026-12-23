import type { Script } from './dialogue.ts'
import type { CastId } from './story.ts'

export type ShopId = 'warteg' | 'tanjakan'
/** Teman yang ikut duduk, dan obrolannya. Kunci ingatan `dompet` bernilai "kosong" bila uang pemain kurang. */
export interface Meal { with: CastId[]; script: Script }

const SEMUA: CastId[] = ['danis', 'ario', 'zharif', 'alifio', 'fadhlan']
const kosong = { key: 'dompet', is: 'kosong' }

/** Obrolan makan untuk setiap bab. */
export const MAKAN: Record<number, Record<ShopId, Meal>> = {
  1: {
    warteg: {
      with: [], script: {
        mulai: { who: 'Penjual', text: 'Maba, ya? Kelihatan dari kartu namanya. Mau lauk apa?', next: 'pesan' },
        pesan: { who: '{nama}', text: 'Nasi, tempe, sama telur baladonya, Bu.', next: 'utang' },
        utang: { who: 'Penjual', text: 'Uangnya kurang? Nggak apa-apa, makan dulu. Kapan-kapan aja bayarnya.', when: kosong, next: 'akhir' },
        akhir: { who: 'Penjual', text: 'Dihabisin, ya. Kuliah itu butuh tenaga.' },
      },
    },
    tanjakan: {
      with: [], script: {
        mulai: { who: 'Bapak penjual', text: 'Ngos-ngosan, Mas? Semua yang ke sini pertama kali juga begitu.', next: 'pesan' },
        pesan: { who: '{nama}', text: 'Tanjakannya lumayan, Pak. Nasi ayam sama es teh, ya.', next: 'utang' },
        utang: { who: 'Bapak penjual', text: 'Uangnya kurang? Santai, bayar kalau ke sini lagi.', when: kosong, next: 'akhir' },
        akhir: { who: 'Bapak penjual', text: 'Siap. Es tehnya saya duluin.' },
      },
    },
  },
  2: {
    warteg: {
      with: SEMUA, script: {
        mulai: { who: 'Danis', text: 'Telurnya masih ada. Hari ini hari baik.', next: 'traktir' },
        traktir: { who: 'Danis', text: 'Uangmu habis, {nama}? Tenang, kali ini aku yang bayar.', when: kosong, next: 'catat' },
        catat: { who: 'Zharif', text: 'Minggu ini kita udah makan di sini berkali-kali. Aku punya datanya.', next: 'bos' },
        bos: { who: 'Fadhlan', text: 'Setor ke yang punya.', laugh: true },
      },
    },
    tanjakan: {
      with: SEMUA, script: {
        mulai: { who: 'Ario', text: 'Siapa sih yang naruh warung enak di atas tanjakan?', next: 'lapar' },
        lapar: { who: 'Danis', text: 'Strategi. Sampai atas pasti lapar.', laugh: true, next: 'traktir' },
        traktir: { who: 'Danis', text: 'Uangmu habis, {nama}? Tenang, kali ini aku yang bayar.', when: kosong, next: 'gambar' },
        gambar: { who: 'Alifio', text: 'Pemandangannya bagus. Kapan-kapan kugambar dari meja ini.' },
      },
    },
  },
  3: {
    warteg: {
      with: SEMUA, script: {
        mulai: { who: 'Danis', text: 'Dari kos ke sini lima puluh dua langkah. Kalau lapar jadi empat puluh.', next: 'traktir' },
        traktir: { who: 'Zharif', text: 'Uangmu habis, {nama}? Kubayarin dulu. Kucatat, tapi nggak kutagih.', when: kosong, next: 'galon' },
        galon: { who: 'Fadhlan', text: 'Galon kos habis. Siapa yang piket?', next: 'piket' },
        piket: { who: 'Ario', text: 'Es tehnya enak, ya, hari ini.', laugh: true },
      },
    },
    tanjakan: {
      with: SEMUA, script: {
        mulai: { who: 'Ario', text: 'Naik motor ke sini curang. Es tehnya jadi nggak terasa hadiah.', next: 'traktir' },
        traktir: { who: 'Zharif', text: 'Uangmu habis, {nama}? Kubayarin dulu. Kucatat, tapi nggak kutagih.', when: kosong, next: 'jemuran' },
        jemuran: { who: 'Alifio', text: 'Dari sini jemuran kos kita kelihatan. Yang oranye itu punya siapa?', next: 'danis' },
        danis: { who: 'Danis', text: 'Dulu putih.', laugh: true },
      },
    },
  },
  4: {
    warteg: {
      with: ['danis', 'alifio'], script: {
        mulai: { who: 'Danis', text: 'Yang lain rapat. Aku juga rapat, sih, sama telur balado.', next: 'traktir' },
        traktir: { who: 'Alifio', text: 'Dompetmu tipis, {nama}? Aku bayarin. Honor poster baru cair.', when: kosong, next: 'jadwal' },
        jadwal: { who: 'Alifio', text: 'Jadwal kita kugambar jadi satu poster. Yang kosong bareng cuma hari Minggu.', next: 'minggu' },
        minggu: { who: 'Danis', text: 'Minggu wartegnya buka. Aman.', laugh: true },
      },
    },
    tanjakan: {
      with: ['ario', 'fadhlan'], script: {
        mulai: { who: 'Fadhlan', text: 'Ario lagi irit suara. Pesan aja, nanti dia ngangguk.', next: 'traktir' },
        traktir: { who: 'Fadhlan', text: 'Uangmu habis? Santai, aku yang bayar.', when: kosong, next: 'ngangguk' },
        ngangguk: { who: 'Ario', text: '(berbisik) Es teh. Dua. Sama kerupuk.', next: 'nggak' },
        nggak: { who: 'Fadhlan', text: 'Itu namanya bukan irit.', laugh: true },
      },
    },
  },
  5: {
    warteg: {
      with: SEMUA, script: {
        mulai: { who: 'Danis', text: 'Kata aplikasi kalian, di sini antre tiga orang. Kuhitung: tiga orang. Keren.', next: 'traktir' },
        traktir: { who: 'Ario', text: 'Lagi kosong dompetnya, {nama}? Aku yang bayar, suaraku lagi laku.', when: kosong, next: 'satu' },
        satu: { who: 'Zharif', text: 'Satu dari tiga itu kamu, Dan.', next: 'data' },
        data: { who: 'Danis', text: 'Berarti datanya akurat.', laugh: true },
      },
    },
    tanjakan: {
      with: SEMUA, script: {
        mulai: { who: 'Alifio', text: 'Di aplikasi, Tanjakan kuberi ikon gunung.', next: 'traktir' },
        traktir: { who: 'Alifio', text: 'Uangmu habis? Santai, aku bayarin dulu.', when: kosong, next: 'adil' },
        adil: { who: 'Fadhlan', text: 'Adil. Antrenya sepi, napasnya yang panjang.', next: 'ario' },
        ario: { who: 'Ario', text: 'Tambahin fitur gendong, dong.', laugh: true },
      },
    },
  },
  6: {
    warteg: {
      with: ['danis'], script: {
        mulai: { who: 'Danis', text: 'Meja enam orang, yang duduk dua. Lauknya jadi kelihatan banyak.', next: 'traktir' },
        traktir: { who: 'Danis', text: 'Uangmu habis? Tenang, aku yang bayar. Hemat, cuma dua orang.', when: kosong, next: 'lain' },
        lain: { who: '{nama}', text: 'Yang lain ke mana?', next: 'sibuk' },
        sibuk: { who: 'Danis', text: 'Sibuk, katanya. Telurnya sampai nanyain.' },
      },
    },
    tanjakan: {
      with: [], script: {
        mulai: { who: 'Bapak penjual', text: 'Sendirian, Mas? Biasanya sebelum duduk aja sudah berisik.', next: 'pesan' },
        pesan: { who: '{nama}', text: 'Lagi pada sibuk, Pak. Nasi ayam satu, ya.', next: 'utang' },
        utang: { who: 'Bapak penjual', text: 'Uangnya kurang? Bayar kapan-kapan aja, sekalian bawa yang lain.', when: kosong, next: 'akhir' },
        akhir: { who: 'Bapak penjual', text: 'Siap. Kursinya yang lima saya biarin di situ, siapa tahu nyusul.' },
      },
    },
  },
  7: {
    warteg: {
      with: ['danis'], script: {
        mulai: { who: 'Danis', text: 'Makan dulu. Bab satu nggak ke mana-mana, telurnya iya.', next: 'traktir' },
        traktir: { who: 'Danis', text: 'Uangmu habis, {nama}? Aku yang bayar. Revisi itu bikin lapar.', when: kosong, next: 'nomor' },
        nomor: { who: 'Danis', text: 'Nanti di ucapan terima kasih, aku nomor berapa?', next: 'telur' },
        telur: { who: 'Danis', text: 'Nomor berapa pun boleh, asal jangan sesudah telur.', laugh: true },
      },
    },
    tanjakan: {
      with: ['zharif', 'alifio'], script: {
        mulai: { who: 'Zharif', text: 'Sampai atas, napasku habis. Revisiku nggak habis-habis.', next: 'traktir' },
        traktir: { who: 'Alifio', text: 'Dompetnya kosong? Aku yang bayar, pesanan sampul TA lagi ramai.', when: kosong, next: 'sampul' },
        sampul: { who: 'Alifio', text: 'Minggu ini aku bikin lima sampul. Judulnya semua diawali "Rancang Bangun".', next: 'sama' },
        sama: { who: 'Zharif', text: 'Punyaku yang mana?', next: 'semua' },
        semua: { who: 'Alifio', text: 'Nah, itu masalahnya.', laugh: true },
      },
    },
  },
  8: {
    warteg: {
      with: SEMUA, script: {
        mulai: { who: 'Danis', text: 'Meja ini kukasih nama. "Ruang sidang dua".', next: 'traktir' },
        traktir: { who: 'Fadhlan', text: 'Uangmu habis, {nama}? Aku yang bayar. Calon sarjana jangan sampai lapar.', when: kosong, next: 'hitung' },
        hitung: { who: 'Zharif', text: 'Delapan semester, enam ratus dua belas kali makan di sini. Aku punya datanya.', next: 'lapar' },
        lapar: { who: 'Danis', text: 'Pantas. Baru enam ratus. Aku masih lapar.', laugh: true },
      },
    },
    tanjakan: {
      with: SEMUA, script: {
        mulai: { who: 'Ario', text: 'Semester satu, naik ke sini aku ngos-ngosan. Sekarang juga. Konsisten.', next: 'traktir' },
        traktir: { who: 'Ario', text: 'Dompetmu kosong? Aku yang bayar. Nanti gantian kalau udah kerja.', when: kosong, next: 'gambar' },
        gambar: { who: 'Alifio', text: 'Pemandangan dari meja ini jadi kugambar. Butuh empat tahun.', next: 'bagus' },
        bagus: { who: 'Fadhlan', text: 'Yang lama biasanya awet.' },
      },
    },
  },
  9: {
    warteg: {
      with: SEMUA, script: {
        mulai: { who: 'Danis', text: 'Statusnya udah sarjana, pesanannya tetap.', next: 'traktir' },
        traktir: { who: 'Zharif', text: 'Dompetmu kosong, {nama}? Aku yang bayar. Gajinya belum ada, niatnya ada.', when: kosong, next: 'wawancara' },
        wawancara: { who: 'Alifio', text: 'Tadi aku wawancara kerja. Ditanya kelebihannya apa. Kujawab, empat tahun makan di warteg yang sama.', next: 'setia' },
        setia: { who: 'Fadhlan', text: 'Itu namanya loyalitas.', laugh: true },
      },
    },
    tanjakan: {
      with: SEMUA, script: {
        mulai: { who: 'Ario', text: 'Katanya habis lulus bakal jarang ketemu. Ini yang keempat minggu ini.', next: 'traktir' },
        traktir: { who: 'Ario', text: 'Uangmu habis? Tenang, aku yang bayar. Utangnya boleh dibawa sampai tua.', when: kosong, next: 'miring' },
        miring: { who: 'Zharif', text: 'Kemiringan tanjakannya masih sama. Yang nambah cuma umurku.', next: 'besok' },
        besok: { who: 'Danis', text: 'Besok warteg, ya.', laugh: true },
      },
    },
  },
}

/** Obrolan untuk semester itu; 9 berarti sejak semua semester selesai, dan itu yang dipakai seterusnya. */
export const menu = (semester: number, shop: ShopId): Meal => MAKAN[Math.min(semester, Math.max(...Object.keys(MAKAN).map(Number)))][shop]
