import type { Condition } from '../story/dialogue.ts'
import type { CastId } from '../story/story.ts'

/** Satu pertanyaan juri atau penguji; `benar` adalah indeks jawabannya. */
export interface Pertanyaan { who: CastId; text: string; jawaban: string[]; benar: number; jenis?: 'desain' | 'data'; when?: Condition }

/** Lama reaksi penanya sebelum pertanyaan berikutnya, dan tambahan waktu untuk jenis yang sudah disiapkan (detik). */
export const JEDA = 2
const SIAP = 5
/** Pengganti jawaban bila waktunya habis. */
export const DIAM = -1

export interface Kuis {
  daftar: Pertanyaan[]
  /** Waktu tiap pertanyaan (detik). */
  waktu: number
  siap: string[]
  nomor: number
  benar: number
  sisa: number
  /** Bantuan "coret dua jawaban" masih ada. */
  bantuan: boolean
  dicoret: number[]
  /** Jawaban yang dipilih; null selama belum dijawab. */
  jawab: number | null
  /** Sisa reaksi penanya. */
  jeda: number
  selesai: boolean
}

const waktu = (k: Pick<Kuis, 'daftar' | 'waktu' | 'siap'>, nomor: number) => k.waktu + (k.siap.includes(k.daftar[nomor]?.jenis ?? '') ? SIAP : 0)

/** Waktu penuh untuk pertanyaan yang sedang tampil. */
export const batas = (k: Kuis) => waktu(k, k.nomor)

export function mulai(daftar: Pertanyaan[], detik: number, bantuan: boolean, siap: string[] = []): Kuis {
  const dasar = { daftar, waktu: detik, siap }
  return { ...dasar, nomor: 0, benar: 0, sisa: waktu(dasar, 0), bantuan, dicoret: [], jawab: null, jeda: 0, selesai: false }
}

export function jawab(k: Kuis, i: number): Kuis {
  const soal = k.daftar[k.nomor]
  if (k.selesai || k.jawab !== null || !(i in soal.jawaban) || k.dicoret.includes(i)) return k
  return { ...k, jawab: i, jeda: JEDA, benar: k.benar + (i === soal.benar ? 1 : 0) }
}

/** Mencoret dua jawaban salah, sekali saja. */
export function coret(k: Kuis): Kuis {
  if (!k.bantuan || k.selesai || k.jawab !== null) return k
  const { jawaban, benar } = k.daftar[k.nomor], salah = jawaban.map((_, i) => i).filter((i) => i !== benar), sisa = salah[k.nomor % salah.length]
  return { ...k, bantuan: false, dicoret: salah.filter((i) => i !== sisa) }
}

/** Ke pertanyaan berikutnya; hanya setelah dijawab. */
export function lanjut(k: Kuis): Kuis {
  if (k.selesai || k.jawab === null) return k
  const nomor = k.nomor + 1
  if (nomor >= k.daftar.length) return { ...k, selesai: true }
  return { ...k, nomor, sisa: waktu(k, nomor), dicoret: [], jawab: null, jeda: 0 }
}

export function detik(k: Kuis, dt: number): Kuis {
  if (k.selesai || dt <= 0) return k
  if (k.jawab !== null) return k.jeda > dt ? { ...k, jeda: k.jeda - dt } : lanjut(k)
  const sisa = Math.max(0, k.sisa - dt)
  return sisa > 0 ? { ...k, sisa } : { ...k, sisa, jawab: DIAM, jeda: JEDA }
}

/** Presentasi lomba: minimal empat dari lima. */
export const juara = (benar: number) => (benar >= 4 ? 'menang' : 'kalah')
export const hasilPresentasi = (benar: number) => ({ nilai: benar * 0.1, ingat: { lomba: juara(benar) } as Record<string, string> })

/** Sidang selalu berakhir lulus; di bawah empat dari enam, dengan revisi kecil. */
export const putusan = (benar: number) => (benar >= 4 ? 'lulus' : 'revisi')
export const hasilSidang = (benar: number) => ({ nilai: benar * 0.1, ingat: { sidang: putusan(benar) } as Record<string, string> })
