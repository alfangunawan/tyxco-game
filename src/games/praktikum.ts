export const WAKTU = 150

/** `urutan`: setiap susunan indeks `potongan` yang dianggap benar. */
export interface Soal { tujuan: string; potongan: string[]; urutan: number[][] }

/** Potongan sengaja teracak; lekuk di awal baris adalah bagian dari kodenya. */
export const SOAL: Soal[] = [
  {
    tujuan: 'Tampilkan rata-rata dari daftar nilai.',
    potongan: ['    total = total + n', 'print(total / len(nilai))', 'total = 0', 'for n in nilai:', 'nilai = [80, 75, 90]'],
    urutan: [[4, 2, 3, 0, 1], [2, 4, 3, 0, 1]],
  },
  {
    tujuan: 'Tampilkan nilai terbesar dari daftar nilai.',
    potongan: ['    if n > besar:', 'nilai = [80, 75, 90]', 'print(besar)', 'for n in nilai:', '        besar = n', 'besar = nilai[0]'],
    urutan: [[1, 5, 3, 0, 4, 2]],
  },
  {
    tujuan: 'Sapa pengguna bila sandinya cocok, dan beri tahu bila salah.',
    potongan: ['else:', '    print("Selamat datang")', 'sandi = input("Sandi: ")', '    print("Sandi salah")', 'benar = "tujuh"', 'if sandi == benar:'],
    urutan: [[2, 4, 5, 1, 0, 3], [4, 2, 5, 1, 0, 3]],
  },
]

export interface Praktikum {
  soal: number
  /** Indeks potongan yang sudah disusun. */
  susunan: number[]
  benar: number
  /** Sisa waktu (detik). */
  sisa: number
  /** Baris pertama yang keliru pada pemeriksaan terakhir. */
  salah: number | null
  selesai: boolean
}

export const mulai = (): Praktikum => ({ soal: 0, susunan: [], benar: 0, sisa: WAKTU, salah: null, selesai: false })

export function pilih(p: Praktikum, i: number): Praktikum {
  if (p.selesai || !(i in SOAL[p.soal].potongan) || p.susunan.includes(i)) return p
  return { ...p, susunan: [...p.susunan, i], salah: null }
}

/** Mengembalikan potongan mulai dari baris `dari`; tanpa itu, hanya yang terakhir. */
export function batal(p: Praktikum, dari = p.susunan.length - 1): Praktikum {
  if (p.selesai || dari < 0 || dari >= p.susunan.length) return p
  return { ...p, susunan: p.susunan.slice(0, dari), salah: null }
}

export function periksa(p: Praktikum): Praktikum {
  const { potongan, urutan } = SOAL[p.soal]
  if (p.selesai || p.susunan.length < potongan.length) return p
  const cocok = Math.max(...urutan.map((u) => { const k = u.findIndex((x, i) => x !== p.susunan[i]); return k < 0 ? u.length : k }))
  if (cocok < potongan.length) return { ...p, salah: cocok }
  const last = p.soal === SOAL.length - 1
  return { ...p, benar: p.benar + 1, soal: last ? p.soal : p.soal + 1, susunan: [], salah: null, selesai: last }
}

export function detik(p: Praktikum, dt: number): Praktikum {
  if (p.selesai) return p
  const sisa = Math.max(0, p.sisa - dt)
  return { ...p, sisa, selesai: sisa === 0 }
}

/** Tambahan nilai semester, dan kata yang diingat cerita. */
export const hasil = (benar: number) => ({ nilai: benar * 0.25, kata: benar === 0 ? 'nol' : benar === SOAL.length ? 'semua' : 'sebagian' })
