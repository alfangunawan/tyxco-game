import { browserStorage } from './storage.ts'

export type Jalur = 'musik' | 'suara' | 'efek'
/** Tiap jalur 0 sampai 100. */
export type Volume = Record<Jalur, number>
export const VOLUME: Volume = { musik: 45, suara: 100, efek: 70 }
export const JALUR = Object.keys(VOLUME) as Jalur[]
const KEY = 'suara'

export function savedVolume(): Volume {
  let saved: Partial<Record<Jalur, unknown>> = {}
  try { saved = Object(JSON.parse(browserStorage().getItem(KEY) ?? '{}')) } catch { /* Isi rusak: pakai bawaan. */ }
  const valid = (x: unknown): x is number => typeof x === 'number' && x >= 0 && x <= 100
  return Object.fromEntries(JALUR.map((j) => [j, valid(saved[j]) ? saved[j] : VOLUME[j]])) as Volume
}
export function saveVolume(v: Volume) {
  try { browserStorage().setItem(KEY, JSON.stringify(v)) } catch { /* Penyimpanan penuh: berlaku sampai halaman ditutup. */ }
}
