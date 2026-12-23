import { START, type Status } from './status.ts'

export interface Save { versi: 1; nama: string; bab: number; misi: number; status: Status; pilihan: Record<string, string> }

const KEY = 'simpanan', PHOTOS = 'potret'

export const fresh = (nama: string): Save => ({ versi: 1, nama, bab: 0, misi: 0, status: structuredClone(START), pilihan: {} })

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isCount = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0
const within = (x: unknown, max: number) => typeof x === 'number' && x >= 0 && x <= max

function isSave(x: unknown, chapters: { missions: unknown[] }[]): x is Save {
  if (!isRecord(x) || x.versi !== 1 || typeof x.nama !== 'string' || !isCount(x.bab) || !isCount(x.misi)) return false
  // Bab di luar daftar berarti cerita sudah habis; bab baru kelak melanjutkannya.
  if (x.misi > 0 && x.misi >= (chapters[x.bab]?.missions.length ?? 0)) return false
  const { status: s, pilihan } = x
  return isRecord(s) && Array.isArray(s.nilai) && s.nilai.every((n) => within(n, 4)) && within(s.energi, 100) && within(s.relasi, 100)
    && within(s.uang, Number.MAX_SAFE_INTEGER) && isRecord(pilihan) && Object.values(pilihan).every((v) => typeof v === 'string')
}

function read(store: Storage, key: string): string | null {
  try { return store.getItem(key) } catch { return null }
}
function write(store: Storage, key: string, value: string): boolean {
  try { store.setItem(key, value); return true } catch { return false }
}

/** Null bila belum ada simpanan, 'rusak' bila isinya tidak bisa dipakai. */
export function load(store: Storage, chapters: { missions: unknown[] }[]): Save | 'rusak' | null {
  const text = read(store, KEY)
  if (text === null) return null
  try {
    const save: unknown = JSON.parse(text)
    return isSave(save, chapters) ? save : 'rusak'
  } catch { return 'rusak' }
}
/** False bila browser menolak menyimpan. */
export const store = (save: Save, s: Storage) => write(s, KEY, JSON.stringify(save))

export function erase(s: Storage) {
  for (const key of [KEY, PHOTOS]) try { s.removeItem(key) } catch { /* Browser menolak; tidak ada yang tersimpan. */ }
}

/** Potret kenangan (data URL JPEG), satu tiap bab. */
export function photos(s: Storage): Record<number, string> {
  try {
    const all: unknown = JSON.parse(read(s, PHOTOS) ?? '{}')
    return isRecord(all) ? (all as Record<number, string>) : {}
  } catch { return {} }
}
export const addPhoto = (bab: number, jpeg: string, s: Storage) => write(s, PHOTOS, JSON.stringify({ ...photos(s), [bab]: jpeg }))
