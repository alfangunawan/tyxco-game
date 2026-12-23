/** `urutan`: setiap susunan indeks `potongan` yang dianggap benar. `pengecoh`: potongan yang tidak boleh dipakai. */
export interface Soal { tujuan: string; potongan: string[]; urutan: number[][]; pengecoh?: number[] }

export interface Susun {
  daftar: Soal[]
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

/** Jumlah baris yang harus diisi. */
export const panjang = (s: Soal) => s.urutan[0].length

export const mulai = (daftar: Soal[], waktu: number): Susun => ({ daftar, soal: 0, susunan: [], benar: 0, sisa: waktu, salah: null, selesai: false })

export function pilih(p: Susun, i: number): Susun {
  const soal = p.daftar[p.soal]
  if (p.selesai || !(i in soal.potongan) || p.susunan.includes(i) || p.susunan.length >= panjang(soal)) return p
  return { ...p, susunan: [...p.susunan, i], salah: null }
}

/** Mengembalikan potongan mulai dari baris `dari`; tanpa itu, hanya yang terakhir. */
export function batal(p: Susun, dari = p.susunan.length - 1): Susun {
  if (p.selesai || dari < 0 || dari >= p.susunan.length) return p
  return { ...p, susunan: p.susunan.slice(0, dari), salah: null }
}

export function periksa(p: Susun): Susun {
  const soal = p.daftar[p.soal], semua = panjang(soal)
  if (p.selesai || p.susunan.length < semua) return p
  const cocok = Math.max(...soal.urutan.map((u) => { const k = u.findIndex((x, i) => x !== p.susunan[i]); return k < 0 ? semua : k }))
  if (cocok < semua) return { ...p, salah: cocok }
  const last = p.soal === p.daftar.length - 1
  return { ...p, benar: p.benar + 1, soal: last ? p.soal : p.soal + 1, susunan: [], salah: null, selesai: last }
}

export function detik(p: Susun, dt: number): Susun {
  if (p.selesai) return p
  const sisa = Math.max(0, p.sisa - dt)
  return { ...p, sisa, selesai: sisa === 0 }
}

/** Tambahan nilai semester, dan yang diingat cerita. */
export interface Hasil { nilai: number; ingat: Record<string, string> }
const kata = (benar: number) => (benar === 0 ? 'nol' : benar === 3 ? 'semua' : 'sebagian')
export const hasilPraktikum = (benar: number): Hasil => ({ nilai: benar * 0.25, ingat: { praktikum: kata(benar) } })
export const hasilArgumen = (benar: number): Hasil => ({ nilai: benar * 0.2, ingat: { argumen: kata(benar) } })
