import type { Script } from './dialogue.ts'

/** Hari pertama PKKMB di tepi Danau Galau. */
export const ario: Script = {
  mulai: { who: 'Ario', text: 'Woi! Kamu maba juga kan? Mukamu muka orang nyasar soalnya.', next: 'kenalan' },
  kenalan: { who: '{nama}', text: 'Kelihatan banget ya? Aku {nama}, anak Sistem Informasi.', next: 'sama' },
  sama: { who: 'Ario', text: 'Lah, sama dong! Aku Ario. Fix, {nama}, mulai sekarang kita satu tim.', next: 'danau' },
  danau: {
    who: 'Ario', text: 'Tahu nggak, danau ini namanya Danau Galau. Baru hari pertama PKKMB, masa udah galau?',
    choices: [{ text: 'Belum galau, baru lapar.', next: 'lapar' }, { text: 'Galau dikit. Belum kenal siapa-siapa.', next: 'galau' }],
  },
  lapar: { who: 'Ario', text: 'Nah, ini baru jawaban mahasiswa! Tenang, urusan makan nanti kita jelajahi bareng.', next: 'ajak' },
  galau: { who: 'Ario', text: 'Sekarang udah kenal satu. Yang paling ganteng lagi. Aman, kan?', next: 'ajak' },
  ajak: { who: 'Ario', text: 'Eh, lihat gedung di seberang danau itu? Yang ada kaca birunya. Itu Tokong Nanas, sepuluh lantai.', next: 'kuliah' },
  kuliah: { who: '{nama}', text: 'Kita bakal kuliah di situ?', next: 'yuk' },
  yuk: { who: 'Ario', text: 'Iya! Yuk lihat dari dekat. Sore-sore gini paling bagus, apalagi pantulannya di air.', event: 'sore' },
}

export const arioLagi: Script = {
  mulai: { who: 'Ario', text: 'Duluan aja ke Tokong Nanas, {nama}. Lewat jembatan di barat danau. Aku foto-foto dulu!' },
}
