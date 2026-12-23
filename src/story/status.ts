/** Energi dan relasi 0-100, uang dalam ribuan rupiah, `nilai` satu angka tiap semester. */
export interface Status { nilai: number[]; energi: number; uang: number; relasi: number }
/** `semester` membuka semester baru dengan nilai dasar itu; `nilai` menambah semester yang berjalan. */
export interface Effect { semester?: number; nilai?: number; energi?: number; uang?: number; relasi?: number }

export const START: Status = { nilai: [], energi: 80, uang: 500, relasi: 20 }

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

export function apply(s: Status, e: Effect): Status {
  const nilai = [...s.nilai]
  if (e.semester !== undefined) nilai.push(clamp(e.semester, 4))
  if (e.nilai !== undefined && nilai.length) nilai[nilai.length - 1] = clamp(nilai[nilai.length - 1] + e.nilai, 4)
  return {
    nilai, energi: clamp(s.energi + (e.energi ?? 0), 100),
    uang: clamp(s.uang + (e.uang ?? 0), Infinity), relasi: clamp(s.relasi + (e.relasi ?? 0), 100),
  }
}

/** Rata-rata `finished` semester pertama, atau null bila belum ada yang selesai. */
export function ipk(s: Status, finished = s.nilai.length): number | null {
  const done = s.nilai.slice(0, finished)
  return done.length ? done.reduce((a, b) => a + b, 0) / done.length : null
}

/** Harga sekali makan (ribuan rupiah). */
export const MEAL_PRICE = 15

/** Makan di warung. `first`: pertama kali di bab ini. Bila uangnya kurang, ditraktir. */
export const eat = (s: Status, first: boolean): Status =>
  apply(s, { uang: s.uang >= MEAL_PRICE ? -MEAL_PRICE : 0, energi: 40, relasi: first ? 5 : 0 })
