import type { P2 } from '../map/types.ts'

/** Titik tercapai sedekat ini (m), dan hanya kalau hampir berhenti (m/s). */
const NEAR = 6, SLOW = 2
/** Percepatan samping yang mulai menggoyang muatan, dan yang membuatnya tenang lagi (m/s²). */
const TIPPING = 3.2, CALM = 1
/** Menabrak lebih kencang dari ini mengguncang muatan (m/s). */
const CRASH = 4

/** Mengantar sesuatu ke satu atau beberapa titik sebelum waktu habis. */
export interface Antar {
  /** Sisa waktu (detik). */
  sisa: number
  titik: P2[]
  sampai: boolean[]
  /** Barang yang masih terikat di motor. */
  muatan: number
  /** 0 tenang; saat mencapai 1 satu barang jatuh. */
  goyang: number
  state: 'jalan' | 'selesai' | 'habis'
}
/** `turn` adalah percepatan samping dalam m/s²; `hit` berarti baru saja menabrak dengan laju `speed`. */
export interface Gerak { pos: P2; speed: number; turn: number; hit: boolean }

export const mulai = (titik: P2[], waktu: number, muatan = 0): Antar =>
  ({ sisa: waktu, titik, sampai: titik.map(() => false), muatan, goyang: 0, state: 'jalan' })

export function advance(a: Antar, at: Gerak, dt: number): Antar {
  if (a.state !== 'jalan' || dt <= 0) return a
  const speed = Math.abs(at.speed), sisa = Math.max(0, a.sisa - dt)
  const sampai = a.sampai.map((done, i) => done || (speed < SLOW && Math.hypot(at.pos[0] - a.titik[i][0], at.pos[1] - a.titik[i][1]) < NEAR))
  let { muatan } = a, goyang = a.goyang
  if (at.turn > TIPPING) goyang += (at.turn - TIPPING) * 0.42 * dt
  else if (at.turn < CALM) goyang -= 0.35 * dt
  if (at.hit && speed > CRASH) goyang += 0.6
  goyang = muatan ? Math.max(0, goyang) : 0
  if (goyang >= 1) { muatan--; goyang = 0 }
  return { ...a, sisa, sampai, muatan, goyang, state: sampai.every(Boolean) ? 'selesai' : sisa <= 0 ? 'habis' : 'jalan' }
}

/** Pengaruh ke nilai semester, dan yang diingat cerita. */
export interface Hasil { nilai: number; ingat: Record<string, string> }
export const hasilKelas = ({ state }: Antar): Hasil => (state === 'selesai' ? { nilai: 0.2, ingat: { kelas: 'tepat' } } : { nilai: 0, ingat: { kelas: 'telat' } })
export const hasilBerkas = ({ state }: Antar): Hasil => (state === 'selesai' ? { nilai: 0.2, ingat: { berkas: 'tepat' } } : { nilai: 0, ingat: { berkas: 'telat' } })
export const KARDUS = 3
export const hasilAngkut = (a: Antar): Hasil =>
  ({ nilai: a.muatan * 0.1, ingat: { kardus: a.muatan === KARDUS ? 'utuh' : 'jatuh', pindahan: a.state === 'habis' ? 'telat' : 'tepat' } })
